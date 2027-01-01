import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { importValues } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/import-values.mjs";
import { readValues, typeOfFile } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/read-values.mjs";
import { GROUP_TYPES, readTokens } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/tokens.mjs";
import { copySystem, runCli, tempDir } from "./helpers.mjs";

const fixtures = fileURLToPath(new URL("fixtures/imports", import.meta.url));

// `files` maps a name to an object, or to [text, type]. Objects without a prototype become ordinary ones.
function run(take, files, leave) {
  const read = new Map(Object.entries(files).map(([name, content]) => [name, Array.isArray(content) ? readValues(...content) : readValues(JSON.stringify(content), "json")]));
  const { tokens, ...result } = importValues({ files: Object.fromEntries([...read.keys()].map((name) => [name, `${name}.json`])), take: take.map(([from, to, more]) => ({ from, to, ...more })), ...(leave && { leave: leave.map(([from, why = "Not needed"]) => ({ from, why })) }) }, read);
  return { ...result, tokens: JSON.parse(JSON.stringify(tokens)) };
}
const main = (take, json, leave) => run(take, { main: json }, leave);
const pairs = ({ taken }) => taken.map(({ from, to }) => `${from} > ${to}`);
const openNames = ({ open }) => open.map(({ from }) => from);
const fine = (result) => (assert.deepEqual([result.open, result.problems], [[], []]), result);

// The token that one value becomes, or the reason why it stays open.
function convert(to, value, more) {
  const { tokens, open, problems } = main([["v", to, more]], { v: value });
  const own = open.find(({ from }) => from === "main:v" || from.startsWith("main:v."));
  if (own) return own.reason;
  assert.deepEqual(problems, []);
  return to.split(".").reduce((at, step) => at[step], tokens);
}
const valueOf = (...args) => {
  const token = convert(...args);
  assert.equal(typeof token, "object", `${JSON.stringify(args)}: ${token}`);
  assert.deepEqual(readTokens({ x: token }, { wide: true }).errors, []);
  return token.$value;
};
const staysOpen = (to, cases) => {
  for (const [value, reason, more] of cases) {
    const result = convert(to, value, more);
    assert.equal(typeof result, "string", `${to} takes ${JSON.stringify(value)}: ${JSON.stringify(result)}`);
    assert.match(result, reason, JSON.stringify(value));
    assert.doesNotMatch(result, /no line of the mapping/, JSON.stringify(value));
  }
};
const px = (value) => ({ value, unit: "px" });

// Patterns

test("patterns: one step, all below, one of several, and the parts they stand for", () => {
  const json = { a: { x: { 1: 1, 2: 2 }, y: { 1: 3 } }, b: { deep: { er: 4 } } };
  assert.deepEqual(pairs(main([["a.*.*", "measure.$1.$2"]], json)), ["main:a.x.1 > measure.x.1", "main:a.x.2 > measure.x.2", "main:a.y.1 > measure.y.1"]);
  assert.deepEqual(pairs(main([["a.{x,z}.*", "measure.$2-$1"]], json)), ["main:a.x.1 > measure.1-x", "main:a.x.2 > measure.2-x"]);
  assert.deepEqual(pairs(main([["b.**", "measure.$1"]], json)), ["main:b.deep.er > measure.deep.er"]);
  assert.deepEqual(pairs(main([["**", "measure.all.$1"]], json)).length, 4);
  assert.deepEqual(pairs(main([["a.*", "measure.$1"], ["a.x", "measure.a"], ["a.x.1.**", "measure.b"]], json)), [], "no more and no fewer steps");
});

test("patterns: signs of the names themselves, and part of a step", () => {
  const json = { "1.5": 1, "a*": 2, "{b,c}": 3, "--color-clay-500": 4, "--color": 5, "a\\b": 6, aXb: 7 };
  assert.deepEqual(pairs(main([["1\\.5", "measure.a"], ["a\\*", "measure.b"], ["\\{b\\,c\\}", "measure.c"], ["a\\\\b", "measure.d"]], json)), ["main:1\\.5 > measure.a", "main:a\\* > measure.b", "main:\\{b\\,c\\} > measure.c", "main:a\\\\b > measure.d"]);
  assert.deepEqual(pairs(main([["--color-*", "measure.$1"]], json)), ["main:--color-clay-500 > measure.clay-500"]);
  assert.deepEqual(pairs(main([["{1\\.5,a\\*}", "measure.$1"]], json)), ["main:1\\.5 > measure.1-5", "main:a\\* > measure.a*"], "a dot cannot stand in a name of the format");
});

test("patterns: the name of the file", () => {
  const one = { a: 1 };
  assert.deepEqual(pairs(main([["main:a", "measure.a"]], one)), pairs(main([["a", "measure.a"]], one)));
  assert.deepEqual(pairs(run([[":root.--a", "measure.a"]], { css: [":root { --a: 1 }", "css"] })), ["css::root.--a > measure.a"], "a colon alone names no file");
  const two = { light: one, dark: { a: 2 } };
  assert.deepEqual(pairs(run([["light:a", "measure.a"], ["dark:a", "measure.b"]], two)), ["light:a > measure.a", "dark:a > measure.b"]);
  assert.match(run([["a", "measure.a"]], two).problems[0].message, /light:.*dark:/);
});

test("patterns that say nothing clear are problems, and their values stay open", () => {
  for (const from of ["a.**.b", "a.{b", "a.}b", "a.b**", "a.*b*", "a.x{b,c}", "", 5, undefined]) {
    const { problems, open } = main([[from, "measure.a"]], { a: { b: 1 } });
    assert.ok(problems.some(({ field }) => field === "take[0].from"), String(from));
    assert.equal(open.length, 1);
  }
  const { problems } = main([["a.*", "measure.$2"]], { a: { b: 1 } });
  assert.deepEqual(problems[0].field, "take[0].to");
  assert.match(problems[0].message, /\$2/);
});

test("no pattern runs endlessly", () => {
  const deep = (n) => (n ? { a: deep(n - 1) } : 1);
  const many = Object.fromEntries(Array.from({ length: 20_000 }, (_, i) => [`a${"a".repeat(i % 50)}${i}`, i]));
  const began = Date.now();
  main([[`${"*.".repeat(5000)}**`, "measure.a"], [`{${"a,".repeat(50_000)}b}`, "measure.b"], ["a".repeat(100_000) + "*", "measure.c"]], { ...many, deep: deep(40) });
  main(Array.from({ length: 300 }, (_, i) => [`a*${i}x`, "measure.c"]), many);
  assert.ok(Date.now() - began < 8000);
});

// The account

test("one value can have several places, and leave counts only what is left", () => {
  const json = { palette: { ink: "#111111", snow: "#ffffff", old: "#222222" }, size: { s: 4 } };
  const result = fine(main([["palette.ink", "color.ink"], ["palette.ink", "chart.first"], ["palette.snow", "color.snow"]], json, [["palette.*", "Old"], ["**", "Rest"]]));
  assert.deepEqual(pairs(result), ["main:palette.ink > color.ink", "main:palette.ink > chart.first", "main:palette.snow > color.snow"]);
  assert.deepEqual(result.left, [
    { from: "palette.*", why: "Old", count: 1, kinds: { color: 1 } },
    { from: "**", why: "Rest", count: 1, kinds: { number: 1 } },
  ]);
});

test("what nobody mentions is open", () => {
  const { open, problems } = main([["a", "measure.a"]], { a: 1, b: { c: "x" } });
  assert.deepEqual(open.map(({ from, value }) => [from, value]), [["main:b.c", "x"]]);
  assert.match(open[0].reason, /no line of the mapping/);
  assert.deepEqual(problems, []);
});

