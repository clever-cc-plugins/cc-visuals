// Applies a mapping to the values of foreign files: makes tokens of them and accounts for every single value.

import { dirname, join, normalize } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { isObject, isText } from "./assets.mjs";
import { isInSrgb } from "./color.mjs";
import { LONGEST, Reason, colorKey, convert, converterOf, cssOf, isReference } from "./convert-values.mjs";
import { finder, mayRefer } from "./find-references.mjs";
import { countKinds } from "./sum-values.mjs";
import { sameVariables } from "./system.mjs";
import { GROUP_TYPES } from "./tokens.mjs";
import { readPattern, readTarget, whyNoTarget } from "./value-patterns.mjs";

const MOST_LINES = 1000;
const MOST_TOKENS = 50_000;
const MOST_REFERENCES = 50; // In a row.
const MOST_SIGNS = 20_000_000; // In all tokens together.

const isExact = ({ exact }) => exact !== undefined; // A line without a wildcard.
const OWN_LINE = "give this value a line of its own, and take it out of the line with *";

const MUST_REFER = ["role", "print"];

// The values of all files in one list. A list of simple values stands before its entries as a value of its own. `members`
// are the single values that an entry stands for.
function sourcesOf(read) {
  const sources = [];
  for (const [file, { values }] of read) {
    const lists = new Map();
    for (const { path, name, value, about, list, kind } of values) {
      const single = { file, path, from: `${file}:${name}`, value, about, kind };
      single.members = [single];
      if (list !== undefined) {
        if (!lists.has(list)) {
          lists.set(list, { file, path: path.slice(0, -1), from: `${file}:${list}`, value: [], about, members: [], isList: true });
          sources.push(lists.get(list));
        }
        lists.get(list).value.push(value);
        lists.get(list).members.push(single);
      }
      sources.push(single);
    }
  }
  return sources;
}
const keyOf = (path) => JSON.stringify(path);

const FIELDS = { mapping: ["source", "files", "take", "leave"], take: ["from", "to", "unit", "refer"], leave: ["from", "why"] };

// The lines of a mapping that can be used, each with its `match`. The others are named as problems.
function linesOf(given, files, fail) {
  const mapping = isObject(given) ? given : {};
  if (mapping !== given) fail("mapping", "must be an object");
  const checkFields = (kind, object, at) => {
    for (const field of Object.keys(object).filter((name) => !FIELDS[kind].includes(name))) fail(`${at}${field}`, `is unknown here; possible are ${FIELDS[kind].join(", ")}`);
  };
  checkFields("mapping", mapping, "");
  if (mapping.source !== undefined && !isText(mapping.source)) fail("source", "must be a name from the sources of the system");
  const patternOf = (from) => {
    if (!isText(from)) throw new Error('a pattern such as "palette.*" is required');
    const file = files.find((name) => from.startsWith(`${name}:`));
    if (file === undefined && files.length > 1) throw new Error(`"${from}" does not say which file it means; begin it with ${files.map((name) => `${name}:`).join(" or ")}`);
    const match = readPattern(file === undefined ? from : from.slice(file.length + 1));
    return { parts: match.parts, match: (source) => (source.file === (file ?? files[0]) ? match(source.path) : undefined), exact: match.path && [file ?? files[0], ...match.path] };
  };
  const attempt = (field, read) => {
    try {
      return read();
    } catch (error) {
      fail(field, error.message);
    }
  };
  const list = (kind) => {
    const lines = mapping[kind] ?? [];
    if (!Array.isArray(lines)) return fail(kind, "must be a list") ?? [];
    if (lines.length > MOST_LINES) return fail(kind, `has more than ${MOST_LINES.toLocaleString("en")} lines; use patterns that fit more than one value`) ?? [];
    return lines.flatMap((line, i) => {
      const at = `${kind}[${i}]`;
      if (!isObject(line)) return fail(at, "must be an object") ?? [];
      checkFields(kind, line, `${at}.`);
      const pattern = attempt(`${at}.from`, () => patternOf(line.from));
      return pattern ? [{ ...line, ...pattern, at }] : [];
    });
  };
  const take = list("take").flatMap((line) => {
    const { at, to, unit, refer, parts } = line;
    if (unit !== undefined && !/^(?:[a-z]+|%)$/i.test(unit)) fail(`${at}.unit`, 'must be a unit such as "px"');
    const isName = typeof refer === "string" && /^color\../.test(refer);
    if (!isName && ![undefined, true, false].includes(refer)) fail(`${at}.refer`, 'must be true, or the color that is meant, such as "color.ink"');
    const target = attempt(`${at}.to`, () => readTarget(isText(to) ? to : "", parts));
    const group = isText(to) ? to.split(".")[0] : "";
    const canRefer = Object.hasOwn(GROUP_TYPES, group) && GROUP_TYPES[group][0] === "color" && group !== "color";
    if (refer && !canRefer) fail(`${at}.refer`, 'is for colors outside of the group "color", which then refer to one in it');
    return target ? [{ ...line, unit: isText(unit) ? unit : undefined, refer: canRefer && (isName ? refer : refer === true), target }] : [];
  });
  const leave = list("leave");
  for (const { at, why } of leave) if (!isText(why)) fail(`${at}.why`, "the reason is required");
  return { take, leave };
}

