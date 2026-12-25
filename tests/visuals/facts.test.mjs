import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFacts, checkGraphicFacts, extractNumbers } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-facts.mjs";

test("number formats are equal", () => {
  for (const [text, language] of [["1.200,5", "de"], ["1,200.5", "en"], ["1200.5", "en"], ["1\u202f200,5", "de"], ["1\u00a0200,5", "de"], ["1.200,50", "de"]])
    assert.deepEqual(extractNumbers(text, language), ["1200.5"], text);
  assert.deepEqual(extractNumbers("1.200 und 1.200.500", "de"), ["1200", "1200500"]);
  assert.deepEqual(extractNumbers("about 40% of 7.5", "en"), ["40", "7.5"]);
});

test("number formats of other languages and scripts", () => {
  for (const [text, language, expected] of [
    ["1 200,5", "fr", "1200.5"],
    ["1 200 500", "sv", "1200500"],
    ["1’200.5", "de-CH", "1200.5"],
    ["1'200", "it-CH", "1200"],
    ["12,34,567.5", "hi", "1234567.5"],
    ["1,20,000", "en-IN", "120000"],
    ["١٬٢٠٠٫٥", "ar-EG", "1200.5"],
    ["۱۲۰۰", "fa", "1200"],
    ["१,२००", "mr", "1200"],
    ["約40隻", "ja", "40"],
    ["共１２００艘", "zh", "1200"],
    ["و40", "ar", "40"],
    ["0.200", "de", "0.2"],
    ["1,200", "xx", "1200"],
  ])
    assert.deepEqual(extractNumbers(text, language), [expected], `${language}: ${text}`);
  assert.deepEqual(extractNumbers("in 2024 500 bateaux", "fr"), ["2024", "500"]);
  assert.deepEqual(extractNumbers("pages 1,2,3", "en"), ["1", "2", "3"]);
});

test("ranges, scores and phone numbers are single numbers", () => {
  for (const [text, language, expected] of [
    ["1.5-2.5", "en", ["1.5", "2.5"]],
    ["10.000-20.000", "de", ["10000", "20000"]],
    ["1,5/2,5", "de", ["1.5", "2.5"]],
    ["4.5/5", "en", ["4.5", "5"]],
    ["0800-123-4567", "en", ["800", "123", "4567"]],
    ["2020-2025", "en", ["2020", "2025"]],
    ["1.234.567,89", "de", ["1234567.89"]],
    ["1,234,567.89", "en", ["1234567.89"]],
    ["2026-12-24/2026-12-26", "en", ["2026-12-24", "2026-12-26"]],
  ])
    assert.deepEqual(extractNumbers(text, language), expected, `${language}: ${text}`);
});

