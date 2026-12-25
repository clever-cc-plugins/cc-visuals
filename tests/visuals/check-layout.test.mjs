import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { brokenFrame, findingsPerPage, kitNames, withPiece } from "./helpers.mjs";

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
  "text at the edge of a black box": ["text-too-near", "block", box("background:#000", text("left:4px")), box("background:transparent", text("left:4px"))],
  "small type": ["text-small", "block", text("font-size:32px"), text("font-size:33px")],
  "type made small by scaling": ["text-small", "block", text("transform:scale(.5)"), text("transform:scale(.9)")],
  "text inside an SVG": [
    "svg-text",
    "block",
    '<svg width="300" height="100"><text y="50" font-size="40" fill="var(--role-text)">Label</text></svg>',
    '<svg width="300" height="100"><circle cx="50" cy="50" r="40" fill="var(--role-text)"/></svg>',
  ],
  "a single word on the last line": ["last-line", "warn", text("width:330px", "Boote prüfen, reparieren, Segel trocknen"), text("width:360px", "Boote prüfen, reparieren,<br>Segel trocknen")],
  "a short label on two lines": ["last-line", "warn", text("width:500px", "gesagt, korrigiert oder<br>vermutet"), text("width:500px", "als Regel<br>ausgesprochen")],
  "a small unit after a large number": [
    "last-line",
    "warn",
    text("width:800px;font-size:200px;line-height:200px", '38 <span style="font-size:60px">Minuten im<br>Hafen</span>'),
    text("width:800px;font-size:200px;line-height:200px", '38 <span style="font-size:60px">Minuten</span>'),
  ],
  "too many words on a bold page": ["many-words", "warn", text("width:700px", words(60)), [text("width:700px", words(60)), { role: "quiet" }]],
  "too many elements": ["many-elements", "warn", items(5), items(4)],
};

const labels = Object.keys(cases);
const page = (value) => (Array.isArray(value) ? { html: value[0], ...value[1] } : { html: value });
const extras = {
  connector: line(200) + text("top:133px;font-weight:700;font-size:44px;line-height:52px", "Above the line") + text("top:213px;font-size:38px;line-height:48px", "and below it"),
  declared: line(85) + text("").replace("<p ", '<p data-near="struck through on purpose" '),
  invisible: box("background:var(--role-surface);color:var(--role-text)", text("left:2px;color:inherit")),
};

for (const name of kitNames)
  describe(name, () => {
    let found;
    before(async () => {
      const pages = [...labels.flatMap((l) => [page(cases[l][2]), page(cases[l][3])]), ...Object.values(extras).map(page)];
      const results = await findingsPerPage(browser, name, pages);
      found = { fires: (l) => results[labels.indexOf(l) * 2], passes: (l) => results[labels.indexOf(l) * 2 + 1], extra: (l) => results[labels.length * 2 + Object.keys(extras).indexOf(l)] };
    });

    for (const [label, [code, severity]] of Object.entries(cases)) {
      test(`fires: ${label}`, () => {
        const hits = found.fires(label).filter((f) => f.code === code);
        assert.ok(hits.length > 0, `no ${code}`);
        assert.ok(hits.every((f) => f.severity === severity && f.detail));
      });
      test(`passes: ${label}`, () => assert.deepEqual(found.passes(label).filter((f) => f.code === code), []));
    }

    test("a label right above and below a connector is normal", () => assert.deepEqual(found.extra("connector"), []));

    test("a deliberate touch can be declared and stays visible as a warning", () => {
      assert.deepEqual(found.extra("declared").map((f) => [f.code, f.severity]), [["near-exempt", "warn"]]);
      assert.match(found.extra("declared")[0].detail, /struck through on purpose/);
    });

    test("a box in the color of its surroundings has no visible edge", () => assert.deepEqual(found.extra("invisible"), []));
  });

