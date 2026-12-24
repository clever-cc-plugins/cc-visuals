import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFacts, extractNumbers } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-facts.mjs";

test("number formats are equal", () => {
  for (const [text, language] of [["1.200,5", "de"], ["1,200.5", "en"], ["1200.5", "en"], ["1\u202f200,5", "de"], ["1\u00a0200,5", "de"], ["1.200,50", "de"]])
    assert.deepEqual(extractNumbers(text, language), ["1200.5"], text);
  assert.deepEqual(extractNumbers("1.200 und 1.200.500", "de"), ["1200", "1200500"]);
  assert.deepEqual(extractNumbers("about 40% of 7.5", "en"), ["40", "7.5"]);
});

test("dates, versions, names and list markers", () => {
  assert.deepEqual(extractNumbers("1. Erstens\n2. Zweitens", "de"), []);
  assert.deepEqual(extractNumbers("1) First\n  2) Second", "en"), []);
  assert.deepEqual(extractNumbers("am 24.12.2026", "de"), ["24.12.2026"]);
  assert.deepEqual(extractNumbers("on 2026-12-24 with 1.2.3", "en"), ["2026-12-24", "1.2.3"]);
  assert.deepEqual(extractNumbers("H2O, B2B and MP3", "en"), []);
});

const plan = (rows) => `# Plan\n\n## Facts\n\n| Fact | Source |\n| --- | --- |\n${rows}\n\n## Pages\n\n999 is not a fact\n`;
const check = (input) => checkFacts({ planMd: plan("| 40 of 1,200 boats on 24.12.2026 | https://example.org/report |"), postMd: "", visibleText: [], language: "en", ...input });

test("a number needs a fact, in the visual and in the post text", () => {
  const found = check({ postMd: "We saw 41 boats.", visibleText: [{ page: 2, slot: "title", text: "999 boats" }, { page: 2, slot: "centre", text: "40 boats" }] });
  assert.deepEqual(found.map((f) => [f.code, f.severity, f.page, f.slot, f.text]), [
    ["number-unsourced", "block", 2, "title", "999"],
    ["number-unsourced", "block", 0, "post", "41"],
  ]);
});

test("facts may be written in another format than the text", () => {
  assert.deepEqual(check({ language: "de", postMd: "1.200 Boote, davon 40, gezählt am 24. Dezember 2026" }), []);
});

test("a fact without a source is reported", () => {
  const found = checkFacts({ planMd: plan("| 12 boats |  |"), postMd: "", visibleText: [], language: "en" });
  assert.deepEqual(found.map((f) => [f.code, f.severity, f.text]), [["fact-without-source", "block", "12 boats"]]);
});

test("without a fact list every number is unsourced", () => {
  assert.deepEqual(checkFacts({ planMd: "", postMd: "7 boats", visibleText: [], language: "en" }).map((f) => f.code), ["number-unsourced"]);
});

test("the numbering of a series is no claim, other numbers still are", () => {
  const series = { name: "Boats", part: 2, of: 3 };
  assert.deepEqual(check({ series, postMd: "Part 2 of 3\n\nTeil 2 von 3 (2/3)" }), []);
  assert.equal(check({ series, postMd: "3 boats sank" }).length, 1);
  assert.equal(check({ postMd: "Part 2 of 3" }).length, 2);
});
