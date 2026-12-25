import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative, resolve } from "node:path";
import { colorWarnings, readGraphics } from "./kit-graphics.mjs";
import { readTokens, tokensToCss } from "./tokens.mjs";

export const MIN_TYPE = 33;
export const SLOTS = ["kicker", "title", "centre", "source", "page"];
const ROLES = ["surface", "text", "muted", "accent", "on-accent", "line"];
const NAME = /^[a-z][a-z0-9-]*$/;
const FRAME_ROLES = ["bold", "quiet"];
const IMAGES = [".svg", ".png", ".jpg", ".jpeg", ".webp"];
const FONTS = [".ttf", ".otf", ".woff", ".woff2"];

const COLOR_VALUE = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(/i;
const COLOR_NAME =
  /\b(?:white|black|red|green|blue|yellow|orange|purple|pink|brown|gr[ae]y|navy|teal|olive|maroon|lime|aqua|cyan|magenta|fuchsia|silver|gold|beige|ivory|coral|salmon|crimson|indigo|violet|turquoise|tomato|khaki)\b/i;

export const isInside = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// Color literals in the declarations of a stylesheet. Selectors are not looked at.
function cssColor(css) {
  for (const [, block] of css.replace(/\/\*.*?\*\//gs, "").matchAll(/\{([^{}]*)\}/g))
    for (const declaration of block.split(";")) {
      const [property, ...rest] = declaration.split(":");
      const value = rest.join(":").replace(/var\([^)]*\)/g, "");
      const hit = value.match(COLOR_VALUE) ?? (/color|background|border|fill|stroke|outline|shadow/.test(property) && value.match(COLOR_NAME));
      if (hit) return hit[0];
    }
  return null;
}

function htmlColor(html) {
  for (const [, name, value] of html.matchAll(/\s(style|fill|stroke|color|bgcolor|stop-color)\s*=\s*["']([^"']*)["']/gi)) {
    const hit = name.toLowerCase() === "style" ? cssColor(`{${value}}`) : (value.match(COLOR_VALUE) ?? value.match(COLOR_NAME))?.[0];
    if (hit) return hit;
  }
  return null;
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

  const file = (field, path, extensions) => {
    if (!isText(path)) return fail(field, "a file path is required");
    const target = resolve(dir, path);
    if (!extensions.includes(extname(target).toLowerCase())) return fail(field, `"${path}" must be one of ${extensions.join(", ")}`);
    if (!existsSync(target) || !statSync(target).isFile()) return fail(field, `"${path}" does not exist`);
    if (!isInside(root, realpathSync(target))) return fail(field, `"${path}" is outside the project`);
    return target;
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
  if (json.frames === undefined && json.graphics === undefined) fail("frames", "a kit needs frames, graphics or both");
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
    iconsDir = isText(json.icons.dir) ? resolve(dir, json.icons.dir) : null;
    if (!iconsDir || !existsSync(iconsDir) || !isInside(root, realpathSync(iconsDir))) fail("icons.dir", "a folder inside the project is required");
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

  const { graphics, palettes, fallbackFonts, iconTags } = readGraphics(json, { fail, file, color, svgColor: htmlColor, fontFamilies: fonts.map((f) => f.family) });

  const rolesInUse = [...new Set(Object.values(frames).map((f) => f.role))].filter((r) => FRAME_ROLES.includes(r));
  if (graphics) rolesInUse.push("graphic");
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
        fail(at, use === "graphic" ? "is needed for graphics" : `is needed, because a frame has the role ${use}`);
        continue;
      }
      const required = use === "graphic" ? [...ROLES, "field"] : ROLES;
      const names = [...new Set([...required, ...Object.keys(world[use])])];
      (worlds[name] ??= {})[use] = Object.fromEntries(names.map((role) => [role, color(`${at}.${role}`, world[use][role])]));
    }
  }
  if (!isObject(json.worlds) || !Object.hasOwn(json.worlds, json.defaultWorld ?? "")) fail("defaultWorld", "must name one of the worlds");

  if (errors.length) return { kit: null, errors };
  const kit = { dir, root, version: json.version, tokensCss: tokensToCss(tokens), fonts, logos, iconsDir, worlds, defaultWorld: json.defaultWorld, frames, margin, minDistance, graphics, palettes, fallbackFonts, iconTags, worldUse, worldLogos, warnings: colorWarnings({ worlds, palettes }) };
  return { kit, errors };
}
