// Fonts, logos, icons and paths, which a kit and a design system describe in the same way.

import { closeSync, constants, existsSync, fstatSync, openSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, isAbsolute, relative, resolve } from "node:path";

const IMAGES = [".svg", ".png", ".jpg", ".jpeg", ".webp"];
const FONTS = [".ttf", ".otf", ".woff", ".woff2"];

export const isInside = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

export const isText = (v) => typeof v === "string" && v.trim() !== "";
export const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// Reads a file through one handle, so that what was looked at is also what is read. The answer has `data`, or
// `isTooLarge`, or nothing if it is a folder or something else that is no file. A missing file is an error.
export function readRegular(file, mostBytes = Infinity) {
  const handle = openSync(file, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0)); // Or a pipe would wait forever.
  try {
    const info = fstatSync(handle);
    if (!info.isFile()) return {};
    return info.size > mostBytes ? { isTooLarge: true } : { data: readFileSync(handle) };
  } finally {
    closeSync(handle);
  }
}

export const checks = (fail) => ({
  isGroup: (field, value) => isObject(value) || fail(field, "must be an object"),
  entries(field, value) {
    if (isObject(value) && Object.keys(value).length) return Object.entries(value);
    fail(field, "at least one entry is required");
    return [];
  },
});

// Paths start at `dir`, or at the file `from` that names them. `root` is the real path of the project.
export function pathTools(dir, root, fail) {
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
  return { file, folder };
}

// `tools` are { fail, file, folder } here and below.
export function readFonts(json, { fail, file }) {
  const { isGroup } = checks(fail);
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
  return fonts;
}

export function readFallbackFonts(json, fonts, fail) {
  const fallbackFonts = json.fallbackFonts ?? [];
  if (!Array.isArray(fallbackFonts)) fail("fallbackFonts", "a list of families from fonts is required");
  else fallbackFonts.forEach((family, i) => fonts.some((font) => font.family === family) || fail(`fallbackFonts[${i}]`, "must name a family from fonts"));
  return fallbackFonts;
}

export function readLogos(json, { fail, file }) {
  const { entries, isGroup } = checks(fail);
  const logos = {};
  for (const [name, logo] of json.logos === undefined ? [] : entries("logos", json.logos)) {
    if (!isGroup(`logos.${name}`, logo)) continue;
    if (!isText(logo.alt)) fail(`logos.${name}.alt`, "an alternative text is required");
    logos[name] = { alt: logo.alt, file: file(`logos.${name}.file`, logo.file, IMAGES) };
  }
  return logos;
}

function readTags(path, { fail, file }) {
  const target = file("icons.tags", path, [".json"]);
  if (!target) return null;
  try {
    const tags = JSON.parse(readFileSync(target, "utf8"));
    if (isObject(tags) && Object.values(tags).every((words) => Array.isArray(words) && words.every(isText))) return tags;
    fail("icons.tags", "must give a list of words for each icon name");
  } catch (error) {
    fail("icons.tags", error.message);
  }
  return null;
}

export function readIcons(json, tools) {
  let iconsDir;
  if (json.icons) {
    iconsDir = tools.folder("icons.dir", json.icons.dir);
    if (!isText(json.icons.license)) tools.fail("icons.license", "note the licence the user stated");
  }
  return { iconsDir, iconTags: json.icons?.tags === undefined ? null : readTags(json.icons.tags, tools) };
}