test("problems of a mapping are named with their place", () => {
  const json = { a: 1, b: 2, c: "#111111" };
  const all = [["**"]];
  for (const [take, leave, field, message] of [
    [[["x.*", "measure.a"]], all, "take[0].from", /nothing/],
    [[["a", "measure.a"]], [["**"], ["x"]], "leave[1].from", /nothing/],
    [[["a", "measure.a"]], [["**", " "]], "leave[0].why", /reason/],
    [[["a", "measure.a"], ["b", "measure.a"]], all, "measure.a", /main:a.*main:b/],
    [[["a", "measure.a"], ["a", "measure.a"]], all, "measure.a", /main:a/],
    [[["a", "measure.a"], ["b", "measure.a.b"]], all, "measure.a", /measure\.a\.b/],
    [[["b", "measure.a.b.c"], ["a", "measure.a"]], all, "measure.a", /measure\.a\.b\.c/],
    [[["a", "measure.a b"], ["b", "measure.a-b"]], all, "take", /--measure-a-b/],
    [[["a", "zoo.a"]], all, "take[0].to", /zoo.*color.*space/],
    [[["a", "constructor.a"]], all, "take[0].to", /constructor/],
    [[["a", "measure"]], all, "take[0].to", /measure/],
    [[["a", "size.print.a"]], all, "take[0].to", /size\.web\./],
    [[["c", "role.main.sepia.text"]], all, "take[0].to", /role\./],
    [[["c", "role.main.light.Text"]], all, "take[0].to", /role\./],
    [[["c", "status.error.text"]], all, "take[0].to", /status\./],
    [[["a", "measure..a"]], all, "take[0].to", /empty/],
    [[["a", "measure.{a}"]], all, "take[0].to", /\{/],
    [[["a", undefined]], all, "take[0].to", /./],
    [[["c", "color.c", { refer: true }]], all, "take[0].refer", /color/],
    [[["a", "measure.a", { value: 5 }]], all, "take[0].value", /./],
    [[["a", "space.a", { unit: 5 }]], all, "take[0].unit", /./],
    [[], all, "take", /nothing/],
  ]) {
    const { problems } = main(take, json, leave);
    assert.ok(problems.some((p) => p.field === field && message.test(p.message)), `${JSON.stringify(take)}: ${JSON.stringify(problems)}`);
  }
});

test("a mapping of any shape is answered with problems", () => {
  const read = new Map([["main", readValues('{"a":1}', "json")]]);
  for (const mapping of [null, 5, [], {}, { take: 5 }, { take: [null, 5, [], {}] }, { take: [], leave: {} }, { take: [{ from: "a", to: "measure.a" }], leave: [null] }, { Take: [] }]) {
    const { problems } = importValues(mapping, read);
    assert.ok(problems.length && problems.every(({ field, message }) => field && message), JSON.stringify(mapping));
  }
});

test("hostile names reach no prototype", () => {
  const result = main([["**", "color.$1"]], ['{"__proto__":{"polluted":"#111111"},"constructor":{"prototype":"#222222"}}', "json"]);
  assert.deepEqual([result.open, result.problems], [[], []]);
  assert.equal({}.polluted, undefined);
  assert.ok(Object.hasOwn(result.tokens.color, "__proto__"));
  assert.equal(readTokens(result.tokens, { wide: true }).tokens.size, 2);
});

test("what the reader passed over is reported", () => {
  const { passedOver } = fine(run([["*.--a", "measure.a"]], { css: ['@import "x"; :root { --a: 1; --a: 2 }', "css"] }));
  assert.deepEqual(passedOver.map(({ from, value }) => [from, value]), [["css:@import", '"x"'], ["css::root.--a", "1"]]);
  assert.ok(passedOver.every(({ why }) => why));
});

// Lists

test("a list is taken as one value, or entry by entry", () => {
  const json = { font: { body: ["Sample Sans", "serif"] }, steps: [4, 8], ease: [0.2, 0, 0, 1] };
  const result = fine(main([["font.**", "font.$1"], ["steps.*", "measure.$1"], ["ease", "easing.out"], ["ease.3", "measure.end"]], json));
  assert.deepEqual(pairs(result), ["main:font.body > font.body", "main:steps.0 > measure.0", "main:steps.1 > measure.1", "main:ease > easing.out", "main:ease.3 > measure.end"]);
  assert.deepEqual(result.tokens.font.body, { $type: "fontFamily", $value: ["Sample Sans", "serif"] });
  assert.deepEqual(result.tokens.easing.out.$value, [0.2, 0, 0, 1]);
});

test("leave never hides a value that a line of take uses, and says so", () => {
  const json = { steps: { s: "4px", wide: "{steps.s} * 3" } };
  const wide = main([["steps.*", "space.$1"]], json, [["steps.w*"]]);
  assert.deepEqual([openNames(wide), wide.left[0].count], [["main:steps.wide"], 0]);
  assert.match(wide.open[0].reason, /calculation.*take\[0\] uses it.*"leave" without/);
  assert.doesNotMatch(main([["steps.*", "space.$1"]], json).open[0].reason, /leave/);
  assert.doesNotMatch(main([["steps.wide", "space.a"]], json, [["**"]]).open[0].reason, /leave/, "two exact lines would be a problem");
  assert.equal(fine(main([["steps.{s}", "space.$1"]], json, [["steps.wide"]])).left[0].count, 1);
});

test("a line of leave without a wildcard goes before a wide line of take", () => {
  const json = { steps: { s: "4px", wide: "{steps.s} * 3" } };
  const result = fine(main([["steps.*", "space.$1"]], json, [["**", "Rest"], ["steps.wide", "Calculated"]]));
  assert.deepEqual(pairs(result), ["main:steps.s > space.s"]);
  assert.deepEqual(result.left.map(({ why, count }) => [why, count]), [["Rest", 0], ["Calculated", 1]]);
  const reset = fine(run([["main:@theme.--color-*", "color.$1"]], { main: ["@theme { --color-*: initial; --color-ink: #111111 }", "css"] }, [["@theme.--color-\\*"]]));
  assert.deepEqual([pairs(reset), reset.left[0].count], [["main:@theme.--color-ink > color.ink"], 1]);
});

test("the same value in take and leave, both without a wildcard, is a problem", () => {
  const json = { a: 1, list: ["Sample Sans", "serif"] };
  for (const [take, leave] of [[["a", "measure.a"], "a"], [["main:a", "measure.a"], "a"], [["list", "font.a"], "list.1"], [["list.1", "font.a"], "list"]]) {
    const { problems, taken } = main([take], json, [[leave], ["**"]]);
    assert.ok(problems.some(({ field, message }) => field === "leave[0].from" && /take\[0\]/.test(message)), `${take} ${leave}`);
    assert.equal(taken.length, 1);
  }
});

test("an entry that is left out keeps its list from being taken as one value", () => {
  const json = { font: { a: ["Sample Sans", "serif", "x"], b: ["Sample Serif"] } };
  const result = main([["font.*", "font.$1"]], json, [["font.a.2"], ["font.b"]]);
  assert.deepEqual([pairs(result), openNames(result), result.left.map(({ count }) => count)], [[], ["main:font.a.0", "main:font.a.1"], [1, 1]]);
  assert.match(result.open[0].reason, /main:font\.a .*leave/);
});

test("the entries of a list are counted once each", () => {
  const json = { a: ["Sample Sans", "serif"], b: [1, 2, 3] };
  assert.deepEqual(main([["a", "font.a"]], json, [["b", "Steps"], ["**"]]).left.map(({ count }) => count), [3, 0]);
  const wrong = main([["a", "font.a"], ["b.1", "measure.b"], ["b", "measure.all"]], json);
  assert.deepEqual([pairs(wrong), openNames(wrong)], [["main:a > font.a"], ["main:b"]]);
  assert.match(wrong.open[0].reason, /list.*\.\*/);
  const entry = main([["a", "font.a"], ["a.1", "measure.a"]], json, [["b"]]);
  assert.deepEqual([pairs(entry), openNames(entry)], [["main:a.0 > font.a"], ["main:a.1"]], "the rest of the list is still taken");
});

// Conversions

test("colors in every notation that can be read exactly", () => {
  assert.deepEqual(valueOf("color.a", "#112233"), { colorSpace: "srgb", components: [0.0667, 0.1333, 0.2], hex: "#112233" });
  assert.deepEqual(valueOf("color.a", " #11223380 "), { colorSpace: "srgb", components: [0.0667, 0.1333, 0.2], alpha: 0.502, hex: "#112233" });
  for (const text of ["#fff", "rgb(255, 255, 255)", "rgba(255 255 255 / 50%)", "hsl(0 0% 100%)", "oklab(1 0 0)", "oklch(1 0 0)"]) assert.equal(valueOf("color.a", text).hex, "#ffffff", text);
  const object = { colorSpace: "display-p3", components: [1, 0, 0], alpha: 0.5, hex: "#ff0000" };
  assert.deepEqual(valueOf("color.a", { $type: "color", $value: object }), object);
  assert.deepEqual(valueOf("color.a", { $value: { colorSpace: "oklch", components: [1, 0, 0] } }), { colorSpace: "oklch", components: [1, 0, 0] });
  assert.equal(valueOf("color.a", { $value: { hex: "#123456", alpha: 0.5 } }).alpha, 0.5);
  staysOpen("color.a", [["white", /white/], ["currentColor", /color/], ["lab(50 1 1)", /lab/], [5, /5/], [null, /null/], [{ $value: { r: 1, g: 0, b: 0 } }, /because of r, g, b/], [{ $value: { colorSpace: "display-p3", components: [1, 0, 0] } }, /needs a hex/], [{ $value: { colorSpace: "srgb", components: [1, 0, 0], alpha: 2 } }, /alpha must/], [{ $value: { colorSpace: "srgb", components: [1, 0, 0], name: "x" } }, /because of name/], ["#12345", /./]]);
});

test("lengths in px and rem, and bare numbers with the unit of the line", () => {
  for (const [value, expected, more] of [["12px", px(12)], [".5REM", { value: 0.5, unit: "rem" }], ["1e1px", px(10)], [0, px(0)], ["0", px(0)], [11, px(11), { unit: "px" }], ["11", px(11), { unit: "px" }], ["1.5rem", { value: 1.5, unit: "rem" }, { unit: "px" }], [{ value: 3, unit: "px" }, px(3)]])
    for (const to of ["space.a", "radius.a", "size.web.a.phone"]) assert.deepEqual(valueOf(to, value, more), expected, JSON.stringify(value));
  staysOpen("radius.a", [["50%", /50%.*px/], [8, /unit/], ["8", /unit/], ["2em", /em/], ["12pt", /pt/], [3, /pt/, { unit: "pt" }], ["12px 20px", /./], ["auto", /auto/], ["1e999px", /./], [true, /true/], ["", /./], [[], /./], ["calc(1px + 2px)", /calculation/], ["{a} * 2", /calculation/]]);
});

test("numbers, percentages and em", () => {
  assert.equal(valueOf("leading.a", 1.6), 1.6);
  assert.equal(valueOf("leading.a", "1.6"), 1.6);
  assert.equal(valueOf("leading.a", "150%"), 1.5);
  assert.equal(valueOf("leading.a", 115, { unit: "%" }), 1.15);
  for (const [value, expected] of [["1.1%", 0.011], ["0.7%", 0.007], ["101.1%", 1.011]]) assert.deepEqual([valueOf("leading.a", value), valueOf("tracking.a", value)], [expected, expected]);
  assert.equal(valueOf("measure.a", "66"), 66);
  staysOpen("leading.a", [["24px", /24px.*type size/], ["normal", /normal/], [24, /24/, { unit: "px" }]]);
  staysOpen("measure.a", [["50%", /./], ["60px", /./], ["x", /x/]]);
  for (const [value, type, expected, more] of [["-0.02em", "number", -0.02], ["-2%", "number", -0.02], [-2, "number", -0.02, { unit: "%" }], [-0.02, "number", -0.02, { unit: "em" }], ["1px", "dimension", px(1)], ["0.01rem", "dimension", { value: 0.01, unit: "rem" }], [0, "number", 0], [1, "dimension", px(1), { unit: "px" }]]) {
    const token = convert("tracking.a", value, more);
    assert.deepEqual([token.$type, token.$value], [type, expected], JSON.stringify(value));
  }
  staysOpen("tracking.a", [[1.5, /unit/], ["-0.02", /unit/], ["normal", /normal/], ["1pt", /pt/]]);
});

test("weights, durations and easings", () => {
  for (const [value, expected] of [[450, 450], ["700", 700], ["Bold", 700], ["SemiBold", 600], ["Extra Light", 200], ["semi-bold", 600], ["normal", 400]]) assert.equal(valueOf("weight.a", value), expected);
  staysOpen("weight.a", [["Bold Italic", /Bold Italic/], [0, /weight/], [1001, /weight/], ["constructor", /./], ["400px", /./]]);
  for (const [value, expected, more] of [["120ms", { value: 120, unit: "ms" }], [".2s", { value: 0.2, unit: "s" }], [90, { value: 90, unit: "ms" }, { unit: "ms" }], [{ value: 1, unit: "s" }, { value: 1, unit: "s" }]]) assert.deepEqual(valueOf("duration.a", value, more), expected);
  staysOpen("duration.a", [[120, /unit/], ["-1s", /from 0/], ["12px", /px/]]);
  for (const [value, expected] of [["cubic-bezier(0, 0, .2, 1)", [0, 0, 0.2, 1]], ["ease", [0.25, 0.1, 0.25, 1]], ["linear", [0, 0, 1, 1]], ["ease-in", [0.42, 0, 1, 1]], ["ease-out", [0, 0, 0.58, 1]], ["Ease-In-Out", [0.42, 0, 0.58, 1]]]) assert.deepEqual(valueOf("easing.a", value), expected);
  staysOpen("easing.a", [["steps(4)", /steps/], ["step-start", /./], ["cubic-bezier(2, 0, 0, 1)", /from 0 to 1/], ["cubic-bezier(0, 0, 1)", /four/], ["cubic-bezier(0, 0, 1px, 1)", /./], ["constructor", /./]]);
});

test("lists of fonts", () => {
  for (const [value, expected] of [['"Mill, Text", Georgia, serif', ["Mill, Text", "Georgia", "serif"]], ["Sample  Sans 3", ["Sample Sans 3"]], ["'A'", ["A"]], [["A, B", "serif"], ["A, B", "serif"]]]) assert.deepEqual(valueOf("font.a", value), expected);
  for (const name of ["-apple-system", "Sample Sans 3", "3270 Sample", "Red"]) assert.deepEqual(valueOf("font.a", `${name}, serif`), [name, "serif"]);
  staysOpen("font.a", [["#1b2430", /font/], ["12px", /font/], ["28", /font/], ["120ms", /font/], ["A, 12px", /font/], [["#111", "serif"], /font/], ["0 1px 2px #000", /font/], ["A,,B", /./], ['"A', /./], ['"A" B', /./], ["inherit", /inherit/], ["", /./], [5, /5/], ["f(x)", /./], ["x; y", /./], [[1], /./], [{ $type: "typography", $value: { fontFamily: "A", fontSize: "2px" } }, /several/]]);
});

test("shadows as text, as an object and as a list", () => {
  const black = { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.2, hex: "#000000" };
  const layer = { color: black, offsetX: px(0), offsetY: px(2), blur: px(6), spread: px(0) };
  assert.deepEqual(valueOf("shadow.a", "0 2px 6px rgb(0 0 0 / 0.2)"), layer);
  assert.deepEqual(valueOf("shadow.a", "#00000033 0 2px 6px 0, inset 0 1px #000"), [layer, { color: { colorSpace: "srgb", components: [0, 0, 0], hex: "#000000" }, offsetX: px(0), offsetY: px(1), blur: px(0), spread: px(0), inset: true }]);
  const studio = { x: "0", y: "2", blur: 6, spread: "0", color: "#00000033", type: "dropShadow" };
  const typed = (value) => ({ value, type: "boxShadow" });
  assert.deepEqual(valueOf("shadow.a", typed(studio), { unit: "px" }), layer);
  assert.equal(valueOf("shadow.a", typed([studio, { ...studio, type: "innerShadow" }]), { unit: "px" })[1].inset, true);
  const standard = { ...layer, color: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.2 }, inset: false };
  assert.deepEqual(valueOf("shadow.a", { $type: "shadow", $value: [standard] }), { ...layer, color: standard.color });
  staysOpen("shadow.a", [["none", /none/], ["0 2px 6px", /./], ["0 2px 6px red", /red/], ["0 2px 6px 0 1px #000", /./], ["2px #000 3px", /./], ["0 2% #000", /2%/], ["0 2px -6px #000", /blur/], ["inset inset 0 1px #000", /./], [typed(studio), /unit/], [typed({ ...studio, glow: 1 }), /glow/, { unit: "px" }], [typed({ ...studio, type: "x" }), /type/, { unit: "px" }], [typed([]), /./], ["0 2px 6px rgb(0 0 0", /./]]);
});

