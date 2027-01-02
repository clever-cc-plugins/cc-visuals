import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { themeVariables } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/theme.mjs";
import { copySystem, filesIn, runCli, tempDir } from "./helpers.mjs";

const INDEX = "design-system/design-system.json";
const own = (more) => ({ $extensions: { "cc-visuals": more } });
const color = (hex, more) => ({ $type: "color", $value: { colorSpace: "srgb", components: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), hex }, ...more });
const px = (value, more) => ({ $type: "dimension", $value: { value, unit: "px" }, ...more });
const deviates = (reason) => own({ deviates: reason });

// A copy of ferry whose token files are `files`, a list of [name, content]. The one of ferry is called "system.tokens.json".
function ferryWith(files) {
  const { project, file } = copySystem("ferry", { [INDEX]: (json) => (json.tokens = files.map(([name]) => ({ file: name }))) });
  for (const [name, content] of files) if (content) writeFileSync(join(project, "design-system", name), typeof content === "string" ? content : JSON.stringify(content));
  const at = (name) => join(project, "design-system", name);
  const run = (names, out = "joined.tokens.json", options = {}) => runCli(["join-tokens", ...names.map(at), "--system", file, "--project", project, "--out", at(out)], options);
  return { project, file, at, run };
}

// Lets the index name the new file in the place of the old ones, as the skill does.
function useJoined(file, { replaces }, name = "joined.tokens.json") {
  const index = JSON.parse(readFileSync(file, "utf8"));
  const first = index.tokens.findIndex((entry) => replaces.includes(entry.file));
  index.tokens = index.tokens.filter((entry) => !replaces.includes(entry.file)).toSpliced(first, 0, { file: name });
  writeFileSync(file, JSON.stringify(index));
}

// Joins, lets the index use the result, and shows that the system is the same as before. Gives the answer and the new file.
async function joinAndCompare({ project, file, at, run }, names) {
  const load = async () => {
    const { system, errors } = await loadSystem(file, project);
    assert.deepEqual(errors, []);
    return { system, seen: [[...system.tokens], system.tokensCss, system.ignored, JSON.stringify(themeVariables(system))] };
  };
  const before = await load();
  const files = filesIn(project);
  const { code, json, stderr } = await run(names);
  assert.equal(code, 0, stderr || JSON.stringify(json));
  assert.deepEqual(filesIn(project).filter(([name]) => name !== "design-system/joined.tokens.json" && name !== "design-system"), files.filter(([name]) => name !== "design-system"), "index and old files stay as they are");
  useJoined(file, json);
  const after = await load();
  assert.deepEqual(after.seen, before.seen);
  return { answer: json, joined: JSON.parse(readFileSync(at("joined.tokens.json"), "utf8")), system: after.system };
}

async function refused(setup, names, code, message, out) {
  const before = filesIn(setup.project);
  const result = await setup.run(names, out);
  assert.equal(result.code, code, result.stderr || JSON.stringify(result.json));
  assert.match(code === 2 ? result.stderr : JSON.stringify(result.json.errors), message);
  assert.deepEqual(filesIn(setup.project), before, "nothing is written");
  return result;
}

test("a value with deviates takes the place of the old one, and references that lead there keep their value", async () => {
  const setup = ferryWith([
    ["system.tokens.json"],
    ["own.tokens.json", { color: { $type: "color", river: color("#103040", deviates("Too light in print")), brand: { $value: "{color.river}" }, link: { $value: "{color.brand}" } } }],
  ]);
  const { answer, joined, system } = await joinAndCompare(setup, ["system.tokens.json", "own.tokens.json"]);
  assert.deepEqual(answer, { file: setup.at("joined.tokens.json"), tokens: system.tokens.size, replaces: ["system.tokens.json", "own.tokens.json"], deviations: ["color.river: Too light in print"], notes: [] });
  assert.equal(system.tokens.get("color.link").css, "#103040");
  assert.deepEqual(joined.color.river, color("#103040"));
  assert.deepEqual(joined.color.link, { $value: "{color.brand}", $type: "color" });
});

