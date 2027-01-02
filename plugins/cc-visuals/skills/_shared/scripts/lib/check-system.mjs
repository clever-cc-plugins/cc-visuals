// Checks a design system against itself: codes in its rules that no token has, colors that nobody can tell apart, colors
// that nothing uses, fonts without a file, and old names that are still in use. What keeps it from loading is checked there.

import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { knownColors } from "./check-work.mjs";
import { canBe, oklab, parseColor } from "./color.mjs";
import { readExceptions, shownIn } from "./exceptions.mjs";
import { colorsIn, hexOf } from "./find-colors.mjs";
import { findUses } from "./find-uses.mjs";
import { valuesFor } from "./import-values.mjs";
import { cleaned, readForeign } from "./read-values.mjs";

const ALIKE = 2; // Two colors that lie closer look the same where they do not touch.
const MOST_NAMES = 20;
const ROUNDED = ["hsl", "oklab", "oklch"]; // Their numbers are usually written with few decimals.
const MOST_ROUNDED = 1; // As for a copy: no eye sees this difference.

const warn = (code, text, detail, more) => ({ code, severity: "warn", page: 0, text, detail, ...more });
const few = (list, most = 5) => `${list.slice(0, most).join(", ")}${list.length > most ? ` and ${list.length - most} more` : ""}`;