test("descriptions are kept", () => {
  const { tokens } = fine(main([["a", "color.a"], ["b.value", "font.b"]], { a: { $value: "#111111", $description: "Text" }, b: { value: ["A", "B"], description: "Titles" } }));
  assert.equal(tokens.color.a.$description, "Text");
  assert.equal(tokens.font.b.$description, "Titles");
});

test("endless texts are answered quickly", () => {
  const long = 300_000;
  const began = Date.now();
  for (const text of [" ".repeat(long) + "x", `rgb(1${" ".repeat(long)}2)`, "1".repeat(long) + "x", `"${"a ".repeat(long / 2)}`, "a,".repeat(long / 2), `0 1px #000,`.repeat(long / 10), "(".repeat(long), `cubic-bezier(${"1,".repeat(long / 2)})`, "A".repeat(long)])
    for (const group of ["color", "space", "font", "weight", "leading", "tracking", "shadow", "duration", "easing"]) convert(`${group}.a`, text);
  assert.ok(Date.now() - began < 8000);
});

// References

test("a reference stays one if its target is taken, and is the final value otherwise", () => {
  const json = { ink: "#111111", text: "{ink}", link: "{text}", gap: 12, inner: "{gap}" };
  const both = fine(main([["ink", "color.ink"], ["text", "color.text"], ["link", "chart.link"], ["gap", "space.gap", { unit: "px" }], ["inner", "radius.inner"]], json)).tokens;
  assert.deepEqual([both.color.text.$value, both.chart.link.$value, both.radius.inner.$value], ["{color.ink}", "{color.text}", "{space.gap}"]);
  const skipped = fine(main([["ink", "color.ink"], ["link", "chart.link"]], json, [["**"]])).tokens;
  assert.equal(skipped.chart.link.$value, "{color.ink}");
  const alone = fine(main([["link", "chart.link"], ["inner", "radius.inner", { unit: "px" }]], json, [["**"]])).tokens;
  assert.equal(alone.chart.link.$value.hex, "#111111");
  assert.deepEqual(alone.radius.inner.$value, px(12));
});

