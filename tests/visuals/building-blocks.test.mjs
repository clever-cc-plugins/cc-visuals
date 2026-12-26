import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { findingsPerPage, kitNames, pluginRoot } from "./helpers.mjs";

const shared = join(pluginRoot, "skills/_shared");
const read = (file) => readFileSync(join(shared, file), "utf8");

const blocks = () => [...read("building-blocks.md").matchAll(/^## (.+)$|^```html\n([\s\S]*?)^```$/gm)].reduce((list, [, heading, html]) => (heading ? [...list, { heading }] : [...list.slice(0, -1), { ...list.at(-1), html }]), []).filter((b) => b.html);

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser?.close());

test("there are eight building blocks", () => {
  assert.equal(blocks().length, 8);
});

for (const kit of kitNames)
  test(`every building block passes the checks in ${kit}`, async () => {
    const pages = blocks().flatMap(({ heading, html }) => ["bold", "quiet"].map((role) => ({ html, role, heading })));
    assert.ok(pages.length);
    const findings = (await findingsPerPage(browser, kit, pages)).flatMap((list, i) => list.map((f) => `${pages[i].heading} (${pages[i].role}): ${f.code} ${f.text ?? ""} ${f.detail}`));
    assert.deepEqual(findings, []);
  });

test("every finding code of the tool is explained", () => {
  const scripts = readdirSync(join(shared, "scripts/lib")).map((f) => read(join("scripts/lib", f))).join("\n");
  // Codes stand after `code:` or as the first argument of add() or finding(), some of them as a pair of choices.
  const codes = [...scripts.matchAll(/(?:\bcode: |\badd\(|\bfinding\()(?:\w+ \? )?["`]([a-z-]+)(?:\$\{kind\})?["`](?: : "([a-z-]+)")?/g)].flatMap(([, a, b]) => [a, b]).filter(Boolean);
  const known = [...new Set(codes)].flatMap((code) => (code === "contrast-" ? ["contrast-text", "contrast-shape"] : [code]));
  assert.ok(known.length > 30, known.join(" "));
  const text = read("layout-and-legibility.md") + read("svg-format.md") + read("document-format.md") + read("kit-format.md");
  assert.deepEqual(known.filter((code) => !text.includes(`\`${code}\``)), []);
});
