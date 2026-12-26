import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { crc32, deflateSync } from "node:zlib";
import { assertAccessible, documentPython, documentText, kitDir, madeDocuments, pdfImages, pdfText, tempDir } from "./helpers.mjs";

const png = (width, height) => {
  // The smallest gray PNG of this size.
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    length.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.concat(Array(height).fill(Buffer.concat([Buffer.from([0]), Buffer.alloc(width, 128)]))))), chunk("IEND", Buffer.alloc(0))]);
};
const drawing = (size, font = "Bitter", more = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300"><desc>A</desc><text x="50" y="150" font-size="${size}" font-family="${font}">Label</text>${more}</svg>`;
const manifest = '{"graphics":{"own":{"exports":[]},"small":{"exports":[]}}}';

const words = "The hull dries for eleven weeks before anybody touches it with a brush. ";
const filled = `${words.repeat(4)}\n\n`.repeat(9);
const head = { harbor: "title: T\nlang: en\ndocument:\n  template: leaflet\n  icon: anchor", orchard: "title: T\nlang: en\ndocument:\n  template: almanac\n  picture: brand/pictures/rows.jpg\n  picture-alt: Rows\n  picture-marked: no" };

// [what, code, severity, the text found or null, text that fires, text that passes, CSS for both, more: a change of the
// settings for the text that fires, and other codes the same fault brings along]
const rows = {
  harbor: [
    ["a paragraph that the stylesheet hides", "text-lost", "block", /^Gone/, "## x\n\nGone text.", "There.", "h2 + p { display: none }"],
    ["a hidden table whose words also stand elsewhere", "text-lost", "block", /^(Year|Sum|2|15)$/, "In the Year the Sum was 2 of 15.\n\n| Year | Sum |\n|---|---|\n| 2 | 15 |", "In the Year the Sum was 2 of 15.", "table { display: none }"],
    ["text that opacity makes pale", "text-faded", "block", /Pale/, "## x\n\nPale text.", "Text.", "h2 + p { opacity: 0.2 }"],
    ["text that its box cuts off", "text-clipped", "block", /dries/, `<!-- doc: box -->\n\n## A\n\n${words.repeat(8)}`, "<!-- doc: box -->\n\n## A\n\nShort.", ".box { height: 20mm; overflow: hidden }"],
    ["text beyond the page", "text-outside", "block", /Out/, "## Out\n\na", "a", "h2 { margin-inline-start: -40mm }"],
    ["text close to the edge", "near-edge", "block", /Close/, "## Close\n\na", "a", "h2 { margin-inline-start: -22mm }"],
    ["a title that leaves its place", "slot-overflow", "block", /words|title/, "a", "a", "", { fires: (s) => s.replace("title: T", `title: ${words.repeat(4)}`), also: ["text-overlap", "contrast-low"] }],
    ["text over other text", "text-overlap", "block", /./, "## A\n\nText one.", "Text one.", "h2 { margin-block-end: -9mm }"],
    ["lines of a paragraph that stand on each other", "text-overlap", "block", /dries/, `## x\n\n${words.repeat(3)}`, words.repeat(3), "h2 + p { line-height: 0.4 }"],
    ["a first letter that floats, which the engine sets below the first line", "text-overlap", "block", /hull/, `## x\n\n${words.repeat(3)}`, words.repeat(3), "h2 + p::first-letter { float: left; font-size: 2em; line-height: 1 }"],
    ["text that a transform moves off the page", "text-outside", "block", /Moved/, "## x\n\nMoved.", "Text.", "h2 + p { transform: translateX(-300mm) }"],
    ["text that a transform makes too small", "type-too-small", "block", /Shrunk/, "## x\n\nShrunk.", "Text.", "h2 + p { transform: scale(0.5) }"],
    ["a word wider than its column", "word-too-wide", "block", /Wwwww/, "| a | b |\n|---|---|\n| Wwwwwwwwwwwwwwwwwwwwwwwwwwww | x |", "| a | b |\n|---|---|\n| W | x |", "table { table-layout: fixed; width: 40mm }", { also: ["text-overlap"] }],
    ["a character the fonts do not have", "font-missing", "block", /漢/, "Text 漢 more.", "Text more."],
    ["type that is too small", "type-too-small", "block", /tiny/, "## tiny", "tiny", "h2 { font-size: 6pt }"],
    ["text that is hard to read on its ground", "contrast-low", "block", /pale/, "## pale", "pale", "h2 { color: var(--role-field) }"],
    ["text on a ground that only the page shows", "contrast-low", "block", /dark/, "## dark", "dark", "h2 { background: var(--role-accent) }"],
    ["a picture that cannot be read", "picture-broken", "block", /broken\.png/, "![A](broken.png)", "![A](fine.png)"],
    ["a picture higher than a page", "picture-too-high", "block", /tall\.svg/, "![A](tall.svg)", "![A](fine.png)", "", { also: ["contrast-low"] }],
    ["a rule the engine does not know", "css-ignored", "warn", /gridy/, null, null, "p { gridy: 1 }"],
    ["a page that is nearly empty", "page-nearly-empty", "warn", null, "a\n\n<!-- doc: page-break -->\n\nb\n\n<!-- doc: page-break -->\n\nc", "a\n\n<!-- doc: page-break -->\n\nb"],
    ["lines that are too long", "line-too-long", "warn", null, words.repeat(24), words.repeat(9), "main p { font-size: 7.6pt }"],
    ["a heading at the foot of a page", "heading-alone", "warn", /Foot/, "## Foot\n\na", "a\n\n## Foot", "h2 { break-after: page }"],
    ["an introducing sentence at the foot of a page", "heading-alone", "warn", /follows:/, "This follows:\n\n- a", "This is it.\n\n- a", "main ul { break-before: page }"],
    ["more pages than the template wants", "too-many-pages", "warn", null, `a\n\n${"<!-- doc: page-break -->\n\nb\n\n".repeat(5)}`, "a", "", { also: ["page-nearly-empty"] }],
    ["a picture with too few pixels", "picture-coarse", "warn", /coarse\.png/, "![A](coarse.png)", "![A](fine.png)"],
  ],
  orchard: [
    ["labels of an own graphic that get too small", "graphic-too-small", "block", /small\.svg/, "![A](graphics/small.svg)", "![A](graphics/own.svg)"],
    ["labels of another graphic that get too small", "graphic-too-small", "warn", /foreign\.svg/, "![A](foreign.svg)", "![A](graphics/own.svg)"],
    ["a foreign font in a graphic from elsewhere", "font-missing", "warn", /./, "![A](font.svg)", "![A](graphics/own.svg)"],
    ["a font the kit does not have", "font-missing", "block", /./, "## other", "a", 'h2 { font-family: "Liberation Sans", sans-serif }'],
    ["a hint that a page break tore from its text", "heading-alone", "warn", /Hint/, "a\n\n<!-- doc: note -->\n\nHint.", "a\n\nHint.", '[data-block="note"] { break-before: page }', { also: ["page-nearly-empty"] }],
  ],
};
const files = {
  "tall.svg": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 900"><desc>A</desc><rect width="100" height="900" fill="#888"/></svg>',
  "graphics/own.svg": drawing(26),
  "graphics/small.svg": drawing(12),
  "graphics/manifest.json": manifest,
  "foreign.svg": drawing(12),
  "font.svg": drawing(26, "Liberation Sans"),
  "coarse.png": png(120, 60),
  "fine.png": png(900, 450),
  "broken.png": "no picture",
};
const sheet = { harbor: "leaflet", orchard: "almanac" };

// Every row has its own stylesheet, so each gets a template of its own in one kit. That makes one run per kit.
function change(kit) {
  return {
    json: (k) => {
      const [[name, template]] = Object.entries(k.documents.templates);
      if (kit === "orchard") template.blocks.note = { html: "documents/note.html", takes: "element" };
      for (const language of Object.values(k.documents.language)) language.labels ??= {};
      rows[kit].forEach((_, i) => {
        k.documents.templates[`row-${i}`] = { ...template, css: [...template.css, `documents/row-${i}.css`] };
        for (const language of Object.values(k.documents.language)) language.labels[`row-${i}`] = "Row";
      });
      assert.equal(name, sheet[kit]);
    },
  };
}
const kitFiles = (kit) => ({ ...files, ...Object.fromEntries(rows[kit].map((row, i) => [`kit/documents/row-${i}.css`, row[6] ?? ""])), "kit/documents/note.html": '<div data-slot="content"></div>' });

const shown = (f) => `${f.code} ${f.severity} page ${f.page}: ${f.text}. ${f.detail}`;

describe("documents: checks", { concurrency: 2 }, () => {
  for (const kit of ["harbor", "orchard"])
    describe(kit, () => {
      let made;
      const text = (i, body, edit = (s) => s) => `---\n${edit(head[kit]).replace(sheet[kit], `row-${i}`)}\n---\n\n${body ?? "a"}`;
      const results = () =>
        (made ??= madeDocuments(kit, Object.fromEntries(rows[kit].flatMap((row, i) => [[`fires ${i}`, text(i, row[4], row[7]?.fires)], [`passes ${i}`, text(i, row[5], row[7]?.passes)]])), { change: change(kit), files: kitFiles(kit) }));
      rows[kit].forEach(([what, code, severity, found, , passes, , row], i) => {
        test(what, async () => {
          const all = await results();
          const hits = all[`fires ${i}`].findings;
          assert.ok(hits.length, "nothing was found");
          const also = row?.also ?? []; // What the same fault brings along.
          assert.deepEqual([...new Set(hits.filter((f) => !also.includes(f.code)).map((f) => `${f.code} ${f.severity}`))], [`${code} ${severity}`], hits.map(shown).join("\n"));
          if (found) assert.match(hits.find((f) => f.code === code).text, found);
          if (passes !== null) assert.deepEqual(all[`passes ${i}`].findings.map(shown), []);
        });
      });
    });

  test("nine notes in the margin and a wide table: nothing overlaps, no note is torn", async () => {
    const notes = Array.from({ length: 9 }, (_, i) => `<!-- doc: aside text="Note ${i}: a fairly long remark in the margin that needs several lines, more than the short text beside it." -->\n\n${words.repeat(i % 3 ? 1 : 3)}`).join("\n\n");
    const table = `| Wide | Table |\n|---|---|\n${`| a | ${words} |\n`.repeat(6)}`;
    const { one } = await madeDocuments("orchard", { one: text("orchard", `${notes}\n\n${table}`) });
    assert.deepEqual(one.findings.map(shown), []);
    await assertAccessible(one.pdf);
  });

  test("long tables, loose lists, footnotes and a table row or code larger than a page end well", async () => {
    const table = (cell, rows) => `| A | B |\n|---|---|\n${`| ${cell} | b |\n`.repeat(rows)}`;
    const { long, lists, row, code } = await madeDocuments("harbor", {
      long: text("harbor", table("a", 90)),
      lists: text("harbor", "- a\n\n  b\n\n  > c\n\n- d\n  1. e\n\n     f\n- g[^1]\n\n[^1]: One.\n\n    Two."),
      row: text("harbor", table(words.repeat(90), 1)),
      code: text("harbor", `\`\`\`\n${"abcdefghij".repeat(40)}\n${"line\n".repeat(150)}\`\`\``),
    });
    assert.deepEqual([long, lists, row, code].flatMap((r) => r.findings).map(shown), []);
    assert.ok(long.info.pageCount >= 2);
    await assertAccessible(long.pdf, lists.pdf, row.pdf, code.pdf);
  });

  test("a heading whose number is set without its dot is not lost, but hidden wording is", async () => {
    const chapters = text("orchard", `## 1. Budding\n\n${words.repeat(20)}\n\n## 2. Grafting\n\n${words.repeat(20)}`);
    const shows = await madeDocuments("orchard", { one: chapters });
    assert.deepEqual(shows.one.findings.map(shown), []);
    const hides = await madeDocuments("orchard", { one: chapters }, { files: { "kit/documents/numbered.html": '<div><div data-slot="content"><span data-slot="number"></span> <span data-slot="wording" style="display: none"></span></div></div>' } });
    assert.deepEqual(hides.one.findings.filter((f) => f.code === "text-lost").map((f) => f.text), ["Budding", "Grafting"]);
  });

  test("a large first letter is part of its text, and code is not divided", async () => {
    const css = 'p::first-letter { font-size: 1.6em }';
    const { one } = await madeDocuments("harbor", { one: text("harbor", `Plain text.\n\n## A\n\n${words.repeat(3)}\n\n${"The variable `environment` counts. ".repeat(12)}\n\n\`\`\`\n${"environment=production ".repeat(12)}\n\`\`\``) }, { files: { "kit/documents/leaflet.css": readFileSync(join(kitDir("harbor"), "documents/leaflet.css"), "utf8") + css } });
    assert.deepEqual(one.findings.map(shown), []);
    assert.doesNotMatch(await pdfText(one.pdf), /environ?-|en-$|envi-|produc?-/m);
  });

  test("notes in the margin stand on the other side when a language is written from right to left", async () => {
    const change = { json: (k) => (k.documents.language.he = k.documents.language.en) };
    const source = text("orchard", Array.from({ length: 3 }, (_, i) => `<!-- doc: aside text="Note ${i}: a remark in the margin that needs several lines." -->\n\n${words}`).join("\n\n")).replace("lang: en", "lang: he");
    const css = "@page { margin: 24mm 20mm 22mm 72mm } .aside { margin-right: 0; margin-inline-end: -52mm }";
    const { one } = await madeDocuments("orchard", { one: source }, { change, files: { "kit/documents/almanac.css": readFileSync(join(kitDir("orchard"), "documents/almanac.css"), "utf8") + css } });
    assert.deepEqual(one.findings.map(shown), []);
  });

  test("pictures with more pixels than paper can show are reduced", async () => {
    const { one } = await madeDocuments("harbor", { one: text("harbor", "![A](huge.png)") }, { files: { "huge.png": png(3000, 1500) } });
    const resolutions = (await pdfImages(one.pdf)).split("\n").slice(2).filter(Boolean).map((line) => Number(line.trim().split(/\s+/)[12]));
    assert.ok(resolutions.length && resolutions.every((ppi) => ppi > 150 && ppi <= 201), String(resolutions));
  });

  test("transparent text is measured on a ground of many colors too", async () => {
    const code = `import checks
from types import SimpleNamespace as N
from PIL import Image
image = Image.new("RGB", (64, 16))
image.putdata([(i % 64,) * 3 for i in range(1024)])
page = N(get_objects=lambda **_: [], render=lambda scale: N(to_pil=lambda: image))
text = lambda alpha: N(x=0, top=0, right=63, base=16, color=(1, 1, 1, alpha), size=12, weight=400, text="Pale")
answer = [[f["code"] for f in checks.contrast([N(texts=[text(alpha)])], [page])] for alpha in (1, 0.1)]`;
    assert.deepEqual(await documentPython(code, null), [[], ["contrast-low"]]);
  });

  test("a number in the contents may stand in a box of its own", async () => {
    const css = '[data-part="contents"] .number { display: inline-block; width: 12mm }';
    const { one } = await madeDocuments("harbor", { one: text("harbor", "<!-- doc: contents -->\n\n## 1. One\n\na\n\n## 2. Two\n\nb") }, { files: { "kit/documents/leaflet.css": readFileSync(join(kitDir("harbor"), "documents/leaflet.css"), "utf8") + css } });
    assert.deepEqual(one.findings.map(shown), []);
  });

  test("a large file is named", async () => {
    const file = join(tempDir(), "a.pdf");
    const code = `import checks
answer = []
for size in (10_000_000, 10_000_001):
    open(job, "wb").truncate(size)
    answer.append([f["code"] for f in checks.weight(job)])`;
    assert.deepEqual(await documentPython(code, file), [[], ["file-large"]]);
  });

  test("text from right to left mirrors the page, and a script without spaces is set", async () => {
    const [arabic, japanese] = ["\u0647\u0630\u0627 \u0646\u0635 \u0639\u0631\u0628\u064a \u0642\u0635\u064a\u0631 \u0645\u0639 \u0631\u0642\u0645 42.", "\u3053\u308c\u306f\u65e5\u672c\u8a9e\u306e\u77ed\u3044\u6587\u7ae0\u3067\u3059\u3002"];
    const fonts = (k) => {
      for (const family of ["Noto Sans Arabic", "Noto Sans CJK JP"]) k.fonts.push({ family, installed: true, weight: "400 700", style: "normal", license: "OFL-1.1" });
      k.fallbackFonts = ["Noto Sans Arabic", "Noto Sans CJK JP"];
      for (const lang of ["ar", "ja"]) k.documents.language[lang] = { contents: "x", labels: { leaflet: "x" } };
    };
    const page = (lang, words) => text("harbor", `## ${words}\n\n${words.repeat(30)}`).replace("lang: en", `lang: ${lang}`).replace("title: T", `title: ${words}`);
    const { ar, ja } = await madeDocuments("harbor", { ar: page("ar", arabic), ja: page("ja", japanese) }, { change: { json: fonts } });
    assert.deepEqual([...ar.findings, ...ja.findings].map(shown), []);
    await assertAccessible(ar.pdf, ja.pdf);
  });

  for (const [kit, name] of [["harbor", "hull"], ["orchard", "orchard-year"]])
    test(`${kit}: the example has no finding`, async () => assert.deepEqual((await madeDocuments(kit, { one: documentText(name) })).one.findings.map(shown), []));
});

function text(kit, body) {
  return `---\n${head[kit]}\n---\n\n${body}`;
}
