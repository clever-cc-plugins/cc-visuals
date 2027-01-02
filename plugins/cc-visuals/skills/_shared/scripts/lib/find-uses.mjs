// Finds who in a project still uses names that a token file no longer has: the other token files of its design systems,
// and the kits that take their values from these.

import { existsSync, readdirSync } from "node:fs";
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

const stringsIn = (value) => (typeof value === "string" ? [value] : value !== null && typeof value === "object" ? Object.values(value).flatMap(stringsIn) : []);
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
// use it, `inKits`, the same for the places in kits only, `unchecked`, a list of { file, reason }, and `isKnown`: whether any
// system or kit takes values from `out`. A name that another token file of the same system has is not lost there. An audit
// asks otherwise: it names the `kits` to look at, which are then searched with their samples, and a name in two files counts.
export function findUses(lost, kept, { root, out, system: given, kits }) {
  const [uses, inKits, unchecked] = [new Map(), new Map(), new Map()];
  const shown = (file) => relative(root, file).split(sep).join("/");
  const addUse = (name, place, all = uses) => all.set(name, (all.get(name) ?? new Set()).add(place));
  const addKitUse = (name, place) => [uses, inKits].forEach((all) => addUse(name, place, all));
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
    return { names, variables: Map.groupBy([...names].filter((name) => !supplied.has(cssName(name))), cssName) }; // Several names can lead to one variable.
  };
  const filesIn = (index, tokens) => (Array.isArray(tokens) ? tokens.flatMap((entry) => (typeof entry?.file === "string" ? [resolve(dirname(index), entry.file)] : [])) : []);
  const textsIn = (files) => files.filter((file) => realPlace(file) !== out).flatMap((file) => attempt(file, () => [[file, textsOf(jsonOf(file))]]) ?? []);
  const namesOf = (texts) => texts.flatMap(([, own]) => namesIn(own));
  const besides = (texts) => new Set([...kept, ...(kits ? [] : namesOf(texts))]);
  const readSystem = (index) => {
    const { tokens, logos, worlds } = jsonOf(index);
    const files = filesIn(index, tokens);
    if (!files.some((file) => realPlace(file) === out)) return null;
    isKnown = true;
    const others = textsIn(files);
    const loss = lossBeside(besides(others));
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
    const named = placeOf(file, json.system);
    const isThere = named && isInside(root, named) && existsSync(named);
    if (named && !isThere) unchecked.set(shown(file), `its "system" leads to ${json.system}, which ${isInside(root, named) ? "does not exist" : "is outside the project"}`);
    const index = isThere ? named : undefined;
    // A kit can also read the file itself, alone or beside a system that has other files.
    const ofKit = () => {
      if (placeOf(file, json.tokens) !== out) return null;
      const { tokens, logos } = (index && attempt(index, () => jsonOf(index))) || {};
      return { ...lossBeside(besides(textsIn(filesIn(index, tokens)))), logos: isObject(logos) ? logos : {} };
    };
    const system = (index && systemOf(index)) || ofKit();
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
        if (Object.hasOwn(needed, use) && needed[use].includes(role)) addKitUse(name, `the part ${use} of the world ${world} in ${shown(file)}, which needs it`);
        else variables.set(`--role-${role}`, [...(variables.get(`--role-${role}`) ?? []), name]);
      }
    }
    const sources = stringsIn(json).filter((text) => WITH_NAMES.includes(extname(text).toLowerCase())).map((path) => resolve(dirname(file), path));
    const samples = join(dirname(file), "samples");
    if (kits && existsSync(samples)) attempt(samples, () => sources.push(...readdirSync(samples, { recursive: true }).filter((path) => WITH_NAMES.includes(extname(path).toLowerCase())).map((path) => join(samples, path))));
    for (const source of new Set([file, ...sources.filter((path) => ![index, out].includes(realPlace(path)))])) {
      const type = extname(source).toLowerCase();
      const used = attempt(source, () => {
        const text = textOf(source);
        return type === ".json" ? stringsIn(JSON.parse(text)).flatMap(referencesIn).filter((name) => system.names.has(name)) : variablesIn(text, type === ".css").flatMap((variable) => variables.get(variable) ?? []);
      });
      for (const name of used ?? []) addKitUse(name, shown(source));
    }
  };

  const found = kits ?? filesNamed([INDEX, KIT], root);
  if (given) systemOf(given);
  for (const file of found) if (file.endsWith(`${sep}${INDEX}`)) systemOf(file);
  for (const file of found) if (file.endsWith(`${sep}${KIT}`)) attempt(file, () => readKit(file));
  return { uses, inKits, unchecked: [...unchecked].map(([file, reason]) => ({ file, reason })), isKnown };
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
