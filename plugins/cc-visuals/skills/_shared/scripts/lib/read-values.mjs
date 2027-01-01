// Reads any JSON, YAML or CSS file as one flat list of values, whatever its structure.

import { extname } from "node:path";
import { readCss } from "./read-css.mjs";
import { readJson } from "./read-json.mjs";
import { readYaml } from "./read-yaml.mjs";
import { ReadError } from "./read-errors.mjs";
import { kindOf } from "./value-kind.mjs";

export { kindOf };

export const MOST_BYTES = 5 * 1024 * 1024;
export const TOO_LARGE = "the file is larger than 5 MB, and no more is read; take out what holds no values of the design";
const MOST_VALUES = 50_000;
const LONGEST_NAME = 2000; // Each value below a long name repeats it.

const TYPES = { ".json": "json", ".jsonc": "json", ".yaml": "yaml", ".yml": "yaml", ".md": "md", ".markdown": "md", ".css": "css" };

export function typeOfFile(path) {
  const type = TYPES[extname(path).toLowerCase()];
  if (!type) throw new Error(`${path} cannot be read for values; export them as .json, .yaml or .css, or as the head of a .md file`);
  return type;
}

// A name is the path with dots between the steps. A dot inside a step gets a backslash, and so does a backslash, so that
// each name stands for one path only.
export function nameOf(path) {
  if (path.reduce((sum, step) => sum + step.length, 0) > LONGEST_NAME) throw new Error(`the name that begins with "${path.join(".").slice(0, 60)}" is longer than ${LONGEST_NAME.toLocaleString("en")} signs, and no longer ones are read; shorten it, or take it out`);
  return path.map((step) => step.replace(/[\\.]/g, "\\$&")).join(".");
}
export function stepsOf(name) {
  const steps = [""];
  for (let i = 0; i < name.length; i++) {
    if (name[i] === ".") steps.push("");
    else steps[steps.length - 1] += name[i] === "\\" && i + 1 < name.length ? name[++i] : name[i];
  }
  return steps;
}

const isContainer = (node) => node instanceof Map || Array.isArray(node);
// As ordinary objects, like JSON.parse makes them: "__proto__" becomes a name like any other.
const plain = (node) => (Array.isArray(node) ? node.map(plain) : node instanceof Map ? Object.fromEntries([...node].map(([key, child]) => [key, plain(child)])) : node);

function collector() {
  const values = [];
  const passedOver = [];
  return {
    values,
    passedOver,
    add(path, value, { type, about } = {}) {
      if (values.length === MOST_VALUES) throw new Error(`the file has more than ${MOST_VALUES.toLocaleString("en")} values, and no more are read; split it, or take out what does not belong to the design`);
      values.push({ path, name: nameOf(path), value, kind: kindOf(value, type), ...(about && { about }) });
    },
  };
}

// What addresses the entries of a list: a different `name` or `id` in each.
function addressOf(list) {
  const fits = (field) => {
    const names = list.map((entry) => (entry instanceof Map ? entry.get(field) : null));
    return names.every((name) => typeof name === "number" || (typeof name === "string" && name !== "")) && new Set(names.map(String)).size === names.length;
  };
  return ["name", "id"].find(fits);
}

const ABOUT = ["$description", "description", "usage", "comment"];

// The key under which a group holds its one value, if it is a token of the standard or of the older form. An object
// without a type and without a known look, such as { "day": …, "night": … }, holds several values.
function valueKey(group) {
  if (group.has("$value")) return "$value";
  if (!group.has("value")) return null;
  const value = group.get("value");
  const isWhole = !isContainer(value) || [group.get("$type"), group.get("type")].some((type) => typeof type === "string") || (Array.isArray(value) && !value.some(isContainer)) || (value instanceof Map && !value.size) || kindOf(plain(value)) !== "text";
  return isWhole ? "value" : null;
}

