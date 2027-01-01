import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { kindOf, nameOf, readValues, stepsOf, typeOfFile } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/read-values.mjs";
import { sumUp } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/sum-values.mjs";
import { runCli, tempDir } from "./helpers.mjs";

const fixtures = fileURLToPath(new URL("fixtures/imports", import.meta.url));
const fixture = (name) => readValues(readFileSync(join(fixtures, name), "utf8"), typeOfFile(name)).values;

// Name to value, in the order of the file.
const flat = (text, type = "json") => Object.fromEntries(readValues(typeof text === "string" ? text : JSON.stringify(text), type).values.map(({ name, value }) => [name, value]));
const one = (json) => readValues(JSON.stringify(json), "json").values;
const refuses = (type, cases) => {
  for (const [text, message] of cases) assert.throws(() => readValues(text, type), (error) => message.test(error.message) || assert.fail(`${JSON.stringify(text.slice(0, 80))}: ${error.message}`));
};

test("the type of a file comes from its name", () => {
  assert.deepEqual(["a/b.tokens.json", "a.jsonc", "A.YML", "a.yaml", "DESIGN.md", "a.css"].map(typeOfFile), ["json", "json", "yaml", "yaml", "md", "css"]);
  assert.throws(() => typeOfFile("tailwind.config.js"), /tailwind\.config\.js.*json.*css/i);
});

test("names keep dots inside a step apart, and can be taken apart again", () => {
  for (const path of [["space", "1.5"], ["a\\", "b"], ["a\\.b"], [".md\\:x", "--a"], [""], ["a", "", "b"]]) assert.deepEqual(stepsOf(nameOf(path)), path);
  assert.equal(nameOf(["space", "1.5"]), "space.1\\.5");
});

// JSON

test("JSON: groups, numbers, null, comments and trailing commas", () => {
  const text = '\ufeff// head\r\n{ "a": { "b": 1.50, /* "x": 1, */ "c": null, },\r\n "u": "https://x.org/*no*/,}", "d": [true, "",], // end\r\n}\r\n';
  assert.deepEqual(flat(text), { "a.b": 1.5, "a.c": null, u: "https://x.org/*no*/,}", "d.0": true, "d.1": "" });
  assert.deepEqual(one({ "a.b": { c: "\u00e9\"\\" } }), [{ path: ["a.b", "c"], name: "a\\.b.c", value: '\u00e9"\\', kind: "text" }]);
});

test("JSON: names of the language itself are names like any other", () => {
  const text = '{ "__proto__": { "constructor": 1 }, "toString": { "value": { "__proto__": 2 }, "type": "color" }, "hasOwnProperty": { "value": 1, "type": "constructor" } }';
  const { values } = readValues(text, "json");
  assert.deepEqual(values.map(({ name }) => name), ["__proto__.constructor", "toString", "hasOwnProperty"]);
  assert.ok(Object.hasOwn(values[1].value, "__proto__"));
  assert.equal(values[2].kind, "number");
});

test("JSON: the order of the file stays, also for names that are numbers", () => {
  assert.deepEqual(readValues('{ "b": 1, "900": 2, "100": 3 }', "json").values.map(({ name }) => name), ["b", "900", "100"]);
});

test("JSON: what cannot be read is an error with its line", () => {
  refuses("json", [
    ['{\n "a": 1\n "b": 2 }', /^line 3: /],
    ['{\n "a": 1,\n "a": 2 }', /^line 3: .*"a".*twice/],
    ['{ "a": 1 }\n{ }', /^line 2: /],
    ['{\n "a": 01 }', /^line 2: /],
    ['{ "a": "x\ny" }', /^line 1: /],
    ['{\n "a": "\\x" }', /^line 2: /],
    ['{\n "a": [1,, 2] }', /^line 2: /],
    ["{\n /* open", /^line 2: .*comment/],
    ["{ 'a': 1 }", /^line 1: /],
    ["{\n a: 1 }", /^line 2: /],
    ["{\n", /^line 2: .*end/],
    ["", /^line 1: .*end/],
    ["{ \"a\": NaN }", /^line 1: /],
    ["5", /^line 1: .*group/],
  ]);
});

