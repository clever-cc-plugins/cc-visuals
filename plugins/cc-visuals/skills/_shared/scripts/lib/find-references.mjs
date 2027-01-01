// Finds what a reference in a foreign file names: {a.b} by its steps, and var(--a) by the places where it is set.

import { Reason } from "./convert-values.mjs";
import { kindOf } from "./value-kind.mjs";

const keyOf = (path) => JSON.stringify(path);
const put = (map, key, entry) => (map.has(key) ? map.get(key).push(entry) : map.set(key, [entry]));
const few = (sources) => `${sources.slice(0, 5).map(({ from }) => from).join(", ")}${sources.length > 5 ? " and more" : ""}`;
const none = (text) => new Reason(`${text} names no single value in these files`);
const several = (text, sources) => new Reason(`${text} is there more than once: ${few(sources)}`);

// The names of all values, as a function from the steps of a name below `scope` to the values it can mean.
function nameIndex() {
  const [bySteps, byText] = [new Map(), new Map()];
  return {
    add(scope, steps, source) {
      put(bySteps, keyOf([...scope, ...steps]), source);
      put(byText, keyOf([...scope, steps.join(".")]), source);
    },
    // Files do not mark a dot inside a name, so a name with one counts if no other fits by its steps. Old files write the
    // field `value` as well.
    find(scope, steps) {
      const own = (some) => bySteps.get(keyOf([...scope, ...some])) ?? byText.get(keyOf([...scope, some.join(".")]));
      return own(steps) ?? (/^\$?value$/.test(steps.at(-1)) ? own(steps.slice(0, -1)) : undefined) ?? [];
    },
  };
}

const isLayer = (step) => /^@layer(?: |$)/i.test(step); // It always applies.
const isRoot = (selector) => /^(?::root|:host|html)$/i.test(selector.trim());
const isEverywhere = (selector) => /^(?:body|\*)$/i.test(selector.trim());
const placeOf = (path) => path.slice(0, -1).filter((step) => !isLayer(step));
const selectorsOf = (place) => (place.length === 1 && place[0][0] !== "@" ? place[0].split(",") : []);

// Whether a place sets its values for the whole page in every case. A file without places is such a place as well.
const isBase = (path) => {
  const place = placeOf(path);
  return !place.length || (place.length === 1 && /^@theme(?: (?:inline|static|default|reference))*$/i.test(place[0])) || selectorsOf(place).some(isRoot);
};
// Whether nothing else for the whole page goes before it, wherever that stands.
const isStrongest = (path) => !path.some(isLayer) && (path.length < 2 || selectorsOf(placeOf(path)).some((selector) => /^:(?:root|host)$/i.test(selector.trim())));

// Whether a place sets its values on the element of the whole page, if its conditions hold.
const isOnRoot = (path) => {
  const place = placeOf(path);
  return place.slice(0, -1).every((step) => step[0] === "@") && (place.at(-1) ?? "").split(",").every((selector) => /^(?::root|:host|html)(?![\w-])(?!.*::)[^\s>+~]*$/i.test(selector.trim()));
};
const layersOf = (path) => keyOf(path.filter(isLayer));

// The modes that a class, an attribute or a condition stands for, in whatever notation: .theme-dark, [data-theme="dark"].
function modesOf(mark) {
  const words = mark.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z]+/);
  const modes = ["dark", "light"].filter((mode) => words.includes(mode));
  if (words.includes("contrast") && ["more", "high", "raised", "increased"].some((word) => words.includes(word))) modes.push("contrast");
  return modes.map((mode) => `mode ${mode}`);
}

