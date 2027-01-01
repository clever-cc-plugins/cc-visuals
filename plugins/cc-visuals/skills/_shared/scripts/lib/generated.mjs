// Files that the tool generates for a project: written with a record, so that a later run notices edits.

import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, posix, win32 } from "node:path";
import { isObject } from "./assets.mjs";
import { targetInside, writeInside } from "./export.mjs";
import { isLook } from "./look.mjs";

export const RECORD = "generated.json";

// Git may check out a text with other line endings. As Git does, everything without a zero byte counts as text.
const plain = (data) => (data.includes(0) ? data : Buffer.from(data.toString("latin1").replaceAll("\r\n", "\n"), "latin1")); // One character for each byte.
const checksum = (data) => createHash("sha256").update(plain(Buffer.from(data))).digest("hex");

const existing = (dir, name) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name)) : null);

// Why a file cannot be written to its place in `dir`, or null. A link in its place is never followed: it may lead to
// a file of somebody else, whose content must not be shown.
function obstacle(dir, name) {
  if (!existsSync(dir)) return null;
  try {
    const steps = name.split("/");
    for (let i = 1; i <= steps.length; i++) {
      const path = steps.slice(0, i).join("/");
      const entry = lstatSync(join(dir, path), { throwIfNoEntry: false });
      if (!entry) break;
      if (i === steps.length && entry.isSymbolicLink()) return `${path} is a link. Remove the link first.`;
      if (i === steps.length && !entry.isFile()) return `${path} exists and is not a file. Move it away first.`;
      if (i < steps.length && !statSync(join(dir, path), { throwIfNoEntry: false })?.isDirectory()) return `${path} exists and is not a folder. Move it away first.`; // A linked folder may be fine.
    }
    targetInside(dir, name);
    return null;
  } catch (error) {
    return error.message;
  }
}

// The record can come from anywhere, so it may only name files that lie in `dir`: no other spelling of a path, and no links.
function isRecordable(dir, name, record) {
  if (name === record || /[\\\0]/.test(name) || posix.normalize(name) !== name || /^\.{1,2}(\/|$)/.test(name) || win32.isAbsolute(name)) return false;
  return !existsSync(join(dir, name)) || !obstacle(dir, name);
}

// `foreign` says that a file has the name of the record, but is damaged or not ours. Then no file counts as recorded.
function readRecord(dir, record) {
  const none = { files: {}, values: null };
  const text = existing(dir, record)?.toString("utf8");
  if (text === undefined) return none;
  try {
    const { schema, files, values } = JSON.parse(text);
    if (schema === 1 && isObject(files) && isLook(values)) return { files: Object.fromEntries(Object.entries(files).filter(([name]) => isRecordable(dir, name, record))), values };
  } catch {
    // Damaged, or no object.
  }
  return { ...none, foreign: true };
}

const own = (values, name) => (Object.hasOwn(values, name) ? values[name] : null);
const changesBetween = (before, now) =>
  [...new Set([...Object.keys(before), ...Object.keys(now)])].map((name) => ({ name, from: own(before, name), to: own(now, name) })).filter(({ from, to }) => from !== to);