test("a reference goes only to a token with the same meaning", () => {
  const json = { n: 1.5, t: "{n}", ink: "#111111", again: "{ink}" };
  assert.match(main([["n", "leading.n"], ["t", "tracking.t"]], json, [["**"]]).open[0].reason, /unit/);
  const { tokens } = fine(main([["ink", "chart.one"], ["ink", "color.ink"], ["again", "status.error.light.text"]], json, [["**"]]));
  assert.equal(tokens.status.error.light.text.$value, "{color.ink}", "the palette goes first");
  const other = fine(main([["n", "space.n", { unit: "px" }], ["t", "space.t", { unit: "rem" }]], json, [["**"]])).tokens;
  assert.deepEqual(other.space.t.$value, { value: 1.5, unit: "rem" });
});

test("references are looked up by their steps, in their own file first", () => {
  const json = { a: { b: 1 }, "a.b": 2, "1.5": 3, x: "{a.b}", y: "{1.5}", z: "{a.b.value}" };
  const { tokens } = fine(main([["*", "measure.$1"], ["a.b", "measure.ab"]], json));
  assert.deepEqual([tokens.measure.x.$value, tokens.measure.y.$value, tokens.measure.z.$value], ["{measure.ab}", "{measure.1-5}", "{measure.ab}"]);
  const files = { base: { ink: "#111111", own: "#000000" }, dark: { text: "{ink}", own: "#222222", area: "{own}" } };
  const two = fine(run([["base:*", "color.base-$1"], ["dark:*", "color.dark-$1"]], files)).tokens.color;
  assert.deepEqual([two["dark-text"].$value, two["dark-area"].$value], ["{color.base-ink}", "{color.dark-own}"]);
  const three = run([["c:t", "color.t"]], { a: { ink: "#111111" }, b: { ink: "#111111" }, c: { t: "{ink}" } });
  assert.match(three.open.find(({ from }) => from === "c:t").reason, /a:ink.*b:ink/);
});

test("var() is looked up in its own place first, then where it is set once", () => {
  const css = "@theme { --ink: #111111; --page: #eeeeee } :root { --page: #ffffff; --bg: var(--page); --fg: var( --ink , #000) } .dark { --page: #000000; --bg: var(--page) } .x { --bg: var(--page) } .y { --bg: var(--none, calc(1px)) }";
  const result = run([["@theme.--ink", "color.ink"], [":root.--page", "color.page"], ["\\.dark.--page", "color.night"], [":root.--bg", "chart.a"], [":root.--fg", "chart.b"], ["\\.dark.--bg", "chart.c"], ["\\.x.--bg", "chart.d"], ["\\.y.--bg", "chart.e"]], { main: [css, "css"] }, [["**"]]);
  const { chart } = result.tokens;
  assert.deepEqual([chart.a.$value, chart.b.$value, chart.c.$value], ["{color.page}", "{color.ink}", "{color.night}"]);
  assert.deepEqual(openNames(result), ["main:\\.x.--bg", "main:\\.y.--bg"]);
  assert.match(result.open[0].reason, /@theme.*:root/);
  assert.match(result.open[1].reason, /--none/);
});

const css = (...texts) => Object.fromEntries(texts.map((text, i) => ["abcd"[i], [text, "css"]]));
// What the color at `from` becomes, or the reason why it is open. All files have names.
const colorAt = (from, files) => {
  const { tokens, open } = run([[from, "chart.x"]], files, Object.keys(files).map((name) => [`${name}:**`]));
  return tokens.chart?.x.$value.hex ?? open[0].reason;
};

test("var() never takes the value of a place that does not apply", () => {
  const split = css(":root{--page:#ffffff}", ":root{--bg:var(--page)} .dark{--page:#000000}");
  assert.equal(colorAt("b::root.--bg", split), "#ffffff");
  const dark = "@media (prefers-color-scheme: dark){:root{--page:#000000}}";
  assert.match(colorAt("a::root.--bg", css(`:root{--bg:var(--page, #fff)} ${dark}`)), /--page.*only.*prefers-color-scheme/);
  assert.equal(colorAt("a::root.--bg", css(`:root{--bg:var(--page)} ${dark} html{--page:#eeeeee}`)), "#eeeeee");
  for (const base of ["@theme", "@theme inline", ":host", "html", ":root, .light", "@layer base { :root"]) assert.equal(colorAt("a:\\.x.--bg", css(`.x{--bg:var(--page)} ${base} {--page:#eeeeee}${base.includes("{") ? "}" : ""}`)), "#eeeeee", base);
  for (const other of [".dark", ":root.dark", ':root[data-theme="dark"]', "html:not(.a)", "@supports (a: b) { :root", "body"]) assert.match(colorAt("a:\\.x.--bg", css(`.x{--bg:var(--page)} ${other} {--page:#eeeeee}${other.includes("{") ? "}" : ""}`)), /only/, other);
});

test("var() is open if the places that always apply disagree", () => {
  const two = css(":root{--page:#ffffff}", ":root{--page:#eeeeee}", ":root{--bg:var(--page)}");
  assert.match(colorAt("c::root.--bg", two), /a::root\.--page.*b::root\.--page/);
  assert.equal(colorAt("c::root.--bg", css(":root{--page:#ffffff}", ":root{--page:#ffffff}", ":root{--bg:var(--page)}")), "#ffffff");
  assert.match(colorAt("a:@theme.--bg", css("@theme{--page:#111111;--bg:var(--page)} :root{--page:#222222}")), /:root\.--page/, "both are set on the same element, and the other one wins");
});

test("var() is open if a place that applies together with its own sets the name too", () => {
  assert.match(colorAt("a:@media (prefers-color-scheme: dark).html.--bg", css(":root{--page:#ffffff} @media (prefers-color-scheme: dark){:root{--page:#000000} html{--bg:var(--page)}}")), /more than once/);
  assert.match(colorAt("a:\\.dark \\.card.--bg", css(":root{--page:#ffffff} .dark{--page:#000000} .dark .card{--bg:var(--page)}")), /more than once/);
  assert.equal(colorAt("a:\\.card.--bg", css(":root{--page:#ffffff} .dark{--page:#000000} .card{--bg:var(--page)}")), "#ffffff");
});

