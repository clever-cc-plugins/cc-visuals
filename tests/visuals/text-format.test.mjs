import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { parseTextFormat } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/text-format.mjs";

// The structure has no prototype, so that no field name is special. JSON makes it comparable.
const parse = (text) => JSON.parse(JSON.stringify(parseTextFormat(text)));
const raw = String.raw;

const read = {
  "nothing": ["", {}],
  "only comments": ["# one\n  # two", {}],
  "bare values": ["a: 400 b: -1.5e+3\tc: true d: SANS", { a: ["400"], b: ["-1.5e+3"], c: ["true"], d: ["SANS"] }],
  "both kinds of quotes": [raw`a: "x y" b: 'it"s'`, { a: ["x y"], b: ['it"s'] }],
  "adjacent strings join": [`a: "one" 'two'  # c\n "three"`, { a: ["onetwothree"] }],
  "the usual escapes": [raw`a: "\a\b\f\n\r\t\v\\\'\"\?"`, { a: ["\x07\b\f\n\r\t\v\\'\"?"] }],
  "octal and hex are bytes of UTF-8": [raw`a: "Z\303\274rich \xc3\xa9" b: "\303" "\274"`, { a: ["Zürich é"], b: ["ü"] }],
  "code points": [raw`a: "\u00e9\U0001F600"`, { a: ["é😀"] }],
  "braces and # in a string": [`a: "} # {" # } {`, { a: ["} # {"] }],
  "repeated fields are lists": ['a: 1 b { c: "x" } a: 2 b {}', { a: ["1", "2"], b: [{ c: ["x"] }, {}] }],
  "every way to write a message": ["a { x: 1 } a: { x: 2 } a < x: 3 > a: <x: 4> a\n{\nx: 5\n }", { a: ["1", "2", "3", "4", "5"].map((x) => ({ x: [x] })) }],
  "separators": ["a: 1, b: 2; c { d: 3; }, e: 4", { a: ["1"], b: ["2"], c: [{ d: ["3"] }], e: ["4"] }],
  "nesting": ['a { b { name: "inner" } } name: "outer"', { a: [{ b: [{ name: ["inner"] }] }], name: ["outer"] }],
  "names that JavaScript knows": ["__proto__: 1 constructor: 2", JSON.parse('{ "__proto__": ["1"], "constructor": ["2"] }')],
};

const refused = {
  "a block that is not closed": ["a: 1\nb {\n c: 2\n", /^line 4: .*not closed/],
  "a brace too many": ["a: 1\n}\n", /^line 2: /],
  "a brace of the other kind": ["a { b: 1 >", /^line 1: /],
  "a string that is not closed": ['a: 1\nb: "x\n', /^line 2: /],
  "a string without a colon": ['a "x"', /^line 1: /],
  "a value without a name": ['"x"', /^line 1: /],
  "a name without a value": ["a:", /^line 1: /],
  "two separators": ["a: 1,,", /^line 1: /],
  "a list in brackets": ['a: ["x"]', /^line 1: /],
  "an unknown escape": [raw`a: "\q"`, /^line 1: .*escape/],
  "a code point that does not exist": [raw`a: "\U00FFFFFF"`, /^line 1: .*escape/],
  "a byte that does not exist": [raw`a: "\777"`, /^line 1: .*escape/],
  "endless nesting": ["a {".repeat(100000), /^line 1: .*deep/],
  "a rest at the end": ["a: 1 %", /^line 1: /],
  "a rest after a comment, on its own line": ["a: 1 # note 5\n%", /^line 2: /],
  "a rest after several lines of comments": ["a: 1\r\n# one 1\r\n# two { }\r\n  [", /^line 4: /],
};

for (const [label, [text, expected]] of Object.entries(read)) test(`reads ${label}`, () => assert.deepEqual(parse(text), expected));

for (const [label, [text, message]] of Object.entries(refused)) test(`refuses ${label}`, () => assert.throws(() => parseTextFormat(text), { name: "SyntaxError", message }));

// A pattern that runs cannot be interrupted from inside, so these are read by a process of their own that can be stopped.
const parser = new URL("../../plugins/cc-visuals/skills/_shared/scripts/lib/text-format.mjs", import.meta.url).href;
function parseApart(text) {
  const code = `import { readFileSync } from "node:fs";
import { parseTextFormat } from ${JSON.stringify(parser)};
try {
  const fields = parseTextFormat(readFileSync(0, "utf8"));
  console.log("read", String(fields.a?.[0] ?? "").length);
} catch (error) {
  console.log(error.name, error.message);
}`;
  const { stdout, signal } = spawnSync(process.execPath, ["--input-type=module", "-e", code], { input: text, encoding: "utf8", timeout: 5000, killSignal: "SIGKILL" });
  assert.equal(signal, null, "not finished within 5 seconds");
  return stdout.trim();
}

const large = {
  "100,000 # and a rest": [`${"#".repeat(100000)}\n[`, /^SyntaxError line 2: /],
  "26 # and a rest": [`${"#".repeat(26)}\n[`, /^SyntaxError line 2: /],
  "100,000 comment lines and a rest": [`${"#\r\n".repeat(100000)}[`, /^SyntaxError line 100001: /],
  "a long string that is not closed": [`a: "${"x".repeat(1000000)}`, /^SyntaxError line 1: /],
  "many escapes in a string that is not closed": [`a: "${"\\n".repeat(500000)}\n`, /^SyntaxError line 1: /],
  "a string with 500,000 escapes": [`a: "${"\\n".repeat(500000)}"`, /^read 500000$/],
  "a string of 20 MB": [`a: "${"x".repeat(20000000)}"`, /^read 20000000$/],
};

for (const [label, [text, expected]] of Object.entries(large)) test(`ends in time with ${label}`, () => assert.match(parseApart(text), expected));
