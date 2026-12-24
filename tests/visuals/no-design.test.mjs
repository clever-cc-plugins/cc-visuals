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