test("the place where a chain of var() begins counts for every step", () => {
  const light = ":root{--page:#ffffff;--card:var(--page);--low:0 1px 2px var(--card);--one:'Sample Sans';--two:var(--one);--fonts:var(--two), serif}";
  const own = "{--page:#000000;--one:'Sample Serif';--bg:var(--card);--box:var(--low);--ring:0 0 1px var(--card);--text:var(--fonts)}";
  const dark = [["@media (prefers-color-scheme: dark)", ":root"], ["", ":root.dark"], ["", ':root[data-theme="dark"]']];
  for (const [media, selector] of dark) {
    const text = `${light} ${media ? `${media}{${selector}${own}}` : selector + own}`;
    const at = `a:${[media, selector].filter(Boolean).map((step) => step.replace(/\./g, "\\.")).join(".")}`;
    const { tokens } = fine(run([[`${at}.--bg`, "color.bg"], [`${at}.--box`, "shadow.box"], [`${at}.--ring`, "shadow.ring"], [`${at}.--text`, "font.text"], ["a::root.--card", "color.card"], [`${at}.--page`, "color.night"]], css(text), [["a:**"]]));
    assert.deepEqual([tokens.color.bg.$value, tokens.color.card.$value.hex, tokens.shadow.box.$value.color, tokens.shadow.ring.$value.color, tokens.font.text.$value], ["{color.night}", "#ffffff", "{color.night}", "{color.night}", ["Sample Serif", "serif"]], selector);
  }
  const result = run([["a:\\.dark.--*", "color.$1"]], css(`${light} .dark${own}`), [["a:**"]]);
  assert.match(result.open.find(({ from }) => from.endsWith("--bg")).reason, /--page.*:root\.--page.*dark\.--page/, "the class may stand on another element than --card");
  assert.equal(colorAt("a:\\.dark.--bg", css(":root{--page:#ffffff;--card:var(--page)} .dark{--page:#ffffff;--bg:var(--card)}")), "#ffffff");
  // A layer decides before a condition does, and of two files nothing tells which comes last.
  assert.match(colorAt("a:@layer x.:root\\.dark.--bg", css(":root{--page:#ffffff;--card:var(--page)} @layer x{:root.dark{--page:#000000;--bg:var(--card)}}")), /more than once/);
  assert.match(colorAt("a::root.--bg", css(":root{--page:#000000;--bg:var(--card)}", ":root{--page:#ffffff;--card:var(--page)}")), /more than once/);
  assert.match(colorAt("a:\\.btn \\.label.--bg", css(":root{--page:#ffffff} .btn{--page:#000000} .btn .label{--bg:var(--page)}")), /more than once/);
});

test("a chain that begins in another file or set does not lose what that one sets", () => {
  const sets = (page) => ({ a: { global: { page: "#ffffff", card: "{page}" }, dark: { page, bg: "{card}" } } });
  assert.match(colorAt("a:dark.bg", sets("#000000")), /global\.page.*dark\.page/);
  assert.equal(colorAt("a:dark.bg", sets("#ffffff")), "#ffffff");
  const files = (page) => ({ base: { page: "#ffffff", card: "{page}" }, dark: { page, bg: "{card}" } });
  assert.match(colorAt("dark:bg", files("#000000")), /base:page.*dark:page/);
  assert.equal(colorAt("dark:bg", files("#ffffff")), "#ffffff");
});

test("one mode written in several ways is one mode", () => {
  const ways = [["", ".dark"], ["", '[data-theme="dark"]'], ["", ":root.dark"], ["", ".theme-dark"], ["@media (prefers-color-scheme: dark)", ":root"], ["@media (prefers-color-scheme: dark)", ':root:not([data-theme="light"])'], ["@variant dark", ".x"]];
  const rule = ([at, selector], text) => (at ? `${at}{${selector}{${text}}}` : `${selector}{${text}}`);
  const from = ([at, selector]) => `a:${[at, selector].filter(Boolean).map((step) => step.replace(/\./g, "\\.")).join(".")}.--bg`;
  for (const one of ways.slice(0, 6))
    for (const other of ways) {
      if (one === other) continue;
      const answer = (value) => colorAt(from(other), css(`:root{--page:#ffffff} ${rule(one, `--page:${value}`)} ${rule(other, "--bg:var(--page)")}`));
      assert.match(answer("#000000"), /more than once: a::root\.--page, a:/, `${one} ${other}`);
      assert.equal(answer("#ffffff"), "#ffffff");
    }
  const contrast = ["@media (prefers-contrast: more){:root{--page:#000000}}", ".high-contrast{--page:#000000}", '[data-contrast="high"]{--page:#000000}'];
  for (const text of contrast) assert.match(colorAt("a:\\.contrast-more.--bg", css(`:root{--page:#ffffff} ${text} .contrast-more{--bg:var(--page)}`)), /more than once/, text);
  for (const [text, place] of [[".dark{--page:#000000} .btn{--bg:var(--page)}", "\\.btn"], [".dark{--page:#000000} .light{--bg:var(--page)}", "\\.light"], [":root:not(.dark){--page:#000000} .dark{--bg:var(--page)}", "\\.dark"], [".highlight{--page:#000000} .light{--bg:var(--page)}", "\\.light"]])
    assert.equal(colorAt(`a:${place}.--bg`, css(`:root{--page:#ffffff} ${text}`)), "#ffffff", text);
});

test("beside an import that was not read no value counts as missing", () => {
  const files = css(":root{--bg:var(--none, #fff)}", '@import "other.css"; :root{--x:1}');
  assert.match(colorAt("a::root.--bg", files), /@import/);
  assert.equal(colorAt("a::root.--bg", css(":root{--bg:var(--none, #fff)}", ":root{--x:1}")), "#ffffff");
});

test("a rounded color beside its hex code is no contradiction", () => {
  for (const [components, hex] of [[[30, 94, 55], "#f88c23"], [[30, 94, 55], "#F88C23"], [[29.9, 93.8, 55.5], "#f88c23"]]) assert.equal(valueOf("color.a", { $value: { colorSpace: "hsl", components, hex } }).hex, hex);
  staysOpen("color.a", [[{ $value: { colorSpace: "hsl", components: [30, 94, 55], hex: "#f88c33" } }, /contradict/], [{ $value: { colorSpace: "hsl", components: [30.01, 94.01, 55.01], hex: "#f88c23" } }, /contradict/], [{ $value: { colorSpace: "srgb", components: [1, 0, 0], hex: "#f00000" } }, /contradict/]]);
});

test("the value for a missing name counts only if it is written out", () => {
  assert.equal(colorAt("a::root.--bg", css(":root{--bg:var(--none, #fff)}")), "#ffffff");
  for (const given of ["var(--none, var(--other))", "var(--none)", "var(--none,)", "var(--none, inherit)"]) assert.equal(colorAt("a::root.--bg", css(`:root{--bg:${given}}`)).startsWith("#"), false, given);
  assert.deepEqual(fine(run([["a::root.--f", "font.a"]], css(':root{--f:var(--none, "A, B", serif)}'))).tokens.font.a.$value, ["A, B", "serif"]);
});

test("words that take their value from elsewhere are no values", () => {
  for (const word of ["inherit", "INITIAL", "unset", "revert", "revert-layer"])
    for (const to of ["color.a", "space.a", "font.a", "weight.a", "leading.a", "tracking.a", "shadow.a", "duration.a", "easing.a", "measure.a"]) assert.match(convert(to, word), /takes its value from elsewhere/, `${to} ${word}`);
  assert.match(main([["a", "font.a"]], { a: ["A", "inherit"] }).open[0].reason, /elsewhere/);
});

test("quotes around a name in a list of fonts are no part of it", () => {
  assert.deepEqual(valueOf("font.a", ["'Open Sans'", '"Mill Text"', " \"O'Hara\" ", "Sans-Serif"]), ["Open Sans", "Mill Text", "O'Hara", "sans-serif"]);
  staysOpen("font.a", [[["'Open Sans", "serif"], /font/], [["O'Hara"], /font/], [["''"], /font/], [["'a'b'"], /font/], [["Sample Sans, sans-serif"], /font/], [["'serif'"], /font/], ['"serif"', /font/], ["bold 12px Sample Sans", /font/], ["none", /font/], [["{a", "b"], /font/]]);
});

test("transparency and contradictions in a color are not lost", () => {
  staysOpen("color.a", [[{ $value: { hex: "#11223380", alpha: 1 } }, /transparency/], [{ $value: { hex: "#1238", alpha: 0.5 } }, /transparency/], [{ $value: { colorSpace: "srgb", components: [1, 0, 0], hex: "#0000ff" } }, /contradict/]]);
  assert.equal(valueOf("color.a", { $value: { hex: "#11223380" } }).alpha, 0.502);
  assert.equal(valueOf("color.a", { $value: { colorSpace: "srgb", components: [0.1137, 0.2941, 0.3608], hex: "#1d4b5c" } }).hex, "#1d4b5c");
});