test("a range needs both of its numbers in the fact list, however it is written", () => {
  const range = (postMd) => checkFacts({ planMd: plan("| 10.000-20.000 Euro | https://example.org/report |"), postMd, visibleText: [], language: "de" }).map((f) => f.text);
  assert.deepEqual(range("10.000 bis 20.000 Euro"), []);
  assert.deepEqual(range("70.000-90.000 Euro"), ["70000", "90000"]);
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

test("facts and text may use different digits and date formats", () => {
  for (const [language, postMd] of [
    ["en", "40 of 1200 boats on 2026-12-24"],
    ["de", "40 Boote, gezählt am 24. Dezember 2026"],
    ["ja", "2026年12月24日に40隻"],
    ["ar-EG", "٤٠ في ٢٤/١٢/٢٠٢٦"],
    ["en-US", "40 on 12/24/2026"],
  ])
    assert.deepEqual(check({ language, postMd }), [], language);
  assert.equal(check({ postMd: "on 2026-12-25" }).length, 1);
});

test("a fact whose marks can mean two numbers is mentioned, not silently accepted", () => {
  for (const [language, postMd] of [["de", "1.200 Boote"], ["it", "1.200 barche"]]) {
    const found = check({ language, postMd });
    assert.deepEqual(found.map((f) => [f.code, f.severity, f.text]), [["number-ambiguous", "warn", "1200"]]);
  }
  assert.deepEqual(check({ language: "de", postMd: "1,2 Boote" }).filter((f) => f.severity === "block").length, 0);
  assert.equal(check({ language: "de", postMd: "13 Boote" })[0].severity, "block");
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
  for (const [language, postMd] of [["pl", "Część 2 z 3"], ["tr", "3 bölümün 2'si"], ["zh", "第2部分，共3部分"], ["ko", "3부 중 2부"], ["ar", "الجزء ٢ من ٣"]])
    assert.deepEqual(check({ series, language, postMd }), [], language);
  assert.equal(check({ series, postMd: "3 boats sank" }).length, 1);
  assert.equal(check({ series, postMd: "Part 2: 3 boats sank" }).length, 2);
  assert.equal(check({ postMd: "Part 2 of 3" }).length, 2);
});

const graphicFacts = (input) => checkGraphicFacts({ visibleText: [], values: [], sourceText: "", planMd: "", language: "en", ...input }).map((f) => [f.code, f.severity, f.text]);
const label = (text) => [{ slot: "text-1", text }];

test("a number in a graphic comes from the text or from the fact list", () => {
  const visibleText = label("40 boats");
  assert.deepEqual(graphicFacts({ visibleText, sourceText: "We counted 40 boats." }), []);
  assert.deepEqual(graphicFacts({ visibleText, planMd: plan("| 40 boats | the request |") }), []);
  assert.deepEqual(graphicFacts({ visibleText, sourceText: "Many boats." }), [["number-unsourced", "block", "40"]]);
  assert.deepEqual(graphicFacts({ visibleText: [{ ...label("Step 40")[0], structural: "40" }] }), []);
});

test("an alternative text already placed in the text is no source", () => {
  const visibleText = label("40 boats");
  assert.deepEqual(graphicFacts({ visibleText, sourceText: "Boats.\n\n![40 boats](graphics/boats.png)\n<!-- graphic: 40 boats -->" }).length, 1);
});

test("captions and notes of placed graphics are no source either", () => {
  const visibleText = label("40 boats");
  const image = "![Boats](graphics/boats.png)";
  for (const placed of [
    `${image}\n\n_40 boats. Counted in spring._`,
    `${image}\n*40 boats.*`,
    `${image}\n\n**Fig. 2: Boats.** All 40 boats of the yard.`,
    "![A chart [all 40 boats]](graphics/boats.png)",
    "![A chart \\] of 40 boats](graphics/boats.png)",
    '<figure><img src="boats.png" alt="40 boats"><figcaption>40 boats</figcaption></figure>',
    "> **Grafik:** `graphics/export/boats.png`\n> **Zweck:** zeigt alles\n> **Alternativtext:** 40 boats",
  ])
    assert.equal(graphicFacts({ visibleText, sourceText: `We counted 42.\n\n${placed}\n\nThe end.` }).length, 1, placed);
  for (const own of [`${image}\n\nWe counted 40 boats.`, `${image}\n\n_Fig. 1_\n\n_All_ 40 boats.`, `${image}\n\n**Note:** 40 boats.`, "> 40 boats, says the harbour master.", "[Boats] are 40 ![Boats](a.png)", `![Boats]\n\n40 boats, see [here](a.md)`])
    assert.deepEqual(graphicFacts({ visibleText, sourceText: own }), [], own);
});

test("the label of a negative value shows its sign", () => {
  const found = (words, value = -12) => graphicFacts({ values: [{ value, chart: "bars", slot: "shape-1" }], sourceText: "12 and 10", visibleText: label(words) }).map((f) => f[0]);
  for (const words of ["\u221212", "-12 %", "\u2212 12", "-\u20ac12", "\u2212$ 12", "(12)", "Loss: \u201312", "12-"]) assert.deepEqual(found(words), [], words);
  for (const words of ["12", "10\u201312", "10 \u2013 12", "10-12", "Boat-12 has 12"]) assert.deepEqual(found(words), ["chart-label"], words);
  for (const words of ["12", "10\u201312", "Hull - 12"]) assert.deepEqual(found(words, 12), [], words);
  assert.deepEqual(found("\u221212", 12), ["chart-label"]);
});

test("the same number is reported once", () => {
  assert.equal(graphicFacts({ visibleText: [...label("40 boats"), { slot: "title", text: "40 boats" }] }).length, 1);
});

test("values of a chart have a visible label", () => {
  const values = (value, chart = "bars") => [{ value, chart, slot: "shape-1" }];
  const german = { language: "de", sourceText: "1.200,5 und −12 und 7", visibleText: label("1.200,5 und −12") };
  assert.deepEqual(graphicFacts({ ...german, values: [...values(1200.5), ...values(-12)] }), []);
  assert.deepEqual(graphicFacts({ ...german, values: values(7) }), [["chart-label", "block", "7"]]);
  assert.deepEqual(graphicFacts({ ...german, values: values(7, "points") }), []);
  assert.deepEqual(graphicFacts({ ...german, values: values(8, "points") }), [["chart-label", "block", "8"]]);
});

test("an image without an end does not hold up the check", () => {
  const start = performance.now();
  graphicFacts({ sourceText: `![](${"<>".repeat(20_000)}` });
  assert.ok(performance.now() - start < 2000);
});

test("alternative texts of images that are named elsewhere are no source either", () => {
  const visibleText = [{ slot: "text-1", text: "40 boats" }];
  for (const image of ["![40 boats][boats]", "![40 boats][]", "![40 boats]", "![Boats][boats]\n\n_In all 40 boats._", "![40 boats](<a (b).png>)", "Boats. <!-- 40 boats"])
    assert.equal(graphicFacts({ visibleText, sourceText: `Boats.\n\n${image}\n\n[boats]: boats.png` }).length, 1, image);
  assert.deepEqual(graphicFacts({ visibleText, sourceText: "Boats <!-- a --> 40 <!-- b --> boats!" }), []);
});

test("a title that is not drawn is no label of a chart", () => {
  const values = [{ value: 40, chart: "bars", slot: "shape-1" }];
  assert.deepEqual(graphicFacts({ values, sourceText: "40", visibleText: [{ slot: "title", text: "40 boats", isMetadata: true }] }), [["chart-label", "block", "40"]]);
  assert.deepEqual(graphicFacts({ values, sourceText: "40", visibleText: [{ slot: "header-title", text: "40 boats" }] }), []);
});