// What a line fits. Where it fits a list as a whole, which stands before its entries, it does not fit these as well.
function matchesOf(line, sources) {
  const found = [];
  const inLists = new Set();
  for (const source of sources) {
    const parts = inLists.has(source) ? undefined : line.match(source);
    if (!parts) continue;
    if (source.isList) source.members.forEach((single) => inLists.add(single));
    found.push({ source, parts });
  }
  return found;
}

const sizeOf = (source) => (source.size ??= JSON.stringify(source.value).length);

// Converts the items, each { source, target, group, unit, refer }. `settle` goes from an item to its { type, value } or its
// { reason }. `resolved` gets each reference that leaves out the first step of a name. `unread` is for the finder. In a
// comparison only the final values count, so a role needs no color of the palette.
function settler(items, sources, unread, isComparison) {
  let find; // Made when it is needed: most files hold no references.
  const resolved = new Map();
  const ofSource = Map.groupBy(items, ({ source }) => source);
  const ofTarget = new Map(items.map((item) => [item.target, item]));
  const results = new Map();
  let signs = 0;

  // The sources that a reference in `source` leads through. The last one holds a value. `start` is where the value stands
  // that needs all this.
  const chainOf = (reference, source, start) => {
    const trail = [source];
    for (let value = reference; isReference(value); value = trail.at(-1).value) {
      const holder = trail.at(-1);
      find ??= finder(sources, unread);
      const { source: next, isGuess, isDoubtful } = find(value, holder, start);
      if (isGuess) resolved.set(keyOf([holder.from, value]), { from: holder.from, reference: value, to: next.from, isDoubtful });
      if (trail.includes(next)) throw new Reason(`the reference leads back to itself: ${[...trail, next].map(({ from }) => from).join(" -> ")}`);
      if (trail.length > MOST_REFERENCES) throw new Reason(`${reference} leads through more than ${MOST_REFERENCES} other references`);
      trail.push(next);
    }
    return trail.slice(1);
  };
  // `spent` counts what all references in one value bring into it.
  const contextOf = (source, unit, start = source, spent = { signs: 0 }) => ({
    unit,
    resolve(reference) {
      const end = chainOf(reference, source, start).at(-1);
      spend(end, spent);
      return { value: end.value, context: contextOf(end, unit, start, spent) };
    },
    follow: (reference, name) => follow(reference, name, source, unit, start, spent),
  });
  const spend = (end, spent) => {
    spent.signs += sizeOf(end);
    if (spent.signs > LONGEST) throw new Reason(`what its references lead to is longer than ${LONGEST.toLocaleString("en")} signs, which no value of a design needs`);
  };
  const remember = (make) => {
    const known = new Map();
    return (source, ...more) => {
      if (!known.has(source)) known.set(source, new Map());
      const own = known.get(source);
      const key = more.join(" ");
      if (!own.has(key)) own.set(key, make(source, ...more));
      return own.get(key);
    };
  };
  const convertFrom = (start) => remember((end, name, unit) => attempt(() => convert(name, end.value, contextOf(end, unit || undefined, start))));
  const [convertAnywhere, convertAt] = [convertFrom(), new Map()];
  // Only a value with references of its own depends on the place where the chain began.
  const convertEnd = (end, name, unit, start) => {
    end.mayRefer ??= mayRefer(JSON.stringify(end.value));
    if (!end.mayRefer) return convertAnywhere(end, name, unit);
    const place = keyOf([start.file, ...start.path.slice(0, -1)]);
    if (!convertAt.has(place)) convertAt.set(place, convertFrom(start));
    return convertAt.get(place)(end, name, unit);
  };
  // The tokens of a source that a reference can lead to, those of the palette first. What a token with `refer` becomes
  // depends on the palette, so nothing of the palette may wait for it.
  const candidatesOf = remember((source, name) => {
    const types = GROUP_TYPES[name] ?? [name];
    const rank = ({ group }) => (group === "color" ? 0 : converterOf(group) === name ? 1 : 2);
    return (ofSource.get(source) ?? []).filter((item) => !item.refer && GROUP_TYPES[item.group].some((type) => types.includes(type))).sort((one, two) => rank(one) - rank(two));
  });
  // A reference to the next token on the way that has the same meaning, or else the value at its end.
  const follow = (reference, name, source, unit, start, spent) => {
    const chain = chainOf(reference, source, start);
    const end = chain.at(-1);
    spend(end, spent);
    for (const at of chain)
      for (const item of candidatesOf(at, name)) {
        const other = settle(item);
        if (other.reason !== undefined) continue;
        const own = convertEnd(end, name, unit ?? item.unit ?? "", start);
        if (own.type === other.type && isDeepStrictEqual(own.final, other.final)) return { type: own.type, final: own.final, value: `{${item.target}}` };
      }
    const own = convertEnd(end, name, unit ?? "", start);
    if (own.reason !== undefined) throw new Reason(own.reason);
    return own;
  };
  const attempt = (read) => {
    try {
      return read();
    } catch (error) {
      if (!(error instanceof Reason)) throw error;
      return { reason: error.message };
    }
  };

  let palette;
  const sameInPalette = (key, line) => {
    palette ??= Map.groupBy(items.filter(({ group }) => group === "color").filter((item) => settle(item).reason === undefined), (item) => settle(item).key);
    const names = [...new Set((palette.get(key) ?? []).map(({ target }) => target))];
    if (names.length === 1) return `{${names[0]}}`;
    throw new Reason(names.length ? `${names.join(" and ")} have this value; ${isExact(line) ? "" : `${OWN_LINE}; `}name the one that is meant in the line, such as "refer": "${names[0]}"` : 'no color under "color" has this value; take it there as well, or leave it out');
  };
  // The color that the line names, if it has the same value.
  const named = (target, key) => {
    const item = ofTarget.get(target);
    if (!item) throw new Reason(`${target} is not taken by any line, so nothing can refer to it`);
    const { reason, key: own } = settle(item);
    if (reason !== undefined) throw new Reason(`${target}, which the line names, is open itself`);
    if (own !== key) throw new Reason(`${target} has another value`);
    return `{${target}}`;
  };
  const settle = (item) => {
    if (!results.has(item))
      results.set(
        item,
        attempt(() => {
          const { source, group, unit, refer } = item;
          if (signs > MOST_SIGNS) throw new Reason(`all tokens together would be larger than ${MOST_SIGNS / 1e6} MB, and no more are made; split the import, or leave out what does not belong to the design`);
          const result = convert(converterOf(group), source.value, contextOf(source, unit));
          const key = colorKey(result, cssOf(result));
          signs += JSON.stringify([item.target, result.value, source.about]).length;
          if (isComparison) return result;
          if (typeof refer === "string") return { ...result, key, value: named(refer, key) };
          const isLinked = typeof result.value === "string";
          if (isLinked || !(refer || MUST_REFER.includes(group))) return { ...result, key };
          if (!refer) throw new Reason(`a token under "${group}" always refers to a color; add "refer": true to the line to look for it in the palette`);
          return { ...result, key, value: sameInPalette(key, item.line) };
        }),
      );
    return results.get(item);
  };
  return { settle, resolved };
}

