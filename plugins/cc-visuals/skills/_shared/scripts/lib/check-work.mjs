// Compares the colors and fonts in finished work with those of a design system. Each that the system does not have is one
// entry with its places, because many places often have one cause.

import { realpathSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { isInside, readRegular } from "./assets.mjs";
import { oklab } from "./color.mjs";
import { colorsIn, familiesIn, familyNames, hexOf } from "./find-colors.mjs";
import { MOST_BYTES } from "./read-values.mjs";

const MOST_PLACES = 5;
const MOST_FOLDERS = 5;

export const keyOf = (family) => family.trim().replace(/\s+/g, " ").toLowerCase();

// The text of a file, or why it is not searched.
function read(root, file) {
  try {
    const path = realpathSync(join(root, file));
    if (!isInside(root, path)) return { why: "it leads out of the project" };
    const { data, isTooLarge } = readRegular(path, MOST_BYTES);
    if (isTooLarge) return { why: "it is larger than 5 MB" };
    if (!data) return { why: "this is no file" };
    return data.includes(0) ? { why: "it is no text" } : { text: data.toString("utf8") };
  } catch (error) {
    return { why: `it cannot be read: ${error.message}` };
  }
}

// The colors of all tokens as a Map from their six digits to a name. A token with a value of its own names a color better
// than one that refers to it, and one in use better than a deprecated one.
export function knownColors(tokens) {
  const rank = ({ type, refersTo, deprecated }) => (type === "color" ? 0 : 4) + (deprecated ? 2 : 0) + (refersTo ? 1 : 0);
  const known = new Map();
  for (const [name, token] of [...tokens].filter(([, { type }]) => type === "color" || type === "shadow").sort(([, a], [, b]) => rank(a) - rank(b)))
    for (const [hex] of token.css.matchAll(/#[0-9a-f]{6}/g)) if (!known.has(hex)) known.set(hex, name);
  return known;
}

export const knownFonts = ({ fonts, tokens }) =>
  new Set([...fonts.map(({ family }) => family), ...[...tokens.values()].flatMap(({ type, css }) => (type === "fontFamily" || type === "typography" ? familyNames(css, type === "typography") : []))].map(keyOf));

// As `distance` measures it, but each color is converted only once.
function nearestIn(known) {
  const all = [...known].map(([hex, token]) => ({ token, hex, place: oklab(hex) }));
  return (hex) => {
    const place = oklab(hex);
    let [nearest, least] = [null, Infinity];
    for (const color of all) {
      const distance = Math.hypot(...place.map((part, i) => part - color.place[i]));
      if (distance < least) [nearest, least] = [color, distance];
    }
    return nearest && { token: nearest.token, hex: nearest.hex, distance: Number(least.toFixed(2)) };
  };
}

// Collects places under a key. `written` are the forms in which the same thing is written.
function collector(most) {
  const entries = new Map();
  return {
    add(key, written, file, line) {
      if (!entries.has(key)) entries.set(key, { key, written: new Set(), count: 0, files: 0, last: null, folders: new Map(), places: [] });
      const entry = entries.get(key);
      const folder = dirname(file);
      entry.written.add(written);
      entry.count++;
      if (entry.last !== file) entry.files++;
      entry.last = file;
      entry.folders.set(folder, (entry.folders.get(folder) ?? 0) + 1);
      if (entry.places.length >= most) return;
      const place = `${file}:${line}`;
      if (entry.places.at(-1) !== place) entry.places.push(place); // A line can hold it twice.
    },
    sorted: () => [...entries.values()].sort((a, b) => b.count - a.count || (a.key < b.key ? -1 : 1)),
  };
}

// `files` are paths from the root of the project, as listFiles gives them. `accepted` are { value, fits(path) }: a color in
// any notation or a font family, and where it may stand. `searched` is the number of files.
// `inFull` gives all places and folders, not only the first.
export function checkWork(system, { files, accepted = [], inFull = false }) {
  const [knownHexes, knownFamilies] = [knownColors(system.tokens), knownFonts(system)];
  const places = Map.groupBy(accepted.flatMap((entry) => [hexOf(entry.value), keyOf(entry.value.replace(/^(["'])(.*)\1$/, "$2"))].map((key) => ({ key, ...entry }))), ({ key }) => key);
  const isAccepted = (key, file) => (places.get(key) ?? []).some(({ fits }) => fits(file));
  const [colors, fonts, skipped] = [collector(inFull ? Infinity : MOST_PLACES), collector(inFull ? Infinity : MOST_PLACES), []];
  for (const file of files) {
    const { text, why } = read(system.root, file);
    if (why) {
      skipped.push({ file, why });
      continue;
    }
    const extension = extname(file).toLowerCase();
    for (const { text: written, hex, line } of colorsIn(text, extension)) if (!knownHexes.has(hex) && !isAccepted(hex, file)) colors.add(hex, written, file, line);
    for (const { family, line } of familiesIn(text, extension)) if (!knownFamilies.has(keyOf(family)) && !isAccepted(keyOf(family), file)) fonts.add(keyOf(family), family, file, line);
  }
  const nearest = nearestIn(knownHexes);
  return {
    colors: colors.sorted().map(({ key: hex, written, count, files: number, folders, places: first }) => ({
      hex,
      written: [...written],
      count,
      files: number,
      folders: [...folders].map(([folder, n]) => ({ folder, count: n })).sort((a, b) => b.count - a.count || (a.folder < b.folder ? -1 : 1)).slice(0, inFull ? Infinity : MOST_FOLDERS),
      places: first,
      nearest: nearest(hex),
    })),
    fonts: fonts.sorted().map(({ written, count, files: number, places: first }) => ({ family: [...written][0], count, files: number, places: first })),
    searched: files.length - skipped.length,
    skipped,
  };
}
