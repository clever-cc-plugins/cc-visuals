import assert from "node:assert/strict";
import { before, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { findingsPerPage } from "./helpers.mjs";

const text = (style, content = "Some words") =>
  `<p style="position:absolute;margin:0;left:60px;top:60px;font-size:40px;line-height:48px;color:var(--role-text);${style}">${content}</p>`;
const box = (style, content = "") => `<div style="position:absolute;left:30px;top:30px;width:500px;height:200px;${style}">${content}</div>`;
const shape = (attributes) => `<svg width="300" height="300"><circle cx="150" cy="150" r="100" ${attributes}/></svg>`;

const list = (type) => `<ul style="position:absolute;left:60px;top:60px;margin:0;padding:0;font-size:40px;line-height:48px;color:var(--role-text)"><li style="list-style-type:${type}">Some words</li></ul>`;

// A color close to the surface: visible, but too weak.
const weak = "color-mix(in srgb, var(--role-surface) 80%, var(--role-text))";

const cases = {
  "a glyph the font does not have": ["font-foreign", text("", "from here → there"), text("", "from here to there")],
  "another font family": ["font-foreign", text("font-family:serif"), text("font-style:italic")],
  "a color that is not in the kit": ["color-foreign", shape('fill="#ff00ff"'), shape('fill="var(--role-accent)"')],
  "a foreign background": ["color-foreign", box("background:rgb(1,2,3)"), box("background:var(--role-accent)")],
  "black, which has no blue in it": ["color-foreign", box("background:#000"), box("background:rgba(0,0,0,0)")],
  "a foreign gradient": [
    "color-foreign",
    box("background:linear-gradient(red,var(--role-accent))"),
    box("background:linear-gradient(var(--role-line),var(--role-accent))"),
  ],
  "text written by a style": [
    "generated-content",
    `<style>.x::before{content:"→ 43%";font-size:12px}</style>` + text("").replace("<p ", '<p class="x" '),
    `<style>.y::before{font-size:12px}</style>` + text("").replace("<p ", '<p class="y" '),
  ],
  "a box drawn by a style": [
    "generated-content",
    `<style>.z::after{content:"";position:absolute;width:20px;height:20px;background:var(--role-accent)}</style>` + box("").replace("<div ", '<div class="z" '),
    `<style>.w::after{content:"";display:none}</style>` + box("").replace("<div ", '<div class="w" '),
  ],
  "a list marker with text": ["generated-content", list("'→ '"), list("disc")],
  "weak text": ["contrast-text", text(`color:${weak}`), text("")],
  "weak shape": ["contrast-shape", shape(`style="fill:${weak}"`), shape(`data-decor style="fill:${weak}"`)],
  "text behind a shape": [
    "covered",
    text("") + box("background:var(--role-accent)"),
    box("background:var(--role-accent)") + text("color:var(--role-on-accent)"),
  ],
};

const labels = Object.keys(cases);
const inverted = box("background:var(--role-text)", '<p style="margin:70px 60px;font-size:40px;line-height:48px;color:var(--role-surface)">Inverted words</p>');

// Runs against one kit per test file, so that both kits are tested side by side.
export function paintSuite(name) {
  // About 3.5:1 on the kit's surface: enough for large text only.
  const medium = `color-mix(in srgb, var(--role-surface) ${name === "harbor" ? 60 : 55}%, var(--role-text))`;
  const sized = (size) => text(`color:${medium};font-size:${size}px;line-height:1.2`, "Words");
  const extras = { inverted, glyph: text("", "10 µm → 5"), small: sized(40), large: sized(80) };

  let found;
  before(async () => {
    const { browser } = await launch();
    try {
      const htmls = [...labels.flatMap((l) => [cases[l][1], cases[l][2]]), ...Object.values(extras)];
      const results = await findingsPerPage(browser, name, htmls.map((html) => ({ html })));
      found = { fires: (l) => results[labels.indexOf(l) * 2], passes: (l) => results[labels.indexOf(l) * 2 + 1], extra: (l) => results[labels.length * 2 + Object.keys(extras).indexOf(l)] };
    } finally {
      await browser.close();
    }
  });

  for (const [label, [code]] of Object.entries(cases)) {
    test(`fires: ${label}`, () => assert.deepEqual(found.fires(label).filter((f) => f.code === code).map((f) => f.severity), ["block"]));
    test(`passes: ${label}`, () => assert.deepEqual(found.passes(label).filter((f) => f.code === code), []));
  }

  test("text readable only because of the box behind it passes", () => assert.deepEqual(found.extra("inverted"), []));

  test("a missing glyph is named together with its text", () => assert.match(found.extra("glyph").find((f) => f.code === "font-foreign").text, /→/));

  test("large text may have less contrast than small text", () => {
    assert.ok(found.extra("small").some((f) => f.code === "contrast-text"));
    assert.ok(!found.extra("large").some((f) => f.code === "contrast-text"));
  });
}
