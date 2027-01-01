// Records website pages and sheets as the user has approved them, and names later what has changed.

import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { isObject } from "./assets.mjs";
import { freshImagesFolder } from "./documents.mjs";
import { pluginVersion } from "./export.mjs";
import { FolderError } from "./graphic-files.mjs";
import { SIDES, compareLayout } from "./layout.mjs";
import { compareLook, isLook, lookOf } from "./look.mjs";
import { SECONDS, capture, checkPages, merge, shownViews, withView } from "./pages.mjs";
import { otherTools } from "./samples.mjs";

const RECORD = "approved.json";
const STAGING = ".approval-"; // The beginning of the name of a temporary folder.
const VIEW = /^\d+-(light|dark)$/;

const stemOf = (file) => basename(file, extname(file));
const viewOf = ({ width, mode }) => `${width}-${mode}`;
const pictureOf = (file, view) => `${stemOf(file)}-${view}.png`;
const picturesIn = (entries) => Object.entries(entries).flatMap(([key, { layouts }]) => Object.keys(layouts).map((view) => pictureOf(key, view)));

// The real place of a path, of which the last parts may not exist yet.
export function realPlace(path) {
  return existsSync(path) ? realpathSync(path) : join(realPlace(dirname(path)), basename(path));
}

// How a page is named in the record: by its way from the folder of the pictures, so that both can move together.
const keyOf = (screens, file) => relative(screens, join(realpathSync(dirname(file)), basename(file))).split(sep).join("/");

const isLayout = (layout) => Array.isArray(layout) && layout.every((e) => isObject(e) && typeof e.key === "string" && SIDES.every((side) => Number.isFinite(e[side])));
const isEntry = ([key, entry]) =>
  /\.html?$/i.test(key) &&
  !isAbsolute(key) &&
  isObject(entry) &&
  typeof entry.sheet === "boolean" &&
  isLook(entry.look) &&
  isObject(entry.layouts) &&
  Object.entries(entry.layouts).every(([view, layout]) => VIEW.test(view) && isLayout(layout));

// `entries` maps the names of pages to what was approved, and is null if there is nothing. A damaged record is a
// finding. Nobody may write over it, because it also holds the approvals of other pages.
export function readApproval(screens) {
  const file = join(screens, RECORD);
  if (!existsSync(file)) return { entries: null, findings: [] };
  const refused = (detail) => ({ entries: null, findings: [{ code: "approval-damaged", severity: "block", page: 0, text: file, detail }] });
  try {
    const record = JSON.parse(readFileSync(file, "utf8"));
    if (!isObject(record?.pages)) return refused("This file belongs to something else, for example to the samples of a kit, so nothing was compared or written. Use another folder for --screens.");
    if (Object.entries(record.pages).every(isEntry)) return { entries: record.pages, findings: [] };
  } catch {
    // Reported below, like a record with wrong values.
  }
  return refused("This record cannot be read, perhaps after a merge conflict, so nothing was compared or written. Repair it, or bring back an older version. Otherwise look at all pages, remove this file and approve them again, with --replace <picture> for each picture that is there.");
}

// Approved pages that still exist. The others leave the record with the next approval.
const present = (screens, entries) => Object.fromEntries(Object.entries(entries).filter(([key]) => statSync(join(screens, key), { throwIfNoEntry: false })?.isFile()));

// Two pages whose pictures would have the same name, or undefined. Some systems do not tell capital letters from small ones.
export function sameNames(screens, files, entries = {}) {
  const given = new Map(files.map((file) => [keyOf(screens, file), file]));
  const recorded = Object.keys(present(screens, entries)).filter((key) => !given.has(key)).map((key) => join(screens, key));
  const all = [...files, ...recorded];
  const nameOf = (file) => stemOf(file).toLowerCase();
  return files.map((file, i) => [file, all.slice(i + 1).find((other) => nameOf(other) === nameOf(file))]).find(([, other]) => other);
}

// The pictures that an approval of these pages makes.
export const picturesOf = (system, files, sheet) => files.flatMap((file) => shownViews(system, sheet).map((view) => pictureOf(file, viewOf(view))));