// Writes `files`, a Map of paths in `dir` to their content. `values` are texts to compare with next time.
// Nothing at all is written if there are `conflicts`, which are { name, reason } for places that cannot be written,
// or if somebody has edited a file and `replace` does not name it. The record itself counts as edited if it is not ours.
// A file that already is what would be written needs no decision, so an edit that has moved into the source is no longer one.
// Files of earlier runs that are not in `files` stay where they are, and in the record until somebody deletes them:
// `leftover` are those that nobody has changed, `leftoverChanged` the others.
// `record` names the record, for files that have one of their own. A trial only says what would stop a real run.
export function writeGenerated(dir, files, { values, replace, record: recordName = RECORD, isTrial = false }) {
  const conflicts = [...files.keys(), recordName].map((name) => ({ name, reason: obstacle(dir, name) })).filter(({ reason }) => reason);
  if (conflicts.length) return { written: [], edited: [], changes: [], leftover: [], leftoverChanged: [], conflicts };
  const record = readRecord(dir, recordName);
  const changes = record.values ? changesBetween(record.values, values) : [];
  const sums = Object.fromEntries([...files].map(([name, data]) => [name, checksum(data)]));
  const present = new Map([...files.keys()].map((name) => [name, existing(dir, name)]).filter(([, data]) => data).map(([name, data]) => [name, checksum(data)]));
  const outdated = [...files.keys()].filter((name) => present.get(name) !== sums[name]);
  const edited = [...outdated.filter((name) => present.has(name) && present.get(name) !== record.files[name]), ...(record.foreign ? [recordName] : [])].filter((name) => !replace.includes(name));
  const realPath = (name) => realpathSync.native(join(dir, name)); // The native one also gives the capital letters as they are on the disk.
  const current = new Set([...present.keys()].map(realPath)); // A linked folder can give these files a second path.
  const left = Object.keys(record.files).filter((name) => !files.has(name) && existsSync(join(dir, name)) && !current.has(realPath(name)));
  const isOurs = (name) => checksum(existing(dir, name)) === record.files[name];
  const result = { edited, changes, leftover: left.filter(isOurs), leftoverChanged: left.filter((name) => !isOurs(name)), conflicts };
  if (edited.length || isTrial) return { written: [], ...result };
  for (const name of outdated) writeInside(dir, name, files.get(name));
  writeInside(dir, recordName, `${JSON.stringify({ schema: 1, files: { ...Object.fromEntries(left.map((name) => [name, record.files[name]])), ...sums }, values }, null, 2)}\n`); // Last, so that a run that broke off can be repeated.
  return { written: outdated, ...result };
}

// How the file `name` in `dir` stands to the last export: `state` is "none" if no export is recorded, "missing", "edited"
// or "unchanged". `changes` are the values that differ from those of that export, new ones included.
export function exportOf(dir, name, values, recordName = RECORD) {
  const record = readRecord(dir, recordName);
  if (!Object.hasOwn(record.files, name)) return { state: "none", changes: [] };
  const data = existing(dir, name);
  return { state: !data ? "missing" : checksum(data) === record.files[name] ? "unchanged" : "edited", changes: changesBetween(record.values, values) };
}

export const conflictFinding = ({ name, reason }) => ({ code: "generated-conflict", severity: "block", page: 0, text: name, detail: `This file cannot be written, so nothing was: ${reason}` });

export const leftoverFindings = ({ leftover, leftoverChanged }) =>
  [
    ["generated-leftover", leftover, "An earlier run made these files, and the export does not need them any more. The tool does not delete them. Remove them if no page uses them."],
    ["generated-leftover-changed", leftoverChanged, "The export does not need these files any more, but somebody has changed them since they were generated. Ask what they are for."],
  ].flatMap(([code, names, detail]) => (names.length ? [{ code, severity: "warn", page: 0, text: names.join(", "), detail }] : []));

const SHOWN = 20; // Lines on each side. A file with more differences has to be looked at as a whole.

// The lines in which the file `name` differs from `data`, which would be written, as an addition to a finding.
export function differenceIn(dir, name, data) {
  const [found, wanted] = [existing(dir, name), Buffer.from(data)];
  if ([found, wanted].some((bytes) => bytes.includes(0))) return "";
  const lines = (bytes) => bytes.toString("utf8").split("\n").map((line) => line.trim()).filter(Boolean);
  const only = (mine, other) => {
    const known = new Set(other);
    return mine.filter((line) => !known.has(line));
  };
  const list = (left) => [...left.slice(0, SHOWN), ...(left.length > SHOWN ? [`(${left.length - SHOWN} more lines)`] : [])].join("\n") || "(nothing)";
  const [inFile, inExport] = [only(lines(found), lines(wanted)), only(lines(wanted), lines(found))];
  return inFile.length + inExport.length ? `\nOnly in the file:\n${list(inFile)}\nOnly in the export:\n${list(inExport)}` : "\nOnly spacing, order or repeated lines differ.";
}

// What stops the export for one edited file, with the lines that differ from what would be written. `option` replaces
// the file, and `instead` is the way to keep the edit.
export function editedFinding(dir, name, data, { record = RECORD, option = `--replace ${name}`, instead = "take the change into the design system first" } = {}) {
  const finding = (detail) => ({ code: "generated-edited", severity: "block", page: 0, text: name, detail });
  if (name === record) return finding(`This file is damaged or not a record of this tool, so the tool cannot tell which files somebody has edited. Nothing was written. Repair or move it, or replace it with ${option}.`);
  return finding(`The file was changed after it was generated, or the tool did not write it. Nothing was written. Replace it with ${option}, or ${instead}.${differenceIn(dir, name, data)}`);
}