test("references in an easing keep their capital letters", () => {
  const json = { x: 0.1, X: 0.9, myStart: 0.5, a: "cubic-bezier({X}, 0, 1, 1)", b: "Cubic-Bezier({myStart}, 0, 1, 1)" };
  const { easing } = fine(main([["a", "easing.a"], ["b", "easing.b"]], json, [["**"]])).tokens;
  assert.deepEqual([easing.a.$value, easing.b.$value], [[0.9, 0, 1, 1], [0.5, 0, 1, 1]]);
});

test("sizes that cannot be meant are open", () => {
  staysOpen("leading.a", [[24, /unit/], ["24", /unit/], [-1, /negative/], ["-50%", /negative/]]);
  for (const to of ["size.web.a.phone", "radius.a"]) staysOpen(to, [["-4px", /negative/], [-4, /negative/, { unit: "px" }]]);
  staysOpen("measure.a", [[-5, /negative/]]);
  assert.deepEqual(valueOf("space.a", "-4px"), px(-4));
  assert.equal(valueOf("leading.a", "600%"), 6);
  assert.match(main([["r", "radius.a"]], { s: "-4px", r: "{s}" }, [["s"]]).open[0].reason, /negative/);
});

test("refer does not match a color that sRGB only comes close to", () => {
  const json = { red: "#ff0000", wide: { $type: "color", $value: { colorSpace: "display-p3", components: [1, 0, 0], hex: "#ff0000" } } };
  const result = main([["red", "color.red"], ["wide", "role.main.light.text", { refer: true }]], json);
  assert.match(result.open[0].reason, /no color/);
  assert.match(main([["red", "color.red"], ["wide", "role.main.light.text", { refer: "color.red" }]], json).open[0].reason, /another value/);
});

// Counts, in values: a list counts with each of its entries.
const total = (read) => [...read.values()].reduce((sum, { values }) => sum + values.length, 0);

test("the limits hold behind a reference and for the whole", () => {
  const began = Date.now();
  const names = (n) => Array.from({ length: n }, (_, i) => `N${i}`);
  const refs = (n) => Array(n).fill("{b}");
  for (const [to, json] of [
    ["font.a", { a: ["{b}"], b: names(20_000).join(",") }],
    ["font.a", { a: refs(20_000), b: names(20_000) }],
    ["font.a", { a: refs(300), b: names(15_000) }],
    ["font.a", { a: refs(90), b: "x".repeat(4000) }],
    ["font.a", { a: names(200) }],
    ["shadow.a", { a: { $type: "shadow", $value: ["{b}"] }, b: "0 1px #000,".repeat(50_000) + "0 1px #000" }],
    ["shadow.a", { a: { $type: "shadow", $value: refs(20) }, b: "0 1px #000,".repeat(400) + "0 1px #000" }],
  ]) {
    const { open } = main([["a", to]], json, [["b"], ["b.*"]]);
    assert.ok(open.length, to);
    assert.match(open[0].reason, /longer than|more than/, `${to} ${open[0].reason}`);
    assert.ok(open[0].reason.length < 500);
  }
  const big = Object.fromEntries(Array.from({ length: 20_000 }, (_, i) => [`r${i}`, "{big}"]));
  assert.equal(main([["r*", "color.$1"]], { ...big, big: "x".repeat(3_000_000) }, [["big"]]).open.length, 20_000);
  assert.ok(Date.now() - began < 10_000);
});

test("the tokens together have a limit", () => {
  const values = Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [`v${i}`, "#111111"]));
  const { tokens, open } = main([["g.$value.*", "color.$1"]], { g: { $description: "x".repeat(100_000), $value: values } });
  assert.ok(open.length > 2000 && open.length < 3000);
  assert.match(open[0].reason, /20 MB/);
  assert.ok(JSON.stringify(tokens).length < 21_000_000);
});

test("many lines over many values stay quick and small", () => {
  const values = Object.fromEntries(Array.from({ length: 49_000 }, (_, i) => [`v${i}`, `#${i.toString(16).padStart(6, "0")}`]));
  const exact = (n, from, to) => Array.from({ length: n }, (_, i) => [`v${from + i}`, to?.(i)]);
  const read = new Map([["main", readValues(JSON.stringify(values), "json")]]);
  const mapping = { files: { main: "x.json" }, take: exact(150, 0, (i) => `color.e${i}`).map(([from, to]) => ({ from, to })), leave: [...exact(150, 1000).map(([from]) => from), ...Array(200).fill("**")].map((from) => ({ from, why: "x" })) };
  const [began, before] = [Date.now(), process.memoryUsage().heapUsed];
  const { count, open } = importValues(mapping, read);
  assert.ok(Date.now() - began < 6000, `${Date.now() - began} ms`);
  assert.ok(process.memoryUsage().heapUsed - before < 400e6);
  assert.deepEqual([open, count], [[], { taken: 150, left: 48_850, open: 0 }]);
});

test("references inside shadows, fonts and easings", () => {
  const json = { ink: "#111111", y: "2px", base: "Sample Sans", low: "0 {y} 4px {ink}", high: { $type: "shadow", $value: [{ offsetX: "{zero}", offsetY: "{y}", blur: "4px", color: "{ink}" }, "{one}"] }, one: "0 1px #000", zero: 0, font: ["{base}", "serif"], css: "var(--f), serif" };
  const { tokens, open } = run([["main:ink", "color.ink"], ["main:low", "shadow.low"], ["main:high", "shadow.high"], ["main:font", "font.a"], ["main:css", "font.b"]], { main: json, css: [":root { --f: 'Sample Serif' }", "css"] }, [["main:**"], ["css:**"]]);
  assert.deepEqual(open, []);
  assert.equal(tokens.shadow.low.$value.color, "{color.ink}");
  assert.deepEqual([tokens.shadow.high.$value[0].color, tokens.shadow.high.$value[0].offsetY, tokens.shadow.high.$value.length], ["{color.ink}", px(2), 2]);
  assert.deepEqual([tokens.font.a.$value, tokens.font.b.$value], [["Sample Sans", "serif"], ["Sample Serif", "serif"]]);
  assert.deepEqual(readTokens(tokens, { wide: true }).errors, []);
});

test("a layer from another file takes its colors from there, unless its own file sets them too", () => {
  const files = (ink) => ({ one: { ink: "#111111", low: "0 1px {ink}", high: { $type: "shadow", $value: { offsetX: 0, offsetY: 0, blur: 0, color: "{ink}" } } }, two: { ...ink, all: { $type: "shadow", $value: ["{low}", "{high}"] } } });
  const all = (ink) => run([["two:all", "shadow.all"]], files(ink), [["one:**"], ["two:**"]]);
  assert.match(all({ ink: "#222222" }).open[0].reason, /one:ink, two:ink/);
  fine(all({ ink: "#111111" }));
  const { tokens } = fine(all({}));
  assert.deepEqual(tokens.shadow.all.$value.map(({ color }) => color.hex), ["#111111", "#111111"]);
});

test("cycles, long chains and missing targets are open", () => {
  const cycle = main([["*", "color.$1"]], { a: "{b}", b: "{a}", c: "{c}", d: "{nowhere}", e: "{f}", f: { g: "#111111" } }, [["f.g"]]);
  assert.deepEqual(openNames(cycle), ["a", "b", "c", "d", "e"].map((name) => `main:${name}`));
  assert.match(cycle.open[0].reason, /itself.*main:b.*main:a/);
  assert.match(cycle.open[3].reason, /nowhere/);
  const shadow = { offsetX: 0, offsetY: 0, blur: 0, color: "{s}" };
  assert.equal(main([["*", "shadow.$1"]], { s: { $type: "shadow", $value: [shadow, "{t}"] }, t: { $type: "shadow", $value: [shadow, "{s}"] } }).open.length, 2);
  const began = Date.now();
  const chain = Object.fromEntries(Array.from({ length: 30_000 }, (_, i) => [`c${i}`, i ? `{c${i - 1}}` : "#111111"]));
  const long = main([["*", "color.$1"]], chain);
  assert.match(long.open.at(-1).reason, /50/);
  assert.equal(long.taken.length + long.open.length, 30_000);
  assert.ok(Date.now() - began < 8000);
});

