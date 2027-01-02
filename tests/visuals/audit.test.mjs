import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { checkSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-system.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem, runCli, systemFile, systemNames, systemProject, tempDir, twinOf } from "./helpers.mjs";

const TOKENS = "design-system/system.tokens.json";
const color = (hex, more) => ({ $value: { colorSpace: "srgb", components: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), hex, ...more } });
const addColors = (colors) => (json) => Object.assign(json.color, colors);

function write(dir, files) {
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), typeof content === "string" ? content : JSON.stringify(content));
  }
}

// A copy of ferry with other tokens, more text in its rules and more files, named from the project.
function ferry({ tokens = () => {}, index = () => {}, rules = "", files = {} } = {}) {
  const { project, file } = copySystem("ferry", { [TOKENS]: tokens, "design-system/design-system.json": index });
  appendFileSync(join(project, "design-system/design-system.md"), rules);
  write(project, files);
  return { project, file };
}
async function findingsOf({ project, file }) {
  const { system, errors } = await loadSystem(file, project);
  assert.deepEqual(errors, []);
  return checkSystem(system);
}
const check = (options) => findingsOf(ferry(options));
const kitWith = (value, system = "../design-system/design-system.json") => ({ "kit/kit.json": { schema: 1, system, frames: { a: { css: "a.css" } } }, "kit/a.css": `:scope { color: ${value} }` });
const only = (findings, code, text, detail) => {
  assert.deepEqual(findings.map((finding) => finding.code), [code], JSON.stringify(findings));
  assert.deepEqual([findings[0].severity, findings[0].page], ["warn", 0]);
  assert.match(findings[0].text, text);
  for (const each of [detail].flat()) assert.match(findings[0].detail, each);
};
const audit = ({ project, file }, ...options) => runCli(["audit", "--system", file, "--project", project, ...options]);

// The system itself

test("a healthy system has no finding but a remark about what is unused", async () => {
  assert.deepEqual(await findingsOf({ project: systemProject("ferry"), file: systemFile("ferry") }), []);
  only(await findingsOf({ project: systemProject("quarry"), file: systemFile("quarry") }), "token-unused", /^1 color$/, [/remark/i, /color\.granite \(old name\)/]);
});

