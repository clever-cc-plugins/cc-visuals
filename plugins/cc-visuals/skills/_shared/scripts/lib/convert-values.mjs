// Converts single values of foreign files into the types of a design system, only where the meaning stays exactly the same.

import { parseColor, toHex } from "./color.mjs";
import { GENERIC, MEASURE, isMeasure, kindOf } from "./value-kind.mjs";
import { GROUP_TYPES, WEIGHTS, readTokens } from "./tokens.mjs";

// The reason why a value cannot be taken over, for the person who decides about it.
export class Reason extends Error {}

export const LONGEST = 5000; // Of a text, and of all that the references in one value lead to.
const MOST_PARTS = 100; // Names of fonts, or layers of a shadow.
const MOST_LINE_HEIGHT = 5; // Above it, a number without a unit is meant in pixels or percent.
// Only the beginning of a long value is read, because many lines and references can lead to it.
function beginOf(value, level = 0) {
  if (typeof value === "string") return value.slice(0, 100);
  if (value === null || typeof value !== "object") return value;
  if (level > 3) return "...";
  return Array.isArray(value) ? value.slice(0, 9).map((part) => beginOf(part, level + 1)) : Object.fromEntries(Object.entries(value).slice(0, 9).map(([name, part]) => [name, beginOf(part, level + 1)]));
}
const quote = (value) => {
  const text = JSON.stringify(beginOf(value));
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
};
const no = (value, what) => {
  throw new Reason(`${quote(value)} ${what}`);
};

const WIDE = /^(?:inherit|initial|unset|revert|revert-layer)$/i;
const fromElsewhere = (word) => no(word, "is a word of CSS that takes its value from elsewhere");
const limited = (parts, value) => (parts.length > MOST_PARTS ? no(value, `has more than ${MOST_PARTS} parts, which no value of a design needs`) : parts);

export const isReference = (value) => typeof value === "string" && kindOf(value) === "reference";

// The number and unit of a value, or nothing. `unit` is for a number without one.
function measure(value, unit = "") {
  const text = isMeasure(value) ? `${value.value}${value.unit}` : ["number", "string"].includes(typeof value) ? String(value).trim() : "";
  const match = text.match(MEASURE);
  const number = parseFloat(text);
  return match && Number.isFinite(number) ? { number, unit: (match[1] ?? unit).toLowerCase() } : undefined;
}

const plain = (type, value) => ({ type, value, final: value });
const share = (percent) => Number((percent / 100).toPrecision(12)); // 1.1 / 100 has an error in the last digits.
const needsUnit = (value) => no(value, 'has no unit; if the file or its documentation says which one is meant, give it to this line of the mapping as "unit"');

const inUnits = (type, units, what) => (value, { unit }) => {
  const found = measure(value, unit) ?? no(value, `is no ${what}`);
  if (!found.unit && found.number) needsUnit(value);
  if (found.unit && !units.includes(found.unit)) no(value, `is in ${found.unit}, and a ${what} can only be in ${units.join(" or ")}`);
  return plain(type, { value: found.number, unit: found.unit || units[0] });
};
const dimension = inUnits("dimension", ["px", "rem"], "length");
const positive = (read) => (value, context) => ((measure(value)?.number ?? 0) < 0 ? no(value, "is negative, which means nothing here") : read(value, context));

function number(value, { unit }) {
  const found = measure(value, unit) ?? no(value, "is no number");
  return found.unit ? no(value, `is in ${found.unit}, and a number without a unit is needed here`) : plain("number", found.number);
}

function leading(value, { unit }) {
  const found = measure(value, unit) ?? no(value, "is no line height as a number or percentage");
  if (found.unit && found.unit !== "%") no(value, `is in ${found.unit}, but a line height is a multiple of the type size here`);
  if (!found.unit && found.number > MOST_LINE_HEIGHT) no(value, 'is too much for a multiple of the type size; if the file means percent or pixels, say so with "unit"');
  return plain("number", found.unit ? share(found.number) : found.number);
}

