// The part of a kit that graphics in texts need. All of it is optional.

import { readFileSync } from "node:fs";
import { contrast, distance, over } from "./color.mjs";

const PX_PER_UNIT = { px: 1, mm: 96 / 25.4, pt: 96 / 72 };
const NAME = /^[a-z][a-z0-9-]*$/;
const isText = (v) => typeof v === "string" && v.trim() !== "";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// A length in px, or null.
export function length(value) {
  const match = isText(value) && value.match(/^(\d+(?:\.\d+)?)(px|mm|pt)$/);
  return match && Number(match[1]) > 0 ? Number(match[1]) * PX_PER_UNIT[match[2]] : null;
}

function readPlacements(json, fail) {
  if (!isObject(json) || !Object.keys(json).length) return fail("graphics.placements", "at least one entry is required");
  const placements = {};
  for (const [name, placement] of Object.entries(json)) {
    const at = `graphics.placements.${name}`;
    if (!isObject(placement)) {
      fail(at, "must be an object");
      continue;
    }
    const { kind, width, shownAt, minType } = placement;
    if (!NAME.test(name)) fail(at, "names use lowercase letters, digits and hyphens");
    if (!["website", "document"].includes(kind)) fail(`${at}.kind`, "must be website or document");
    if (!(typeof width === "number" && width > 0)) fail(`${at}.width`, "a number above 0 is required");
    placements[name] = { kind, width, shownAt: length(shownAt), minType: length(minType) };
    for (const field of ["shownAt", "minType"]) if (!placements[name][field]) fail(`${at}.${field}`, 'a length such as "1100px", "160mm" or "7pt" is required');
  }
  return placements;
}

function readHeader(path, { fail, file, svgColor }) {
  const at = "graphics.header";
  const target = file(at, path, [".svg"]);
  if (!target) return null;
  const svg = readFileSync(target, "utf8");
  const height = Number(svg.match(/<svg\b[^>]*\bviewBox="0 0 [\d.]+ ([\d.]+)"/)?.[1]);
  if (!height) return fail(at, 'the drawing needs a viewBox that starts at "0 0"');
  if (!/<text\b[^>]*\bdata-slot="title"/.test(svg)) return fail(at, 'a text with data-slot="title" is required');
  if (svgColor(svg)) return fail(at, `use data-fill or data-stroke with a role instead of the color ${svgColor(svg)}`);
  return { svg, height };
}

function readSettings(json, tools) {
  const { fail, fontFamilies } = tools;
  if (!isObject(json)) return fail("graphics", "must be an object");
  if (fontFamilies.length && !fontFamilies.includes(json.font)) fail("graphics.font", "must name a family from fonts");
  const placements = readPlacements(json.placements, fail);
  if (!["inside", "caption"].includes(json.title)) fail("graphics.title", "must be inside or caption");
  const header = json.title === "inside" ? readHeader(json.header, tools) : null;
  if (!(typeof json.margin === "number" && json.margin >= 0)) fail("graphics.margin", "a number from 0 is required");
  const isCorner = (c) => c === "round" || (typeof c === "number" && c >= 0);
  if (!Array.isArray(json.corners) || !json.corners.length || !json.corners.every(isCorner)) fail("graphics.corners", 'a list of radii is required, "round" for half of the shorter side');
  if (!["right-angled", "free"].includes(json.connectors)) fail("graphics.connectors", "must be right-angled or free");
  const { font, title, margin, corners, connectors } = json;
  return { font, placements, title, header, margin, corners, connectors };
}

