// Reads the part of the DTCG 2025.10 format that a design kit needs.

import { toHex } from "./color.mjs";

const WEIGHTS = {
  thin: 100, hairline: 100, "extra-light": 200, "ultra-light": 200, light: 300, normal: 400, regular: 400, book: 400, medium: 500,
  "semi-bold": 600, "demi-bold": 600, bold: 700, "extra-bold": 800, "ultra-bold": 800, black: 900, heavy: 900,
};
const GENERIC = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui"]);

// A CSS string that can safely stand inside a <style> element.
export const cssString = (text) => `"${text.replace(/["\\<>\p{Cc}]/gu, (c) => `\\${c.codePointAt(0).toString(16)} `)}"`;

const byte = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
const reference = (value) => (typeof value === "string" ? value.match(/^\{([^{}]+)\}$/)?.[1] : undefined);

function hexColor(value) {
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return value.toLowerCase();
  if (/^#[0-9a-f]{3,4}$/i.test(value)) return `#${[...value.slice(1)].map((c) => c + c).join("")}`.toLowerCase();
  throw new Error(`"${value}" is not a hex color`);
}

function color(value) {
  if (typeof value === "string") return hexColor(value);
  const alpha = value?.alpha ?? 1;
  const suffix = alpha < 1 ? byte(alpha) : "";
  if (value?.hex) return hexColor(value.hex).slice(0, 7) + suffix;
  const components = value?.components;
  if (components?.length !== 3 || components.some((c) => c !== "none" && typeof c !== "number")) throw new Error("a color needs a hex value or three components");
  if (value.colorSpace === "srgb" && components.some((c) => c < 0 || c > 1)) throw new Error("an sRGB color needs components from 0 to 1");
  const hex = toHex(value.colorSpace, components);
  if (!hex) throw new Error(`color space "${value.colorSpace}" needs a hex value`);
  return hex + suffix;
}

function dimension(value) {
  if (typeof value?.value !== "number" || !["px", "rem"].includes(value.unit)) throw new Error("a dimension needs a number and the unit px or rem");
  return `${value.value}${value.unit}`;
}

function fontFamily(value) {
  const names = [value].flat();
  if (!names.length || names.some((n) => typeof n !== "string" || !n)) throw new Error("a font family needs one or more names");
  return names.map((n) => (GENERIC.has(n) ? n : cssString(n))).join(", ");
}

function fontWeight(value) {
  const weight = Object.hasOwn(WEIGHTS, value) ? WEIGHTS[value] : value;
  if (typeof weight !== "number" || weight < 1 || weight > 1000) throw new Error(`"${value}" is not a font weight`);
  return String(weight);
}

function number(value) {
  if (typeof value !== "number") throw new Error(`"${value}" is not a number`);
  return String(value);
}

const simple = { color, dimension, fontFamily, fontWeight, number };

function collect(node, path, inherited, found) {
  const type = node.$type ?? inherited;
  if ("$value" in node) return found.set(path.join("."), { type, value: node.$value });
  for (const [key, child] of Object.entries(node))
    if ((!key.startsWith("$") || key === "$root") && child && typeof child === "object") collect(child, [...path, key], type, found);
  return found;
}

export function readTokens(json) {
  const found = collect(json, [], undefined, new Map());
  const [tokens, ignored, errors] = [new Map(), [], []];

  // Follows references to the final value and type.
  const resolve = (value, type, trail) => {
    const target = reference(value);
    if (!target) return { value, type };
    if (trail.includes(target)) throw new Error(`reference cycle: ${[...trail, target].join(" -> ")}`);
    const next = found.get(target);
    if (!next) throw new Error(`refers to "${target}", which does not exist`);
    const result = resolve(next.value, next.type, [...trail, target]);
    return { value: result.value, type: type ?? result.type };
  };

  const typography = (value, path) => {
    const part = (name, read) => {
      if (value?.[name] === undefined) throw new Error(`typography needs ${name}`);
      return read(resolve(value[name], undefined, [path]).value);
    };
    if (value?.letterSpacing !== undefined) ignored.push(`${path}.letterSpacing`);
    return `${part("fontWeight", fontWeight)} ${part("fontSize", dimension)}/${part("lineHeight", number)} ${part("fontFamily", fontFamily)}`;
  };

  for (const [path, token] of found) {
    try {
      const { value, type } = resolve(token.value, token.type, [path]);
      if (!type) throw new Error("has no $type");
      if (type === "typography") tokens.set(path, { type, css: typography(value, path) });
      else if (Object.hasOwn(simple, type)) tokens.set(path, { type, css: simple[type](value) });
      else ignored.push(path);
    } catch (error) {
      errors.push(`${path}: ${error.message}`);
    }
  }
  return { tokens, ignored, errors };
}

export const cssName = (path) => `--${path.replace(/[^\w-]+/g, "-")}`;

export const tokensToCss = (tokens) => [...tokens].map(([path, { css }]) => `${cssName(path)}: ${css};`).join("\n");