const apart = ([a, b, c], [x, y, z]) => Math.sqrt((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2); // As `distance`, for two places in OKLab.

// Whether a name is an entry of the palette, which everything else refers to.
const isPalette = (name) => name.startsWith("color.");

// The entry of each token in the merged files, by its name.
function nodesOf(tree, path = [], found = new Map()) {
  for (const [key, node] of Object.entries(tree)) {
    if ((key.startsWith("$") && key !== "$root") || node === null || typeof node !== "object") continue;
    if (Object.hasOwn(node, "$value")) found.set([...path, key].join("."), node);
    else nodesOf(node, [...path, key], found);
  }
  return found;
}
// All names that a value refers to, also inside of a shadow.
const referencesIn = (value) => (typeof value === "string" ? [...value.matchAll(/^\{([^{}]+)\}$/g)].map(([, name]) => name) : value !== null && typeof value === "object" ? Object.values(value).flatMap(referencesIn) : []);

// The headings above each line. The title of a document says nothing about the place, unless there is no other heading.
function sectionsOf(text) {
  const headings = [];
  let [open, fence] = [[], undefined];
  const above = text.split("\n").map((line) => {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (fence) fence = mark?.startsWith(fence) ? undefined : fence;
    else if (mark) fence = mark;
    else {
      const [, signs, rest] = line.match(/^ {0,3}(#{1,6})[ \t](.*)$/) ?? [];
      if (signs) {
        const heading = { level: signs.length, name: rest.trim().replace(/[ \t]#+$/, "").trim() };
        headings.push(heading);
        open = [...open.filter(({ level }) => level < heading.level), heading];
      }
    }
    return open;
  });
  const title = headings.filter(({ level }) => level === 1).length === 1 && headings[0].level === 1 ? headings[0] : undefined;
  return above.map((all) => (all.length > 1 ? all.filter((heading) => heading !== title) : all).map(({ name }) => name).join(" > "));
}

// The rules documents as { file, text }, or with `problem` if one cannot be read.
const readRules = ({ rules, root }) =>
  rules.map((path) => {
    const file = shownIn(root)(realpathSync(path));
    try {
      return { file, text: cleaned(readForeign(path, "it is larger than 5 MB, and no more is read")) };
    } catch (error) {
      return { file, text: "", problem: error.message };
    }
  });

// The colors in the rules, those at the same place once.
function codesIn(documents) {
  const codes = new Map();
  for (const { file, text } of documents) {
    const sections = sectionsOf(text);
    for (const { text: written, hex, line } of colorsIn(text, ".md")) {
      const key = JSON.stringify([file, sections[line - 1], hex]);
      if (codes.has(key)) codes.get(key).count++;
      else codes.set(key, { file, section: sections[line - 1], written, hex, line, count: 1 });
    }
  }
  return [...codes.values()];
}

function checkRules(documents, codes, { tokens }, { values }) {
  const known = knownColors(tokens);
  const all = [...known].map(([hex, name]) => ({ hex, name, place: oklab(hex) }));
  const nearestTo = (hex) => {
    const place = oklab(hex);
    let best = { away: Infinity };
    for (const { hex, name, place: other } of all) {
      const away = apart(place, other);
      if (away < best.away) best = { hex, name, away };
    }
    return best;
  };
  const isAccepted = ({ hex, file }) => values.some(({ value, fits }) => hexOf(value) === hex && fits(file));
  return [
    ...documents.filter(({ problem }) => problem).map(({ file, problem }) => warn("rule-color", file, `The colors in this document were not looked at: ${problem}. Look through it by eye, or divide it.`)),
    ...codes.filter((code) => !known.has(code.hex) && !isAccepted(code)).flatMap(({ file, section, written, hex, line, count }) => {
      const { hex: nearest, name, away } = nearestTo(hex);
      const { colorSpace, components } = parseColor(written) ?? {};
      if (away <= MOST_ROUNDED && ROUNDED.includes(colorSpace) && canBe(colorSpace, components, nearest)) return [];
      const place = `${file}:${line}${section ? `, section "${section}"` : ""}${count > 1 ? `, ${count} places there` : ""}`;
      return [warn("rule-color", written, `${place}. No token has this color${nearest ? `; the nearest is ${name} with ${nearest}, ${away.toFixed(1)} away` : ""}. Name the token instead of the code, or add a token. If the code stands there on purpose, such as one that was rejected, accept it for this document under "values" of exceptions.json.`)];
    }),
  ];
}

// Only colors with the same transparency are compared: a half transparent form of a color is meant to be another one.
function checkAlike(tokens) {
  const byValue = Map.groupBy([...tokens].filter(([name, { type, refersTo, deprecated }]) => isPalette(name) && type === "color" && !refersTo && !deprecated), ([, { css }]) => css.replace(/^(.{7})ff$/, "$1"));
  const colors = [...byValue].map(([css, same]) => ({ css, name: same[0][0], alpha: css.slice(7), place: oklab(css.slice(0, 7)) }));
  return colors.flatMap((one, i) =>
    colors.slice(i + 1).flatMap((two) => {
      const away = one.alpha === two.alpha ? apart(one.place, two.place) : Infinity;
      if (away >= ALIKE) return [];
      return [warn("colors-alike", `${one.name} and ${two.name}`, `${one.css} and ${two.css} are only ${away.toFixed(1)} apart. Where they do not touch, most people take them for one color. Keep one and let the other name refer to it, or move them further apart if the difference has a meaning.`)];
    }),
  );
}

// Whether the rules name a token: by its path, or by its own name with other signs, such as "Slate 300" for color.slate.300.
function isNamedIn(text, name) {
  const words = name.split(".").slice(1).join(" ").split(/[\s_-]+/).filter(Boolean);
  const isPlain = words.some((word) => /\p{L}{2}/u.test(word)); // A name such as "1" stands in every text.
  const pattern = (isPlain ? words : ["color", ...words]).map((word) => word.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")).join("[\\s._-]{0,3}");
  return new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, "iu").test(text);
}

// The tokens that the exceptions compare something with.
const comparedIn = ({ files }) =>
  files.flatMap(({ colors = [], mapping }) => {
    if (!mapping || mapping.unread) return colors.map(([, name]) => name);
    const read = new Map(mapping.sources.map(({ name, found, problem }) => [name, problem === undefined || problem === "empty" ? found : { values: [], passedOver: [] }]));
    const { values, open } = valuesFor(mapping.json, read);
    return [...values, ...open].flatMap(({ to }) => to);
  });

// What the kits of the project use of some tokens. A name that two token files have is not looked for, see find-uses.mjs.
function usesInKits(system, names) {
  const [uses, unchecked] = [new Map(), new Set()];
  const asked = new Set(names);
  const kept = [...system.tokens.keys()].filter((name) => !asked.has(name));
  for (const { file } of names.length ? system.index.tokens : []) {
    const found = findUses(names, kept, { root: system.root, out: realpathSync(resolve(system.dir, file)), system: system.file });
    for (const [name, places] of found.inKits) uses.set(name, new Set([...(uses.get(name) ?? []), ...places]));
    for (const { file: unread } of found.unchecked) unchecked.add(unread);
  }
  return { uses, unchecked: [...unchecked] };
}

function checkUnused({ tokens }, { nodes, kits, users, documents, codes }, exceptions) {
  const compared = new Set(comparedIn(exceptions));
  const written = new Set(codes.map(({ hex }) => hex));
  const text = documents.map((each) => each.text).join("\n");
  const isUsed = (name, { type, css }) => users.has(name) || kits.uses.has(name) || compared.has(name) || (type === "color" && written.has(css.slice(0, 7))) || isNamedIn(text, name);
  // If a token deviates from one in an earlier file, a use by a kit would not be seen, so nothing is said about it.
  const isReplacement = (name) => nodes.get(name).$extensions?.["cc-visuals"]?.deviates !== undefined;
  const unused = [...tokens].filter(([name, token]) => isPalette(name) && !isUsed(name, token) && !isReplacement(name));
  if (!unused.length) return [];
  const shown = unused.map(([name, { deprecated }]) => `${name}${deprecated ? " (old name)" : ""}`);
  const unread = kits.unchecked.length ? ` These could not be read, so look there first: ${few(kits.unchecked)}.` : "";
  const detail = `A remark, not a fault: no other token, no rule, no design kit and no exception names ${few(shown, MOST_NAMES)}. Websites and finished work were not asked. A brand may own colors that it seldom needs; take one out only if nobody knows what it is for.${unread}`;
  return [warn("token-unused", `${unused.length} color${unused.length > 1 ? "s" : ""}`, detail, { tokens: unused.map(([name]) => name) })];
}

const checkFonts = (fonts) =>
  fonts.filter(({ file, installed, license }) => (!file && installed !== true) || !license)
    .map(({ family }) => warn("font-file", family, 'This font has no file in the system and is not marked with "installed": true, or its licence is missing. Nobody can tell whether others will see it. Add what is missing to its entry under "fonts".'));

// What is an old name itself may refer to another one: both go together.
function checkDeprecated({ tokens }, { nodes, kits, users }) {
  return [...tokens].filter(([, { deprecated }]) => deprecated).flatMap(([name, { refersTo }]) => {
    const places = [...(users.get(name) ?? [])].filter((user) => !tokens.get(user)?.deprecated).concat([...(kits.uses.get(name) ?? [])]);
    if (!places.length) return [];
    const hint = nodes.get(name).$deprecated;
    const instead = typeof hint === "string" ? `The system says: "${hint}".` : refersTo ? `Let them use ${refersTo}.` : "Let them use the new name.";
    return [warn("deprecated-used", name, `This is an old name, and it is still used: ${few(places)}. ${instead}`)];
  });
}

// `system` is what loadSystem gives, `exceptions` what readExceptions gives. All findings are remarks or warnings, and there
// can be many; `tokens` of "token-unused" has all names, of which its detail has the first.
export function checkSystem(system, exceptions = readExceptions(system)) {
  const { tokens } = system;
  const nodes = nodesOf(system.tokensJson);
  const users = new Map(); // From a token to the tokens that refer to it.
  for (const [name, { $value }] of nodes) for (const used of referencesIn($value)) users.set(used, [...(users.get(used) ?? []), name]);
  const documents = readRules(system);
  const codes = codesIn(documents);
  const kits = usesInKits(system, [...tokens].filter(([name, { deprecated }]) => isPalette(name) || deprecated).map(([name]) => name));
  const found = { nodes, kits, users, documents, codes };
  return [...checkRules(documents, codes, system, exceptions), ...checkAlike(tokens), ...checkFonts(system.fonts), ...checkDeprecated(system, found), ...checkUnused(system, found, exceptions)];
}
