import assert from "node:assert/strict";
import { readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { test } from "node:test";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { brokenKit, copyProject, kitDir, kitNames, makePiece, projectDir, runCli, tempDir, tryWrongValues } from "./helpers.mjs";

for (const name of kitNames)
  test(`${name} is valid`, async () => {
    const { kit, errors } = await loadKit(kitDir(name), projectDir(name));
    assert.deepEqual(errors, []);
    assert.ok(kit.fonts.every((f) => isAbsolute(f.file)));
  });

const same = () => {};
for (const [label, mutate, field, files] of [
  ["missing role", (k) => delete k.worlds.day.bold.accent, "worlds.day.bold.accent"],
  ["color literal", (k) => (k.worlds.day.bold.text = "#fff"), "worlds.day.bold.text"],
  ["unknown token", (k) => (k.worlds.day.bold.text = "{color.nope}"), "worlds.day.bold.text"],
  ["world without a frame role in use", (k) => delete k.worlds.day.quiet, "worlds.day.quiet"],
  ["unknown default world", (k) => (k.defaultWorld = "night"), "defaultWorld"],
  ["missing font file", (k) => (k.fonts[0].file = "nope.woff2"), "fonts[0].file"],
  ["bad weight", (k) => (k.fonts[0].weight = "bold-ish"), "fonts[0].weight"],
  ["font without a licence note", (k) => delete k.fonts[0].license, "fonts[0].license"],
  ["file outside project", (k) => (k.logos.light.file = "/etc/hostname.svg"), "logos.light.file"],
  ["file type that is not allowed", (k) => (k.logos.light.file = "kit.md"), "logos.light.file"],
  ["no fonts", (k) => (k.fonts = []), "fonts"],
  ["missing margin", (k) => delete k.margin, "margin"],
  ["missing distance", (k) => delete k.minDistance, "minDistance"],
  ["unknown frame role", (k) => (k.frames.poster.role = "loud"), "frames.poster.role"],
  ["title steps that do not shrink", (k) => (k.frames.poster.titleSteps = [60, 70]), "frames.poster.titleSteps"],
  ["title step below the minimum type size", (k) => (k.frames.poster.titleSteps = [60, 30]), "frames.poster.titleSteps"],
  ["hex color in a frame", same, "frames.poster.css", { "frames/poster.css": (s) => `${s}.stripe { background: #ff0000; }` }],
  ["named color in a frame", same, "frames.poster.css", { "frames/poster.css": (s) => `${s}.stripe { background: white; }` }],
  ["color attribute in a frame", same, "frames.poster.html", { "frames/poster.html": (s) => `${s}<svg><path fill="#ff0000"/></svg>` }],
  ["frame without a rule for the page itself", same, "frames.poster.css", { "frames/poster.css": (s) => s.replace(":scope", ".frame") }],
  ["missing slot", same, "frames.poster.html", { "frames/poster.html": (s) => s.replace('data-slot="source"', "") }],
  ["unknown logo", same, "frames.poster.html", { "frames/poster.html": (s) => s.replace('data-logo="light"', 'data-logo="nope"') }],
  ["logo named like a built-in property", same, "frames.poster.html", { "frames/poster.html": (s) => s.replace('data-logo="light"', 'data-logo="constructor"') }],
  ["world name with special characters", (k) => (k.worlds["a b"] = k.worlds.day), "worlds.a b"],
  ["broken token file", same, "tokens", { "kit.tokens.json": () => "{" }],
])
  test(label, async () => assert.deepEqual((await brokenKit("harbor", mutate, files)).errors.map((e) => e.field), [field]));

// The part for documents has as many values as all others together, so kit-documents.test.mjs tries it.
test("no wrong value in kit.json stops the check, and each is named", () => tryWrongValues("harbor", (at) => at[0] !== "documents"));

test("all errors are reported at once", async () => {
  const { kit, errors } = await brokenKit("harbor", (k) => {
    delete k.margin;
    k.defaultWorld = "night";
  });
  assert.equal(kit, null);
  assert.equal(errors.length, 2);
});

test("a weight range for a variable font is kept", async () => {
  const { kit, errors } = await brokenKit("harbor", (k) => (k.fonts[0].weight = "200 800"));
  assert.deepEqual(errors, []);
  assert.equal(kit.fonts[0].weight, "200 800");
});

test("a link that leads out of the project is refused", async () => {
  const { project, kit } = copyProject("harbor");
  const outside = join(tempDir(), "outside.svg");
  writeFileSync(outside, "<svg/>");
  symlinkSync(outside, join(project, "brand/linked.svg"));
  const { errors } = await loadKit(kit, project);
  assert.deepEqual(errors, []);
  const linked = await brokenKitWithLogo(project, kit);
  assert.deepEqual(linked.errors.map((e) => e.field), ["logos.light.file"]);
});

test("a project can be reached through a link", async () => {
  const { project, kitPath, dir } = makePiece("harbor");
  const link = join(tempDir(), "link");
  symlinkSync(project, link);
  const through = (path) => path.replace(project, link);
  const { code, json } = await runCli(["render", through(dir), "--kit", through(kitPath), "--project", link, "--final"]);
  assert.deepEqual([code, json.errors, json.findings], [0, undefined, []]);
});

async function brokenKitWithLogo(project, kit) {
  const json = JSON.parse(readFileSync(join(kit, "kit.json"), "utf8"));
  json.logos.light.file = "../brand/linked.svg";
  writeFileSync(join(kit, "kit.json"), JSON.stringify(json));
  return loadKit(kit, project);
}

test("validate exits 0 for a valid kit and 1 with the errors for a broken one", async () => {
  const good = await runCli(["validate", "--kit", kitDir("harbor"), "--project", projectDir("harbor")]);
  assert.equal(good.code, 0);
  assert.deepEqual(good.json.frames.poster.titleSteps, [88, 76, 66]);
  assert.equal(good.json.frames.poster.role, "bold");
  assert.deepEqual(good.json.frames.poster.centre, { width: 890, height: 640 });
  const { project, kit } = copyProject("harbor");
  writeFileSync(join(kit, "kit.json"), "{}");
  const bad = await runCli(["validate", "--kit", kit, "--project", project]);
  assert.equal(bad.code, 1);
  assert.ok(bad.json.errors.some((e) => e.field === "tokens"));
});

test("a folder without a kit is a clear error", async () => {
  const dir = tempDir();
  assert.deepEqual((await loadKit(dir, dir)).errors.map((e) => e.field), ["kit.json"]);
});

test("a kit without a logo is valid", async () => {
  const withoutLogo = { "frames/poster.html": (s) => s.replace(/<img[^>]*>/, ""), "frames/sheet.html": (s) => s.replace(/<img[^>]*>/, "") };
  const { kit, errors } = await brokenKit("harbor", (k) => {
    delete k.logos;
    delete k.documents;
    delete k.worlds.dusk.logos;
  }, withoutLogo);
  assert.deepEqual(errors, []);
  assert.deepEqual(kit.logos, {});
});

// A frame, a part of a document or the header of graphics that asks for a variable nobody gives. The area would just disappear.
const opening = (html) => (s) => `${s}<p ${html}>A</p>`;
const add = (text) => (s) => `${s}\n${text}`;
for (const [label, files, expected, json] of [
  ["a role in the CSS of a frame", { "frames/sheet.css": add(".head { color: var(--role-nope); }") }, [["frames.sheet.css", "frames/sheet.css", "--role-nope"]]],
  ["a role in the HTML of a frame", { "frames/sheet.html": opening('style="color: var( --role-nope )"') }, [["frames.sheet.html", "frames/sheet.html", "--role-nope"]]],
  ["a variable in an attribute in single quotes", { "frames/sheet.html": opening("style='color: VAR(--nope)'") }, [["frames.sheet.html", "frames/sheet.html", "--nope"]]],
  ["the variable of a font, which frames do not get", { "frames/sheet.css": add(".head { font-family: var(--font-space-grotesk); }") }, [["frames.sheet.css", "frames/sheet.css", "--font-space-grotesk"]]],
  ["a role of the other kind of frame", { "frames/poster.css": add(".stripe { color: var(--role-head); }") }, [["frames.poster.css", "frames/poster.css", "--role-head"]]],
  ["a role that one world lacks", {}, [["frames.sheet.css", "frames/sheet.css", "--role-head"]], (k) => delete k.worlds.dusk.quiet.head],
  ["a fallback that is missing itself", { "frames/sheet.css": add(".head { color: var(--nope, var(--gone)); }") }, [["frames.sheet.css", "frames/sheet.css", "--gone"]]],
  ["a variable that is defined with a missing one", { "frames/sheet.css": add(".head { --mine: var(--nope); color: var(--mine); }") }, [["frames.sheet.css", "frames/sheet.css", "--nope"]]],
  ["the same variable twice, once defined in a comment only", { "frames/sheet.css": add("/* --nope: 1px; */ .head { color: var(--nope); fill: var(--nope); }") }, [["frames.sheet.css", "frames/sheet.css", "--nope"]]],
  ["the opening of a document", { "documents/opening.html": opening('style="color: var(--role-nope)"') }, [["documents.templates.leaflet.opening", "documents/opening.html", "--role-nope"]]],
  ["a block of a document", { "documents/box.html": opening('style="color: var(--role-head)"') }, [["documents.templates.leaflet.blocks.box.html", "documents/box.html", "--role-head"]]],
  ["the header of graphics", { "frames/graphic-header.svg": (s) => s.replace("<rect", '<rect style="opacity: var(--nope)"') }, [["graphics.header", "frames/graphic-header.svg", "--nope"]]],
])
  test(`${label} is a warning`, async () => {
    const { kit, errors } = await brokenKit("harbor", json, files);
    assert.deepEqual(errors, []);
    assert.deepEqual(kit.warnings.map((w) => [w.code, w.field]), expected.map(([field]) => ["variable-missing", field]));
    for (const [i, [, file, name]] of expected.entries()) for (const part of [file, name]) assert.ok(kit.warnings[i].detail.includes(part), kit.warnings[i].detail);
  });

test("the warning names the worlds that lack the variable", async () => {
  const { kit } = await brokenKit("harbor", (k) => delete k.worlds.dusk.quiet.head);
  assert.match(kit.warnings[0].detail, /\bdusk\b/);
  assert.doesNotMatch(kit.warnings[0].detail, /\bday\b/);
});

test("variables that are there, defined in the file or have a fallback give no warning", async () => {
  const { kit, errors } = await brokenKit("harbor", undefined, {
    "frames/sheet.css": add('.head { --mine: 4px; width: var(--mine); height: var(--nope, 4px); left: var(--nope, calc(var(--mine) * 2)); color: var(--color-mint, var(--nope)); } .head::after { content: "var(--nope)"; } /* var(--nope) */'),
    "frames/sheet.html": (s) => `${s}<p style="width: var(--mine)">var(--nope)</p><!-- <p style="color: var(--nope)"></p> -->`,
    "documents/base.css": add(":root { --edge: 3mm; }"),
    "documents/opening.html": opening('style="margin: var(--edge); font-family: var(--font-space-grotesk); color: var(--role-band)"'),
    "frames/graphic-header.svg": (s) => s.replace("<rect", '<rect style="fill: var(--role-category-1)"'),
  });
  assert.deepEqual([errors, kit?.warnings], [[], []]);
});

test("validate lists a missing variable and stays at exit code 0", async () => {
  const { project, kit } = copyProject("orchard");
  writeFileSync(join(kit, "frames/note.css"), `${readFileSync(join(kit, "frames/note.css"), "utf8")}\n.line { color: var(--role-nope); }`);
  const { code, json } = await runCli(["validate", "--kit", kit, "--project", project]);
  assert.equal(code, 0);
  assert.deepEqual(json.warnings.filter((w) => w.code === "variable-missing").map((w) => w.field), ["frames.note.css"]);
});
