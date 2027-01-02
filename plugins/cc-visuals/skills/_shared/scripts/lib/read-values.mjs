// Reads any JSON, YAML or CSS file as one flat list of values, whatever its structure.

import { isUtf8 } from "node:buffer";
import { extname } from "node:path";
import { readRegular } from "./assets.mjs";
import { readCss } from "./read-css.mjs";
import { readJson } from "./read-json.mjs";
import { readYaml } from "./read-yaml.mjs";
import { ReadError, lineIn } from "./read-errors.mjs";
import { hasShape, isKnownType, kindOf } from "./value-kind.mjs";

export { kindOf };

export const MOST_BYTES = 5 * 1024 * 1024;
export const TOO_LARGE = "the file is larger than 5 MB, and no more is read; take out what holds no values of the design";

// The text of a file from elsewhere. Throws an error that says why it cannot be read.
export function readForeign(file, tooLarge = TOO_LARGE) {
  const { data, isTooLarge } = readRegular(file, MOST_BYTES);
  if (isTooLarge) throw new Error(tooLarge);
  if (!data) throw new Error("this is no file");
  if (!isUtf8(data)) throw new Error("the file is not in UTF-8; save it in this encoding");
  return data.toString("utf8");
}

const MOST_VALUES = 50_000;
const LONGEST_NAME = 2000; // Each value below a long name repeats it.

const TYPES = { ".json": "json", ".jsonc": "json", ".yaml": "yaml", ".yml": "yaml", ".md": "md", ".markdown": "md", ".css": "css" };

export const EXTENSIONS = Object.keys(TYPES);

export function typeOfFile(path) {
  const type = TYPES[extname(path).toLowerCase()];
  if (!type) throw new Error(`${path} cannot be read for values; export them as .json, .yaml or .css, or as the head of a .md file`);
  return type;
}

