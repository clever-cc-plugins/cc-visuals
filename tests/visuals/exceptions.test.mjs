import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { test } from "node:test";
import { checkWork } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-work.mjs";
import { checkExceptions } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-exceptions.mjs";
import { readExceptions } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/exceptions.mjs";
import { valuesFor } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/import-values.mjs";
import { readValues } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/read-values.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem, pluginRoot, tempDir } from "./helpers.mjs";

function write(dir, files) {
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), typeof content === "string" || Buffer.isBuffer(content) ? content : JSON.stringify(content));
  }
}

// A copy of the system ferry with more files, named from the project, and its exceptions.json. `tokens` changes its values.
async function open(exceptions, files = {}, { tokens = () => {}, index = () => {}, prepare = () => {} } = {}) {
  const { project, file } = copySystem("ferry", { "design-system/system.tokens.json": tokens, "design-system/design-system.json": index });
  write(project, files);
  if (exceptions !== undefined) write(project, { "design-system/exceptions.json": exceptions });
  prepare(project);
  const { system, errors } = await loadSystem(file, project);
  assert.deepEqual(errors, []);
  return { project, system, read: readExceptions(system) };
}
async function check(...args) {
  const { system, read, project } = await open(...args);
  assert.deepEqual(read.errors, []);
  return { ...checkExceptions(system, read), system, read, project };
}
const codes = ({ findings }) => findings.map(({ code }) => code);
const only = (result, code, severity, text, detail) => {
  assert.deepEqual(codes(result), [code], JSON.stringify(result.findings));
  const [finding] = result.findings;
  assert.deepEqual([finding.severity, finding.page], [severity, 0]);
  assert.match(finding.text, text);
  assert.match(finding.detail, detail);
};

const why = "The PDF tool reads only this file";
const copy = (more) => ({ files: [{ file: "../pdf/base.css", kind: "copy", why, ...more }] });
const mapping = (take, leave) => ({ files: { main: "../pdf/base.css" }, take: take.map(([from, to, more]) => ({ from, to, ...more })), ...(leave && { leave: leave.map((from) => ({ from, why: "Only for the tool" })) }) });
// The findings for a style sheet that is compared by a mapping.
const compared = (css, take, leave, more) => check(copy({ compare: "compare-pdf.json" }), { "pdf/base.css": css, "design-system/compare-pdf.json": mapping(take, leave) }, more);
const colored = (text, colors, { file = "pdf/base.css", values, ...more } = {}) => check({ files: [{ file: `../${file}`, kind: "copy", colors, why }], values }, { [file]: text }, more);
const river = (hex) => (json) => (json.color.river.$value = { colorSpace: "srgb", components: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), hex });

// The register

test("without a register everything is empty", async () => {
  const { system, read } = await open();
  assert.deepEqual(read, { files: [], values: [], errors: [] });
  assert.deepEqual(checkExceptions(system, read), { findings: [], copies: [] });
});

test("the entries are read with their places in the project", async () => {
  const { read, project } = await open({ files: [{ file: "../pdf/base.css", kind: "copy", colors: { "#1D4B5C": "color.river" }, why, asOf: "2026-04-02" }, { file: "../letter.dotx", kind: "unread", why: "Word" }], values: [{ value: "#1b1b1b", in: ["../icons/partner/**"], why: "Logo" }] });
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.files.map(({ file, path, kind, asOf }) => [file, path, kind, asOf]), [["pdf/base.css", join(project, "pdf/base.css"), "copy", "2026-04-02"], ["letter.dotx", join(project, "letter.dotx"), "unread", undefined]]);
  assert.deepEqual(read.values.map(({ value, fits }) => [value, fits("icons/partner/a/b.svg"), fits("icons/other.svg")]), [["#1b1b1b", true, false]]);
});

test("whatever is wrong in the register is named with its place", async () => {
  const file = { file: "../a.css", kind: "unread", why };
  const value = { value: "#1b1b1b", in: ["../a.css"], why };
  const colors = { "#1d4b5c": "color.river" };
  for (const [json, field, message] of [
    ["{ not json", "exceptions.json", /line 1/],
    ['{"files":[],"files":[]}', "exceptions.json", /twice/],
    ["", "exceptions.json", /./],
    [[], "exceptions.json", /object/],
    [Buffer.from([0xff, 0xfe, 0x7b]), "exceptions.json", /UTF-8/],
    [{ file: [] }, "file", /unknown.*files, values/],
    ['{"__proto__":[]}', "__proto__", /unknown/],
    [{ files: {} }, "files", /list/],
    [{ values: 5 }, "values", /list/],
    [{ files: [null] }, "files[0]", /object/],
    [{ values: ["#111111"] }, "values[0]", /object/],
    [{ files: [{ ...file, since: "2026" }] }, "files[0].since", /unknown/],
    [{ values: [{ ...value, file: "x" }] }, "values[0].file", /unknown/],
    [{ files: [{ ...file, why: " " }] }, "files[0].why", /reason/],
    [{ values: [{ ...value, why: undefined }] }, "values[0].why", /reason/],
    [{ files: [{ ...file, asOf: 2026 }] }, "files[0].asOf", /text/],
    [{ files: [{ ...file, kind: "constructor" }] }, "files[0].kind", /copy.*unread/],
    [{ files: [{ ...file, kind: "copy" }] }, "files[0]", /one of.*compare.*colors/],
    [{ files: [{ ...file, kind: "copy", colors, compare: "x.json" }] }, "files[0]", /one of/],
    [{ files: [{ ...file, colors }] }, "files[0].colors", /unread/],
    [{ files: [{ ...file, kind: "copy", colors: {} }] }, "files[0].colors", /at least one/],
    [{ files: [{ ...file, kind: "copy", colors: [] }] }, "files[0].colors", /at least one/],
    [{ files: [{ ...file, kind: "copy", colors: { "#12345": "color.river" } }] }, "files[0].colors.#12345", /color/],
    [{ files: [{ ...file, kind: "copy", colors: { "#123456": 5 } }] }, "files[0].colors.#123456", /token/],
    [{ files: [{ ...file, file: 5 }] }, "files[0].file", /path/],
    [{ files: [{ ...file, file: "../pdf" }] }, "files[0].file", /folder/],
    [{ files: [{ ...file, file: "../../x.css" }] }, "files[0].file", /outside/],
    [{ files: [file, { ...file, file: "./../a.css" }] }, "files[1].file", /twice/],
    [{ values: [{ ...value, value: 5 }] }, "values[0].value", /color or/],
    [{ values: [{ ...value, value: "#12345" }] }, "values[0].value", /color/],
    [{ values: [{ ...value, value: "lab(1 2 3" }] }, "values[0].value", /color/],
    [{ files: [{ ...file, file: "/a.css" }] }, "files[0].file", /absolute/],
    [{ files: [{ ...file, kind: "copy", compare: "/m.json" }] }, "files[0].compare", /absolute/],
    [{ values: [{ ...value, in: ["/icons/**"] }] }, "values[0].in[0]", /absolute/],
    [{ values: [{ ...value, value: "Lora, serif" }] }, "values[0].value", /one/],
    [{ values: [{ ...value, in: [] }] }, "values[0].in", /at least one/],
    [{ values: [{ ...value, in: "../a.css" }] }, "values[0].in", /list/],
    [{ values: [{ ...value, in: ["../a.css", 5] }] }, "values[0].in[1]", /path/],
    [{ values: [{ ...value, in: ["../../**"] }] }, "values[0].in[0]", /outside/],
    [{ values: [{ ...value, in: ["../*/../../x"] }] }, "values[0].in[0]", /\.\./],
    [{ values: [{ ...value, in: ["../a**"] }] }, "values[0].in[0]", /\*\*/],
    [{ values: [{ ...value, in: ["../*//a"] }] }, "values[0].in[0]", /empty/],
    [{ values: [{ ...value, in: ["../pdf"] }] }, "values[0].in[0]", /folder.*\/\*\*/],
    [{ values: [{ ...value, in: ["../pdf/"] }] }, "values[0].in[0]", /\/\*\*/],
  ]) {
    const { read, system } = await open(json, { "pdf/base.css": "a {}" });
    assert.ok(read.errors.some((error) => error.field === field && message.test(error.message)), `${JSON.stringify(json)}: ${JSON.stringify(read.errors)}`);
    checkExceptions(system, read); // What is left can still be checked.
  }
});

