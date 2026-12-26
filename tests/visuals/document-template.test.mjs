import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertAccessible, documentText, dressed, madeDocuments, pdfDestinations, pdfInfo, pdfText } from "./helpers.mjs";

const top = { harbor: "title: T\nlang: en\ndocument:\n  template: leaflet\n  icon: anchor", orchard: "title: T\nlang: en\ndocument:\n  template: almanac\n  picture: brand/pictures/rows.jpg\n  picture-alt: Rows\n  picture-marked: no" };
const codes = ({ findings }) => findings.map((f) => [f.code, f.severity, f.text]);
const bare = (html) => html.replace(/ data-line="\d+"/g, "");
const body = (html) => bare(html).match(/<main>.*<\/main>/s)[0];

// Tests of one kit share one run of Python.
function cases(kit, list, options) {
  const label = ([name]) => name;
  const text = ([, source, , head = (s) => s]) => `---\n${head(top[kit])}\n---\n\n${source}`;
  let results;
  describe(`documents: templates of ${kit}`, () => {
    const all = () => (results ??= dressed(kit, Object.fromEntries(list.map((c) => [label(c), text(c)])), options));
    for (const entry of list) test(label(entry), async () => entry[2]((await all())[label(entry)]));
  });
}
const none = (r) => assert.deepEqual(r.findings, []);

