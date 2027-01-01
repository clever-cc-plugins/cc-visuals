// Reads the part of the DTCG 2025.10 format that design kits and design systems need.

import { toHex } from "./color.mjs";

export const WEIGHTS = {
  thin: 100, hairline: 100, "extra-light": 200, "ultra-light": 200, light: 300, normal: 400, regular: 400, book: 400, medium: 500,
  "semi-bold": 600, "demi-bold": 600, bold: 700, "extra-bold": 800, "ultra-bold": 800, black: 900, heavy: 900,
};

// The groups of a design system and the types that their tokens can have. Letter spacing is a length, or as a number a
// multiple of the type size.
export const GROUP_TYPES = {
  color: ["color"], role: ["color"], chart: ["color"], status: ["color"], print: ["color"],
  font: ["fontFamily"], size: ["dimension"], weight: ["fontWeight"], leading: ["number"], tracking: ["number", "dimension"], measure: ["number"],
  space: ["dimension"], radius: ["dimension"], shadow: ["shadow"], duration: ["duration"], easing: ["cubicBezier"],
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

// Contrast is calculated from the colors of a system, so an odd transparency must not pass as opaque.
function strictColor(value) {
  const alpha = value?.alpha ?? 1;
  if (value?.hex !== undefined && !/^#[0-9a-f]{6}$/i.test(value.hex)) throw new Error("the hex value of a color needs six digits; transparency belongs in alpha");
  if (typeof alpha !== "number" || alpha < 0 || alpha > 1) throw new Error("alpha must be a number from 0 to 1");
  return color(value);
}

function notNegative(value) {
  const css = dimension(value);
  if (value.value < 0) throw new Error("the blur of a shadow cannot be negative");
  return css;
}

function duration(value) {
  if (typeof value?.value !== "number" || value.value < 0 || !["ms", "s"].includes(value.unit)) throw new Error("a duration needs a number from 0 and the unit ms or s");
  return `${value.value}${value.unit}`;
}

function cubicBezier(value) {
  if (!Array.isArray(value) || value.length !== 4 || value.some((n) => typeof n !== "number") || [value[0], value[2]].some((x) => x < 0 || x > 1)) throw new Error("an easing needs four numbers, the first and the third from 0 to 1");
  return `cubic-bezier(${value.join(", ")})`;
}

const forSystems = { ...simple, color: strictColor, duration, cubicBezier };

// Forms of the standard that are not read. A system lists them, so that no token vanishes without a word.
const UNREAD = ["$ref", "$extends"];

// Gives a Map of all tokens. `notes` gets what a kit passes over: `unread` are entries { path, form } that are
// no tokens or have a form nobody reads, `errors` are tokens below other tokens.
function collect(node, path, inherited, found, notes) {
  const [type, deprecated] = [node.$type ?? inherited.type, node.$deprecated ?? inherited.deprecated];
  const isToken = "$value" in node;
  const name = path.join(".");
  if (isToken) found.set(name, { path, type, deprecated, value: node.$value, node });
  for (const form of UNREAD) if (form in node) notes.unread.push({ path, form });
  const isOldToken = !isToken && path.length > 0 && "value" in node && (node.value === null || typeof node.value !== "object"); // As before the standard, without "$".
  if (isOldToken) notes.unread.push({ path });
  const [below, belowNotes] = isToken ? [new Map(), { unread: [], errors: [] }] : [found, notes];
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith("$") && key !== "$root") continue;
    if (child && typeof child === "object") collect(child, [...path, key], { type, deprecated }, below, belowNotes);
    else if (!isOldToken) notes.unread.push({ path: [...path, key] });
  }
  if (isToken) {
    for (const { path: lost } of [...below.values(), ...belowNotes.unread.filter(({ form }) => form)]) notes.errors.push(`${name}: is a token, but also a group with ${lost.join(".")}`);
    notes.errors.push(...belowNotes.errors);
    notes.unread.push(...belowNotes.unread.filter(({ form }) => !form));
  }
  return found;
}

// The names of all tokens in a file, also of those with a type that nobody reads.
export const tokenNames = (json) => [...collect(json, [], {}, new Map(), { unread: [], errors: [] }).keys()];

const unreadName = ({ path, form }) => `${path.join(".") || "the whole file"}${form ? ` (${form})` : ""}`;

const isDeviation = ({ node }) => {
  const reason = node.$extensions?.["cc-visuals"]?.deviates;
  return typeof reason === "string" && reason.trim() !== "";
};