test("roles are references: by refer, by a reference, or not at all", () => {
  const json = { ink: "#111111", snow: "#fff", chalk: "rgb(255 255 255)", mode: { text: "rgb(17, 17, 17)", area: "#ffffff", line: "#333333", link: "{ink}", half: "#11111180" } };
  const refer = { refer: true };
  const result = main([["mode.*", "role.main.light.$1", refer], ["ink", "color.ink"], ["snow", "color.snow"], ["chalk", "color.chalk"]], json);
  const { light } = result.tokens.role.main;
  assert.deepEqual([light.text.$value, light.link.$value], ["{color.ink}", "{color.ink}"]);
  assert.deepEqual(openNames(result), ["mode.area", "mode.line", "mode.half"].map((name) => `main:${name}`));
  assert.match(result.open[0].reason, /color\.snow.*color\.chalk/);
  assert.match(result.open[1].reason, /no color/);
  const plain = main([["mode.link", "role.main.light.link"], ["mode.text", "role.main.light.text"], ["ink", "color.ink"]], json, [["**"]]);
  assert.deepEqual([plain.tokens.role.main.light.link.$value, openNames(plain)], ["{color.ink}", ["main:mode.text"]]);
  assert.match(plain.open[0].reason, /"refer": true/);
});

test("refer can name the color, which has to be taken and have the same value", () => {
  const json = { snow: "#fff", chalk: "#ffffff", ink: "#111111", odd: "50%", area: "rgb(255 255 255)", link: "{snow}" };
  const palette = [["snow", "color.snow"], ["chalk", "color.chalk"], ["ink", "color.ink"]];
  const referTo = (refer, from = "area") => main([[from, "role.main.light.area", { refer }], ...palette], json, [["**"]]);
  assert.equal(fine(referTo("color.chalk")).tokens.role.main.light.area.$value, "{color.chalk}");
  assert.equal(fine(referTo("color.chalk", "link")).tokens.role.main.light.area.$value, "{color.chalk}", "also if the value refers to the other one");
  assert.match(referTo("color.ink").open[0].reason, /color\.ink has another value/);
  assert.match(referTo("color.none").open[0].reason, /color\.none.*not taken/);
  assert.match(main([["area", "role.main.light.area", { refer: "color.odd" }], ["odd", "color.odd"]], json, [["**"]]).open.find(({ from }) => from === "main:area").reason, /color\.odd.*open/);
  for (const refer of ["chalk", "chart.a", "", 5]) assert.ok(referTo(refer).problems.some(({ field }) => field === "take[0].refer"), String(refer));
  assert.match(referTo(true).open[0].reason, /"refer": "color\.snow"/);
});

test("a reference may leave out the name of its set, and is then listed", () => {
  const set = { ink: "#111111", space: { 1.5: "#222222" }, twice: "#333333" };
  const json = { global: set, dark: { text: "{ink}", half: "{space.1.5}", old: "{ink.value}", two: "{twice}", own: "{area}", area: "#666666", exact: "{top}", none: "{space}" }, other: { area: "#777777", twice: "#333333", top: "#444444" }, top: "#555555" };
  const result = main([["dark.*", "color.$1"], ["global.ink", "color.ink"]], json, [["**"]]);
  const { color } = result.tokens;
  assert.deepEqual([color.text.$value, color.old.$value, color.half.$value.hex, color.exact.$value.hex], ["{color.ink}", "{color.ink}", "#222222", "#555555"]);
  assert.deepEqual(openNames(result), ["main:dark.two", "main:dark.none"]);
  assert.match(result.open[0].reason, /main:global\.twice.*main:other\.twice/);
  assert.equal(color.own.$value, "{color.area}", "the own set goes before the others");
  assert.deepEqual(result.resolved, [["text", "{ink}", "global.ink"], ["half", "{space.1.5}", "global.space.1\\.5"], ["old", "{ink.value}", "global.ink"], ["own", "{area}", "dark.area"]].map(([from, reference, to]) => ({ from: `main:dark.${from}`, reference, to: `main:${to}`, isDoubtful: from === "own" })));
  const files = { a: { set: { x: "#111111" } }, b: { s: { ref: "{x}", far: "{y}" } }, c: { y: "#222222" }, d: { set: { y: "#333333" } } };
  const several = fine(run([["b:s.*", "color.$1"]], files, ["a", "b", "c", "d"].map((name) => [`${name}:**`]))).tokens.color;
  assert.deepEqual([several.ref.$value.hex, several.far.$value.hex], ["#111111", "#222222"], "an exact name in another file goes first");
});

// All fixtures at once

test("every value of every fixture is taken, left or open, and in one of them only", () => {
  const names = readdirSync(fixtures);
  assert.ok(names.length >= 6);
  const read = new Map(names.map((name, i) => [`f${i}`, readValues(readFileSync(join(fixtures, name), "utf8"), typeOfFile(name))]));
  const all = [...read].flatMap(([file, { values }]) => values.map(({ name, list }) => ({ name: `${file}:${name}`, list: list && `${file}:${list}` })));
  const targets = { "**": Object.keys(GROUP_TYPES).filter((g) => !["size", "role", "status"].includes(g)).map((g) => `${g}.$1`), "*.*.*": ["role.main.dark.a-$1", "size.web.$1.phone"], "*.*": ["color.$1.$2", "font.$2"], "*": ["leading.$1"] };
  let mixed = 0;
  for (const [pattern, places] of Object.entries(targets))
    for (const to of places)
      for (const leave of [[], ["colors.**"], ["**"]]) {
        const lines = (from) => [...read.keys()].map((file) => `${file}:${from}`);
        const result = importValues({ files: Object.fromEntries([...read.keys()].map((file) => [file, "x.json"])), take: lines(pattern).map((from) => ({ from, to, unit: "px" })), leave: leave.flatMap(lines).map((from) => ({ from, why: "x" })) }, read);
        const [taken, open] = [new Set(result.taken.map(({ from }) => from)), new Set(result.open.map(({ from }) => from))];
        const isIn = (set) => ({ name, list }) => set.has(name) || set.has(list);
        const [inTaken, inOpen] = [all.filter(isIn(taken)), all.filter(isIn(open))];
        assert.ok(inTaken.every((value) => !inOpen.includes(value)), to);
        assert.equal(inTaken.length + inOpen.length + result.left.reduce((sum, { count }) => sum + count, 0), all.length, `${pattern} ${to} ${leave}`);
        if (taken.size && open.size) mixed++;
        assert.deepEqual(result.count, { taken: inTaken.length, left: result.left.reduce((sum, { count }) => sum + count, 0), open: inOpen.length });
        assert.equal(result.count.taken + result.count.left + result.count.open, total(read));
        assert.deepEqual(readTokens(JSON.parse(JSON.stringify(result.tokens)), { wide: true }).errors, []);
      }
  assert.ok(mixed > 10);
});

// The command

const source = {
  palette: { ink: "#22282a", paper: "#fbf9f3", river: "#1d4b5c", pebble: "#5a6263" },
  day: { surface: "#fbf9f3", field: "#fbf9f3", text: "#22282a", muted: "#5a6263", accent: "#1d4b5c", "on-accent": "#fbf9f3", line: "#5a6263" },
  type: { spacing: "-2%", body: "Bitter, serif" },
  lift: "0 1px 2px {palette.ink}",
  editor: { size_px: 11, colors: { a: "#123456" } },
};
const mapping = {
  source: "chart",
  files: { main: "../brand/values.json" },
  take: [
    { from: "palette.*", to: "color.$1" },
    { from: "main:day.*", to: "role.main.light.$1", refer: true },
    { from: "type.spacing", to: "tracking.title" },
    { from: "type.body", to: "font.body" },
    { from: "lift", to: "shadow.lift" },
    { from: "editor.size_px", to: "space.editor", unit: "px" },
  ],
  leave: [{ from: "editor.colors.**", why: "Colors of a code editor" }],
};

function project(change = () => {}, values = source) {
  const { project: root, file } = copySystem("ferry");
  mkdirSync(join(root, "brand"));
  const json = structuredClone(mapping);
  change(json);
  const paths = { root, file, values: join(root, "brand/values.json"), mapping: join(root, "design-system/import.json"), out: join(root, "design-system/chart.tokens.json") };
  writeFileSync(paths.values, JSON.stringify(values));
  writeFileSync(paths.mapping, JSON.stringify(json));
  return { ...paths, call: (...more) => runCli(["import-values", paths.mapping, "--out", paths.out, "--project", root, ...more]) };
}

