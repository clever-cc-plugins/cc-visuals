import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { checks, isObject, isText, pathTools, readFallbackFonts, readFonts, readIcons, readLogos } from "./assets.mjs";
import { readDocuments } from "./kit-documents.mjs";
import { colorWarnings, readGraphics } from "./kit-graphics.mjs";
import { cssColor, htmlColor } from "./kit-lint.mjs";
import { missingVariables } from "./kit-variables.mjs";
import { loadSystem, sameVariables } from "./system.mjs";
import { cssName, mergeTokens, readTokens, tokenNames, tokensToCss } from "./tokens.mjs";

export { isInside } from "./assets.mjs";

export const MIN_TYPE = 33;
export const SLOTS = ["kicker", "title", "centre", "source", "page"];
const ROLES = ["surface", "text", "muted", "accent", "on-accent", "line"];
const NAME = /^[a-z][a-z0-9-]*$/;
const FRAME_ROLES = ["bold", "quiet"];
const PARTS = [...FRAME_ROLES, "graphic", "document"];
const SHARED = ["fonts", "fallbackFonts", "logos", "icons"];
const FROM_SYSTEM = "comes from the design system, so remove it from the kit";

// The roles that each part of a kit in use needs. `frameRoles` are those that its frames have.
export function rolesNeeded({ frameRoles, hasGraphics, hasDocuments, documentRoles }) {
  return Object.fromEntries([
    ...[...new Set(frameRoles)].filter((role) => FRAME_ROLES.includes(role)).map((role) => [role, ROLES]),
    ...(hasGraphics ? [["graphic", [...ROLES, "field"]]] : []),
    ...(hasDocuments ? [["document", [...ROLES, "field", ...documentRoles]]] : []),
  ]);
}

// The tokens of a design system together with those that only this kit needs.
function addTokens(system, json) {
  const [taken, own] = [new Set(tokenNames(system.tokensJson)), tokenNames(json)];
  const doubled = own.filter((name) => taken.has(name));
  if (doubled.length) return { errors: doubled.map((name) => `${name}: ${FROM_SYSTEM}`) };
  const merged = mergeTokens([{ file: "the design system", json: system.tokensJson }, { file: "the kit", json }]);
  const { tokens, ignored, errors } = readTokens(merged.json, { wide: true });
  const colors = own.filter((name) => ["color", "shadow"].includes(tokens.get(name)?.type)).map((name) => `${name}: colors and shadows belong in the design system`);
  return { tokens, ignored: [...merged.ignored, ...ignored.filter((name) => !system.ignored.includes(name))], errors: [...merged.errors, ...errors, ...colors, ...sameVariables(tokens)] };
}

