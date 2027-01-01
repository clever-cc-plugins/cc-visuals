// The files around a graphic: previews, exports, the record in manifest.json and what Git ignores.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { pluginVersion, printPdf, removeInside, shoot, writeInside } from "./export.mjs";
import { checkGraphic } from "./check-graphic.mjs";
import { runChecks } from "./checks.mjs";
import { adoptEdits } from "./adopt.mjs";
import { needsPicture, openGraphic, recordDrawing, setGraphic } from "./graphic.mjs";

const PHONE = 360;

// Something in the folder that only a person can put right.
export class FolderError extends Error {}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// The record says what the tool wrote. Without it nobody can tell what a person edited, so it is never guessed at.
export function readRecords(dir) {
  const file = join(dir, "manifest.json");
  if (!existsSync(file)) return Object.create(null);
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new FolderError(`${file} cannot be read, perhaps after a merge conflict. Put it right, or bring back an older version. It says which edits have to stay, so do not simply delete it.`);
  }
  if (!isObject(manifest) || !isObject(manifest.graphics)) throw new FolderError(`${file} belongs to something else. Use another folder for the graphics.`);
  return Object.assign(Object.create(null), manifest.graphics); // A graphic may be called constructor.svg.
}

export function recordGraphic(dir, name, record) {
  const graphics = { ...readRecords(dir), [name]: record };
  writeInside(dir, "manifest.json", `${JSON.stringify({ schema: 1, graphics }, null, 2)}\n`);
}

const readOptional = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");

const otherGraphics = (dir, name) =>
  Object.entries(readRecords(dir))
    .filter(([other]) => other !== name && existsSync(join(dir, `${other}.svg`)))
    .map(([other, { form, language, title }]) => ({ file: `${other}.svg`, form, language, title }));

// The text of a graphic with one kind of line ending, because Git may change them. `undefined` when it is not UTF-8.
function readSource(file) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file)).replaceAll("\r\n", "\n");
  } catch {
    return undefined;
  }
}

const notUtf8 = { code: "graphic-invalid", severity: "block", page: 1, detail: "The file is not written in UTF-8. Export it again as UTF-8, or its special characters are lost." };

const headerMissing = { code: "header-missing", severity: "warn", page: 1, detail: 'The kit puts titles inside the graphic, but this one has no header. Add <g data-header=""/> and start the drawing below it, unless it is left out on purpose.' };

const checksum = (source) => createHash("sha256").update(source).digest("hex");

// Whoever edited a file has decided. Only what could do something, or cannot be drawn, still blocks.
const forEdited = (findings) => [
  { code: "edited-outside", severity: "warn", page: 1, detail: "This file was edited by hand. The elements changed there stay as they are, and nothing below blocks the export." },
  ...findings.map((f) => (f.severity === "block" && !["graphic-active", "graphic-invalid"].includes(f.code) ? { ...f, severity: "warn", wouldBlock: true } : f)),
];

// What the record of a graphic says besides its exports.
async function describe(session, kit, source, edited) {
  const { language, world, form, placements, title, alt, kicker, size } = session;
  return {
    sha256: checksum(source),
    kitVersion: kit.version,
    ...(kit.system && { systemVersion: kit.system.version }),
    pluginVersion: pluginVersion(),
    language,
    world,
    form,
    placements,
    title,
    alt,
    kicker,
    size: [size.width, size.height],
    edited,
    ...(await recordDrawing(session)),
  };
}

function pngWidth(file) {
  const data = readFileSync(file);
  return data.length < 24 ? 0 : data.readUInt32BE(16);
}

const blocks = (findings) => findings.some((f) => f.severity === "block");

// Sets one graphic, writes it back with its previews and, with `final`, its exports.
export async function processGraphic(browser, kit, file, { final, png, pdf, double, strict, sourceText }) {
  const dir = dirname(file);
  const name = basename(file).replace(/\.svg$/i, "");
  const before = readSource(file);
  const record = readRecords(dir)[name];
  const edited = Boolean(record?.edited) && !strict;
  const kept = final ? [] : (record?.exports ?? []);
  // The formats and the size of earlier exports, also of those that a refused run has taken away.
  const older = { png: false, pdf: false, double: false, ...(final && record?.withdrawn) };
  const gone = [];
  if (final)
    for (const ending of ["png", "pdf"]) {
      const path = `export/${name}.${ending}`;
      if (!record?.exports.includes(path) || !existsSync(join(dir, path))) continue;
      older[ending] = true;
      gone.push(path);
      if (ending === "png") older.double = pngWidth(join(dir, path)) > record.size[0] * 1.5;
      removeInside(dir, path); // Before anything else, so that a refused export leaves no outdated file that looks finished.
    }
  double ||= older.double;
  const withdrawn = older.png || older.pdf ? { withdrawn: older } : {};
  const removed = (exports) => {
    const paths = gone.filter((path) => !exports.includes(path));
    return paths.length ? { removed: paths } : {};
  };
  const refuse = (findings) => {
    if (record) recordGraphic(dir, name, { ...record, ...withdrawn, exports: kept });
    return { file, findings, previews: [], exports: [], ...removed([]) };
  };
  if (before === undefined) return refuse([notUtf8]);

  const session = await openGraphic(browser, kit, before, edited ? record : undefined);
  try {
    if (session.broken) return refuse(session.findings);
    const { size } = session;
    const set = await setGraphic(session, kit);
    const all = [...session.findings, ...set.findings, ...(await runChecks(session, kit)), ...(await checkGraphic(session, kit, { planMd: readOptional(join(dir, "plan.md")), sourceText, others: otherGraphics(dir, name) }))];
    if (kit.graphics.title === "inside" && !record?.edited && !(await session.page.evaluate(() => globalThis.ccVisuals.graphic().querySelector("[data-header]")))) all.push(headerMissing);
    const findings = edited ? forEdited(all) : all;
    const description = await describe(session, kit, set.source, edited);

    const previews = [];
    for (const [folder, factor] of [["preview", 1], ["preview/phone", PHONE / size.width]]) {
      previews.push(`${folder}/${name}.png`);
      writeInside(dir, previews.at(-1), await shoot(session, 1, factor, size));
    }

    const exports = [];
    const write = (ending, data) => {
      exports.push(`export/${name}.${ending}`);
      writeInside(dir, exports.at(-1), data);
    };
    if (final && !blocks(findings)) {
      const onWebsite = session.placements.some((p) => kit.graphics.placements[p].kind === "website");
      if (png || older.png || onWebsite || (await needsPicture(session))) write("png", await shoot(session, 1, double ? 2 : 1, size));
      if (pdf || older.pdf) write("pdf", await printPdf(session, size, { pageRanges: "1" }));
    }

    // Side by side at the very end: whatever fails before, the drawing and its record still belong together.
    const finished = Boolean(final) && !blocks(findings);
    if (set.source !== before) writeInside(dir, basename(file), set.source);
    recordGraphic(dir, name, { ...description, finished, ...(final ? !finished && withdrawn : record?.withdrawn && { withdrawn: record.withdrawn }), exports: final ? exports : kept });
    return { file, size, findings, previews, exports, ...removed(exports) };
  } finally {
    await session.close();
  }
}