test("lists are addressed by different names or ids, others by number", () => {
  assert.deepEqual(flat({ l: [{ name: "a", v: 1 }, { name: "b", v: 2 }] }), { "l.a.v": 1, "l.b.v": 2 });
  assert.deepEqual(flat({ l: [{ id: 1, name: "a", v: 1 }, { id: 2, name: "a", v: 2 }] }), { "l.1.name": "a", "l.1.v": 1, "l.2.name": "a", "l.2.v": 2 });
  assert.deepEqual(flat({ l: [{ id: "x", name: "a", v: 1 }] }), { "l.a.id": "x", "l.a.v": 1 });
  assert.deepEqual(flat({ l: [{ name: "a", v: 1 }, { name: "a", v: 2 }] }), { "l.0.name": "a", "l.0.v": 1, "l.1.name": "a", "l.1.v": 2 });
  assert.deepEqual(flat({ l: [{ name: "a", v: 1 }, 5] }), { "l.0.name": "a", "l.0.v": 1, "l.1": 5 });
  assert.deepEqual(flat({ l: [{ name: "a" }, { name: "b", v: 1 }] }), { "l.a.name": "a", "l.b.v": 1 }, "a name alone is the value");
  assert.deepEqual(flat({ l: [{ name: { x: 1 } }, [2, 3]] }), { "l.0.name.x": 1, "l.1.0": 2, "l.1.1": 3 });
});

test("tokens of the standard are one value each, with their description", () => {
  const dimension = { value: 4, unit: "px" };
  assert.deepEqual(one({ space: { $type: "dimension", $description: "All gaps", s: { $value: dimension, $description: "Small" }, sub: { m: { $value: "{space.s}" } } } }), [
    { path: ["space", "$description"], name: "space.$description", value: "All gaps", kind: "text" },
    { path: ["space", "s"], name: "space.s", value: dimension, kind: "dimension", about: "Small" },
    { path: ["space", "sub", "m"], name: "space.sub.m", value: "{space.s}", kind: "dimension" },
  ]);
  const objects = {
    color: { colorSpace: "srgb", components: [0, 0, 0] },
    shadow: [{ offsetX: dimension, offsetY: dimension, blur: dimension, spread: dimension, color: "{a}" }],
    typography: { fontFamily: ["A", "B"], fontSize: dimension },
    cubicBezier: [0, 0, 1, 1],
    duration: { value: 1, unit: "s" },
    fontFamily: ["A", "B"],
    fontWeight: 400,
    number: 2,
  };
  const values = one(Object.fromEntries(Object.entries(objects).map(([$type, $value]) => [$type, { $type, $value }])));
  assert.deepEqual(values.map(({ value }) => value), Object.values(objects));
  assert.deepEqual(values.map(({ kind }) => kind), ["color", "shadow", "font", "easing", "duration", "font", "font", "number"]);
});

test("the older form is one value as well, and its objects stay whole", () => {
  assert.deepEqual(one({ a: { value: "#000000", type: "color", description: "Ink" }, b: { value: { x: 0, y: 1, blur: 2, color: "#000000" }, type: "boxShadow" }, c: { value: null, comment: "Later" } }), [
    { path: ["a"], name: "a", value: "#000000", kind: "color", about: "Ink" },
    { path: ["b"], name: "b", value: { x: 0, y: 1, blur: 2, color: "#000000" }, kind: "shadow" },
    { path: ["c"], name: "c", value: null, kind: "text", about: "Later" },
  ]);
  assert.deepEqual(one({ a: { value: 4, unit: "px" } }), [{ path: ["a"], name: "a", value: { value: 4, unit: "px" }, kind: "dimension" }], "a dimension without a type");
});