// Everything in the tree becomes a value, except for what is read as part of one or as its address:
// - the name or id of a list entry, if it is a step of the path and the entry holds anything else;
// - `$type` as text, and `type` as text beside a value: it gives the kind. Elsewhere `type` is a value like any other;
// - the descriptions beside a value: they are its `about`. Empty ones say nothing;
// - `unit` as text beside a number: it becomes part of the value;
// - `$extensions`: what it means is known to one program only. It is listed in `passedOver`.
// An empty group or list holds no value, unless it is the value of a token.
function flatten(root) {
  const { values, passedOver, add } = collector();
  const walk = (node, path, { type: inherited, about: given, address } = {}) => {
    if (!isContainer(node)) return add(path, node, { about: given });
    if (Array.isArray(node)) {
      const field = addressOf(node);
      return node.forEach((entry, i) => {
        const at = [...path, String(field ? entry.get(field) : i)];
        const before = values.length;
        walk(entry, at, { type: inherited, about: given, address: field });
        if (field && values.length === before) add([...at, field], entry.get(field), { about: given }); // The name is all it holds.
      });
    }
    const group = new Map(node);
    const take = (key) => {
      const value = group.get(key);
      group.delete(key);
      return value;
    };
    const isText = (key) => typeof group.get(key) === "string";
    if (address) take(address);
    const key = path.length ? valueKey(group) : null;
    if (group.has("$extensions")) passedOver.push({ path: [...path, "$extensions"], name: nameOf([...path, "$extensions"]), value: plain(take("$extensions")), why: "only the program that wrote it knows what it means" });
    const ownType = isText("$type") ? take("$type") : undefined;
    const texts = key || (path.length && group.has("value")) ? ABOUT.filter(isText) : [];
    const about = [...texts.map(take), given].filter((text) => text?.trim()).join("\n");
    const type = ownType ?? (key && isText("type") ? take("type") : inherited);
    if (key) {
      if (group.get("type") === type) take("type");
      const value = plain(take(key));
      add(path, key === "value" && typeof value === "number" && isText("unit") ? { value, unit: take("unit") } : value, { type, about });
    } else if (texts.length) {
      const before = values.length;
      walk(take("value"), [...path, "value"], { type, about });
      if (values.length === before) for (const name of texts) add([...path, name], node.get(name), { about: given }); // There was nothing to describe.
    }
    for (const [name, child] of group) walk(child, [...path, name], { type: key ? (ownType ?? inherited) : type, about: given });
  };
  walk(root, []);
  return { values, passedOver };
}

// In CSS the later of two values in the same place counts, unless only the earlier one is important.
function fromCss(text) {
  const { values, passedOver, add } = collector();
  const last = new Map();
  for (const entry of readCss(text)) {
    const name = nameOf(entry.path);
    const earlier = last.get(name);
    const isWeaker = earlier?.isImportant && !entry.isImportant;
    if (earlier) passedOver.push({ path: entry.path, name, value: (isWeaker ? entry : earlier).value, why: isWeaker ? `line ${earlier.line} sets the same with !important` : `line ${entry.line} sets it again` });
    if (!isWeaker) last.set(name, entry);
  }
  for (const { path, value } of last.values()) add(path, value);
  return { values, passedOver };
}

function headOf(lines) {
  const end = lines.findIndex((line, i) => i > 0 && /^(?:---|\.\.\.)\s*$/.test(line));
  if (lines[0].trimEnd() !== "---" || end < 0) throw new ReadError(1, "only the head of a Markdown file is read, and this one has none; it stands at the top between two lines with ---");
  return lines.slice(1, end);
}

// `type` comes from typeOfFile. The answer has the `values`, each { path, name, value, kind, about? }, and as
// `passedOver` { path, name, value, why } what stands in the file but is none of them. An error names the line.
export function readValues(text, type) {
  if (Buffer.byteLength(text) > MOST_BYTES) throw new Error(TOO_LARGE);
  const clean = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  if (type === "css") return fromCss(clean);
  return flatten(type === "json" ? readJson(clean) : type === "md" ? readYaml(headOf(clean.split("\n")), 2) : readYaml(clean.split("\n")));
}
