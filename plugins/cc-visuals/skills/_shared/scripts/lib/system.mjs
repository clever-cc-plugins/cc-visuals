import { readFileSync, realpathSync } from "node:fs";
import { dirname } from "node:path";
import { checks, isObject, isText, pathTools, readFallbackFonts, readFonts, readIcons, readLogos } from "./assets.mjs";
import { REQUIRED, weakPairs, weakStates } from "./roles.mjs";
import { cssName, mergeTokens, readTokens, tokensToCss } from "./tokens.mjs";

const NAME = /^[a-z][a-z0-9-]*$/;
const MODES = ["light", "dark"];

// The modes in which pages are shown: those of the default world first, then what only other worlds have, because a part
// of a page can show such a world.
export function modesOf({ worlds, defaultWorld }) {
  const own = worlds[defaultWorld].modes;
  return [...own, ...MODES.filter((mode) => !own.includes(mode) && Object.values(worlds).some(({ modes }) => modes.includes(mode)))];
}

function readJson(field, path, fail) {
  try {
    const json = JSON.parse(readFileSync(path, "utf8"));
    if (isObject(json)) return json;
    fail(field, "must be an object");
  } catch (error) {
    fail(field, error.message);
  }
}

function readSources(json, fail) {
  const { entries, isGroup } = checks(fail);
  const sources = json.sources === undefined ? [] : entries("sources", json.sources);
  for (const [name, source] of sources) {
    const at = `sources.${name}`;
    if (!isGroup(at, source)) continue;
    if (!isText(source.what)) fail(`${at}.what`, "say what this source is");
    for (const field of ["from", "asOf"]) if (source[field] !== undefined && !isText(source[field])) fail(`${at}.${field}`, "must be a text");
    if (![undefined, true, false].includes(source.copy)) fail(`${at}.copy`, "must be true or false");
  }
  const precedence = json.precedence ?? [];
  if (!Array.isArray(precedence)) fail("precedence", "a list of names from sources is required");
  else precedence.forEach((name, i) => sources.some(([known]) => known === name) || fail(`precedence[${i}]`, "must name one of the sources"));
  return { sources: Object.fromEntries(sources), precedence };
}

// Names that differ only in their signs become one CSS variable, and the later one would win without a word.
export function sameVariables(tokens) {
  const [names, errors] = [new Map(), []];
  for (const path of tokens.keys()) {
    const name = cssName(path);
    if (names.has(name)) errors.push(`${names.get(name)} and ${path} both become ${name} in CSS; rename one of them`);
    else names.set(name, path);
  }
  return errors;
}

// All token files as one, or nothing if any of them has an error.
function readTokenFiles(json, sources, { fail, file }) {
  if (!Array.isArray(json.tokens) || !json.tokens.length) return fail("tokens", "at least one token file is required");
  const { isGroup } = checks(fail);
  const parts = json.tokens.map((entry, i) => {
    const at = `tokens[${i}]`;
    if (!isGroup(at, entry)) return;
    if (entry.source !== undefined && !(isText(entry.source) && Object.hasOwn(sources, entry.source))) fail(`${at}.source`, "must name one of the sources");
    const target = file(`${at}.file`, entry.file, [".json"]);
    const content = target && readJson(`${at}.file`, target, fail);
    return content && { file: entry.file, json: content };
  });
  if (!parts.every(Boolean)) return;
  const merged = mergeTokens(parts);
  const { tokens, ignored, errors } = readTokens(merged.json, { wide: true });
  const wrong = [...merged.errors, ...errors, ...sameVariables(tokens)];
  wrong.forEach((message) => fail("tokens", message));
  if (!wrong.length) return { json: merged.json, tokens, ignored: [...merged.ignored, ...ignored] };
}

function readWorlds(json, logos, fail) {
  const { entries, isGroup } = checks(fail);
  const worlds = {};
  for (const [name, world] of entries("worlds", json.worlds)) {
    const at = `worlds.${name}`;
    if (!NAME.test(name)) {
      fail(at, "names use lowercase letters, digits and hyphens");
      continue;
    }
    if (!isGroup(at, world)) continue;
    if (world.use !== undefined && !isText(world.use)) fail(`${at}.use`, "must be a sentence about when this world applies");
    const { modes } = world;
    if (!Array.isArray(modes) || !modes.length || new Set(modes).size < modes.length || !modes.every((mode) => MODES.includes(mode))) {
      fail(`${at}.modes`, "light, dark or both are required");
      continue;
    }
    worlds[name] = { use: world.use, modes, logos: Object.fromEntries(modes.map((mode) => [mode, {}])) };
    if (!isGroup(`${at}.logos`, world.logos ?? {})) continue;
    for (const [mode, replaced] of Object.entries(world.logos ?? {})) {
      const field = `${at}.logos.${mode}`;
      if (!modes.includes(mode)) fail(field, "must be one of the modes of this world");
      else if (isGroup(field, replaced)) {
        for (const [from, to] of Object.entries(replaced)) if (![from, to].every((logo) => isText(logo) && Object.hasOwn(logos, logo))) fail(`${field}.${from}`, "both names must be in logos");
        worlds[name].logos[mode] = replaced;
      }
    }
  }
  if (!isObject(json.worlds) || !isText(json.defaultWorld) || !Object.hasOwn(json.worlds, json.defaultWorld)) fail("defaultWorld", "must name one of the worlds");
  return worlds;
}