test("the order of the index counts, whatever the order of the call", async () => {
  const setup = ferryWith([["system.tokens.json"], ["own.tokens.json", { color: { river: color("#103040", deviates("Ours")) } }]]);
  const { answer, system } = await joinAndCompare(setup, ["own.tokens.json", "system.tokens.json"]);
  assert.deepEqual(answer.replaces, ["system.tokens.json", "own.tokens.json"]);
  assert.equal(system.tokens.get("color.river").css, "#103040");
});

test("with a file before and one after, deviates stays where it still replaces something", async () => {
  const setup = ferryWith([
    ["system.tokens.json"],
    ["given.tokens.json", { space: { one: px(1), two: px(2), three: { $type: "dimension", $value: "{space.last}" } }, color: { river: color("#204050", deviates("Given")), sand: color("#eeeeee", deviates("Only given")) } }],
    ["own.tokens.json", { space: { one: px(10, deviates("Ours")), two: px(20, deviates("Ours too")) }, color: { river: color("#103040", deviates("Ours as well")) } }],
    ["last.tokens.json", { space: { last: { $type: "dimension", $value: "{space.one}" }, two: px(30, deviates("Last")) } }],
  ]);
  const { answer, joined, system } = await joinAndCompare(setup, ["given.tokens.json", "own.tokens.json"]);
  assert.deepEqual(answer.deviations, ["space.one: Ours", "space.two: Ours too"]);
  assert.equal(answer.tokens, 5);
  assert.deepEqual([joined.color.river, joined.color.sand], [color("#103040", deviates("Ours as well")), color("#eeeeee", deviates("Only given"))]);
  assert.deepEqual(["space.one", "space.two", "space.three"].map((name) => system.tokens.get(name).css), ["10px", "30px", "10px"]);
});

test("what a token and a group say is kept, and each token has its own type", async () => {
  const more = { origin: "given", print: { cmyk: [1, 2, 3, 4], source: "chart" } };
  const setup = ferryWith([
    ["system.tokens.json"],
    ["given.tokens.json", { space: { $type: "dimension", $description: "Steps", $comment: "By hand", $deprecated: "Use size", $extensions: { other: 1 }, a: { $value: { value: 1, unit: "px" }, $description: "Small" }, b: { ...px(2), $deprecated: false } }, color: { moss: color("#3d7a2f", own(more)) } }],
    ["own.tokens.json", { space: { $description: "Our steps", c: px(3) }, color: { moss: color("#3d7a20", { $extensions: { other: { x: 1 }, "cc-visuals": { ...more, deviates: "Too pale" } } }) } }],
  ]);
  const { answer, joined } = await joinAndCompare(setup, ["given.tokens.json", "own.tokens.json"]);
  assert.deepEqual(answer.notes, [{ file: "given.tokens.json", name: "space", what: "$description", text: "Steps" }], "print and origin stand in both files");
  assert.deepEqual(joined.color.moss.$extensions, { other: { x: 1 }, "cc-visuals": more });
  assert.deepEqual(joined.space, {
    $description: "Our steps",
    $comment: "By hand",
    $extensions: { other: 1 },
    a: { $value: { value: 1, unit: "px" }, $description: "Small", $type: "dimension", $deprecated: "Use size" },
    b: { ...px(2), $deprecated: false },
    c: px(3),
  });
});

// The notes as short lines: file, name, what and text.
const lines = ({ notes }) => notes.map(({ file, name, what, text }) => `${file[0]} ${name} ${what}: ${text}`);

test("what a replaced token said is named in the output", async () => {
  const setup = ferryWith([
    ["system.tokens.json"],
    ["a.json", { space: { $deprecated: "Use size", x: px(1, { $description: "Only for headlines", $comment: "c", $extensions: { tool: { id: 7 }, "cc-visuals": { origin: "given", print: { cmyk: [1, 2, 3, 4] } } } }) } }],
    ["b.json", { space: { x: px(2, deviates("Ours")) } }],
  ]);
  const { answer, joined } = await joinAndCompare(setup, ["a.json", "b.json"]);
  assert.deepEqual(joined.space.x, px(2));
  assert.deepEqual(lines(answer), ["a space.x $deprecated: Use size", "a space.x $description: Only for headlines", "a space.x $comment: c", 'a space.x $extensions.tool: {"id":7}', 'a space.x print: {"cmyk":[1,2,3,4]}', "a space.x origin: given"]);
});