test("a code in the rules that is the color of no token is named with its place", async () => {
  const findings = await check({ rules: "\n### Links\n\nLinks are #1d4b60, and the ground is #FBF9F3.\nAlso #1d4b60.\n" });
  only(findings, "rule-color", /^#1d4b60$/, [/design-system\/design-system\.md:1\d/, /Color > Links/, /color\.river/, /#1d4b5c/, /2 places/]);
});

test("the section of a code is named, also for a value that was rejected", async () => {
  const findings = await check({ rules: "\n## Decisions\n\n```sh\n# no heading\n```\n\nNot #ff0000, too loud.\n\n## Open points\n\nIs #ff0000 or #00ff00 right?\n" });
  assert.deepEqual(findings.map(({ code, text }) => [code, text]), [["rule-color", "#ff0000"], ["rule-color", "#ff0000"], ["rule-color", "#00ff00"]]);
  assert.match(findings[0].detail, /"Decisions"/);
  assert.match(findings[1].detail, /"Open points"/);
});

test("the section is found in every form of document", async () => {
  const sectionsIn = async (text) => (await check({ index: (json) => json.rules.push("more.md"), files: { "design-system/more.md": text } })).map(({ detail }) => detail.match(/section "([^"]*)"/)?.[1]);
  assert.deepEqual(await sectionsIn("## Color\n\n#ff0000\n\n### Links\n\n#ff0000\n\n## Decisions\n\n#ff0000\n"), ["Color", "Color > Links", "Decisions"]);
  assert.deepEqual(await sectionsIn("# Color\n\n#ff0000\n\n# Decisions\n\n#ff0000\n"), ["Color", "Decisions"]);
  assert.deepEqual(await sectionsIn("\ufeff# Brand\r\n\r\n## Color ##\r\n\r\n#ff0000\r\n"), ["Color"]);
  assert.deepEqual(await sectionsIn("# Decisions\n\n#ff0000\n"), ["Decisions"]);
  assert.deepEqual(await sectionsIn("#ff0000\n"), [undefined]);
});

test("underlined headings and headings in HTML are found as well", async () => {
  const sections = (await check({ rules: "\nColor two\n---------\n\n#ff0000\n\nDecisions\n---------\n\n#ff0000\n\n<h2 id=\"o\">Open <b>points</b></h2>\n\n#ff0000\n\n- a list\n---\n\n#00ff00\n" })).map(({ detail }) => detail.match(/section "([^"]*)"/)?.[1]);
  assert.deepEqual(sections, ["Color two", "Decisions", "Open points", "Open points"]);
});

test("short codes in rules count where they are meant as colors", async () => {
  const found = async (text) => (await check({ rules: `\n${text}\n` })).map(({ text: code }) => code);
  for (const [text, codes] of [
    ["| Name | Value |\n| --- | --- |\n| Signal | `#f00` |\n| Ink | #000 |\n| Paper | #FFF |", ["#f00", "#000", "#FFF"]],
    ["| Ticket | State |\n| --- | --- |\n| #123 | open |", []],
    ["| Color | Code |\n| --- | --- |\n| Signal | #123 |", ["#123"]],
    ["The signal color is #e33.", ["#e33"]],
    ["HEX #e33, Farbe: #0f0", ["#e33", "#0f0"]],
    ["Colors: #e33, #0f0 and #123.", ["#e33", "#0f0", "#123"]],
    ["Use `#e33` for warnings.", ["#e33"]],
    ["```css\na{color:#0f0}\n#add { margin: 0 }\n```", ["#0f0"]],
    ["| Name | Code |\n| --- | --- |\n| Night | #123 |\n| Day | `#add` |", ["#123", "#add"]],
    ["| Signal | #f00 |\n| --- | --- |\n| Ticket | Color |\n", ["#f00"]],
    ["```css\n:root { --night: #123; --day: #add }\n```", ["#123", "#add"]],
    ["Color: #f00/#0f0/#00f and #e31a1c/#1f78b4.", ["#f00", "#0f0", "#00f", "#e31a1c", "#1f78b4"]],
    ["<table><tr><td>Signal</td><td>#f0c</td></tr></table>", ["#f0c"]],
    ["No `#000` on photos, and no `#e33`.", ["#000", "#e33"]],
    ["Decided in ticket `#789`. The button `#add` opens it.", []],
    ["| Ticket | Color |\n| --- | --- |\n| #999 | red |\n| `#123` | blue |", []],
    ["| Ticket | Color |\n| --- | --- |\n| #412 | `#123` |", ["#123"]],
    ["Decided in #412, the blue release, #415, color of ticket #413, see [the part](#add).", []],
    ["Black text on white, white space around it.\n\n`color: white;`", []],
  ])
    assert.deepEqual(await found(text), codes, text);
});

test("no content of the rules makes the check slow", async () => {
  for (const part of ["#123 ", "`#fab` ", "| #123 ", "#fab, ", "`", "<h2>", "color: #fab;", "- ", "a_", "(", "lab(5 "]) {
    const start = Date.now();
    await check({ rules: `\n${part.repeat(500_000 / part.length)}\n` });
    assert.ok(Date.now() - start < 5000, `${part} took ${Date.now() - start} ms`);
  }
});

test("colors in the rules that cannot be compared are named, and can be accepted", async () => {
  const rules = "\nAlso `lab(50% 40 59)`, lch(52% 72 50), hwb(194 0% 0%) and color(display-p3 1 0 0).\n";
  const findings = await check({ rules });
  assert.deepEqual(findings.map(({ code, text }) => [code, text]), ["lab(50% 40 59)", "lch(52% 72 50)", "hwb(194 0% 0%)", "color(display-p3 1 0 0)"].map((text) => ["rule-color", text]));
  assert.match(findings[0].detail, /cannot be compared/);
  const values = findings.map(({ text }) => ({ value: text, in: ["design-system.md"], why: "Only an example" }));
  assert.deepEqual(await check({ rules, files: { "design-system/exceptions.json": { values } } }), []);
});

test("a heading full of spaces does not make the check slow", async () => {
  const start = Date.now();
  await check({ rules: `\n## a${" ".repeat(200_000)}b\n` });
  assert.ok(Date.now() - start < 2000);
});

test("other notations of a token, and codes that are accepted, are no finding", async () => {
  const rules = "\nRiver is rgb(29 75 92) or hsl(196 52% 24%) or #1d4b5c80. The partner has #ff0000.\n";
  const exceptions = { values: [{ value: "#FF0000", in: ["design-system.md"], why: "Color of a partner" }] };
  assert.deepEqual(await check({ rules, files: { "design-system/exceptions.json": exceptions } }), []);
});

test("rules that cannot be read are named", async () => {
  const findings = await check({ rules: "x".repeat(6 * 1024 * 1024) });
  assert.deepEqual(findings.map(({ code }) => code), ["rule-color"]);
  assert.match(findings[0].detail, /5 MB/);
});

test("two colors that nobody can tell apart are named once", async () => {
  const rules = "\nBrook, creek, old brook, glass.\n";
  const tokens = addColors({ brook: color("#1e4c5d"), creek: { $value: "{color.river}" }, "old-brook": { ...color("#1d4b5d"), $deprecated: true }, glass: color("#1d4b5c", { alpha: 0.5 }) });
  only(await check({ tokens, rules }), "colors-alike", /^color\.river and color\.brook$/, [/#1d4b5c/, /#1e4c5d/]);
});

test("colors one apart are not alike, and a group of twins is one finding", async () => {
  const gray = (i) => `#${(100 + i).toString(16).repeat(3)}`;
  const grays = (step) => addColors(Object.fromEntries([0, 1, 2, 3].map((i) => [`gray-${i}`, color(gray(i * step))])));
  only(await check({ tokens: grays(1), rules: "\nGray 0 to 3.\n" }), "colors-alike", /^color\.gray-0, color\.gray-1, color\.gray-2, color\.gray-3$/, /less than 1 apart/);
  assert.deepEqual(await check({ tokens: grays(5), rules: "\nGray 0 to 3.\n" }), []);
});

test("the unused colors are one remark", async () => {
  const findings = await check({ tokens: addColors({ moss: color("#3d7a2e"), "dark-clay": color("#8a3c20") }) });
  only(findings, "token-unused", /^2 colors$/, [/remark/i, /color\.moss, color\.dark-clay/]);
  assert.deepEqual(findings[0].tokens, ["color.moss", "color.dark-clay"]);
});

test("a color counts as used if a shadow, a rule, a kit or an exception names it", async () => {
  const moss = { moss: color("#3d7a2e") };
  const px = (value) => ({ value, unit: "px" });
  const shadow = (json) => (addColors(moss)(json), (json.shadow = { $type: "shadow", box: { $value: { color: "{color.moss}", offsetX: px(0), offsetY: px(1), blur: px(2), spread: px(0) } } }));
  const copy = (more) => ({ files: [{ file: "../pdf/base.css", kind: "copy", why: "The PDF tool reads only this file", ...more }] });
  const kit = (css) => ({ "kit/kit.json": { schema: 1, system: "../design-system/design-system.json", frames: { a: { css: "a.css" } } }, "kit/a.css": css });
  for (const [label, options] of Object.entries({
    shadow: { tokens: shadow },
    "its name": { rules: "\nMoss is for maps.\n" },
    "its path": { rules: "\nMaps use `color.moss`.\n" },
    "its code": { rules: "\nMaps use #3d7a2e.\n" },
    "a kit by variable": { files: kit(":scope { color: var(--color-moss) }") },
    "a kit by reference": { files: { "kit/kit.json": { schema: 1, system: "../design-system/design-system.json", palettes: { map: ["{color.moss}"] } } } },
    colors: { files: { "design-system/exceptions.json": copy({ colors: { "#3d7a2e": "color.moss" } }), "pdf/base.css": "p { color: #3d7a2e }" } },
    "compare with a pattern": { files: { "design-system/exceptions.json": copy({ compare: "compare.json" }), "design-system/compare.json": { files: { main: "../pdf/base.css" }, take: [{ from: ":root.--c-*", to: "color.$1" }] }, "pdf/base.css": ":root { --c-moss: #3d7a2e }" } },
  }))
    assert.deepEqual(await check({ tokens: addColors(moss), ...options }), [], label);
  only(await check({ tokens: addColors(moss), rules: "\nMossy stones.\n", files: kit(":scope { color: var(--role-text) }") }), "token-unused", /^1 color$/, /color\.moss/);
});

test("a use by a kit is seen for a name that two token files have", async () => {
  const own = { color: { $type: "color", moss: { ...color("#3d7a2f"), $extensions: { "cc-visuals": { deviates: "Too pale in print" } } } } };
  const options = (css) => ({ tokens: addColors({ moss: color("#3d7a2e") }), index: (json) => json.tokens.push({ file: "own.tokens.json" }), files: { "design-system/own.tokens.json": own, ...kitWith(css) } });
  assert.deepEqual(await check(options("var(--color-moss)")), []);
  only(await check(options("var(--role-text)")), "token-unused", /^1 color$/, /color\.moss/);
});

test("a file of a kit that cannot be read is always named, also if every color is used", async () => {
  only(await check({ files: { "kit/kit.json": "{ broken" } }), "kit-unread", /^kit\/kit\.json$/, /Repair/);
  const conflict = { ...kitWith("red"), "kit/kit.json": "<<<<<<< HEAD\n{}\n" };
  only(await check({ files: conflict }), "kit-unread", /^kit\/kit\.json$/, []);
  const missing = kitWith("red");
  delete missing["kit/a.css"];
  const [finding, ...more] = await check({ files: missing });
  assert.deepEqual([finding.code, finding.text, more], ["kit-unread", "kit/a.css", []]);
  assert.doesNotMatch(finding.detail, /\/tmp\//);
});

test("kits and systems in folders that the search leaves out do not count", async () => {
  const old = (json) => (json.color["old-river"] = { $value: "{color.river}", $deprecated: true });
  const rules = "\nOld river.\n";
  const inside = (folder) => Object.fromEntries(Object.entries(kitWith("var(--color-old-river)", "../../design-system/design-system.json")).map(([name, content]) => [`${folder}/${name}`, content]));
  assert.deepEqual(await check({ tokens: old, rules, files: { ...inside("dist"), "build/kit/kit.json": "{ broken" } }), []);
  only(await check({ tokens: old, rules, files: inside("office") }), "deprecated-used", /old-river/, /office\/kit\/a\.css/);
});

// A system with an old name that only a kit uses, which lies in `folder`.
const oldName = (folder, files = {}) => ferry({
  tokens: (json) => (json.color["old-river"] = { $value: "{color.river}", $deprecated: true }),
  rules: "\nOld river.\n",
  files: { ...Object.fromEntries(Object.entries(kitWith("var(--color-old-river)", `${"../".repeat(folder.split("/").length)}design-system/design-system.json`)).map(([name, content]) => [name.replace("kit", folder), content])), ...files },
});
const skippedBy = async (project) => (await audit(project, "--only", "system")).json.system;

test("a kit that the search skips is named with the reason", async () => {
  const git = (folder) => execFileSync("git", ["init", "-q", folder]);
  const ignored = oldName("old/kit", { ".gitignore": "old/\nkit.json\n", "src/kit.json": { schema: 1 }, "src/a.css": "", "old/tool/kit.json": { name: "ui-kit" } });
  git(ignored.project);
  const { findings, kits, skipped } = await skippedBy(ignored);
  assert.deepEqual([findings, kits, skipped.map(({ file }) => file)], [[], [], ["old/kit/kit.json", "src/kit.json"]]);
  for (const { why } of skipped) assert.match(why, /Git ignores .*kit/);
  const inside = oldName("kit");
  git(inside.project);
  git(join(inside.project, "kit"));
  const { skipped: repositories } = await skippedBy(inside);
  assert.deepEqual(repositories.map(({ file }) => file), ["kit/kit.json"]);
  assert.match(repositories[0].why, /repository of its own/);
  const { skipped: built } = await skippedBy(oldName("dist/kit", { "build/design-system.json": { schema: 1, tokens: [] }, "build/a/kit.json": "{ broken", "node_modules/a/kit.json": { schema: 1 } }));
  assert.deepEqual(built.map(({ file }) => file), ["build/a/kit.json", "build/design-system.json", "dist/kit/kit.json", "node_modules"]);
});

test("a folder that cannot be opened, and a link that leads away, could hold a kit", { skip: process.getuid?.() === 0 || process.platform !== "linux" }, async () => {
  const project = oldName("kit", { "marketing/a.css": "" });
  symlinkSync(tempDir(), join(project.project, "brand"));
  symlinkSync(join(project.project, "marketing"), join(project.project, "same"));
  chmodSync(join(project.project, "kit"), 0);
  try {
    assert.deepEqual((await skippedBy(project)).skipped.map(({ file }) => file), ["brand", "kit"]);
  } finally {
    chmodSync(join(project.project, "kit"), 0o755);
  }
});

test("nobody reads that there is no kit if a place was not looked at", async () => {
  const tokens = addColors({ moss: color("#3d7a2e") });
  const [clean] = await check({ tokens });
  assert.match(clean.detail, /no design kit was found/);
  assert.doesNotMatch(clean.detail, /not looked at/);
  for (const files of [{}, kitWith("red")]) {
    const [finding] = await check({ tokens, files: { ...files, "dist/kit/kit.json": { schema: 1 } } });
    assert.match(finding.detail, /not looked at: dist\/kit\/kit\.json/);
  }
});

test("a kit with a wrong path to its system, or without an object, is named itself", async () => {
  for (const system of ["../design-system/nope.json", "../../away.json"]) only(await check({ files: kitWith("red", system) }), "kit-unread", /^kit\/kit\.json$/, [/"system"/, /nope|away/]);
  const { skipped } = await skippedBy(ferry({ files: { "kit/kit.json": [] } }));
  assert.deepEqual(skipped.map(({ file }) => file), ["kit/kit.json"]);
});

test("colors in the samples of a kit are used", async () => {
  const files = { ...kitWith("red"), "kit/samples/a/centre.html": '<p style="color: var(--color-moss)">A</p>' };
  assert.deepEqual(await check({ tokens: addColors({ moss: color("#3d7a2e") }), files }), []);
});

test("a name in another spelling, a group or a range counts as named", async () => {
  const names = { slate: { $root: color("#3d4a5e"), 500: color("#a03050") }, seaGreen: color("#2e8b77"), moss: { 200: color("#8fc07f"), 300: color("#3d7a2e") }, "clay-200": color("#d08a60"), "clay-400": color("#8a3c20") };
  assert.deepEqual(await check({ tokens: addColors(names), rules: "\nSlate for tables, sea green for maps, moss 100 to 300 for charts, clay 100 to 500 for the rest.\n" }), []);
  const findings = await check({ tokens: addColors(names) });
  only(findings, "token-unused", /^7 colors$/, [/named nowhere that was looked at/, /design-system\/design-system\.md/, /no design kit was found/]);
  assert.equal(findings[0].tokens.length, 7);
});

test("names from files are only names", async () => {
  const tokens = (json) => Object.assign(json.color, { constructor: color("#3d7a2e"), "a+(b": color("#8a3c20"), "salt & 'sea'": color("#2f6fb0") });
  only(await check({ tokens }), "token-unused", /^3 colors$/, /color\.constructor, color\.a\+\(b, color\.salt & 'sea'/);
});

test("a font that is neither a file nor installed is named", async () => {
  const index = (json) => json.fonts.push({ family: "Lora", installed: "yes", weight: "400", style: "normal", license: "OFL-1.1" });
  only(await check({ index }), "font-file", /^Lora$/, /"installed": true/);
});

test("an old name that is still used is named with its users", async () => {
  const old = (json) => {
    json.color["old-river"] = { $value: "{color.river}", $deprecated: "Use color.river" };
    json.color["older-river"] = { $value: "{color.old-river}", $deprecated: true };
  };
  const rules = "\nOld river, older river.\n";
  assert.deepEqual(await check({ tokens: old, rules }), []);
  const used = (json) => (old(json), (json.role.main.light.link.$value = "{color.old-river}"));
  only(await check({ tokens: used, rules }), "deprecated-used", /^color\.old-river$/, [/role\.main\.light\.link/, /Use color\.river/]);
  const files = { "kit/kit.json": { schema: 1, system: "../design-system/design-system.json", frames: { a: { css: "a.css" } } }, "kit/a.css": ":scope { color: var(--color-old-river) }" };
  only(await check({ tokens: old, rules, files }), "deprecated-used", /^color\.old-river$/, /kit\/a\.css/);
});

test("the kits of the tests use no old name of their system", async () => {
  for (const name of ["harbor", "orchard"]) assert.deepEqual((await findingsOf(twinOf(name))).filter(({ code }) => code !== "token-unused"), [], name);
});

// The command

test("the command brings all parts together", async () => {
  for (const name of systemNames) {
    const { code, json, stderr } = await audit({ project: systemProject(name), file: systemFile(name) });
    assert.equal(code, 0, stderr);
    assert.deepEqual(Object.keys(json), ["version", "exceptions", "warnings", "system", "work"]);
    assert.deepEqual(json.system.findings.map((finding) => finding.code), name === "quarry" ? ["token-unused"] : []);
    assert.equal(json.system.findings[0]?.tokens, undefined);
    assert.deepEqual(json.exceptions, { findings: [], copies: [] });
    assert.deepEqual([json.system.rules, json.system.kits, json.system.skipped, json.cut], [["design-system/design-system.md"], [], [], undefined]);
    assert.match(json.system.notSearched, /three or four digits/);
    for (const words of [/pictures/, /PDF/, /Office/, /hwb\(\), lab\(\), lch\(\) and color\(\)/]) assert.match(json.work.notSearched, words);
  }
});

test("the work leaves out the system, its files elsewhere, the exceptions and the kits", async () => {
  const red = "p { color: #ff0000 }";
  const project = ferry({
    index: (json) => (json.tokens.push({ file: "../brand/more.tokens.json" }), json.rules.push("../brand/rules.md")),
    files: {
      "design-system/notes.css": red,
      "brand/more.tokens.json": { color: { $type: "color", moss: color("#3d7a2e") }, note: "#ff0000" },
      "brand/rules.md": "# More\n\nMoss. Not #ff0000.\n",
      "kit/kit.json": { schema: 1 },
      "kit/a.css": red,
      "pdf/base.css": "p { color: #1d4b5c; background: #ff0000 }",
      "site/a.css": red,
      "site/b.css": "p { color: #1d4b5d }",
      "design-system/exceptions.json": { files: [{ file: "../pdf/base.css", kind: "copy", colors: { "#1d4b5c": "color.river" }, why: "The PDF tool reads only this file" }], values: [{ value: "#1d4b5d", in: ["../site/b.css"], why: "A test" }] },
    },
  });
  const { code, json } = await audit(project);
  assert.equal(code, 0);
  assert.deepEqual(json.work.colors.map(({ hex, places }) => [hex, places]), [["#ff0000", ["site/a.css:1"]]]);
  assert.deepEqual(json.work.leftOut, ["brand/more.tokens.json", "brand/rules.md", "design-system", "kit", "pdf/base.css"]);
  assert.deepEqual(json.exceptions.findings.map((finding) => finding.code), ["copy-uncovered"]);
  assert.deepEqual(json.system.findings.map((finding) => finding.code), ["rule-color"]);
});

test("a kit.json of another tool hides nothing, and another system is no finished work", async () => {
  const red = "p { color: #ff0000 }";
  const other = { schema: 1, tokens: [{ file: "../brand/other.tokens.json" }] };
  const { json } = await audit(ferry({ files: { "src/kit.json": { name: "ui-kit" }, "src/a.css": red, "other/design-system.json": other, "other/a.css": red, "brand/other.tokens.json": { a: "#ff0000" } } }));
  assert.deepEqual(json.work.colors.map(({ places }) => places), [["src/a.css:1"]]);
  assert.deepEqual([json.work.leftOut, json.system.kits], [["brand/other.tokens.json", "design-system", "other"], []]);
});

test("a broken index of another system is named, because its files count as work", async () => {
  const { json } = await audit(ferry({ files: { "other/design-system.json": "{ broken", "other/a.css": "p { color: #ff0000 }" } }));
  assert.deepEqual([json.work.skipped.map(({ file }) => file), json.work.colors.length], [["other/design-system.json"], 1]);
  assert.match(json.work.skipped[0].why, /count as finished work/);
});

test("the sources of an import are named and are no finished work", async () => {
  const files = { "brand/old.css": ":root { --a: #ff0000 }", "brand/compared.css": ":root { --a: #00ff00 }", "design-system/import.json": { files: { main: "../brand/old.css" }, take: [{ from: ":root.--a", to: "color.a" }] }, "design-system/compare.json": { files: { main: "../brand/compared.css" }, take: [{ from: ":root.--a", to: "color.river" }] } };
  const { json } = await audit(ferry({ files }));
  assert.deepEqual([json.work.sources, json.work.colors.map(({ hex }) => hex)], [["brand/old.css"], ["#00ff00"]]);
  const broken = await audit(ferry({ files: { ...files, "design-system/import.json": "{ broken" } }));
  assert.deepEqual(broken.json.work.skipped.map(({ file }) => file), ["design-system/import.json"]);
});

test("a system or a kit in the root of the project does not hide the work", async () => {
  const { project } = copySystem("ferry");
  const root = join(project, "design-system");
  write(root, { "site/a.css": "p { color: #ff0000 }", "kit.json": { schema: 1, note: "#00ff00" } });
  appendFileSync(join(root, "design-system.md"), "\nNot #0000ff.\n");
  const { json } = await audit({ project: root, file: join(root, "design-system.json") });
  assert.deepEqual(json.work.colors.map(({ hex }) => hex), ["#ff0000"]);
});

test("the reports and drafts beside an index in the root are no finished work", async () => {
  const { project } = copySystem("ferry");
  const root = join(project, "design-system");
  write(root, { "audit.md": "Not `#ff0000`.", "import.md": "Not `#00ff00`.", "drafts/a/audit.md": "Not `#0000ff`.", "site/audit.md": "Now `#ffff00`." });
  const { json } = await audit({ project: root, file: join(root, "design-system.json") });
  assert.deepEqual(json.work.colors.map(({ places }) => places), [["site/audit.md:1"]]);
  for (const name of ["audit.md", "import.md", "drafts"]) assert.ok(json.work.leftOut.includes(name), name);
});

test("a project behind a link gives the same answer", async () => {
  const { project } = ferry({ files: { "site/a.css": "p { color: #ff0000 }", "design-system/notes.css": "p { color: #00ff00 }" } });
  const link = join(tempDir(), "link");
  symlinkSync(project, link);
  const { json } = await audit({ project: link, file: systemFile("ferry", link) }, "--in", join(link, "site"));
  assert.deepEqual(json.work.colors.map(({ hex }) => hex), ["#ff0000"]);
  const whole = await audit({ project: link, file: systemFile("ferry", link) });
  assert.deepEqual(whole.json.work.colors.map(({ hex }) => hex), ["#ff0000"]);
});

test("--only leaves parts out, and --in narrows the work", async () => {
  const project = ferry({ files: { "a/a.css": "p { color: #ff0000 }", "b/b.css": "p { color: #00ff00 }" } });
  assert.deepEqual(Object.keys((await audit(project, "--only", "exceptions")).json), ["version", "exceptions", "warnings"]);
  assert.deepEqual(Object.keys((await audit(project, "--only", "system", "--only", "work")).json), ["version", "warnings", "system", "work"]);
  const { json } = await audit(project, "--in", join(project.project, "a"));
  assert.deepEqual(json.work.colors.map(({ hex }) => hex), ["#ff0000"]);
  assert.ok(json.system);
});

test("wrong usage ends with 2 before anything is written", async () => {
  const project = ferry({ files: { "there.json": "{}" } });
  const at = (name) => join(project.project, name);
  for (const [options, message] of [
    [["--only", "fonts"], /system, exceptions or work/],
    [["--in", tempDir()], /outside the project/],
    [["--in", at("missing")], /does not exist/],
    [["--only", "system", "--in", at("design-system")], /--in/],
    [["--out", at("there.json")], /already exists/],
    [["--out", at("report.txt")], /\.json/],
    [["--out", at("nowhere/report.json")], /no folder/],
    [["--out", at("new.generated.json")], /record/],
    [["--out", join(tempDir(), "Generated.json")], /record/],
  ]) {
    const { code, json, stderr } = await audit(project, ...options);
    assert.deepEqual([code, json], [2, null], options.join(" "));
    assert.match(stderr, message);
  }
  assert.equal((await runCli(["audit"])).code, 2);
  assert.equal(readFileSync(at("there.json"), "utf8"), "{}");
});

test("a system or exceptions with errors end with 1, and nothing is audited", async () => {
  const broken = ferry({ index: (json) => delete json.fonts[0].license });
  const out = join(broken.project, "report.json");
  const first = await audit(broken, "--out", out);
  assert.deepEqual([first.code, Object.keys(first.json), first.json.errors[0].field], [1, ["errors"], "fonts[0].license"]);
  assert.ok(!existsSync(out));
  const wrong = ferry({ files: { "design-system/exceptions.json": { values: [{ value: "#ff0000", in: ["../a.css"] }] } } });
  for (const part of ["system", "exceptions", "work"]) {
    const { code, json } = await audit(wrong, "--only", part);
    assert.deepEqual([code, Object.keys(json), json.errors[0].field], [1, ["errors"], "values[0].why"], part);
  }
});

test("a finding that blocks ends with 1", async () => {
  const exceptions = { files: [{ file: "../pdf/base.css", kind: "copy", colors: { "#1d4b60": "color.river" }, why: "The PDF tool reads only this file" }] };
  const { code, json } = await audit(ferry({ files: { "design-system/exceptions.json": exceptions, "pdf/base.css": "p { color: #1d4b60 }" } }));
  assert.equal(code, 1);
  assert.deepEqual(json.exceptions.findings.map((finding) => finding.code), ["copy-differs"]);
});

test("a color in the answer says where it is and, if it differs, how it is written", async () => {
  const forms = Array.from({ length: 7 }, (_, i) => `rgba(255, 0, 0, 0.${i + 1})`);
  const { json } = await audit(ferry({ files: { "a/a.css": "p { color: #00ff00 }", "b/b.css": forms.map((form) => `p { color: ${form} }`).join("") } }));
  const [red, green] = json.work.colors;
  assert.deepEqual([red.hex, red.written, red.folders], ["#ff0000", [...forms.slice(0, 5), "and 2 more"], ["b (7)"]]);
  assert.deepEqual([green.hex, green.written, green.folders, green.places], ["#00ff00", undefined, ["a (1)"], ["a/a.css:1"]]);
  assert.match(green.nearest, /^color\.\w+ #[0-9a-f]{6}, \d+(?:\.\d)? away$/);
  const spread = await audit(ferry({ files: Object.fromEntries(["a", "b", "c", "d", "e"].map((name) => [`${name}/a.css`, "p { color: #ff0000 }"])) }));
  assert.deepEqual([spread.json.work.colors[0].places, spread.json.work.colors[0].folders], [["a/a.css:1", "b/a.css:1"], ["a (1)", "b (1)", "c (1)", "and 2 more folders"]]);
  assert.match(spread.json.cut, /--out/);
});

test("the answer stays below 20 kB, whatever the project holds, and --out has everything", async () => {
  const hex = (i) => `#${(0x100000 + i * 3001).toString(16)}`;
  const codes = Array.from({ length: 300 }, (_, i) => hex(i));
  const long = "marketing/2026/newsletter-templates/with-a-name-that-is-rather-long";
  const copies = codes.slice(0, 120).map((_, i) => `pdf/${"long-".repeat(10)}${i}.css`);
  const entry = (file, code) => ({ file: `../${file}`, kind: "copy", colors: { [code]: "color.river" }, why: "The PDF tool reads only this file" });
  const project = ferry({
    tokens: (json) => {
      addColors(Object.fromEntries(codes.map((code, i) => [`unused-${"and-long-".repeat(8)}${i}`, color(code.replace(/^#1/, "#f"))])))(json);
      json.color.pebble = color("#f0f0f0");
    },
    rules: codes.map((code, i) => `\n## Part ${i} ${"long ".repeat(20)}\n\n${code}\n`).join(""),
    files: {
      ...Object.fromEntries(codes.map((code, i) => [`${long}/issue-${i}/content.css`, `${`a { color: ${code} }\n`.repeat(i % 7 + 1)} b { font-family: "Font ${i}" }`])),
      ...Object.fromEntries(codes.map((_, i) => [`x${i}/dist/a.css`, ""])),
      ...Object.fromEntries(codes.slice(0, 60).map((_, i) => [`kits/${i}/kit.json`, { schema: 1 }])),
      ...Object.fromEntries(copies.map((file) => [file, "p { color: #1d4b5c; background: #ff0000 }"])),
      "pdf/last.css": "p { color: #1d4b60 }",
      "design-system/exceptions.json": { files: [...copies.map((file) => entry(file, "#1d4b5c")), entry("pdf/last.css", "#1d4b60")] },
    },
  });
  const out = join(project.project, "design-system/full.json");
  const { code, json } = await audit(project, "--out", out);
  assert.equal(code, 1);
  const size = (value) => Buffer.byteLength(JSON.stringify(value, null, 2));
  assert.ok(size(json) < 20_000, String(size(json)));
  assert.deepEqual(Object.keys(json).slice(0, 2), ["file", "cut"]);
  assert.ok(json.cut.includes(out));
  const full = JSON.parse(readFileSync(out, "utf8"));
  const { exceptions, system, work } = json;
  assert.equal(exceptions.findings[0].code, "copy-differs");
  for (const [list, all] of [[exceptions.findings, full.exceptions.findings], [system.findings, full.system.findings]])
    for (const [name, same] of Map.groupBy(all, (finding) => finding.code)) {
      const shown = list.filter((finding) => finding.code === name);
      assert.ok(shown[0]?.text, name);
      const rest = shown.find(({ text }) => !text);
      assert.equal(shown.filter(({ text }) => text).length + Number(rest?.detail.match(/^\d+/)[0] ?? 0), same.length, name);
    }
  for (const [name, rest] of Object.entries({ colors: "more", fonts: "moreFonts", skipped: "moreSkipped", leftOut: "moreLeftOut" })) assert.equal(work[name].length + (work[rest] ?? 0), full.work[name].length, name);
  assert.ok(work.colors.length >= 5, String(work.colors.length));
  assert.ok(work.colors.every(({ count }, i) => !i || count <= work.colors[i - 1].count));
  assert.deepEqual([full.exceptions.findings.length, full.exceptions.copies.length, full.work.colors.length, full.work.fonts.length, full.system.kits.length], [121, 121, 300, 300, 60]);
  assert.equal(full.system.findings.find((finding) => finding.code === "token-unused").tokens.length, 300);
  for (const part of ["system", "exceptions", "work"]) assert.ok(size((await audit(project, "--only", part)).json) < 20_000, part);
});

const unreadFiles = (n) => Object.fromEntries([["design-system/exceptions.json", { files: Array.from({ length: n }, (_, i) => ({ file: `../marketing/templates/letter-${i}.docx`, kind: "unread", why: "Word", asOf: "2026-04-02" })) }], ...Array.from({ length: n }, (_, i) => [`marketing/templates/letter-${i}.docx`, "x"])]);

test("a long detail is whole if there is room, and otherwise keeps its end and says what is missing", async () => {
  const short = (await audit(ferry({ files: unreadFiles(25) }))).json;
  const [{ detail }] = short.exceptions.findings;
  assert.equal(detail.match(/letter-\d+\.docx/g).length, 25);
  assert.match(detail, /write today's date into "asOf" afterwards\.$/);
  assert.equal(short.cut, undefined);
  const project = ferry({ files: unreadFiles(600) });
  const out = join(project.project, "design-system/full.json");
  const { json } = await audit(project, "--out", out);
  const [clipped] = json.exceptions.findings;
  const whole = JSON.parse(readFileSync(out, "utf8")).exceptions.findings[0].detail;
  const [note, missing] = clipped.detail.match(/ \(\.\.\. ([\d,]+) signs are missing here \.\.\.\) /);
  assert.equal(clipped.detail.length - note.length + Number(missing.replace(",", "")), whole.length);
  assert.match(clipped.detail, /^The tool cannot compare.*write today's date into "asOf" afterwards\.$/);
  assert.match(json.cut, /full\.json/);
});

test("the advice about unused colors stays if the detail is shortened", async () => {
  const names = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`tone-${"x".repeat(150)}-${i}`, color(`#${(0x102030 + i * 0x070b05).toString(16)}`)]));
  const many = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`${"long/".repeat(20)}${i}.css`, `p { color: #${(0x200000 + i * 5003).toString(16)} }`]));
  const { json } = await audit(ferry({ tokens: addColors(names), files: many }));
  const { detail } = json.system.findings.find(({ code }) => code === "token-unused");
  assert.match(detail, /signs are missing here.*search there before you take one out.*\.$/);
  assert.match(json.cut, /--out/);
});

test("--out has every place and every finding of one file", async () => {
  const red = Array.from({ length: 9 }, (_, i) => `p { color: #ff0000 } /* ${i} */`).join("\n");
  const many = Array.from({ length: 70 }, (_, i) => `a { color: #${(0x200000 + i * 5003).toString(16)} }`).join("\n");
  const exceptions = { files: [{ file: "../pdf/base.css", kind: "copy", colors: { "#1d4b5c": "color.river" }, why: "The PDF tool reads only this file" }] };
  const project = ferry({ files: { "a.css": red, ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`f${i}/a.css`, "p { color: #ff0000 }"])), "pdf/base.css": `b { color: #1d4b5c }\n${many}`, "design-system/exceptions.json": exceptions } });
  const out = join(project.project, "design-system/full.json");
  await audit(project, "--out", out);
  const full = JSON.parse(readFileSync(out, "utf8"));
  assert.deepEqual([full.work.colors[0].places.length, full.work.colors[0].folders.length, full.exceptions.findings.length], [17, 9, 70]);
});

test("hundreds of errors do not make the answer long", async () => {
  const values = Array.from({ length: 400 }, () => ({ value: "#ff0000", in: ["../a.css"] }));
  const { code, json } = await audit(ferry({ files: { "design-system/exceptions.json": { values } } }));
  assert.deepEqual([code, json.errors.length + json.moreErrors], [1, 400]);
  assert.ok(Buffer.byteLength(JSON.stringify(json, null, 2)) < 20_000);
});