// What tells whether two places can apply together: the conditions, classes, attributes and elements they name, and the
// modes these stand for.
const EVERYWHERE = "everywhere";
function marksOf(path) {
  const place = placeOf(path);
  const marks = place.flatMap((step) => (step[0] === "@" ? [step] : (step.replace(/:not\([^()]*\)/gi, "").match(/[.#]?(?:\\[^]|[\w\x80-\uffff-])+|\[[^\]]*\]/g) ?? []).filter((mark) => !/^(?:root|host|html|is|where|not)$/i.test(mark))));
  return new Set([...marks, ...marks.flatMap(modesOf), ...(selectorsOf(place).some(isEverywhere) ? [EVERYWHERE] : [])]);
}

export const mayRefer = (text) => /\{|var\(/i.test(text);

// Two values are the same only if neither holds a reference, which may lead elsewhere from another place.
const sameKey = (source) => (source.key ??= (typeof source.value === "string" && mayRefer(source.value) ? `${source.from} ` : "") + JSON.stringify(source.value));

// What is known about one property of CSS.
function propertyInfo(sources) {
  const info = { byPlace: new Map(), base: new Map(), other: [], byMark: new Map() };
  for (const source of sources) {
    const { file, path } = source;
    info.byPlace.set(keyOf([file, ...path.slice(0, -1)]), source);
    const key = sameKey(source);
    if (isBase(path)) put(info.base, key, source);
    else {
      info.other.push(source);
      for (const mark of marksOf(path)) {
        if (!info.byMark.has(mark)) info.byMark.set(mark, new Map());
        if (!info.byMark.get(mark).has(key)) info.byMark.get(mark).set(key, source);
      }
    }
  }
  return info;
}

// Gives a function from a reference, the source that holds it and the source where the chain of references began to
// { source } or, if the first step of its name is left out, { source, isGuess, isDoubtful }. What the place of the
// beginning sets itself never gives way to another value without a word. `unread` names an import that was not followed.
// It throws a Reason.
export function finder(sources, unread) {
  const [full, withoutSet] = [nameIndex(), nameIndex()];
  const [properties, infos] = [new Map(), new Map()];
  for (const source of sources) {
    const { file, path } = source;
    full.add([file], path, source);
    if (path.length > 1) withoutSet.add([], path.slice(1), source);
    if (path.at(-1).startsWith("--")) put(properties, path.at(-1), source);
  }
  const files = [...new Set(sources.map(({ file }) => file))];

  const byName = (text, holder, start) => {
    const steps = text.slice(1, -1).split(".");
    const places = [
      () => full.find([holder.file], steps),
      () => files.flatMap((file) => full.find([file], steps)),
      () => (holder.path.length > 1 ? full.find([holder.file], [holder.path[0], ...steps]) : []),
      () => withoutSet.find([], steps),
    ];
    for (const [i, place] of places.entries()) {
      const found = place();
      if (found.length > 1) throw several(text, found);
      if (!found.length) continue;
      const [source] = found;
      const isGuess = i > 1;
      const own = [...full.find([start.file], steps), ...(isGuess ? full.find([start.file], [start.path[0], ...steps]) : [])].filter((other) => other !== source && sameKey(other) !== sameKey(source));
      if (own.length) throw several(text, [source, ...own]);
      return { source, isGuess, isDoubtful: isGuess && withoutSet.find([], steps).length > 1 };
    }
    throw none(text);
  };

  const byProperty = (text, holder, start) => {
    const [, property, , fallback = ""] = text.match(/^var\(\s*(--(?:\\[^]|[^\s,()\\])*)\s*(,([^]*))?\)$/i) ?? [];
    const name = `var(${property})`;
    if (!properties.has(property)) {
      const value = fallback.trim();
      if (value && unread) throw new Reason(`${none(name).message}, but ${unread} was not read and may set it; add that file to "files"`);
      if (!value || mayRefer(value) || kindOf(value) === "calculation") throw new Reason(`${none(name).message}${value ? ", and what stands there for this case is not written out" : ""}`);
      return { source: { file: holder.file, path: holder.path, from: `${holder.from} without ${property}`, value, members: [] } };
    }
    if (!infos.has(property)) infos.set(property, propertyInfo(properties.get(property)));
    const { byPlace, base, other, byMark } = infos.get(property);
    const placedWith = ({ file, path }) => byPlace.get(keyOf([file, ...path.slice(0, -1)]));
    const beside = placedWith(holder);
    const own = placedWith(start);
    // On the element of the whole page, a place with a condition goes before the same layer without one.
    if (own && own !== beside && !isBase(start.path) && isOnRoot(start.path) && layersOf(start.path) === layersOf((beside ?? [...base.values()][0]?.[0] ?? start).path)) return { source: own };
    const firstOfEach = [...base.values()].map(([first]) => first);
    if (beside) {
      // Nothing tells which of two files comes last.
      const canWin = ({ file, path }) => !isStrongest(beside.path) || (file !== beside.file && isStrongest(path));
      const rivals = isBase(beside.path) ? [...base].filter(([key]) => key !== sameKey(beside)).flatMap(([, found]) => found.find(canWin) ?? []) : [];
      if (rivals.some(({ file }) => file !== beside.file)) throw new Reason(`${several(name, [beside, ...rivals]).message}; if the files are never used together, such as one for each mode, leave this value out and write it into your own token file as a reference to the palette`);
      if (rivals.length) throw several(name, [beside, ...rivals]);
      if (!isBase(beside.path)) return { source: beside };
    } else if (firstOfEach.length > 1) throw several(name, firstOfEach);
    else if (!firstOfEach.length) throw new Reason(`${name} is set only in places that need not apply here: ${few(other)}`);
    const source = beside ?? firstOfEach[0];
    if (own && sameKey(own) !== sameKey(source)) throw several(name, [source, own]);
    for (const { path } of new Set([start, holder]))
      for (const mark of isBase(path) ? [] : [...marksOf(path), EVERYWHERE])
        for (const [key, rival] of byMark.get(mark) ?? []) if (key !== sameKey(source)) throw several(name, [source, rival]);
    return { source };
  };

  return (reference, holder, start) => {
    const text = reference.trim();
    return text[0] === "{" ? byName(text, holder, start) : byProperty(text, holder, start);
  };
}
