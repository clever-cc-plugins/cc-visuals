// Says what a value of a foreign file is, by its type or by its look. This is for people and for sums; whether a value
// can be converted is decided where it is converted.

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

export const isKnownType = (type) => Object.hasOwn(KIND_OF_TYPE, type);

const LONGEST = 5000; // A longer text is none of these, and would only take time.
const REFERENCE = /\{[^{}]+\}|var\(\s*--[^(),\s]*\s*\)/g;
const OPERATOR = /[*/+]|\0-|-\0|\s-\s/; // With \0 for each reference, whose name may hold such signs.
export const MEASURE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?([a-z]+|%)?$/i;
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const LENGTH = /^(?:%|px|r?em|r?ex|r?ch|r?cap|r?ic|r?lh|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|cm|mm|q|in|pt|pc)$/i;
const TIME = /^m?s$/i;
const COLOR_FUNCTION = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|device-cmyk)$/;
const COLOR_WORD = /^(?:transparent|currentcolor|black|silver|gray|white|maroon|red|purple|fuchsia|green|lime|olive|yellow|navy|blue|teal|aqua)$/i; // The basic names. The others are rare, and some are ordinary words.
const EASING = /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/i;
export const GENERIC = /^(?:serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded)$/i;

const isColor = ({ type, value }) => (type === "hash" && HEX.test(value)) || (type === "function" && COLOR_FUNCTION.test(value)) || (type === "word" && COLOR_WORD.test(value));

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
  if (HEX.test(text) || COLOR_WORD.test(text)) return "color";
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

const isSimple = (value) => value === null || typeof value !== "object";
const isReference = (value) => typeof value === "string" && /^\{[^{}]+\}$/.test(value);
const isNumber = (value) => typeof value === "number" || isReference(value);
const isSimpleList = (value) => Array.isArray(value) && value.every(isSimple);
const isShare = (value) => isReference(value) || (value >= 0 && value <= 1);
const fieldsOf = (value) => (value instanceof Map ? Object.fromEntries(value) : value);

// The shapes of objects and lists, by kind. They take Maps as well, and look at the first levels only.
export const isMeasure = (value) => !isSimple(value) && !Array.isArray(value) && (({ value: number, unit, ...more }) => isNumber(number) && typeof unit === "string" && !Object.keys(more).length)(fieldsOf(value));
const isColorObject = (value) => {
  if (isSimple(value) || Array.isArray(value)) return false;
  const color = fieldsOf(value);
  const { colorSpace, components, hex } = color;
  const has = (...names) => names.every((name) => Object.hasOwn(color, name) && isSimple(color[name]));
  const isOfStandard = typeof colorSpace === "string" && isSimpleList(components) && components.length > 0;
  return (isOfStandard || (typeof hex === "string" && HEX.test(hex)) || has("r", "g", "b") || has("h", "s", "l")) && Object.entries(color).every(([name, part]) => name === "components" || isSimple(part));
};
const isPart = (value) => isSimple(value) || isMeasure(value) || isColorObject(value);
const isLayer = (value) => {
  if (isSimple(value) || Array.isArray(value)) return false;
  const layer = fieldsOf(value);
  const has = (...names) => names.some((name) => Object.hasOwn(layer, name));
  return has("offsetX", "x") && has("offsetY", "y") && has("blur") && Object.values(layer).every(isPart);
};
const isTypography = (value, isTyped) => {
  if (isSimple(value) || Array.isArray(value)) return false;
  const style = fieldsOf(value);
  const has = (name) => Object.hasOwn(style, name);
  const isNamed = isTyped ? ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing"].some(has) : has("fontFamily") && has("fontSize");
  return isNamed && Object.values(style).every((part) => isPart(part) || isSimpleList(part));
};

const SHAPES = {
  color: isColorObject,
  dimension: isMeasure,
  duration: isMeasure,
  number: () => false,
  easing: (value) => Array.isArray(value) && value.length === 4 && value.every(isNumber) && isShare(value[0]) && isShare(value[2]),
  shadow: (value, isTyped) => isLayer(value) || (Array.isArray(value) && value.length > 0 && value.every((layer) => isLayer(layer) || isReference(layer)) && (isTyped || value.some(isLayer))),
  font: (value, isTyped) => isTypography(value, isTyped) || (isSimpleList(value) && value.length > 0 && value.every((name) => typeof name === "string") && (isTyped || value.some((name) => GENERIC.test(name)))),
};

// Whether an object or list has the shape of a known type. Without one, any shape counts.
export const hasShape = (value, type) => (type === undefined ? kindOfObject(value) !== "text" : SHAPES[KIND_OF_TYPE[type]](value, true));

function kindOfObject(value) {
  if (isMeasure(value)) {
    const { unit } = fieldsOf(value);
    return TIME.test(unit) ? "duration" : LENGTH.test(unit) ? "dimension" : "text";
  }
  return ["color", "easing", "shadow", "font"].find((kind) => SHAPES[kind](value, false)) ?? "text";
}

// The type goes first, even if the value is a reference or a calculation. Without a type, or with one that nobody
// knows, the look decides.
export function kindOf(value, type) {
  if (isKnownType(type ?? "")) return KIND_OF_TYPE[type];
  if (typeof value === "number") return "number";
  if (typeof value === "string") return kindOfText(value);
  return value !== null && typeof value === "object" ? kindOfObject(value) : "text";
}
