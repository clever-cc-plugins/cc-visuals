import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { TAGS, readAxe } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-page.mjs";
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
  const files = Object.fromEntries(readdirSync(join(shared, "scripts/lib")).map((f) => [f, read(join("scripts/lib", f))]));
  const scripts = Object.values(files).join("\n");
  // Codes stand after `code:`, first in a list such as ["code", names, "detail"], or as the first argument of a helper
  // whose first parameter is `code`, some of them as a pair of choices. A helper that calls its first
  // parameter anything else is not seen, so its codes would stay unexplained without a word.
  const helpers = new Set([...scripts.matchAll(/(?:const (\w+) = |function (\w+)|class (\w+)[^{]*\{\s*constructor)\(code\b/g)].map(([, a, b, c]) => a ?? b ?? c));
  for (const name of ["add", "finding", "refuse", "FontError"]) assert.ok(helpers.has(name), name);
  const pattern = new RegExp(`(?:\\bcode: |\\[(?=["\`][a-z-]+["\`], (?:\\w+, ["\`]|"[^"]+", \\[))|\\b(?:${[...helpers].join("|")})\\()(?:\\w+ \\? )?["\`]([a-z-]+)(?:\\$\\{(?:kind|rule)\\})?["\`](?: : "([a-z-]+)")?`, "g");
  const codesIn = (text) => [...new Set([...text.matchAll(pattern)].flatMap(([, a, b]) => [a, b]).filter(Boolean))].filter((code) => code !== "font-name"); // The command turns this one into wrong usage.
  const known = codesIn(scripts).flatMap((code) => (code === "contrast-" ? ["contrast-text", "contrast-shape"] : [code]));
  assert.ok(known.length > 30, known.join(" "));
  const text = read("layout-and-legibility.md") + read("svg-format.md") + read("document-format.md") + read("kit-format.md") + read("web-pages.md") + read("design-system-format.md") + read("import-format.md");
  // The codes of axe-core are explained as one group, `axe-<rule>`.
  const unexplained = (codes, where) => codes.filter((code) => !where.includes(`\`${code === "axe-" ? "axe-<rule>" : code}\``));
  assert.ok(["axe-", "contrast-hover", "contrast-focus", "focus-hidden", "page-unchecked"].every((code) => known.includes(code)), known.join(" "));
  assert.deepEqual(unexplained(known, text), []);
  // Whoever works on a website reads only this one.
  const forWebsites = ["theme.mjs", "generated.mjs", "fonts.mjs", "page-session.mjs", "page-files.mjs", "lint-page.mjs", "check-page.mjs", "check-focus.mjs", "pages.mjs", "page-approval.mjs", "layout.mjs", "look.mjs"].flatMap((f) => codesIn(files[f]));
  assert.deepEqual(unexplained([...forWebsites, "blocked-resource", "font-failed"], read("web-pages.md")), []);
});

// Otherwise a repair could stand there for a rule that no page is ever checked with.
test("every rule of axe-core that is explained is one that blocks", async () => {
  const page = await browser.newPage();
  await page.evaluate(readAxe());
  const rules = await page.evaluate((tags) => globalThis.axe.getRules(tags).map(({ ruleId }) => ruleId), TAGS);
  await page.close();
  const explained = [...read("web-pages.md").matchAll(/`axe-([a-z-]+)`/g)].map(([, rule]) => rule);
  assert.ok(explained.length > 5);
  assert.deepEqual(explained.filter((rule) => !rules.includes(rule)), []);
});
