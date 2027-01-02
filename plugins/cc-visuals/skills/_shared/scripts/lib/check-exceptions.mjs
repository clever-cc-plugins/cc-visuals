// Compares the files that stay beside a design system with it, and looks whether its exceptions are still needed. A copy is
// equal only if everything in it that looks like a value of the design was compared, or is accepted with a reason.

import { extname, join } from "node:path";
import { keyOf, knownColors, knownFonts } from "./check-work.mjs";
import { canBe, distance, parseColor } from "./color.mjs";
import { deviationFinder } from "./deviations.mjs";
import { kindAt, shownIn } from "./exceptions.mjs";
import { colorsIn, familiesIn, hexOf, isUnreadColor } from "./find-colors.mjs";
import { valuesFor } from "./import-values.mjs";
import { askGit, listFiles } from "./project-files.mjs";
import { readCss } from "./read-css.mjs";
import { cleaned, kindOf, readForeign, typeOfFile } from "./read-values.mjs";
import { blank, withoutComments } from "./text-regions.mjs";

const MOST_SHOWN = 50; // Of each kind in a file.
const MOST_EXAMPLES = 3;
// What is settled first stands first. A kind is a code, or one of the last three, which all have the code "copy-uncovered".
const ORDER = ["copy-differs", "copy-unknown-token", "copy-unchecked", "copy-deviates", "copy-uncovered", "color", "font", "calculated"];

// One notation for values of CSS that mean the same.
const plainCss = (css) => css.toLowerCase().replace(/(?<![\w.])-?0(?:px|rem)\b/g, "0").replace(/^([\d.e+-]+)s$/, (_, seconds) => `${Number((seconds * 1000).toPrecision(12))}ms`);
const HEX = /#[0-9a-f]{6}(?:[0-9a-f]{2})?/g;
const ROUNDED = ["hsl", "oklab", "oklch"]; // Their numbers are usually written with few decimals.
const MOST_DISTANCE = 1; // Between two colors that rounding excuses. Nobody can tell them apart.

// Whether a color with the code `hex` is the one of a token, `wanted`, or only misses it because its numbers are rounded.
const isSameHex = (hex, color, wanted) => hex === wanted || (ROUNDED.includes(color?.colorSpace) && canBe(color.colorSpace, color.components, wanted) && distance(hex, wanted) <= MOST_DISTANCE);
const alphaOf = (code) => code.slice(7).replace(/^ff$/, "");
function isSameValue({ css, final }, token) {
  if (token.type !== "color" && token.type !== "shadow") return plainCss(css) === plainCss(token.css);
  const [own, wanted] = [css, token.css].map((text) => text.match(HEX) ?? []);
  const colors = [final].flat().map((part) => (token.type === "shadow" ? part?.color : part));
  return plainCss(css.replace(HEX, "#")) === plainCss(token.css.replace(HEX, "#")) && own.every((code, i) => alphaOf(code) === alphaOf(wanted[i]) && isSameHex(code.slice(0, 7), colors[i], wanted[i].slice(0, 7)));
}
// As in the search of finished work, a color counts without its transparency.
const isSameCode = (code, token) => isSameHex(hexOf(code), parseColor(code.trim()), token.css.slice(0, 7));

// Whether a code stands anywhere in a text. This also finds what colorsIn leaves out because it might be something else, such
// as a code of three digits in a script, a number that begins with 0x, or the six digits alone.
function isWritten(text, code) {
  const has = (word, before) => new RegExp(`${before}${word.replace(/[^\w]/g, "\\$&")}(?![\\w-])`, "i").test(text);
  return has(code.trim(), "(?<![\\w#-])") || has(hexOf(code).slice(1), "(?<![\\w-]|#)(?:0x)?");
}