// Names every target that two lines want, or that would be a token and a group at once.
function checkTargets(items, fail) {
  const byTarget = Map.groupBy(items, ({ target }) => target);
  const groups = new Map();
  for (const [target, wanted] of byTarget) {
    if (wanted.length > 1) {
      const isWide = wanted.some(({ line }) => !isExact(line));
      const advice = [(!isWide || wanted.some(({ source }) => source !== wanted[0].source)) && "give each a name of its own", isWide && OWN_LINE].filter(Boolean).join("; ");
      fail(target, `is wanted by ${wanted.slice(0, 5).map(({ source, line }) => `${source.from} (${line.at})`).join(" and ")}${wanted.length > 5 ? " and more" : ""}; ${advice}`);
    }
    for (let end = target.lastIndexOf("."); end > 0; end = target.lastIndexOf(".", end - 1)) if (!groups.has(target.slice(0, end))) groups.set(target.slice(0, end), target);
  }
  const both = [...byTarget.keys()].filter((target) => groups.has(target));
  for (const target of both) fail(target, `is a token, but also a group with ${groups.get(target)}; give the token a name of its own, such as ${target}.base`);
  for (const message of sameVariables(byTarget)) fail("take", message);
  return new Set(both);
}

// The imports in all files, as a Map from what was passed over to { isRead, condition, text }. One is read if the mapping
// names its file.
function importsOf(files, read) {
  const paths = new Set(Object.values(files).map((path) => normalize(path)));
  const imports = new Map();
  for (const [name, { passedOver }] of read)
    for (const entry of passedOver) {
      if (!entry.name.endsWith("@import")) continue;
      const [, , quoted, bare, condition = ""] = entry.value.match(/^(?:url\(\s*)?(?:(["'])(.*?)\1\s*\)?|([^\s"'()]+)\s*\))([^]*)/i) ?? [];
      imports.set(entry, { isRead: paths.has(normalize(join(dirname(files[name]), quoted ?? bare ?? ""))), condition: condition.trim(), text: `@import ${entry.value} in ${name}` });
    }
  return imports;
}

// What is wrong with the form of a mapping, as far as it shows without its files.
export function mappingProblems(mapping) {
  const problems = [];
  const fail = (field, message) => void problems.push({ field, message });
  linesOf(mapping, isObject(mapping?.files) ? Object.keys(mapping.files) : [], fail);
  return problems;
}

// `read` is a Map from each name in the `files` of the mapping to the answer of readValues. Nobody may use the tokens
// while `open` or `problems` hold anything. Every value is in exactly one of `taken`, `left` and `open`, or its list is:
// a list that became one token has one entry there. `count` counts the single values, those in lists as well. `resolved`
// are references that leave out the first step of a name, each { from, reference, to, isDoubtful }: doubtful if several
// sets have the name.
export function importValues(mapping, read) {
  const { values, unnamed, ...result } = applyMapping(mapping, read);
  return result;
}

// The final values of a file that stays as a copy, each { from, to, css, final }, to compare them with a system. Here several
// sources may have one target, and `refer` means nothing. `open` and `problems` as in importValues, and `to` of an open value
// lists the tokens that its lines name. `passedOver` is what the reader found besides and no line of `leave` names, each
// { from, path, value }, without the style sheets that the mapping names as well.
export function valuesFor(mapping, read) {
  const { values, open, problems, unnamed } = applyMapping(mapping, read, { isComparison: true });
  return { values, open, problems, passedOver: unnamed };
}

function applyMapping(mapping, read, { isComparison = false } = {}) {
  const problems = [];
  const fail = (field, message) => void problems.push({ field, message });
  const { take, leave } = linesOf(mapping, [...read.keys()], fail);
  const sources = sourcesOf(read);

  const items = [];
  const reasons = new Map(); // From a source to why it is open.
  const addReason = (source, reason) => reasons.set(source, (reasons.get(source) ?? new Set()).add(reason));
  const used = new Map(); // From a value to the first line that uses it.

  // What a line of `leave` names without a wildcard goes before every line of `take` with one.
  const byPath = Map.groupBy([...take, ...leave].some(isExact) ? sources : [], ({ file, path }) => keyOf([file, ...path]));
  const exactMatches = ({ exact }) => (byPath.get(keyOf(exact)) ?? []).map((source) => ({ source, parts: [] }));
  const allMatches = (line, among = sources) => (isExact(line) ? exactMatches(line) : matchesOf(line, among)); // Not kept, because many lines can fit many values.
  const leaving = leave.map((line) => ({ line, values: [] }));
  const kept = new Map();
  for (const entry of leaving.filter(({ line }) => isExact(line))) for (const { source } of exactMatches(entry.line)) for (const single of source.members) if (!kept.has(single)) kept.set(single, entry);
  for (const line of take.filter(isExact))
    for (const { source } of exactMatches(line))
      for (const single of source.members) {
        if (!kept.has(single)) continue;
        fail(`${kept.get(single).line.at}.from`, `${single.from} is also taken by ${line.at}; keep one of the two lines`);
        kept.delete(single);
      }
  for (const [single, { line, values }] of kept) {
    used.set(single, line);
    values.push(single);
  }

  for (const line of take) {
    const matches = allMatches(line);
    if (!matches.length) fail(`${line.at}.from`, `"${line.from}" fits nothing in the files`);
    if (items.length + matches.length > MOST_TOKENS) {
      fail("take", `makes more than ${MOST_TOKENS.toLocaleString("en")} tokens, and no more are made`);
      break;
    }
    const wrong = new Set();
    for (const { source, parts } of matches) {
      const rest = source.members.filter((single) => !kept.has(single));
      if (rest.length < source.members.length) {
        for (const single of rest) {
          used.set(single, line);
          addReason(single, `${source.from} cannot be taken as one value, because "leave" names an entry of it`);
        }
        continue;
      }
      source.members.forEach((single) => used.has(single) || used.set(single, line));
      const path = line.target(parts);
      const why = isComparison && Object.hasOwn(GROUP_TYPES, path[0]) ? undefined : whyNoTarget(path); // Whether the system has the token is asked later.
      if (why) {
        if (!isComparison) addReason(source, why);
        wrong.add(why);
      } else items.push({ line, source, target: path.join("."), group: path[0], unit: line.unit, refer: line.refer });
    }
    if (wrong.size) fail(`${line.at}.to`, `${[...wrong][0]}${wrong.size > 1 ? `; the same goes for ${wrong.size - 1} more` : ""}`);
  }

  const imports = importsOf(mapping?.files ?? {}, read);
  const { settle, resolved } = settler(items, sources, [...imports.values()].find(({ isRead }) => !isRead)?.text, isComparison);
  const inTheWay = isComparison ? new Set() : checkTargets(items, fail);
  const tokens = Object.create(null);
  const values = [];
  const unsettled = new Map(); // In a comparison: from a source to the targets it could not be compared with.
  const made = [];
  for (const item of items) {
    const { source, target } = item;
    const { reason, type, value, final } = settle(item);
    if (reason !== undefined) {
      addReason(source, reason);
      if (isComparison) unsettled.set(source, [...(unsettled.get(source) ?? []), target]);
      continue;
    }
    made.push(item);
    if (isComparison) {
      values.push({ from: source.from, to: target, css: cssOf({ type, final }), final });
      continue;
    }
    if (inTheWay.has(target)) continue;
    const path = target.split(".");
    const group = path.slice(0, -1).reduce((at, name) => (at[name] ??= Object.create(null)), tokens);
    group[path.at(-1)] ??= { $type: type, $value: value, ...(source.about && { $description: source.about }) };
  }
  if (!made.length && !isComparison) fail("take", "nothing would be taken over");
  if (isComparison && !take.length && !problems.length) fail("take", "at least one line is required");

  const others = isComparison ? [...read].flatMap(([file, { passedOver }]) => passedOver.filter((entry) => !imports.get(entry)?.isRead).map((entry) => ({ file, path: entry.path, from: `${file}:${entry.name}`, value: entry.value }))) : [];
  const unnamed = others.filter((entry) => !leave.some((line) => line.match(entry)));
  const hinted = new Set();
  const isPending = (source) => (reasons.has(source) && !hinted.has(source)) || source.members.some((single) => !used.has(single));
  let pending = sources.filter(isPending); // What a line can still change, so that many wide lines stay quick.
  const left = leaving.map(({ line, values }) => {
    const matches = allMatches(line, pending);
    if (!matches.length && !(isExact(line) ? exactMatches(line).length : sources.some(line.match)) && !others.some(line.match)) fail(`${line.at}.from`, `"${line.from}" fits nothing in the files`);
    for (const { source } of matches)
      for (const single of source.members) {
        if (used.has(single)) continue;
        used.set(single, line);
        values.push(single);
      }
    for (const { source } of matches) for (const at of [source, ...source.members]) if (reasons.has(at) && !hinted.has(at) && hinted.add(at) && !isExact(used.get(at.members[0]))) addReason(at, `${used.get(at.members[0]).at} uses it; to leave it out, name it in a line of "leave" without *, ** or {a,b}`);
    if (!isExact(line)) pending = pending.filter(isPending);
    return { from: line.from, why: line.why, count: values.length, kinds: countKinds(values) };
  });
  for (const source of sources) if (!source.isList && !used.has(source)) addReason(source, "no line of the mapping names it");

  const isOpen = new Set([...reasons.keys()].flatMap(({ members }) => members));
  const taken = made.flatMap(({ source, target }) => {
    const rest = source.members.filter((single) => !isOpen.has(single));
    return (rest.length === source.members.length ? [source] : rest).map(({ from }) => ({ from, to: target }));
  });
  const open = sources.filter((source) => reasons.has(source)).map((source) => ({ from: source.from, value: source.value, reason: [...reasons.get(source)].join("; "), ...(isComparison && { to: unsettled.get(source) ?? [] }) }));
  const passedOver = [...read].flatMap(([file, { passedOver: entries }]) => entries.map((entry) => {
    const { isRead, condition } = imports.get(entry) ?? {};
    return { from: `${file}:${entry.name}`, value: entry.value, why: isRead && condition ? `the values of this file were read without its condition ${condition}` : entry.why };
  }));
  const count = { taken: new Set(made.flatMap(({ source }) => source.members).filter((single) => !isOpen.has(single))).size, left: left.reduce((sum, line) => sum + line.count, 0), open: isOpen.size };
  return { tokens, values, unnamed, count, taken, left, open, problems, resolved: [...resolved.values()], passedOver };
}

// A color as its hex code, if that says all of it, so that another notation is no change.
function textOf({ $type, $value }) {
  if (isReference($value)) return $value;
  try {
    if ($type === "color" && isInSrgb($value.colorSpace, $value.components)) return cssOf({ type: $type, final: $value });
  } catch {
    // No valid color. Only a file that somebody has written can have one.
  }
  return typeof $value === "string" ? $value : JSON.stringify($value);
}

// Every token by its name, with its value as a text. A description is an entry of its own, because it can say what the
// value is for. No name of a token ends like that.
const DESCRIPTION = ".$description";
export function textsOf(tokens, path = []) {
  const texts = Object.create(null);
  for (const [key, node] of Object.entries(tokens)) {
    if (!isObject(node) || (key.startsWith("$") && key !== "$root")) continue;
    const name = [...path, key].join(".");
    if (!Object.hasOwn(node, "$value")) Object.assign(texts, textsOf(node, [...path, key]));
    else {
      texts[name] = textOf(node);
      if (isText(node.$description)) texts[name + DESCRIPTION] = node.$description;
    }
  }
  return texts;
}
export const namesIn = (texts) => Object.keys(texts).filter((name) => !name.endsWith(DESCRIPTION));

const MOST_CHANGES = 100;

// What a reader needs of a list of { name, from, to }. A list that is too long is cut, and then `count` says how much there is.
export function sortChanges(changes) {
  const isToken = ({ name }) => !name.endsWith(DESCRIPTION);
  const all = {
    new: changes.filter((change) => isToken(change) && change.from === null).map(({ name }) => name),
    changed: [],
    gone: changes.filter((change) => isToken(change) && change.to === null).map(({ name }) => name),
  };
  const named = new Set([...all.new, ...all.gone]);
  all.changed = changes.filter((change) => !named.has(isToken(change) ? change.name : change.name.slice(0, -DESCRIPTION.length)));
  const lists = Object.entries(all);
  return {
    ...Object.fromEntries(lists.map(([kind, list]) => [kind, list.slice(0, MOST_CHANGES)])),
    ...(lists.some(([, list]) => list.length > MOST_CHANGES) && { count: Object.fromEntries(lists.map(([kind, list]) => [kind, list.length])) }),
  };
}
