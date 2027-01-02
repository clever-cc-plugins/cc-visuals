// Says whether a file still has a value because it is a source of the system, which deviates from it on purpose.

import { readFileSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { isObject, isText } from "./assets.mjs";
import { valuesFor } from "./import-values.mjs";
import { readMapping, readMappingFiles } from "./mapping-files.mjs";
import { realPlace } from "./page-approval.mjs";
import { mergeTokens, readTokens, tokenNames } from "./tokens.mjs";

const IMPORT = "import.json";
const takenKey = (path, to, { step, hex }) => JSON.stringify([path, to, step ?? null, hex ?? null]);

// As loadSystem has read them.
export const tokenFiles = ({ dir, index }) => index.tokens.map(({ file }) => ({ file, path: realPlace(resolve(dir, file)), json: JSON.parse(readFileSync(resolve(dir, file), "utf8")) }));

// The tokens as they were before a later file deviates from an earlier one, one Map for each file that could do so. A
// reference to such a token then leads to the earlier value as well.
function earlierTokens(parts) {
  const without = (node, names, path = []) =>
    Object.fromEntries(Object.entries(node).flatMap(([key, child]) => {
      const own = [...path, key];
      if (!isObject(child) || (key.startsWith("$") && key !== "$root")) return [[key, child]];
      return names.has(own.join(".")) && isText(child.$extensions?.["cc-visuals"]?.deviates) ? [] : [[key, Object.hasOwn(child, "$value") ? child : without(child, names, own)]];
    }));
  return parts.slice(1).map((_, i) => {
    const kept = parts.slice(0, i + 1);
    const names = new Set(kept.flatMap(({ json }) => tokenNames(json)));
    const later = parts.slice(i + 1).map(({ file, json }) => ({ file, json: without(json, names) }));
    return readTokens(mergeTokens([...kept, ...later]).json, { wide: true }).tokens;
  });
}

// The mappings of the imports of the system, each as { mapping, files }, with the files as readMappingFiles gives them. A
// mapping that only compares a copy has the same form, so one counts by its name or by a source that the index knows.
export function importsOf({ dir, root, sources }, addUnread) {
  const folder = realPlace(dir);
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (!entry.isFile() || extname(path) !== ".json") return [];
    let mapping;
    try {
      mapping = readMapping(path);
    } catch (error) {
      if (entry.name === IMPORT) addUnread(path, error.message); // Of another file nobody knows what it was.
      return [];
    }
    if (!Array.isArray(mapping.take) || !(entry.name === IMPORT || (isText(mapping.source) && Object.hasOwn(sources, mapping.source)))) return [];
    const files = readMappingFiles(mapping, path, root);
    for (const { name, problem, message } of files.sources) if (problem && problem !== "empty") addUnread(path, `files.${name}: ${message}`);
    return files.sources.some(({ problem }) => problem === "form") ? [] : [{ mapping, files }];
  });
}

// What the imports of the system take: a key for each value with its name in the file, and one with its color.
const importedValues = (system, addUnread) =>
  importsOf(system, addUnread).flatMap(({ mapping, files }) =>
    valuesFor(mapping, files.read).values.flatMap(({ from, to, css }) => {
      const end = from.indexOf(":");
      const path = files.sources.find(({ name }) => name === from.slice(0, end)).path;
      return [takenKey(path, to, { step: from.slice(end + 1) }), takenKey(path, to, { hex: css.slice(0, 7) })];
    }),
  );

// Gives a function that says whether a value of the file `path` is the one that the token `name` had before the system
// deviated from it, and comes from this file: `isEqual` compares it with a token, and `place` is { step },
// its name in the file, or { hex }, its color. `addUnread(path, reason)` is told which import could not be read.
export function deviationFinder(system, addUnread) {
  const parts = tokenFiles(system);
  const earlier = earlierTokens(parts);
  const namesOf = new Map(parts.map(({ path, json }) => [path, new Set(tokenNames(json))]));
  const imported = new Set(importedValues(system, addUnread));
  return ({ path, name, isEqual, place }) =>
    earlier.some((before) => {
      if (!before.has(name) || !isEqual(before.get(name))) return false;
      const chain = [];
      for (let at = name; at; at = before.get(at)?.refersTo) chain.push(at);
      return chain.some((at) => namesOf.get(path)?.has(at) || imported.has(takenKey(path, at, place)));
    });
}
