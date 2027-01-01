// The values that make up the look of a kit or a design system, and what changed between two records of them.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { isObject } from "./assets.mjs";

// Git may check out an SVG with other line endings on another computer, which changes nothing in the picture.
function hashOf(file) {
  const data = readFileSync(file, "latin1"); // One character for each byte.
  return createHash("sha256").update(extname(file).toLowerCase() === ".svg" ? data.replaceAll("\r\n", "\n") : data, "latin1").digest("hex");
}

// All texts in nested objects and lists, each with its path, such as palettes.categories[0].
function valuesIn(path, value) {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, i) => valuesIn(`${path}[${i}]`, item));
  return Object.entries(value).flatMap(([key, item]) => valuesIn(`${path}.${key}`, item));
}

// Several files may share a family, weight and style, for example one for each script. Their order says nothing.
function fontValues(fonts) {
  const values = {};
  for (const { family, weight, style, installed, file } of fonts) (values[`fonts.${family} ${weight} ${style}`] ??= []).push(installed ? "installed" : hashOf(file));
  return Object.entries(values).map(([name, found]) => [name, found.sort().join(", ")]);
}

// What the parts in use show instead of a logo.
const logoValues = ({ worlds, worldLogos }) =>
  Object.entries(worlds).flatMap(([world, parts]) =>
    Object.keys(parts).flatMap((part) => Object.entries(worldLogos[world][part]).filter(([from, to]) => from !== to).map(([from, to]) => [`worldLogos.${world}.${part}.${from}`, to])),
  );

// `source` is a loaded kit or a loaded design system. No value names a path, so the project may move.
export function lookOf(source) {
  const tokens = [...source.tokens].map(([name, { css }]) => [`tokens.${name}`, css]);
  return Object.fromEntries([
    ...(source.roles
      ? [["defaultWorld", source.defaultWorld], ...valuesIn("roles", source.roles), ...tokens.filter(([name]) => !name.startsWith("tokens.role."))]
      : [...valuesIn("worlds", source.worlds), ...valuesIn("palettes", source.palettes), ...tokens, ...logoValues(source)]),
    ...fontValues(source.fonts),
    ...(source.fallbackFonts.length ? [["fallbackFonts", source.fallbackFonts.join(", ")]] : []),
    ...Object.entries(source.logos).map(([name, { file }]) => [`logos.${name}`, hashOf(file)]),
  ]);
}

// Whether a record that was read from a file can be compared.
export const isLook = (value) => isObject(value) && Object.values(value).every((text) => typeof text === "string");

// The hashes stay in the record. They say nothing to a reader.
function difference(before, now) {
  const [old, current] = [before, now].map((value) => value.replace(/\b[0-9a-f]{64}\b/g, "a file"));
  return old === current ? "The content of the file changed." : `Approved: ${old}. Now: ${current}.`;
}

// A token that is new is no finding: nothing approved can have used it, and the pictures are compared as well.
export function compareLook(before, now) {
  const valueIn = (look, name) => (Object.hasOwn(look, name) ? look[name] : "not there");
  return [...new Set([...Object.keys(before), ...Object.keys(now)])]
    .filter((name) => valueIn(before, name) !== valueIn(now, name) && (Object.hasOwn(before, name) || !name.startsWith("tokens.")))
    .map((name) => ({ code: "look-changed", severity: "block", page: 0, text: name, detail: difference(valueIn(before, name), valueIn(now, name)) }));
}
