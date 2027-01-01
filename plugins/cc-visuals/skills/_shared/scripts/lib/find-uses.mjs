// Finds who in a project still uses names that a token file no longer has: the other token files of its design systems,
// and the kits that take their values from these.

import { readdirSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { isInside, isObject, pathTools } from "./assets.mjs";
import { namesIn, textsOf } from "./import-values.mjs";
import { rolesNeeded } from "./kit.mjs";
import { readDocuments } from "./kit-documents.mjs";
import { cssIn, definedIn, plainCss } from "./kit-variables.mjs";
import { realPlace } from "./page-approval.mjs";
import { readForeign } from "./read-values.mjs";
import { REQUIRED } from "./roles.mjs";
import { cssName } from "./tokens.mjs";

const INDEX = "design-system.json";
const KIT = "kit.json";
const SKIPPED = ["node_modules", ".git"];
const WITH_NAMES = [".json", ".css", ".html", ".svg"]; // What a kit names and what can name a token.
const MOST_USERS = 5;
const MOST_NAMES = 100;

// Linked folders are not followed, so that no circle is endless.
function filesNamed(names, dir) {
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    // A folder that cannot be opened holds nothing that the tool could use either.
  }
  return entries.flatMap((entry) => (entry.isDirectory() ? (SKIPPED.includes(entry.name) ? [] : filesNamed(names, join(dir, entry.name))) : names.includes(entry.name) ? [join(dir, entry.name)] : []));
}

