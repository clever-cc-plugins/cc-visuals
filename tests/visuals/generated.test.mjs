import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { conflictFinding, editedFinding, exportOf, leftoverFindings, writeGenerated } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/generated.mjs";
import { conflict, filesIn, tempDir } from "./helpers.mjs";

const binary = Buffer.from([1, 0, 13, 10, 2]);
const files = (css = "a\nb\n") => new Map([["theme.css", css], ["fonts/a.woff2", binary]]);
const write = (dir, content = files(), { values = { ink: "black" }, replace = [] } = {}) => writeGenerated(dir, content, { values, replace });
const filesHere = (dir) => readdirSync(dir).sort(); // Without following links.
const read = (dir, name) => readFileSync(join(dir, name), "utf8");

test("files are written with their record, and a second run finds nothing to do", () => {
  const dir = join(tempDir(), "new/site");
  assert.deepEqual(write(dir), { written: ["theme.css", "fonts/a.woff2"], edited: [], changes: [], leftover: [], leftoverChanged: [], conflicts: [] });
  const { files: sums, values } = JSON.parse(read(dir, "generated.json"));
  assert.deepEqual(Object.keys(sums), ["theme.css", "fonts/a.woff2"]);
  assert.ok(Object.values(sums).every((sum) => /^[0-9a-f]{64}$/.test(sum)));
  assert.deepEqual(values, { ink: "black" });
  const before = [read(dir, "theme.css"), read(dir, "generated.json")];
  assert.deepEqual(write(dir), { written: [], edited: [], changes: [], leftover: [], leftoverChanged: [], conflicts: [] });
  assert.deepEqual([read(dir, "theme.css"), read(dir, "generated.json")], before);
});

test("an edited file stops everything, until it is named", () => {
  const dir = tempDir();
  write(dir);
  writeFileSync(join(dir, "theme.css"), "mine\n");
  rmSync(join(dir, "fonts/a.woff2"));
  const before = filesIn(dir);
  const result = write(dir, files("c\n"), { values: { ink: "blue" } });
  assert.deepEqual(result, { written: [], edited: ["theme.css"], changes: [{ name: "ink", from: "black", to: "blue" }], leftover: [], leftoverChanged: [], conflicts: [] });
  assert.deepEqual(filesIn(dir), before);
  assert.deepEqual(write(dir, files("c\n"), { values: { ink: "blue" }, replace: ["theme.css"] }), { ...result, written: ["theme.css", "fonts/a.woff2"], edited: [] });
  assert.equal(read(dir, "theme.css"), "c\n");
});

test("other line endings are no edit, but a changed binary file is one", () => {
  const dir = tempDir();
  write(dir);
  writeFileSync(join(dir, "theme.css"), "a\r\nb\r\n");
  assert.deepEqual(write(dir).edited, []);
  assert.deepEqual(write(dir, files("c\n")).written, ["theme.css"]);
  writeFileSync(join(dir, "fonts/a.woff2"), Buffer.from([1, 0, 10, 2]));
  assert.deepEqual(write(dir).edited, ["fonts/a.woff2"]);
});

test("a text whose source has Windows line endings is recorded like any other", () => {
  const dir = tempDir();
  write(dir, new Map([["LICENSE", Buffer.from("caf\xe9\r\nb\r\n", "latin1")]])); // Not UTF-8 either.
  writeFileSync(join(dir, "LICENSE"), Buffer.from("caf\xe9\nb\n", "latin1"));
  assert.deepEqual(write(dir, new Map([["LICENSE", "new\n"]])), { written: ["LICENSE"], edited: [], changes: [], leftover: [], leftoverChanged: [], conflicts: [] });
});

test("a file that nobody recorded is not touched, unless it is what would be written", () => {
  const dir = tempDir();
  writeFileSync(join(dir, "theme.css"), "mine\n");
  assert.deepEqual(write(dir), { written: [], edited: ["theme.css"], changes: [], leftover: [], leftoverChanged: [], conflicts: [] });
  assert.equal(existsSync(join(dir, "generated.json")), false);
  writeFileSync(join(dir, "theme.css"), "a\nb\n");
  assert.deepEqual(write(dir), { written: ["fonts/a.woff2"], edited: [], changes: [], leftover: [], leftoverChanged: [], conflicts: [] });
});