test("a reason in the middle of a chain is named, whether the last one keeps its mark or not", async () => {
  const files = [["system.tokens.json"], ["a.json", { space: { x: px(1) } }], ["b.json", { space: { x: px(2, deviates("B reason")) } }], ["c.json", { space: { x: px(3, deviates("C reason")) } }]];
  const all = await joinAndCompare(ferryWith(files), ["a.json", "b.json", "c.json"]);
  assert.deepEqual([all.answer.deviations, lines(all.answer)], [["space.x: C reason"], ["b space.x deviates: B reason"]]);
  const two = await joinAndCompare(ferryWith(files), ["b.json", "c.json"]);
  assert.deepEqual([two.answer.deviations, lines(two.answer)], [[], ["b space.x deviates: B reason"]]);
});

test("what groups and files say is joined by key, and what gives way is named", async () => {
  const setup = ferryWith([
    ["system.tokens.json"],
    ["a.json", { $description: "A file", $schema: "s", space: { $description: "A text", $extensions: { x: 1, both: 1, "cc-visuals": { old: 1, same: 2 } }, x: px(1) }, empty: { $comment: "No tokens", $deprecated: "Gone", deep: { $description: "Nor here" } } }],
    ["b.json", { $description: "B file", space: { $description: "B text", $extensions: { y: 1, both: 2, "cc-visuals": { same: 2 } }, y: px(2, { meta: { $description: "Inside" }, list: [] }) } }],
  ]);
  const { answer, joined } = await joinAndCompare(setup, ["a.json", "b.json"]);
  assert.deepEqual(joined.space.$extensions, { x: 1, y: 1, both: 2, "cc-visuals": { same: 2 } });
  assert.deepEqual([joined.$description, joined.$schema], ["B file", "s"]);
  assert.deepEqual(lines(answer), [
    "a the whole file $description: A file",
    "a space $description: A text",
    "a space $extensions.both: 1",
    "a space old: 1",
    "a empty $deprecated: Gone",
    "a empty $comment: No tokens",
    "a empty.deep $description: Nor here",
    'b space.y meta: {"$description":"Inside"}',
    "b space.y list: []",
  ]);
});

test("what stands beside an entry that a later file writes out is named too", async () => {
  const setup = ferryWith([["system.tokens.json"], ["a.json", { space: { old: { value: "3px", type: "dimension", comment: "For cards" }, form: { $ref: "#/x", $description: "For rows" } } }], ["b.json", { space: { old: px(3), form: px(4) } }]]);
  const { answer } = await joinAndCompare(setup, ["a.json", "b.json"]);
  assert.deepEqual(lines(answer), ["a space.old comment: For cards", "a space.form $description: For rows"]);
});

test("long notes are shortened, and of many the rest is counted, with the origin last", async () => {
  const names = Array.from({ length: 40 }, (_, i) => `n${i}`);
  const space = (make) => ({ space: Object.fromEntries(names.map((name) => [name, make(name)])) });
  const setup = ferryWith([["system.tokens.json"], ["a.json", space(() => px(1, { $description: "é😀".repeat(200), ...own({ origin: "given" }) }))], ["b.json", space(() => px(2, deviates("Ours")))]]);
  const { answer } = await joinAndCompare(setup, ["a.json", "b.json"]);
  assert.equal(answer.notes.length + answer.moreNotes, 80);
  assert.match(answer.notes[0].text, /^(?:é😀)+ \(\.\.\. \d+ signs are missing here \.\.\.\) (?:é|😀)+…$/u);
  assert.equal(answer.notes.findIndex(({ what }) => what === "origin"), answer.notes.length > 40 ? 40 : -1);
});

test("many replaced tokens with long reasons leave room for the notes", async () => {
  const names = Array.from({ length: 150 }, (_, i) => `n${i}`);
  const space = (make) => ({ space: Object.fromEntries(names.map((name) => [name, make(name)])) });
  const setup = ferryWith([["system.tokens.json"], ["a.json", space(() => px(1, { $description: "For cards. ".repeat(10) }))], ["b.json", space((name) => px(2, deviates(`${name} ${"is ours ".repeat(30)}`)))]]);
  const { answer } = await joinAndCompare(setup, ["a.json", "b.json"]);
  assert.deepEqual([answer.deviations.length + answer.moreDeviations, answer.notes.length + answer.moreNotes], [150, 150]);
  assert.ok(answer.deviations.length >= 10 && answer.notes.length >= 10);
  assert.ok(Buffer.byteLength(JSON.stringify(answer, null, 2)) < 20_000);
});

