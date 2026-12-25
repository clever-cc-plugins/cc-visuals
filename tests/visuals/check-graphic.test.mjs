import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { runChecks } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/checks.mjs";
import { graphicFindings, graphicFixture, graphicFixtures, graphicWith, kitNames, withGraphic } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

const text = (x, y, words, attributes = "") => `<text x="${x}" y="${y}" font-size="40" data-fill="text" ${attributes}>${words}</text>`;
const line = (d, attributes = "") => `<path d="${d}" fill="none" stroke-width="4" data-stroke="line" ${attributes}/>`;
const rect = (x, y, width, height, fill, attributes = "") => `<rect x="${x}" y="${y}" width="${width}" height="${height}" data-fill="${fill}" ${attributes}/>`;
const found = async (kitName, content, options, change) => (await graphicFindings(browser, kitName, graphicWith(kitName, content, options), change)).map((f) => [f.code, f.severity, f.slot ?? f.text]);
const middle = 'text-anchor="middle" data-valign="middle"';

// [label, code, SVG that fires, SVG that passes]
const cases = [
  ["text on a line", "text-too-near", line("M100 190H700") + text(200, 200, "Label"), line("M100 240H700") + text(200, 200, "Label")],
  ["text over the edge of its box", "text-too-near", rect(200, 150, 100, 100, "field") + text(250, 200, "Long label", middle), rect(100, 150, 300, 100, "field") + text(250, 200, "Long label", middle)],
  ["two labels over each other", "text-overlap", text(200, 200, "First") + text(230, 210, "Second"), text(200, 200, "First") + text(200, 260, "Second")],
  ["text over the edge of the drawing", "text-cut", text(1150, 200, "Label"), text(900, 200, "Label")],
  ["a shape without contrast", "contrast-shape", rect(100, 100, 100, 100, "surface", 'stroke-width="4" data-stroke="field"'), rect(100, 100, 100, 100, "surface", 'stroke-width="4" data-stroke="line"')],
  ["weak text", "contrast-text", rect(100, 100, 400, 200, "accent") + text(300, 200, "Label", middle), rect(100, 100, 400, 200, "accent") + text(300, 200, "Label", middle).replace('data-fill="text"', 'data-fill="on-accent"')],
  ["a label behind a shape", "covered", text(300, 200, "Label", middle) + rect(100, 100, 400, 200, "accent"), rect(100, 100, 400, 200, "field") + text(300, 200, "Label", middle)],
  ["a color set by hand", "color-foreign", '<rect x="100" y="100" width="90" height="90" fill="#ff00ff"/>', rect(100, 100, 90, 90, "accent")],
  ["a text in no color of the kit", "color-foreign", '<text x="100" y="200" font-size="40">Label</text>', text(100, 200, "Label")],
  ["a weight the kit does not have", "font-faked", text(100, 200, "Label", 'font-weight="900"'), text(100, 200, "Label", 'font-weight="700"')],
  ["a style the kit does not have", "font-faked", text(100, 200, 'One <tspan font-style="italic">word</tspan>', 'data-width="600"'), text(100, 200, 'One <tspan font-weight="700">word</tspan>', 'data-width="600"')],
  ["a foreign letter", "font-foreign", text(100, 200, "Port 港"), text(100, 200, "Port")],
];