test("nothing beside a value vanishes", () => {
  const { values, passedOver } = readValues(JSON.stringify({ a: { value: "#000000", type: "color", usage: "Ink", description: "Dark", contrast: 7, $deprecated: true, $extensions: { x: 1 }, soft: { value: 2, type: "number" } } }), "json");
  assert.deepEqual(values.map(({ name, value, about }) => [name, value, about]), [["a", "#000000", "Dark\nInk"], ["a.contrast", 7, undefined], ["a.$deprecated", true, undefined], ["a.soft", 2, undefined]]);
  assert.deepEqual(passedOver.map(({ name, value }) => [name, value]), [["a.$extensions", { x: 1 }]]);
  assert.deepEqual(flat({ button: { type: "submit", usage: "Forms", description: "x" }, type: { body: 1 } }), { "button.type": "submit", "button.usage": "Forms", "button.description": "x", "type.body": 1 });
  assert.deepEqual(flat({ a: { value: 1, type: { odd: 2 }, usage: 3, $description: "" } }), { a: 1, "a.type.odd": 2, "a.usage": 3 });
  assert.deepEqual(flat({ a: { $type: 5, b: 1 } }), { "a.$type": 5, "a.b": 1 });
  assert.deepEqual(flat({ a: { $value: 1, $type: "number", type: "x" } }), { a: 1, "a.type": "x" });
  assert.deepEqual(flat({ value: 1, $value: 2, type: "x" }), { value: 1, $value: 2, type: "x" }, "the file itself is no token");
});

test("an object with one value per mode, which has no type, is taken apart", () => {
  assert.deepEqual(one({ l: [{ name: "ink", value: { day: "#000000", night: "#ffffff" }, usage: "Text" }] }), [
    { path: ["l", "ink", "value", "day"], name: "l.ink.value.day", value: "#000000", kind: "color", about: "Text" },
    { path: ["l", "ink", "value", "night"], name: "l.ink.value.night", value: "#ffffff", kind: "color", about: "Text" },
  ]);
  assert.deepEqual(one({ a: { value: { b: { value: { c: 1, d: "x" }, usage: "Inner" }, e: 2 }, usage: "Outer" } }).map(({ name, about }) => [name, about]), [["a.value.b.value.c", "Inner\nOuter"], ["a.value.b.value.d", "Inner\nOuter"], ["a.value.e", "Outer"]]);
  assert.deepEqual(flat({ a: { value: { b: {} }, usage: "Nothing to describe" } }), { "a.usage": "Nothing to describe" });
  assert.deepEqual(flat({ value: { a: { value: 1, type: "number" } }, other: 2 }), { "value.a": 1, other: 2 });
});

test("the kind follows from the look", () => {
  const looks = {
    color: ["#abc", "#aabbcc80", "rgb(1 2 3)", "rgba(var(--a), 0.5)", "hsl(var(--a))", "OKLCH(0.5 0.1 20)", "color(display-p3 1 0 0)", "transparent", "white"],
    dimension: ["4px", "-0.5rem", "150%", ".5em", "1e2px", { value: 1, unit: "px" }],
    number: [0, 1.5, "1.5", "-2"],
    duration: ["100ms", ".2s", { value: 1, unit: "s" }],
    easing: ["cubic-bezier(0, 0, 1, 1)", "ease-in-out", "steps(4, end)", [0, 0, 1, 1]],
    shadow: ["0 1px 2px #000", "inset 0 0 0 1px rgb(0 0 0 / 0.1), 0 1px 2px var(--c)", "0 1px 2px {color.a-b}", [{ x: 1, y: 1, blur: 2 }]],
    font: ['"Some Sans", sans-serif', "Some Sans, Other, serif", ["A", "serif"]],
    reference: ["{a.b-c}", "var(--a-b)", "var( --a )", "var(--a, 4px)"],
    calculation: ["{a} * 2", "{a}+{b}", "{a} - 4", "calc(1px + 2px)", "calc(var(--a) * 2)", "clamp(1rem, 2vw, 3rem)", "var(--a) * 2"],
    text: [null, true, "", "Ink", "12-14", "a/b", "{a-b} {c}", "4px 8px", "1px solid #000", "don't", "12 * 3", "#abcde", "#commas", "4 px", "https://a.b/c", "var(--a) var(--b)"],
  };
  for (const [kind, values] of Object.entries(looks)) for (const value of values) assert.equal(kindOf(value), kind, JSON.stringify(value));
  assert.equal(kindOf("{a}", "color"), "color", "a type goes first");
  assert.equal(kindOf("4px", "something"), "dimension", "a type nobody knows says nothing");
});

