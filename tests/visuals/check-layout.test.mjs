import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { brokenFrame, findingsFor, kitNames } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

const text = (style, content = "Some words") => `<p style="position:absolute;margin:0;left:60px;top:60px;font-size:40px;line-height:48px;color:var(--role-text);${style}">${content}</p>`;
const line = (y) =>
  `<svg aria-hidden="true" style="position:absolute;inset:0" width="800" height="560"><path d="M40 ${y}H700" stroke="var(--role-line)" stroke-width="10" fill="none"/></svg>`;
const box = (style, content = "") => `<div style="position:absolute;left:40px;top:40px;width:500px;height:200px;background:var(--role-accent);color:var(--role-on-accent);${style}">${content}</div>`;
const words = (n) => Array.from({ length: n }, () => "word").join(" ");
const items = (n) => Array.from({ length: n }, (_, i) => `<span data-item style="position:absolute;left:60px;top:${60 + i * 70}px;font-size:36px;color:var(--role-text)">Item</span>`).join("");

// [code, severity, centre that fires, centre that passes]; both may be [html, page overrides].
const cases = {
  "text wider than the centre": ["text-cut", "block", text("white-space:nowrap", words(16)), text("width:700px", words(16))],
  "text below the centre": ["text-cut", "block", text("top:900px"), text("top:400px")],
  "text cut by its own box": ["text-cut", "block", text("width:300px;height:48px;overflow:hidden", words(12)), text("width:300px;height:200px;overflow:hidden", words(6))],
  "two texts on top of each other": ["text-overlap", "block", text("") + text("top:75px"), text("") + text("top:120px")],
  "text on a line": ["text-too-near", "block", line(85) + text(""), line(160) + text("")],
  "text at the edge of a box": ["text-too-near", "block", box("", text("left:4px;color:inherit")), box("", text("left:30px;color:inherit"))],
  "small type": ["text-small", "block", text("font-size:32px"), text("font-size:33px")],
  "type made small by scaling": ["text-small", "block", text("transform:scale(.5)"), text("transform:scale(.9)")],
  "text inside an SVG": [
    "svg-text",
    "block",
    '<svg width="300" height="100"><text y="50" font-size="40" fill="var(--role-text)">Label</text></svg>',
    '<svg width="300" height="100"><circle cx="50" cy="50" r="40" fill="var(--role-text)"/></svg>',
  ],
  "a single word on the last line": ["last-line", "warn", text("width:330px", "Boote prüfen, reparieren, Segel trocknen"), text("width:360px", "Boote prüfen, reparieren,<br>Segel trocknen")],
  "too many words on a bold page": ["many-words", "warn", text("width:700px", words(60)), [text("width:700px", words(60)), { role: "quiet" }]],
  "too many elements": ["many-elements", "warn", items(5), items(4)],
};

const pair = (value) => (Array.isArray(value) ? value : [value]);

for (const name of kitNames)
  describe(name, { concurrency: 4 }, () => {
    for (const [label, [code, severity, bad, good]] of Object.entries(cases)) {
      test(`fires: ${label}`, async () => {
        const hits = (await findingsFor(browser, name, ...pair(bad))).filter((f) => f.code === code);
        assert.ok(hits.length > 0, `no ${code}`);
        assert.ok(hits.every((f) => f.severity === severity && f.page === 1 && f.detail));
      });
      test(`passes: ${label}`, async () => {
        const found = await findingsFor(browser, name, ...pair(good));
        assert.deepEqual(found.filter((f) => f.code === code), []);
      });
    }

    test("a label right above and below a connector is normal", async () => {
      const html = line(200) + text("top:133px;font-weight:700;font-size:44px;line-height:52px", "Above the line") + text("top:213px;font-size:38px;line-height:48px", "and below it");
      assert.deepEqual(await findingsFor(browser, name, html), []);
    });

    test("a deliberate touch can be declared and stays visible as a warning", async () => {
      const found = await findingsFor(browser, name, line(85) + text("").replace("<p ", '<p data-near="struck through on purpose" '));
      assert.deepEqual(found.map((f) => [f.code, f.severity]), [["near-exempt", "warn"]]);
      assert.match(found[0].detail, /struck through on purpose/);
    });

    test("a box in the color of its surroundings has no visible edge", async () => {
      assert.deepEqual(await findingsFor(browser, name, box("background:var(--role-surface);color:var(--role-text)", text("left:2px;color:inherit"))), []);
    });
  });

test("text outside the page margin is reported", async () => {
  const found = await brokenFrame(browser, "harbor", "poster", '[data-slot="kicker"] { left: 55px; }');
  assert.deepEqual(found.map((f) => f.code), ["text-margin"]);
});

test("a title just above the edge of a surface is reported", async () => {
  // The title's letters end about 3 px above this band.
  const found = await brokenFrame(browser, "harbor", "poster", ".stripe { left: 0; top: 222px; width: 1080px; height: 200px; }");
  assert.deepEqual([...new Set(found.map((f) => f.code))], ["text-too-near"]);
  assert.equal(found[0].slot, "title");
});
