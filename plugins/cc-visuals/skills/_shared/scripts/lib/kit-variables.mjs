// Finds the CSS variables that a file of a kit uses and nobody supplies. The browser says nothing about them: the
// declaration does not apply, and what it should paint is simply not there.

import { readFileSync } from "node:fs";
import { fontVariable } from "./kit-documents.mjs";
import { graphicColors } from "./kit-graphics.mjs";
import { cssName } from "./tokens.mjs";

// Comments and texts in one go, because each can hold the signs of the other. A text that is never closed ends with its line.
export const plainCss = (css) =>
  css.replace(/\/\*.*?(?:\*\/|$)|\\.|"(?:[^"\\\n]|\\.)*(?:"|(?=\n)|\\?$)|'(?:[^'\\\n]|\\.)*(?:'|(?=\n)|\\?$)/gs, (found) => (found[0] === "/" ? " " : found[0] === "\\" ? found : '""'));

// The CSS in the attributes and style elements of HTML or SVG. The text between the tags is none.
export function cssIn(markup) {
  const source = markup.replace(/<!--.*?(?:-->|$)/gs, "");
  const tags = [...source.matchAll(/<[a-z](?:"[^"]*"|'[^']*'|[^'">])*>/gi)].map(([tag]) => tag);
  const attributes = tags.flatMap((tag) => [...tag.matchAll(/=\s*(?:"([^"]*)"|'([^']*)')/g)].map(([, double, single]) => double ?? single));
  return [...attributes, ...[...source.matchAll(/<style\b[^>]*>(.*?)<\/style>/gis)].map(([, css]) => css)].map(plainCss).join("\n");
}

export const definedIn = (css) => [...css.matchAll(/(?<![\w-])(--[^\s:;,(){}]+)\s*:|@property\s+(--[^\s{]+)/g)].map(([, name, property]) => name ?? property);

// The names that `var()` asks for in vain. A fallback counts only when the name before it is missing.
function missingIn(css, known) {
  const missing = new Set();
  const use = /\bvar\(\s*(--[^\s,()]+)\s*(,?)/gi;
  for (let match = use.exec(css); match; match = use.exec(css)) {
    const [, name, comma] = match;
    if (!known.has(name)) {
      if (!comma) missing.add(name);
    } else if (comma)
      for (let depth = 1; depth && use.lastIndex < css.length; use.lastIndex++) depth += { "(": 1, ")": -1 }[css[use.lastIndex]] ?? 0;
  }
  return [...missing];
}

// `json` is the content of kit.json, for the paths as the owner wrote them.
export function missingVariables({ tokens, fonts, worlds, frames, graphics, documents, palettes }, json) {
  const ofTokens = [...tokens.keys()].map(cssName);
  const roles = (names) => names.map((name) => `--role-${name}`);
  const warnings = [];
  // `files` share what they define. `supplied` gives the variables that are there in a world.
  const check = (files, supplied, shared = "") => {
    const own = [shared, ...files.map(({ css }) => css)].flatMap(definedIn);
    const known = Object.keys(worlds).map((world) => [world, new Set([...supplied(world), ...own])]);
    for (const { field, path, css } of files) {
      const lacking = new Map(); // Variable -> the worlds without it.
      for (const [world, names] of known) for (const name of missingIn(css, names)) lacking.set(name, [...(lacking.get(name) ?? []), world]);
      for (const [name, where] of lacking) {
        const place = where.length < known.length ? ` in the color world ${where.join(", ")}` : "";
        warnings.push({ code: "variable-missing", field, detail: `${path} uses ${name}, which nobody supplies${place}. What it should paint or place is missing without an error. Correct the name, supply it, or give var() a fallback.` });
      }
    }
  };

  for (const [id, { role, html, css }] of Object.entries(frames))
    check(
      [
        { field: `frames.${id}.html`, path: json.frames[id].html, css: cssIn(html) },
        { field: `frames.${id}.css`, path: json.frames[id].css, css: plainCss(css) },
      ],
      (world) => [...ofTokens, ...roles(Object.keys(worlds[world][role]))],
    );
  if (graphics?.header) check([{ field: "graphics.header", path: json.graphics.header, css: cssIn(graphics.header.svg) }], (world) => roles(Object.keys(graphicColors({ palettes, worlds }, world))));
  // What the stylesheets of a template use is checked in kit-documents.mjs, where it is an error.
  for (const [name, { css, opening, blocks }] of Object.entries(documents?.templates ?? {})) {
    const [at, given] = [`documents.templates.${name}`, json.documents.templates[name]];
    const parts = [
      { field: `${at}.opening`, path: given.opening, css: cssIn(opening.html) },
      ...Object.entries(blocks).map(([id, { html }]) => ({ field: `${at}.blocks.${id}.html`, path: given.blocks[id].html, css: cssIn(html) })),
    ];
    const stylesheets = css.map((file) => plainCss(readFileSync(file, "utf8"))).join("\n");
    check(parts, (world) => [...ofTokens, ...fonts.map(({ family }) => fontVariable(family)), ...roles(Object.keys(worlds[world].document))], stylesheets);
  }
  return warnings;
}
