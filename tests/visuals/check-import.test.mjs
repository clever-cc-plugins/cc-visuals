import assert from "node:assert/strict";
import { readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { checkImport } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-import.mjs";
import { contrast } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/color.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { makeManual } from "./fixtures/manual/make.mjs";
import { copySystem, runCli, systemFile, systemProject, tempDir } from "./helpers.mjs";

const { system } = await loadSystem(systemFile("quarry"), systemProject("quarry"));

const HEAD = "| # | Statement | Source | Place |\n| --- | --- | --- | --- |";
const row = (place, source = "book 1", statement = "Amber leads") => `| 1 | ${statement} | ${source} | ${place} |`;
const sources = (entries) => `| Source | Document | Pages |\n| --- | --- | --- |\n${Object.entries(entries).map(([name, pages]) => `| ${name} | A document, 2026 | ${pages} |`).join("\n")}`;
const table = (rows, { from = { book: 1 }, without = "" } = {}) => `# Taken over\n\n${sources(from)}\n\n${without}\n\n${HEAD}\n${[rows].flat().join("\n")}\n`;
const check = (rows, options) => checkImport(table(rows, options), system);
const short = ({ findings }) => findings.map(({ code, text }) => `${code}: ${text}`);

describe("the table of an import", () => {
  test("a complete table has no findings, and its rows are counted per kind of place", () => {
    const result = check([row("token: color.amber"), row("`rules: Color`"), row("rules: `basis`"), row("index: logos.main-light.file"), row("index: fonts[0].use"), row("index: precedence"), row("not taken over: an address for orders"), row("question"), row("question: which of the two codes?"), row("elsewhere: the letter template")]);
    assert.deepEqual(result.findings, []);
    assert.equal(result.rows, 10);
    assert.deepEqual(result.places, { token: 1, rules: 2, index: 3, "not taken over": 1, question: 2, elsewhere: 1 });
  });

  for (const [place, code] of [
    ["token: color.ambre", "place-unknown"],
    ["token: color", "place-unknown"], // A group.
    ["token: color.amber, color.rust", "place-unknown"],
    ["token: __proto__", "place-unknown"],
    ["rules: Logo", "place-unknown"],
    ["rules: constructor", "place-unknown"],
    ["index: logos.third", "place-unknown"],
    ["index: fonts[7]", "place-unknown"],
    ["index: fonts[00]", "place-unknown"],
    ["index: fonts.length", "place-unknown"],
    ["index: version.0", "place-unknown"],
    ["index: __proto__", "place-unknown"],
    ["index: constructor.name", "place-unknown"],
    ["index: fallbackFonts.", "place-unknown"],
    ["kit: frames", "place-unknown"],
    ["constructor: x", "place-unknown"],
    ["color.amber", "place-unknown"],
    ["../brand/logo.svg", "place-unknown"],
    ["", "row-incomplete"],
    ["token:", "row-incomplete"],
    ["token", "row-incomplete"],
    ["not taken over", "row-incomplete"],
    ["not taken over: -", "row-incomplete"],
    ["elsewhere:", "row-incomplete"],
  ])
    test(`the place "${place}" is ${code}`, () => assert.deepEqual(short(check(row(place))), [`${code}: row 1 (line 11)`]));

  test("an index without an order of sources has no place for it", async () => {
    const ferry = await loadSystem(systemFile("ferry"), systemProject("ferry"));
    assert.deepEqual(short(checkImport(table(row("index: precedence")), ferry.system)), ["place-unknown: row 1 (line 11)"]);
  });

  test("a section can stand in the second rules file, and only real headings count", async () => {
    const { project, file } = copySystem("quarry", { "design-system/design-system.json": (json) => json.rules.push("images.md") });
    writeFileSync(join(project, "design-system/images.md"), "\uFEFF# Images\r\n\r\n## **Clear** space ##\r\n\r\nUnderlined\r\n===\r\n\r\n```sh\r\n# Not a heading\r\n```\r\n\r\n<!--\r\n## Hidden\r\n-->\r\n\r\n#Hashtag\r\n");
    const two = (await loadSystem(file, project)).system;
    const unknown = (names) => checkImport(table(names.map((name) => row(`rules: ${name}`))), two).findings.map(({ detail }) => detail.match(/"(.*?)"/)[1]);
    assert.deepEqual(unknown(["Images", "Clear space", "Underlined", "Decisions", "Not a heading", "Hidden", "Hashtag"]), ["Not a heading", "Hidden", "Hashtag"]);
  });

  test("headings are compared as a reader sees them, and what is none does not count", () => {
    const names = (text, name) => {
      const file = join(tempDir(), "rules.md");
      writeFileSync(file, text);
      return checkImport(table(row(`rules: ${name}`)), { ...system, rules: [file] }).findings.length === 0;
    };
    for (const text of ["## [Logo](logo.md)", "## _Logo_", "## `Logo` ##", "Logo\n---", "---\ntitle: x\n---\n# Logo", "```a``` is code\n\n# Logo", "- ```\n  x\n  ```\n\n# Logo", "<div>\n\n# Logo", "<!-- a -->\n# Logo"]) assert.ok(names(text, "logo"), text);
    assert.ok(names("## Logo &amp; icons", "Logo & icons"));
    assert.ok(names("## snake_case", "snake_case") && !names("## snake_case", "snakecase"));
    for (const text of ["---\ntitle: x\nLogo\n---", "---\n\nLogo\n---", "---\n# Logo\n---", "- Logo\n---", "> Logo\n---", "<pre>\n\n# Logo\n</pre>", "<div>\n# Logo\n</div>", "<!-- a --> <!--\n# Logo\n-->", "- ```\n\n  # Logo", "- ```\n```\n# Logo\n```", "    # Logo", "```\n# Logo"]) assert.ok(!names(text, "Logo"), text);
  });

  test("a field of the index without a value is no place", async () => {
    const index = { ...system.index, precedence: [], icons: {}, logos: { main: null, "a.b": { alt: "A" } }, version: " " };
    for (const field of ["precedence", "icons", "logos.main", "version", "logos.a.b"]) assert.deepEqual(short(checkImport(table(row(`index: ${field}`)), { ...system, index })), ["place-unknown: row 1 (line 11)"], field);
    assert.match(checkImport(table(row("index: logos.a.b")), { ...system, index }).findings[0].detail, /dot in it/);
    assert.deepEqual(check([row("index: fonts"), row("index: sources.original.copy")]).findings, []);
  });

  test("a rules file that cannot be read is named", async () => {
    const { project, file } = copySystem("quarry");
    writeFileSync(join(project, "design-system/design-system.md"), Buffer.from([0x23, 0x20, 0xff, 0xfe]));
    const { findings } = checkImport(table(row("rules: Color")), (await loadSystem(file, project)).system);
    assert.match(findings[0].detail, /UTF-8/);
    assert.match(findings[0].text, /design-system\.md$/);
  });
});

describe("the pages of an import", () => {
  const gaps = (rows, options) => check(rows, options).findings.map(({ code, text, detail }) => [code, text, detail.match(/Page.*?\d(?= )/)?.[0]]);

  test("single pages, ranges, lists and several sources count, also with a remark", () => {
    const from = { book: 12, chart: 3 };
    const rows = [row("question", "book 1"), row("question", "book p. 2, 4–6; chart 1"), row("question", "book 3 (caption), chart pp. 2-3"), row("question", "`book` pages 7 — 9")];
    assert.deepEqual(check(rows, { from, without: "Pages without a statement: book 10, 11–12." }).findings, []);
  });

  test("pages that occur nowhere are named for each source, and far ranges cost nothing", () => {
    assert.deepEqual(gaps([row("question", "book 1, 5-7"), row("question", "book 6")], { from: { book: 12, chart: 1 } }), [
      ["page-missing", "book", "Pages 2–4, 8–12"],
      ["page-missing", "chart", "Page 1"],
    ]);
    const start = Date.now();
    assert.equal(gaps(Array(5000).fill(row("question", "book 1-999998")), { from: { book: 999999 } })[0][2], "Page 999999");
    assert.ok(Date.now() - start < 2000);
  });

  test("a page that the source does not have is an error, also in a range and among the pages without a statement", () => {
    for (const source of ["book 4", "book 0", "book 1-4"]) assert.match(JSON.stringify(check([row("question", "book 1–3"), row("question", source)], { from: { book: 3 } }).findings), /^\[\{"code":"page-missing".*"row 1 \(line 12\)".*has pages 1 to 3.*\}\]$/, source);
    const { findings } = check(row("question", "book 1–3"), { from: { book: 3 }, without: "Pages without a statement: book 9" });
    assert.deepEqual(findings.map(({ code, text }) => [code, text]), [["page-missing", "line 7"]]);
  });

  test("a page that is both without a statement and the source of a row is a finding", () => {
    const { findings } = check([row("question", "book 3"), row("question", "book 12–13")], { from: { book: 20 }, without: "Pages without a statement: book 1–12, 14–20" });
    assert.deepEqual(findings.map(({ code, text }) => [code, text]), [["page-missing", "book 3"], ["page-missing", "book 12"]]);
    assert.match(findings[0].detail, /row 1 \(line 11\).*line 7/);
    const start = Date.now();
    assert.ok(check(Array(20_000).fill(row("question", "book 1-9999")), { from: { book: 9999 }, without: `Pages without a statement: book ${Array(20_000).fill("1-9999").join(", ")}` }).findings.length <= 51);
    assert.ok(Date.now() - start < 5000);
  });

  test("each part behind a ; names its source, and a break or a ; at the end is no harm", () => {
    const from = { book: 2, chart: 1, notes: "none" };
    const rest = row("question", "book 1-2, chart 1; notes");
    for (const source of ["book 1;", "book 1<br>chart 1", "book 1;<br/>chart 1;", "notes, part 2; book 1"]) assert.deepEqual(check([rest, row("question", source)], { from }).findings, [], source);
    for (const source of ["notes; chrt 7", "book 1; 2", "(caption)", "<br>"]) assert.deepEqual(short(check([rest, row("question", source)], { from })), ["row-incomplete: row 1 (line 14)"], source);
  });

  test("a source that cannot be read is an incomplete row", () => {
    for (const source of ["", "book", "book 3-1", "book one", "other 1", "1", "__proto__ 1", "book 1 and 2", "book 1, other 1"]) assert.ok(short(check(row("question", source))).includes("row-incomplete: row 1 (line 11)"), source);
  });

  test("a source without pages has to occur once", () => {
    const from = { book: 1, rules: "none" };
    assert.deepEqual(check([row("question"), row("question", "rules, section on color"), row("question", "rules")], { from }).findings, []);
    assert.deepEqual(short(check(row("question"), { from })), ["page-missing: rules"]);
    assert.deepEqual(short(check(row("question"), { from, without: "Pages without a statement: rules" })), ["page-missing: rules"]);
  });

  test("the line with pages without a statement may be a list item, bold or wrapped", () => {
    for (const without of ["- Pages without a statement: book 1 (cover),\n  3", "**Pages without a statement:** book 1, 3", "# Pages\npages without a statement: book 1\n\nPages without a statement: book 3"]) assert.deepEqual(check(row("question", "book 2"), { from: { book: 3 }, without }).findings, [], without);
  });

  test("the line with pages without a statement may say that there are none", () => {
    for (const none of ["none", "None."]) assert.deepEqual(check(row("question"), { without: `Pages without a statement: ${none}` }).findings, []);
  });

  test("the sources have to be there, each once and with its number of pages", () => {
    assert.match(checkImport(`${HEAD}\n${row("question")}\n`, system).findings[0].detail, /\| Source \| Document \| Pages \|/);
    for (const [name, pages] of [["book", ""], ["book", "many"], ["book", "0"], ["book", "-3"], ["", "3"], ["two words", "3"], ["a".repeat(41), "3"], ["book(2019)", "3"], ["7", "3"]]) assert.ok(short(checkImport(`${sources({ [name]: pages })}\n\n${HEAD}\n${row("question")}\n`, system)).includes("row-incomplete: line 3"), `${name}/${pages}`);
    assert.ok(short(checkImport(`${sources({ book: 1, Book: 1 })}\n\n${HEAD}\n${row("question")}\n`, system)).includes("row-incomplete: line 4"));
  });
});

describe("the color codes of an import", () => {
  const AMBER = "token: color.amber"; // #e39a2d
  const codes = (statement, place = AMBER) => check(row(place, "book 1", statement)).findings.map(({ code, detail }) => [code, detail.match(/gives (.+?), but/)?.[1]]);

  test("a code that is not the color of the token is a finding with row, page, both values and token", () => {
    const { findings } = check(row(AMBER, "book 1 (fan)", "Amber has #1F5A66"));
    assert.deepEqual(short({ findings }), ["color-differs: row 1 (line 11)"]);
    assert.equal(findings[0].severity, "block");
    for (const part of ["book 1 (fan)", "#1F5A66", "color.amber", "#e39a2d", "not taken over:"]) assert.ok(findings[0].detail.includes(part), part);
  });

  test("the same color is no finding, in whatever notation", () => {
    for (const same of ["#E39A2D", "`#e39a2dff`", "HEX E39A2D", "hex: e39a2d", "HEX-Code E39A2D, RGB 227 / 154 / 45", "rgb(227, 154, 45)", "RGB(227 154 45 / 100%)", "rgb(89.02% 60.39% 17.65%)"]) assert.deepEqual(codes(`Amber: ${same}.`), [], same);
    assert.deepEqual(codes("White is #FFF or #FFFFFF", "token: color.white"), []);
  });

  test("each code of a statement is compared, and only what is a code", () => {
    assert.deepEqual(codes("Amber: HEX E39A2E, #e39a2d, rgb(227, 154, 44), hsl(0 0% 0%) and #0008"), [["color-differs", "HEX E39A2E, rgb(227, 154, 44), hsl(0 0% 0%), #0008"]]);
    for (const none of ["CMYK 8 / 44 / 90 / 0, Pantone Sample 100 C", "The facade, E39A2E and 123456", "see page#abc or &#8203;", "a #e39a2dx", "HEX 1F5A667", "rgb(1, 2)", "RGB 31 / 90 / 1020", "RGB 0.12, 0.35, 0.40", "HEX E39A2D, facade"]) assert.deepEqual(codes(none), [], none);
  });

  test("the usual spellings of a manual are read", () => {
    for (const other of ["RGB (32, 93, 107)", "RGB 32 / 93 / 107", "HEX#205D6B", "Hex-Wert 205D6B", "HEX (205D6B)", "HEX – 205D6B", "HEX: #205D6B"]) assert.deepEqual(codes(`Amber ${other}`), [["color-differs", other.replace(/\)$/, (end) => (other.startsWith("RGB") ? end : ""))]], other);
    for (const second of ["205D6B", "FFAACC"]) assert.deepEqual(codes(`HEX E39A2D / ${second}`), [["color-differs", second]]);
    for (const same of ["RGB (227, 154, 45)", "RGB 227/154/45", "RGB 227.154.45.", "HEX (E39A2D)", "HEX E39A2D / #e39a2d"]) assert.deepEqual(codes(same), [], same);
    assert.deepEqual(codes("Amber #E39A2 or #E39A2D0"), [["color-differs", "#E39A2, #E39A2D0"]]); // A digit too few or too many.
  });

  test("RGB with a letter before each number, with - or | between them and as sRGB is read, also beside a right HEX code", () => {
    for (const spell of [
      (r, g, b) => `R ${r} G ${g} B ${b}`,
      (r, g, b) => `R: ${r}, G: ${g}, B: ${b}`,
      (r, g, b) => `R${r}/G${g}/B${b}`,
      (r, g, b) => `r=${r} g=${g} b=${b}`,
      (r, g, b) => `R ${r} \\| G ${g} \\| B ${b}`,
      (r, g, b) => `RGB: R ${r} / G ${g} / B ${b}`,
      (r, g, b) => `RGB (R ${r}, G ${g}, B ${b})`,
      (r, g, b) => `sRGB ${r}/${g}/${b}`,
      (r, g, b) => `sRGB (${r}, ${g}, ${b})`,
      (r, g, b) => `RGB ${r}-${g}-${b}`,
      (r, g, b) => `RGB ${r} – ${g} – ${b}`,
      (r, g, b) => `rgb: ${r}\\|${g}\\|${b}`,
      (r, g, b) => `RGB (${r}/${g}/${b})`,
      (r, g, b) => `RGB ${r} / ${g} / ${b}`,
    ]) {
      const [right, wrong] = [spell(227, 154, 45), spell(99, 99, 99)];
      const { findings, uncompared } = check(row(AMBER, "book 1", `Amber #E39A2D, ${right}.`));
      assert.deepEqual([findings, uncompared.count], [[], 0], right);
      assert.deepEqual(codes(`Amber #E39A2D, ${wrong}.`).map(([code]) => code), ["color-differs"], wrong);
    }
  });

  test("numbers that are no RGB code are not taken for one", () => {
    for (const none of ["C 80 M 20 Y 30 K 10", "C80/M20/Y30/K10", "CMYK 80-20-30-10", "RAL 3005, RAL 300 50 20", "Pantone 99-99 C", "99-99-99", "since 2026-12-01", "RGB 2026-12-01", "99 | 99 | 99".replaceAll("|", "\\|"), "24 x 36 x 48 mm", "class B 4, then R 5", "R 5 and B 4", "B 99 G 99 R 99", "R 0.1 G 0.2 B 0.3", "R 12 % G 35 % B 40 %", "R 12 G 35 B 40 %", "R 99 G 99 B 1999", "FR 99 G 99 B 99", "color(srgb 1 0 0)"]) assert.deepEqual(codes(`Amber #E39A2D, ${none}`), [], none);
  });

  test("whole numbers stay exact beside a transparency in percent", () => {
    for (const given of ["rgb(226 154 45 / 100%)", "rgb(226, 154, 45, 100%)", "rgb(226 154 45 / 1)"]) assert.deepEqual(codes(`Amber ${given}`), [["color-differs", given]]);
    for (const given of ["rgb(227 154 45 / 100%)", "rgb(89% 60% 18% / 100%)"]) assert.deepEqual(codes(`Amber ${given}`), [], given);
  });

  test("a number with # can be told from a color", () => {
    assert.match(check(row(AMBER, "book 1", "Amber, order #3005")).findings[0].detail, /is no color.*without #/);
    assert.doesNotMatch(check(row(AMBER, "book 1", "Amber #1F5A66")).findings[0].detail, /without #/);
    assert.deepEqual(codes("Amber #E39A2D, order 3005"), []);
  });

  test("a code that is printed with rounded numbers is the same color, and whole numbers and digits are exact", () => {
    const { project, file } = copySystem("quarry", { "design-system/own.tokens.json": (json) => Object.assign(json.color.amber.$value, { components: [0.1216, 0.3529, 0.4], hex: "#1f5a66" }) });
    return loadSystem(file, project).then(({ system: blue }) => {
      const found = (statement) => checkImport(table(row(AMBER, "book 1", statement)), blue).findings.length;
      for (const same of ["hsl(190, 53%, 26%)", "hsl(190.1 53.4% 26.1%)", "oklch(43.5% 0.062 211)", "oklch(0.44 0.06 211)", "oklab(0.435 -0.053 -0.032)", "rgb(12% 35% 40%)", "oklch(44% 0.062 211)", "oklch(43.5% 0.06 211)", "oklab(0.44 -0.053 -0.032)", "hsl(190.1, 53%, 26%)", "rgb(12%, 35.3%, 40%)", "oklch(43.5% 16% 211)"]) assert.equal(found(same), 0, same);
      for (const other of ["hsl(190, 53%, 29%)", "hsl(200, 53%, 26%)", "oklch(46% 0.062 211)", "oklch(43.5% 0.062 230)", "oklch(43.5% 0.09 211)", "oklab(0.435 -0.02 -0.032)", "rgb(31, 90, 103)", "RGB 31 / 91 / 102", "#1f5a67", "hsl(190 53% 26% / 50%)", "rgb(15% 35% 40%)"]) assert.equal(found(other), 1, other);
    });
  });

  test("rows of a color in which no code was compared are counted and named", () => {
    const { findings, uncompared } = check([row(AMBER), row(AMBER, "book 1", "Amber CMYK 8 / 44 / 90 / 0"), row(AMBER, "book 1", "HEX E39A2D"), row("question"), row("rules: Color")]);
    assert.deepEqual([findings, uncompared], [[], { count: 2, rows: ["row 1 (line 11)", "row 1 (line 12)"] }]);
    const isCounted = (statement) => check(row(AMBER, "book 1", statement)).uncompared.count === 1;
    for (const unread of ["#E39A2D, RGB 12 % / 35 % / 40 %", "#E39A2D, RGB 0.89 / 0.6 / 0.18", "#E39A2D, RGB values: see the chart", "#E39A2D, sRGB unknown", "RGB 227/154/45, HEX see the chart", "RGB 227/154/45, Hexcode E39A2E", "#E39A2D, RGB(227, 154)", "#E39A2D, R/G/B 99/99/99", "#E39A2D, R, G, B: 99, 99, 99", "#E39A2D, Red 99 Green 99 Blue 99", "#E39A2D, Rot: 99, Grün: 99, Blau: 99", "#E39A2D, R 12 % G 35 % B 40 %", "#E39A2D, R 0.1 G 0.2 B 0.3"]) assert.ok(isCounted(unread), unread);
    for (const read of ["HEX #E39A2D, RGB 227/154/45", "RGB and HEX: R 227 G 154 B 45, #E39A2D", "#E39A2D in a hexagon", "#E39A2D, CMYK 8 / 44 / 90 / 0", "#E39A2D, C 80 M 20 Y 30 K 10", "#E39A2D, rows 3, groups 4", "#E39A2D in red, green and blue", "#E39A2D, R/B 5"]) assert.ok(!isCounted(read), read);
    const many = check(Array(60).fill(row(AMBER))).uncompared;
    assert.deepEqual([many.count, many.rows.length], [60, 50]);
  });

  test("the message names the way out for the code of another color", () => {
    const [{ detail }] = check(row(AMBER, "book 1", "Amber #e39a2d stands on paper #F6F3EC")).findings;
    assert.match(detail, /#F6F3EC, but.*another color.*row of its own.*rules:/);
  });

  test("references are resolved, transparency counts, and tokens that are no color are left alone", () => {
    assert.deepEqual(codes("Granite #343C41", "token: color.granite"), []);
    assert.equal(codes("Granite #343C42", "token: color.granite").length, 1);
    assert.equal(codes("Amber #e39a2d80").length, 1);
    const size = [...system.tokens].find(([, { type }]) => type === "dimension")[0];
    assert.deepEqual(codes("Measured beside #1F5A66", `token: ${size}`), []);
  });

  test("a code that was decided against stands in a row with another place", () => {
    for (const place of ["question", "not taken over: page 3 counts, decided on 2027-01-02", "rules: Color"]) assert.deepEqual(codes("Amber has #1F5A66", place), [], place);
  });
});

describe("the form of the table", () => {
  test("a | inside a statement needs a backslash, or the row is named", () => {
    assert.deepEqual(check(row("token: color.amber", "book 1", "Write Name \\| Place, or `a \\| b`")).findings, []);
    assert.deepEqual(short(check(row("token: color.amber", "book 1", "Write Name | Place"))), ["row-incomplete: row 1 (line 11)", "page-missing: book"]);
  });

  test("no cell may be empty, also in columns that the check does not need", () => {
    const wide = (document, original) => `| Source | Document | Pages |\n| --- | --- | --- |\n| book | ${document} | 1 |\n\n| # | Statement | Original | Source | Place |\n| --- | --- | --- | --- | --- |\n| 1 | Calm | ${original} | book 1 | question |\n`;
    assert.deepEqual(checkImport(wide("A manual", "Ruhig"), system).findings, []);
    for (const [given, place, column] of [[wide("", "Ruhig"), "line 3", "Document"], [wide("A manual", "…"), "row 1 (line 7)", "Original"]]) {
      const { findings } = checkImport(given, system);
      assert.deepEqual(short({ findings }), [`row-incomplete: ${place}`]);
      assert.match(findings[0].detail, new RegExp(`Nothing stands under ${column}\\.`));
    }
  });

  test("rows that a formatter has wrapped or padded are read as one", () => {
    const wrapped = ["|  1  | Amber leads, and it", "never stands", "as text | book", "1 |", "rules: Color |", "| 2 | The box", "| book 2 | not taken over:", "an address |", "| 3 | Calm | book 3 | question", "|"];
    const result = check(wrapped, { from: { book: 3 } });
    assert.deepEqual(result.findings, []);
    assert.deepEqual([result.rows, result.places.rules, result.places.question], [3, 1, 1]);
  });

  test("Windows line endings change nothing", () => assert.deepEqual(checkImport(table([row("question"), row("rules: Color")]).replaceAll("\n", "\r\n"), system).findings, []));

  test("no cell of a row may be empty, and none may be missing", () => {
    for (const broken of ["|  | Amber | book 1 | question |", "| 1 |  | book 1 | question |", "| 1 | … | book 1 | question |", "| 1 | Amber | book 1 |", "| | | | |"]) assert.equal(check([row("question"), broken]).findings[0].code, "row-incomplete", broken);
    // Without its last | a row takes the next one with it, which is never silent.
    assert.equal(check(["| 1 | Amber | book 1 | question", row("question")]).findings[0].code, "row-incomplete");
  });

  test("the table can have parts and more columns", () => {
    const parts = `${table(row("question"), { from: { book: 2 } })}\n## Next portion\n\n| # | Statement | Original | Source | Place |\n|---|:---|---|---|---|\n| 2 | Calm | Ruhig | book 2 | rules: Basis |\n`;
    const result = checkImport(parts, system);
    assert.deepEqual([result.findings, result.rows], [[], 2]);
  });

  test("rows outside of a table and tables with other columns are never passed over in silence", () => {
    for (const extra of [`\n${row("question")}`, "\n| # | Statment | Source | Place |\n| --- | --- | --- | --- |\n| 1 | x | book 1 | question |", `\n| # | Statement | Source | Place |\n${row("question")}`]) assert.deepEqual(short(check([row("question"), extra])), ["row-incomplete: line 13"], extra);
  });

  const after = (text) => short(checkImport(`${table(row("question"))}\n${text}\n`, system));
  const second = table(row("token: nope", "book 99")).split("\n").slice(8).join("\n");

  for (const [name, text, lines] of [
    ["without outer signs", "# | Statement | Source | Place\n--- | --- | --- | ---\n2 | Never turn | book 99 | token: nope", [13, 14]], // Its head is a heading in Markdown.
    ["alone and without its first sign", "2 | Never turn | book 99 | token: nope |", [13]],
    ["in a quotation", "> | # | Statement | Source | Place |\n> | --- | --- | --- | --- |\n> | 2 | Never turn | book 99 | token: nope |", [13]],
    ["in an entry of a list", "- | 2 | Never turn | book 99 | token: nope |", [13]],
    ["below text", "Some text\n2 | Never turn | book 99 | token: nope", [14]],
    ["indented like code", second.replace(/^/gm, "    "), [13]],
    ["in a comment of one line", "<!-- | 2 | Never turn | book 99 | token: nope | -->", [13]],
    ["in code of one line", "`2 | Never turn | book 99 | token: nope`", [13]],
  ])
    test(`a row ${name} is refused with its line`, () => assert.deepEqual(after(text), lines.map((line) => `row-incomplete: line ${line}`)));

  for (const [name, text] of [
    ["a code block", "```\nsome code\n```"],
    ["a code block that is never closed", "```"],
    ["code of one line that looks like the beginning of a block", "```color.amber``` is the main color."],
    ["a code block in a list", "- ```\n  some code\n  ```"],
    ["a code block in a quotation", "> ~~~"],
    ["a comment of several lines", "<!--\n\n-->"],
    ["a comment behind another one", "<!-- a --> <!--"],
    ["HTML", "<div hidden>"],
  ])
    test(`${name} is refused, because it could hide rows`, () => {
      const found = after(`${text}\n\n${second}`);
      assert.ok(found.includes("row-incomplete: line 13"), found.join());
      assert.ok(found.some((each) => each.startsWith("place-unknown")), "the rows behind it are read all the same");
    });

  test("other text may stand beside the table", () => assert.deepEqual(after("<!-- prettier-ignore -->\nSee <https://example.com> and `a \\| b`.\n\n- One ```code``` entry\n\n> A quotation"), []));

  test("a heading directly below a table ends it, and text there is named with the empty line it needs", () => {
    assert.deepEqual(after("").concat(short(check([row("question"), "## Next", "", "Text"]))), []);
    assert.match(check([row("question"), "Text"]).findings[0].detail, /empty line/);
  });

  test("a table with the same column twice is refused", () => assert.deepEqual(after("| # | Statement | Source | Place | Place |\n|-|-|-|-|-|\n| 2 | x | book 1 | question | token: nope |"), ["row-incomplete: line 13"]));

  test("a cell that only looks empty is empty", () => {
    for (const nothing of ["&nbsp;", "<br>", "<br />", "<!-- TODO -->", "&#8203;", "<b></b>"]) {
      assert.deepEqual(short(check(row("question", "book 1", nothing))), ["row-incomplete: row 1 (line 11)"], nothing);
      assert.deepEqual(short(check(row(`not taken over: ${nothing}`))), ["row-incomplete: row 1 (line 11)"], nothing);
    }
    assert.deepEqual(check(row("question", "book 1", "Size < 3 &amp; > 1")).findings, []);
  });

  test("a table without rows is not finished", () => {
    for (const text of [table([], { without: "Pages without a statement: book 1" }), `${sources({ book: 1 })}\n\nPages without a statement: book 1`]) assert.deepEqual(short(checkImport(text, system)), ["row-incomplete: statements"]);
    assert.ok(checkImport("", system).findings.length);
  });

  test("twenty thousand rows are read quickly, and not all of their problems are listed", () => {
    for (const rows of [Array(20_000).fill(row("token: nope")), Array(20_000).fill("| x"), [`| 1 | ${"a \\".repeat(200_000)} | book 1 | question |`], [`| 1 | ${" ".repeat(200_000)}x | ${"book ".repeat(200_000)} | ${"`(".repeat(200_000)} |`]]) {
      const start = Date.now();
      const { findings } = check(rows);
      assert.ok(Date.now() - start < 5000);
      assert.ok(findings.length <= 102);
    }
    const many = Object.fromEntries(Array.from({ length: 10_000 }, (_, i) => [`s${i}`, 1]));
    const start = Date.now();
    assert.ok(check(Array(10_000).fill(row("question", "s1 x")), { from: many }).findings.length <= 102);
    assert.ok(Date.now() - start < 5000, "many sources");
    const last = check(Array(1000).fill(row("token: nope"))).findings.at(-1);
    assert.deepEqual([last.code, last.detail.match(/^950 more/)?.[0]], ["place-unknown", "950 more"]);
  });
});

describe("the command check-import", () => {
  const setUp = (text) => {
    const { project, file } = copySystem("quarry");
    const path = join(dirname(file), "import.md");
    writeFileSync(path, text);
    return { project, file, path, run: (target = path, ...more) => runCli(["check-import", target, "--system", file, "--project", project, ...more]) };
  };

  test("ends with 0 and counts what is open, or with 1 for a finding", async () => {
    const open = await setUp(table([row("question"), row("token: color.amber")])).run();
    assert.deepEqual([open.code, open.json.findings, open.json.rows, open.json.places.question], [0, [], 2, 1], open.stderr);
    const wrong = await setUp(table(row("token: nope"))).run();
    assert.deepEqual([wrong.code, wrong.json.findings[0].code], [1, "place-unknown"]);
  });

  test("wrong usage ends with 2, also for a table outside of the project", async () => {
    const { project, file, path, run } = setUp(table(row("question")));
    const outside = join(tempDir(), "import.md");
    writeFileSync(outside, table(row("question")));
    const link = join(project, "link.md");
    symlinkSync(outside, link);
    for (const [target, reason] of [[outside, /outside the project/], [link, /outside the project/], [join(project, "no.md"), /does not exist/], [file, /must be one of/]]) {
      const { code, stderr } = await run(target);
      assert.equal(code, 2, target);
      assert.match(stderr, reason);
    }
    assert.match((await runCli(["check-import", path])).stderr, /needs --system/);
  });

  test("a damaged system, a table in another encoding and one that is too large are errors", async () => {
    const { file, path, run } = setUp(table(row("question")));
    writeFileSync(path, Buffer.from([0xff, 0xfe, 0x23]));
    assert.match((await run()).json.errors[0].message, /UTF-8/);
    writeFileSync(path, Buffer.alloc(5 * 1024 * 1024 + 1, "a"));
    const large = await run();
    assert.deepEqual([large.code, large.json.errors[0].message], [1, "the file is larger than 5 MB, and no more is read; split the import by source"]);
    writeFileSync(file, "{}");
    assert.equal((await run()).json.errors[0].field, "schema");
  });
});

describe("the invented manual", () => {
  test("is the same each time and has its traps", async () => {
    const [one, two] = [tempDir(), tempDir()].map((dir) => join(dir, "manual.pdf"));
    await makeManual(one);
    await makeManual(two);
    assert.ok(readFileSync(one).equals(readFileSync(two)));
    assert.ok(statSync(one).size < 100_000);
    const { code, json, stderr } = await runCli(["pages", one, "--text", "--data", tempDir()]);
    assert.equal(code, 0, stderr);
    assert.deepEqual([json.pages.length, json.texts.length], [12, 12]);
    const pagesWith = (text) => json.texts.flatMap((page, i) => (page.includes(text) ? [i + 1] : []));
    assert.equal(json.texts[0].replace(/\s+/g, " "), "Loamere Tileworks Brand manual");
    for (const [text, pages] of [["1F5A66", [3]], ["205D6B", [9]], ["Kiln red", [4]], ["A8432F", []], ["168", []], ["Pantone", [3]], ["CMYK", [3]], ["counts first", [2]], ["written consent", [8]], [".dotx", [10]], ["25 mm", [9]], ["orders@example.com", [12]], ["quotes stand on it in clay", [11]], ["clear space", []]]) assert.deepEqual(pagesWith(text), pages, text);
    assert.equal(json.texts[5].replace(/\s|Loamere/g, ""), "Notlikethis6"); // What is wrong is only crossed out.
    assert.ok(contrast("#e9b949", "#f6f3ec") < 3);
  });

  test("a table for it is complete, and a row that is taken out leaves its page open", () => {
    const rows = Array.from({ length: 11 }, (_, i) => row("question", `book ${i + 2}`));
    const options = { from: { book: 12 }, without: "Pages without a statement: book 1" };
    assert.deepEqual(check(rows, options).findings, []);
    assert.match(check(rows.toSpliced(6, 1), options).findings[0].detail, /^Page 8 occurs in no row/);
  });
});