// YAML

test("YAML: groups, lists, quotes, comments and one-line forms", () => {
  const text = `# head
---
a:
  b: 1   # note
  'c d': it's "fine" # note
  "e\\u00e9": "x # y\\n\\"z\\""

  f: 'it''s'
list:
- name: one
  v: -1.5e1
-   name: two
    v: ~
deeper:
    - - 1
      - true
    -
      k: http://x.org:80/#top
flow: { a: 1, "b": [x y, 'z, }', ], c: {}, d: }
empty:
last: 010`;
  assert.deepEqual(flat(text, "yaml"), {
    "a.b": 1, "a.c d": 'it\'s "fine"', "a.e\u00e9": 'x # y\n"z"', "a.f": "it's",
    "list.one.v": -15, "list.two.v": null,
    "deeper.0.0": 1, "deeper.0.1": true, "deeper.1.k": "http://x.org:80/#top",
    "flow.a": 1, "flow.b.0": "x y", "flow.b.1": "z, }", "flow.d": null,
    empty: null, last: "010",
  });
  assert.deepEqual(flat(text.replaceAll("\n", "\r\n"), "yaml"), flat(text, "yaml"));
  assert.deepEqual(flat("a: 4px # note\nb: 4px #note\nc: a#b0b0b0\n", "yaml"), { a: "4px", b: "4px", c: "a#b0b0b0" });
  assert.deepEqual(flat("- a\n- b: 1\n", "yaml"), { 0: "a", "1.b": 1 });
});

test("YAML: anything beyond that is refused with its line", () => {
  refuses("yaml", [
    ["a: 1\nb: &x 2", /^line 2: .*anchor/i],
    ["a: 1\nb: *x", /^line 2: .*alias/i],
    ["a: !!str 2", /^line 1: .*tag/i],
    ["a: |\n  text", /^line 1: .*lines/],
    ["a: >-\n  text", /^line 1: .*lines/],
    ["a: one\n  two", /^line 2: /],
    ['a: "one\n  two"', /^line 1: .*quote/],
    ["a:\n\tb: 1", /^line 2: .*tab/],
    ["a: 1\tb", /^line 1: .*tab/],
    ["a: 1\n---\nb: 2", /^line 2: .*document/],
    ["a: 1\n...\nb: 2", /^line 2: .*document/],
    ["--- a: 1", /^line 1: /],
    ["%YAML 1.2\n---\na: 1", /^line 1: /],
    ["a: 1\na: 2", /^line 2: .*"a".*twice/],
    ["a: { b: 1, b: 2 }", /^line 1: .*"b".*twice/],
    ["a: 1\n<<: { b: 2 }", /^line 2: /],
    ["a: 1\nb", /^line 2: /],
    ["a: 1\n- b", /^line 2: /],
    ["a:\n    b: 1\n  c: 2", /^line 3: /],
    ["a:\n  b: 1\n c: 2", /^line 3: /],
    ["- a\nb: 1", /^line 2: /],
    ["a: 1\nc: #a1b2c3", /^line 2: .*comment.*quotes/],
    ["a: 1\nc: 0 1px 2px #00000033", /^line 2: .*comment.*quotes/],
    ["- 1px solid #a1b2c3 # note", /^line 1: .*comment.*quotes/],
    ["c: {color.ink}", /^line 1: .*quotes/],
    ["c: {color.ink} * 2", /^line 1: /],
    ["c: [rgb(1, 2, 3), x]", /^line 1: .*quotes/],
    ["c: [a, b", /^line 1: /],
    ["c: [a,, b]", /^line 1: /],
    ["c: { a: 1 } b", /^line 1: /],
    ["c: [a: 1]", /^line 1: /],
    ["c: {a:1}", /^line 1: /],
    ["c: a: b", /^line 1: .*quotes/],
    ["c: @a", /^line 1: .*quotes/],
    ["c: - a", /^line 1: /],
    ["? a\n: b", /^line 1: /],
    ['c: "\\q"', /^line 1: /],
    ['c: "a" b', /^line 1: /],
    ["just text", /^line 1: /],
    ["# nothing\n", /^line 1: .*no values/],
  ]);
});

