// Reads the exceptions of a design system: files that stay beside it, and values that are accepted at some places. Their
// register is exceptions.json beside the index. What the entries say is checked in check-exceptions.mjs.

import { lstatSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { isInside, isObject, isText } from "./assets.mjs";
import { hexOf, isUnreadColor } from "./find-colors.mjs";
import { mappingProblems } from "./import-values.mjs";
import { readMapping, readMappingFiles } from "./mapping-files.mjs";
import { realPlace } from "./page-approval.mjs";
import { readForeign, readJsonTree } from "./read-values.mjs";

const REGISTER = "exceptions.json";
const FIELDS = { register: ["files", "values"], files: ["file", "kind", "compare", "colors", "why", "asOf"], values: ["value", "in", "why", "asOf"] };

const isWild = (step) => step.includes("*");

// Whether `items` fit a pattern in which `any` stands for any number of them. It only ever goes back to the last `any`, so
// that no pattern runs endlessly.
function fitsAll(pattern, items, any, isSame) {
  let [at, i, last, from] = [0, 0, -1, 0];
  while (i < items.length) {
    if (at < pattern.length && pattern[at] === any) [last, from] = [at++, i];
    else if (at < pattern.length && isSame(pattern[at], items[i])) [at, i] = [at + 1, i + 1];
    else if (last >= 0) [at, i] = [last + 1, ++from];
    else return false;
  }
  while (pattern[at] === any) at++;
  return at === pattern.length;
}
const fitsStep = (pattern, step) => fitsAll(pattern, step, "*", (a, b) => a === b);

export const kindAt = (path) => {
  try {
    const info = statSync(path, { throwIfNoEntry: false });
    return info && (info.isDirectory() ? "folder" : "file");
  } catch {
    return "file"; // Something is there. Why it cannot be read is said when it is read.
  }
};

export const shownIn = (root) => (path) => relative(root, path).split(sep).join("/");
// An object with something in it, or nothing.
const filled = (value) => (isObject(value) && Object.keys(value).length ? value : undefined);

// `system` is what loadSystem gives. `files` are { at, file, path, kind, why, asOf } with `mapping` or `colors` for a copy:
// `file` goes from the root of the project and `path` is the real place. A `mapping` is { path, file, json,
// sources }, with the files as readMappingFiles gives them, or { path, file, unread } with the reason. `values` are { at,
// value, places, fits(file), why, asOf }, as checkWork takes them. `errors` name the field. Only what has no error is in the
// lists.
export function readExceptions({ dir, root }) {
  const [files, values, errors] = [[], [], []];
  const fail = (field, message) => void errors.push({ field, message });
  const shown = shownIn(root);
  const placeOf = (field, path, from) => {
    if (!isText(path)) return fail(field, "a path is required");
    if (isAbsolute(path)) return fail(field, `"${path}" is an absolute path, which fits one computer only; begin at the folder of the index`);
    const place = realPlace(resolve(from, path));
    return isInside(root, place) ? place : fail(field, `"${path}" is outside the project`);
  };

  const register = join(dir, REGISTER);
  let json;
  try {
    if (!lstatSync(register, { throwIfNoEntry: false })) return { files, values, errors };
    const path = placeOf(REGISTER, REGISTER, dir);
    if (path) json = readJsonTree(readForeign(path));
    if (json && !isObject(json)) json = fail(REGISTER, "must be an object");
  } catch (error) {
    fail(REGISTER, error.message);
  }
  if (!json) return { files, values, errors };

  // Whether an object has known fields only, a reason, and a date that is a text.
  const checkFields = (kind, object, at) => {
    const count = errors.length;
    for (const field of Object.keys(object).filter((name) => !FIELDS[kind].includes(name))) fail(`${at}${field}`, `is unknown here; possible are ${FIELDS[kind].join(", ")}`);
    if (kind === "register") return;
    if (!isText(object.why)) fail(`${at}why`, "the reason is required");
    if (object.asOf !== undefined && !isText(object.asOf)) fail(`${at}asOf`, 'must be a text such as "2026-04-02"');
    return errors.length === count;
  };
  const entriesOf = (kind) => {
    const list = json[kind] ?? [];
    if (!Array.isArray(list)) return fail(kind, "must be a list") ?? [];
    return list.flatMap((entry, i) => (isObject(entry) ? [{ entry, at: `${kind}[${i}]` }] : (fail(`${kind}[${i}]`, "must be an object") ?? [])));
  };
  checkFields("register", json, "");

  const mappings = new Map(); // Several files can share one.
  const readAt = (path) => {
    const mapping = { path, file: shown(path), problems: [] };
    try {
      mapping.json = readMapping(path);
    } catch (error) {
      return { ...mapping, unread: kindAt(path) ? error.message : "it does not exist" };
    }
    const add = (field, message) => void mapping.problems.push(`${field}: ${message}`);
    mapping.sources = readMappingFiles(mapping.json, path, root).sources;
    for (const { name, path: target, problem, message } of mapping.sources) {
      if (isText(mapping.json.files[name]) && isAbsolute(mapping.json.files[name])) add(`files.${name}`, `"${mapping.json.files[name]}" is an absolute path, which fits one computer only`);
      else if (target && !isInside(root, target)) add(`files.${name}`, `"${mapping.json.files[name]}" is outside the project`);
      else if (problem === "form") add(`files.${name}`, message);
    }
    if (!mapping.sources.length) add("files", "at least one file is required");
    if (!mapping.json.take?.length) add("take", "at least one line is required");
    for (const { field, message } of mappingProblems(mapping.json)) add(field, message);
    return mapping;
  };
  const mappingAt = (field, given, file) => {
    const path = placeOf(field, given, dir);
    if (!path) return;
    if (!mappings.has(path)) mappings.set(path, readAt(path));
    const mapping = mappings.get(path);
    if (mapping.unread) return mapping;
    for (const problem of mapping.problems) fail(field, `${given}, ${problem}`);
    if (mapping.problems.length) return;
    return mapping.sources.some((source) => source.path === file) ? mapping : fail(field, `${given} does not name ${shown(file)} under "files", so this file would not be compared`);
  };
  const colorsAt = (field, given) => {
    if (!filled(given)) return fail(field, 'at least one color is required, such as { "#2b4a6f": "color.slate" }');
    const count = errors.length;
    for (const [code, token] of Object.entries(given)) {
      if (!hexOf(code)) fail(`${field}.${code}`, "is no color that can be read; hex codes, rgb(), hsl(), oklab(), oklch() and names of CSS can");
      if (!isText(token)) fail(`${field}.${code}`, 'the name of a token is required, such as "color.slate"');
    }
    return errors.length === count ? Object.entries(given) : undefined;
  };

  const seen = new Map();
  for (const { entry, at } of entriesOf("files")) {
    const { file, kind, compare, colors, why, asOf } = entry;
    let isFine = checkFields("files", entry, `${at}.`);
    const path = placeOf(`${at}.file`, file, dir);
    if (path && kindAt(path) === "folder") isFine = fail(`${at}.file`, `"${file}" is a folder; name its files one by one`);
    else if (path && seen.has(path)) isFine = fail(`${at}.file`, `this file is there twice, also as ${seen.get(path)}; keep one entry`);
    else if (path) seen.set(path, at);
    const own = { at, file: path && shown(path), path, kind, why, asOf };
    if (kind === "copy") {
      if ((compare === undefined) === (colors === undefined)) isFine = fail(at, 'a copy needs exactly one of "compare" and "colors", to say which value belongs to which token');
      else if (compare !== undefined) isFine = (own.mapping = path && mappingAt(`${at}.compare`, compare, path)) && isFine;
      else isFine = (own.colors = colorsAt(`${at}.colors`, colors)) && isFine;
    } else if (kind === "unread") {
      for (const [field, value] of Object.entries({ compare, colors })) if (value !== undefined) isFine = fail(`${at}.${field}`, 'nothing is compared in a file of the kind "unread"; make it a "copy", or take this out');
    } else isFine = fail(`${at}.kind`, 'must be "copy" or "unread"');
    if (isFine && path) files.push(own);
  }

  // The steps before the first * can lead through a link, so their real place counts.
  const patternAt = (field, pattern) => {
    if (!isText(pattern)) return fail(field, "a path is required");
    if (pattern.endsWith("/")) return fail(field, `"${pattern}" is a folder; for everything in it write "${pattern}**"`);
    if (isAbsolute(pattern)) return fail(field, `"${pattern}" is an absolute path, which fits one computer only; begin at the folder of the index`);
    const steps = pattern.split("/");
    const first = steps.findIndex(isWild);
    const [fixed, wild] = first < 0 ? [steps, []] : [steps.slice(0, first), steps.slice(first)];
    if (wild.some((step) => step === "" || step === "." || step === "..")) return fail(field, `"${pattern}" has an empty step, "." or ".." behind a *; these can stand before it only`);
    if (wild.some((step) => step !== "**" && step.includes("**"))) return fail(field, `"${pattern}" has ** beside other signs; it stands for any number of steps and is a step of its own`);
    const start = placeOf(field, fixed.join("/") || ".", dir);
    if (!start) return;
    if (!wild.length && kindAt(start) === "folder") return fail(field, `"${pattern}" is a folder; for everything in it write "${pattern}/**"`);
    const all = [...shown(start).split("/").filter(Boolean), ...wild];
    return { at: field, pattern, start: shown(start) || ".", fits: (file) => fitsAll(all, file.split("/"), "**", fitsStep) };
  };
  for (const { entry, at } of entriesOf("values")) {
    const { value, why, asOf } = entry;
    let isFine = checkFields("values", entry, `${at}.`);
    if (!isText(value)) isFine = fail(`${at}.value`, "a color or the name of a font family is required");
    else if (!hexOf(value) && !isUnreadColor(value) && /^#|[()]/.test(value.trim())) isFine = fail(`${at}.value`, `"${value}" is no color that can be read; hex codes, rgb(), hsl(), oklab(), oklch() and names of CSS can`);
    else if (!hexOf(value) && !isUnreadColor(value) && value.includes(",")) isFine = fail(`${at}.value`, "one color or one font family is required; give each family an entry of its own");
    if (!Array.isArray(entry.in)) isFine = fail(`${at}.in`, 'a list of the places where the value is accepted is required, such as ["../icons/partner/**"]');
    else if (!entry.in.length) isFine = fail(`${at}.in`, "at least one place is required");
    else {
      const places = entry.in.map((pattern, i) => patternAt(`${at}.in[${i}]`, pattern));
      if (isFine && places.every(Boolean)) values.push({ at, value, places, fits: (file) => places.some(({ fits }) => fits(file)), why, asOf });
    }
  }
  return { files, values, errors };
}
