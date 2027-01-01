// Writes a list of values as lines that a person or a model can read, with one line for all groups of the same structure.

import { nameOf } from "./read-values.mjs";

const MOST_LINES = 200;
const MOST_FIELDS = 12; // With more single values in a group, those of one kind share a line.
const MOST_TOPICS = 40; // Up to this number, the groups at the top of a file stay apart, whatever they hold.

const short = (value) => {
  const text = JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
};
const line = ({ name, kind, value, about }, show = JSON.stringify) => `${name}: ${kind} = ${show(value)}${about ? ` (${about.replace(/\s+/g, " ")})` : ""}`;

export const inFull = (values) => values.map((value) => line(value));

export const countKinds = (values) => {
  const kinds = {};
  for (const { kind } of values) kinds[kind] = (kinds[kind] ?? 0) + 1;
  return kinds;
};

function groupLine(pattern, values) {
  if (values.length === 1) return line(values[0], short);
  const kinds = Object.entries(countKinds(values)).map(([kind, n]) => `${n} ${kind}`).join(", ");
  return `${pattern}: ${values.length} values, ${kinds}, such as ${values.slice(0, 2).map(({ name, value }) => `${name} = ${short(value)}`).join(", ")}`;
}

// The values as a tree of `levels` levels. What lies deeper stands together in `deeper`.
function treeOf(values, levels) {
  const node = () => ({ own: [], deeper: [], children: new Map() });
  const root = node();
  for (const value of values) {
    let at = root;
    for (const step of value.path.slice(0, levels)) {
      if (!at.children.has(step)) at.children.set(step, node());
      at = at.children.get(step);
    }
    at[value.path.length > levels ? "deeper" : "own"].push(value);
  }
  return root;
}

const isLeaf = ({ children, deeper }) => !children.size && !deeper.length;

// Gives each group a number for its structure. Two groups have the same if their fields have the same names, or if both
// are collections of things with the same structure. `kinds` names everything in it.
function structures(root) {
  const numbers = new Map();
  const numberOf = (text) => numbers.get(text) ?? (numbers.set(text, numbers.size), numbers.size - 1);
  const visit = (node) => {
    const below = [...node.children.values()];
    below.forEach(visit);
    const same = new Set(below.map(({ structure }) => structure)).size === 1;
    const kinds = new Set(below.flatMap((child) => child.kinds));
    const areFields = below.every(isLeaf) && kinds.size > 1 && ![...node.children.keys()].some((name) => /^\d/.test(name));
    node.isCollection = same && !areFields;
    node.kinds = [...new Set([...kinds, ...[...node.own, ...node.deeper].map(({ kind }) => kind)])].sort();
    const inside = node.isCollection ? below[0].structure : [...node.children].map(([name, { structure }]) => [name, structure]).sort(([a], [b]) => (a < b ? -1 : 1));
    node.structure = numberOf(JSON.stringify([node.own.length, node.deeper.length > 0, node.isCollection, inside]));
  };
  visit(root);
}

const MOST_NAMES = 6;
const choice = (names) => (names.length === 1 ? nameOf(names) : `{${names.slice(0, MOST_NAMES).map((name) => nameOf([name])).join(",")}${names.length > MOST_NAMES ? ",…" : ""}}`);

// The lines for nodes of the same structure, which all stand at `steps`.
function linesOf(nodes, steps) {
  const at = (...more) => [...steps, ...more].join(".");
  const [first] = nodes;
  const lines = [];
  if (first.own.length) lines.push(groupLine(at(), nodes.flatMap(({ own }) => own)));
  if (first.deeper.length) lines.push(groupLine(at("**"), nodes.flatMap(({ deeper }) => deeper)));
  if (first.isCollection) return [...lines, ...linesOf(nodes.flatMap(({ children }) => [...children.values()]), [...steps, first.children.size === 1 && nodes.length === 1 ? nameOf([...first.children.keys()]) : "*"])];
  const names = [...first.children.keys()];
  const isField = (name) => isLeaf(first.children.get(name));
  const fields = names.filter(isField).length;
  const sets = new Map();
  for (const name of names) {
    const { structure, kinds } = first.children.get(name);
    const key = isField(name) && fields <= MOST_FIELDS ? `name ${name}` : `${structure} ${kinds}`;
    if (sets.has(key)) sets.get(key).push(name);
    else sets.set(key, [name]);
  }
  for (const set of sets.values()) lines.push(...linesOf(set.flatMap((name) => nodes.map(({ children }) => children.get(name))), [...steps, choice(set)]));
  return lines;
}

// The groups at the top of a file, each with its values. Too many of them are no topics, but one collection.
function topicsOf(values) {
  const topics = new Map();
  for (const value of values) {
    if (!topics.has(value.path[0])) topics.set(value.path[0], []);
    topics.get(value.path[0]).push(value);
  }
  return topics.size <= MOST_TOPICS && values.some(({ path }) => path.length > 1) ? [...topics.values()] : [values];
}

function topicLines(values, levels) {
  const root = treeOf(values, levels);
  structures(root);
  return linesOf([root], []);
}

// `*` stands for one step and `**` for all below it, as in a mapping; `…` in braces says that more names follow.
export function sumUp(values) {
  if (!values.length) return [];
  const topics = topicsOf(values).map((part) => {
    const levels = Math.max(...new Set(part.map(({ path }) => path.length)));
    return { part, levels, lines: topicLines(part, levels) };
  });
  // The topic with the most lines loses its deepest level until all fit, so that an orderly one stays as it is.
  while (topics.reduce((sum, { lines }) => sum + lines.length, 0) > MOST_LINES) {
    const longest = topics.reduce((a, b) => (b.lines.length > a.lines.length ? b : a));
    longest.levels--;
    longest.lines = topicLines(longest.part, longest.levels);
  }
  return topics.flatMap(({ lines }) => lines);
}

const MOST_PASSED_OVER = 20;

const passedLine = ({ name, value, why }, show) => `${name} = ${show(value)}: ${why}`;

// What stands in the file but is no value of its own, with its reason.
export const passedInFull = (entries) => entries.map((entry) => passedLine(entry, JSON.stringify));
export function sumPassedOver(entries) {
  const lines = entries.slice(0, MOST_PASSED_OVER).map((entry) => passedLine(entry, short));
  return entries.length > MOST_PASSED_OVER ? [...lines, `${MOST_PASSED_OVER} of ${entries.length} are shown; the command values shows all that stand below a path with --under <path>`] : lines;
}