// The steps of "Ending an import" for an original that stays as a copy, because a tool reads it.
test("an original that stays as a copy blocks no audit after the steps", async () => {
  for (const take of [[{ from: "*", to: "color.$1" }], [{ from: "moss", to: "color.moss" }, { from: "clay", to: "color.clay" }]]) {
    const setup = ferryWith([["system.tokens.json"], ["given.tokens.json", { color: { moss: color("#3d7a2f"), clay: color("#9a5b3c") } }], ["own.tokens.json", { color: { moss: color("#223311", deviates("Too pale in print")) } }]]);
    const { project, file, at } = setup;
    mkdirSync(join(project, "brand"));
    writeFileSync(join(project, "brand/brand.json"), JSON.stringify({ moss: "#3d7a2f", clay: "#9a5b3c" }));
    const mapping = { files: { main: "../brand/brand.json" }, take };
    writeFileSync(at("import.json"), JSON.stringify(mapping));
    writeFileSync(at("exceptions.json"), JSON.stringify({ files: [{ file: "../brand/brand.json", kind: "copy", compare: "import.json", why: "The chart tool reads it" }] }));
    const audit = async () => {
      const { code, json, stderr } = await runCli(["audit", "--system", file, "--project", project, "--only", "exceptions"]);
      assert.ok(json, stderr);
      return [code, json.exceptions.findings.map((finding) => `${finding.code} ${finding.text}`)];
    };
    assert.deepEqual(await audit(), [0, ["copy-deviates brand/brand.json: moss"]], "this names the values for leave");
    await joinAndCompare(setup, ["given.tokens.json", "own.tokens.json"]);
    assert.equal((await audit())[0], 1);
    writeFileSync(at("import.json"), JSON.stringify({ ...mapping, take: take.filter(({ from }) => from !== "moss"), leave: [{ from: "moss", why: "Too pale in print; the chart tool keeps the old one" }] }));
    for (const name of ["given.tokens.json", "own.tokens.json"]) rmSync(at(name));
    assert.deepEqual(await audit(), [0, []]);
  }
});

test("names such as __proto__ are names like any other", async () => {
  const setup = ferryWith([
    ["system.tokens.json"],
    ["given.tokens.json", '{ "space": { "$type": "dimension", "__proto__": { "$value": { "value": 1, "unit": "px" } }, "constructor": { "$description": "A group", "x": { "$value": { "value": 2, "unit": "px" } } } } }'],
    ["own.tokens.json", '{ "space": { "$type": "dimension", "__proto__": { "$value": { "value": 3, "unit": "px" }, "$extensions": { "cc-visuals": { "deviates": "Ours" } } } } }'],
  ]);
  const { answer, joined, system } = await joinAndCompare(setup, ["given.tokens.json", "own.tokens.json"]);
  assert.deepEqual([answer.tokens, answer.deviations], [2, ["space.__proto__: Ours"]]);
  assert.equal(joined.space.constructor.$description, "A group");
  assert.equal(system.tokens.get("space.__proto__").css, "3px");
});

test("files of quarry with sources, two worlds and print values can be joined", async () => {
  const { project, file } = copySystem("quarry");
  const at = (name) => join(project, "design-system", name);
  const setup = { project, file, at, run: (names) => runCli(["join-tokens", ...names.map(at), "--system", file, "--project", project, "--out", at("joined.tokens.json")]) };
  const { answer, joined } = await joinAndCompare(setup, ["../brand/original.tokens.json", "own.tokens.json"]);
  assert.deepEqual(answer.replaces, ["../brand/original.tokens.json", "own.tokens.json"]);
  assert.equal(joined.color.amber.$extensions["cc-visuals"].print.source, "chart");
});