// The colors of the tokens role.<world>.<mode>.<role>. `named` holds all worlds of the index, also those with errors.
function readRoles(tokens, worlds, named, fail) {
  const roles = Object.fromEntries(Object.entries(worlds).map(([name, { modes }]) => [name, Object.fromEntries(modes.map((mode) => [mode, {}]))]));
  const refused = new Set();
  for (const [path, { type, css, refersTo }] of tokens) {
    const [group, world, mode, role, ...rest] = path.split(".");
    if (group !== "role") continue;
    const refuse = (message) => void (refused.add(path), fail(path, message));
    if (!NAME.test(role ?? "") || rest.length) refuse("a role is named role.<world>.<mode>.<role>, in lowercase letters, digits and hyphens");
    else if (!Object.hasOwn(named, world)) refuse(`"${world}" is not one of the worlds`);
    else if (!Object.hasOwn(worlds, world)) continue; // The index has an error here, which is named already.
    else if (!worlds[world].modes.includes(mode)) refuse(`"${mode}" is not one of the modes of this world`);
    else if (!refersTo) refuse('must refer to a token such as "{color.name}", not hold a value');
    else if (type !== "color") refuse("must refer to a color");
    else if (role === "surface" && css.length > 7 && !css.endsWith("ff")) refuse("must not be transparent, because nothing lies below it");
    else roles[world][mode][role] = css;
  }
  for (const [world, modes] of Object.entries(roles))
    for (const [mode, given] of Object.entries(modes)) {
      const at = `role.${world}.${mode}`;
      const missing = REQUIRED.filter((role) => !Object.hasOwn(given, role) && !refused.has(`${at}.${role}`));
      if (missing.length === REQUIRED.length) fail(at, "this mode has no roles");
      else missing.forEach((role) => fail(`${at}.${role}`, "a color is required"));
    }
  return roles;
}

// Weak pairs are named here; a website theme refuses them. Rounded down, so that 4.49 does not read as 4.5.
const contrastWarning = (field, { front, back, ratio, needed }) => ({ field, detail: `${front} on ${back} has a contrast of ${Math.floor(ratio * 100) / 100}:1, ${needed}:1 is needed.` });

export function contrastWarnings(roles, tokens) {
  const parts = Object.entries(roles).flatMap(([world, modes]) => Object.entries(modes).map(([mode, given]) => ({ world, mode, given })));
  const states = new Map(); // The tokens of a state are the same in every world. Only the surface below a translucent area differs, and the worst case counts.
  for (const { mode, given } of parts)
    for (const pair of weakStates(tokens, mode, given.surface)) if (!(states.get(pair.front)?.ratio <= pair.ratio)) states.set(pair.front, pair);
  return [
    ...parts.flatMap(({ world, mode, given }) => weakPairs(given).map((pair) => contrastWarning(`role.${world}.${mode}.${pair.front}`, pair))),
    ...[...states.values()].map((pair) => contrastWarning(pair.front, pair)),
  ];
}

// Loads a design system from its index and checks all of it. As with a kit, `system` is null as soon as
// anything is missing or wrong, and `errors` names each field.
export async function loadSystem(path, projectDir) {
  const errors = [];
  const fail = (field, message) => void errors.push({ field, message });
  const root = realpathSync(projectDir);

  const index = pathTools(process.cwd(), root, fail).file("design-system.json", path, [".json"]);
  const json = index && readJson("design-system.json", index, fail);
  if (!json) return { system: null, errors };
  const dir = dirname(index);
  const tools = { fail, ...pathTools(dir, root, fail) };

  if (json.schema !== 1) fail("schema", "must be 1");
  if (!isText(json.version)) fail("version", "a version such as 1.0.0 is required");
  if (!Array.isArray(json.rules) || !json.rules.length) fail("rules", "at least one document with the rules is required");
  const rules = Array.isArray(json.rules) ? json.rules.map((rule, i) => tools.file(`rules[${i}]`, rule, [".md", ".markdown"])) : [];

  const { sources, precedence } = readSources(json, fail);
  const read = readTokenFiles(json, sources, tools);

  const fonts = readFonts(json, tools);
  if (Array.isArray(json.fonts))
    json.fonts.forEach((font, i) => {
      if (font?.use !== undefined && !(Array.isArray(font.use) && font.use.length && font.use.every(isText))) fail(`fonts[${i}].use`, "a list of what the font is for is required");
    });
  const fallbackFonts = readFallbackFonts(json, fonts, fail);
  const logos = readLogos(json, tools);
  for (const [name, logo] of Object.entries(logos)) {
    const { ground } = json.logos[name];
    if (ground === undefined) continue;
    if (!MODES.includes(ground)) fail(`logos.${name}.ground`, "must be light or dark");
    logo.ground = ground;
  }
  const { iconsDir, iconTags } = readIcons(json, tools);

  const worlds = readWorlds(json, logos, fail);
  const roles = read && isObject(json.worlds) ? readRoles(read.tokens, worlds, json.worlds, fail) : {};

  if (errors.length) return { system: null, errors };
  const { json: tokensJson, tokens, ignored } = read;
  const warnings = [...contrastWarnings(roles, tokens), ...(ignored.length ? [{ field: "tokens", detail: `These are not used: ${ignored.join(", ")}` }] : [])];
  const system = { file: index, dir, root, version: json.version, index: json, rules, tokensJson, tokens, ignored, tokensCss: tokensToCss(tokens), fonts, fallbackFonts, logos, iconsDir, iconTags, worlds, defaultWorld: json.defaultWorld, roles, sources, precedence, warnings };
  return { system, errors };
}