// Writes `files`, a Map of names in `dir` to their content, in their order. Either all of it happens, or everything is
// as before. If not even that works, the temporary folder stays, because it has the earlier files.
function replaceFiles(dir, files) {
  const undo = [];
  let staging;
  try {
    mkdirSync(dir, { recursive: true });
    staging = mkdtempSync(join(dir, STAGING));
    const [fresh, kept] = ["new", "old"].map((kind) => (name) => join(staging, `${kind}-${name}`));
    for (const [name, data] of files) writeFileSync(fresh(name), data);
    for (const name of files.keys()) {
      const isThere = existsSync(join(dir, name));
      if (isThere) copyFileSync(join(dir, name), kept(name)); // A copy, so that there is a file at every moment.
      renameSync(fresh(name), join(dir, name));
      undo.push(() => (isThere ? renameSync(kept(name), join(dir, name)) : rmSync(join(dir, name))));
    }
  } catch (error) {
    const isUndone = undo.reverse().map(succeeds).every(Boolean);
    if (isUndone && staging) succeeds(() => rmSync(staging, { recursive: true }));
    throw new FolderError(`The approval could not be written: ${error.message}. ${isUndone ? "Nothing has changed, an earlier approval is still there." : `Not everything could be put back. The earlier files are in ${staging}, with "old-" before their names: put them back by hand.`}`);
  }
  succeeds(() => rmSync(staging, { recursive: true })); // The approval is complete. A folder that stays is named.
}

function succeeds(work) {
  try {
    work();
    return true;
  } catch {
    return false;
  }
}

const leftover = (text, detail) => ({ code: "approval-leftover", severity: "warn", page: 0, text, detail });
const stagingLeft = (screens) =>
  (existsSync(screens) ? readdirSync(screens) : [])
    .filter((name) => name.startsWith(STAGING))
    .map((name) => leftover(name, "An approval that broke off, or could not clean up, left this folder. Files in it that begin with old- are earlier pictures. Look whether one is missed, then remove the folder."));

// Checks the pages and records them, unless something blocks: then nothing is written for any of them. `entries` come
// from `readApproval`. `written` and `removed` are names in the folder `screens`. A picture there that no entry has
// is somebody else's, unless `replace` names it.
export async function approvePages(browser, info, system, files, { packageDir, sheet = false, screens, entries, replace = [], dataDir }) {
  const known = new Set([...picturesIn(entries), ...replace]);
  const foreign = picturesOf(system, files, sheet).filter((name) => !known.has(name) && lstatSync(join(screens, name), { throwIfNoEntry: false }));
  if (foreign.length) return { pages: [], findings: [{ code: "picture-foreign", severity: "block", page: 0, text: foreign.join(", "), detail: "The approval would replace these files, but they are not in its record, so nothing was checked or written. Move them away, or choose another folder for --screens. If they are pictures of an earlier approval that lost its record, name each with --replace <picture>." }, ...stagingLeft(screens)], written: [], removed: [] };
  const checked = await checkPages(browser, system, files, { packageDir, sheet, record: true, screens, dataDir });
  const pages = checked.map(({ file, findings }) => ({ file, findings }));
  if (pages.some(({ findings }) => findings.some((f) => f.severity === "block"))) return { pages, findings: stagingLeft(screens), written: [], removed: [] };

  const approval = { pluginVersion: pluginVersion(), browser: { kind: info.kind, version: info.version }, systemVersion: system.version, sheet, look: lookOf(system) };
  const now = checked.map(({ file, pictures }) => [keyOf(screens, file), { ...approval, layouts: Object.fromEntries(pictures.map((picture) => [viewOf(picture), picture.layout])) }]);
  const all = Object.fromEntries(Object.entries({ ...present(screens, entries), ...Object.fromEntries(now) }).sort(([a], [b]) => (a < b ? -1 : 1)));
  const written = new Map(checked.flatMap(({ file, pictures }) => pictures.map((picture) => [pictureOf(file, viewOf(picture)), picture.data])));
  written.set(RECORD, `${JSON.stringify({ pages: all }, null, 2)}\n`); // Last, because it says that the pictures are there.
  const needed = new Set(picturesIn(all));
  const outdated = [...new Set(picturesIn(entries))].filter((name) => !needed.has(name) && lstatSync(join(screens, name), { throwIfNoEntry: false })?.isFile());
  replaceFiles(screens, written);
  const removed = outdated.filter((name) => succeeds(() => rmSync(join(screens, name)))); // Only now, because the old record still names them.
  const stuck = outdated.filter((name) => !removed.includes(name)).map((name) => leftover(name, "No approved page has this picture any more, but it could not be removed. Remove it by hand."));
  return { pages, findings: [...stagingLeft(screens), ...stuck], written: [...written.keys()], removed };
}

