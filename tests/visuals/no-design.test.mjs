import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pluginRoot } from "./helpers.mjs";

// The plugin must not contain any project's look: no color values, no font names.
const patterns = {
  "color value": /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(\s*[\d.]/gi,
  "font name": /font-family\s*:(?!\s*(?:var\(|\$\{))[^;"'`]*["']?[\w-]+/gi,
};

function findDesign(text) {
  return Object.entries(patterns).flatMap(([kind, pattern]) => [...text.matchAll(pattern)].map((m) => `${kind}: ${m[0]}`));
}

test("the scan recognizes colors and fonts", () => {
  assert.equal(findDesign("a { color: #1e3a8a }").length, 1);
  assert.equal(findDesign("a { color: rgb(1 2 3) }").length, 1);
  assert.equal(findDesign('a { font-family: "Some Sans", serif }').length, 1);
  assert.deepEqual(findDesign("a { color: var(--role-text); font-family: var(--font-body) }"), []);
});

test("the plugin contains no design", () => {
  const root = join(pluginRoot, "skills");
  const files = readdirSync(root, { recursive: true }).filter((f) => /\.(mjs|md|html|css|json)$/.test(f));
  assert.ok(files.length > 3);
  const found = files.flatMap((f) => findDesign(readFileSync(join(root, f), "utf8")).map((hit) => `${f}: ${hit}`));
  assert.deepEqual(found, []);
});

// Which documents exist is a matter of the kit. A name in quotes or in a path of the scripts would build one in.
const types = "almanac|brochure|certificate|contract|cv|essay|exposé|factsheet|flyer|guide|handout|invoice|leaflet|letter|manual|memo|minutes|newsletter|offer|poster|protocol|report|resume|summary|thesis|whitepaper".split("|");
// `popover="manual"` is a value of HTML.
const findTypes = (text) => [...text.replaceAll('"popover", "manual"', "").matchAll(new RegExp(`["'\`/](${types.join("|")})s?(?:["'\`]|\\.html|\\.css)`, "gi"))].map((m) => m[0]);

test("the scripts know no type of document", () => {
  assert.equal(findTypes('if (template === "report") return "documents/letter.html"').length, 2);
  const root = join(pluginRoot, "skills/_shared/scripts");
  const files = readdirSync(root, { recursive: true }).filter((f) => /\.(mjs|py|html|css)$/.test(f));
  assert.ok(files.some((f) => f.endsWith(".py")));
  assert.deepEqual(files.flatMap((f) => findTypes(readFileSync(join(root, f), "utf8")).map((hit) => `${f}: ${hit}`)), []);
});