for (const name of kitNames)
  describe(name, { concurrency: 4 }, () => {
    for (const file of graphicFixtures) test(`${file} has no findings`, async () => assert.deepEqual(await graphicFindings(browser, name, graphicFixture(name, file), undefined, { sourceText: "40, 25, 10 and 1.34" }), []));

    for (const [label, code, fires, passes] of cases)
      test(label, async () => {
        const [bad, good] = await Promise.all([found(name, fires), found(name, passes)]);
        assert.deepEqual([...new Set(bad.map((f) => f[0]))].filter((c) => c === code), [code], JSON.stringify(bad));
        assert.deepEqual(good, []);
      });

    test("a label on a patch in the surface color over its connector", async () => {
      const patch = (under) => under + line("M100 200H900") + rect(400, 160, 200, 80, "surface") + text(500, 200, "Label", middle);
      assert.deepEqual(await found(name, patch("")), []);
    });

    test("the same patch on a colored area has edges", async () => {
      const tight = (area) => area + rect(440, 170, 120, 60, "surface") + text(500, 200, "Label", middle);
      assert.deepEqual(await found(name, tight("")), []);
      assert.deepEqual(await found(name, tight(rect(100, 100, 800, 200, "accent"))), [["text-too-near", "block", "text-1"]]);
    });

    test("a line below an opaque shape is not there", async () => {
      assert.deepEqual(await found(name, line("M100 200H900") + rect(100, 100, 800, 200, "field") + text(500, 200, "Label", middle)), []);
      const through = await found(name, line("M100 200H900") + rect(100, 100, 800, 200, "field", 'fill-opacity=".5"') + text(500, 200, "Label", middle));
      assert.ok(through.some(([code]) => code === "text-too-near"));
    });
  });

test("the margin of the kit", async () => {
  const near = text(20, 200, "Label");
  assert.deepEqual(await found("harbor", near), [["text-margin", "block", "text-1"]]);
  assert.deepEqual(await found("orchard", near), []);
});

test("the smallest type follows the strictest placement", async () => {
  // page: 7 pt at 160 mm; margin-note: 7 pt at 55 mm. In a drawing of 1200 units the note asks for 53.9 units.
  const sized = (size, placements) => graphicFindings(browser, "orchard", graphicWith("orchard", text(100, 200, "Label").replace('"40"', `"${size}"`)).replace('data-placements="page"', `data-placements="${placements}"`));
  const codes = async (...args) => (await sized(...args)).map((f) => f.code);
  assert.deepEqual(await codes(54, "page margin-note"), []);
  assert.deepEqual(await codes(48.5, "page margin-note"), ["text-small"]);
  assert.deepEqual(await codes(48.5, "page"), []);
});

test("large text may have less contrast, small text may not", async () => {
  // Shown at 1100 of 1200 units, large begins at 26.2 units, or 20.4 in bold.
  const weak = { json: (k) => (k.worlds.day.graphic.muted = "{color.sand}"), files: { "kit.tokens.json": (s) => s.replace('"mint"', '"sand": { "$value": { "colorSpace": "srgb", "components": [0.549, 0.549, 0.549], "hex": "#8c8c8c" } }, "mint"') } };
  const at = (size, attributes = "") => found("harbor", `<text x="100" y="200" font-size="${size}" data-fill="muted" ${attributes}>Label</text>`, {}, weak);
  assert.deepEqual((await at(30)).map((f) => f[0]), []);
  assert.deepEqual((await at(24)).map((f) => f[0]), ["contrast-text"]);
  assert.deepEqual((await at(24, 'font-weight="700"')).map((f) => f[0]), []);
});

test("type counts as large as it is drawn, also in a drawing inside the drawing", async () => {
  const weak = { json: (k) => (k.worlds.day.graphic.muted = "{color.sand}"), files: { "kit.tokens.json": (s) => s.replace('"mint"', '"sand": { "$value": { "colorSpace": "srgb", "components": [0.549, 0.549, 0.549], "hex": "#8c8c8c" } }, "mint"') } };
  const label = '<text x="100" y="200" font-size="30" data-fill="muted">Label</text>';
  const within = (share) => [`<svg x="60" y="60" width="${1000 * share}" height="${400 * share}" viewBox="0 0 1000 400">${label}</svg>`, `<g transform="scale(${share})">${label}</g>`];
  // At least 15.3 units, and from 26.2 on less contrast is enough.
  for (const [share, codes] of [[1, []], [0.8, ["contrast-text"]], [0.5, ["contrast-text", "text-small"]]])
    for (const content of within(share)) assert.deepEqual((await found("harbor", content, {}, weak)).map((f) => f[0]).sort(), codes, content);
});

