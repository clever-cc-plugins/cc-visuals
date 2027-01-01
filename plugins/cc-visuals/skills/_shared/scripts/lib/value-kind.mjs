// Says what a value of a foreign file is, by its type or by its look. This is for people and for sums; whether a value
// can be converted is decided where it is converted.

import { isObject } from "./assets.mjs";
import { readValue } from "./css-values.mjs";

// The types of the standard and those of the older form.
const KIND_OF_TYPE = {
  color: "color",
  dimension: "dimension", spacing: "dimension", sizing: "dimension", borderRadius: "dimension", borderWidth: "dimension", fontSize: "dimension", fontSizes: "dimension",
  number: "number", opacity: "number",
  duration: "duration",
  cubicBezier: "easing",
  shadow: "shadow", boxShadow: "shadow",
  fontFamily: "font", fontFamilies: "font", fontWeight: "font", fontWeights: "font", typography: "font",
};

const LONGEST = 5000; // A longer text is none of these, and would only take time.
const REFERENCE = /\{[^{}]+\}|var\(\s*--[^(),\s]*\s*\)/g;
const OPERATOR = /[*/+]|\0-|-\0|\s-\s/; // With \0 for each reference, whose name may hold such signs.
const MEASURE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?([a-z]+|%)?$/i;
const LENGTH = /^(?:%|px|r?em|r?ex|r?ch|r?cap|r?ic|r?lh|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|cm|mm|q|in|pt|pc)$/i;
const TIME = /^m?s$/i;
const COLOR_FUNCTION = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|device-cmyk)$/;
const COLOR_WORD = /^(?:transparent|currentcolor|black|silver|gray|white|maroon|red|purple|fuchsia|green|lime|olive|yellow|navy|blue|teal|aqua)$/i; // The basic names. The others are rare, and some are ordinary words.
const EASING = /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/i;
const GENERIC = /^(?:serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded)$/i;

const isColor = ({ type, value }) => type === "hash" || (type === "function" && COLOR_FUNCTION.test(value)) || (type === "word" && COLOR_WORD.test(value));

function isShadow(layer) {
  const lengths = layer.filter(({ type }) => type === "number");
  const others = layer.filter(({ type }) => type !== "number");
  const isVariable = ({ type, value }) => type === "function" && value === "var";
  return (
    lengths.length >= 2 && lengths.length <= 4 && lengths.every(({ value, unit }) => (unit ? LENGTH.test(unit) : value === 0)) &&
    others.every((part) => isColor(part) || isVariable(part) || (part.type === "word" && /^inset$/i.test(part.value))) &&
    (others.some(isColor) || (lengths.length > 2 && others.some(isVariable)))
  );
}

function kindOfText(given) {
  const text = given.trim();
  if (!text || text.length > LONGEST) return "text";
  const unit = text.match(MEASURE);
  if (unit) return !unit[1] ? "number" : LENGTH.test(unit[1]) ? "dimension" : TIME.test(unit[1]) ? "duration" : "text";
  if (/^#(?:[0-9a-f]{3,4}){1,2}$/i.test(text) || COLOR_WORD.test(text)) return "color";
  if (EASING.test(text)) return "easing";
  const bare = text.replace(REFERENCE, "\0");
  if (bare === "\0") return "reference";
  const parts = readValue(bare.replaceAll("\0", " var(--a) "));
  const call = parts[0]?.type === "function" && parts.slice(1).every(({ inside }) => inside.length) ? parts[0].value : null; // The function that is the whole value.
  if (call && COLOR_FUNCTION.test(call)) return "color";
  if (parts.some(({ type, value }) => type === "function" && /^(?:calc|min|max|clamp)$/.test(value))) return "calculation";
  if (call === "var") return "reference"; // With a value for the case that it is missing.
  if (/^(?:cubic-bezier|steps|linear)$/.test(call)) return "easing";
  const top = parts.filter(({ inside }) => !inside.length);
  const layers = [[]];
  for (const part of top) part.value === "," && part.type === "sign" ? layers.push([]) : layers.at(-1).push(part);
  if (layers.every(isShadow)) return "shadow"; // Before the operators, because its colors may hold a slash.
  if (bare.includes("\0") && OPERATOR.test(bare)) return "calculation";
  const areNames = top.every(({ type, value }) => type === "string" || type === "word" || value === "," || value === "var");
  if (areNames && layers.length > 1 && top.at(-1).type === "word" && GENERIC.test(top.at(-1).value)) return "font";
  return "text";
}

function kindOfObject(value) {
  if (Array.isArray(value)) {
    if (value.length === 4 && value.every((n) => typeof n === "number")) return "easing";
    if (value.length && value.every((layer) => isObject(layer) && kindOfObject(layer) === "shadow")) return "shadow";
    return value.every((name) => typeof name === "string") && value.some((name) => GENERIC.test(name)) ? "font" : "text";
  }
  const has = (...names) => names.every((name) => Object.hasOwn(value, name));
  if (has("colorSpace") || has("components") || has("r", "g", "b")) return "color";
  if (has("value", "unit") && typeof value.value === "number") return TIME.test(value.unit) ? "duration" : LENGTH.test(value.unit) ? "dimension" : "text";
  if ((has("offsetX") || has("x")) && has("blur")) return "shadow";
  return has("fontFamily") || has("fontSize") ? "font" : "text";
}

// The type goes first, even if the value is a reference or a calculation. Without a type, or with one that nobody
// knows, the look decides.
export function kindOf(value, type) {
  if (Object.hasOwn(KIND_OF_TYPE, type ?? "")) return KIND_OF_TYPE[type];
  if (typeof value === "number") return "number";
  if (typeof value === "string") return kindOfText(value);
  return value !== null && typeof value === "object" ? kindOfObject(value) : "text";
}