test("a record that is damaged or not ours is a conflict of its own and protects every file", () => {
  for (const foreign of [conflict, "null", "[]", "", '{"mine":1}', '{ "files": {}, "values": {} }', '{ "schema": 1, "files": 5, "values": {} }', '{ "schema": 1, "files": {}, "values": "x" }', '{ "schema": 1, "files": {}, "values": { "a": 5 } }', '{ "schema": 1, "files": {}, "values": { "a": null } }']) {
    const dir = tempDir();
    write(dir);
    writeFileSync(join(dir, "generated.json"), foreign);
    const before = filesIn(dir);
    assert.deepEqual(write(dir).edited, ["generated.json"], foreign); // The only one: all other files are as they should be.
    assert.deepEqual(write(dir, files("c\n")).edited, ["theme.css", "generated.json"], foreign);
    assert.deepEqual(filesIn(dir), before);
    assert.equal(read(dir, "generated.json"), foreign);
    assert.deepEqual(write(dir, files("c\n"), { replace: ["generated.json"] }).edited, ["theme.css"], foreign);
    const { edited, changes } = write(dir, files(), { replace: ["generated.json"] });
    assert.deepEqual([edited, changes, JSON.parse(read(dir, "generated.json")).values], [[], [], { ink: "black" }], foreign);
  }
});

const sum = (text) => createHash("sha256").update(text).digest("hex");

test("a record cannot make the tool name files that lie elsewhere", () => {
  const [dir, outside] = [join(tempDir(), "site"), tempDir()];
  write(dir);
  writeFileSync(join(dir, "../x"), "x");
  writeFileSync(join(outside, "x"), "x");
  writeFileSync(join(dir, "inside"), "x");
  symlinkSync(outside, join(dir, "linked"));
  symlinkSync(join(outside, "x"), join(dir, "link"));
  const record = JSON.parse(read(dir, "generated.json"));
  for (const name of ["../x", "..", ".", "", join(outside, "x"), "linked/x", "link", "fonts/../inside", "./inside", "fonts//a.woff2", "fonts\\a.woff2", "C:/x", "a\0b", "fonts", "generated.json", "x".repeat(5000), "inside"]) record.files[name] = sum("x");
  writeFileSync(join(dir, "generated.json"), JSON.stringify(record));
  const { leftover, leftoverChanged } = write(dir);
  assert.deepEqual([leftover, leftoverChanged], [["inside"], []]);
  assert.deepEqual(Object.keys(JSON.parse(read(dir, "generated.json")).files), ["inside", "theme.css", "fonts/a.woff2"]);
});

test("a leftover that somebody has changed is named apart, without advice to remove it", () => {
  const dir = tempDir();
  write(dir, new Map([...files(), ["old.css", "old\n"], ["kept.css", "a\nb\n"]]));
  writeFileSync(join(dir, "old.css"), "mine\n");
  writeFileSync(join(dir, "kept.css"), "a\r\nb\r\n");
  for (let run = 1; run <= 2; run++) {
    const result = write(dir);
    assert.deepEqual([result.leftover, result.leftoverChanged], [["kept.css"], ["old.css"]], `run ${run}`);
    const [ours, changed] = leftoverFindings(result);
    assert.deepEqual([ours.code, ours.text, changed.code, changed.text], ["generated-leftover", "kept.css", "generated-leftover-changed", "old.css"]);
    assert.match(ours.detail, /earlier run made/);
    assert.doesNotMatch(changed.detail, /remove|delete|earlier run made/i);
  }
  assert.deepEqual(leftoverFindings({ leftover: [], leftoverChanged: [] }), []);
});

test("whatever cannot be written is a conflict that names the path, before anything is written", () => {
  const outside = tempDir();
  for (const [label, block, name, reason] of [
    ["a folder in the place of a file", (dir) => mkdirSync(join(dir, "theme.css")), "theme.css", /theme\.css.*not a file/],
    ["a folder in the place of the record", (dir) => mkdirSync(join(dir, "generated.json")), "generated.json", /generated\.json.*not a file/],
    ["a file in the place of a folder", (dir) => writeFileSync(join(dir, "fonts"), "mine"), "fonts/a.woff2", /fonts.*not a folder/],
    ["a linked folder that leads outside", (dir) => symlinkSync(outside, join(dir, "fonts")), "fonts/a.woff2", /outside/],
    ["a link to nowhere", (dir) => symlinkSync(join(outside, "nothing"), join(dir, "fonts")), "fonts/a.woff2", /fonts.*not a folder/],
  ]) {
    const dir = tempDir();
    block(dir);
    const before = filesHere(dir);
    const { written, edited, conflicts } = write(dir, files(), { replace: ["theme.css", "fonts/a.woff2", "generated.json"] });
    assert.deepEqual([written, edited, conflicts.map((c) => c.name)], [[], [], [name]], label);
    assert.match(conflicts[0].reason, reason, label);
    assert.deepEqual(filesHere(dir), before, label);
    const finding = conflictFinding(conflicts[0]);
    assert.deepEqual([finding.code, finding.severity, finding.text], ["generated-conflict", "block", name], label);
  }
  assert.deepEqual(readdirSync(outside), []);
});

