// Brings the checks of a design system together: the system itself, its exceptions, and the finished work of the project.

import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { isInside } from "./assets.mjs";
import { checkExceptions } from "./check-exceptions.mjs";
import { checkSystem } from "./check-system.mjs";
import { checkWork } from "./check-work.mjs";
import { shownIn } from "./exceptions.mjs";
import { filesNamed } from "./find-uses.mjs";
import { realPlace } from "./page-approval.mjs";
import { listFiles } from "./project-files.mjs";

export const PARTS = ["system", "exceptions", "work"];
const MOST_SHOWN = 50; // Of each list, and of the findings with the same code.
const [MOST_WRITTEN, MOST_PLACES, MOST_FOLDERS] = [5, 2, 3]; // Of each color or font.
const NOT_SEARCHED = "This search does not read pictures, PDF and Office files, or colors written as hwb(), lab(), lch() and color(). If the project has any, look at them by eye.";

// What is no finished work, as real paths: the system, its exceptions and the kits. If the index or a kit lies in the root
// of the project, its folder is the whole project, so only its own files are left out.
function leftOutOf({ dir, root, file, index, rules }, exceptions) {
  const kits = filesNamed(["kit.json"], root);
  const folders = [dir, ...kits.map(dirname)].map(realPlace).filter((folder) => folder !== root);
  const files = [file, join(dir, "exceptions.json"), ...index.tokens.map((entry) => resolve(dir, entry.file)), ...rules, ...exceptions.files.map(({ path }) => path), ...kits].filter(existsSync).map(realPlace);
  const all = [...new Set([...folders, ...files])];
  return all.filter((path) => !folders.some((folder) => folder !== path && isInside(folder, path)));
}

// `exceptions` is the answer of readExceptions, without errors. `parts` are names from PARTS, and `within` are files or
// folders, to which the search of the work is narrowed. The answer has everything that was found.
export function auditSystem(system, exceptions, { parts = PARTS, within = [] } = {}) {
  const auditWork = () => {
    const skip = leftOutOf(system, exceptions);
    const { files, skipped } = listFiles(system.root, { only: within, skip });
    const work = checkWork(system, { files, accepted: exceptions.values });
    return { ...work, skipped: [...skipped, ...work.skipped], leftOut: skip.map(shownIn(system.root)).sort(), notSearched: NOT_SEARCHED };
  };
  // Across all copies, what blocks comes first, so that no list of warnings hides it.
  const auditExceptions = () => {
    const { findings, copies } = checkExceptions(system, exceptions);
    return { findings: findings.toSorted((a, b) => (b.severity === "block") - (a.severity === "block")), copies };
  };
  const checks = { system: () => ({ findings: checkSystem(system, exceptions) }), exceptions: auditExceptions, work: auditWork };
  return { version: system.version, warnings: system.warnings, ...Object.fromEntries(PARTS.filter((part) => parts.includes(part)).map((part) => [part, checks[part]()])) };
}

// The first entries of a list under `name`, and under `rest` how many more there are.
const cut = (list, name, rest) => ({ [name]: list.slice(0, MOST_SHOWN), ...(list.length > MOST_SHOWN && { [rest]: list.length - MOST_SHOWN }) });

function shortFindings(findings) {
  return [...Map.groupBy(findings, ({ code }) => code).values()].flatMap((same) => {
    const rest = same.length - MOST_SHOWN;
    const { code, severity } = same[0];
    return [...same.slice(0, MOST_SHOWN).map(({ tokens, ...finding }) => finding), ...(rest > 0 ? [{ code, severity, page: 0, text: "", detail: `${rest.toLocaleString("en")} more entries of this kind. --out <file.json> writes all of them into a file.` }] : [])];
  });
}

// The same answer, short enough to be read. A color has `written` only if it stands somewhere in another form.
export function shorten({ system, exceptions, work, ...rest }) {
  const colors = work?.colors.map(({ written, folders, places, nearest, ...color }) => ({
    ...color,
    ...(written.some((form) => form !== color.hex) && { written: written.length > MOST_WRITTEN ? [...written.slice(0, MOST_WRITTEN), `and ${written.length - MOST_WRITTEN} more`] : written }),
    folders: folders.slice(0, MOST_FOLDERS).map(({ folder, count }) => `${folder} (${count})`),
    places: places.slice(0, MOST_PLACES),
    nearest: nearest && `${nearest.token} ${nearest.hex}, ${Number(nearest.distance.toFixed(1))} away`,
  }));
  const fonts = work?.fonts.map((font) => ({ ...font, places: font.places.slice(0, MOST_PLACES) }));
  return {
    ...rest,
    ...(system && { system: { findings: shortFindings(system.findings) } }),
    ...(exceptions && { exceptions: { findings: shortFindings(exceptions.findings), ...cut(exceptions.copies, "copies", "moreCopies") } }),
    ...(work && { work: { ...cut(colors, "colors", "more"), ...cut(fonts, "fonts", "moreFonts"), searched: work.searched, ...cut(work.skipped, "skipped", "moreSkipped"), ...cut(work.leftOut, "leftOut", "moreLeftOut"), notSearched: work.notSearched } }),
  };
}
