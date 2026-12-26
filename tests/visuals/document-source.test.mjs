import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { before, describe, test } from "node:test";
import { captions, documentPython, noCaptions, tempDir } from "./helpers.mjs";

// All sources are read in one run of Python. A test adds its sources first and looks at the results in its body.
const sources = {};
let results;
const read = (label, source, check) => {
  sources[label] = source;
  test(label, () => check(results[label]));
};
const codes = ({ findings }) => findings.map((f) => [f.code, f.severity, f.line, f.text]);
const same = (label, one, other, look = (r) => [r.title, r.html, r.settings, r.findings]) => {
  sources[`${label} (2)`] = other;
  read(label, one, (result) => assert.deepEqual(look(result), look(results[`${label} (2)`])));
};

describe("documents: from Markdown to structure", () => {
  before(async () => {
    const dir = tempDir();
    mkdirSync(join(dir, "graphics/export"), { recursive: true });
    writeFileSync(join(dir, "graphics/gate.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><title>Gate</title><desc>A gate for wet hulls.</desc></svg>');
    writeFileSync(join(dir, "graphics/manifest.json"), '{"graphics":{"gate":{"exports":["export/gate.png"]}}}');
    writeFileSync(join(dir, "graphics/export/gate.png"), "png");
    results = await documentPython(
      `import assets, source
html = lambda el: source.to_html(el) if el is not None else None
def show(text):
    s = source.read_source(text, lambda path: assets.description(path, job["dir"], job["dir"]))
    return {"settings": s.settings, "title": html(s.title), "lang": s.lang, "author": s.author, "date": s.date, "html": html(s.body), "texts": s.texts, "findings": s.findings}
answer = {label: show(text) for label, text in job["sources"].items()}`,
      { sources, dir },
    );
  });

  const settings = (yaml, rest = "Text.") => `---\n${yaml}\n---\n\n${rest}`;
  read("settings under document win over those outside", settings("title: Outside\nauthor: Ann\nlang: en\ndocument:\n  title: Inside\n  template: leaflet\n  subtitle: Sub"), (r) => {
    assert.match(r.title, />Inside</);
    assert.deepEqual([r.author, r.lang, r.settings], ["Ann", "en", { template: "leaflet", subtitle: "Sub" }]);
  });
  read("the first setting may have several words", "---\ndate created: 2026-03-01\ntitle: T\n---\n\nText.", (r) => {
    assert.match(r.title, />T</);
    assert.deepEqual([r.findings, r.texts.map((t) => t[0])], [[], ["T", "Text."]]);
  });
  read("a date, a number and the word no stay text", settings("date: 2026-03-01\ndocument:\n  season: no\n  version: 1.10\n  topics: [one, 2]"), (r) => {
    assert.deepEqual([r.date, r.settings], ["2026-03-01", { season: "no", version: "1.10", topics: ["one", "2"] }]);
  });
  read("an empty setting is none", settings("document:\n  subtitle:\n  season: ''"), (r) => assert.deepEqual(r.settings, {}));
  read("a rule at the top is no settings block", "---\n\nNote: a: b\n\n---\n\nText.", (r) => {
    assert.deepEqual([r.findings, r.settings], [[], {}]);
    assert.match(r.html, /<hr><p[^>]*>Note: a: b<\/p><hr>/);
  });
  for (const [label, yaml] of [["cannot be read", "a: [1"], ["uses an alias", "a: &x 1\nb: *x"], ["names a setting twice", "document:\n  icon: a\n  icon: b"], ["has no group under document", "document: leaflet"]])
    read(`a settings block that ${label} is refused`, settings(yaml), (r) => assert.deepEqual(codes(r).map(([code, severity]) => [code, severity]), [["settings-invalid", "block"]]));
  const plain = "---\ntitle: T\n---\n\n# T\n\nOne.\n\n- a\n- b\n";
  same("Windows line endings and a byte order mark change nothing", `\ufeff${plain.replaceAll("\n", "\r\n")}`, plain);

  read("the first heading of level 1 is the title and is not repeated", "# The *title*\n\nText.\n\n## Part", (r) => {
    assert.match(r.title, />The <em>title<\/em></);
    assert.doesNotMatch(r.html, /title/);
    assert.match(r.html, /<section data-level="2"><h2 /);
  });
  same("a heading that repeats the title is left out", "---\ntitle: The title\n---\n\n# The title\n\nText.", "---\ntitle: The title\n---\n\n\n\nText.", (r) => [r.title.replace(/ data-line="\d+"/, ""), r.html.replace(/ data-line="\d+"/, "")]);
  read("with more headings of level 1, all move one level down", "---\ntitle: T\n---\n\n# One\n\n## Two\n\n# Three", (r) => {
    assert.deepEqual([...r.html.matchAll(/<h(\d) [^>]*>(\w+)/g)].map((m) => m.slice(1)), [["2", "One"], ["3", "Two"], ["2", "Three"]]);
    assert.deepEqual(r.findings, []);
  });
  read("sections are nested by level", "## A\n\n### B\n\ntext\n\n## C", (r) =>
    assert.equal(r.html.replace(/ (id|data-line)="[^"]*"/g, ""), '<main><section data-level="2"><h2>A</h2><section data-level="3"><h3>B</h3><p>text</p></section></section><section data-level="2"><h2>C</h2></section></main>'));
  read("a level that is skipped keeps its look and is corrected in the PDF", "## A\n\n#### B", (r) => {
    assert.match(r.html, /<section data-level="4"><h3 [^>]*data-level="4"[^>]*>B/);
    assert.deepEqual(codes(r), [["heading-skipped", "warn", 3, "B"]]);
  });
  read("the same wording twice gives two targets, and links find them", "## Same `x`\n\n[one](#same-x) [two](#same-x-1) [none](#nope)\n\n## Same `x`", (r) => {
    const ids = [...r.html.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, 2);
    assert.deepEqual([...r.html.matchAll(/<a href="#([^"]+)"/g)].map((m) => m[1]), ids);
    assert.deepEqual(codes(r), [["link-unknown", "warn", 3, "#nope"]]);
  });
  read("numbers of headings are recognised, other numbers are not", "## 1 Start\n\n### 1.1 Inner\n\n## 2 Next\n\n### 10 reasons\n\n### 2026 in review\n\n### A.", (r) =>
    assert.deepEqual([...r.html.matchAll(/data-number="([^"]*)"/g)].map((m) => m[1]), ["1", "1.1", "2"]));
  read("numbers with a dot may begin anywhere, but not stand alone", "## 3. Third\n\n## 4. Fourth\n\n## 7. Alone", (r) => assert.deepEqual([...r.html.matchAll(/data-number="([^"]*)" data-cut="(\d)"/g)].map((m) => m.slice(1)), [["3", "3"], ["4", "3"]]));

  read("instructions keep their name, settings and line", '## A\n\n<!-- doc: box icon="anchor" text=\'a "b"\' n=1 -->\n## B', (r) =>
    assert.match(r.html, /<x-doc name="box" line="3" set-icon="anchor" set-text="a &quot;b&quot;" set-n="1"><\/x-doc><section/));
  read("an instruction may take several lines and end a paragraph", 'Text\n<!-- doc: aside\n  text="x" -->\nmore', (r) => {
    assert.match(r.html, /<p[^>]*>Text<\/p><x-doc name="aside" line="2" set-text="x"><\/x-doc><p[^>]*>more/);
  });
  read("other comments vanish", "a <!-- note --> b\n\n<!-- graphic: x -->\n\nc", (r) => assert.match(r.html, /^<main><p[^>]*>a  b<\/p><p[^>]*>c<\/p><\/main>$/));
  read("instructions in code stay code", "`<!-- doc: skip -->`\n\n```html\n<!-- doc: nope -->\n```\n\n    <!-- doc: skip -->\n", (r) => {
    assert.deepEqual(r.findings, []);
    assert.equal(r.html.match(/&lt;!-- doc/g).length, 3);
  });
  read("an instruction in the middle of a line is refused", "a <!-- doc: contents --> b", (r) => assert.deepEqual(codes(r), [["instruction-misplaced", "block", 1, "contents"]]));
  read("an instruction that cannot be read is refused", '<!-- doc: box icon="a -->', (r) => assert.deepEqual(codes(r).map((c) => c.slice(0, 3)), [["instruction-unknown", "block", 1]]));
  for (const [open, close] of [["Doc: skip", "DOC : /skip"], ["doc:skip", "doc:/skip"]])
    read(`the case and the spaces of an instruction do not matter: ${open}`, `a\n\n<!-- ${open} -->\n\nsecret\n\n<!-- ${close} -->\n\nb`, (r) => assert.deepEqual([r.findings, r.texts.map((t) => t[0])], [[], ["a", "b"]]));
  for (const comment of ["doc skip", "doc; skip", "docs: page-break", "Docs skip", "doc - skip", 'doc box icon="anchor"', "doc /skip"])
    read(`a comment that was meant as an instruction is refused: ${comment}`, `a\n\n<!-- ${comment} -->\n\nb`, (r) => assert.deepEqual(codes(r).map((c) => c.slice(0, 3)), [["instruction-unknown", "block", 3]]));
  for (const comment of ["docs are in the other folder", "document: x", "The doc: y", "doctor", "doc"]) read(`an ordinary comment stays one: ${comment}`, `a\n\n<!-- ${comment} -->`, (r) => assert.deepEqual(r.findings, []));
  read("skipped passages are left out, headings and texts too", "a\n\n<!-- doc: skip -->\n\n## Gone\n\ngone\n\n<!-- doc: /skip -->\n\nb", (r) => {
    assert.doesNotMatch(r.html, /gone/i);
    assert.deepEqual(r.texts, [["a", 1], ["b", 11]]);
  });
  read("skip without an end is refused", "a\n\n<!-- doc: skip -->\n\nb", (r) => assert.deepEqual(codes(r), [["skip-open", "block", 3, "skip"]]));
  read("the end of a skip without a start is refused", "a\n\n<!-- doc: /skip -->", (r) => assert.deepEqual(codes(r), [["skip-open", "block", 3, "/skip"]]));

  for (const html of ["<div>a</div>", "a <script>x</script>", '<img src="x.png">', "a <b>b</b>", '<br class="x">', "a <sub>2", "a 2</sub>", '<a id="x"></a>'])
    read(`refused with its line: ${html}`, `First.\n\n${html}`, (r) => {
      assert.deepEqual([...new Set(codes(r).map((c) => c.slice(0, 3).join()))], ["html-refused,block,3"]);
      assert.doesNotMatch(r.html, /<(script|div|img|b)\b/);
    });
  read("harmless elements pass", "H<sub>2</sub>O, m<sup>2</sup>, a<br>b<br/>c, <kbd>Esc</kbd>", (r) => {
    assert.deepEqual(r.findings, []);
    assert.match(r.html, /H<sub>2<\/sub>O, m<sup>2<\/sup>, a<br>b<br>c, <kbd>Esc<\/kbd>/);
  });

  const figure = (r) => r.html.replace(/ data-line="\d+"/g, "").match(/<figure.*?<\/figure>/)?.[0];
  for (const [label, source, caption] of [
    ["in italics after a blank line", "![Boats](b.png)\n\n_40 boats. Counted in *spring*._", "40 boats. Counted in <em>spring</em>."],
    ["in italics on the next line", "![Boats](b.png)\n*40 boats.*", "40 boats."],
    ["with a numbered label", "![Boats](b.png)\n\n**Fig. 2: Boats.** All of them.", "<strong>Fig. 2: Boats.</strong> All of them."],
  ])
    read(`a caption ${label}`, `Before.\n\n${source}\n\nAfter.`, (r) => {
      assert.equal(figure(r), `<figure><img src="b.png" alt="Boats"><figcaption>${caption}</figcaption></figure>`);
      assert.match(r.html, /After\./);
    });
  for (const [label, next] of [["text", "We counted 40 boats."], ["text that begins in italics", "_All_ 40 boats."], ["a bold word without a number", "**Note:** 40 boats."], ["italics much later", "Text.\n\n_Late._"]])
    read(`no caption: ${label}`, `![Boats](b.png)\n\n${next}`, (r) => assert.equal(figure(r), '<figure><img src="b.png" alt="Boats"></figure>'));
  for (const [list, expected] of [[captions, true], [noCaptions, false]])
    for (const next of list) read(`the same as for graphics: ${JSON.stringify(next)}`, `![Boats](b.png)${next}`, (r) => assert.equal(figure(r).includes("<figcaption>"), expected));
  read("an image inside a sentence stays there", "The sign ![anchor](a.svg) marks it.", (r) => assert.match(r.html, /<p[^>]*>The sign <img src="a.svg" alt="anchor"[^>]*> marks it\.<\/p>/));

  const note = (...lines) => ["**Graphic:** `graphics/export/gate.png`", "**Purpose:** shows it", ...lines].map((l) => `> ${l}`).join("\n");
  read("a note for page builders becomes the graphic", note("**Alternativtext:** A gate for wet hulls.", "**Bildunterschrift:** Only a *dry* hull."), (r) => {
    assert.equal(figure(r), '<figure><img src="graphics/export/gate.png" alt="A gate for wet hulls."><figcaption>Only a <em>dry</em> hull.</figcaption></figure>');
    assert.doesNotMatch(r.html, /blockquote|shows it/);
    assert.deepEqual(r.texts.map((t) => t[0]), ["Only a dry hull."]);
  });
  read("a note with its colons outside the bold words", note("**Alternative text**: A gate for wet hulls.", "**Caption**: A dry hull."), (r) => assert.match(figure(r), /<figcaption>A dry hull\.</));
  read("a note without a caption", note("**Alternative text:** A gate for wet hulls."), (r) => assert.equal(figure(r), '<figure><img src="graphics/export/gate.png" alt="A gate for wet hulls."></figure>'));
  read("a note that does not fit its graphic is refused", note("**Alternative text:** Something else.", "**Caption:** x"), (r) => assert.deepEqual(codes(r), [["note-unclear", "block", 1, "graphics/export/gate.png"]]));
  read("a note with more below it is refused, because nothing may vanish", `${note("**Alternative text:** A gate for wet hulls.")}\n>\n> Keep this.`, (r) => assert.deepEqual(codes(r), [["note-unclear", "block", 1, "graphics/export/gate.png"]]));
  read("a quotation that names no file stays one", "> Says `me`.", (r) => assert.match(r.html, /<blockquote[^>]*><p[^>]*>Says <code>me<\/code>\.<\/p><\/blockquote>/));

  read("list items hold no paragraphs", "- a\n\n  b\n\n- c\n  - d\n\n1. x", (r) =>
    assert.equal(r.html.replace(/ data-line="\d+"/g, ""), '<main><ul data-loose=""><li>a<div>b</div></li><li>c<ul><li>d</li></ul></li></ul><ol><li>x</li></ol></main>'));
  read("a numbered list keeps its first number", "4. a\n5. b", (r) => assert.match(r.html, /<ol start="4"/));
  read("a table has a head and the direction of its columns", "| a | b |\n|---|--:|\n| 1 | 2 |", (r) =>
    assert.equal(r.html.replace(/ data-line="\d+"/g, ""), '<main><table data-columns="2"><thead><tr><th>a</th><th data-align="right">b</th></tr></thead><tbody><tr><td>1</td><td data-align="right">2</td></tr></tbody></table></main>'));
  read("a footnote stands where it is mentioned", "One[^1], again[^1], two[^b].\n\n[^1]: First *note*.\n\n    More.\n[^b]: Second.", (r) => {
    assert.match(r.html, /One<span class="footnote" data-of="\d+">First <em>note<\/em>\.<br>More\.<\/span>, again<sup class="footnote-again" data-of="\d+">1<\/sup>, two<span class="footnote" data-of="\d+">Second\.<\/span>\./);
    assert.deepEqual(r.texts.map((t) => t[0]).sort(), ["First note. More.", "One, again, two.", "Second."]);
  });
  read("a footnote may be written where it is mentioned", "One^[A *short* note.], two[^b].\n\n[^b]: Second.", (r) => {
    assert.deepEqual(r.findings, []);
    assert.match(r.html, /One<span class="footnote"[^>]*>A <em>short<\/em> note\.<\/span>, two<span class="footnote"[^>]*>Second\.<\/span>/);
  });
  read("a footnote that nobody mentions is refused", "One.\n\n[^z]: Lost.", (r) => assert.deepEqual(codes(r).map((c) => c.slice(0, 2)), [["footnote-unused", "block"]]));
  read("a footnote with a list is refused", "One[^1].\n\n[^1]: a\n\n    - b", (r) => assert.deepEqual(codes(r).map((c) => c.slice(0, 3)), [["footnote-refused", "block", 1]]));
  read("a comment without an end does not swallow the text", "One.\n\n<!-- doc: contents\n\nLost.", (r) => assert.deepEqual(codes(r).map((c) => c.slice(0, 3)), [["html-refused", "block", 3]]));
  read("a skip inside a list stays inside", "- a\n\n  <!-- doc: skip -->\n\n  b\n\n  <!-- doc: /skip -->\n\n- c", (r) => assert.deepEqual(r.texts.map((t) => t[0]), ["a", "c"]));
  read("struck text and code keep their form", "~~old~~ `a < b`\n\n```js\na && b\n```", (r) => assert.match(r.html, /<s>old<\/s> <code>a &lt; b<\/code><\/p><pre[^>]*><code>a &amp;&amp; b\n<\/code><\/pre>/));
  read("every visible text is known with its line", "# T\n\nA *b*\nc\n\n- d\n\n| e |\n|---|\n| f |", (r) => assert.deepEqual(r.texts, [["T", 1], ["A b c", 3], ["d", 6], ["e", 8], ["f", 10]]));
});