// The tool has set this file before: it wrote the font, which nobody else is asked to do.
const wasSet = (source) => /<svg\b[^>]*\sfont-family=/.test(source) && /\sdata-(fill|stroke|width|valign|icon|header)=/.test(source);

// A file without a record, for example one that was edited and saved under a new name. What the tool would write
// differently now is what somebody edited.
async function adoptUnknown(browser, kit, file, source) {
  const fresh = { file, status: "new", freed: [], findings: [] };
  if (!wasSet(source)) return fresh;
  const open = async (use) => {
    const session = await openGraphic(browser, kit, source);
    try {
      return session.broken ? null : await use(session);
    } finally {
      await session.close();
    }
  };
  const written = await open(async (session) => {
    await setGraphic(session, kit);
    return { size: [session.size.width, session.size.height], ...(await recordDrawing(session)) };
  });
  if (!written) return fresh; // Refused by the next call of graphic, which says why and writes nothing.
  return open(async (session) => {
    const record = await describe(session, kit, source, true);
    const { source: adopted, freed, changed } = await adoptEdits(session, kit, written);
    if (!changed) return fresh;
    writeInside(dirname(file), basename(file), adopted);
    recordGraphic(dirname(file), basename(file).replace(/\.svg$/i, ""), { ...record, sha256: checksum(adopted), exports: [] });
    return { ...fresh, status: "edited", freed };
  });
}

// Finds out what somebody changed in a file since the tool last wrote it, and lets go of exactly these elements.
// Changes in a drawing that was still being worked on may also come from work that was interrupted. Then nothing is
// written until `isEdited` says that they are a person's.
export async function adoptGraphic(browser, kit, file, { isEdited = false } = {}) {
  const dir = dirname(file);
  const name = basename(file).replace(/\.svg$/i, "");
  const source = readSource(file);
  const record = readRecords(dir)[name];
  if (source === undefined) return { file, status: record ? "edited" : "new", freed: [], findings: [notUtf8] };
  if (!record) return adoptUnknown(browser, kit, file, source);
  if (checksum(source) === record.sha256) return { file, status: "unchanged", freed: [], findings: [] };
  const isOpen = record.finished === false && !isEdited;
  const session = await openGraphic(browser, kit, source, record);
  try {
    if (session.broken) return { file, status: isOpen ? "unfinished" : "edited", freed: [], findings: session.findings };
    const { source: adopted, freed } = await adoptEdits(session, kit, record);
    if (isOpen) return { file, status: "unfinished", freed: [], changed: freed, findings: [] };
    writeInside(dir, basename(file), adopted);
    recordGraphic(dir, name, { ...record, sha256: checksum(adopted), edited: true });
    return { file, status: "edited", freed, findings: [] };
  } finally {
    await session.close();
  }
}

const MARK = "# Written by cc-visuals. Exceptions are the exports a text points to.";

// Git keeps the drawings and their record. Exports can be made again, so only those in `keep` stay.
export function keepExports(dir, keep) {
  const file = join(dir, ".gitignore");
  const old = existsSync(file) ? readFileSync(file, "utf8").trimEnd().split(/\r?\n/) : [MARK];
  if (old[0] !== MARK) return; // Somebody else's rules.
  const others = old.slice(1).filter((line) => !["preview/", "export/*"].includes(line) && !line.startsWith("!export/"));
  const escaped = (name) => name.replace(/[\\*?[\]]/g, "\\$&").replace(/ $/, "\\ ");
  const known = old.filter((line) => line.startsWith("!export/")).map((line) => line.slice("!export/".length).replace(/\\(.)/g, "$1"));
  const names = [...new Set([...known, ...keep.filter((path) => dirname(path) === join(dir, "export")).map((path) => basename(path))])];
  const lines = names.filter((name) => existsSync(join(dir, "export", name))).sort().map((name) => `!export/${escaped(name)}`);
  writeInside(dir, ".gitignore", [MARK, "preview/", "export/*", ...lines, ...others, ""].join("\n"));
}
