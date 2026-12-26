import assert from "node:assert/strict";
import { readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { test } from "node:test";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { brokenKit, copyProject, kitDir, kitNames, makePiece, projectDir, runCli, tempDir } from "./helpers.mjs";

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

test("no wrong value in kit.json stops the check, and each is named", async () => {
  const { project, kit: path } = copyProject("harbor");
  const file = join(path, "kit.json");
  const original = readFileSync(file, "utf8");
  const places = (value, at = []) => [at, ...(value !== null && typeof value === "object" ? Object.keys(value).flatMap((key) => places(value[key], [...at, key])) : [])];
  for (const at of places(JSON.parse(original)))
    for (const wrong of [null, "nope", 5, [], [null], {}]) {
      const root = { json: JSON.parse(original) };
      const parent = at.slice(0, -1).reduce((value, key) => value[key], root.json);
      const isGroup = typeof (at.length ? parent[at.at(-1)] : parent) === "object";
      if (at.length) parent[at.at(-1)] = wrong;
      else root.json = wrong;
      writeFileSync(file, JSON.stringify(root.json));
      const label = `${at.join(".") || "kit.json"} = ${JSON.stringify(wrong)}`;
      const { kit, errors } = await loadKit(path, project).catch((error) => assert.fail(`${label}: ${error.stack}`));
      assert.equal(kit === null, errors.length > 0, label);
      assert.ok(errors.every((e) => e.field && e.message), label);
      if (isGroup && ["nope", 5].includes(wrong)) assert.ok(errors.length, `${label} is accepted`);
    }
});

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
