// The exceptions of a design system: files that stay beside it, and values that are accepted at some places. Reads their
// register, exceptions.json beside the index, and compares the files that hold values of the system with it.

import { lstatSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { isInside, isObject, isText } from "./assets.mjs";
import { canBe, parseColor } from "./color.mjs";
import { colorsIn, familiesIn, hexOf } from "./find-colors.mjs";
import { mappingProblems, valuesFor } from "./import-values.mjs";
import { realPlace } from "./page-approval.mjs";
import { listFiles } from "./project-files.mjs";
import { readForeign, readJsonTree, readValues, typeOfFile } from "./read-values.mjs";
import { mergeTokens, readTokens, tokenNames } from "./tokens.mjs";

const REGISTER = "exceptions.json";
const FIELDS = { register: ["files", "values"], files: ["file", "kind", "compare", "colors", "why", "asOf"], values: ["value", "in", "why", "asOf"] };
const MOST_SHOWN = 50; // Of each code.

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

const kindAt = (path) => {
  try {
    const info = statSync(path, { throwIfNoEntry: false });
    return info && (info.isDirectory() ? "folder" : "file");
  } catch {
    return "file"; // Something is there. Why it cannot be read is said when it is read.
  }
};

const shownIn = (root) => (path) => relative(root, path).split(sep).join("/");
const jsonIn = (path) => {
  const json = readJsonTree(readForeign(path));
  if (!isObject(json)) throw new Error("must be an object");
  return json;
};
// An object with something in it, or nothing.
const filled = (value) => (isObject(value) && Object.keys(value).length ? value : undefined);

// `system` is what loadSystem gives. `files` are { at, file, path, kind, why, asOf } with `mapping` or `colors` for a copy:
// `file` goes from the root of the project and `path` is the real place. `values` are { at, value, places, fits(file), why,
// asOf }, as checkWork takes them. `errors` name the field. Only what has no error is in the lists.
export function readExceptions({ dir, root }) {
  const [files, values, errors] = [[], [], []];
  const fail = (field, message) => void errors.push({ field, message });
  const shown = shownIn(root);
  const placeOf = (field, path, from) => {
    if (!isText(path)) return fail(field, "a path is required");
    const place = realPlace(resolve(from, path));
    return isInside(root, place) ? place : fail(field, `"${path}" is outside the project`);
  };

  const register = join(dir, REGISTER);
  let json;
  try {
    if (!lstatSync(register, { throwIfNoEntry: false })) return { files, values, errors };
    const path = placeOf(REGISTER, REGISTER, dir);
    if (path) json = jsonIn(path);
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
  const readMapping = (path) => {
    const sources = new Map(); // From the name of each file to its real place.
    const problems = [];
    const add = (field, message) => void problems.push(`${field}: ${message}`);
    const mapping = { path, file: shown(path), sources, problems };
    try {
      mapping.json = jsonIn(path);
    } catch (error) {
      problems.push(error.message);
      return mapping;
    }
    for (const [name, file] of Object.entries(filled(mapping.json.files) ?? {})) {
      const field = `files.${name}`;
      if (!/^[\w-]+$/.test(name)) add(field, "a name of a file here uses letters, digits, hyphens and underscores");
      const place = isText(file) ? realPlace(resolve(dirname(path), file)) : undefined;
      if (!place) add(field, "a path is required");
      else if (!isInside(root, place)) add(field, `"${file}" is outside the project`);
      else {
        try {
          typeOfFile(file);
          sources.set(name, place);
        } catch (error) {
          add(field, error.message);
        }
      }
    }
    if (!filled(mapping.json.files)) add("files", "at least one file is required");
    if (!mapping.json.take?.length) add("take", "at least one line is required");
    for (const { field, message } of mappingProblems(mapping.json)) add(field, message);
    return mapping;
  };
  const mappingAt = (field, given, file) => {
    const path = placeOf(field, given, dir);
    if (!path) return;
    if (kindAt(path) !== "file") return fail(field, `"${given}" does not exist or is no file`);
    if (!mappings.has(path)) mappings.set(path, readMapping(path));
    const mapping = mappings.get(path);
    for (const problem of mapping.problems) fail(field, `${given}, ${problem}`);
    if (mapping.problems.length) return;
    return [...mapping.sources.values()].includes(file) ? mapping : fail(field, `${given} does not name ${shown(file)} under "files", so this file would not be compared`);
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
    const steps = pattern.split("/");
    const first = steps.findIndex(isWild);
    const [fixed, wild] = first < 0 ? [steps, []] : [steps.slice(0, first), steps.slice(first)];
    if (wild.some((step) => step === "" || step === "." || step === "..")) return fail(field, `"${pattern}" has an empty step, "." or ".." behind a *; these can stand before it only`);
    if (wild.some((step) => step !== "**" && step.includes("**"))) return fail(field, `"${pattern}" has ** beside other signs; it stands for any number of steps and is a step of its own`);
    const start = placeOf(field, fixed.join("/") || (pattern.startsWith("/") ? "/" : "."), dir);
    if (!start) return;
    if (!wild.length && kindAt(start) === "folder") return fail(field, `"${pattern}" is a folder; for everything in it write "${pattern}/**"`);
    const all = [...shown(start).split("/").filter(Boolean), ...wild];
    return { at: field, pattern, start: shown(start) || ".", fits: (file) => fitsAll(all, file.split("/"), "**", fitsStep) };
  };
  for (const { entry, at } of entriesOf("values")) {
    const { value, why, asOf } = entry;
    let isFine = checkFields("values", entry, `${at}.`);
    if (!isText(value)) isFine = fail(`${at}.value`, "a color or the name of a font family is required");
    else if (!hexOf(value) && /^#|[()]/.test(value.trim())) isFine = fail(`${at}.value`, `"${value}" is no color that can be read; hex codes, rgb(), hsl(), oklab(), oklch() and names of CSS can`);
    else if (!hexOf(value) && value.includes(",")) isFine = fail(`${at}.value`, "one color or one font family is required; give each family an entry of its own");
    if (!Array.isArray(entry.in)) isFine = fail(`${at}.in`, 'a list of the places where the value is accepted is required, such as ["../icons/partner/**"]');
    else if (!entry.in.length) isFine = fail(`${at}.in`, "at least one place is required");
    else {
      const places = entry.in.map((pattern, i) => patternAt(`${at}.in[${i}]`, pattern));
      if (isFine && places.every(Boolean)) values.push({ at, value, places, fits: (file) => places.some(({ fits }) => fits(file)), why, asOf });
    }
  }
  return { files, values, errors };
}

// One notation for values of CSS that mean the same.
const plainCss = (css) =>
  css.toLowerCase().replace(/(?<![\w.])-?0(?:px|rem)\b/g, "0").replace(/^([\d.e+-]+)s$/, (_, seconds) => `${Number((seconds * 1000).toPrecision(12))}ms`).replace(/^(#[0-9a-f]{6})ff$/, "$1");
const ROUNDED = ["hsl", "oklab", "oklch"]; // Their numbers are usually written with few decimals.
const canMean = (color, css) => ROUNDED.includes(color?.colorSpace) && canBe(color.colorSpace, color.components, css.slice(0, 7));
const isSameValue = ({ css, final }, token) => plainCss(css) === plainCss(token.css) || (token.type === "color" && css.slice(7) === token.css.slice(7) && canMean(final, token.css));
// As in the search of finished work, a color counts without its transparency.
const isSameCode = (code, token) => hexOf(code) === token.css.slice(0, 7) || canMean(parseColor(code.trim()), token.css);

// Whether a code stands anywhere in a text. This also finds what colorsIn leaves out because it might be something else, such
// as "#fab" in a script, 0x2b4a6f or the six digits alone.
function isWritten(text, code) {
  const has = (word, before) => new RegExp(`${before}${word.replace(/[^\w]/g, "\\$&")}(?![\\w-])`, "i").test(text);
  return has(code.trim(), "(?<![\\w#-])") || has(hexOf(code).slice(1), "(?<![\\w-]|#)(?:0x)?");
}

const shorten = (value) => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
};
const few = (list) => `${list.slice(0, 5).join(", ")}${list.length > 5 ? ` and ${list.length - 5} more` : ""}`;

// The files that values of the system come from: its token files, and those that the mapping of an import names. A mapping
// that only says how a copy is compared has the same form and is none of these. One that serves both is called import.json or
// names a source of the system.
function sourcesOf(system, files) {
  const sources = new Set(system.index.tokens.map(({ file }) => realPlace(resolve(system.dir, file))));
  const comparing = new Set(files.flatMap(({ mapping }) => mapping?.path ?? []));
  const folder = realPlace(system.dir);
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (!entry.isFile() || extname(path) !== ".json") continue;
    try {
      const { source, take, files: named } = jsonIn(path);
      const isImport = !comparing.has(path) || entry.name === "import.json" || (isText(source) && Object.hasOwn(system.sources, source));
      if (isImport && Array.isArray(take) && isObject(named)) for (const file of Object.values(named)) if (isText(file)) sources.add(realPlace(resolve(dirname(path), file)));
    } catch {
      // A file that cannot be read is no mapping that anybody could use.
    }
  }
  return sources;
}

// The tokens as they were before a later file deviates from an earlier one, one Map for each file that could do so. A
// reference to such a token then leads to the earlier value as well.
function earlierTokens(system) {
  const parts = system.index.tokens.map(({ file }) => ({ file, json: JSON.parse(readFileSync(resolve(system.dir, file), "utf8")) })); // As loadSystem has read them.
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

// `exceptions` is the answer of readExceptions. `copies` has an entry for each file of the kind "copy": `equal` only if
// nothing at all was found in it, and `known`, the number of its values that were compared with a token.
export function checkExceptions(system, { files, values }) {
  const { root, tokens } = system;
  const shown = shownIn(root);
  const copies = new Map(files.filter(({ kind }) => kind === "copy").map(({ path, file }) => [path, { file, equal: true, known: 0 }]));
  const byCode = new Map();
  // `paths` are the copies that are not equal because of this.
  const add = (code, severity, text, detail, paths = []) => {
    for (const path of paths) if (copies.has(path)) copies.get(path).equal = false;
    if (!byCode.has(code)) byCode.set(code, { shown: [], more: 0 });
    const same = byCode.get(code);
    if (same.shown.length < MOST_SHOWN) same.shown.push({ code, severity, page: 0, text, detail });
    else same.more++;
  };
  const count = (path, number) => copies.has(path) && (copies.get(path).known += number);

  const knownHexes = new Map(); // From a color to a token, those with a value of their own first.
  for (const [name, { type, css }] of [...tokens].sort(([, a], [, b]) => Boolean(a.refersTo) - Boolean(b.refersTo)))
    if (type === "color" || type === "shadow") for (const [hex] of css.matchAll(/#[0-9a-f]{6}/g)) if (!knownHexes.has(hex)) knownHexes.set(hex, name);
  const isAccepted = (hex, file) => hex !== undefined && values.some(({ value, fits }) => hexOf(value) === hex && fits(file));

  let sources;
  let earlier;
  // Names a value that is not the one of its token. `isEqualTo` compares it with any token.
  const addDifference = (path, text, value, name, isEqualTo) => {
    sources ??= sourcesOf(system, files);
    if (sources.has(path)) {
      earlier ??= earlierTokens(system);
      if (earlier.some((before) => before.has(name) && isEqualTo(before.get(name)))) {
        add("copy-deviates", "warn", text, `The file has ${value} for ${name}. The system replaces this with ${tokens.get(name).css} on purpose ("deviates"), but the file is also a source, so it keeps its value. Whoever still reads this file gets the old one: tell the user who that is, or let them read the system instead.`, [path]);
        return;
      }
    }
    add("copy-differs", "block", text, `The file has ${value}, but ${name} is ${tokens.get(name).css}. Correct the value in the file, or the token if the file is right, then compare again.`, [path]);
  };

  // Names the colors in a text that nobody watches, each once.
  const addLoose = (path, text, isWatched, advice) => {
    const loose = new Map();
    for (const { hex, text: written, line } of colorsIn(text, extname(path).toLowerCase())) {
      if (isWatched(hex) || isAccepted(hex, shown(path))) continue;
      if (loose.has(hex)) loose.get(hex).count++;
      else loose.set(hex, { written, line, count: 1 });
    }
    for (const [hex, { written, line, count: number }] of loose) add("copy-uncovered", "warn", `${shown(path)}:${line}`, `The color ${written}${number > 1 ? ` (${number} places)` : ""} ${advice(hex)}`, [path]);
  };

  const isGone = ({ path, file, at }) => {
    if (kindAt(path)) return false;
    add("exception-gone", "warn", file, `This file is gone, and ${at} still names it. Take the entry out, or correct its path.`, [path]);
    return true;
  };
  const addUnreadable = (path, error) => add("copy-uncovered", "warn", shown(path), `This file could not be compared: ${error.message}. Repair it, or compare it by eye and make it "unread".`, [path]);
  const addUnknown = (path, text, mapping, name) => add("copy-unknown-token", "block", text, `${mapping.file} compares this value with ${name}, and the system has no such token. Correct the line, or add the token to the system.`, [path]);
  const present = files.filter((entry) => !isGone(entry));

  for (const [mapping] of Map.groupBy(present.filter((entry) => entry.mapping), (entry) => entry.mapping)) {
    const read = new Map();
    const texts = new Map();
    const lost = [];
    for (const [name, path] of mapping.sources) {
      read.set(name, { values: [], passedOver: [] });
      try {
        if (kindAt(path) === "file") {
          texts.set(name, readForeign(path));
          read.set(name, readValues(texts.get(name), typeOfFile(path)));
          continue;
        }
        if (!files.some((entry) => entry.path === path)) add("copy-uncovered", "warn", mapping.file, `files.${name}: ${shown(path)} does not exist, so nothing in it is compared. Correct the path, or take the file and its lines out.`);
      } catch (error) {
        addUnreadable(path, error);
      }
      texts.delete(name);
      lost.push(name);
    }
    const pathOf = (from) => mapping.sources.get(from.slice(0, from.indexOf(":")));
    const textOf = (from) => `${shown(pathOf(from))}: ${from.slice(from.indexOf(":") + 1)}`;
    const { values: found, open, problems } = valuesFor(mapping.json, read);
    for (const value of found) {
      const { from, to, css } = value;
      const path = pathOf(from);
      if (!tokens.has(to)) {
        addUnknown(path, textOf(from), mapping, to);
        continue;
      }
      count(path, 1);
      if (!isSameValue(value, tokens.get(to))) addDifference(path, textOf(from), css, to, (token) => isSameValue(value, token));
    }
    for (const { from, value, reason, to } of open) {
      const unknown = to.filter((name) => !tokens.has(name));
      if (unknown.length) {
        addUnknown(pathOf(from), textOf(from), mapping, unknown.join(" and "));
        continue;
      }
      if (typeof value === "string" && isAccepted(hexOf(value), shown(pathOf(from)))) continue;
      add("copy-uncovered", "warn", textOf(from), `${shorten(value)} is not compared: ${reason}. Add a line to ${mapping.file}, or name the value there under "leave" with the reason.`, [pathOf(from)]);
    }
    for (const { field, message } of problems) {
      const [, kind, i, part] = field.match(/^(take|leave)\[(\d+)\]\.(\w+)$/) ?? [];
      const from = kind && mapping.json[kind][i].from;
      if (from && lost.some((name) => mapping.sources.size === 1 || from.startsWith(`${name}:`))) continue; // That file is named already.
      const named = [...mapping.sources].filter(([name]) => from?.startsWith(`${name}:`)).map(([, path]) => path);
      const paths = named.length ? named : [...mapping.sources.values()];
      if (part === "to") add("copy-unknown-token", "block", `${mapping.file}: ${field}`, `${message}. Only these groups can be compared.`, paths);
      else add("copy-uncovered", "warn", `${mapping.file}: ${field}`, `${message}. If the file has lost a value that it needs, put it back; otherwise correct the line or take it out.`, paths);
    }
    // A mapping reaches only the custom properties of a style sheet and the head of a Markdown file.
    for (const [name, text] of texts) {
      const path = mapping.sources.get(name);
      if (!["css", "md"].includes(typeOfFile(path))) continue;
      const covered = new Set(read.get(name).values.flatMap(({ value }) => [hexOf(String(value)), ...colorsIn(`a { color: ${value} }`, ".css").map(({ hex }) => hex)]));
      addLoose(path, text, (hex) => covered.has(hex) || knownHexes.has(hex), () => `stands where no line of a mapping reaches, and the system does not have it. Write it as a custom property and add a line to ${mapping.file}, or accept it under "values".`);
    }
  }

  for (const { at, path, file, colors } of present.filter((entry) => entry.colors)) {
    let text;
    try {
      text = readForeign(path);
    } catch (error) {
      addUnreadable(path, error);
      continue;
    }
    const lines = new Map();
    for (const { hex, line } of colorsIn(text, extname(path).toLowerCase())) if (!lines.has(hex)) lines.set(hex, line);
    const listed = new Set(colors.map(([code]) => hexOf(code)));
    for (const [code, name] of colors) {
      const place = `${file}: colors.${code}`;
      const token = tokens.get(name);
      const line = lines.get(hexOf(code));
      const isThere = line !== undefined || isWritten(text, code);
      if (token?.type !== "color") add("copy-unknown-token", "block", place, token ? `${at} says that this is ${name}, which is no color. Name the token of a color.` : `${at} says that this is ${name}, and the system has no such token. Correct the name, or add the token to the system.`, [path]);
      else if (isThere) {
        count(path, 1);
        if (!isSameCode(code, token)) addDifference(path, line ? `${file}:${line}` : place, code, name, (other) => isSameCode(code, other));
      } else {
        const now = token.css.slice(0, 7);
        const hasFollowed = !isSameCode(code, token) && (lines.has(now) || isWritten(text, now));
        if (hasFollowed) listed.add(now);
        add("copy-uncovered", "warn", place, hasFollowed ? `The file no longer has this code. It has ${now}, which ${name} is now: write that code into ${at}.colors instead.` : `The file no longer has this code. Take it out of ${at}.colors, or put the color back if the file needs it.`, [path]);
      }
    }
    addLoose(path, text, (hex) => listed.has(hex), (hex) => (knownHexes.has(hex) ? `is ${knownHexes.get(hex)} now, but would not be noticed if that changes. Add it to ${at}.colors.` : `is neither in ${at}.colors nor accepted under "values". Add it to one of them, or correct it in the file.`));
  }

  for (const [path, { file, equal, known }] of copies) if (equal && !known) add("copy-uncovered", "warn", file, "Nothing in this file is compared with a token, so nobody would notice a change. Add lines for its values, or make it \"unread\" if it holds none of the system.", [path]);

  // Each file is read once, for all values that are still looked for in it.
  const wanted = new Map(); // From a file to the values.
  const looked = values.flatMap(({ at, value, places, why }) => {
    const { files: listed, skipped } = listFiles(root, { only: places.map(({ start }) => start) });
    const empty = places.filter(({ fits }) => !listed.some(fits));
    for (const { at: field, pattern } of empty) add("exception-gone", "warn", value, `${field}: "${pattern}" fits no file that is searched for colors and fonts. Correct the place, or take it out.`);
    if (empty.length === places.length) return [];
    const family = value.trim().replace(/^(["'])(.*)\1$/, "$2").replace(/\s+/g, " ").toLowerCase();
    const entry = { at, value, places, why, hex: hexOf(value), family, isFound: false, unread: skipped.filter(({ why: reason }) => !/^nothing to search/.test(reason)).map(({ file }) => file) };
    for (const file of listed) if (places.some(({ fits }) => fits(file))) wanted.set(file, [...(wanted.get(file) ?? []), entry]);
    return [entry];
  });
  for (const [file, entries] of wanted) {
    const open = entries.filter(({ isFound }) => !isFound);
    if (!open.length) continue;
    try {
      const text = readForeign(join(root, file));
      const extension = extname(file).toLowerCase();
      const hexes = new Set(colorsIn(text, extension).map(({ hex }) => hex));
      const families = new Set(familiesIn(text, extension).map(({ family }) => family.toLowerCase()));
      for (const entry of open) entry.isFound = families.has(entry.family) || (entry.hex !== undefined && (hexes.has(entry.hex) || isWritten(text, entry.value)));
    } catch {
      for (const entry of open) entry.unread.push(file);
    }
  }
  for (const { at, value, places, why, unread, isFound } of looked)
    if (!isFound) add("exception-gone", "warn", value, `${at}: this value stands nowhere at its places (${few(places.map(({ pattern }) => pattern))}). Take the entry out if it is no longer needed (${shorten(why)}), or correct its places.${unread.length ? ` These could not be searched, so look there first: ${few(unread)}.` : ""}`);

  const unread = present.filter(({ kind }) => kind === "unread");
  if (unread.length) add("exception-unread", "warn", `${unread.length} file${unread.length > 1 ? "s" : ""}`, `The tool cannot compare these, so somebody has to look at them: ${unread.map(({ file, asOf }) => `${file} (${asOf ?? "no date"})`).join(", ")}. Look at each or at a picture of it, and write today's date into "asOf" afterwards.`);

  const findings = [...byCode].flatMap(([code, { shown: first, more }]) => [...first, ...(more ? [{ code, severity: first[0].severity, page: 0, text: "", detail: `${more.toLocaleString("en")} more findings of this kind; settle these first.` }] : [])]);
  return { findings, copies: [...copies.values()] };
}