// Puts several token files together. `parts` are { file, json } in their order. What a group says about
// its tokens is written to each of them, because it holds for its own file only. `json` holds tokens only;
// `ignored` names everything else, as readTokens does.
export function mergeTokens(parts) {
  const [all, unread, errors] = [new Map(), [], []];
  for (const [order, { file, json }] of parts.entries()) {
    const notes = { unread: [], errors: [] };
    for (const [name, token] of collect(json, [], {}, new Map(), notes)) {
      const earlier = all.get(name);
      if (earlier && !isDeviation(token)) errors.push(`${name}: is in ${earlier.file} and in ${file}; remove one, or give the reason in "deviates"`);
      else all.set(name, { ...token, file, order });
    }
    unread.push(...notes.unread.map((entry) => ({ ...entry, file, order })));
    errors.push(...notes.errors.map((message) => `${message} in ${file}`));
  }
  const merged = Object.create(null); // Without a prototype, "__proto__" is a name like any other.
  const isBelowToken = ({ path, file }) => {
    const token = path.slice(0, -1).map((_, i) => all.get(path.slice(0, i + 1).join("."))).find(Boolean);
    if (token) errors.push(`${token.path.join(".")}: is a token in ${token.file}, but a group with ${path.join(".")} in ${file}`);
    return Boolean(token);
  };
  for (const token of all.values()) {
    if (isBelowToken(token)) continue;
    const { path, type, deprecated, node } = token;
    const parent = path.slice(0, -1).reduce((at, key) => (at[key] ??= Object.create(null)), merged);
    const own = Object.fromEntries(Object.entries(node).filter(([key]) => key.startsWith("$") && key !== "$root" && !UNREAD.includes(key)));
    parent[path.at(-1)] = { ...own, ...(type !== undefined && { $type: type }), ...(deprecated !== undefined && { $deprecated: deprecated }) };
  }
  // A later file may write out what cannot be read.
  const isWrittenOut = ({ path, form, order }) => form !== "$extends" && all.get(path.join("."))?.order > order;
  const left = unread.filter((entry) => !isWrittenOut(entry) && !(entry.form && isBelowToken(entry)));
  return { json: merged, ignored: left.map(unreadName), errors };
}

// `wide` is for design systems: more types, and each token says whether it is deprecated and what it refers to.
// A kit is read without it, because there an odd shadow was never an error.
export function readTokens(json, { wide = false } = {}) {
  const readers = wide ? forSystems : simple;
  const [tokens, ignored, errors, notes] = [new Map(), [], [], { unread: [], errors: [] }];
  const found = collect(json, [], {}, new Map(), notes);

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

  const shadow = (value, path) => {
    const layer = (item) => {
      const given = resolve(item, undefined, [path]).value;
      const part = (name, read) => {
        if (given?.[name] === undefined) throw new Error(`a shadow needs ${name}`);
        return read(resolve(given[name], undefined, [path]).value);
      };
      if (![undefined, true, false].includes(given?.inset)) throw new Error("inset must be true or false");
      return `${given?.inset ? "inset " : ""}${part("offsetX", dimension)} ${part("offsetY", dimension)} ${part("blur", notNegative)} ${part("spread", dimension)} ${part("color", strictColor)}`;
    };
    const layers = [value].flat(1);
    if (!layers.length) throw new Error("a shadow needs at least one layer");
    return layers.map(layer).join(", ");
  };

  for (const [path, token] of found) {
    try {
      const { value, type } = resolve(token.value, token.type, [path]);
      if (!type) throw new Error("has no $type");
      const target = reference(token.value);
      const more = wide && { ...(token.deprecated && { deprecated: true }), ...(target && { refersTo: target }) };
      if (type === "typography") tokens.set(path, { type, css: typography(value, path), ...more });
      else if (wide && type === "shadow") tokens.set(path, { type, css: shadow(value, path), ...more });
      else if (Object.hasOwn(readers, type)) tokens.set(path, { type, css: readers[type](value), ...more });
      else ignored.push(path);
    } catch (error) {
      errors.push(`${path}: ${error.message}`);
    }
  }
  if (wide) {
    ignored.push(...notes.unread.map(unreadName));
    errors.push(...notes.errors);
  }
  return { tokens, ignored, errors };
}

export const cssName = (path) => `--${path.replace(/[^\w-]+/g, "-")}`;

export const tokensToCss = (tokens) => [...tokens].map(([path, { css }]) => `${cssName(path)}: ${css};`).join("\n");