test("a color fixed in an icon file is named with the way out", async () => {
  const fixed = { files: { "../brand/icons/leaf.svg": () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#123456" d="M2 2H22V22Z"/></svg>' } };
  const [finding, ...more] = await graphicFindings(browser, "harbor", graphicWith("harbor", '<g data-icon="leaf" data-box="400 300 60" data-color="accent"/>'), fixed);
  assert.deepEqual([finding.code, finding.severity, more], ["color-foreign", "block", []]);
  assert.match(finding.detail, /icon "leaf".*currentColor/);
});

test("a drawing without a ground is named, because an SVG stays transparent there", async () => {
  const codes = async (ground) => (await graphicFindings(browser, "harbor", graphicWith("harbor", text(100, 300, "Label")).replace(/<rect[^>]*>/, ground))).map((f) => [f.code, f.severity]);
  assert.deepEqual(await codes(""), [["ground-missing", "warn"]]);
  assert.deepEqual(await codes(rect(60, 220, 600, 200, "field")), [["ground-missing", "warn"]]);
  assert.deepEqual(await codes(rect(0, 0, 1200, 600, "surface", 'fill-opacity="0.5"')), [["ground-missing", "warn"]]);
  assert.deepEqual(await codes(rect(0, 0, 800, 600, "surface") + rect(800, 0, 400, 600, "surface")), []);
});

test("many shapes are checked together, and each still counts on its own", async () => {
  const pale = 'data-value="1" fill-opacity="0.2"';
  const shapes = Array.from({ length: 300 }, (_, i) => rect(50 + (i % 25) * 44, 50 + Math.floor(i / 25) * 40, 30, 26, "accent", [40, 41, 200].includes(i) ? pale : 'data-value="1"')).join("");
  // A pale shape partly behind a strong one, and a pale one on a strong one.
  const overlapping = rect(700, 540, 60, 40, "accent", pale) + rect(740, 540, 60, 40, "accent") + rect(760, 550, 20, 20, "surface", pale);
  await withGraphic(browser, "harbor", graphicWith("harbor", shapes + overlapping), async (session, _, kit) => {
    let shots = 0;
    const cdp = { send: (method, ...args) => ((shots += method === "Page.captureScreenshot"), session.cdp.send(method, ...args)) };
    await session.page.evaluate(() => {
      const { getScreenCTM } = SVGGraphicsElement.prototype;
      window.places = 0;
      SVGGraphicsElement.prototype.getScreenCTM = function () {
        window.places++;
        return getScreenCTM.call(this);
      };
    });
    const findings = await runChecks({ ...session, cdp }, kit);
    assert.deepEqual(findings.map((f) => [f.code, f.slot]), ["shape-42", "shape-43", "shape-202", "shape-302", "shape-304"].map((slot) => ["contrast-shape", slot]));
    assert.ok(shots <= 12, `${shots} screenshots`);
    const places = await session.page.evaluate(() => window.places);
    assert.ok(places <= 5 * 304, `${places} places read`);
  });
});

test("an opaque patch on a translucent area of the same name has edges", async () => {
  const patch = (share) => rect(100, 100, 800, 300, "field", `fill-opacity="${share}"`) + rect(440, 200, 120, 60, "field") + text(500, 230, "Label", middle);
  assert.deepEqual(await found("harbor", patch(1)), []);
  assert.deepEqual(await found("harbor", patch(0.3)), [["text-too-near", "block", "text-1"]]);
});

test("checking does not change the drawing", async () => {
  await withGraphic(browser, "harbor", graphicFixture("harbor", "steps"), async (session, _, kit) => {
    const markup = () => session.page.evaluate(() => globalThis.ccVisuals.graphic().outerHTML.replaceAll(' style=""', ""));
    const before = await markup();
    await runChecks(session, kit);
    assert.equal(await markup(), before);
  });
});

test("an outline with enough contrast makes a pale shape visible", async () => {
  const box = (stroke) => `<rect x="60" y="60" width="600" height="300" stroke-width="2" data-fill="surface" data-stroke="${stroke}"/>`;
  const contrasts = async (stroke) => (await found("harbor", `<rect x="40" y="40" width="800" height="400" data-fill="field"/>${box(stroke)}`)).map((f) => f[0]);
  assert.deepEqual(await contrasts("line"), []);
  assert.deepEqual(await contrasts("field"), ["contrast-shape"]);
});