test("whatever is wrong in a mapping is an error of the register", async () => {
  const good = mapping([[":root.--a", "color.river"]]);
  const line = good.take[0];
  for (const [json, message] of [
    [{ ...good, files: undefined }, /files.*at least one/],
    [{ ...good, take: [] }, /take.*at least one/],
    [{ ...good, take: undefined }, /take.*at least one/],
    [{ ...good, more: 1 }, /more.*unknown/],
    [{ ...good, take: [{ ...line, color: 1 }] }, /take\[0\]\.color.*unknown/],
    [{ ...good, take: [{ ...line, from: "a.**.b" }] }, /take\[0\]\.from/],
    [{ ...good, take: [{ ...line, to: "color.$1" }] }, /take\[0\]\.to.*\$1/],
    [{ ...good, leave: [{ from: "**" }] }, /leave\[0\]\.why.*reason/],
    [{ ...good, files: { main: "../other.css" } }, /does not name.*pdf\/base\.css/],
    [{ ...good, files: { main: "../pdf/base.css", b: "../../b.css" } }, /files\.b.*outside/],
    [{ ...good, files: { main: "../pdf/base.css", b: "/b.css" } }, /files\.b.*absolute/],
    [{ ...good, files: { main: "../pdf/base.css", b: 5 } }, /files\.b.*path is required/],
    [{ ...good, files: { main: "../pdf/base.css", b: "../b.js" } }, /files\.b.*\.css/],
    [{ ...good, files: { main: "../pdf/base.css", "a:b": "../b.css" } }, /files\.a:b.*letters/],
  ]) {
    const { read } = await open(copy({ compare: "m.json" }), { "pdf/base.css": ":root { --a: #1d4b5c }", "other.css": ":root { --a: #1d4b5c }", "design-system/m.json": json });
    assert.ok(read.errors.some((error) => error.field === "files[0].compare" && /m\.json/.test(error.message) && message.test(error.message)), `${JSON.stringify(json)}: ${JSON.stringify(read.errors)}`);
  }
});

test("nothing outside of the project is read, also not through a link", async () => {
  const away = tempDir();
  write(away, { "a.css": ":root { --secret: #123456 }", "m.json": mapping([["**", "color.river"]]), "exceptions.json": "{}" });
  const link = (to, at) => (project) => symlinkSync(join(away, to), join(project, at));
  const colors = { "#1d4b5c": "color.river" };
  for (const [json, at, field, to] of [
    [{ files: [{ file: "../link.css", kind: "copy", colors, why }] }, "link.css", "files[0].file", "a.css"],
    [{ files: [{ file: "../link/a.css", kind: "unread", why }] }, "link", "files[0].file", "."],
    [{ files: [{ file: "../link/none.css", kind: "unread", why }] }, "link", "files[0].file", "."],
    [copy({ compare: "m.json" }), "design-system/m.json", "files[0].compare", "m.json"],
    [{ values: [{ value: "#123456", in: ["../link/**"], why }] }, "link", "values[0].in[0]", "."],
    [undefined, "design-system/exceptions.json", "exceptions.json", "exceptions.json"],
  ]) {
    const { read } = await open(json, { "pdf/base.css": "a {}" }, { prepare: link(to, at) });
    assert.deepEqual(read.errors.map((error) => error.field), [field]);
    assert.match(read.errors[0].message, /outside/);
    assert.doesNotMatch(JSON.stringify(read), /secret/);
  }
  const { read } = await open(undefined, {}, { prepare: link("nowhere.json", "design-system/exceptions.json") });
  assert.equal(read.errors[0].field, "exceptions.json", "a link to nothing is no missing register");
});

test("patterns of places go step by step", async () => {
  const fitsOf = async (pattern) => (await open({ values: [{ value: "#123456", in: [pattern], why }] })).read.values[0].fits;
  for (const [pattern, yes, no] of [
    ["../icons/**", ["icons/a.svg", "icons/a/b/c.svg"], ["icons2/a.svg", "a/icons/a.svg"]],
    ["../**/logo.svg", ["logo.svg", "a/logo.svg", "a/b/logo.svg"], ["a/logo.svgx", "logo.svg/a"]],
    ["../**/a/**/b.svg", ["a/b.svg", "x/a/a/y/b.svg"], ["a.svg", "x/b.svg"]],
    ["../*/a-*.svg", ["x/a-1.svg", "x/a-.svg"], ["a-1.svg", "x/y/a-1.svg", "x/b-1.svg"]],
    ["../a*b*c", ["abc", "a1bb2c"], ["ab", "acb"]],
    ["../**", ["a", "a/b"], []],
    ["../a+(b).svg", ["a+(b).svg"], ["aab.svg"]],
    ["own/*", ["design-system/own/a.css"], ["own/a.css"]],
  ]) {
    const fits = await fitsOf(pattern);
    for (const path of yes) assert.equal(fits(path), true, `${pattern} ${path}`);
    for (const path of no) assert.equal(fits(path), false, `${pattern} ${path}`);
  }
  const began = Date.now();
  (await fitsOf(`../${"*a".repeat(2000)}b`))("a".repeat(4000));
  (await fitsOf(`../${"**/a/".repeat(500)}b`))("a/".repeat(2000) + "c");
  assert.ok(Date.now() - began < 3000);
});

