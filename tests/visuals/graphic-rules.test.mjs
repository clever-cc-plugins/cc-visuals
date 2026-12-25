import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { graphicRules, graphicWith } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

const text = (x, y, words, attributes = "") => `<text x="${x}" y="${y}" font-size="40" data-fill="text" ${attributes}>${words}</text>`;
const line = (d, attributes = "") => `<path d="${d}" fill="none" stroke-width="4" data-stroke="line" ${attributes}/>`;
const rect = (x, y, width, height, fill, attributes = "") => `<rect x="${x}" y="${y}" width="${width}" height="${height}" data-fill="${fill}" ${attributes}/>`;

const chart = (kind, axis, shapes) => `<g data-chart="${kind}" data-axis="${axis}">${shapes}</g>`;
const bar = (x, y, width, height, value) => rect(x, y, width, height, "accent", value === undefined ? "" : `data-value="${value}"`);
const dot = (x, y, value) => `<circle cx="${x}" cy="${y}" r="12" data-fill="accent" ${value === undefined ? "" : `data-value="${value}"`}/>`;
const labels = (...numbers) => numbers.map((n, i) => text(900, 100 + i * 80, n)).join("");
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join("");
const planMd = "## Facts\n\n| Fact | Source |\n| --- | --- |\n| 42, 21, 30, 10, 20, 1200.5, 12 | a report |\n";

// [label, code, severity, SVG that fires, SVG that passes]
const rules = [
  ["a corner that is not in the kit", "corner-foreign", "block", rect(100, 100, 200, 90, "accent", 'rx="7"'), rect(100, 100, 200, 90, "accent", 'rx="45"')],
  ["a slanted connector", "connector-slanted", "block", line("M100 100L400 200", 'data-connector=""'), line("M100 100H400V200H500", 'data-connector=""')],
  ["a curved connector", "connector-slanted", "block", line("M100 100C200 100 200 300 400 300", 'data-connector=""'), line("M100 100L400 200")],
  ["a bar without a value", "chart-value-missing", "block", chart("bars", "x", bar(100, 100, 400, 40, 42) + bar(100, 200, 200, 40)) + labels(42), chart("bars", "x", bar(100, 100, 400, 40, 42) + line("M100 80V300")) + labels(42)],
  ["a value that is no number", "chart-value-missing", "block", chart("bars", "x", bar(100, 100, 400, 40, "42 %")) + labels(42), chart("bars", "x", bar(100, 100, 400, 40, "42")) + labels(42)],
  ["a bar of the wrong length", "chart-mismatch", "block", chart("bars", "x", bar(100, 100, 400, 40, 42) + bar(100, 200, 220, 40, 21)) + labels(42, 21), chart("bars", "x", bar(100, 100, 400, 40, 42) + bar(100, 200, 200, 40, 21)) + labels(42, 21)],
  ["bars that do not start together", "chart-baseline", "block", chart("bars", "y", bar(100, 100, 40, 400, 42) + bar(200, 200, 40, 200, 21)) + labels(42, 21), chart("bars", "y", bar(100, 100, 40, 400, 42) + bar(200, 300, 40, 200, 21)) + labels(42, 21)],
  ["a negative bar on the wrong side", "chart-baseline", "block", chart("bars", "x", bar(400, 100, 420, 40, 42) + bar(400, 200, 120, 40, -12)) + labels(42, "−12"), chart("bars", "x", bar(400, 100, 420, 40, 42) + bar(280, 200, 120, 40, -12)) + labels(42, "−12")],
  ["stacked parts with a gap", "chart-baseline", "block", chart("stacked", "x", bar(100, 100, 300, 40, 30) + bar(410, 100, 100, 40, 10)) + labels(30, 10), chart("stacked", "x", bar(100, 100, 300, 40, 30) + bar(400, 100, 100, 40, 10) + bar(100, 200, 200, 40, 20)) + labels(30, 10, 20)],
  ["a point off the scale", "chart-mismatch", "block", chart("points", "y", dot(100, 400, 10) + dot(200, 260, 20) + dot(300, 200, 30)) + labels(10, 20, 30), chart("points", "y", dot(100, 400, 10) + dot(200, 300, 20) + dot(300, 200, 30)) + labels(10, 20, 30)],
  ["points that are higher for less", "chart-mismatch", "block", chart("points", "y", dot(100, 200, 10) + dot(200, 300, 20) + dot(300, 400, 30)) + labels(10, 20, 30), chart("points", "y", dot(100, 200, 10) + dot(200, 300, 20) + dot(300, 400, 30)).replace("<g ", '<g data-reversed="" ') + labels(10, 20, 30)],
  ["points that are further right for less", "chart-mismatch", "block", chart("points", "x", dot(400, 100, 10) + dot(200, 200, 30)) + labels(10, 30), chart("points", "x", dot(200, 100, 10) + dot(400, 200, 30)) + labels(10, 30)],
  ["a negative bar labelled as positive", "chart-label", "block", chart("bars", "x", bar(400, 100, 420, 40, 42) + bar(280, 200, 120, 40, -12)) + labels(42, 12), chart("bars", "x", bar(400, 100, 420, 40, 42) + bar(280, 200, 120, 40, -12)) + labels(42, "-12 %")],
  ["an area of the wrong size", "chart-mismatch", "block", chart("areas", "", bar(100, 100, 200, 200, 42) + bar(400, 100, 100, 100, 21)) + labels(42, 21), chart("areas", "", bar(100, 100, 200, 210, 42) + bar(400, 100, 100, 210, 21)) + labels(42, 21)],
  ["a bar without a label", "chart-label", "block", chart("bars", "x", bar(100, 100, 400, 40, 42) + bar(100, 200, 200, 40, 21)) + labels(42), chart("bars", "x", bar(100, 100, 400, 40, 42)) + labels(42)],
  ["a number from nowhere", "number-unsourced", "block", text(100, 200, "999 boats"), text(100, 200, "42 boats")],
  ["too many items", "many-items", "warn", many(10, (i) => text(100, 60 + i * 55, "Item", 'data-item=""')), many(9, (i) => text(100, 60 + i * 55, "Item", 'data-item=""'))],
  ["too many connectors", "many-connectors", "warn", many(13, (i) => line(`M100 ${60 + i * 30}H300`, 'data-connector=""')), many(12, (i) => line(`M100 ${60 + i * 30}H300`, 'data-connector=""'))],
  ["too many bars", "many-bars", "warn", chart("bars", "x", many(9, (i) => bar(100, 60 + i * 50, 200, 30, 42))) + labels(42), chart("bars", "x", many(8, (i) => bar(100, 60 + i * 50, 200, 30, 42))) + labels(42)],
  ["too many accents", "many-accents", "warn", many(3, (i) => rect(100, 60 + i * 100, 90, 60, "accent")), many(2, (i) => rect(100, 60 + i * 100, 90, 60, "accent"))],
];