test("the head of a DESIGN.md is read, with the lines of the file", () => {
  assert.deepEqual(flat("---\na: 1\n---\nb: 2\n", "md"), { a: 1 });
  refuses("md", [
    ["---\na: 1\nb: *x\n---\n", /^line 3: /],
    ["# Title\n\na: 1", /^line 1: .*---/],
    ["---\na: 1\n", /^line 1: .*---/],
  ]);
  assert.equal(fixture("DESIGN.md").find(({ name }) => name === "components.button.backgroundColor").kind, "reference");
});

// CSS

test("CSS: custom properties with their place", () => {
  const css = `@charset "utf-8"; @import url(a;b.css) screen;
/* --no: 1; } */
:root,
  .plain { --a: 1px; color: red; --b : "x; } /* y */" ; }
@theme inline { --color-*: initial; --last: 2 }
[data-theme="dark  blue"] { --a: 3px }
@media (prefers-color-scheme: dark) { :root { --a: 4px; .card { --deep: { a: b; c: d }; &:hover { --a:5px } } } }
.md\\:x { --e:; --f: a /* note */
   b; --g: url(data:image/svg+xml;utf8,a"b'/*{) ; --h: [x;y] (a;b); --i\\:j: 1 }
@property --p { syntax: "<color>"; inherits: false; initial-value: red }
@layer base, top;`;
  assert.deepEqual(readValues(css, "css").values.map(({ path, value }) => [...path, value]), [
    [":root, .plain", "--a", "1px"],
    [":root, .plain", "--b", '"x; } /* y */"'],
    ["@theme inline", "--color-*", "initial"],
    ["@theme inline", "--last", "2"],
    ['[data-theme="dark  blue"]', "--a", "3px"],
    ["@media (prefers-color-scheme: dark)", ":root", "--a", "4px"],
    ["@media (prefers-color-scheme: dark)", ":root", ".card", "--deep", "{ a: b; c: d }"],
    ["@media (prefers-color-scheme: dark)", ":root", ".card", "&:hover", "--a", "5px"],
    [".md\\:x", "--e", ""],
    [".md\\:x", "--f", "a b"],
    [".md\\:x", "--g", "url(data:image/svg+xml;utf8,a\"b'/*{)"],
    [".md\\:x", "--h", "[x;y] (a;b)"],
    [".md\\:x", "--i\\:j", "1"],
    ["@property --p", "initial-value", "red"],
  ]);
});