// Loads a kit and checks all of it. Either every value is there, or `kit` is null
// and `errors` names each field: nothing is ever filled in silently.
export async function loadKit(kitDir, projectDir) {
  const errors = [];
  const fail = (field, message) => void errors.push({ field, message });
  const dir = resolve(kitDir);

  const manifest = join(dir, "kit.json");
  if (!existsSync(manifest)) return { kit: null, errors: [{ field: "kit.json", message: `not found in ${dir}` }] };
  let json;
  try {
    json = JSON.parse(readFileSync(manifest, "utf8"));
  } catch (error) {
    return { kit: null, errors: [{ field: "kit.json", message: error.message }] };
  }
  if (!isObject(json)) return { kit: null, errors: [{ field: "kit.json", message: "must be an object" }] };
  const root = realpathSync(projectDir);

  const { file, folder } = pathTools(dir, root, fail);
  const { entries, isGroup } = checks(fail);
  const positive = (field, value) => (typeof value === "number" && value > 0 ? value : fail(field, "a number above 0 is required"));

  if (json.schema !== 1) fail("schema", "must be 1");
  if (!isText(json.version)) fail("version", "a version such as 1.0.0 is required");
  if (["frames", "graphics", "documents"].every((part) => json[part] === undefined)) fail("frames", "a kit needs at least one of frames, graphics and documents");
  const margin = json.frames && positive("margin", json.margin);
  const minDistance = positive("minDistance", json.minDistance);

  let system = null;
  if (json.system !== undefined) {
    for (const field of SHARED) if (json[field] !== undefined) fail(field, FROM_SYSTEM);
    const index = file("system", json.system, [".json"]);
    const loaded = index && (await loadSystem(index, projectDir));
    loaded?.errors.forEach(({ field, message }) => fail(`system: ${field}`, message));
    if (!loaded?.system) return { kit: null, errors }; // Everything below would only miss what the system holds.
    system = loaded.system;
  }

  const warnings = [];
  let tokens = system && json.tokens === undefined ? system.tokens : null;
  const tokenFile = !tokens && file("tokens", json.tokens, [".json"]);
  if (tokenFile) {
    try {
      const content = JSON.parse(readFileSync(tokenFile, "utf8"));
      const result = system ? addTokens(system, content) : readTokens(content);
      if (result.errors.length) result.errors.forEach((message) => fail("tokens", message));
      else tokens = result.tokens;
      if (system && result.ignored?.length) warnings.push({ field: "tokens", detail: `These are not used: ${result.ignored.join(", ")}` });
    } catch (error) {
      fail("tokens", error.message);
    }
  }

  // The CSS value of a color token, given as a reference.
  const color = (field, value) => {
    const path = typeof value === "string" && value.match(/^\{([^{}]+)\}$/)?.[1];
    if (value === undefined) fail(field, "a color is required");
    else if (!path) fail(field, `must refer to a token such as "{color.name}", not "${value}"`);
    else if (tokens && tokens.get(path)?.type !== "color") fail(field, `"${path}" is not a color token`);
    else return tokens?.get(path).css;
  };

  const tools = { fail, file, folder };
  const fonts = system ? system.fonts : readFonts(json, tools);
  const logos = system ? system.logos : readLogos(json, tools);
  const { iconsDir, iconTags } = system ?? readIcons(json, tools);
  const namedLogos = system ? logos : (json.logos ?? {}); // Also those with an error, which is named already.

  const frames = {};
  for (const [id, frame] of json.frames === undefined ? [] : entries("frames", json.frames)) {
    const at = `frames.${id}`;
    if (!isGroup(at, frame)) continue;
    if (!NAME.test(id)) fail(at, "names use lowercase letters, digits and hyphens");
    if (!FRAME_ROLES.includes(frame.role)) fail(`${at}.role`, "must be bold or quiet");
    const steps = frame.titleSteps;
    if (!Array.isArray(steps) || !steps.length || steps.some((s, i) => typeof s !== "number" || s < MIN_TYPE || (i && s >= steps[i - 1])))
      fail(`${at}.titleSteps`, `sizes in px from large to small are required, none below ${MIN_TYPE}`);
    const [htmlFile, cssFile] = [file(`${at}.html`, frame.html, [".html"]), file(`${at}.css`, frame.css, [".css"])];
    const html = htmlFile && readFileSync(htmlFile, "utf8");
    const css = cssFile && readFileSync(cssFile, "utf8");
    if (html) {
      const slots = [...html.matchAll(/data-slot="([^"]*)"/g)].map((m) => m[1]);
      const wrong = [...SLOTS.filter((s) => slots.filter((x) => x === s).length !== 1), ...slots.filter((s) => !SLOTS.includes(s))];
      if (wrong.length) fail(`${at}.html`, `each slot is needed exactly once, check: ${wrong.join(", ")}`);
      for (const [, logo] of html.matchAll(/data-logo="([^"]*)"/g)) if (!Object.hasOwn(namedLogos, logo)) fail(`${at}.html`, `logo "${logo}" is not in logos`);
      if (htmlColor(html)) fail(`${at}.html`, `use a role instead of the color ${htmlColor(html)}`);
    }
    if (css && !/:scope\b[^{}]*\{/.test(css)) fail(`${at}.css`, "a :scope rule is needed for the page's background, text color and font");
    if (css && cssColor(css)) fail(`${at}.css`, `use a role instead of the color ${cssColor(css)}`);
    frames[id] = { role: frame.role, titleSteps: steps, html, css };
  }

  const fontFamilies = fonts.map((f) => f.family);
  const { graphics, palettes } = readGraphics(json, { fail, file, color, svgColor: htmlColor, fontFamilies });
  const fallbackFonts = system ? system.fallbackFonts : readFallbackFonts(json, fonts, fail);
  const { documents, roles: documentRoles } = readDocuments(json.documents, {
    fail,
    file,
    folder,
    logos,
    worlds: isObject(json.worlds) ? json.worlds : {},
    graphics: graphics ?? (json.graphics === undefined ? null : {}),
    variables: tokens && [...tokens.keys()].map(cssName),
    families: fontFamilies.filter(isText),
  });

  const needed = rolesNeeded({ frameRoles: Object.values(frames).map((f) => f.role), hasGraphics: Boolean(graphics), hasDocuments: Boolean(documents), documentRoles });
  const reasons = { graphic: "is needed for graphics", document: "is needed for documents" };
  const [worlds, worldUse, worldLogos, modes] = [{}, {}, {}, {}];
  for (const [name, world] of entries("worlds", json.worlds)) {
    if (!NAME.test(name)) {
      fail(`worlds.${name}`, "names use lowercase letters, digits and hyphens");
      continue;
    }
    const shared = system && Object.hasOwn(system.worlds, name) ? system.worlds[name] : null;
    if (system && !shared) {
      fail(`worlds.${name}`, "is not one of the worlds of the design system");
      continue;
    }
    if (!isGroup(`worlds.${name}`, world)) continue;
    if (system && world.logos !== undefined) fail(`worlds.${name}.logos`, FROM_SYSTEM);
    else if (!isGroup(`worlds.${name}.logos`, world.logos ?? {})) continue;
    worldUse[name] = world.use ?? shared?.use;
    worldLogos[name] = system ? {} : Object.fromEntries(PARTS.map((part) => [part, world.logos ?? {}]));
    for (const [from, to] of system ? [] : Object.entries(world.logos ?? {}))
      if (![from, to].every((logo) => Object.hasOwn(logos, logo))) fail(`worlds.${name}.logos.${from}`, "both names must be in logos");
    for (const use of Object.keys(needed)) {
      const at = `worlds.${name}.${use}`;
      if (!isObject(world[use])) {
        fail(at, reasons[use] ?? `is needed, because a frame has the role ${use}`);
        continue;
      }
      let [given, own] = [{}, world[use]];
      if (system) {
        const { mode, ...single } = world[use];
        if (!shared.modes.includes(mode)) {
          fail(`${at}.mode`, `must be a mode of this world in the design system: ${shared.modes.join(" or ")}`);
          continue;
        }
        [given, own] = [system.roles[name][mode], single];
        worldLogos[name][use] = shared.logos[mode];
        modes[`${name}.${use}`] = { mode, own: Object.keys(single) };
      }
      const names = [...new Set([...needed[use], ...Object.keys(given), ...Object.keys(own)])];
      const value = (role) => (Object.hasOwn(given, role) && !Object.hasOwn(own, role) ? given[role] : color(`${at}.${role}`, own[role]));
      (worlds[name] ??= {})[use] = Object.fromEntries(names.map((role) => [role, value(role)]));
    }
  }
  if (!isObject(json.worlds) || !Object.hasOwn(json.worlds, json.defaultWorld ?? "")) fail("defaultWorld", "must name one of the worlds");

  if (errors.length) return { kit: null, errors };
  const kit = { dir, root, version: json.version, tokens, tokensCss: tokensToCss(tokens), fonts, logos, iconsDir, worlds, defaultWorld: json.defaultWorld, frames, margin, minDistance, graphics, palettes, fallbackFonts, iconTags, documents, worldUse, worldLogos, system: system && { file: system.file, version: system.version }, warnings: [...warnings, ...colorWarnings({ worlds, palettes, modes })] };
  kit.warnings.push(...missingVariables(kit, json));
  return { kit, errors };
}
