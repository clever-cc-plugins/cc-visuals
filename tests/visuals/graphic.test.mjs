import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { lintGraphic, needsPicture } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/graphic.mjs";
import { openIsolated } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/session.mjs";
import { graphicFixture, graphicFixtures, graphicWith, kitNames, withGraphic } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

const set = (kitName, source, change) => withGraphic(browser, kitName, source, (_, result) => result, change);
const setText = (text, options, change) => set("harbor", graphicWith("harbor", text, options), change);
const codes = (findings) => findings.map((f) => [f.code, f.severity, f.text]);
const lines = (source) => [...source.matchAll(/<tspan[^>]*data-line=""[^>]*>([^<]*)/g)].map(([, words]) => words);
const text = (content, attributes = "") => `<text x="300" y="200" font-size="30" ${attributes}>${content}</text>`;
const JAPANESE = "Noto Sans CJK JP";
const withFallback = {
  json: (k) => {
    k.fonts.push({ family: JAPANESE, installed: true, weight: "400 700", style: "normal", license: "OFL-1.1" });
    k.fallbackFonts = [JAPANESE];
  },
};

describe("set", { concurrency: 4 }, () => {
for (const name of kitNames)
  for (const file of graphicFixtures)
    test(`${name}/${file}: is set without findings, and a second call changes nothing`, async () => {
      const first = await set(name, graphicFixture(name, file));
      assert.deepEqual(first.findings, []);
      assert.match(first.source, /data-line=""/);
      const second = await set(name, first.source);
      assert.equal(second.source, first.source);
    });

test("a text without data-width keeps its lines", async () => {
  const own = '<text x="300" y="200" font-size="30"><tspan x="300" y="200">One</tspan><tspan x="300" y="260">Two</tspan></text>';
  assert.ok((await setText(own)).source.includes(own));
});

test("a raised letter keeps its height, in any unit", async () => {
  const raised = (dy, attributes) => setText(text(`20 m<tspan dy="${dy}" font-size="20">2</tspan>`, attributes));
  for (const attributes of ["", 'data-width="600"', 'text-anchor="middle"']) {
    for (const dy of ["-0.4em", "-8", "-8px"]) {
      const { source, findings } = await raised(dy, attributes);
      assert.deepEqual(findings, []);
      await withGraphic(browser, "harbor", source, async ({ page }) => {
        const [base, high] = await page.locator("text").evaluate((el) => [0, el.getNumberOfChars() - 1].map((i) => el.getStartPositionOfChar(i).y));
        assert.ok(Math.abs(high - base + 8) < 0.01, `${attributes} ${dy}: ${high - base}`);
      });
      assert.equal((await set("harbor", source)).source, source);
    }
  }
});

test("a text that needs no help is left alone", async () => {
  const own = '<text x="300" y="200" font-size="30">20 m<!-- square --><tspan id="two" dx="3" font-size="20">2</tspan></text>';
  assert.ok((await setText(own)).source.includes(own));
});

test("letters moved sideways are named where the tool writes the lines", async () => {
  assert.deepEqual(codes((await setText(text('20 m<tspan dx="3">2</tspan>', 'data-width="600"'))).findings), [["graphic-invalid", "block", "dx"]]);
});

test("a wrong value in a help attribute is named, and the text stays as it was", async () => {
  for (const [name, value, allowed] of [["data-width", "320px", /number/], ["data-width", "0", /number/], ["data-line-height", "1,4", /1\.25/], ["data-line-height", "0.4", /1\.25/], ["data-valign", "center", /middle/]]) {
    const { source, findings } = await setText(text("Haul the boat out", `${name}="${value}"`));
    assert.deepEqual(codes(findings), [["graphic-invalid", "block", value]]);
    assert.match(findings[0].detail, new RegExp(name));
    assert.match(findings[0].detail, allowed);
    assert.ok(source.includes(">Haul the boat out</text>"));
  }
});

test("special characters and comments survive two calls", async () => {
  const words = 'R&amp;D &lt; "Über" &gt; it\'s';
  const once = await setText(`<!-- keep < me -->${text(words, 'data-width="900"')}`);
  const twice = await set("harbor", once.source);
  assert.equal(twice.source, once.source);
  assert.ok(twice.source.includes(words) && twice.source.includes("<!-- keep < me -->"));
});

test("a comment inside a text stays when the tool writes its lines", async () => {
  const once = await setText(text('Haul <!-- from the lake --><tspan font-weight="700">the boat<!-- or two --></tspan> out', 'data-width="300"'));
  assert.match(once.source, /<!-- from the lake --><!-- or two --><tspan/);
  assert.equal((await set("harbor", once.source)).source, once.source);
});

test("a centred line with a fallback run gets one start per run", async () => {
  const { source, findings } = await setText(text("Port 港 and more", 'text-anchor="middle" data-width="900"'), {}, withFallback);
  assert.deepEqual(findings, []);
  const runs = [...source.matchAll(/<tspan([^>]*)>([^<]*)/g)];
  assert.deepEqual(runs.map((r) => r[2]), ["Port ", "港 ", "and more"]);
  for (const [, attributes] of runs) assert.match(attributes, /(?=.*\bx=)(?=.*\by=)/);
  assert.match(runs[1][1], /font-family="Noto Sans CJK JP"/);
  assert.equal((await set("harbor", source, withFallback)).source, source);
});

test("a line with several parts is written so that drawing programs draw it in the same place", async () => {
  // Inkscape takes the alignment of a whole text from its first line, and drops spaces between two parts without places.
  for (const attributes of ['data-width="900"', ""]) {
    const { source } = await setText(text('A <tspan font-weight="700">picture </tspan><tspan font-size="24">explains</tspan> it', attributes));
    const parts = [...source.matchAll(/<tspan([^>]*)>/g)].map((match) => match[1]);
    assert.equal(parts.length, 4);
    for (const part of parts) assert.match(part, /(?=.* x=)(?=.* y=)/);
  }
  const words = 'Which passage does a <tspan font-weight="700">picture</tspan><tspan> explain</tspan> better than words?';
  for (const [anchor, centre] of [["middle", 0.5], ["end", 1]]) {
    const { source } = await setText(text(words, `text-anchor="${anchor}" data-width="300"`));
    assert.ok(lines(source).length > 2);
    assert.match(source, new RegExp(`<text[^>]* text-anchor="start"[^>]* data-anchor="${anchor}"`));
    assert.doesNotMatch(source, /<tspan[^>]*text-anchor/);
    assert.doesNotMatch(source, /<tspan[^>]*> /);
    await withGraphic(browser, "harbor", source, async ({ page }, again) => {
      assert.equal(again.source, source);
      const places = await page.locator("text").evaluate((el) => {
        const found = {};
        for (const span of el.children) {
          const { x, y } = span.getStartPositionOfChar(0);
          const end = x + span.getSubStringLength(0, span.textContent.trimEnd().length);
          found[y] = [Math.min(x, found[y]?.[0] ?? x), end];
        }
        return Object.values(found);
      });
      for (const [start, end] of places) assert.ok(Math.abs(start + (end - start) * centre - 300) < 0.5, `${start} to ${end}`);
    });
    const plain = (await set("harbor", source.replace(/(<text[^>]*>).*?<\/text>/, "$1Boats</text>"))).source;
    assert.match(plain, new RegExp(`<text[^>]* text-anchor="${anchor}"`));
    assert.doesNotMatch(plain, /data-anchor/);
  }
});

test("a bold word stays bold after breaking again at another width", async () => {
  const content = 'Boats rest on <tspan font-weight="700">wooden blocks and stands</tspan> all winter';
  const { source } = await setText(text(content, 'text-anchor="middle" data-width="260"'));
  const wide = (await set("harbor", source.replace('data-width="260"', 'data-width="1000"'))).source;
  assert.equal(lines(source).length > 2, true);
  assert.equal(lines(wide).length, 1);
  assert.match(wide, /<tspan[^>]*font-weight="700"[^>]*>wooden blocks and stands ?</);
});

test("a soft hyphen breaks, and joins again when the width grows", async () => {
  const { source, findings } = await setText(text("Hafen\u00ADmeister\u00ADbüro", 'data-width="190"'));
  assert.deepEqual(findings, []);
  assert.equal(lines(source).join("").replaceAll(/[-\u00AD]/g, ""), "Hafenmeisterbüro");
  assert.match(lines(source)[0], /^Hafen.*-$/);
  const wide = (await set("harbor", source.replace('data-width="190"', 'data-width="600"'))).source;
  assert.deepEqual(lines(wide), ["Hafen\u00ADmeister\u00ADbüro"]);
});

test("a written hyphen is a place to break, without a second hyphen", async () => {
  const { source } = await setText(text("Boat-Harbour-Fee", 'data-width="190"'));
  assert.equal(lines(source).join(""), "Boat-Harbour-Fee");
  assert.ok(lines(source).length > 1);
});

test("a non-breaking space does not break", async () => {
  assert.deepEqual(lines((await setText(text("about 40\u00A0m", 'data-width="110"'))).source), ["about", "40\u00A0m"]);
});

test("Japanese breaks without adding spaces", async () => {
  const words = "冬の前に船を陸に上げて修理します";
  const { source, findings } = await setText(text(words, 'data-width="200"'), { lang: "ja" }, withFallback);
  assert.deepEqual(findings, []);
  assert.ok(lines(source).length > 1);
  assert.equal([...source.matchAll(/<tspan[^>]*>([^<]*)/g)].map((m) => m[1]).join(""), words);
  assert.equal((await set("harbor", source, withFallback)).source, source);
});

test("letters with separate marks are stored as one letter", async () => {
  assert.deepEqual(lines((await setText(text("Cafe\u0301", 'data-width="400"'))).source), ["Café"]);
});

test("letters that join or carry marks need a picture in documents", async () => {
  const needs = (words, lang) => withGraphic(browser, "harbor", graphicWith("harbor", text(words), { lang }), (session) => needsPicture(session));
  assert.deepEqual(await Promise.all([needs("नाव में", "hi"), needs("القارب", "en"), needs("Boats", "ar"), needs("Cafe\u0301, naïve, 港", "en")]), [true, true, true, false]);
});

test("right-to-left text says so in the file and runs from the right", async () => {
  const { source } = await setText(text("القارب", 'data-width="400"'), { lang: "ar" });
  assert.match(source, /<svg[^>]*direction="rtl"/);
});

test("a word wider than its block is named with both widths", async () => {
  const { findings } = await setText(text("Die Donaudampf\u00ADschifffahrt", 'data-width="120"'));
  assert.deepEqual(codes(findings), [["word-too-wide", "block", "Donaudampfschifffahrt"]]);
  assert.match(findings[0].detail, /\d+.*120/);
});

for (const [valign, edge] of [["middle", (b) => b.y + b.height / 2], ["top", (b) => b.y], ["bottom", (b) => b.y + b.height]])
  test(`${valign}: the block keeps its place when it gets more lines`, async () => {
    const box = (words) =>
      withGraphic(browser, "harbor", graphicWith("harbor", text(words, `data-width="200" data-valign="${valign}"`)), async ({ page }) =>
        page.locator("text").evaluate((el) => {
          const { y, height } = el.getBBox();
          return { y, height };
        }),
      );
    const [one, four] = await Promise.all([box("Boats"), box("Boats and sails and oars and ropes and anchors")]);
    assert.ok(four.height > one.height * 2);
    assert.ok(Math.abs(edge(one) - edge(four)) <= 1);
  });

test("the middle is the middle of the capitals", () =>
  withGraphic(browser, "harbor", graphicWith("harbor", text("HHH", 'data-valign="middle"')), async (_, { source }) => {
    const baseline = Number(source.match(/<tspan[^>]*\by="([\d.]+)"/)[1]);
    assert.ok(baseline > 208 && baseline < 213, String(baseline)); // Capitals of Space Grotesk are 0.7 em high.
  }));

test("a role changes when the world changes", async () => {
  const shape = '<rect x="100" y="100" width="50" height="50" data-fill="accent" data-stroke="line"/>';
  const { source } = await setText(shape);
  assert.match(source, /fill="#17463a" stroke="#46564f"/);
  assert.match((await set("harbor", source.replace("<svg ", '<svg data-world="dusk" '))).source, /fill="#2f6fb0"/);
});

test("an unknown role or icon is named", async () => {
  const { findings } = await setText('<rect id="box" width="9" height="9" data-fill="nope"/><g data-icon="missing" data-box="0 0 9" data-color="text"/><g data-icon="leaf" data-box="0 0" data-color="text"/>');
  assert.deepEqual(codes(findings), [["color-unknown", "block", "nope"], ["icon-missing", "block", "missing"], ["graphic-invalid", "block", "0 0"]]);
  assert.equal(findings[0].slot, "box");
});

test("an icon has its color, and is not doubled by a second call", async () => {
  const { source } = await setText('<g data-icon="anchor" data-box="100 200 48" data-color="accent"/>');
  assert.ok(!source.includes("currentColor"));
  assert.match(source, /<g[^>]*transform="translate\(100 200\) scale\(2\)"/);
  assert.equal(source.match(/<circle/g).length, 1);
  assert.equal((await set("harbor", source)).source.match(/<circle/g).length, 1);
});

const leafAs = (svg) => ({ files: { "../brand/icons/leaf.svg": () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${svg}</svg>` } });
const leaf = graphicWith("harbor", '<g data-icon="leaf" data-box="400 300 60" data-color="accent"/>');

test("an icon that names no color at all gets the chosen one", async () => {
  const { source, findings } = await set("harbor", leaf, leafAs('<path d="M2 2H22V22Z"/>'));
  assert.deepEqual(findings, []);
  assert.match(source, /<g fill="#17463a"><path d="M2 2H22V22Z"\/><\/g>/);
});

test("parts of the kit may use what is not for our own drawings, also in the second call", async () => {
  const change = leafAs('<clipPath id="cut"><path d="M0 0H12V24H0Z"/></clipPath><path clip-path="url(#cut)" d="M2 2H22V22Z"/>');
  const once = await set("harbor", leaf, change);
  assert.match(once.source, /<clipPath/);
  await withGraphic(browser, "harbor", once.source, async (session, twice) => {
    assert.deepEqual([...session.findings, ...twice.findings], []);
    assert.equal(twice.source, once.source);
  }, change);
});

test("a style sheet is refused everywhere, also where it claims to be a part of the kit", async () => {
  for (const part of ["data-icon", "data-header"]) {
    const hidden = `<g ${part}=""><style>text { fill: red }</style></g>`;
    const icon = await set("harbor", leaf, leafAs(`${hidden}<path d="M2 2H22V22Z"/>`));
    assert.deepEqual(icon.findings.map((f) => f.code), ["graphic-active"], part);
    assert.ok(!icon.source.includes("<style"));
    await withGraphic(browser, "harbor", graphicWith("harbor", hidden), (session) => assert.ok(session.findings.some((f) => f.code === "graphic-format" && f.text === "the element style"), part));
  }
});

test("the header holds kicker and title, and follows a new title", async () => {
  const { source } = await setText('<g data-header=""/>', { attributes: 'data-kicker="A &amp; B"' });
  assert.match(source, /data-slot="kicker"[^>]*>A &amp; B</);
  assert.match(source, /data-slot="title"[^>]*>Title</);
  const next = (await set("harbor", source.replace("<title>Title", "<title>Another"))).source;
  assert.match(next, /data-slot="title"[^>]*>Another</);
  assert.equal(next.match(/data-slot="title"/g).length, 1);
});

test("what the root of the kit's header says holds for its parts", async () => {
  const change = { files: { "frames/graphic-header.svg": (s) => s.replace("<svg ", '<svg font-style="italic" data-fill="muted" ').replace(' font-size="56" font-weight="700" data-fill="text"', ' font-size="56"') } };
  const once = await set("harbor", graphicWith("harbor", '<g data-header=""/>'), change);
  assert.deepEqual(once.findings, []);
  await withGraphic(browser, "harbor", once.source, async ({ page }, twice) => {
    assert.equal(twice.source, once.source);
    assert.deepEqual(await page.locator("#header-title").evaluate((el) => [getComputedStyle(el).fontStyle, getComputedStyle(el).fill]), ["italic", "rgb(70, 86, 79)"]);
  }, change);
});

test("an icon named like a built-in property is only missing", async () => {
  const { source, findings } = await setText('<g data-icon="constructor" data-box="0 0 9" data-color="text"/>');
  assert.deepEqual(codes(findings), [["icon-missing", "block", "constructor"]]);
  assert.match(source, /<g data-icon="constructor"[^>]*\/>/);
});

test("the direction of the text follows the language back", async () => {
  const arabic = await setText(text("\u0642\u0627\u0631\u0628", 'data-width="300"'), { lang: "ar" });
  assert.match(arabic.source, /direction="rtl"/);
  assert.doesNotMatch((await set("harbor", arabic.source.replace('lang="ar"', 'lang="en"'))).source, /direction=/);
});

test("a header without its attribute is left as it is", async () => {
  const free = '<g id="mine"><text x="40" y="90" font-size="40">My own words</text></g>';
  assert.ok((await setText(free)).source.includes(free));
});

test("every element the tool helps with has an id of its own", async () => {
  const { source } = await setText(`<rect id="shape-1" width="9" height="9" data-fill="text"/><rect width="9" height="9" data-fill="text"/>${text("One", 'data-fill="text"')}`);
  const ids = [...source.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ["shape-2", "shape-1", "shape-3", "text-1"]);
});

test("a character that no font has does not stop the run", async () => assert.deepEqual((await setText(text("Port 港", 'data-width="900"'))).findings, []));

test("an installed font that is missing stops before anything is set", async () => {
  const source = graphicWith("harbor", text("One", 'data-width="900"'));
  const change = { json: (k) => ((k.fonts = [{ family: "No Such Font", installed: true, weight: "400", style: "normal", license: "x" }]), (k.graphics.font = "No Such Font"), delete k.documents) };
  const result = await set("harbor", source, change);
  assert.deepEqual(codes(result.findings), [["font-missing", "block", "No Such Font"]]);
  assert.equal(result.source, source);
});
});

const svg = (content = "", root = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9" lang="en" data-placements="web"') => `<svg ${root}>${content}</svg>`;
const forbidden = [
  [svg("<script>1</script>"), "graphic-active"],
  [svg("<s:script xmlns:s='http://www.w3.org/2000/svg'/>"), "graphic-active"],
  [svg('<rect onclick="x()"/>'), "graphic-active"],
  [svg("<foreignObject/>"), "graphic-active"],
  [`<!DOCTYPE svg [<!ENTITY a "b">]>${svg()}`, "graphic-active"],
  [svg('<a href="https://example.com"/>'), "graphic-active"],
  [svg('<use xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="other.svg#a"/>'), "graphic-active"],
  [svg('<a href="&#106;avascript:x()"/>'), "graphic-active"],
  [svg('<rect fill="url(https://example.com/x)"/>'), "graphic-active"],
  [svg("<style>@import 'x';</style>"), "graphic-active"],
  [svg('<set attributeName="href" to="x"/>'), "graphic-active"],
  [`<?xml-stylesheet href="x.css"?>${svg()}`, "graphic-active"],
  [svg("<desc><![CDATA[<!--]]></desc><script/><!-- -->"), "graphic-active"],
  [svg("<style><![CDATA[@import 'x';]]></style>"), "graphic-active"],
  [svg("<style>.a { fill: url( 'https://example.com/x' ) }</style>"), "graphic-active"],
  [svg("<style>.a { fill: red }</style>"), "graphic-format"],
  [svg('<rect class="a"/>'), "graphic-format"],
  [svg('<rect style="fill:red"/>'), "graphic-format"],
  [svg("<marker/>"), "graphic-format"],
  [svg("<filter/>"), "graphic-format"],
  [svg("<mask/>"), "graphic-format"],
  [svg("<clipPath/>"), "graphic-format"],
  [svg('<image href="data:image/png;base64,AAAA"/>'), "graphic-format"],
  [`<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">${svg()}`, "graphic-format"],
  [svg('<linearGradient id="a"/>'), "graphic-format"],
  [svg('<text text-decoration="underline">a</text>'), "graphic-format"],
  // Ways to hide something from a check that reads the source as text.
  [svg('<desc><![CDATA[<a "]]></desc><script/><desc>"</desc>'), "graphic-active"],
  [svg("<?x <!-- ?><script/><?x --> ?>"), "graphic-active"],
  [svg("<style>.a { fill: u\\72l(https://example.com/x) }</style>"), "graphic-active"],
  [svg("<style>.a { fill: url/**/(x) } @im/**/port 'x'; @\\69mport 'x';</style>"), "graphic-active"],
  [svg("<style>.a { background: image-set('https://example.com/x' 1x) }</style>"), "graphic-active"],
  [svg('<g xml:base="https://example.com/"><use href="#a"/></g>'), "graphic-active"],
  [svg('<h:iframe xmlns:h="http://www.w3.org/1999/xhtml"/>'), "graphic-active"],
  [svg('<x:a xmlns:x="http://www.w3.org/2000/svg" xmlns:l="http://www.w3.org/1999/xlink" l:href="https://example.com"/>'), "graphic-active"],
  [svg('<image href="data:image/svg+xml;base64,AAAA"/>'), "graphic-active"],
];

describe("lint", () => {
  let page;
  let context;
  before(async () => ({ page, context } = await openIsolated(browser, { html: "", files: new Map(), viewport: { width: 9, height: 9 }, onBlocked: () => {} })));
  after(() => context.close());

  for (const [source, code] of forbidden)
    test(`refused: ${source.replace(/ (xmlns|viewBox|lang|data-placements)="[^"]*"/g, "").slice(0, 90)}`, async () => assert.equal((await lintGraphic(page, source))[0]?.code, code));

  test("words that only look like something active are accepted", async () => {
    for (const words of ["<text><![CDATA[<!ENTITY name \"value\">]]></text>", "<!-- <!ENTITY a \"b\"> -->", '<g data-kicker="Using url(image.png)"/>']) assert.deepEqual(await lintGraphic(page, svg(words)), [], words);
  });

  test("ordinary drawings are accepted", async () => {
    const good = '<!-- <script> in a comment --><desc><![CDATA[<script>]]></desc><defs><linearGradient id="a" gradientUnits="userSpaceOnUse"/></defs><use href="#a"/><rect fill="url(#a)"/><rect fill="url( &quot;#a&quot; )"/><text>on = off, url(x), class="b"</text>';
    assert.deepEqual(await lintGraphic(page, svg(good)), []);
    for (const file of graphicFixtures) assert.deepEqual(await lintGraphic(page, graphicFixture("harbor", file)), []);
  });
});

test("active content never reaches the open page, also not from the kit", async () => {
  const active = (result) => assert.deepEqual(result.findings.map((f) => [f.code, f.severity]), [["graphic-active", "block"]]);
  const source = graphicWith("harbor", "<script>1</script>");
  await withGraphic(browser, "harbor", source, async (session, result) => {
    active(result);
    assert.equal(session.broken, true);
    assert.equal(await session.page.evaluate(() => document.querySelector(".centre").shadowRoot.childElementCount), 0);
  });
  const evil = (svg) => svg.replace("</svg>", '<a href="https://example.com"/></svg>');
  const icon = await set("harbor", graphicWith("harbor", '<g data-icon="leaf" data-box="0 0 9" data-color="text"/>'), { files: { "../brand/icons/leaf.svg": evil } });
  const header = await set("harbor", graphicWith("harbor", '<g data-header=""/>'), { files: { "frames/graphic-header.svg": evil } });
  for (const result of [icon, header]) {
    active(result);
    assert.doesNotMatch(result.source, /<a\b/);
  }
  for (const hidden of ["<parsererror/>", "<g>"]) {
    const unreadable = (svg) => svg.replace("</svg>", `${hidden}<script>1</script></svg>`);
    const result = await set("harbor", graphicWith("harbor", '<g data-icon="leaf" data-box="0 0 9" data-color="text"/><g data-header=""/>'), { files: { "../brand/icons/leaf.svg": unreadable, "frames/graphic-header.svg": unreadable } });
    assert.deepEqual(result.findings.map((f) => f.code), ["graphic-active", "graphic-active"]);
    assert.ok(!result.source.includes("<script"));
  }
});

const root = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9" lang="en" data-placements="web"';
for (const [label, source] of [
  ["not well-formed", svg("<g>")],
  ["no viewBox", svg("", root.replace(/viewBox="[^"]*"/, ""))],
  ["a viewBox that starts elsewhere", svg("", root.replace("0 0 9 9", "5 0 9 9"))],
  ["a viewBox that is no number", svg("", root.replace("0 0 9 9", "0 0 1.2.3 9"))],
  ["a viewBox without a size", svg("", root.replace("0 0 9 9", "0 0 0 9"))],
  ["unknown placement", svg("", root.replace('"web"', '"web tv"'))],
  ["no placement", svg("", root.replace('"web"', '""'))],
  ["no language", svg("", root.replace('lang="en"', ""))],
  ["unknown world", svg("", `${root} data-world="nope"`)],
  ["no svg", "<html/>"],
])
  test(`invalid: ${label}`, async () => {
    const { findings } = await set("harbor", source);
    assert.deepEqual(findings.map((f) => [f.code, f.severity]), [["graphic-invalid", "block"]]);
  });
