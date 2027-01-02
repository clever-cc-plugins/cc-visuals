// Brings the checks of a design system together: the system itself, its exceptions, and the finished work of the project.

import { existsSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { isInside } from "./assets.mjs";
import { checkExceptions } from "./check-exceptions.mjs";
import { NOT_SEEN, checkSystem } from "./check-system.mjs";
import { checkWork } from "./check-work.mjs";
import { importsOf } from "./deviations.mjs";
import { shownIn } from "./exceptions.mjs";
import { findKits } from "./find-kits.mjs";
import { realPlace } from "./page-approval.mjs";
import { listFiles } from "./project-files.mjs";

export const PARTS = ["system", "exceptions", "work"];
const NOT_SEARCHED = "This search does not read pictures, PDF and Office files, or colors written as hwb(), lab(), lch() and color(). If the project has any, look at them by eye. Nobody searched the places under leftOut and sources for wrong colors either.";

// What is no finished work, as real paths: the system, its exceptions, the kits and other systems. If one of them lies in
// the root of the project, its folder is the whole project, so only its own files are left out, with the reports and drafts that the skills write there.
function leftOutOf({ dir, root, file, index, rules }, exceptions, { kits, others }) {
  const folders = [dir, ...kits.map(dirname)].map(realPlace).filter((folder) => folder !== root);
  const files = [file, ...["exceptions.json", "audit.md", "import.md", "drafts"].map((name) => join(dir, name)), ...index.tokens.map((entry) => resolve(dir, entry.file)), ...rules, ...exceptions.files.map(({ path }) => path), ...kits, ...others];
  const all = [...new Set([...folders, ...files.filter(existsSync).map(realPlace)])];
  return all.filter((path) => !all.some((other) => other !== path && isInside(other, path)));
}

// `exceptions` is the answer of readExceptions, without errors. `parts` are names from PARTS, and `within` are files or
// folders, to which the search of the work is narrowed. The answer has everything that was found.
export function auditSystem(system, exceptions, { parts = PARTS, within = [] } = {}) {
  const shown = shownIn(system.root);
  const project = parts.some((part) => part !== "exceptions") ? findKits(system) : undefined;
  const auditWork = () => {
    const unread = [];
    const imports = importsOf(system, (path, why) => unread.push({ file: shown(path), why: `this import cannot be read, so its sources count as finished work: ${why}` }));
    const sources = [...new Set(imports.flatMap(({ files }) => files.sources.map(({ path }) => path)))].filter(existsSync);
    const leftOut = leftOutOf(system, exceptions, project);
    const { files, skipped } = listFiles(system.root, { only: within, skip: [...leftOut, ...sources] });
    const work = checkWork(system, { files, accepted: exceptions.values, inFull: true });
    return { ...work, skipped: [...unread, ...project.broken, ...skipped, ...work.skipped], sources: sources.map(shown).sort(), leftOut: leftOut.map(shown).sort(), notSearched: NOT_SEARCHED };
  };
  // Across all copies, what blocks comes first, so that no list of warnings hides it.
  const auditExceptions = () => {
    const { findings, copies } = checkExceptions(system, exceptions, { inFull: true });
    return { findings: findings.toSorted((a, b) => (b.severity === "block") - (a.severity === "block")), copies };
  };
  const auditItself = () => ({ findings: checkSystem(system, exceptions, project), rules: [...new Set(system.rules.map((path) => shown(realpathSync(path))))], kits: project.kits.map(shown), skipped: project.skipped, notSearched: NOT_SEEN });
  const answer = { version: system.version };
  if (parts.includes("exceptions")) answer.exceptions = auditExceptions();
  answer.warnings = system.warnings;
  if (parts.includes("system")) answer.system = auditItself();
  if (parts.includes("work")) answer.work = auditWork();
  return answer;
}