describe("rules for graphics", { concurrency: 4 }, () => {
  const check = async (content, input) => (await graphicRules(browser, "harbor", graphicWith("harbor", content), { planMd, ...input })).map((f) => [f.code, f.severity]);
  for (const [label, code, severity, fires, passes] of rules)
    test(label, async () => {
      const [bad, good] = await Promise.all([check(fires), check(passes)]);
      assert.deepEqual([...new Set(bad.map(String))], [`${code},${severity}`]);
      assert.deepEqual(good, []);
    });

  test("a kit with free connectors allows slanted ones", async () => assert.deepEqual(await graphicRules(browser, "orchard", graphicWith("orchard", line("M100 100L400 200", 'data-connector=""'))), []));

  test("only what is drawn labels a chart", async () => {
    const bars = chart("bars", "x", bar(100, 100, 400, 40, 42));
    for (const hidden of [`<defs>${labels(42)}</defs>`, `<g visibility="hidden">${labels(42)}</g>`, `<g opacity="0">${labels(42)}</g>`]) assert.deepEqual(await check(bars + hidden), [["chart-label", "block"]], hidden);
    const titled = graphicWith("harbor", bars).replace("<title>Title<", "<title>42 boats<");
    assert.deepEqual((await graphicRules(browser, "harbor", titled, { planMd })).map((f) => f.code), ["chart-label"]);
  });

  test("areas count as they are drawn, also triangles and shapes with a hole", async () => {
    const shapes = (path, value) => `${bar(400, 100, 200, 200, 42)}<path d="${path}" data-fill="accent" fill-rule="evenodd" data-value="${value}"/>`;
    const areas = async (path, value) => check(chart("areas", "", shapes(path, value)) + labels(42, value));
    assert.deepEqual(await areas("M100 100H300L100 300Z", 21), []);
    assert.deepEqual(await areas("M100 100H300L100 300Z", 42), [["chart-mismatch", "block"]]);
    assert.deepEqual(await areas("M100 100H300V300H100ZM100 100H200V300H100Z", 21), []);
    assert.deepEqual(await check(chart("areas", "", `${bar(400, 100, 200, 200, 42)}<polygon points="100,100 300,100 100,300" data-fill="accent" data-value="21"/>`) + labels(42, 21)), []);
  });

  test("a notation may draw what the kit does not", async () => {
    const drawing = rect(100, 100, 200, 90, "accent", 'rx="7"') + line("M100 300L400 400", 'data-connector=""');
    assert.deepEqual(await check(`<g data-notation="UML">${drawing}</g>`), []);
    assert.deepEqual(await check(drawing.replaceAll("/>", ' data-notation="UML"/>')), []);
  });

  test("two points and equal values have nothing to compare", async () => {
    assert.deepEqual(await check(chart("points", "y", dot(100, 400, 10) + dot(200, 260, 20)) + labels(10, 20)), []);
    assert.deepEqual(await check(chart("points", "y", dot(100, 400, 10) + dot(200, 400, 10)) + labels(10)), []);
  });

  test("a chart without a kind or an axis is named", async () => {
    assert.deepEqual(await check(chart("pie", "x", bar(100, 100, 400, 40, 42)) + labels(42)), [["graphic-invalid", "block"]]);
    assert.deepEqual(await check(chart("bars", "", bar(100, 100, 400, 40, 42)) + labels(42)), [["graphic-invalid", "block"]]);
  });

  test("title and alternative text are needed", async () => {
    const bare = graphicWith("harbor", text(100, 200, "Boats")).replace("<title>Title</title><desc>Description</desc>", "<title> </title>");
    assert.deepEqual((await graphicRules(browser, "harbor", bare)).map((f) => [f.code, f.severity]), [["title-missing", "block"], ["alt-missing", "block"]]);
  });

  test("a width other than the placement's is a warning", async () => {
    const wide = graphicWith("harbor", text(100, 200, "Boats")).replace("0 0 1200 600", "0 0 1000 600");
    assert.deepEqual((await graphicRules(browser, "harbor", wide)).map((f) => [f.code, f.severity]), [["width-unusual", "warn"]]);
  });

  test("the same form twice is a warning, not for another language or placement", async () => {
    const content = text(100, 200, "Boats");
    const other = { file: "other.svg", form: "Test", language: "en", title: "Other" };
    assert.deepEqual(await check(content, { others: [other] }), [["form-repeated", "warn"]]);
    assert.deepEqual(await check(content, { others: [{ ...other, language: "de" }, { ...other, title: "Title" }, { ...other, form: "bars" }] }), []);
  });
});