test("text outside the page margin is reported", async () => {
  const found = await brokenFrame(browser, "harbor", "poster", '[data-slot="kicker"] { left: 55px; }');
  assert.deepEqual(found.map((f) => f.code), ["text-margin"]);
});

for (const name of kitNames)
  for (const role of ["bold", "quiet"])
    test(`accents on the first line of a title are not cut: ${name}, ${role}`, async () => {
      const titles = ["Über uns", "Ångström", "Élan vital", "Ňu Ấp Ổn"];
      const found = await findingsPerPage(browser, name, titles.map((title) => ({ title, role })));
      assert.deepEqual(found.map((f) => f.filter((x) => ["text-cut", "title-too-long"].includes(x.code))), titles.map(() => []));
    });

test("a title that is cut by its own frame is reported", async () => {
  const found = await brokenFrame(browser, "harbor", "poster", '[data-slot="title"] { overflow: hidden; line-height: .6; }', { title: "Über uns" });
  assert.ok(found.some((f) => f.code === "text-cut"));
});

test("a title may stand at the bottom of its box", async () => {
  const bottom = '[data-slot="title"] { display: flex; align-items: flex-end; }';
  const codes = async (title) => (await brokenFrame(browser, "harbor", "poster", bottom, { title })).map((f) => f.code);
  assert.deepEqual(await codes("Short"), []);
  assert.deepEqual(await codes("Every boat that leaves the harbor needs one more check"), []);
  assert.ok((await codes("Every boat that leaves the harbor needs one more check ".repeat(4).trim())).includes("title-too-long"));
});

test("a title just above the edge of a surface is reported", async () => {
  // The title's letters end about 3 px above this band.
  const found = await brokenFrame(browser, "harbor", "poster", ".stripe { left: 0; top: 222px; width: 1080px; height: 200px; }");
  assert.deepEqual([...new Set(found.map((f) => f.code))], ["text-too-near"]);
  assert.equal(found[0].slot, "title");
});

const dot = (left, top) => `<svg aria-hidden="true" style="position:absolute;left:${left}px;top:${top}px" width="40" height="40"><circle cx="20" cy="20" r="16" fill="var(--role-line)"/></svg>`;

test("scripts without spaces are measured line by line and counted in words", async () => {
  // 20 characters of 40 px in a box of 480 px: 12 on the first line, 8 on the second.
  const boats = text("width:480px", "船が港を出る前に船長が全部の帆を点検する");
  const [beside, on, many, few] = await findingsPerPage(
    browser,
    "harbor",
    [boats + dot(420, 112), boats + dot(300, 112), text("width:720px", "船が港を出る。".repeat(14)), text("width:720px", "船が港を出る。".repeat(9))].map((html) => ({ html })),
    { language: "ja" },
  );
  const codes = (found) => found.map((f) => f.code).filter((c) => c !== "font-foreign");
  assert.deepEqual(codes(beside), []);
  assert.ok(codes(on).includes("text-too-near"));
  assert.deepEqual(codes(many), ["many-words"]);
  assert.deepEqual(codes(few), []);
});

test("a hyphenated word is measured line by line", async () => {
  const word = text("width:330px", "Vier Hausboot&shy;tage");
  const [beside, on] = await findingsPerPage(browser, "harbor", [word + dot(260, 112), word + dot(70, 112)].map((html) => ({ html })), { language: "de" });
  assert.deepEqual(beside.filter((f) => f.code === "text-too-near"), []);
  assert.ok(on.some((f) => f.code === "text-too-near"));
});

test("the page follows the writing direction of its language", async () => {
  const direction = (language) => withPiece(browser, "harbor", { language }, ({ page }) => page.evaluate(() => getComputedStyle(document.querySelector('[data-slot="title"]')).direction));
  assert.deepEqual(await Promise.all(["ar", "he", "az-Arab", "de", "ja"].map(direction)), ["rtl", "rtl", "rtl", "ltr", "ltr"]);
});