test("entries that nobody can read are named with their file, unless a later file writes them out", async () => {
  const form = { space: { edge: { $ref: "#/space/one" }, one: px(1) } };
  const written = ferryWith([["system.tokens.json"], ["given.tokens.json", form], ["own.tokens.json", { space: { edge: px(1) } }]]);
  const { answer } = await joinAndCompare(written, ["given.tokens.json", "own.tokens.json"]);
  assert.deepEqual([answer.tokens, answer.deviations], [2, []]);
  const open = ferryWith([["system.tokens.json"], ["given.tokens.json", form], ["own.tokens.json", { space: { two: px(2), old: { value: "3px" } } }]]);
  const { json } = await refused(open, ["given.tokens.json", "own.tokens.json"], 1, /space\.edge \(\$ref\)/);
  assert.deepEqual(json.errors.map(({ field }) => field), ["given.tokens.json", "own.tokens.json"]);
  assert.match(json.errors[1].message, /space\.old/);
});

test("a token with a type that the system does not use is carried along", async () => {
  const border = { $type: "strokeStyle", $value: "dashed", $description: "For drafts" };
  const setup = ferryWith([["system.tokens.json"], ["own.tokens.json", { line: { draft: border } }]]);
  const { joined } = await joinAndCompare(setup, ["system.tokens.json", "own.tokens.json"]);
  assert.deepEqual(joined.line.draft, border);
});

test("a value that would not survive being written is named, and nothing is written", async () => {
  const setup = ferryWith([["system.tokens.json"], ["own.tokens.json", '{ "leading": { "wide": { "$type": "number", "$value": 1e999 } } }']]);
  await refused(setup, ["system.tokens.json", "own.tokens.json"], 1, /leading\.wide/);
});

test("files that cannot be joined are refused", async () => {
  const setup = ferryWith([["system.tokens.json"], ["a.tokens.json", { space: { a: px(1) } }], ["b.tokens.json", { space: { b: px(2) } }]]);
  writeFileSync(setup.at("other.tokens.json"), "{}");
  await refused(setup, ["a.tokens.json"], 2, /two/);
  await refused(setup, ["a.tokens.json", "../design-system/a.tokens.json"], 2, /two/);
  await refused(setup, ["a.tokens.json", "other.tokens.json"], 2, /other\.tokens\.json.*index/);
  await refused(setup, ["a.tokens.json", "missing.tokens.json"], 2, /missing\.tokens\.json.*index/);
  await refused(setup, ["system.tokens.json", "b.tokens.json"], 2, /a\.tokens\.json.*between/);
});

test("a token that replaces another one without the mark is refused before anything is joined", async () => {
  await refused(ferryWith([["system.tokens.json"], ["own.tokens.json", { color: { river: color("#103040") } }]]), ["system.tokens.json", "own.tokens.json"], 1, /color\.river.*deviates/);
});

test("the new file needs a free place in the project", async () => {
  const files = ["system.tokens.json", "own.tokens.json"];
  const setup = ferryWith([[files[0]], [files[1], { space: { a: px(1) } }]]);
  const outside = tempDir();
  symlinkSync(outside, setup.at("out"));
  mkdirSync(setup.at("folder.json"));
  writeFileSync(setup.at("old.generated.json"), "{}");
  for (const [out, message] of [["own.tokens.json", /already exists/], ["folder.json", /already exists/], ["new.txt", /\.json/], ["new.generated.json", /record/], ["old.json", /old\.generated\.json/], ["none/new.json", /no folder/], ["../../new.json", /outside/], ["out/new.json", /outside/]]) await refused(setup, files, 2, message, out);
  assert.deepEqual(filesIn(outside), []);
  symlinkSync(join(setup.project, "nowhere.json"), setup.at("link.json"));
  const link = await setup.run(files, "link.json");
  assert.deepEqual([link.code, /already exists/.test(link.stderr), existsSync(join(setup.project, "nowhere.json"))], [2, true, false]);
  const without = await runCli(["join-tokens", ...files.map(setup.at), "--out", setup.at("new.json"), "--project", setup.project]);
  assert.equal(without.code, 2);
  assert.match(without.stderr, /--system/);
});

test("a system with an error is named as by validate", async () => {
  const setup = ferryWith([["system.tokens.json"], ["own.tokens.json", { color: { river: color("#103040") } }]]);
  await refused(setup, ["system.tokens.json", "own.tokens.json"], 1, /color\.river.*deviates/);
});
