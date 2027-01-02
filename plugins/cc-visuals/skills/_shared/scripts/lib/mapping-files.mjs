// Reads a mapping and the files that it names, for an import and for the comparison of copies.

import { existsSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { isInside, isObject, isText, pathTools } from "./assets.mjs";
import { realPlace } from "./page-approval.mjs";
import { EXTENSIONS, readForeign, readJsonTree, readValues, typeOfFile } from "./read-values.mjs";

export const noValuesIn = (type) => `there are no values in this file${type === "css" ? "; only custom properties such as --name are read" : ""}`;

export const readMapping = (file) => {
  const mapping = readJsonTree(readForeign(file));
  if (!isObject(mapping)) throw new Error("must be an object");
  return mapping;
};

// The files of a mapping as `sources`, each { name, path, problem, message, text, found }. `path` is the real place and `found`
// the answer of readValues. `problem` is "form" if the mapping is wrong, "missing", "unreadable" or "empty". For an import each of
// them is an error, and `read` is what it needs: a Map from the names to the values. `inputs` are all files that were opened.
export function readMappingFiles(mapping, file, root) {
  const errors = [];
  const fail = (field, message) => void errors.push({ field, message });
  const files = isObject(mapping.files) ? Object.entries(mapping.files) : [];
  if (!files.length) fail("files", 'at least one file is required, such as { "main": "tokens.json" }');
  const folder = dirname(resolve(file));
  const tools = pathTools(folder, root, fail);
  const inputs = [file];
  const sources = files.map(([name, given]) => {
    const field = `files.${name}`;
    const count = errors.length;
    const source = { name, path: isText(given) ? realPlace(resolve(folder, given)) : undefined };
    if (!/^[\w-]+$/.test(name)) fail(field, "a name of a file here uses letters, digits, hyphens and underscores");
    const isNamed = errors.length === count;
    const target = tools.file(field, given, EXTENSIONS);
    if (target) {
      inputs.push(target);
      try {
        source.text = readForeign(target);
        source.found = readValues(source.text, typeOfFile(target));
        if (!source.found.values.length) {
          source.problem = "empty";
          throw new Error(noValuesIn(typeOfFile(target)));
        }
      } catch (error) {
        source.problem ??= "unreadable";
        fail(field, `${given}: ${error.message}`);
      }
    } else if (isNamed && source.path && isInside(root, source.path) && EXTENSIONS.some((end) => source.path.toLowerCase().endsWith(end)) && !(existsSync(source.path) && statSync(source.path).isDirectory())) source.problem = "missing";
    if (!isNamed || (!target && !source.problem)) source.problem = "form";
    return Object.assign(source, { message: errors[count]?.message });
  });
  return { sources, errors, inputs, read: new Map(sources.filter(({ found, problem }) => found && problem !== "empty" && problem !== "unreadable").map(({ name, found }) => [name, found])) };
}
