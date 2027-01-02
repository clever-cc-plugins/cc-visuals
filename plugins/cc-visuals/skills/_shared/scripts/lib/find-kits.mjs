// Finds the design kits of a project, and design systems beside the one that is audited. Folders that the search of finished
// work leaves out do not count: an old kit in a build is used by nobody.

import { basename, dirname, join, resolve } from "node:path";
import { isInside, isObject } from "./assets.mjs";
import { realPlace } from "./page-approval.mjs";
import { listFiles } from "./project-files.mjs";
import { readForeign } from "./read-values.mjs";

const OF_A_KIT = ["schema", "system", "tokens", "frames"]; // Other tools have files with this name as well.

// `kits` are the paths of kit.json, `others` the folders and token files of other systems, and `unread` has { file, reason }
// for each kit.json that cannot be read. All paths are real ones.
export function findKits({ root, file: own }) {
  const [kits, others, unread] = [[], [], []];
  for (const file of listFiles(root, { most: Infinity }).files) {
    const name = basename(file);
    const path = join(root, file);
    if (!["kit.json", "design-system.json"].includes(name) || path === realPlace(own)) continue;
    let json;
    try {
      json = JSON.parse(readForeign(path));
    } catch (error) {
      if (name === "kit.json") unread.push({ file, reason: error.message });
      continue;
    }
    if (!isObject(json)) continue;
    if (name === "kit.json") OF_A_KIT.some((field) => Object.hasOwn(json, field)) && kits.push(path);
    else if (json.schema === 1 && Array.isArray(json.tokens)) {
      const files = json.tokens.flatMap((entry) => (typeof entry?.file === "string" ? [realPlace(resolve(dirname(path), entry.file))] : []));
      others.push(dirname(path) === root ? path : dirname(path), ...files.filter((each) => isInside(root, each)));
    }
  }
  return { kits, others, unread };
}
