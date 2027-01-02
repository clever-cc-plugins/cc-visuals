// Joins token files of a design system that follow each other, for the end of an import whose original is replaced.

import { isDeepStrictEqual } from "node:util";
import { isObject } from "./assets.mjs";
import { mergeTokens, readTokens, tokenNames } from "./tokens.mjs";

// What the design itself is made of. Everything else with "$" is something that a token, a group or a file says. Type and
// "$deprecated" of a group stand in each of its tokens afterwards.
const DESIGN = new Set(["$value", "$type", "$deprecated", "$root", "$ref", "$extends"]);
const isSaid = (key) => key.startsWith("$") && !DESIGN.has(key);
const LONGEST = 200;

// The token without the mark that it replaces another one. The object of the old file stays as it is. Each token that comes
// here has the mark with a reason: without it, mergeTokens refuses a name that two files have, and the system does not load.
function withoutDeviates(token) {
  const { $extensions, ...rest } = token;
  const { "cc-visuals": marks, ...others } = $extensions;
  const { deviates, ...left } = marks;
  const extensions = { ...others, ...(Object.keys(left).length && { "cc-visuals": left }) };
  return { token: { ...rest, ...(Object.keys(extensions).length && { $extensions: extensions }) }, reason: deviates.trim() };
}

function beginningOf(value) {
  const signs = [...(typeof value === "string" ? value : JSON.stringify(value))];
  return signs.length > LONGEST ? `${signs.slice(0, LONGEST).join("")}…` : signs.join("");
}

// What a joined file says and the new file, `made`, does not, each { file, name, what, text }. `reasons` are those that the
// answer names under `deviations`.
function notesOf({ file, json }, made, reasons) {
  const notes = [];
  const visit = (node, now, path, inherited) => {
    const name = path.join(".");
    const add = (what, value) => void notes.push({ file, name: name || "the whole file", what, text: beginningOf(value) });
    const compare = (said, kept, nameOf = (key) => key) => {
      for (const [key, value] of Object.entries(said)) if (!isObject(kept) || !Object.hasOwn(kept, key) || !isDeepStrictEqual(kept[key], value)) add(nameOf(key), value);
    };
    const isToken = Object.hasOwn(node, "$value");
    const deprecated = node.$deprecated ?? inherited;
    if (isToken ? deprecated && !isDeepStrictEqual(now.$deprecated, deprecated) : node.$deprecated && !now) add("$deprecated", deprecated);
    const { $extensions, ...rest } = node;
    compare(Object.fromEntries(Object.entries(rest).filter(([key]) => isSaid(key))), now);
    if (isObject($extensions)) {
      const { "cc-visuals": marks, ...others } = $extensions;
      compare(others, now?.$extensions, (key) => `$extensions.${key}`);
      if (isObject(marks)) {
        const { deviates, ...left } = marks;
        compare(left, now?.$extensions?.["cc-visuals"]);
        if (deviates !== undefined && !(typeof deviates === "string" && deviates.trim() === reasons.get(name))) compare({ deviates }, now?.$extensions?.["cc-visuals"]);
      } else if (marks !== undefined) compare({ "cc-visuals": marks }, now?.$extensions, (key) => `$extensions.${key}`);
    } else if ($extensions !== undefined) compare({ $extensions }, now);
    const isOldToken = !isToken && Object.hasOwn(node, "value") && !isObject(node.value); // Written out by a later file, or the tool would have refused.
    for (const [key, child] of Object.entries(node)) {
      if ((key.startsWith("$") && key !== "$root") || (isOldToken && ["value", "type"].includes(key))) continue;
      if (isToken || isOldToken || (Array.isArray(child) && !child.length)) add(key, child); // Nobody reads what stands there.
      else if (child && typeof child === "object") visit(child, now && Object.hasOwn(now, key) ? now[key] : undefined, [...path, key], deprecated);
    }
  };
  visit(json, made, []);
  return notes;
}

// `parts` are all token files of the system, each { file, json } in the order of the index, and `first` and `count` say
// which of them are joined. The answer has `errors`, each { field, message }, or the new file as `text`, with the number of
// its `tokens` and its `deviations`: those that take the place of a token in the joined files, each with the reason. `notes`
// are what the old files say and the new one does not. The origin of a value comes last there, because it matters least.
export function joinTokens(system, parts, first, count) {
  const joined = parts.slice(first, first + count);
  // A later file may have written out such an entry; then the system does not miss it.
  const errors = joined.flatMap(({ file, json }) => {
    const unread = mergeTokens([{ file, json }]).ignored.filter((name) => system.ignored.includes(name));
    return unread.length ? [{ field: file, message: `nobody can read these entries, and they would be lost: ${unread.join(", ")}. Write them out as tokens in the project's own file, or take them out` }] : [];
  });
  if (errors.length) return { errors };

  const before = new Set(parts.slice(0, first).flatMap(({ json }) => tokenNames(json)));
  const [once, twice] = [new Set(), new Set()];
  for (const name of joined.flatMap(({ json }) => tokenNames(json))) (once.has(name) ? twice : once).add(name);
  const reasons = new Map();
  // `groups` are what the joined files have at this place.
  const finish = (node, groups, path) => {
    if (Object.hasOwn(node, "$value")) {
      const name = path.join(".");
      if (!twice.has(name) || before.has(name)) return node; // It replaces nothing, or also a token in a file before these.
      const { token, reason } = withoutDeviates(node);
      reasons.set(name, reason);
      return token;
    }
    const group = Object.create(null); // As in mergeTokens, for names such as "__proto__".
    for (const given of groups) for (const [key, said] of Object.entries(given)) if (isSaid(key)) group[key] = key === "$extensions" && isObject(said) && isObject(group[key]) ? { ...group[key], ...said } : said;
    for (const [key, child] of Object.entries(node)) group[key] = finish(child, groups.flatMap((given) => (Object.hasOwn(given, key) && isObject(given[key]) ? [given[key]] : [])), [...path, key]);
    return group;
  };
  const text = `${JSON.stringify(finish(mergeTokens(joined).json, joined.map(({ json }) => json), []), null, 2)}\n`;

  const made = JSON.parse(text);

  // What will stand in the file has to give the same system in the place of the old files.
  const merged = mergeTokens(parts.toSpliced(first, count, { file: "the new file", json: made }));
  const now = readTokens(merged.json, { wide: true });
  const wrong = [...merged.errors, ...now.errors];
  const changed = [...new Set([...system.tokens.keys(), ...now.tokens.keys()])].filter((name) => !isDeepStrictEqual(system.tokens.get(name), now.tokens.get(name)));
  if (wrong.length || changed.length) return { errors: [{ field: "tokens", message: `the joined file would change the system, so nothing was written: ${[...wrong, ...(changed.length ? [`another value, type or reference in ${changed.join(", ")}`] : [])].join("; ")}` }] };
  const notes = joined.flatMap((part) => notesOf(part, made, reasons)).toSorted((one, two) => (one.what === "origin") - (two.what === "origin"));
  return { text, tokens: once.size, deviations: [...reasons].map(([name, reason]) => `${name}: ${reason}`), notes };
}