cases("harbor", [
  ["the root names template, world and language", "Text.", (r) => {
    none(r);
    assert.match(r.html, /^<!doctype html><html lang="en" dir="ltr" data-template="leaflet" data-world="day">/);
    assert.match(r.html, /--role-band: #14211d;/);
    assert.deepEqual(r.info, { template: "leaflet", world: "day" });
  }],
  ["another world changes colors and logo", "Text.", (r) => {
    assert.match(r.html, /--role-band: #b9cbc5;/);
    assert.match(r.html, /<img class="logo" data-logo="dark" src="file:[^"]*logo-dark\.svg" alt="Harbor">/);
  }, (s) => `${s}\n  world: dusk`],
  ["defaults are filled, and nothing is left of an empty part", "Text.", (r) => {
    assert.match(r.html, /<p class="kicker" data-slot="kicker">Leaflet · 2026-03-01<\/p>/);
    assert.match(r.html, /data-set-short="T"/);
    assert.doesNotMatch(r.html, /subtitle"|<img class="photo"/);
  }, (s) => `date: 2026-03-01\n${s}`],
  ["a choice reaches slots and stylesheet", "Text.", (r) => {
    assert.match(r.html, /data-set-audience="crew"/);
    assert.match(r.html, />Leaflet · crew</);
  }, (s) => `${s}\n  audience: crew`],
  ["an icon has its color and its alternative text", "Text.", (r) => {
    assert.match(r.html, /<svg [^>]*stroke="#7fe0b8"[^>]*><title>Sign of this leaflet<\/title>/);
    assert.doesNotMatch(r.html, /currentColor|ns0/);
    assert.match(r.html, /stroke-width="1.5"/);
    assert.doesNotMatch(r.html, /stroke-width="2"/);
  }],
  ["the text of a setting may be formatted", "Text.", (r) => assert.match(r.html, /data-slot="subtitle">All <em>about<\/em> &lt;hulls&gt;</), (s) => `${s}\n  subtitle: All *about* \\<hulls\\>`],
  ["a block takes the next section with everything in it", '<!-- doc: box icon="check" -->\n\n## A\n\na\n\n### B\n\nb\n\n## C', (r) => {
    none(r);
    assert.match(body(r.html), /<section data-level="2"><div class="box" data-block="box">.*<svg.*<div data-slot="content"><h2 id="s1">A<\/h2><p>a<\/p><section data-level="3"><h3 id="s2">B<\/h3><p>b<\/p><\/section><\/div>\s*<\/div><\/section><section data-level="2"><h2 id="s3">C/s);
  }],
  ["a quotation gets its block by itself", "> Q", (r) => assert.equal(body(r.html), '<main><div class="hint" data-slot="content" data-block="hint"><blockquote><p>Q</p></blockquote></div></main>')],
  ["a block takes the next element only", "a\n\n<!-- doc: hint -->\n\n- b\n\nc", (r) => assert.equal(body(r.html), '<main><p>a</p><div class="hint" data-slot="content" data-block="hint"><ul><li>b</li></ul></div><p>c</p></main>')],
  ["a part of the text moves into the opening", "<!-- doc: opening -->\n\nLead.\n\nText.", (r) => {
    assert.match(bare(r.html), /<div class="lead" data-slot="content"><p>Lead\.<\/p><\/div>/);
    assert.equal(body(r.html), "<main><p>Text.</p></main>");
  }],
  ["contents stand where the text wants them", "a\n\n<!-- doc: contents -->\n\n## B *c*[^1]\n\n### D\n\n#### E\n\n[^1]: n", (r) =>
    assert.match(body(r.html), /<p>a<\/p><nav data-part="contents"><h2>Contents<\/h2><ol><li data-level="2"><a href="#s1">B c<\/a><ol><li data-level="3"><a href="#s2">D<\/a><\/li><\/ol><\/li><\/ol><\/nav>/)],
  ["the number of a heading has a place of its own in the contents", "<!-- doc: contents -->\n\n## 1. One\n\n### 1.1 Two *x*\n\n## 2. Three", (r) => {
    assert.match(body(r.html), /<a href="#s1"><span class="number">1\.<\/span> <span class="wording">One<\/span><\/a>/);
    assert.match(body(r.html), /<a href="#s2"><span class="number">1\.1<\/span> <span class="wording">Two x<\/span><\/a>/);
  }],
  ["references lead to the list of sources", "Known [2], twice [1, 3] and [2, p. 5]; `a[1]`, [web [1]](https://example.org).\n\n<!-- doc: sources -->\n\n1. A\n2. B, after [1]\n3. C\n\n- [3]", (r) => {
    none(r);
    const to = (n, text) => `<a class="reference" href="#source-${n}">${text}</a>`;
    assert.ok(body(r.html).includes(`<p>Known ${to(2, "[2]")}, twice [${to(1, 1)}, ${to(3, 3)}] and [${to(2, 2)}, p. 5]; <code>a[1]</code>, <a href="https://example.org">web [1]</a>.</p>`), body(r.html));
    assert.ok(body(r.html).includes(`<ol><li id="source-1">A</li><li id="source-2">B, after ${to(1, "[1]")}</li><li id="source-3">C</li></ol><ul><li>${to(3, "[3]")}</li></ul>`), body(r.html));
  }],
  ["references work from a setting, and for a list below its heading that begins later", "Text [4].\n\n<!-- doc: sources -->\n\n## Sources\n\n4. A\n5. B", (r) => {
    none(r);
    assert.match(r.html, /data-slot="subtitle">See <a class="reference" href="#source-5">\[5\]<\/a></);
    assert.match(body(r.html), /<ol start="4"><li id="source-4">A<\/li><li id="source-5">B/);
  }, (s) => `${s}\n  subtitle: "See [5]"`],
  ["without the instruction a number in brackets stays text", "Known [1].\n\n1. A", (r) => assert.equal(body(r.html), "<main><p>Known [1].</p><ol><li>A</li></ol></main>")],
  ["a reference without its source is named", "a\n\nKnown [1, 7].\n\n<!-- doc: sources -->\n\n1. A", (r) => {
    assert.deepEqual(r.findings.map((f) => [f.code, f.severity, f.text, f.line]), [["reference-unknown", "warn", "[1, 7]", 11]]);
    assert.match(body(r.html), /<p>Known \[1, 7\]\.<\/p>/);
  }],
  ["sources without a numbered list", "Text.\n\n<!-- doc: sources -->\n\n- A", (r) => assert.deepEqual(codes(r), [["instruction-empty", "block", "sources"]])],
  ["two lists of sources with the same numbers", "<!-- doc: sources -->\n\n1. A\n\nText.\n\n<!-- doc: sources -->\n\n1. B", (r) => assert.deepEqual(codes(r), [["instruction-misplaced", "block", "sources"]])],
  ["a page break", "a\n\n<!-- doc: page-break -->\n\nb", (r) => assert.match(body(r.html), /<p>a<\/p><div data-page-break=""><\/div><p>b<\/p>/)],
  ["numbers stay with their unit, and word groups together", "About 15 % or 20 °C, e.g. here, 3 cows, `5 km`.", (r) => assert.match(body(r.html), /15\u00a0% or 20\u00a0°C, e\.g\.\u00a0here, 3 cows, <code>5 km<\/code>/)],

  ["no template", "Text.", (r) => {
    assert.deepEqual([r.html, codes(r)], [null, [["template-missing", "block", ""]]]);
    assert.match(r.findings[0].detail, /leaflet: One subject on a few pages/);
  }, () => "title: T\nlang: en"],
  ["unknown template", "Text.", (r) => assert.deepEqual(codes(r), [["template-missing", "block", "book"]]), (s) => s.replace("leaflet", "book")],
  ["unknown world", "Text.", (r) => assert.deepEqual(codes(r), [["world-missing", "block", "night"]]), (s) => `${s}\n  world: night`],
  ["no language", "Text.", (r) => assert.deepEqual(codes(r), [["language-missing", "block", ""]]), (s) => s.replace("lang: en\n", "")],
  ["a language without words", "Text.", (r) => {
    assert.deepEqual(codes(r), [["language-missing", "block", "fr"]]);
    assert.match(r.findings[0].detail, /documents\.language\.fr needs: contents, labels\.leaflet/);
  }, (s) => s.replace("lang: en", "lang: fr")],
  ["a region uses the words of its language", "Text.", (r) => assert.match(r.html, /lang="de-AT".*>Merkblatt</s), (s) => s.replace("lang: en", "lang: de-AT")],
  ["no title", "Text.", (r) => assert.deepEqual(codes(r), [["setting-missing", "block", "title"]]), (s) => s.replace("title: T\n", "")],
  ["unknown setting", "Text.", (r) => {
    assert.deepEqual(codes(r), [["setting-unknown", "block", "subtitel"]]);
    assert.match(r.findings[0].detail, /kicker, subtitle, short/);
  }, (s) => `${s}\n  subtitel: x`],
  ["neither icon nor picture", "Text.", (r) => assert.deepEqual(codes(r), [["setting-choice", "block", "icon, picture"]]), (s) => s.replace("\n  icon: anchor", "")],
  ["icon and picture", "Text.", (r) => assert.deepEqual(codes(r), [["setting-choice", "block", "icon, picture"]]), (s) => `${s}\n  picture: brand/pictures/sail.jpg\n  picture-alt: Sail`],
  ["option that does not exist", "Text.", (r) => assert.deepEqual(codes(r), [["setting-invalid", "block", "audience: all"]]), (s) => `${s}\n  audience: all`],
  ["icon that does not exist", "Text.", (r) => assert.deepEqual(codes(r), [["icon-missing", "block", "ship"]]), (s) => s.replace("anchor", "ship")],
  ["list where a text belongs", "Text.", (r) => assert.deepEqual(codes(r).map((c) => c[0]), ["setting-invalid"]), (s) => `${s}\n  subtitle: [a, b]`],
  ["picture with settings below it", "Text.", (r) => assert.deepEqual(codes(r).map((c) => c[0]), ["setting-invalid"]), (s) => s.replace("icon: anchor", "picture:\n    file: brand/pictures/sail.jpg\n    alt: Sail")],
  ["list as the template", "Text.", (r) => assert.deepEqual([r.html, codes(r)], [null, [["setting-invalid", "block", "template"]]]), (s) => s.replace("leaflet", "[leaflet]")],
  ["list as the world", "Text.", (r) => assert.deepEqual([r.html, codes(r)], [null, [["setting-invalid", "block", "world"]]]), (s) => `${s}\n  world: [dusk]`],
  ["list as an alternative text", "Text.", (r) => assert.deepEqual(codes(r), [["setting-invalid", "block", "icon-alt"]]), (s) => `${s}\n  icon-alt: [a, b]`],
  ["list as a choice that a default shows", "Text.", (r) => assert.deepEqual(codes(r).map((c) => c[0]), ["setting-invalid"]), (s) => `${s}\n  audience: [crew]`],
  ["address of a picture that no system can open", "![A](a%00b.png)", (r) => assert.deepEqual(codes(r), [["file-refused", "block", "a%00b.png"]])],
  ["alternative text without its picture", "Text.", (r) => assert.deepEqual(codes(r), [["setting-invalid", "block", "picture-alt"]]), (s) => `${s}\n  picture-alt: Sail`],
  ["picture inside the text of a setting", "Text.", (r) => assert.deepEqual(codes(r), [["setting-invalid", "block", "a.png"]]), (s) => `${s}\n  subtitle: "See ![A](a.png)"`],
  ["footnote inside the text of a setting", "Text.", (r) => assert.deepEqual(codes(r).map((c) => c.slice(0, 2)), [["footnote-refused", "block"]]), (s) => `${s}\n  subtitle: See^[note]`],
  ["links to the title and from a setting", "[top](#t)\n\n## The end", (r) => {
    none(r);
    const targets = [...r.html.matchAll(/<a href="#([^"]+)"/g)].map((m) => m[1]);
    assert.equal(targets.length, 2);
    for (const target of targets) assert.equal(r.html.split(` id="${target}"`).length, 2, target);
  }, (s) => `${s}\n  subtitle: "[last](#the-end)"`],
  ["a link in a setting that leads nowhere", "Text.", (r) => assert.deepEqual(codes(r), [["link-unknown", "warn", "#nope"]]), (s) => `${s}\n  subtitle: "[a](#nope)"`],
  ["repeated footnotes follow the order on the page", "First[^a].\n\n<!-- doc: opening -->\n\nMoved[^b].\n\nAgain[^b] and[^a].\n\n[^a]: A.\n[^b]: B.", (r) => {
    none(r);
    assert.match(bare(r.html), /Moved<span class="footnote">B\.<\/span>.*Again<sup class="footnote-again">1<\/sup> and<sup class="footnote-again">2<\/sup>/s);
  }],
  ["unknown instruction", "<!-- doc: bx -->\n\nText.", (r) => {
    assert.deepEqual(codes(r), [["instruction-unknown", "block", "bx"]]);
    assert.match(r.findings[0].detail, /skip, contents, opening, page-break, sources, box, hint/);
  }],
  ["unknown setting of a block", '<!-- doc: hint color="red" -->\n\nText.', (r) => assert.deepEqual(codes(r), [["setting-unknown", "block", "color"]])],
  ["setting for an instruction that has none", '<!-- doc: page-break after="1" -->\n\nText.', (r) => assert.deepEqual(codes(r), [["setting-unknown", "block", "after"]])],
  ["section block without a heading", "<!-- doc: box -->\n\nText.", (r) => assert.deepEqual(codes(r), [["instruction-empty", "block", "box"]])],
  ["element block before a heading", "Text.\n\n<!-- doc: hint -->\n\n## A", (r) => assert.deepEqual(codes(r), [["instruction-empty", "block", "hint"]])],
  ["block at the end of the text", "Text.\n\n<!-- doc: hint -->", (r) => assert.deepEqual(codes(r), [["instruction-empty", "block", "hint"]])],
  ["opening without a paragraph", "<!-- doc: opening -->\n\n## A", (r) => assert.deepEqual(codes(r), [["instruction-empty", "block", "opening"]])],
  ["contents without headings", "<!-- doc: contents -->\n\nText.", (r) => assert.deepEqual(codes(r), [["instruction-empty", "block", "contents"]])],
]);

cases("orchard", [
  ["start, contents and end stand around the text", "Text.\n\n## A", (r) => {
    none(r);
    const places = ['data-part="opening"', 'data-part="contents"', "<main>", 'data-block="closing"'].map((part) => r.html.lastIndexOf(part));
    assert.deepEqual([...places].sort((a, b) => a - b), places);
    assert.match(r.html, /<p class="thanks" data-slot="thanks">T<\/p>/);
  }],
  ["a block at the end that the text sets itself is not doubled", "Text.\n\n<!-- doc: closing -->", (r) => assert.equal(r.html.match(/data-block="closing"/g).length, 1)],
  ["contents are left out when there are no headings, and not doubled", "<!-- doc: contents -->\n\n## A", (r) => assert.equal(r.html.match(/data-part="contents"/g).length, 1)],
  ["headings get their block, numbered ones another", "## 1 One\n\n## 2 Two\n\n## Three", (r) => {
    assert.equal(r.html.match(/data-block="numbered"/g).length, 2);
    assert.match(bare(r.html), /<p class="over" data-word="chapter">Chapter<\/p>\s*<h2 class="title numbered" data-slot="content" id="s1" data-number="1" data-cut="2"><span class="digit" data-slot="number">1<\/span> <span data-slot="wording">One<\/span><\/h2>/);
    assert.match(bare(r.html), /<div class="chapter" data-block="chapter">\s*<h2 class="title" data-slot="content" id="s3">Three<\/h2>/);
  }],
  ["an instruction wins over the automatic block", '<!-- doc: chapter picture="brand/pictures/rows.jpg" picture-alt="Rows" picture-part="left 20%" picture-marked="no" -->\n\n## 1 One\n\n## 2 Two', (r) => {
    none(r);
    assert.equal(r.html.match(/data-block="chapter"/g).length, 1);
    assert.match(r.html, /<img data-slot="picture" src="file:[^"]*rows\.jpg" alt="Rows" style="object-position: left 20%">/);
    assert.match(bare(r.html), /<h2 [^>]*>1 One<\/h2>/);
  }],
  ["a block in the margin", '<!-- doc: aside text="A *note*." -->\n\nText.', (r) => assert.match(body(r.html), /^<main><div class="aside" data-block="aside" data-place="margin" data-set-text="A note\.">\s*<p data-slot="text">A <em>note<\/em>\.<\/p>\s*<\/div><p>Text\.<\/p><\/main>$/)],
  ["an instruction looks past a note in the margin", '<!-- doc: chapter -->\n\n<!-- doc: aside text="n" -->\n\n## A', none],
  ["required setting of a block", "<!-- doc: aside -->\n\nText.", (r) => assert.deepEqual(codes(r), [["setting-missing", "block", "text"]])],
  ["part of a picture that is no part", "Text.", (r) => assert.deepEqual(codes(r), [["setting-invalid", "block", "picture-part: url(x)"]]), (s) => `${s}\n  picture-part: url(x)`],
  ["an entry of a list that is no text", "Text.", (r) => assert.deepEqual(codes(r).map((c) => c.slice(0, 2)), [["setting-invalid", "block"]]), (s) => `${s}\n  topics: [One, {label: Two}]`],
  ["a list", "Text.", (r) => assert.match(r.html, /<ul class="topics" data-slot="topics"><li>One<\/li><li>Two &amp; <strong>three<\/strong><\/li><\/ul>/), (s) => `${s}\n  topics: [One, Two & **three**]`],
]);

describe("documents: finished pages", { concurrency: 2 }, () => {
  test("harbor: a whole leaflet, in both worlds", async () => {
    const text = documentText("hull");
    const { day, dusk } = await madeDocuments("harbor", { day: text, dusk: text.replace("template: leaflet", "template: leaflet\n  world: dusk") });
    for (const document of [day, dusk]) assert.deepEqual([document.findings, document.info.pageCount], [[], 2]);
    await assertAccessible(day.pdf, dusk.pdf);
    const words = await pdfText(day.pdf);
    assert.match(words, /1\/2/);
    assert.match(words, /Measured with a pin meter/);
    assert.match(await pdfInfo(day.pdf), /Title:\s+Repairing a wooden hull\nAuthor:\s+Ann Example/);
  });

  test("links, references and their sources are accessible", async () => {
    const { one } = await madeDocuments("harbor", { one: `---\n${top.harbor}\n---\n\nSee [a *page* with **more**](https://example.org).\n\n[![Rows](brand/pictures/sail.jpg)](https://example.org)\n\n Known [1] and [1, 2].\n\n<!-- doc: sources -->\n\n1. First.\n2. Second.` });
    assert.deepEqual(one.findings, []);
    await assertAccessible(one.pdf);
    assert.equal((await pdfDestinations(one.pdf)).match(/"source-\d"/g).length, 2);
  });

  test("orchard: a whole almanac, with contents that know their pages", async () => {
    const { year, twins } = await madeDocuments("orchard", {
      year: documentText("orchard-year"),
      twins: `---\n${top.orchard}\n---\n\n## Same\n\na\n\n## Same\n\nb`,
    });
    assert.deepEqual(year.findings, []);
    await assertAccessible(year.pdf, twins.pdf);
    assert.match(await pdfText(twins.pdf), /Same\s+3\s+Same\s+4/);
    assert.match(await pdfInfo(year.pdf), /Page size:\s+566\.929 x 737\.008/);
  });
});
