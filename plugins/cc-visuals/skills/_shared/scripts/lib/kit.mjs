import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { readDocuments } from "./kit-documents.mjs";
import { colorWarnings, readGraphics } from "./kit-graphics.mjs";
import { cssColor, htmlColor } from "./kit-lint.mjs";
import { cssName, readTokens, tokensToCss } from "./tokens.mjs";

export const MIN_TYPE = 33;
export const SLOTS = ["kicker", "title", "centre", "source", "page"];
const ROLES = ["surface", "text", "muted", "accent", "on-accent", "line"];
const NAME = /^[a-z][a-z0-9-]*$/;
const FRAME_ROLES = ["bold", "quiet"];
const IMAGES = [".svg", ".png", ".jpg", ".jpeg", ".webp"];
const FONTS = [".ttf", ".otf", ".woff", ".woff2"];

export const isInside = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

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

  // Paths start at the kit, or at the file `from` that names them.
  const file = (field, path, extensions, from) => {
    if (!isText(path)) return fail(field, "a file path is required");
    const target = resolve(from ? dirname(from) : dir, path);
    if (!extensions.includes(extname(target).toLowerCase())) return fail(field, `"${path}" must be one of ${extensions.join(", ")}`);
    if (!existsSync(target) || !statSync(target).isFile()) return fail(field, `"${path}" does not exist`);
    if (!isInside(root, realpathSync(target))) return fail(field, `"${path}" is outside the project`);
    return target;
  };
  const folder = (field, path) => {
    const target = isText(path) ? resolve(dir, path) : null;
    return target && existsSync(target) && statSync(target).isDirectory() && isInside(root, realpathSync(target)) ? target : fail(field, "a folder inside the project is required");
  };
  const positive = (field, value) => (typeof value === "number" && value > 0 ? value : fail(field, "a number above 0 is required"));
  const entries = (field, value) => {
    if (isObject(value) && Object.keys(value).length) return Object.entries(value);
    fail(field, "at least one entry is required");
    return [];
  };
  const isGroup = (field, value) => isObject(value) || fail(field, "must be an object");

  if (json.schema !== 1) fail("schema", "must be 1");
  if (!isText(json.version)) fail("version", "a version such as 1.0.0 is required");
  if (["frames", "graphics", "documents"].every((part) => json[part] === undefined)) fail("frames", "a kit needs at least one of frames, graphics and documents");
  const margin = json.frames && positive("margin", json.margin);
  const minDistance = positive("minDistance", json.minDistance);

  let tokens = null;
  const tokenFile = file("tokens", json.tokens, [".json"]);
  if (tokenFile) {
    try {
      const result = readTokens(JSON.parse(readFileSync(tokenFile, "utf8")));
      if (result.errors.length) result.errors.forEach((message) => fail("tokens", message));
      else tokens = result.tokens;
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

  const fonts = [];
  if (!Array.isArray(json.fonts) || !json.fonts.length) fail("fonts", "at least one font is required");
  else
    json.fonts.forEach((font, i) => {
      const at = `fonts[${i}]`;
      if (!isGroup(at, font)) return;
      if (!isText(font.family)) fail(`${at}.family`, "a family name is required");
      if (!/^\d{1,4}( \d{1,4})?$/.test(font.weight)) fail(`${at}.weight`, 'one weight such as "400" or a range such as "200 800" is required');
      if (!["normal", "italic"].includes(font.style)) fail(`${at}.style`, "must be normal or italic");
      if (!isText(font.license)) fail(`${at}.license`, "note the licence the user stated");
      if (font.installed && font.file) fail(at, "a font is either installed or a file");
      fonts.push({ ...font, weight: String(font.weight), ...(!font.installed && { file: file(`${at}.file`, font.file, FONTS) }) });
    });

  const logos = {};
  for (const [name, logo] of json.logos === undefined ? [] : entries("logos", json.logos)) {
    if (!isGroup(`logos.${name}`, logo)) continue;
    if (!isText(logo.alt)) fail(`logos.${name}.alt`, "an alternative text is required");
    logos[name] = { alt: logo.alt, file: file(`logos.${name}.file`, logo.file, IMAGES) };
  }

  let iconsDir;
  if (json.icons) {
    iconsDir = folder("icons.dir", json.icons.dir);
    if (!isText(json.icons.license)) fail("icons.license", "note the licence the user stated");
  }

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
      for (const [, logo] of html.matchAll(/data-logo="([^"]*)"/g)) if (!Object.hasOwn(json.logos ?? {}, logo)) fail(`${at}.html`, `logo "${logo}" is not in logos`);
      if (htmlColor(html)) fail(`${at}.html`, `use a role instead of the color ${htmlColor(html)}`);
    }
    if (css && !/:scope\b[^{}]*\{/.test(css)) fail(`${at}.css`, "a :scope rule is needed for the page's background, text color and font");
    if (css && cssColor(css)) fail(`${at}.css`, `use a role instead of the color ${cssColor(css)}`);
    frames[id] = { role: frame.role, titleSteps: steps, html, css };
  }

  const fontFamilies = fonts.map((f) => f.family);
  const { graphics, palettes, fallbackFonts, iconTags } = readGraphics(json, { fail, file, color, svgColor: htmlColor, fontFamilies });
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

  const rolesInUse = [...new Set(Object.values(frames).map((f) => f.role))].filter((r) => FRAME_ROLES.includes(r));
  if (graphics) rolesInUse.push("graphic");
  if (documents) rolesInUse.push("document");
  const requiredRoles = { graphic: [...ROLES, "field"], document: [...ROLES, "field", ...documentRoles] };
  const reasons = { graphic: "is needed for graphics", document: "is needed for documents" };
  const [worlds, worldUse, worldLogos] = [{}, {}, {}];
  for (const [name, world] of entries("worlds", json.worlds)) {
    if (!NAME.test(name)) {
      fail(`worlds.${name}`, "names use lowercase letters, digits and hyphens");
      continue;
    }
    if (!isGroup(`worlds.${name}`, world) || !isGroup(`worlds.${name}.logos`, world.logos ?? {})) continue;
    worldUse[name] = world.use;
    worldLogos[name] = world.logos ?? {};
    for (const [from, to] of Object.entries(worldLogos[name]))
      if (![from, to].every((logo) => Object.hasOwn(logos, logo))) fail(`worlds.${name}.logos.${from}`, "both names must be in logos");
    for (const use of rolesInUse) {
      const at = `worlds.${name}.${use}`;
      if (!isObject(world[use])) {
        fail(at, reasons[use] ?? `is needed, because a frame has the role ${use}`);
        continue;
      }
      const names = [...new Set([...(requiredRoles[use] ?? ROLES), ...Object.keys(world[use])])];
      (worlds[name] ??= {})[use] = Object.fromEntries(names.map((role) => [role, color(`${at}.${role}`, world[use][role])]));
    }
  }
  if (!isObject(json.worlds) || !Object.hasOwn(json.worlds, json.defaultWorld ?? "")) fail("defaultWorld", "must name one of the worlds");

  if (errors.length) return { kit: null, errors };
  const kit = { dir, root, version: json.version, tokensCss: tokensToCss(tokens), fonts, logos, iconsDir, worlds, defaultWorld: json.defaultWorld, frames, margin, minDistance, graphics, palettes, fallbackFonts, iconTags, documents, worldUse, worldLogos, warnings: colorWarnings({ worlds, palettes }) };
  return { kit, errors };
}