// A name is the path with dots between the steps. A dot inside a step gets a backslash, and so do a backslash and the
// signs that a pattern of a mapping uses, so that each name stands for one path only and can be copied into a mapping.
export const nameOf = (path) => path.map((step) => step.replace(/[\\.*{},]/g, "\\$&")).join(".");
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
  const checkName = (path, line) => {
    if (path.reduce((sum, step) => sum + step.length, 0) > LONGEST_NAME) throw new ReadError(line, `the name that begins with "${path.join(".").slice(0, 60)}" is longer than ${LONGEST_NAME.toLocaleString("en")} signs, and no longer ones are read; shorten it, or take it out`);
  };
  const into = (list, what, { path, line, ...entry }) => {
    if (list.length === MOST_VALUES) throw new ReadError(line, `the file has more than ${MOST_VALUES.toLocaleString("en")} ${what}, and no more are read; split it, or take out what does not belong to the design`);
    checkName(path, line);
    list.push({ path, name: nameOf(path), ...entry });
  };
  return {
    values,
    passedOver,
    checkName,
    add: (path, value, { type, about, list, line }) => into(values, "values", { path, line, value, kind: kindOf(value, type), ...(about && { about }), ...(list && { list }) }),
    pass: (path, value, why, line) => into(passedOver, "entries that are no values", { path, line, value, why }),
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

const MEASURES = ["dimension", "duration"];

// Whether the value of a token is one value. An object or list has to have the shape of its type, or it holds several,
// such as one for each mode. Types whose shape is not known here stay whole, and so does what is empty.
const isWhole = (value, type) => !isContainer(value) || !(value.size ?? value.length) || (type !== undefined && !isKnownType(type)) || hasShape(value, type);

// Everything in the tree becomes a value, except for what is read as part of one or as its address:
// - the name or id of a list entry, if it is a step of the path and the entry holds anything else;
// - `$type` as text, and `type` as text beside a value, if it gives a kind. Otherwise it is listed in `passedOver`;
// - the descriptions beside a value: they are its `about`. Empty ones say nothing;
// - `unit` as text beside a number: it becomes part of the value;
// - `$extensions`: what it means is known to one program only. It is listed in `passedOver`.
// An empty list is one value. An empty group holds none, unless it is the value of a token.
function flatten({ root, lines }) {
  const { values, passedOver, add, pass } = collector();
  // `type` is { name, isUsed } and comes from the token or a group above it. `isPart` says that the node belongs to the
  // value of a token that was split: then it may have the shape of the type, or that of another one.
  const walk = (node, path, { type, about: given, line, address, list, isPart } = {}) => {
    if (!isContainer(node)) return add(path, node, { about: given, list, line });
    const addWhole = (at, value, typed, about, where) => {
      const isGiven = typed && isKnownType(typed.name);
      if (isGiven) typed.isUsed = true;
      add(at, plain(value), { type: isGiven ? typed.name : undefined, about, line: where });
    };
    if (isPart === "check" && type && isKnownType(type.name) && hasShape(node, type.name)) return addWhole(path, node, type, given, line);
    if (isPart === "check" && hasShape(node)) return addWhole(path, node, undefined, given, line);
    const below = isPart && "check";
    if (Array.isArray(node)) {
      if (!node.length && path.length) return add(path, [], { about: given, line });
      const field = addressOf(node);
      const own = path.length && !node.some(isContainer) ? nameOf(path) : undefined;
      return node.forEach((entry, i) => {
        const at = [...path, String(field ? entry.get(field) : i)];
        const before = values.length;
        walk(entry, at, { type, about: given, line: lineIn(lines, node, i), address: field, list: own, isPart: below });
        if (field && values.length === before) add([...at, field], entry.get(field), { about: given, line: lineIn(lines, node, i) }); // The name is all it holds.
      });
    }
    const group = new Map(node);
    const lineOf = (key) => lineIn(lines, node, key);
    const take = (key) => {
      const value = group.get(key);
      group.delete(key);
      return value;
    };
    const isText = (key) => typeof group.get(key) === "string";
    if (address) take(address);
    const key = path.length && isPart !== "split" ? ["$value", "value"].find((name) => group.has(name)) : undefined;
    if (group.has("$extensions")) pass([...path, "$extensions"], plain(take("$extensions")), "only the program that wrote it knows what it means", lineOf("$extensions"));
    const typeIn = (name) => (isText(name) ? { key: name, name: take(name), isUsed: false } : undefined);
    const ofGroup = typeIn("$type");
    const ownType = ofGroup ?? (key && typeIn("type"));
    const current = ownType ?? type;
    if (key) {
      if (group.get("type") === current?.name) take("type");
      const texts = ABOUT.filter(isText);
      const about = [...texts.map(take), given].filter((text) => text?.trim()).join("\n");
      const value = take(key);
      const before = values.length;
      if (key === "value" && typeof value === "number" && isText("unit") && (!current || !isKnownType(current.name) || MEASURES.includes(kindOf(value, current.name)))) addWhole(path, new Map([["value", value], ["unit", take("unit")]]), current, about, lineOf(key));
      else if (isWhole(value, current?.name)) addWhole(path, value, current, about, lineOf(key));
      else walk(value, [...path, key], { type: current, about, line: lineOf(key), isPart: "split" });
      if (values.length === before) for (const name of texts) add([...path, name], node.get(name), { about: given, line: lineOf(name) }); // There was nothing to describe.
    }
    for (const [name, child] of group) walk(child, [...path, name], { type: key ? (ofGroup ?? type) : current, about: given, line: lineOf(name), isPart: below });
    if (ownType && !ownType.isUsed) pass([...path, ownType.key], ownType.name, "this type is not known or fits no value here, so the kind follows from the look", lineOf(ownType.key));
  };
  walk(root, []);
  return { values, passedOver };
}

// In CSS the later of two values in the same place counts, unless only the earlier one is important.
function fromCss(text) {
  const { values, passedOver, checkName, add, pass } = collector();
  const last = new Map();
  const { found, skipped } = readCss(text);
  for (const { path, value, why, line } of skipped) pass(path, value, why, line);
  for (const entry of found) {
    checkName(entry.path, entry.line); // Before the name is built for each value.
    const name = JSON.stringify(entry.path);
    const earlier = last.get(name);
    const isWeaker = earlier?.isImportant && !entry.isImportant;
    if (earlier) pass(entry.path, (isWeaker ? entry : earlier).value, isWeaker ? `line ${earlier.line} sets the same with !important` : `line ${entry.line} sets it again`, entry.line);
    if (!isWeaker) last.set(name, entry);
  }
  for (const { path, value, line } of last.values()) add(path, value, { line });
  return { values, passedOver };
}

export const cleaned = (text) => text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");

// A JSON file as ordinary objects, read as carefully as the others: with the line of an error, and no name twice.
export const readJsonTree = (text) => plain(readJson(cleaned(text)).root);

function headOf(lines) {
  const end = lines.findIndex((line, i) => i > 0 && /^(?:---|\.\.\.)\s*$/.test(line));
  if (lines[0].trimEnd() !== "---" || end < 0) throw new ReadError(1, "only the head of a Markdown file is read, and this one has none; it stands at the top between two lines with ---");
  return lines.slice(1, end);
}

// `type` comes from typeOfFile. The answer has the `values`, each { path, name, value, kind, about?, list? }, and as
// `passedOver` { path, name, value, why } what stands in the file but is none of them. `list` is the name of the list, for
// the entries of one that holds simple values only. An error names the line. `kind` follows the type of a token: whether
// its value is a reference or a calculation, kindOf(value) says without a type.
export function readValues(text, type) {
  if (Buffer.byteLength(text) > MOST_BYTES) throw new Error(TOO_LARGE);
  const clean = cleaned(text);
  if (type === "css") return fromCss(clean);
  return flatten(type === "json" ? readJson(clean) : type === "md" ? readYaml(headOf(clean.split("\n")), 2) : readYaml(clean.split("\n")));
}