test("import-values writes a token file that a system can use", async () => {
  const p = project();
  const trial = await p.call("--try");
  assert.equal(trial.code, 0, trial.stderr || JSON.stringify(trial.json));
  assert.equal(existsSync(p.out), false);
  const { code, json } = await p.call();
  assert.equal(code, 0);
  assert.deepEqual(json.count, { taken: 15, left: 1, open: 0 });
  assert.deepEqual(json.left, [{ from: "editor.colors.**", why: "Colors of a code editor", count: 1, kinds: { color: 1 } }]);
  assert.ok(json.taken.some((line) => /^color\..*4 values.*main:palette\.ink/.test(line)), json.taken.join("\n"));
  const index = JSON.parse(readFileSync(p.file, "utf8"));
  writeFileSync(p.file, JSON.stringify({ ...index, tokens: [{ file: "chart.tokens.json" }] }));
  const valid = await runCli(["validate", "--system", p.file, "--project", p.root]);
  assert.deepEqual([valid.code, valid.json.errors, valid.json.warnings], [0, [], []]);
  const again = await p.call();
  assert.equal(again.code, 2);
  assert.match(again.stderr, /exists/);
  assert.equal((await p.call("--try")).code, 0);
});

test("import-values writes nothing while something is open or wrong", async () => {
  for (const change of [(m) => m.leave.pop(), (m) => (m.take[2].from = "type.nothing"), (m) => (m.take = [])]) {
    const p = project(change);
    for (const more of [[], ["--try"]]) {
      const { code, json, stderr } = await p.call(...more);
      assert.equal(code, 1, stderr);
      assert.ok(json.count.open || json.problems.length);
      assert.equal(existsSync(p.out), false);
    }
  }
  const many = project((m) => (m.take = []), Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [`v${i}`, i])));
  const { json } = await many.call("--try");
  assert.equal(json.count.open, 3000);
  assert.ok(JSON.stringify(json).length < 20_000, "a first try stays readable");
  assert.equal(json.open[0].count, 3000);
  const wrong = project((m) => (m.take = [{ from: "a.*", to: "color.$1" }, { from: "*.*", to: "color.$2" }]), { a: Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [`v${i}`, `no ${i}`])) });
  const { json: account } = await wrong.call("--try");
  assert.deepEqual([account.open.length, account.problems.length], [51, 51]);
  assert.equal(account.open.reduce((sum, { count }) => sum + count, 0), 3000, "what is not shown is still counted");
  assert.match(account.problems[50].message, /2,9\d\d more/);
});

test("import-values reports what was passed over", async () => {
  const p = project((m) => ((m.files.css = "../brand/a.css"), m.take.slice(0).forEach((line) => (line.from = line.from.startsWith("main:") ? line.from : `main:${line.from}`)), (m.leave[0].from = "main:editor.colors.**"), m.leave.push({ from: "css:**", why: "x" })));
  writeFileSync(join(p.root, "brand/a.css"), '@import "b.css"; :root { --a: 1 }');
  const { code, json } = await p.call("--try");
  assert.equal(code, 0, JSON.stringify(json));
  assert.match(json.passedOver[0], /^css:@import.*not followed/);
});

test("an import of a file that the mapping names as well is read", async () => {
  const p = project((m) => (Object.assign(m.files, { css: "../brand/a.css", tokens: "../brand/tokens.css" }), (m.take = [{ from: "css::root.--bg", to: "color.bg" }]), (m.leave = ["main", "css", "tokens"].map((name) => ({ from: `${name}:**`, why: "x" })))));
  writeFileSync(join(p.root, "brand/tokens.css"), ":root { --a: 1 }");
  for (const [statement, code] of [['"./tokens.css"', 0], ["url(tokens.css) layer(base)", 0], ['"other.css"', 1]]) {
    writeFileSync(join(p.root, "brand/a.css"), `@import ${statement}; :root { --bg: var(--none, #fff) }`);
    assert.equal((await p.call("--try")).code, code, statement);
  }
  for (const condition of ["(prefers-color-scheme: dark)", "supports(color: red)", "layer(base)", "layer"]) {
    writeFileSync(join(p.root, "brand/a.css"), `@import url("tokens.css") ${condition}; :root { --bg: #fff }`);
    const { passedOver } = (await p.call("--try")).json;
    assert.ok(passedOver.length === 1 && passedOver[0].includes(`read without its condition ${condition}`), passedOver.join());
  }
  writeFileSync(join(p.root, "brand/a.css"), '@import "tokens.css"; :root { --bg: #fff }');
  assert.doesNotMatch((await p.call("--try")).json.passedOver.join(), /condition/);
});

test("import-values reads and writes inside the project only", async () => {
  const elsewhere = tempDir();
  writeFileSync(join(elsewhere, "v.json"), '{"a":"#111111"}');
  const outside = async (change, prepare = () => {}) => {
    const p = project(change);
    prepare(p);
    const { code, json } = await p.call();
    assert.equal(code, 1);
    assert.match(JSON.stringify(json.errors), /files\.main.*outside/);
  };
  await outside((m) => (m.files.main = join(elsewhere, "v.json")));
  await outside((m) => (m.files.main = "link.json"), ({ root }) => symlinkSync(join(elsewhere, "v.json"), join(root, "design-system/link.json")));
  const p = project();
  symlinkSync(elsewhere, join(p.root, "away"));
  symlinkSync(join(elsewhere, "new.json"), join(p.root, "new.json"));
  for (const [out, message] of [[join(elsewhere, "x.json"), /outside/], [join(p.root, "away/x.json"), /outside/], [join(p.root, "new.json"), /exists/], [join(p.root, "x.txt"), /\.json/], [p.values, /exists/]]) {
    const { code, stderr } = await runCli(["import-values", p.mapping, "--out", out, "--project", p.root]);
    assert.equal(code, 2, out);
    assert.match(stderr, message);
  }
  assert.deepEqual(readdirSync(elsewhere), ["v.json"]);
});

test("import-values names what is wrong with its files", async () => {
  for (const [change, field, message] of [
    [(m) => (m.files.main = "nothing.json"), "files.main", /does not exist/],
    [(m) => (m.files.main = "tailwind.config.js"), "files.main", /\.css/],
    [(m) => (m.files = {}), "files", /./],
    [(m) => (m.files = { "a:b": "../brand/values.json" }), "files.a:b", /letters/],
  ]) {
    const { code, json } = await project(change).call();
    assert.equal(code, 1);
    assert.ok(json.errors.some((e) => e.field === field && message.test(e.message)), JSON.stringify(json));
  }
  const p = project();
  writeFileSync(p.values, '{"a": }');
  assert.match((await p.call()).json.errors[0].message, /line 1/);
  writeFileSync(p.values, "{}");
  const empty = await p.call();
  assert.deepEqual([empty.code, empty.json.errors[0].field], [1, "files.main"]);
  assert.match(empty.json.errors[0].message, /no values/);
  writeFileSync(p.mapping, "{ not json");
  const broken = await p.call();
  assert.deepEqual([broken.code, broken.json.errors[0].field], [1, p.mapping]);
  for (const args of [["import-values", p.mapping], ["import-values", join(p.root, "no.json"), "--out", p.out], ["import-values", p.root, "--out", p.out]]) assert.equal((await runCli(args)).code, 2, args.join(" "));
});

test("import-values reads a mapping as carefully as the files", async () => {
  const p = project();
  const text = readFileSync(p.mapping, "utf8");
  writeFileSync(p.mapping, `\ufeff// The chart\n${text}`);
  assert.equal((await p.call("--try")).code, 0);
  writeFileSync(p.mapping, `{"take":[{"from":"x","to":"color.x"}],${text.slice(1)}`);
  const { code, json } = await p.call("--try");
  assert.equal(code, 1);
  assert.match(json.errors[0].message, /line 1.*"take" is there twice/);
});

test("import-values lists every reference that leaves out its set", async () => {
  const p = project((m) => m.take.push({ from: "set.*", to: "chart.$1" }), { ...source, set: { a: "{b}", b: "#123456" } });
  const { code, json } = await p.call("--try");
  assert.equal(code, 0, JSON.stringify(json));
  assert.deepEqual(json.resolved, ["main:set.a: {b} is main:set.b"]);
  const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`v${i}`, "{b}"]));
  const long = project((m) => (m.take.push({ from: "set.*", to: "chart.$1" }), m.leave.push({ from: "late.**", why: "x" })), { ...source, set: { ...many, a: "{c}", b: "#123456", c: "#111111" }, late: { c: "#222222" } });
  const { resolved } = (await long.call("--try")).json;
  assert.deepEqual([resolved.length, resolved[0]], [21, "main:set.a: {c} is main:set.c, but other sets have this name too"]);
  assert.match(resolved[20], /20 of 31/);
  assert.match(readFileSync(new URL("../../plugins/cc-visuals/skills/_shared/design-system-format.md", import.meta.url), "utf8"), /`resolved`/);
});