test("CSS: the last of two values in one place counts, and the first is reported", () => {
  const { values, passedOver } = readValues(":root { --a: 1; }\n.x { --a: 9 }\n:root {\n --a: 2; --b: 3 !important; --b: 4 }", "css");
  assert.deepEqual(values.map(({ name, value }) => [name, value]), [[":root.--a", "2"], ["\\.x.--a", "9"], [":root.--b", "3"]]);
  assert.deepEqual(passedOver.map(({ name, value }) => [name, value]), [[":root.--a", "1"], [":root.--b", "4"]]);
  assert.match(passedOver[0].why, /line 4/);
});

test("CSS: what a browser would skip without a word is an error with its line", () => {
  refuses("css", [
    [":root {\n --a: 1;", /^line 1: .*closed/],
    [":root { }\n}", /^line 2: /],
    [":root {\n --a: (1;\n }", /^line 2: /],
    [":root {\n --a: 1); }", /^line 2: /],
    [":root {\n --a: \"x\n; }", /^line 2: .*quote/],
    [":root {\n /* --a: 1; }", /^line 2: .*comment/],
    [":root { --a: 1; // note\n --b: 2; }", /^line 1: .*\/\//],
    ["// note\n:root { --b: 2; }", /^line 1: .*\/\//],
    [":root {\n --a 1; }", /^line 2: /],
    ["\n--a: 1;", /^line 2: /],
    [":root { --a: url(x", /^line 1: /],
    ["$a: 1;", /^line 1: /],
  ]);
});

// Limits

test("size, depth and number of values have limits", () => {
  const many = 50_001;
  assert.throws(() => readValues(" ".repeat(5 * 1024 * 1024 + 1), "json"), /5 MB/);
  assert.throws(() => readValues(JSON.stringify(Array(many).fill(1)), "json"), /50,?000/);
  assert.throws(() => readValues("- 1\n".repeat(many), "yaml"), /50,?000/);
  assert.throws(() => readValues(`a {${Array.from({ length: many }, (_, i) => `--a${i}:1`).join(";")}}`, "css"), /50,?000/);
  const nested = { json: (n) => `${'{"a":'.repeat(n)}1${"}".repeat(n)}`, yaml: (n) => `${Array.from({ length: n }, (_, i) => `${" ".repeat(i)}a:`).join("\n")} 1`, css: (n) => `${"a{".repeat(n)}--a:1${"}".repeat(n)}` };
  for (const [type, text] of Object.entries(nested)) {
    assert.equal(readValues(text(50), type).values.length, 1, type);
    assert.throws(() => readValues(text(51), type), /line \d+: .*50/, type);
  }
  assert.throws(() => readValues(`a: ${"[".repeat(60)}`, "yaml"), /50/);
  assert.throws(() => readValues(`${"- ".repeat(60)}1`, "yaml"), /50/);
  assert.throws(() => readValues(`a { --a: ${"(".repeat(60)}`, "css"), /50/);
});

test("a long name above many values is refused, not repeated for each of them", () => {
  const long = "n".repeat(2001);
  const many = Array.from({ length: 1000 }, (_, i) => i);
  const texts = { json: `{"${long}":[${many}]}`, yaml: `${long}:\n${many.map((i) => `- ${i}`).join("\n")}`, css: `${long}{${many.map((i) => `--a${i}:1`).join(";")}}` };
  for (const [type, text] of Object.entries(texts)) {
    assert.throws(() => readValues(text, type), /2,?000/, type);
    assert.equal(readValues(text.replace(long, long.slice(10)), type).values.length, 1000, type);
  }
  assert.throws(() => readValues(JSON.stringify({ [long]: { $extensions: 1 } }), "json"), /2,?000/);
});

test("no file of 5 MB takes long", () => {
  // Half a megabyte is enough to show a pattern that runs in quadratic time.
  const fill = (part) => part.repeat(Math.floor(500_000 / part.length));
  const long = (type, text, mostTime = 5000) => {
    const start = performance.now();
    try {
      readValues(text, type);
    } catch (error) {
      assert.match(error.message, /^line \d+: |50,?000|2,?000/, `${type} ${text.slice(0, 20)}`);
    }
    const took = performance.now() - start;
    assert.ok(took < mostTime, `${type} ${JSON.stringify(text.slice(0, 30))} took ${Math.round(took)} ms`);
  };
  const wide = { json: (i) => `"a${i}":"${"x ".repeat(60)}"`, yaml: (i) => `a${i}: ${"x ".repeat(60)}`, css: (i) => `--a${i}:${"x ".repeat(60)}` };
  const list = (type) => Array.from({ length: 37_000 }, (_, i) => wide[type](i));
  for (const [type, text] of Object.entries({ json: `{${list("json").join(",")}}`, yaml: list("yaml").join("\n"), css: `a{${list("css").join(";")}}` })) {
    assert.ok(text.length > 4.5 * 1024 * 1024);
    assert.equal(readValues(text, type).values.length, 37_000);
    long(type, text, 15_000); // About three seconds on a slow computer.
  }
  for (const part of [" ", "1", "a", "[", "{", "(", '"', "'", "/*", "*/", "\\", "\\a", "#", "-", "- ", ":", ": ", "a: ", ",", "\n", "a\n", "a:\n", "{a", "{}", "--a:", "url(", "var(", "var( ", "!", " #", "@", ";", "/"]) {
    long("json", `{"a":${fill(part)}`);
    long("json", `{"a":"${fill(part).replace(/["\n\\]/g, " ")}"}`);
    long("yaml", fill(part));
    long("yaml", `a: ${fill(part)}`);
    long("yaml", `a: "${fill(part).replace(/["\n\\]/g, " ")}"`);
    long("css", fill(part));
    long("css", `a{--a:${fill(part)}}`);
  }
  // Many values of middle length, each of which is looked at.
  for (const part of ["1", " ", "{", "{a", "var(", "var( ", "x,", "'", "- "]) long("json", JSON.stringify(Array(200).fill(part.repeat(Math.floor(5000 / part.length)))));
});

// The command

const write = (name, text) => {
  const file = join(tempDir(), name);
  writeFileSync(file, text);
  return file;
};
const counted = (lines) => lines.reduce((sum, line) => sum + Number(line.match(/: (\d+) values?, /)?.[1] ?? 1), 0);

test("every fixture is read, and its summary counts every value once", () => {
  for (const name of readdirSync(fixtures)) {
    const values = fixture(name);
    assert.ok(values.length > 5, name);
    assert.equal(new Set(values.map((value) => value.name)).size, values.length, name);
    for (const { path, name: written } of values) assert.deepEqual(stepsOf(written), path);
    assert.equal(counted(sumUp(values)), values.length, name);
  }
  assert.equal(fixture("named.json").find(({ name }) => name === "spacing.tokens.space-1\\.5").about, "Chips");
  assert.deepEqual(fixture("studio.json").map(({ kind }) => kind), ["color", "color", "dimension", "dimension", "shadow", "font"]);
});

test("groups with the same structure become one line", () => {
  const palette = Object.fromEntries(["sand", "reef", "foam"].map((hue, i) => [hue, Object.fromEntries(Array.from({ length: 3 + i }, (_, k) => [`${k + 1}00`, "#000000"]))]));
  const lines = sumUp(one({ title: "x", palette, styles: [{ name: "body", size: "17px", line: 1.5 }, { name: "lead", size: "20px", line: 1.4 }] }));
  assert.equal(lines.length, 4, lines.join("\n"));
  assert.match(lines[0], /^title: text = "x"$/);
  assert.match(lines[1], /^palette\.\*\.\*: 12 values, 12 color, such as palette\.sand\.100 = "#000000", palette\.sand\.200 = "#000000"$/);
  assert.match(lines[2], /^styles\.\*\.size: 2 values, 2 dimension, /);
  assert.match(lines[3], /^styles\.\*\.line: 2 values, 2 number, /);
});

test("a summary keeps the topics of a file apart and sorts many single values by their kind", () => {
  const css = `:root { ${Array.from({ length: 20 }, (_, i) => `--c${i}: #000000; --s${i}: ${i}px;`).join(" ")} }`;
  assert.deepEqual(sumUp(readValues(css, "css").values).map((line) => line.split(", such")[0]), [":root.{--c0,--c1,--c2,--c3,--c4,--c5,…}: 20 values, 20 color", ":root.{--s0,--s1,--s2,--s3,--s4,--s5,…}: 20 values, 20 dimension"]);
  assert.deepEqual(sumUp(one({ space: { s: "4px", m: "8px" }, radius: { s: "2px", m: "3px" } })).map((line) => line.split(":")[0]), ["space.*", "radius.*"]);
  assert.deepEqual(sumUp([]), []);
});

test("the command sums up a large file in less than 300 lines and shows one group in full", async () => {
  // Uneven on purpose: each group has names of its own, and every seventh has one value more.
  const json = { about: { name: "Large" }, palette: {}, odd: {} };
  for (let i = 0; i < 100; i++) json.palette[`hue-${i}`] = Object.fromEntries(Array.from({ length: 10 }, (_, k) => [k * 100, i % 9 ? "#000000" : "{about.name}"]));
  for (let i = 0; i < 500; i++) json.odd[`n${i}`] = { [`a${i}`]: 1, [`b${i}`]: { [`c${i}`]: "4px", d: { [`e${i % 40}`]: "x" } }, ...(i % 7 ? {} : { [`f${i}`]: null }) };
  const file = write("large.json", JSON.stringify(json));
  const { code, json: output } = await runCli(["values", file]);
  assert.equal(code, 0);
  assert.ok(output.count >= 2500);
  assert.ok(JSON.stringify(output, null, 2).split("\n").length < 300);
  assert.equal(counted(output.values), output.count);
  assert.ok(output.values.some((line) => line.startsWith("palette.*.*: 1000 values, ")), "an orderly group stays as it is beside a messy one");
  const under = await runCli(["values", file, "--under", "palette.hue-3"]);
  assert.equal(under.json.values.length, 10);
  assert.equal(under.json.values[1], 'palette.hue-3.100: color = "#000000"');
});

test("the command names what it cannot read", async () => {
  const run = async (args, code) => {
    const result = await runCli(["values", ...args]);
    assert.equal(result.code, code, result.stderr || JSON.stringify(result.json));
    return result;
  };
  const broken = write("a.yaml", "a: 1\nb: *x\n");
  assert.deepEqual((await run([broken], 1)).json.errors.map(({ field }) => field), [broken]);
  const wide = Buffer.from("{}", "utf16le");
  assert.match((await run([write("b.json", Buffer.concat([Buffer.from([0xff, 0xfe]), wide]))], 1)).json.errors[0].message, /UTF-8/);
  assert.match((await run([write("c.json", " ".repeat(5 * 1024 * 1024 + 1))], 1)).json.errors[0].message, /5 MB/);
  const named = join(fixtures, "named.json");
  assert.match((await run([named, "--under", "nothing"], 2)).stderr, /nothing/);
  assert.match((await run([join(fixtures, "none.json")], 2)).stderr, /none\.json does not exist/);
  assert.match((await run([write("d.js", "")], 2)).stderr, /d\.js/);
  const chips = await run([named, "--under", "spacing.tokens.space-1\\.5"], 0);
  assert.deepEqual(chips.json.values, ['spacing.tokens.space-1\\.5: dimension = "6px" (Chips)']);
  const css = await run([join(fixtures, "theme.css")], 0);
  assert.equal((await run([join(fixtures, "theme.css"), "--under", ":root"], 0)).json.passedOver, undefined);
  assert.equal(css.json.passedOver.length, 1);
  assert.match(css.json.passedOver[0], /--radius-pot = "0\.5rem"/);
});