test("an accepted value works in the search of finished work", async () => {
  const { system, read } = await open({ values: [{ value: "#1B1B1B", in: ["../icons/**"], why }, { value: "Lora", in: ["../a.css"], why }] }, { "icons/a.svg": '<path fill="#1b1b1b"/>', "a.css": "a { color: #1b1b1b; font-family: lora }" });
  const { colors, fonts } = checkWork(system, { files: ["a.css", "icons/a.svg"], accepted: read.values });
  assert.deepEqual([colors.map(({ places }) => places), fonts], [[["a.css:1"]], []]);
});

// Copies with a mapping

test("a copy that agrees has no finding, in whatever notation", async () => {
  const css = ":root { --a: #1D4B5C; --b: rgb(29 75 92); --c: hsl(196 52% 24%); --d: #1d4b5cff; --font: bitter, serif; --gap: .5rem; --none: 0rem; --w: bold; --lead: 160% } .dark { --a: var(--paper) } html { --paper: rgba(251, 249, 243, 1) }";
  const result = await compared(css, [[":root.{--a,--b,--c,--d}", "color.river"], [":root.--a", "role.main.light.accent", { refer: true }], ["\\.dark.--a", "role.main.light.on-accent"], ["html.--paper", "color.paper"], [":root.--font", "font.body"], [":root.--gap", "space.s"], [":root.--none", "radius.box"], [":root.--w", "weight.title"], [":root.--lead", "leading.body"]]);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.copies, [{ file: "pdf/base.css", equal: true, known: 11 }]);
});

test("times are the same in s and ms", async () => {
  const tokens = (json) => (json.duration = { $type: "duration", quick: { $value: { value: 200, unit: "ms" } } });
  assert.deepEqual((await compared(":root { --a: 0.2s }", [["**", "duration.quick"]], undefined, { tokens })).findings, []);
  assert.deepEqual(codes(await compared(":root { --a: 0.21s }", [["**", "duration.quick"]], undefined, { tokens })), ["copy-differs"]);
});