test("a link in the place of a file is a conflict, wherever it leads, and nothing is read through it", () => {
  const all = ["theme.css", "fonts/a.woff2", "generated.json"];
  for (const name of all)
    for (const where of ["outside", "inside", "nowhere"]) {
      const [dir, outside] = [tempDir(), tempDir()];
      write(dir);
      const target = join({ outside, inside: dir, nowhere: outside }[where], "target");
      const content = where === "nowhere" ? null : name === "generated.json" ? JSON.stringify({ schema: 1, files: {}, values: { ink: "secret" } }) : "secret\n";
      if (content) writeFileSync(target, content);
      rmSync(join(dir, name));
      symlinkSync(target, join(dir, name));
      const label = `${name} ${where}`;
      for (const replace of [[], all]) {
        const result = write(dir, files("c\n"), { replace });
        assert.deepEqual([result.written, result.conflicts.map((c) => c.name)], [[], [name]], label);
        const { detail } = conflictFinding(result.conflicts[0]);
        assert.match(detail, /is a link.*[Rr]emove the link first/, label);
        assert.doesNotMatch(JSON.stringify(result) + detail, /secret/, label);
      }
      assert.equal(readlinkSync(join(dir, name)), target, label);
      if (content) assert.equal(readFileSync(target, "utf8"), content, label);
      else assert.equal(existsSync(target), false, label);
      if (name !== "theme.css") assert.equal(read(dir, "theme.css"), "a\nb\n", label);
    }
});

test("a file that is generated now is no leftover under another path", () => {
  const dir = tempDir();
  write(dir);
  symlinkSync(".", join(dir, "self"));
  const record = JSON.parse(read(dir, "generated.json"));
  for (const name of ["theme.css", "fonts/a.woff2"]) record.files[`self/${name}`] = record.files[name];
  writeFileSync(join(dir, "generated.json"), JSON.stringify(record));
  const { leftover, leftoverChanged } = write(dir, files("c\n"));
  assert.deepEqual([leftover, leftoverChanged], [[], []]);
  assert.deepEqual(Object.keys(JSON.parse(read(dir, "generated.json")).files), ["theme.css", "fonts/a.woff2"]);
});

test("an edit says what differs, also if it is only spacing or order", () => {
  const dir = tempDir();
  const detail = (text) => (writeFileSync(join(dir, "theme.css"), text), editedFinding(dir, "theme.css", "a\nb\n").detail);
  for (const text of ["  a\n\nb\n", "b\na\n", "a\nb\nb\n"]) {
    assert.match(detail(text), /Only spacing, order or repeated lines differ/, text);
    assert.doesNotMatch(detail(text), /\(nothing\)/, text);
  }
  assert.match(detail("a\n"), /Only in the file:\n\(nothing\)\nOnly in the export:\nb/);
  writeFileSync(join(dir, "generated.json"), '{"mine":1}');
  assert.match(editedFinding(dir, "generated.json").detail, /not a record of this tool.*--replace generated\.json/);
});

test("a long file that differs in every line is compared in a moment", () => {
  const dir = tempDir();
  const text = (sign) => Array.from({ length: 60_000 }, (_, i) => `${sign} ${i}`).join("\n");
  writeFileSync(join(dir, "theme.css"), text("a"));
  const start = performance.now();
  assert.match(editedFinding(dir, "theme.css", text("b")).detail, /59,?980 more lines/);
  assert.ok(performance.now() - start < 5000, `${Math.round(performance.now() - start)} ms`);
});

test("new and dropped values are changes too", () => {
  const dir = tempDir();
  write(dir, files(), { values: { ink: "black", old: "1" } });
  assert.deepEqual(write(dir, files(), { values: { ink: "black", fresh: "2" } }).changes, [{ name: "old", from: "1", to: null }, { name: "fresh", from: null, to: "2" }]);
});

