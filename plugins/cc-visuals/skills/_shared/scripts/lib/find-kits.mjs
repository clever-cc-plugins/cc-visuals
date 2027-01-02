// Finds the design kits of a project, and design systems beside the one that is audited. Folders that the search of finished
// work leaves out do not count: an old kit in a build is used by nobody. But a kit there may be in use, so it is named.

import { readdirSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { isInside, isObject } from "./assets.mjs";
import { realPlace } from "./page-approval.mjs";
import { listFiles } from "./project-files.mjs";
import { readForeign } from "./read-values.mjs";

const [KIT, INDEX] = ["kit.json", "design-system.json"];
const OF_A_KIT = ["schema", "system", "tokens", "frames"]; // Other tools have files with this name as well.
const PACKAGES = ["node_modules", ".venv"]; // Too large to look through.

// Each kit.json and design-system.json in the project, also in folders that a search leaves out, and `closed`, a list of
// { file, why } with the places where nobody can look.
function lookEverywhere(root) {
  const [found, closed] = [[], []];
  const open = [""];
  while (open.length) {
    const folder = open.pop();
    let entries;
    try {
      entries = readdirSync(join(root, folder), { withFileTypes: true });
    } catch {
      closed.push({ file: folder || ".", why: "this folder cannot be opened" });
      continue;
    }
    for (const entry of entries) {
      const file = folder ? `${folder}/${entry.name}` : entry.name;
      if ([KIT, INDEX].includes(entry.name) && !entry.isDirectory()) found.push(file);
      else if (PACKAGES.includes(entry.name)) closed.push({ file, why: "this folder holds packages, and nobody looked for kits in it" });
      else if (entry.isDirectory() && entry.name !== ".git") open.push(file);
      else if (entry.isSymbolicLink()) {
        try {
          const path = join(root, file);
          if (statSync(path).isDirectory() && !isInside(root, realpathSync(path))) closed.push({ file, why: "this link leads out of the project" });
        } catch {
          closed.push({ file, why: "this link cannot be followed" });
        }
      }
    }
  }
  return { found, closed };
}

// Whether the content of a file is that of a kit or a system.
const isOurs = (name, json) => isObject(json) && (name === KIT ? OF_A_KIT.some((field) => Object.hasOwn(json, field)) : json.schema === 1 && Array.isArray(json.tokens));

// `kits` are the paths of kit.json, `others` the folders and token files of other systems, and `unread` has { file, reason }
// for each kit.json that cannot be read. `broken` has { file, why } for each index that cannot be read, and `skipped` the
// same for each place that holds a kit or a system, or could hold one, and was not looked at. All paths are real ones.
export function findKits({ root, file: own }) {
  const [kits, others, unread, broken, skipped] = [[], [], [], [], []];
  const searched = listFiles(root, { most: Infinity });
  const listed = new Set(searched.files);
  const reasons = new Map(searched.skipped.map(({ file, why }) => [file, why.split(";")[0]])); // Without advice for the search of the work.
  const { found, closed } = lookEverywhere(root);
  for (const file of found.sort()) {
    const name = basename(file);
    const path = join(root, file);
    if (path === realPlace(own)) continue;
    const isListed = listed.has(file);
    let [json, problem] = [];
    try {
      if (!isInside(root, realPlace(path))) throw new Error("it leads out of the project");
      json = JSON.parse(readForeign(path));
    } catch (error) {
      problem = error.message;
    }
    if (!isListed && (problem || isOurs(name, json))) {
      const steps = file.split("/");
      const reason = steps.map((_, i) => reasons.get(steps.slice(0, i + 1).join("/"))).find(Boolean) ?? "Git ignores it";
      skipped.push({ file, why: `${reason}, so this ${name === KIT ? "kit" : "design system"} was not looked at` });
    } else if (isListed && problem) {
      if (name === KIT) unread.push({ file, reason: problem });
      else broken.push({ file, why: `this index of a design system cannot be read, so its files count as finished work: ${problem}` });
    } else if (isListed && name === KIT && !isObject(json)) skipped.push({ file, why: "this file holds no object, so it was taken for one of another tool" });
    else if (isListed && isOurs(name, json)) {
      if (name === KIT) kits.push(path);
      else {
        const files = json.tokens.flatMap((entry) => (typeof entry?.file === "string" ? [realPlace(resolve(dirname(path), entry.file))] : []));
        others.push(dirname(path) === root ? path : dirname(path), ...files.filter((each) => isInside(root, each)));
      }
    }
  }
  return { kits, others, unread, broken, skipped: [...skipped, ...closed.sort((a, b) => (a.file < b.file ? -1 : 1))] };
}