const textsIn = (value) => (typeof value === "string" ? [value] : value !== null && typeof value === "object" ? Object.values(value).flatMap(textsIn) : []);
const referencesIn = (text) => [...text.matchAll(/\{([^{}]+)\}/g)].map(([, name]) => name);
// The variables that a stylesheet, a page or a drawing takes from outside. Attributes such as data-fill name a role.
function variablesIn(text, isCss) {
  const css = isCss ? plainCss(text) : cssIn(text);
  const own = new Set(definedIn(css));
  const roles = isCss ? [] : [...text.replace(/<!--.*?(?:-->|$)/gs, "").matchAll(/\bdata-(?:fill|stroke|color)="([\w-]+)"/g)].map(([, role]) => `--role-${role}`);
  return [...[...css.matchAll(/\bvar\(\s*(--[\w-]+)/gi)].map(([, name]) => name).filter((name) => !own.has(name)), ...roles];
}
const entriesOf = (value) => (isObject(value) ? Object.entries(value) : []);

// The roles that the parts of a kit need, as loadKit asks for them.
function neededBy(json, file, root, logos) {
  const quiet = () => undefined; // What is wrong with a kit is not the question here.
  const { roles } = readDocuments(json.documents, { fail: quiet, ...pathTools(dirname(file), root, quiet), logos, worlds: {}, graphics: null, variables: null, families: [] });
  return rolesNeeded({ frameRoles: entriesOf(json.frames).map(([, frame]) => frame?.role), hasGraphics: isObject(json.graphics), hasDocuments: isObject(json.documents), documentRoles: roles });
}

// `lost` are the names, `kept` those that the token file `out` has now. `root` is the real path of the project, and `out`
// lies in it. `system` is the index of a system, if the user names it. Gives `uses`, a Map from a name to the places that
// use it, `unchecked`, a list of { file, reason }, and `isKnown`: whether any system or kit takes values from `out`. A name
// that another token file of the same system has is not lost there.
export function findUses(lost, kept, { root, out, system: given }) {
  const [uses, unchecked] = [new Map(), new Map()];
  const shown = (file) => relative(root, file).split(sep).join("/");
  const addUse = (name, place) => uses.set(name, (uses.get(name) ?? new Set()).add(place));
  const placeOf = (from, path) => (typeof path === "string" ? realPlace(resolve(dirname(from), path)) : undefined);
  const attempt = (file, read) => {
    try {
      return read();
    } catch (error) {
      unchecked.set(shown(file), error.message);
    }
  };
  const textOf = (file) => {
    if (!isInside(root, realPlace(file))) throw new Error("it leads out of the project");
    return readForeign(file);
  };
  const jsonOf = (file) => {
    const json = JSON.parse(textOf(file));
    if (!isObject(json)) throw new Error("it is no object");
    return json;
  };

  // From each system with this token file to what is lost in it: `names`, and the CSS `variables` that lead to them.
  const systems = new Map();
  let isKnown = false;
  const lossBeside = (there) => {
    const supplied = new Set([...there].map(cssName));
    const names = new Set(lost.filter((name) => !there.has(name)));
    return { names, variables: new Map([...names].filter((name) => !supplied.has(cssName(name))).map((name) => [cssName(name), name])) };
  };
  const readSystem = (index) => {
    const { tokens, logos, worlds } = jsonOf(index);
    const files = Array.isArray(tokens) ? tokens.flatMap((entry) => (typeof entry?.file === "string" ? [resolve(dirname(index), entry.file)] : [])) : [];
    if (!files.some((file) => realPlace(file) === out)) return null;
    isKnown = true;
    const others = files.filter((file) => realPlace(file) !== out).flatMap((file) => attempt(file, () => [[file, textsOf(jsonOf(file))]]) ?? []);
    const loss = lossBeside(new Set([...kept, ...others.flatMap(([, texts]) => namesIn(texts))]));
    for (const [file, texts] of others) for (const name of namesIn(texts)) for (const used of referencesIn(texts[name])) if (loss.names.has(used)) addUse(used, `${name} in ${shown(file)}`);
    for (const [world, entry] of entriesOf(worlds))
      for (const mode of Array.isArray(entry?.modes) ? entry.modes : [])
        for (const name of REQUIRED.map((role) => `role.${world}.${mode}.${role}`)) if (loss.names.has(name)) addUse(name, `the mode ${mode} of the world ${world} in ${shown(index)}, which needs it`);
    return { ...loss, logos: isObject(logos) ? logos : {} };
  };
  const systemOf = (index) => {
    if (!systems.has(index)) systems.set(index, attempt(index, () => readSystem(index)) ?? null);
    return systems.get(index);
  };

  const readKit = (file) => {
    const json = JSON.parse(textOf(file));
    if (!isObject(json)) return; // Of another tool.
    const index = placeOf(file, json.system);
    const system = index ? systemOf(index) : placeOf(file, json.tokens) === out ? { ...lossBeside(new Set(kept)), logos: {} } : null; // A kit can also read the file itself.
    if (!system) return;
    isKnown = true;
    const needed = neededBy(json, file, root, system.logos);
    const variables = new Map(system.variables);
    // A kit paints with the roles of the modes that its worlds show, unless it gives the role a color of its own.
    for (const name of system.names) {
      const [group, world, mode, role] = name.split(".");
      const parts = group === "role" && isObject(json.worlds) && Object.hasOwn(json.worlds, world) ? entriesOf(json.worlds[world]) : [];
      for (const [use, part] of parts) {
        if (!isObject(part) || part.mode !== mode || Object.hasOwn(part, role)) continue;
        if (Object.hasOwn(needed, use) && needed[use].includes(role)) addUse(name, `the part ${use} of the world ${world} in ${shown(file)}, which needs it`);
        else variables.set(`--role-${role}`, name);
      }
    }
    const named = textsIn(json).filter((text) => WITH_NAMES.includes(extname(text).toLowerCase())).map((path) => resolve(dirname(file), path));
    for (const source of new Set([file, ...named.filter((path) => ![index, out].includes(realPlace(path)))])) {
      const text = attempt(source, () => textOf(source)) ?? "";
      const type = extname(source).toLowerCase();
      if (type === ".json") for (const name of referencesIn(text)) if (system.names.has(name)) addUse(name, shown(source));
      if (type !== ".json") for (const variable of variablesIn(text, type === ".css")) if (variables.has(variable)) addUse(variables.get(variable), shown(source));
    }
  };

  const found = filesNamed([INDEX, KIT], root);
  if (given) systemOf(given);
  for (const file of found) if (file.endsWith(`${sep}${INDEX}`)) systemOf(file);
  for (const file of found) if (file.endsWith(`${sep}${KIT}`)) attempt(file, () => readKit(file));
  return { uses, unchecked: [...unchecked].map(([file, reason]) => ({ file, reason })), isKnown };
}

export function useFindings({ uses, unchecked, isKnown }, { root, out, system }) {
  const finding = (code, text, detail) => ({ code, severity: "warn", page: 0, text, detail });
  const few = (places) => `${places.slice(0, MOST_USERS).join(", ")}${places.length > MOST_USERS ? ` and ${places.length - MOST_USERS} more` : ""}`;
  const shown = (file) => relative(root, file).split(sep).join("/");
  const why = system ? `${shown(system)} does not name it under "tokens", and no other system or kit does` : "No design system and no kit was found that takes values from it. If the index of the system is not called design-system.json, name it with --system <index>";
  return [
    ...[...uses].slice(0, MOST_NAMES).map(([name, places]) => finding("import-gone-used", name, `The imported file does not have this name any more, but it is still used: ${few([...places])}. Let these use another name, or add the token to the project's own token file.`)),
    ...(uses.size > MOST_NAMES ? [finding("import-gone-used", `${uses.size - MOST_NAMES} more names`, `${uses.size} names are gone and still used; these are the first ${MOST_NAMES}. Check whether the mapping gives the names another form than before.`)] : []),
    ...unchecked.map(({ file, reason }) => finding("import-unchecked", file, `This file could not be searched for names that are gone: ${reason}`)),
    ...(isKnown ? [] : [finding("import-users-unknown", shown(out), `Names are gone from this file, and it is unknown who still uses them. ${why}.`)]),
  ];
}