test("files that are no longer generated are named as long as they lie there, and never deleted", () => {
  const dir = tempDir();
  write(dir);
  const less = new Map([["theme.css", "a\nb\n"]]);
  for (let run = 1; run <= 3; run++) assert.deepEqual(write(dir, less).leftover, ["fonts/a.woff2"], `run ${run}`);
  assert.ok(readFileSync(join(dir, "fonts/a.woff2")).equals(binary));
  writeFileSync(join(dir, "theme.css"), "mine\n");
  assert.deepEqual(write(dir, less), { written: [], edited: ["theme.css"], changes: [], leftover: ["fonts/a.woff2"], leftoverChanged: [], conflicts: [] });
  assert.deepEqual(write(dir, files(), { replace: ["theme.css"] }).leftover, []);

  write(dir, less);
  rmSync(join(dir, "fonts/a.woff2"));
  assert.deepEqual(write(dir, less).leftover, []);
  writeFileSync(join(dir, "fonts/a.woff2"), "somebody else's");
  assert.deepEqual(write(dir, less).leftover, []); // It was gone in between, so this one is not ours.
});

test("a file that is generated again after a pause is still known", () => {
  const dir = tempDir();
  write(dir);
  write(dir, new Map([["theme.css", "a\nb\n"]]));
  assert.deepEqual(write(dir, new Map([["fonts/a.woff2", Buffer.from([9, 0])]])).written, ["fonts/a.woff2"]);
});

test("a record with a name of its own leaves the one of a website package alone", () => {
  const dir = tempDir();
  write(dir);
  const before = read(dir, "generated.json");
  const own = (text, more) => writeGenerated(dir, new Map([["a.json", text]]), { values: { a: text }, replace: [], record: "a.generated.json", ...more });
  assert.deepEqual(own("1\n"), { written: ["a.json"], edited: [], changes: [], leftover: [], leftoverChanged: [], conflicts: [] });
  assert.deepEqual(own("2\n").changes, [{ name: "a", from: "1\n", to: "2\n" }]);
  assert.equal(read(dir, "generated.json"), before);
  assert.deepEqual(write(dir).changes, []);
  writeFileSync(join(dir, "a.json"), "mine");
  assert.deepEqual(own("3\n").edited, ["a.json"]);
  assert.equal(exportOf(dir, "a.json", { a: "2\n" }, "a.generated.json").state, "edited");
  assert.equal(exportOf(dir, "a.json", {}).state, "none");
  writeFileSync(join(dir, "a.generated.json"), "{}");
  assert.deepEqual(own("3\n").edited, ["a.json", "a.generated.json"]);
});

test("a trial gives the same answer as a real run and writes nothing", () => {
  const dir = join(tempDir(), "new");
  const options = { values: {}, replace: [], isTrial: true };
  assert.deepEqual([writeGenerated(dir, files(), options).written, existsSync(dir)], [[], false]);
  write(dir);
  writeFileSync(join(dir, "theme.css"), "mine\n");
  const before = filesIn(dir);
  assert.deepEqual(writeGenerated(dir, files(), options).edited, ["theme.css"]);
  writeGenerated(dir, files(), { ...options, replace: ["theme.css"] });
  assert.deepEqual(filesIn(dir), before);
});

test("a run that breaks off before its record can be repeated, and protects the file until then", () => {
  const dir = tempDir();
  const run = (css) => write(dir, new Map([["theme.css", css]]), { values: { css } });
  run("a\n");
  const inTheWay = join(dir, `generated.json.${process.pid}.tmp`);
  writeFileSync(inTheWay, "");
  assert.throws(() => run("b\n"), /EEXIST/);
  rmSync(inTheWay);
  assert.equal(read(dir, "theme.css"), "b\n");
  assert.deepEqual(run("c\n").edited, ["theme.css"]);
  const { edited, changes } = run("b\n");
  assert.deepEqual([edited, changes], [[], [{ name: "css", from: "a\n", to: "b\n" }]]);
  assert.deepEqual(run("c\n").written, ["theme.css"]);
});

test("names of built-in properties in a record are names like any other", () => {
  const dir = tempDir();
  write(dir);
  const record = read(dir, "generated.json").replace('"ink": "black"', '"ink": "black", "constructor": "1", "__proto__": "2"');
  writeFileSync(join(dir, "generated.json"), record);
  assert.deepEqual(write(dir).changes, [{ name: "constructor", from: "1", to: null }, { name: "__proto__", from: "2", to: null }]);
});
