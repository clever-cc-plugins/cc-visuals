// Joins token files of a design system that follow each other, for the end of an import whose original is replaced.

import { isDeepStrictEqual } from "node:util";
import { isObject } from "./assets.mjs";
import { mergeTokens, readTokens, tokenNames } from "./tokens.mjs";

const TEXTS = ["$description", "$extensions"]; // What a group says beside its type, which each token gets itself.

// The token without the mark that it replaces another one. The object of the old file stays as it is.
function withoutDeviates(token) {
  const { $extensions, ...rest } = token;
  const { "cc-visuals": marks, ...others } = $extensions;
  const { deviates, ...left } = marks;
  const extensions = { ...others, ...(Object.keys(left).length && { "cc-visuals": left }) };
  return { token: { ...rest, ...(Object.keys(extensions).length && { $extensions: extensions }) }, reason: deviates.trim() };
}

// `parts` are all token files of the system, each { file, json } in the order of the index, and `first` and `count` say
// which of them are joined. The answer has `errors`, each { field, message }, or the new file as `text`, with the number of
// its `tokens` and its `deviations`: those that take the place of a token in the joined files, each with the reason.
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
  const deviations = [];
  // `groups` are what the joined files have at this place.
  const finish = (node, groups, path) => {
    if (Object.hasOwn(node, "$value")) {
      const name = path.join(".");
      if (!twice.has(name) || before.has(name)) return node; // It replaces nothing, or also a token in a file before these.
      const { token, reason } = withoutDeviates(node);
      deviations.push(`${name}: ${reason}`);
      return token;
    }
    const group = Object.create(null); // As in mergeTokens, for names such as "__proto__".
    for (const given of groups) for (const key of TEXTS) if (Object.hasOwn(given, key)) group[key] = given[key];
    for (const [key, child] of Object.entries(node)) group[key] = finish(child, groups.flatMap((given) => (Object.hasOwn(given, key) && isObject(given[key]) ? [given[key]] : [])), [...path, key]);
    return group;
  };
  const text = `${JSON.stringify(finish(mergeTokens(joined).json, joined.map(({ json }) => json), []), null, 2)}\n`;

  // What will stand in the file has to give the same system in the place of the old files.
  const merged = mergeTokens(parts.toSpliced(first, count, { file: "the new file", json: JSON.parse(text) }));
  const now = readTokens(merged.json, { wide: true });
  const wrong = [...merged.errors, ...now.errors];
  const changed = [...new Set([...system.tokens.keys(), ...now.tokens.keys()])].filter((name) => !isDeepStrictEqual(system.tokens.get(name), now.tokens.get(name)));
  if (wrong.length || changed.length) return { errors: [{ field: "tokens", message: `the joined file would change the system, so nothing was written: ${[...wrong, ...(changed.length ? [`another value, type or reference in ${changed.join(", ")}`] : [])].join("; ")}` }] };
  return { text, tokens: once.size, deviations };
}