// Opens a page in the views people get pictures of. What a check would find is not looked for.
async function lookAgain(browser, view, deadline, before) {
  return withView(browser, view, deadline, async (session) => {
    const { unfit, layout, data } = await capture(session, view.width);
    return { data, findings: [...session.findings, ...unfit, ...(before && !unfit.length ? compareLayout(before, layout) : [])] };
  });
}

// Names what differs from the approval, with pictures of every page that has a finding: `approved` in the folder
// `screens` and `now` in the folder of the tool. What does not exist is null.
export async function comparePages(browser, info, system, files, { packageDir, sheet = false, screens, entries, dataDir }) {
  const look = lookOf(system);
  const pages = [];
  const stale = new Map();
  for (const file of files.map((path) => resolve(path))) {
    const key = keyOf(screens, file);
    const entry = Object.hasOwn(entries, key) ? entries[key] : null;
    const deadline = performance.now() + SECONDS * 1000;
    const views = [];
    for (const view of shownViews(system, entry?.sheet ?? sheet)) views.push({ ...view, ...(await lookAgain(browser, { file, packageDir: packageDir ?? system.root, system, ...view }, deadline, entry?.layouts[viewOf(view)])) });
    const modes = [...new Set(views.map(({ mode }) => mode))];
    const unapproved = { code: "sample-unapproved", severity: "warn", page: 0, text: key, detail: "This page was never approved, so it was not compared. Look at it and run page --approve." };
    const recorded = Object.keys(entry?.layouts ?? {});
    const unseen = entry ? views.filter((view) => !recorded.includes(viewOf(view))).map(({ width, mode }) => `${width} px in ${mode}`) : [];
    const incomplete = { ...unapproved, detail: `This page was approved without pictures at ${unseen.join(" and ")}, so these were not compared. The design system got this mode since, or an earlier version of the tool did not open it. Look at them and run page --approve again.` };
    const missing = recorded.map((view) => pictureOf(file, view)).filter((name) => !existsSync(join(screens, name)));
    const findings = [...(entry ? compareLook(entry.look, look) : [unapproved]), ...(unseen.length ? [incomplete] : []), ...merge(views, modes), ...missing.map((name) => ({ code: "picture-missing", severity: "warn", page: 0, text: name, detail: "This approved picture is not in the folder any more, so nobody can see how the page was. Bring it back from an older version, or look at the page and approve it again." }))];
    pages.push({ file, findings, views, recorded });
    const other = otherTools(entry?.pluginVersion, entry?.browser, info);
    if (other) stale.set(other, [...(stale.get(other) ?? []), key]);
  }
  const imagesDir = pages.some(({ findings, views }) => findings.length && views.some(({ data }) => data)) ? freshImagesFolder(screens, dataDir) : null;
  const pictures = ({ file, views, recorded }) => {
    const now = new Map(views.map((view) => [viewOf(view), view.data]));
    return [...new Set([...now.keys(), ...recorded])].map((view) => {
      const [width, mode] = view.split("-");
      const name = pictureOf(file, view);
      if (now.get(view)) writeFileSync(join(imagesDir, name), now.get(view));
      return { width: Number(width), mode, approved: recorded.includes(view) && existsSync(join(screens, name)) ? join(screens, name) : null, now: now.get(view) ? join(imagesDir, name) : null };
    });
  };
  return { pages: pages.map((page) => ({ file: page.file, findings: page.findings, pictures: page.findings.length ? pictures(page) : [] })), findings: [...stale].map(([other, keys]) => ({ code: "samples-stale", severity: "warn", page: 0, text: keys.join(", "), detail: `Approved with ${other}. If something moved, this can be the reason, and not a change of the page.` })) };
}