function tracking(value, context) {
  const found = measure(value, context.unit) ?? no(value, "is no letter spacing");
  if (!found.unit) return found.number ? needsUnit(value) : plain("number", 0);
  return ["em", "%"].includes(found.unit) ? plain("number", found.unit === "%" ? share(found.number) : found.number) : dimension(value, context);
}

const plainWord = (word) => word.toLowerCase().replace(/[\s-]/g, "");
const WEIGHT_WORDS = new Map(Object.entries(WEIGHTS).map(([word, weight]) => [plainWord(word), weight]));
function fontWeight(value, context) {
  const word = typeof value === "string" && WEIGHT_WORDS.get(plainWord(value));
  if (!word && !measure(value)) no(value, "is no font weight");
  return plain("fontWeight", word || number(value, context).value);
}

const COLOR_FIELDS = ["colorSpace", "components", "alpha", "hex"];
// Whether the code of a color is another color than its components, which may be rounded: the code has to lie between the
// colors that the components can have been, give or take 1, because some tools cut the code off instead of rounding it.
function isContradiction({ colorSpace, components, hex }) {
  if (!["srgb", "hsl"].includes(colorSpace) || !/^#[0-9a-f]{6}$/i.test(hex) || !Array.isArray(components) || components.length !== 3 || components.some((part) => part !== "none" && typeof part !== "number")) return false;
  const decimals = Math.max(colorSpace === "srgb" ? 2 : 0, ...components.map((part) => (String(part).split(".")[1] ?? "").length));
  const half = 0.5 / 10 ** decimals;
  const around = (part) => (part === "none" ? [part] : [part - half, part, part + half]);
  const [first, second, third] = components.map(around);
  const codes = first.flatMap((one) => second.flatMap((two) => third.map((three) => toHex(colorSpace, [one, two, three]))));
  return [1, 3, 5].some((i) => {
    const channel = (code) => parseInt(code.slice(i, i + 2), 16);
    const possible = codes.map(channel);
    return channel(hex) < Math.min(...possible) - 1 || channel(hex) > Math.max(...possible) + 1;
  });
}
function color(value) {
  if (typeof value === "string") {
    const parsed = parseColor(value.trim().replace(/\s+/g, " ")) ?? no(value, "is no color that can be read exactly; hex codes, rgb(), hsl(), oklab() and oklch() can");
    return plain("color", { ...parsed, hex: toHex(parsed.colorSpace, parsed.components) });
  }
  if (value === null || typeof value !== "object") no(value, "is no color");
  const unknown = Object.keys(value).filter((name) => !COLOR_FIELDS.includes(name));
  if (unknown.length) no(value, `is no color of the standard, because of ${unknown.slice(0, 5).join(", ")}`);
  if (isContradiction(value)) no(value, "has components and a hex code that contradict each other");
  if (value.colorSpace !== undefined || typeof value.hex !== "string") return plain("color", value);
  const { final } = color(value.hex);
  if (value.alpha !== undefined && final.alpha !== undefined) no(value, "gives its transparency twice, in the hex code and in alpha");
  return plain("color", value.alpha === undefined ? final : { ...final, alpha: value.alpha });
}

const NO_FONT = ["number", "dimension", "duration", "shadow", "calculation", "font"];
// One name of a font, without the quotes that CSS puts around it.
function fontName(given) {
  const wrong = () => no(given, "is no name of a font");
  const text = typeof given === "string" ? given.trim() : wrong();
  const quotes = text.match(/^(["'])([^]*)\1$/);
  const name = quotes ? quotes[2] : text.replace(/\s+/g, " ");
  if (!name.trim() || name.includes("\\")) wrong();
  if (quotes) return name.includes(quotes[1]) || GENERIC.test(name) ? wrong() : name; // In quotes, serif is the name of a font.
  if (WIDE.test(name)) fromElsewhere(name);
  if (/["'{}]|^#|var\(|^(?:none|default)$/i.test(name) || NO_FONT.includes(kindOf(name)) || name.split(" ").some((word) => kindOf(word) === "dimension")) wrong();
  return GENERIC.test(name) ? name.toLowerCase() : name;
}
function fontFamily(value, { resolve }) {
  const entriesOf = (given) => limited(Array.isArray(given) ? given : namesIn(given), given);
  const names = entriesOf(value).flatMap((entry) => (isReference(entry) ? entriesOf(resolve(entry).value) : [entry]));
  if (!names.length) no(value, "is no list of font names");
  return plain("fontFamily", limited(names, value).map(fontName));
}
// The names in a list as CSS writes it, with their quotes.
function namesIn(text) {
  if (text !== null && typeof text === "object") no(text, "holds several values in one, and only a list of font names fits here");
  const wrong = () => no(text, "is no list of font names");
  if (typeof text !== "string") wrong();
  const parts = text.match(/"[^"]*"|'[^']*'|,|[^"',]+/g) ?? [];
  if (parts.join("") !== text) wrong(); // A quote is never closed.
  const names = [[]];
  for (const part of parts) part === "," ? names.push([]) : part.trim() && names.at(-1).push(part.trim());
  return names.map(([name, ...more]) => (name === undefined || more.length || (!/^["']/.test(name) && !isReference(name) && /[(){};:!/<>]/.test(name)) ? wrong() : name));
}

const EASINGS = new Map(Object.entries({ linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1] }));
function cubicBezier(value, { resolve }) {
  const text = typeof value === "string" ? value.trim() : "";
  const numbers = EASINGS.get(text.toLowerCase()) ?? (Array.isArray(value) ? value : text.match(/^cubic-bezier\(([^()]*)\)$/i)?.[1].split(",")) ?? no(value, "is no easing that four numbers can describe");
  return plain("cubicBezier", (numbers.length === 4 ? numbers : no(value, "has not the four numbers of an easing")).map((n) => number(isReference(n) ? resolve(n).value : n, {}).value));
}

// The layers of a shadow as CSS writes it, each a list of its parts.
function layersIn(text) {
  const layers = [[]];
  let [word, depth] = ["", 0];
  const end = () => {
    if (word) layers.at(-1).push(word);
    word = "";
  };
  for (const sign of text) {
    if (!depth && /[\s,]/.test(sign)) {
      end();
      if (sign === ",") layers.push([]);
      continue;
    }
    word += sign;
    depth += "({".includes(sign) ? 1 : ")}".includes(sign) ? -1 : 0;
    if (depth < 0) break;
  }
  end();
  return depth ? no(text, "has a bracket without its other half") : layers;
}

const SHADOW_TYPES = { dropShadow: false, innerShadow: true }; // As Tokens Studio writes them.
function shadow(value, context) {
  const layerOf = ({ inset, ...parts }, context) => {
    const read = Object.entries(parts).map(([name, part]) => [name, convert(name === "color" ? "color" : "dimension", part, context)]);
    const as = (form) => ({ ...Object.fromEntries(read.map(([name, part]) => [name, part[form]])), ...(inset && { inset }) });
    return { value: as("value"), final: as("final") };
  };
  const fromWords = (given, context) => {
    const isLength = (word) => measure(isReference(word) ? context.resolve(word).value : word) !== undefined;
    const words = [...given];
    const isInset = (word) => /^inset$/i.test(word);
    const inset = isInset(words[0]) ? words.shift() : isInset(words.at(-1)) ? words.pop() : undefined;
    const ownColor = words.length && isLength(words[0]) ? words.pop() : words.shift();
    if (words.length < 2 || words.length > 4) no(value, "is no shadow of two to four lengths and a color");
    if (isLength(ownColor)) no(value, "is a shadow without a color");
    const [offsetX, offsetY, blur = 0, spread = 0] = words;
    return layerOf({ color: ownColor, offsetX, offsetY, blur, spread, inset: inset !== undefined }, context);
  };
  const fromObject = (given, context) => {
    const { color: ownColor, x, y, offsetX = x, offsetY = y, blur, spread = 0, type, inset = SHADOW_TYPES[type], ...more } = given;
    const unknown = Object.keys(more);
    if (Object.hasOwn(given, "x") && Object.hasOwn(given, "offsetX")) unknown.push("x");
    if (Object.hasOwn(given, "y") && Object.hasOwn(given, "offsetY")) unknown.push("y");
    if (type !== undefined && !(Object.hasOwn(SHADOW_TYPES, type) && given.inset === undefined)) unknown.push("type");
    if (unknown.length) no(given, `is a shadow with something that cannot be taken over: ${unknown.join(", ")}`);
    for (const [name, part] of Object.entries({ color: ownColor, offsetX, offsetY, blur })) if (part === undefined) no(given, `is a shadow without ${name}`);
    if (![undefined, true, false].includes(inset)) no(given, "is a shadow whose inset is neither true nor false");
    return layerOf({ color: ownColor, offsetX, offsetY, blur, spread, inset }, context);
  };
  const layersOf = (given, context) => {
    if (typeof given === "string" && !isReference(given)) return limited(layersIn(given), given).map((words) => fromWords(words, context));
    return given !== null && typeof given === "object" && !Array.isArray(given) ? [fromObject(given, context)] : no(given, "is no shadow");
  };
  const layersAt = (layer) => {
    if (!isReference(layer)) return layersOf(layer, context);
    const end = context.resolve(layer);
    return layersOf(end.value, end.context);
  };
  const layers = limited(Array.isArray(value) ? limited(value, value).flatMap(layersAt) : layersOf(value, context), value);
  if (!layers.length) no(value, "is no shadow");
  const as = (form) => (layers.length === 1 ? layers[0][form] : layers.map((layer) => layer[form]));
  return { type: "shadow", value: as("value"), final: as("final") };
}

const CONVERTERS = { color, dimension, size: positive(dimension), radius: positive(dimension), measure: positive(number), leading: positive(leading), tracking, fontFamily, fontWeight, shadow, duration: inUnits("duration", ["ms", "s"], "duration"), cubicBezier };
// The name of the converter for the tokens of a group.
export const converterOf = (group) => (Object.hasOwn(CONVERTERS, group) ? group : GROUP_TYPES[group][0]);
const WITH_LISTS = ["fontFamily", "shadow", "cubicBezier"];

// `name` comes from converterOf, or is the type of a part. The answer has the `type`, the `value` for the token file, and as `final`
// the same without references. `context` has the `unit` for bare numbers, `follow(reference, name)`, which answers like this
// function, and `resolve(reference)`, which gives the `value` at its end and the `context` for what stands in it. Throws a Reason.
export function convert(name, value, context) {
  if (typeof value === "string" && value.length > LONGEST) no(value, `is longer than ${LONGEST.toLocaleString("en")} signs, which no value of a design needs`);
  if (isReference(value)) return context.follow(value, name);
  if (typeof value === "string" && WIDE.test(value.trim())) fromElsewhere(value);
  if (typeof value === "string" && kindOf(value) === "calculation") no(value, "is a calculation, and only final values are taken over");
  if (Array.isArray(value) && !WITH_LISTS.includes(name)) no(value, "is a list; end the pattern with .* to take its entries one by one");
  return CONVERTERS[name](value, context);
}

// The final value as CSS, as a design system reads it.
export function cssOf({ type, final }) {
  const { tokens, errors } = readTokens({ x: { $type: type, $value: final } }, { wide: true });
  if (errors.length) no(final, `does not fit: ${errors[0].slice("x: ".length)}`);
  return tokens.get("x").css;
}

// What two colors have in common if they are the same. The hex code of a color beyond sRGB only comes close to it.
export const colorKey = ({ type, final }, css) => (type === "color" && final.colorSpace !== undefined && Array.isArray(final.components) && !toHex(final.colorSpace, final.components) ? `${css} ${JSON.stringify([final.colorSpace, final.components])}` : css);