test("a value that differs is named with both values", async () => {
  const result = await compared(":root { --a: #1d4b5c; --b: #1d4b5d }", [[":root.--*", "color.river"]]);
  only(result, "copy-differs", "block", /^pdf\/base\.css: :root\.--b$/, /#1d4b5d.*color\.river.*#1d4b5c/);
  assert.deepEqual(result.copies, [{ file: "pdf/base.css", equal: false, known: 2 }]);
  only(await compared(":root { --a: #1d4b5c80 }", [["**", "color.river"]]), "copy-differs", "block", /--a/, /#1d4b5c80/);
  only(await compared(":root { --a: 9px }", [["**", "space.s"]]), "copy-differs", "block", /--a/, /9px.*0\.5rem/);
});

test("a role that has moved away is a difference, although no color of the palette has its value", async () => {
  for (const refer of [undefined, true, "color.ink"]) only(await compared(":root { --a: #abcdef }", [["**", "role.main.light.text", { refer }]]), "copy-differs", "block", /--a/, /#abcdef.*role\.main\.light\.text.*#22282a/);
});

test("light and dark values in one style sheet are kept apart", async () => {
  const css = ":root { --bg: #fbf9f3 } @media (prefers-color-scheme: dark) { :root { --bg: #22282a } }";
  const dark = "@media (prefers-color-scheme: dark).:root.--bg";
  assert.deepEqual((await compared(css, [[":root.--bg", "color.paper"], [dark, "color.ink"]])).findings, []);
  only(await compared(css, [[":root.--bg", "color.paper"], [dark, "color.river"]]), "copy-differs", "block", /dark.*--bg/, /#22282a.*#1d4b5c/);
});

test("a token that the system does not have", async () => {
  for (const to of ["color.nowhere", "color.constructor", "size.small", "zoo.river"]) {
    const result = await compared(":root { --a: #1d4b5c; --b: 1px }", [[":root.--a", "color.river"], [":root.--b", to]]);
    only(result, "copy-unknown-token", "block", /base\.css|compare-pdf\.json/, new RegExp(to.replace(".", "\\.")));
    assert.deepEqual(result.copies, [{ file: "pdf/base.css", equal: false, known: 1 }]);
  }
});

test("what no line covers, what cannot be read and what is missing keeps a copy from being equal", async () => {
  const river = [":root.--a", "color.river"];
  for (const [css, take, leave, text, detail] of [
    [":root { --a: #1d4b5c; --b: #abcdef }", [river], [], /--b/, /no line/],
    [":root { --a: #1d4b5c; --b: lab(50 1 1) }", [river, [":root.--b", "color.ink"]], [], /--b/, /lab/],
    [":root { --a: #1d4b5c; --b: calc(1px + 2px) }", [river, [":root.--b", "space.s"]], [], /--b/, /calculation/],
    [":root { --a: #1d4b5c }", [river, [":root.--gone", "color.ink"]], [], /compare-pdf\.json: take\[1\]\.from/, /--gone.*nothing/],
    [":root { --a: #1d4b5c }", [river], ["x"], /compare-pdf\.json: leave\[0\]\.from/, /nothing/],
    [":root { --a: #1d4b5c } p { color: #e63946 } b { color: #e63946 }", [river], [], /^pdf\/base\.css:1$/, /#e63946/],
    [":root { --a: #1d4b5c; --a: }", [river], [], /--a/, /./],
  ]) {
    const result = await compared(css, take, leave);
    only(result, "copy-uncovered", "warn", text, detail);
    assert.equal(result.copies[0].equal, false);
  }
});

test("what the mapping leaves out, what the system has and what is accepted needs no line", async () => {
  const files = { "pdf/base.css": ":root { --a: #1d4b5c; --x: #abcdef } p { color: var(--x); background: #fbf9f3; fill: #e63946 }", "design-system/compare-pdf.json": mapping([[":root.--a", "color.river"]], [":root.--x"]) };
  const result = await check({ ...copy({ compare: "compare-pdf.json" }), values: [{ value: "#e63946", in: ["../pdf/*"], why }] }, files);
  assert.deepEqual([result.findings, result.copies[0].equal], [[], true]);
});

test("one mapping for two files is checked once, and each file has its own answer", async () => {
  const files = { "a.json": { x: "#1d4b5c" }, "b.yaml": "x: '#000000'\n", "design-system/both.json": { files: { a: "../a.json", b: "../b.yaml" }, take: [{ from: "a:x", to: "color.river" }, { from: "b:x", to: "color.river" }] } };
  const register = { files: ["a.json", "b.yaml"].map((file) => ({ file: `../${file}`, kind: "copy", compare: "both.json", why })) };
  const result = await check(register, files);
  only(result, "copy-differs", "block", /^b\.yaml: x$/, /#000000/);
  assert.deepEqual(result.copies, [{ file: "a.json", equal: true, known: 1 }, { file: "b.yaml", equal: false, known: 1 }]);
  delete files["b.yaml"];
  const gone = await check(register, files);
  only(gone, "exception-gone", "warn", /^b\.yaml$/, /gone|does not exist/);
  assert.deepEqual(gone.copies.map(({ equal }) => equal), [true, false]);
});

test("a copy in which nothing is compared is not equal", async () => {
  const files = { "a.json": { x: "#1d4b5c" }, "b.json": { x: "#1d4b5c" }, "design-system/both.json": { files: { a: "../a.json", b: "../b.json" }, take: [{ from: "a:x", to: "color.river" }], leave: [{ from: "b:**", why: "x" }] } };
  const result = await check({ files: ["a.json", "b.json"].map((file) => ({ file: `../${file}`, kind: "copy", compare: "both.json", why })) }, files);
  only(result, "copy-uncovered", "warn", /^b\.json$/, /nothing in this file/i);
  assert.deepEqual(result.copies, [{ file: "a.json", equal: true, known: 1 }, { file: "b.json", equal: false, known: 0 }]);
});

test("what the reader passes over is named if it looks like a value", async () => {
  const json = (extensions) => ({ a: { $type: "color", $value: "#1d4b5c", $extensions: extensions } });
  const run = (content, { file = "c.json", leave, values } = {}) => check({ files: [{ file: `../${file}`, kind: "copy", compare: "m.json", why }], values }, { [file]: content, "design-system/m.json": { files: { main: `../${file}` }, take: [{ from: "a", to: "color.river" }], leave } });
  for (const mode of ["#ff0000", "red", "12px", "{b.night}", { value: 4, unit: "px" }, { deep: [{ x: "rgb(1 2 3)" }] }, "lab(50% 40 59)"]) {
    const result = await run(json({ mode: { dark: mode } }));
    only(result, "copy-uncovered", "warn", /^c\.json: a\.\$extensions$/, /leave/);
    assert.equal(result.copies[0].equal, false);
  }
  only(await run('a:\n  $type: color\n  $value: "#1d4b5c"\n  $extensions:\n    mode:\n      dark: "#ff0000"\n', { file: "c.yaml" }), "copy-uncovered", "warn", /\$extensions/, /#ff0000/);
  assert.deepEqual((await run(json({ tool: { id: "a1", order: 3, hidden: false } }))).findings, []);
  assert.deepEqual((await run(json({ mode: { dark: "#ff0000" } }), { leave: [{ from: "a.$extensions", why: "The night mode of the app" }] })).findings, []);
  assert.deepEqual((await run(json({ mode: { dark: "red" } }), { values: [{ value: "#ff0000", in: ["../c.json"], why }] })).findings, [], "needed there, so not gone");
  assert.deepEqual((await run(json({ mode: { dark: "#ff0000" } }), { values: [{ value: "#ff0000", in: ["../c.json"], why }] })).findings, []);
});

test("an import of a style sheet that the mapping does not name is no equal copy", async () => {
  const css = '@import "x.css"; :root { --a: #1d4b5c }';
  only(await compared(css, [[":root.--a", "color.river"]]), "copy-uncovered", "warn", /base\.css: @import/, /x\.css/);
  assert.deepEqual((await compared(css, [[":root.--a", "color.river"]], ["@import"])).findings, []);
  const both = { files: { main: "../pdf/base.css", x: "../pdf/x.css" }, take: [{ from: "main:**", to: "color.river" }, { from: "x:**", to: "color.river" }] };
  assert.deepEqual((await check(copy({ compare: "m.json" }), { "pdf/base.css": css, "pdf/x.css": ":root { --b: #1d4b5c }", "design-system/m.json": both })).findings, []);
  assert.deepEqual((await compared(":root { --a: #ff0000; --a: #1d4b5c }", [["**", "color.river"]])).findings, [], "the later one counts");
});

test("leave covers its own declaration, not its color elsewhere", async () => {
  const run = (rule) => compared(`:root{--a:#1d4b5c;--x:#ff0000}\n${rule}`, [[":root.--a", "color.river"]], [":root.--x"]);
  only(await run("p{color:#ff0000}"), "copy-uncovered", "warn", /^pdf\/base\.css:2$/, /#ff0000/);
  assert.deepEqual((await run("p{color:var(--x)}")).findings, []);
});

test("white and black by name, and colors that cannot be compared", async () => {
  const river = { "#1d4b5c": "color.river" };
  const white = await colored("a{color:#1d4b5c;background:white}\nb{color:black}", river);
  assert.deepEqual(white.findings.map(({ code, text }) => [code, text]), [["copy-uncovered", "pdf/base.css:1"], ["copy-uncovered", "pdf/base.css:2"]]);
  assert.equal(white.copies[0].equal, false);
  only(await colored("a{color:#1d4b5c} :root{--bg:white}", river), "copy-uncovered", "warn", /:1/, /white/);
  const rest = ["lab(50% 40 59.5)", "lch(50% 40 59)", "hwb(194 12% 50%)", "color(display-p3 1 0 0)", "color-mix(in srgb, var(--a) 50%, var(--b))", "rgb(from var(--a) 0 g b)"];
  for (const color of rest) {
    only(await colored(`a{color:#1d4b5c;background:${color}}`, river), "copy-uncovered", "warn", /^pdf\/base\.css:1$/, /cannot be compared/);
    only(await compared(`:root{--a:#1d4b5c} a{background:${color}}`, [["**", "color.river"]]), "copy-uncovered", "warn", /^pdf\/base\.css:1$/, /cannot be compared/);
  }
  const values = [{ value: "LAB(50%  40 59.5)", in: ["../pdf/**"], why }];
  assert.deepEqual((await colored("a{color:#1d4b5c;background:lab(50% 40 59.5)}", river, { values })).findings, []);
  only(await colored('c = "#1d4b5c"; d = "lab(50% 40 59.5)"', river, { file: "a.js" }), "copy-uncovered", "warn", /a\.js:1/, /cannot be compared/);
  assert.deepEqual((await colored('c = "#1d4b5c"; d = lab(x); e = color(d); f = rgb(r, g, b)', river, { file: "a.js" })).findings, [], "calls of a script");
  assert.deepEqual((await colored("a{color:#1d4b5c;background:rgb(0 0 0 / 0);fill:transparent}", river)).findings, [], "nothing is painted");
});

test("a change of transparency and a look-up need no line", async () => {
  const river = { "#1d4b5c": "color.river" };
  const silent = {
    "a.scss": ["rgba($white, .1)", "rgba(#1d4b5c, .5)", "rgba(var(--b0-rgb), .5)", 'color("gray-0")', "color($name)", 'rgba(color("gray-0"), .5)', "rgba(map-get($map, a), .5)", "transparentize($river, .5)", "color.adjust($river, $alpha: -.5)", "scale-color($river, $alpha: -50%)", "rgba(29, 75, 92, $o)"],
    "a.less": ["fade(@river, 50%)", "rgba(@river, .5)", "color('#1d4b5c')"],
    "a.css": ["hsl(var(--river) / .5)", "rgb(from var(--a) r g b / 50%)", "color(from var(--a) srgb r g b / .5)", "color-mix(in srgb, var(--a) 50%, transparent)", "color-mix(in oklab, transparent, var(--a) 20%)", "rgb(29 75 92 / var(--o))"],
  };
  for (const [file, colors] of Object.entries(silent)) for (const color of colors) assert.deepEqual((await colored(`a { color: #1d4b5c; background: ${color} }`, river, { file })).findings, [], color);
  for (const color of ["rgb(255 0 0 / var(--o))", "rgba(255, 0, 0, var(--o))", "rgba(#ff0000, .5)", "rgba(red, .5)"]) only(await colored(`a { color: #1d4b5c; background: ${color} }`, river, { file: "a.scss" }), "copy-uncovered", "warn", /a\.scss:1/, /neither in/);
  for (const css of ["filter: grayscale(1) invert(20%) contrast($x) saturate(1.5)", "-webkit-backdrop-filter: saturate($x)", "@include mix($a, $b)", "width: math.scale-up(2)"]) assert.deepEqual((await colored(`a { color: #1d4b5c; ${css} }`, river, { file: "a.scss" })).findings, [], css);
  assert.deepEqual((await colored("@mixin darken($a) { color: #1d4b5c }\n@function tint($a) { @return $a }", river, { file: "a.scss" })).findings, []);
});

test("calculated colors are one finding for each copy, and can be accepted", async () => {
  const river = { "#1d4b5c": "color.river" };
  const calculated = {
    "a.scss": ["darken($river, 20%)", "lighten($river, 5%)", "mix($river, $x, 50%)", "scale-color($river, $lightness: 50%)", "adjust-color($river, $hue: 90deg)", "color.adjust($river, $hue: 90deg)", "c.mix($river, $x)", "rgba(darken($river, 5%), .5)", "rgba($r, $g, $b, .5)", "invert($river)", "shade-color($river, 10%)", "change-color($river, $alpha: .5, $red: 3)"],
    "a.less": ["darken(@river, 20%)", "spin(@river, 90)", "rgb(@r, @g, @b)"],
    "a.css": ["color(--profile 1 0 0)", "color-mix(in srgb, var(--a) 50%, lab(50% 40 59))", "hsl(from var(--a) h s 20%)", "lab(var(--l) 0 0)"],
  };
  for (const [file, colors] of Object.entries(calculated)) {
    for (const color of colors) {
      const result = await colored(`a { color: #1d4b5c; background: ${color} }`, river, { file });
      only(result, "copy-uncovered", "warn", /:1$/, /cannot be compared/);
      assert.equal(result.copies[0].equal, false);
    }
    // All in one file. What the finding shows is accepted, run by run, until nothing is left.
    const text = `a { color: #1d4b5c }\n${colors.map((color) => `b { fill: ${color} }\nc { fill: ${color} }`).join("\n")}`;
    const values = [];
    let left = colors.length;
    for (let run = 0; left; run++) {
      assert.ok(run < 6);
      const result = await colored(text, river, { file, values });
      only(result, "copy-uncovered", "warn", new RegExp(`^${file}:${2 + 2 * values.length}$`), new RegExp(`^${left} colors? .*cannot be compared`));
      const shown = [...result.findings[0].detail.matchAll(/"([^"]+)" \(line (\d+), 2 places\)/g)];
      assert.equal(shown.length, Math.min(3, left));
      for (const [, value] of shown) values.push({ value, in: [`../${file}`], why });
      left -= shown.length;
    }
    const done = await colored(text, river, { file, values });
    assert.deepEqual([done.findings, done.copies[0].equal], [[], true]);
  }
});

test("what matters comes first, and no copy hides another", async () => {
  const rules = Array.from({ length: 70 }, (_, i) => `.b${i} { color: darken($river, ${i}%); background: #0000${(i + 16).toString(16)} }`).join("\n");
  const entry = (file) => ({ file: `../${file}`, kind: "copy", colors: { "#1d4b5d": "color.river" }, why });
  const { findings } = await check({ files: [entry("a.scss"), entry("b.scss")] }, { "a.scss": `${rules}\n.z { font-family: Arial; color: #1d4b5d }`, "b.scss": ".a { color: lighten($river, 5%); font-family: Arial; background: #00ff00; fill: #1d4b5d }" });
  const kinds = (file) => findings.filter(({ text }) => text.startsWith(file)).map(({ code, detail }) => (code === "copy-differs" ? code : /cannot be compared/.test(detail) ? "calculated" : /^The font/.test(detail) ? "font" : /more findings/.test(detail) ? "more" : "color"));
  assert.deepEqual(kinds("a.scss"), ["copy-differs", ...Array(50).fill("color"), "more", "font", "calculated"]);
  assert.deepEqual(kinds("b.scss"), ["copy-differs", "color", "font", "calculated"]);
  assert.equal(findings.length, 58);
});

test("rounding is no excuse for another color", async () => {
  only(await colored("a{color:hsl(299 99% 37%)}", { "hsl(299 99% 37%)": "color.river" }, { tokens: river("#b301bc") }), "copy-differs", "block", /:1/, /#b301bc/);
  const wide = { tokens: river("#00fa9d") };
  assert.deepEqual((await compared(":root{--a:oklch(0.87 0.2 157)}", [["**", "color.river"]], undefined, wide)).findings, [], "0.5 apart, which is the limit that the document names");
  only(await compared(":root{--a:hsl(299 99% 37%)}", [["**", "color.river"]], undefined, { tokens: river("#b301bc") }), "copy-differs", "block", /--a/, /#b301bc/);
  const shadow = { tokens: (json) => (json.shadow = { low: { $type: "shadow", $value: { color: "{color.river}", offsetX: { value: 0, unit: "px" }, offsetY: { value: 1, unit: "px" }, blur: { value: 2, unit: "px" }, spread: { value: 0, unit: "px" } } } }) };
  assert.deepEqual((await compared(":root{--a:0 1px 2px 0 hsl(196 52% 24%)}", [["**", "shadow.low"]], undefined, shadow)).findings, []);
  assert.deepEqual(codes(await compared(":root{--a:0 1px 2px 0 hsl(196 52% 29%)}", [["**", "shadow.low"]], undefined, shadow)), ["copy-differs"]);
});

test("fonts in a copy are checked like its colors", async () => {
  const css = "a { color: #1d4b5c; font-family: Lora, 'Bitter', serif }";
  for (const run of [(values) => colored(css, { "#1d4b5c": "color.river" }, { values }), (values) => check({ ...copy({ compare: "m.json" }), values }, { "pdf/base.css": `:root { --a: #1d4b5c } ${css}`, "design-system/m.json": mapping([["**", "color.river"]]) })]) {
    const result = await run();
    only(result, "copy-uncovered", "warn", /^pdf\/base\.css:1$/, /Lora/);
    assert.equal(result.copies[0].equal, false);
    assert.deepEqual((await run([{ value: "lora", in: ["../pdf/*"], why }])).findings, []);
  }
});

test("a value that two lines name is reported once", async () => {
  const result = await compared(":root { --a: #1d4b5c; --b: #000000 }", [[":root.--*", "color.river"], [":root.--b", "color.river"]]);
  only(result, "copy-differs", "block", /--b/, /#000000/);
  assert.equal(result.copies[0].known, 2);
});

// Copies by their codes

test("colors: a copy that agrees, and its old code after the token has changed", async () => {
  const colors = { "#1d4b5c": "color.river", "#FBF9F3": "color.paper" };
  const css = "a { color: #1D4B5C; background: rgb(251 249 243 / 50%) }";
  const fine = await colored(css, colors);
  assert.deepEqual([fine.findings, fine.copies], [[], [{ file: "pdf/base.css", equal: true, known: 2 }]]);
  const changed = { tokens: river("#204060") };
  only(await colored(css, colors, changed), "copy-differs", "block", /^pdf\/base\.css:1$/, /#1d4b5c.*color\.river.*#204060/);
  // The file has followed, and the register has not.
  only(await colored(css.replace("#1D4B5C", "#204060"), colors, changed), "copy-uncovered", "warn", /colors\.#1d4b5c/, /#204060.*instead/);
  assert.deepEqual((await colored(css.replace("#1D4B5C", "#204060"), { "#204060": "color.river", "#fbf9f3": "color.paper" }, changed)).findings, []);
});

test("colors: what stands in neither list, and a code that is gone", async () => {
  const colors = { "#1d4b5c": "color.river" };
  only(await colored("a { color: #1d4b5c }\nb { color: #e63946; fill: #E63946 }", colors), "copy-uncovered", "warn", /^pdf\/base\.css:2$/, /#e63946.*2 places/);
  only(await colored("a { color: #1d4b5c; fill: #22282a }", colors), "copy-uncovered", "warn", /base\.css:1/, /#22282a.*color\.ink/);
  only(await colored("a { color: #1d4b5c }", { ...colors, "#22282a": "color.ink" }), "copy-uncovered", "warn", /colors\.#22282a/, /no longer/);
  const values = [{ value: "#e63946", in: ["../pdf/**"], why }];
  assert.deepEqual((await colored("a { color: #1d4b5c; fill: #e63946 }", colors, { values })).findings, []);
});

test("colors: an old code in a comment", async () => {
  only(await colored("/* was #1d4b5d */ a { color: #1d4b5c }", { "#1d4b5d": "color.river" }), "copy-uncovered", "warn", /colors\.#1d4b5d/, /#1d4b5c.*instead/);
  only(await colored("/* was #1d4b5c */ a { color: #22282a }", { "#1d4b5c": "color.river", "#22282a": "color.ink" }), "copy-uncovered", "warn", /colors\.#1d4b5c/, /no longer/);
  assert.deepEqual((await colored("/* was #123456 */ a { color: #1d4b5c }", { "#1d4b5c": "color.river" })).findings, []);
});

test("colors: a token that is missing or no color", async () => {
  for (const token of ["color.nowhere", "__proto__", "font.body"]) only(await colored("a { color: #1d4b5c }", { "#1d4b5c": token }), "copy-unknown-token", "block", /colors\.#1d4b5c/, new RegExp(token.replace(".", "\\.")));
});

test("colors: codes in places where the search for colors does not look are still there", async () => {
  for (const [file, text, code, token] of [["a.js", "const c = ['#FFF']", "#fff", "color.snow"], ["a.tex", "\\definecolor{river}{HTML}{1D4B5C}", "#1d4b5c", "color.river"], ["a.py", "c = 0x1d4b5c", "#1d4b5c", "color.river"], ["a.css", "a { color: white }", "white", "color.snow"]])
    assert.deepEqual((await colored(text, { [code]: token }, { file, tokens: (json) => (json.color.snow = { $value: { colorSpace: "srgb", components: [1, 1, 1] } }) })).findings, [], file);
  assert.deepEqual(codes(await colored("const c = ['#ffffab']", { "#fff": "color.paper" }, { file: "a.js" })), ["copy-uncovered", "copy-uncovered"]);
});

test("what cannot be read blocks: a copy, its mapping, another file of the mapping", async () => {
  only(await compared(":root { --a: #1d4b5c", [["**", "color.river"]]), "copy-unchecked", "block", /^pdf\/base\.css$/, /line 1/);
  for (const [json, detail] of [["{ not json", /line 1/], ["[]", /object/], [undefined, /does not exist/]]) {
    const result = await check(copy({ compare: "m.json" }), { "pdf/base.css": "a {}", ...(json && { "design-system/m.json": json }) });
    only(result, "copy-unchecked", "block", /^design-system\/m\.json$/, detail);
    assert.deepEqual(result.copies, [{ file: "pdf/base.css", equal: false, known: 0 }]);
  }
  for (const other of [{}, { "b.css": ":root {" }]) {
    const result = await check(copy({ compare: "m.json" }), { "pdf/base.css": ":root { --a: #1d4b5c }", "design-system/m.json": { files: { a: "../pdf/base.css", b: "../b.css" }, take: [{ from: "a:**", to: "color.river" }, { from: "b:**", to: "color.river" }] }, ...other });
    only(result, "copy-unchecked", "block", /^b\.css$/, /does not exist|line 1/);
    assert.equal(result.copies[0].equal, false);
  }
});

test("a copy that is binary or too large blocks", async () => {
  for (const content of [Buffer.from([0xff, 0xfe, 0x00]), "x".repeat(5 * 1024 * 1024 + 1)]) {
    const result = await colored(content, { "#1d4b5c": "color.river" });
    only(result, "copy-unchecked", "block", /^pdf\/base\.css$/, /UTF-8|5 MB/);
    assert.deepEqual(result.copies, [{ file: "pdf/base.css", equal: false, known: 0 }]);
  }
});

// Gone and unread

test("a file that is gone", async () => {
  for (const more of [{ kind: "unread" }, { kind: "copy", colors: { "#1d4b5c": "color.river" } }]) only(await check({ files: [{ file: "../no.css", why, ...more }] }), "exception-gone", "warn", /^no\.css$/, /./);
  const mapped = await check(copy({ compare: "m.json" }), { "design-system/m.json": mapping([["**", "color.river"]]) });
  only(mapped, "exception-gone", "warn", /^pdf\/base\.css$/, /./);
  assert.deepEqual(mapped.copies, [{ file: "pdf/base.css", equal: false, known: 0 }]);
});

test("an accepted value that stands nowhere at its places, and a place that fits nothing", async () => {
  const files = { "icons/a.svg": '<path fill="#1b1b1b"/>', "icons/b.css": "a { font-family: Lora }", "other.svg": '<path fill="#abcdef"/>', "pictures/a.png": "x" };
  const accept = (value, ...places) => check({ values: [{ value, in: places, why }] }, files);
  for (const [value, ...places] of [["rgb(27 27 27)", "../icons/*"], ["Lora", "../**/b.css"], ["'lora'", "../icons/**"]]) assert.deepEqual((await accept(value, ...places)).findings, [], value);
  only(await accept("#abcdef", "../icons/**"), "exception-gone", "warn", /^#abcdef$/, /values\[0\].*icons/);
  only(await accept("Inter", "../icons/**"), "exception-gone", "warn", /^Inter$/, /./);
  for (const place of ["../nowhere/**", "../icons/*.html", "../pictures/**"]) only(await accept("#1b1b1b", "../icons/**", place), "exception-gone", "warn", /^#1b1b1b$/, /values\[0\]\.in\[1\].*fits no file/);
  const ignored = await check({ values: [{ value: "#1b1b1b", in: ["../dist/**"], why }] }, { "dist/a.css": "a { color: #1b1b1b }" });
  assert.deepEqual(ignored.findings, [], "a folder that the search of finished work leaves out is still there");
  const large = await check({ values: [{ value: "#1b1b1b", in: ["../big/**"], why }] }, { "big/a.css": "x".repeat(5 * 1024 * 1024 + 1) });
  only(large, "exception-gone", "warn", /./, /could not be searched.*big\/a\.css/);
});

test("all files that nobody reads are one finding", async () => {
  const files = ["a.dotx", "b.potx"].map((file, i) => ({ file: `../${file}`, kind: "unread", why, ...(i && { asOf: "2026-04-02" }) }));
  only(await check({ files }, { "a.dotx": "x", "b.potx": "x" }), "exception-unread", "warn", /2 files/, /a\.dotx \(no date\).*b\.potx \(2026-04-02\)/);
});

// Sources that are copies as well

// The values of ferry come from a file, and a second token file deviates from the first in river.
const deviating = (json) => (json.tokens = [{ file: "system.tokens.json" }, { file: "own.tokens.json" }]);
const ownTokens = { color: { river: { $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0] }, $extensions: { "cc-visuals": { deviates: "Too light" } } } } };

test("a source that is a copy as well deviates only where the system does so on purpose", async () => {
  const source = { a: "#1d4b5c", b: "#1d4b5c", c: "#22282a" };
  const take = [{ from: "a", to: "color.river" }, { from: "b", to: "role.main.light.accent" }, { from: "c", to: "color.ink" }];
  const run = (values, { name = "import.json", compare = "compare.json", source: from } = {}) => check({ files: [{ file: "../brand.json", kind: "copy", compare, why }] }, { "brand.json": values, "design-system/own.tokens.json": ownTokens, [`design-system/${name}`]: { source: from, files: { main: "../brand.json" }, take }, ...(compare !== name && { [`design-system/${compare}`]: { files: { main: "../brand.json" }, take } }) }, { index: (json) => (deviating(json), (json.sources = { chart: { what: "Color chart" } })) });
  for (const options of [{}, { compare: "import.json" }, { name: "chart.json", source: "chart" }]) {
    const result = await run(source, options);
    assert.deepEqual(result.findings.map(({ code, severity, text }) => [code, severity, text]), [["copy-deviates", "warn", "brand.json: a"], ["copy-deviates", "warn", "brand.json: b"]]);
    assert.match(result.findings[0].detail, /#1d4b5c.*color\.river.*#000000/);
    assert.equal(result.copies[0].equal, false);
  }
  assert.deepEqual(codes(await run({ ...source, a: "#123456", b: "#000000" })), ["copy-differs"], "a third value is no deviation");
  assert.deepEqual(codes(await run({ ...source, c: "#222222" })), ["copy-differs", "copy-deviates", "copy-deviates"]);
  for (const from of [undefined, "nobody", "constructor"]) assert.deepEqual(codes(await run(source, { name: "chart.json", source: from })), ["copy-differs", "copy-differs"], "a mapping with another name and no source is no import");
  const alone = await run(source, { name: "compare.json" });
  assert.deepEqual(codes(alone), ["copy-differs", "copy-differs"], "a mapping that only compares makes no source");
});

test("an import keeps its file a source, whatever its mapping is called, also if the copy is compared by it", async () => {
  const run = (source) => check({ files: [{ file: "../brand.json", kind: "copy", compare: "import-chart.json", why }] }, { "brand.json": { a: "#1d4b5c" }, "design-system/own.tokens.json": ownTokens, "design-system/import-chart.json": { source, files: { main: "../brand.json" }, take: [{ from: "a", to: "color.river" }] } }, { index: (json) => (deviating(json), (json.sources = { chart: { what: "Color chart" } })) });
  assert.deepEqual(codes(await run("chart")), ["copy-deviates"]);
  assert.deepEqual(codes(await run("constructor")), ["copy-differs"]);
});

test("only an import that takes this very value excuses it", async () => {
  const css = { "pdf/base.css": ":root { --a: #1d4b5c; --s: 0.5rem }", "design-system/own.tokens.json": ownTokens, "design-system/compare-pdf.json": mapping([[":root.--a", "color.river"], [":root.--s", "space.s"]]) };
  const run = (name, json) => check(copy({ compare: "compare-pdf.json" }), { ...css, [`design-system/${name}`]: json }, { index: deviating });
  assert.deepEqual(codes(await run("import.json", mapping([[":root.--s", "space.s"]], [":root.--a"]))), ["copy-differs"], "left out by the import");
  assert.deepEqual(codes(await run("import.json", mapping([[":root.--a", "color.ink"], [":root.--s", "space.s"]]))), ["copy-differs"], "taken to another token");
  assert.deepEqual(codes(await run("import.json", mapping([[":root.--*", "color.river"]]))), ["copy-deviates"]);
  const broken = await run("import.json", "{ not json");
  assert.deepEqual(codes(broken), ["copy-differs", "copy-unchecked"]);
  assert.match(broken.findings[1].text, /import\.json/);
  assert.deepEqual(codes(await run("import.json", { ...mapping([[":root.--a", "color.river"]]), files: { main: null } })), ["copy-differs", "copy-unchecked"], "a file that is no path");
  // A mapping from before the entry was changed to "colors" stays in the folder.
  const old = (name) => check(copy({ colors: { "#1d4b5c": "color.river" } }), { "pdf/base.css": "a { color: #1d4b5c } :root { --a: #1d4b5c }", "design-system/own.tokens.json": ownTokens, [`design-system/${name}`]: mapping([[":root.--a", "color.river"]]) }, { index: deviating });
  assert.deepEqual(codes(await old("m-old.json")), ["copy-differs"]);
  assert.deepEqual(codes(await old("import.json")), ["copy-deviates"]);
});

test("a token file excuses only a token that it holds", async () => {
  const index = (json) => (json.tokens = ["system", "own", "more"].map((name) => ({ file: `${name}.tokens.json` })));
  const more = { color: { extra: { $type: "color", $value: "#1d4b5c" } } };
  const result = await check({ files: [{ file: "more.tokens.json", kind: "copy", colors: { "#1d4b5c": "color.river" }, why }] }, { "design-system/own.tokens.json": ownTokens, "design-system/more.tokens.json": more }, { index });
  assert.ok(codes(result).includes("copy-differs"), JSON.stringify(result.findings));
});

test("a token file is read as the system reads it", async () => {
  const river = JSON.stringify(ownTokens.color.river);
  const result = await check({ files: [{ file: "system.tokens.json", kind: "copy", why, compare: "m.json" }] }, { "design-system/own.tokens.json": `{"color":{"river":${river},"river":${river}}}`, "design-system/m.json": { files: { main: "system.tokens.json" }, take: [{ from: "color.river", to: "color.river" }], leave: [{ from: "**", why: "x" }] } }, { index: deviating });
  assert.deepEqual(codes(result), ["copy-deviates"]);
});

test("a token file of the index is a source", async () => {
  const more = { index: deviating };
  const entry = { file: "system.tokens.json", kind: "copy", why };
  const colors = Object.fromEntries(Object.entries({ river: "#1d4b5c", paper: "#fbf9f3", sand: "#efe9da", ink: "#22282a", pebble: "#5a6263", reed: "#5b6b2f", plum: "#6b3f63" }).map(([name, code]) => [code, `color.${name}`]));
  only(await check({ files: [{ ...entry, colors }] }, { "design-system/own.tokens.json": ownTokens }, more), "copy-deviates", "warn", /system\.tokens\.json/, /#1d4b5c.*#000000/);
});

// The comparison of values

test("valuesFor: several sources for one target, final values, and what stays open", () => {
  const read = new Map([["main", readValues(":root { --a: #111; --b: var(--a); --c: 4px; --d: x; --e: 1 }", "css")]]);
  const { values, open, problems } = valuesFor({ take: [{ from: ":root.{--a,--b}", to: "role.main.light.text" }, { from: ":root.--c", to: "space.s" }, { from: ":root.--d", to: "space.s" }, { from: "none", to: "space.m" }] }, read);
  assert.deepEqual(values.map(({ from, to, css }) => [from, to, css]), [["main::root.--a", "role.main.light.text", "#111111"], ["main::root.--b", "role.main.light.text", "#111111"], ["main::root.--c", "space.s", "4px"]]);
  assert.deepEqual(open.map(({ from }) => from), ["main::root.--d", "main::root.--e"]);
  assert.deepEqual(problems.map(({ field }) => field), ["take[3].from"]);
  for (const mapping of [null, [], {}, { take: 5 }]) assert.ok(valuesFor(mapping, read).problems.length);
});

test("many findings are cut, and counted", async () => {
  const css = `:root { ${Array.from({ length: 80 }, (_, i) => `--v${i}: #0000${(i + 16).toString(16)};`).join(" ")} }`;
  const { findings } = await compared(css, [["**", "color.river"]]);
  assert.equal(findings.length, 51);
  assert.match(findings[50].detail, /30 more/);
  assert.equal(findings[50].severity, "block");
});

test("the example of the format is a valid register", async () => {
  const text = readFileSync(join(pluginRoot, "skills/_shared/design-system-format.md"), "utf8");
  const [, example] = text.match(/^## Exceptions\n[^]*?```json\n([^]*?)```/m);
  const json = JSON.parse(example);
  const { file, compare } = json.files[0];
  const { read } = await open(json, { [`design-system/${compare}`]: { files: { main: file }, take: [{ from: "**", to: "color.river" }] } });
  assert.deepEqual(read.errors, []);
  assert.deepEqual([read.files.length, read.values.length], [3, 1]);
});

test("Git is asked once for all accepted values", { skip: process.platform === "win32" }, async () => {
  const value = (code, place) => ({ value: code, in: [`../${place}`], why });
  const values = [value("#e63946", "a/*"), value("#ff0000", "b/*"), value("#00ff00", "b/*"), value("#0000ff", "old/*")];
  const prepare = (project) => execFileSync("git", ["init", "-q", project]);
  const { system, read } = await open({ values }, { ".gitignore": "old/", "a/a.css": "a { fill: #e63946 }", "b/b.css": "a { fill: #00ff00 }", "old/a.css": "a { fill: #0000ff }" }, { prepare });
  const bin = tempDir();
  const path = process.env.PATH;
  const real = path.split(delimiter).map((folder) => join(folder, "git")).find((file) => existsSync(file));
  writeFileSync(join(bin, "git"), `#!/bin/sh\necho x >> "${bin}/calls"\nexec "${real}" "$@"\n`, { mode: 0o755 });
  const callsFor = (entries) => {
    writeFileSync(join(bin, "calls"), "");
    process.env.PATH = `${bin}${delimiter}${path}`;
    try {
      return { result: checkExceptions(system, { ...read, values: entries }), calls: readFileSync(join(bin, "calls"), "utf8").length };
    } finally {
      process.env.PATH = path;
    }
  };
  const [one, all] = [callsFor(read.values.slice(0, 1)), callsFor(read.values)];
  assert.ok(one.calls > 0);
  assert.equal(all.calls, one.calls);
  assert.deepEqual(all.result.findings.map(({ code, text }) => [code, text]), [["exception-gone", "#ff0000"]]);
});

test("a project that is reached through a link", async () => {
  const { project } = await open({ files: [{ file: "../pdf/base.css", kind: "copy", colors: { "#1d4b5c": "color.river" }, why }], values: [{ value: "#e63946", in: ["../pdf/*"], why }] }, { "pdf/base.css": "a { color: #1d4b5c; fill: #e63946 }" });
  const link = join(tempDir(), "link");
  symlinkSync(project, link);
  const { system } = await loadSystem(join(project, "design-system/design-system.json"), link);
  const read = readExceptions(system);
  assert.deepEqual(read.errors, []);
  assert.deepEqual(checkExceptions(system, read).copies, [{ file: "pdf/base.css", equal: true, known: 1 }]);
});
