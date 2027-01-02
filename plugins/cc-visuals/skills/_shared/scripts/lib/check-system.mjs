// Checks a design system against itself: codes in its rules that no token has, colors that nobody can tell apart, colors
// that nothing names, fonts without a file, and old names that are still in use. What keeps it from loading is checked there.

import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { acceptedKey } from "./check-exceptions.mjs";
import { knownColors } from "./check-work.mjs";
import { canBe, oklab, parseColor } from "./color.mjs";
import { readExceptions, shownIn } from "./exceptions.mjs";
import { findKits } from "./find-kits.mjs";
import { findUses } from "./find-uses.mjs";
import { valuesFor } from "./import-values.mjs";
import { cleaned, readForeign } from "./read-values.mjs";
import { ruleColorsIn } from "./rule-colors.mjs";

const ALIKE = 1; // Nobody can tell two colors apart that lie closer.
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

// The heading in a line of Markdown or HTML, or one that is underlined in the next line.
function headingAt(lines, i) {
  const line = lines[i];
  const [, signs, rest] = line.match(/^ {0,3}(#{1,6})[ \t](.*)$/) ?? [];
  if (signs) return { level: signs.length, name: rest.trim().replace(/[ \t]#+$/, "").trim() };
  const [, level, inside] = line.match(/^\s*<h([1-6])\b[^<>]*>(.*?)<\/h\1>/i) ?? [];
  if (level) return { level: Number(level), name: inside.split(/<[^<>]*>/).join("").trim() };
  const underline = lines[i + 1]?.match(/^ {0,3}(=+|-+)[ \t]*$/)?.[1];
  const isText = /^ {0,3}[^\s#>|*+`~<-]/.test(line) && !/^ {0,3}(?:\d+[.)][ \t]|[=-]+[ \t]*$)/.test(line);
  return underline && isText ? { level: underline[0] === "=" ? 1 : 2, name: line.trim() } : undefined;
}

// The headings above each line. The title of a document says nothing about the place, unless there is no other heading.
function sectionsOf(text) {
  const headings = [];
  let [open, fence] = [[], undefined];
  const lines = text.split("\n");
  const head = lines[0].trim() === "---" ? lines.indexOf("---", 1) : -1; // The data before the text has no headings.
  const above = lines.map((line, i) => {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (i <= head) return open;
    if (fence) fence = mark?.startsWith(fence) ? undefined : fence;
    else if (mark) fence = mark;
    else {
      const heading = headingAt(lines, i);
      if (heading) {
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
  [...new Set(rules.map((path) => realpathSync(path)))].map((path) => {
    const file = shownIn(root)(path);
    try {
      return { file, text: cleaned(readForeign(path, "it is larger than 5 MB, and no more is read; divide it")) };
    } catch (error) {
      return { file, text: "", problem: error.message.replace(path, file) };
    }
  });

// The colors in the rules, those at the same place once. What cannot be compared has no `hex`.
function codesIn(documents) {
  const codes = new Map();
  for (const { file, text } of documents) {
    const sections = sectionsOf(text);
    for (const { text: written, hex, line } of ruleColorsIn(text)) {
      const key = JSON.stringify([file, sections[line - 1], acceptedKey(hex ?? written)]);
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
  const isAccepted = ({ hex, written, file }) => values.some(({ value, fits }) => acceptedKey(value) === acceptedKey(hex ?? written) && fits(file));
  return [
    ...documents.filter(({ problem }) => problem).map(({ file, problem }) => warn("rule-color", file, `The colors in this document were not looked at: ${problem}. Until it can be read, look through it by eye.`)),
    ...codes.filter((code) => !known.has(code.hex) && !isAccepted(code)).flatMap(({ file, section, written, hex, line, count }) => {
      const place = `${file}:${line}${section ? `, section "${section}"` : ""}${count > 1 ? `, ${count} places there` : ""}`;
      if (hex === undefined) return [warn("rule-color", written, `${place}. A color in this notation cannot be compared. Look at it by eye, and name a token or accept it under "values".`)];
      const { hex: nearest, name, away } = nearestTo(hex);
      const { colorSpace, components } = parseColor(written) ?? {};
      if (away <= MOST_ROUNDED && ROUNDED.includes(colorSpace) && canBe(colorSpace, components, nearest)) return [];
      return [warn("rule-color", written, `${place}. No token has this color${nearest ? `; the nearest is ${name} with ${nearest}, ${away.toFixed(1)} away` : ""}. Name a token, add one, or accept the code under "values" if it was rejected or belongs to others.`)];
    }),
  ];
}

// Only colors with the same transparency are compared: a half transparent form of a color is meant to be another one. Each
// group of colors that lie close to each other, one by one, is named once.
function checkAlike(tokens) {
  const byValue = Map.groupBy([...tokens].filter(([name, { type, refersTo, deprecated }]) => isPalette(name) && type === "color" && !refersTo && !deprecated), ([, { css }]) => css.replace(/^(.{7})ff$/, "$1"));
  let rest = [...byValue].map(([css, same]) => ({ css, name: same[0][0], place: oklab(css.slice(0, 7)) }));
  const findings = [];
  while (rest.length) {
    const group = [rest[0]];
    rest = rest.slice(1);
    for (const one of group) {
      const isNear = (two) => one.css.slice(7) === two.css.slice(7) && apart(one.place, two.place) < ALIKE;
      group.push(...rest.filter(isNear));
      rest = rest.filter((two) => !isNear(two));
    }
    if (group.length === 1) continue;
    const names = group.length === 2 ? `${group[0].name} and ${group[1].name}` : few(group.map(({ name }) => name));
    findings.push(warn("colors-alike", names, `${few(group.map(({ css }) => css))} lie less than ${ALIKE} apart${group.length > 2 ? ", each from another of them" : ""}, so nobody can tell them apart. Keep one and let the other names refer to it, or move them further apart if the difference has a meaning.`));
  }
  return findings;
}

// A text as single words in small letters: "seaGreen", "Sea-green" and "sea green" become the same.
const wordsOf = (text) => text.replace(/(?<=\p{Ll})(?=\p{Lu})|(?<=\p{L})(?=\p{N})|[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();

// Whether the rules name a token: by its path, or by its own name with other signs, such as "Slate 300" for color.slate.300.
// "Slate 100 to 300" and "Slate" stand for all steps, so the name of a group counts as well.
function nameFinder(text) {
  const all = ` ${wordsOf(text)} `;
  const has = (words) => all.includes(` ${words} `) || all.includes(` ${words.replaceAll(" ", "")} `);
  return (name) => {
    const steps = name.split(".").slice(1).filter((step) => step !== "$root");
    const own = wordsOf(steps.join(" "));
    const family = own.replace(/(?: \p{N}+)+$/u, ""); // Without the number of a step.
    const groups = steps.slice(1).map((_, i) => wordsOf(steps.slice(0, i + 1).join(" ")));
    return has(`color ${own}`) || [own, family, ...groups].some((words) => /\p{L}{2}/u.test(words) && has(words)); // A name such as "1" stands in every text.
  };
}

// The tokens that the exceptions compare something with.
const comparedIn = ({ files }) =>
  files.flatMap(({ colors = [], mapping }) => {
    if (!mapping || mapping.unread) return colors.map(([, name]) => name);
    const read = new Map(mapping.sources.map(({ name, found, problem }) => [name, problem === undefined || problem === "empty" ? found : { values: [], passedOver: [] }]));
    const { values, open } = valuesFor(mapping.json, read);
    return [...values, ...open].flatMap(({ to }) => to);
  });

// What the kits of the project use of some tokens, and the files of kits that cannot be read.
function usesInKits(system, names, { kits, unread }) {
  const [uses, unchecked] = [new Map(), new Map(unread.map(({ file, reason }) => [file, reason]))];
  const asked = new Set(names);
  const kept = [...system.tokens.keys()].filter((name) => !asked.has(name));
  for (const { file } of kits.length ? system.index.tokens : []) {
    const found = findUses(names, kept, { root: system.root, out: realpathSync(resolve(system.dir, file)), system: system.file, kits });
    for (const [name, places] of found.inKits) uses.set(name, new Set([...(uses.get(name) ?? []), ...places]));
    for (const { file: each, reason } of found.unchecked) unchecked.set(each, reason);
  }
  return { uses, unchecked };
}

const checkKits = ({ root }, { unchecked }) =>
  [...unchecked].map(([file, reason]) => warn("kit-unread", file, `Nobody knows what this design kit uses of the system, because something in this file is wrong or cannot be read: ${reason.replaceAll(`${root}/`, "")}. Repair it and run the audit again.`));

function checkUnused({ tokens, root }, { kits, project, users, documents, codes }, exceptions) {
  const compared = new Set(comparedIn(exceptions));
  const written = new Set(codes.map(({ hex }) => hex));
  const isNamed = nameFinder(documents.map(({ text }) => text).join("\n"));
  const unused = [...tokens].filter(([name, { type, css }]) => isPalette(name) && !users.has(name) && !kits.uses.has(name) && !compared.has(name) && !(type === "color" && written.has(css.slice(0, 7))) && !isNamed(name));
  if (!unused.length) return [];
  const shown = unused.map(([name, { deprecated }]) => `${name}${deprecated ? " (old name)" : ""}`);
  const lookedAt = `the other tokens, the exceptions, and the rules (${few(documents.filter(({ problem }) => !problem).map(({ file }) => file)) || "none could be read"}). ${project.kits.length ? `So were the design kits (${few(project.kits.map(shownIn(root)))})` : "And no design kit was found"}${project.skipped.length ? `, but these places hold or could hold one and were not looked at: ${few(project.skipped.map(({ file }) => file))}` : ""}`;
  const detail = `A remark, not a fault: named nowhere that was looked at: ${few(shown, MOST_NAMES)}. Looked at were ${lookedAt}. Websites and finished work were not asked, so search there before you take one out; a brand may also own colors that it seldom needs.`;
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

// What this check does not see in the rules. Whoever reads its answer has to know.
export const NOT_SEEN = "In the rules these are not seen: codes of three or four digits in a sentence without a word for a color before them; such codes in a table or in code, if they can also be a number or a word such as add, and nothing there says that they are colors; white and black by name; colors as plain numbers such as CMYK or Pantone; pictures; and font families.";

// `system` is what loadSystem gives, `exceptions` what readExceptions gives, and `project` what findKits gives. All findings
// are remarks or warnings, and there can be many; `tokens` of "token-unused" has all names, of which its detail has the first.
export function checkSystem(system, exceptions = readExceptions(system), project = findKits(system)) {
  const { tokens } = system;
  const nodes = nodesOf(system.tokensJson);
  const users = new Map(); // From a token to the tokens that refer to it.
  for (const [name, { $value }] of nodes) for (const used of referencesIn($value)) users.set(used, [...(users.get(used) ?? []), name]);
  const documents = readRules(system);
  const codes = codesIn(documents);
  const kits = usesInKits(system, [...tokens].filter(([name, { deprecated }]) => isPalette(name) || deprecated).map(([name]) => name), project);
  const found = { nodes, kits, project, users, documents, codes };
  return [...checkKits(system, kits), ...checkRules(documents, codes, system, exceptions), ...checkAlike(tokens), ...checkFonts(system.fonts), ...checkDeprecated(system, found), ...checkUnused(system, found, exceptions)];
}