function readPalettes(json, { fail, color }) {
  const palettes = {};
  for (const [field, value] of [["palettes", json], ["palettes.status", json?.status ?? {}]]) if (!isObject(value)) return fail(field, "must be an object");
  for (const kind of ["categories", "steps"]) {
    if (json[kind] === undefined) continue;
    if (!Array.isArray(json[kind]) || !json[kind].length) fail(`palettes.${kind}`, "a list of color tokens is required");
    else palettes[kind] = json[kind].map((value, i) => color(`palettes.${kind}[${i}]`, value));
  }
  for (const [name, status] of Object.entries(json.status ?? {}))
    (palettes.status ??= {})[name] = Object.fromEntries(["area", "line", "text"].map((part) => [part, color(`palettes.status.${name}.${part}`, status?.[part])]));
  return palettes;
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

// `tools` come from loadKit: fail, file, color(field, reference), svgColor(source), fontFamilies.
export function readGraphics(json, tools) {
  const graphics = json.graphics === undefined ? null : readSettings(json.graphics, tools);
  const palettes = readPalettes(json.palettes ?? {}, tools);
  const fallbackFonts = json.fallbackFonts ?? [];
  if (!Array.isArray(fallbackFonts)) tools.fail("fallbackFonts", "a list of families from fonts is required");
  else fallbackFonts.forEach((family, i) => tools.fontFamilies.includes(family) || tools.fail(`fallbackFonts[${i}]`, "must name a family from fonts"));
  const iconTags = json.icons?.tags === undefined ? null : readTags(json.icons.tags, tools);
  return { graphics, palettes, fallbackFonts, iconTags };
}

// Every color a graphic may name in this world. A role of the world wins over a palette entry of the same name.
export function graphicColors({ palettes, worlds }, world) {
  const numbered = (kind, name) => (palettes[kind] ?? []).map((color, i) => [`${name}-${i + 1}`, color]);
  const status = Object.entries(palettes.status ?? {}).flatMap(([name, parts]) => Object.entries(parts).map(([part, color]) => [`status-${name}-${part}`, color]));
  return { ...Object.fromEntries([...numbered("categories", "category"), ...numbered("steps", "step"), ...status]), ...worlds[world].graphic };
}

const TEXT = 4.5;
const SHAPE = 3;
const MIN_DISTANCE = 10;
// [front, back, contrast needed, role to look at first]
const PAIRS = [
  ["text", "surface", TEXT, "text"],
  ["muted", "surface", TEXT, "muted"],
  ["accent", "surface", TEXT, "accent"],
  ["on-accent", "accent", TEXT, "on-accent"],
  ["line", "surface", SHAPE, "line"],
  ["text", "field", TEXT, "field"],
];

// Weak spots in the colors. They are the owner's decision, so they never make a kit invalid.
export function colorWarnings({ worlds, palettes }) {
  const warnings = [];
  const pair = (field, front, back, needed, names) => {
    const ratio = contrast(over(front, back), back);
    if (ratio < needed) warnings.push({ field, detail: `${names} has a contrast of ${ratio.toFixed(1)}:1, ${needed}:1 is needed to read it well.` });
  };
  for (const [world, uses] of Object.entries(worlds))
    for (const [use, roles] of Object.entries(uses))
      for (const [front, back, needed, role] of PAIRS)
        if (roles[back]) pair(`worlds.${world}.${use}.${role}`, roles[front], over(roles[back], roles.surface), needed, `${front} on ${back}`);
  for (const [name, { area, text }] of Object.entries(palettes.status ?? {})) pair(`palettes.status.${name}.text`, text, area, TEXT, "text on area");
  for (const kind of ["categories", "steps"])
    (palettes[kind] ?? []).slice(1).forEach((color, i) => {
      const closest = Math.min(...[undefined, "protan", "deutan"].map((vision) => distance(palettes[kind][i], color, vision)));
      if (closest < MIN_DISTANCE) warnings.push({ field: `palettes.${kind}[${i + 1}]`, detail: "Hard to tell from the color before it, at least with a color vision deficiency." });
    });
  return warnings;
}

// The smallest type a drawing of this width may have in a placement, in units of the drawing.
export const minTypeIn = ({ minType, shownAt }, width) => (minType / shownAt) * width;

// What someone who draws has to know, in units of the drawing.
export function describeGraphics({ graphics }) {
  if (!graphics) return null;
  const { font, title, header, margin, corners, connectors } = graphics;
  const placements = Object.entries(graphics.placements).map(([name, p]) => [name, { kind: p.kind, width: p.width, minType: Math.ceil(minTypeIn(p, p.width) * 10) / 10 }]);
  return { font, placements: Object.fromEntries(placements), title, headerHeight: header?.height ?? 0, margin, corners, connectors };
}