// What a color or a family is accepted by: its six digits, or else its text in one spelling.
export const acceptedKey = (value) => hexOf(value) ?? (isUnreadColor(value) ? value.trim().toLowerCase().replace(/\s+/g, " ").replace(/ ?([(),/]) ?/g, "$1") : keyOf(value.replace(/^(["'])(.*)\1$/, "$2")));

const shorten = (value) => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
};
const few = (list) => `${list.slice(0, 5).join(", ")}${list.length > 5 ? ` and ${list.length - 5} more` : ""}`;

// The single values in what the reader passed over, such as the values of other modes. A number without a unit could be
// anything, for example an order.
function valuesIn(node) {
  const isValue = (value) => !["text", "number"].includes(kindOf(value)) || (typeof value === "string" && (hexOf(value) || isUnreadColor(value)));
  if (isValue(node)) return [node];
  return node !== null && typeof node === "object" ? Object.values(node).flatMap(valuesIn) : [];
}

// A style sheet or Markdown file without the values that a mapping reaches, on the same lines.
function restOf(text, type) {
  const clean = cleaned(text);
  if (type === "md") return clean.replace(/^---[^\n]*\n[^]*?\n(?:---|\.\.\.)[^\S\n]*(?=\n|$)/, blank);
  const parts = [];
  let last = 0;
  for (const { start, end } of readCss(clean).found) {
    parts.push(clean.slice(last, start), blank(clean.slice(start, end)));
    last = end;
  }
  return [...parts, clean.slice(last)].join("");
}

// Collects the findings, each once. They are listed file by file, in the order of `files`, and at most MOST_SHOWN of each
// kind, so that no file and no kind hides another. `onPath` is told which copies are not equal.
function collector(files, onPath, most) {
  const seen = new Set();
  const byFile = new Map([...files, undefined].map((path) => [path, new Map()]));
  return {
    add(code, severity, text, detail, paths = [], kind = code) {
      paths.forEach(onPath);
      const key = JSON.stringify([code, text, detail]);
      if (seen.has(key)) return;
      seen.add(key);
      const kinds = byFile.get(byFile.has(paths[0]) ? paths[0] : undefined);
      if (!kinds.has(kind)) kinds.set(kind, { shown: [], more: 0 });
      const same = kinds.get(kind);
      if (same.shown.length < most) same.shown.push({ code, severity, page: 0, text, detail });
      else same.more++;
    },
    list: (nameOf) =>
      [...byFile].flatMap(([path, kinds]) =>
        [...kinds].toSorted(([a], [b]) => ORDER.indexOf(a) - ORDER.indexOf(b)).flatMap(([, { shown, more }]) => [
          ...shown,
          ...(more ? [{ code: shown[0].code, severity: shown[0].severity, page: 0, text: path ? nameOf(path) : "", detail: `${more.toLocaleString("en")} more findings of this kind; settle these first.` }] : []),
        ]),
      ),
  };
}

// `exceptions` is the answer of readExceptions. `copies` has an entry for each file of the kind "copy": `equal` only if
// nothing at all was found in it, and `known`, the number of its values that were compared with a token. `inFull` gives all
// findings, not only the first of each kind in a file.
export function checkExceptions(system, { files, values }, { inFull = false } = {}) {
  const { root, tokens } = system;
  const shown = shownIn(root);
  const copies = new Map(files.filter(({ kind }) => kind === "copy").map(({ path, file }) => [path, { file, isEqual: true, known: new Set() }]));
  const { add, list } = collector(copies.keys(), (path) => copies.has(path) && (copies.get(path).isEqual = false), inFull ? Infinity : MOST_SHOWN);
  const addUnchecked = (file, reason, paths) => add("copy-unchecked", "block", file, `This file cannot be read: ${reason}. So nobody knows whether ${few(paths.map(shown))} ${paths.length > 1 ? "agree" : "agrees"} with the system. Repair it, or compare by eye and make the copy "unread".`, paths);

  const [knownHexes, knownFamilies] = [knownColors(tokens), knownFonts(system)];
  const accepted = Map.groupBy(values, ({ value }) => acceptedKey(value));
  const used = new Set(); // Accepted values that a copy needs are not gone, in whatever notation they stand there.
  const isAccepted = (value, path) => {
    const entry = (accepted.get(acceptedKey(value)) ?? []).find(({ fits }) => fits(shown(path)));
    if (entry) used.add(entry.at);
    return entry !== undefined;
  };

  let isDeviation;
  // Names a value that is not the one of its token. `isEqual` compares it with any token, and `place` is its name or its color.
  const addDifference = ({ path, text, value, name, isEqual, place }) => {
    isDeviation ??= deviationFinder(system, (file, reason) => addUnchecked(shown(file), reason, [path]));
    if (isDeviation({ path, name, isEqual, place })) add("copy-deviates", "warn", text, `The file has ${value} for ${name}. The system replaces this with ${tokens.get(name).css} on purpose ("deviates"), but the value comes from this file, so the file keeps it. Whoever still reads this file gets the old one: tell the user who that is, or let them read the system instead.`, [path]);
    else add("copy-differs", "block", text, `The file has ${value}, but ${name} is ${tokens.get(name).css}. Correct the value in the file, or the token if the file is right, then compare again. If the file needs its own value, leave it out of the comparison with the reason.`, [path]);
  };

  // Names the colors and fonts in a text that nobody watches, each once, and all colors that cannot be compared together,
  // because a file with calculated colors often has very many. `text` is without comments.
  const addLoose = (path, text, isWatched, advice) => {
    const extension = extname(path).toLowerCase();
    const loose = new Map();
    const take = (what, key, written, line, detail) => {
      if (isAccepted(written, path)) return;
      const entry = loose.get(key);
      if (entry) entry.count++;
      else loose.set(key, { what, written, line, detail, count: 1 });
    };
    for (const { hex, text: written, line } of colorsIn(text, extension, { all: true })) {
      if (hex === undefined) take("calculated", acceptedKey(written), written, line);
      else if (!isWatched(hex)) take("color", hex, written, line, advice(hex));
    }
    for (const { family, line } of familiesIn(text, extension)) if (!knownFamilies.has(keyOf(family))) take("font", `font ${keyOf(family)}`, family, line, 'is not in the system. Correct it in the file, or accept it under "values".');
    const calculated = [];
    for (const entry of loose.values()) {
      const { what, written, line, detail, count } = entry;
      if (what === "calculated") calculated.push(entry);
      else add("copy-uncovered", "warn", `${shown(path)}:${line}`, `The ${what} ${written}${count > 1 ? ` (${count} places)` : ""} ${detail}`, [path], what);
    }
    if (!calculated.length) return;
    const [n, more] = [calculated.length, calculated.length - MOST_EXAMPLES];
    const examples = calculated.slice(0, MOST_EXAMPLES).map(({ written, line, count }) => `"${written}" (line ${line}${count > 1 ? `, ${count} places` : ""})`).join(", ");
    add("copy-uncovered", "warn", `${shown(path)}:${calculated[0].line}`, `${n.toLocaleString("en")} ${n > 1 ? "colors are" : "color is"} calculated or in a notation that cannot be compared: ${examples}${more > 0 ? ` and ${more.toLocaleString("en")} more` : ""}. Look at them, then accept each under "values" as it is written here, with the reason${more > 0 ? "; the next run names the next ones" : ""}. Or write hex codes instead.`, [path], "calculated");
  };

  const compareByMapping = (mapping, paths) => {
    if (mapping.unread) return addUnchecked(mapping.file, mapping.unread, paths);
    const lost = mapping.sources.filter(({ problem }) => problem === "missing" || problem === "unreadable");
    for (const { path, problem, message } of lost) {
      if (problem === "missing" && files.some((entry) => entry.path === path)) continue; // Named as gone.
      addUnchecked(shown(path), message, copies.has(path) ? [path] : paths);
    }
    const pathOf = (from) => mapping.sources.find(({ name }) => from.startsWith(`${name}:`)).path;
    const stepOf = (from) => from.slice(from.indexOf(":") + 1);
    const textOf = (from) => `${shown(pathOf(from))}: ${stepOf(from)}`;
    const addUnknown = (from, name) => add("copy-unknown-token", "block", textOf(from), `${mapping.file} compares this value with ${name}, and the system has no such token. Correct the line, or add the token to the system.`, [pathOf(from)]);

    const read = new Map(mapping.sources.map((source) => [source.name, lost.includes(source) ? { values: [], passedOver: [] } : source.found]));
    const { values: found, open, problems, passedOver } = valuesFor(mapping.json, read);
    for (const value of found) {
      const { from, to, css } = value;
      const path = pathOf(from);
      if (!tokens.has(to)) {
        addUnknown(from, to);
        continue;
      }
      copies.get(path)?.known.add(from);
      if (!isSameValue(value, tokens.get(to))) addDifference({ path, text: textOf(from), value: css, name: to, isEqual: (token) => isSameValue(value, token), place: { step: stepOf(from) } });
    }
    for (const { from, value, reason, to } of open) {
      const unknown = to.filter((name) => !tokens.has(name));
      if (unknown.length) addUnknown(from, unknown.join(" and "));
      else if (to.length || typeof value !== "string" || !isAccepted(value, pathOf(from))) add("copy-uncovered", "warn", textOf(from), `${shorten(value)} is not compared: ${reason}. Add a line to ${mapping.file}, or name the value there under "leave" with the reason.`, [pathOf(from)]);
    }
    for (const { from, path, value } of passedOver) {
      const isImport = path.at(-1) === "@import";
      if (path.at(-1).startsWith("--")) continue; // The same property is set again in its place, and only the later one counts.
      const own = isImport ? [value] : valuesIn(value).filter((each) => typeof each !== "string" || !isAccepted(each, pathOf(from)));
      if (own.length) add("copy-uncovered", "warn", textOf(from), `${few(own.map(shorten))} ${isImport ? "is another style sheet, which can set the same names, and it is not read. Add it" : "stands where values are not compared. Move it to a place of its own and add a line"} to ${mapping.file}, or name ${stepOf(from)} there under "leave" with the reason.`, [pathOf(from)]);
    }
    for (const { field, message } of problems) {
      const [, kind, i, part] = field.match(/^(take|leave)\[(\d+)\]\.(\w+)$/) ?? [];
      const from = kind && mapping.json[kind][i].from;
      if (from && lost.some(({ name }) => mapping.sources.length === 1 || from.startsWith(`${name}:`))) continue; // That file is named already.
      const named = mapping.sources.filter(({ name }) => from?.startsWith(`${name}:`));
      const concerned = (named.length ? named : mapping.sources).map(({ path }) => path);
      if (part === "to") add("copy-unknown-token", "block", `${mapping.file}: ${field}`, `${message}. Only these groups can be compared.`, concerned);
      else add("copy-uncovered", "warn", `${mapping.file}: ${field}`, `${message}. If the file has lost a value that it needs, put it back; otherwise correct the line or take it out.`, concerned);
    }
    // A mapping reaches only the custom properties of a style sheet and the head of a Markdown file.
    for (const source of mapping.sources) {
      const type = typeOfFile(source.path);
      if (lost.includes(source) || !["css", "md"].includes(type)) continue;
      addLoose(source.path, withoutComments(restOf(source.text, type), extname(source.path).toLowerCase()), (hex) => knownHexes.has(hex), () => `stands where no line of a mapping reaches, and the system does not have it. Write it as a custom property and add a line to ${mapping.file}, or accept it under "values".`);
    }
  };

  const compareByColors = ({ at, path, file, colors }) => {
    let text;
    const extension = extname(path).toLowerCase();
    try {
      text = withoutComments(readForeign(path), extension);
    } catch (error) {
      return addUnchecked(file, error.message, [path]);
    }
    const lines = new Map();
    for (const { hex, line } of colorsIn(text, extension, { all: true })) if (!lines.has(hex)) lines.set(hex, line);
    const listed = new Set(colors.map(([code]) => hexOf(code)));
    for (const [code, name] of colors) {
      const place = `${file}: colors.${code}`;
      const token = tokens.get(name);
      const line = lines.get(hexOf(code));
      if (token?.type !== "color") add("copy-unknown-token", "block", place, token ? `${at} says that this is ${name}, which is no color. Name the token of a color.` : `${at} says that this is ${name}, and the system has no such token. Correct the name, or add the token to the system.`, [path]);
      else if (line !== undefined || isWritten(text, code)) {
        copies.get(path).known.add(code);
        if (!isSameCode(code, token)) addDifference({ path, text: line ? `${file}:${line}` : place, value: code, name, isEqual: (other) => isSameCode(code, other), place: { hex: hexOf(code) } });
      } else {
        const now = token.css.slice(0, 7);
        const hasFollowed = !isSameCode(code, token) && (lines.has(now) || isWritten(text, now));
        if (hasFollowed) listed.add(now);
        add("copy-uncovered", "warn", place, hasFollowed ? `The file no longer has this code. It has ${now}, which ${name} is now: write that code into ${at}.colors instead.` : `The file no longer has this code. Take it out of ${at}.colors, or put the color back if the file needs it.`, [path]);
      }
    }
    addLoose(path, text, (hex) => listed.has(hex), (hex) => (knownHexes.has(hex) ? `is ${knownHexes.get(hex)} now, but would not be noticed if that changes. Add it to ${at}.colors.` : `is neither in ${at}.colors nor accepted under "values". Add it to one of them, or correct it in the file.`));
  };

  const present = files.filter(({ path, file, at }) => {
    if (!kindAt(path)) add("exception-gone", "warn", file, `This file is gone, and ${at} still names it. Take the entry out, or correct its path.`, [path]);
    return kindAt(path);
  });
  for (const [mapping, entries] of Map.groupBy(present.filter((entry) => entry.mapping), (entry) => entry.mapping)) compareByMapping(mapping, entries.map(({ path }) => path));
  for (const entry of present) if (entry.colors) compareByColors(entry);
  for (const [path, { file, isEqual, known }] of copies) if (isEqual && !known.size) add("copy-uncovered", "warn", file, 'Nothing in this file is compared with a token, so nobody would notice a change. Add lines for its values, or make it "unread" if it holds none of the system.', [path]);

  addLostValues(values, root, used, add);

  const unread = present.filter(({ kind }) => kind === "unread");
  if (unread.length) add("exception-unread", "warn", `${unread.length} file${unread.length > 1 ? "s" : ""}`, `The tool cannot compare these, so somebody has to look at them: ${unread.map(({ file, asOf }) => `${file} (${asOf ?? "no date"})`).join(", ")}. Look at each or at a picture of it, and write today's date into "asOf" afterwards.`);
  return { findings: list(shown), copies: [...copies.values()].map(({ file, isEqual, known }) => ({ file, equal: isEqual, known: known.size })) };
}

// Names the accepted values that stand nowhere at their places. Each file is read once, for all values that are still looked
// for in it.
function addLostValues(values, root, used, add) {
  const wanted = new Map(); // From a file to the values.
  const known = values.length ? askGit(root) : null;
  const lists = new Map(); // Many values have the same places.
  const listIn = (starts) => {
    const key = JSON.stringify(starts);
    if (!lists.has(key)) lists.set(key, listFiles(root, { only: starts, known }));
    return lists.get(key);
  };
  const looked = values.flatMap(({ at, value, places, why }) => {
    const { files: listed, skipped } = listIn(places.map(({ start }) => start));
    const empty = places.filter(({ fits }) => !listed.some(fits));
    for (const { at: field, pattern } of empty) add("exception-gone", "warn", value, `${field}: "${pattern}" fits no file that is searched for colors and fonts. Correct the place, or take it out.`);
    if (empty.length === places.length) return [];
    const entry = { at, value, places, why, key: acceptedKey(value), isFound: used.has(at), unread: skipped.filter(({ why: reason }) => !/^nothing to search/.test(reason)).map(({ file }) => file) };
    for (const file of listed) if (places.some(({ fits }) => fits(file))) wanted.set(file, [...(wanted.get(file) ?? []), entry]);
    return [entry];
  });
  for (const [file, entries] of wanted) {
    const open = entries.filter(({ isFound }) => !isFound);
    if (!open.length) continue;
    try {
      const text = readForeign(join(root, file));
      const extension = extname(file).toLowerCase();
      const keys = new Set([...colorsIn(text, extension, { all: true }).map(({ hex, text: written }) => hex ?? acceptedKey(written)), ...familiesIn(text, extension).map(({ family }) => keyOf(family))]);
      for (const entry of open) entry.isFound = keys.has(entry.key) || (hexOf(entry.value) !== undefined && isWritten(text, entry.value));
    } catch {
      for (const entry of open) entry.unread.push(file);
    }
  }
  for (const { at, value, places, why, unread, isFound } of looked)
    if (!isFound) add("exception-gone", "warn", value, `${at}: this value stands nowhere at its places (${few(places.map(({ pattern }) => pattern))}). Take the entry out if it is no longer needed (${shorten(why)}), or correct its places.${unread.length ? ` These could not be searched, so look there first: ${few(unread)}.` : ""}`);
}
