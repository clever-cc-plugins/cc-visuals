import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { compose } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/compose.mjs";
import { kitForDocuments } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/documents.mjs";
import { writeManifest } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/export.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { loadPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/piece.mjs";
import { copyProject, documentText, graphicFixture, kitDir, kitNames, projectDir, runCli, tempDir, twinOf, tryWrongValuesIn } from "./helpers.mjs";

const color = (hex) => ({ $type: "color", $value: hex });
const px = (value) => ({ $type: "dimension", $value: typeof value === "number" ? { value, unit: "px" } : value });
const loadTwin = (changes) => {
  const { project, kit } = twinOf("harbor", changes);
  return loadKit(kit, project);
};
const valid = async (changes) => {
  const { kit, errors } = await loadTwin(changes);
  assert.deepEqual(errors, []);
  return kit;
};

describe("a kit and its twin that refers to a design system", () => {
  for (const name of kitNames)
    test(`${name}: the twin has the values of the original`, async () => {
      const { kit: original } = await loadKit(kitDir(name), projectDir(name));
      const { project, kit: path, file } = twinOf(name);
      const { kit, errors } = await loadKit(path, project);
      assert.deepEqual(errors, []);
      assert.deepEqual([original.system, kit.system], [null, { file, version: "3.2.0" }]);
      for (const [world, parts] of Object.entries(original.worlds))
        for (const [part, roles] of Object.entries(parts)) assert.deepEqual({ ...kit.worlds[world][part], ...roles }, kit.worlds[world][part], `${world}.${part}`);
      for (const field of ["worldUse", "worldLogos", "palettes", "defaultWorld", "fallbackFonts", "iconTags", "warnings", "frames"]) assert.deepEqual(kit[field], original[field], field);
    });

  test("posts, a graphic and a document give the same pictures, byte for byte", async () => {
    const pictures = async ({ project, kit }) => {
      const samples = join(kit, "samples");
      for (const frame of ["poster", "sheet"]) {
        cpSync(join(samples, frame), join(samples, `${frame}-dusk`), { recursive: true });
        const piece = join(samples, `${frame}-dusk/piece.json`);
        writeFileSync(piece, JSON.stringify({ ...JSON.parse(readFileSync(piece, "utf8")), world: "dusk" }));
      }
      for (const [folder, file, content] of [
        ["drawing", "graphic.svg", graphicFixture("harbor", "steps")],
        ["text", "document.md", documentText("hull").replace("(brand/", "(../../../brand/")],
      ]) {
        mkdirSync(join(samples, folder));
        writeFileSync(join(samples, folder, file), content);
      }
      const { code, json, stderr } = await runCli(["samples", "--approve", "--kit", kit, "--project", project]);
      assert.deepEqual([code, json?.findings], [0, []], stderr);
      const files = readdirSync(samples, { recursive: true }).filter((file) => file.endsWith(".png")).sort();
      return new Map(files.map((file) => [file, readFileSync(join(samples, file))]));
    };
    const original = await pictures(copyProject("harbor"));
    const twin = await pictures(twinOf("harbor"));
    assert.deepEqual([...twin.keys()], [...original.keys()]);
    assert.deepEqual([...new Set([...twin.keys()].map((file) => file.split(/[\\/]/)[0]))].sort(), ["drawing", "poster", "poster-dusk", "sheet", "sheet-dusk", "text"]);
    for (const [file, picture] of original) assert.ok(picture.equals(twin.get(file)), file);
  });
});

describe("errors of a kit with a design system", () => {
  for (const [label, changes, fields, message] of [
    ["fonts in the kit", { kit: (k) => (k.fonts = []) }, ["fonts"], /comes from the design system/],
    ["replacement fonts in the kit", { kit: (k) => (k.fallbackFonts = ["Space Grotesk"]) }, ["fallbackFonts"], /comes from the design system/],
    ["logos in the kit", { kit: (k) => (k.logos = null) }, ["logos"], /comes from the design system/],
    ["icons in the kit", { kit: (k) => (k.icons = { dir: "../brand/icons", license: "MIT" }) }, ["icons"], /comes from the design system/],
    ["logos of a world in the kit", { kit: (k) => (k.worlds.dusk.logos = { light: "dark" }) }, ["worlds.dusk.logos"], /comes from the design system/],
    ["a color in the kit's tokens", { own: { color: { extra: color("#102030") } } }, ["tokens"], /^color\.extra: .*design system/],
    ["another name for a color in the kit's tokens", { own: { frame: { edge: { $value: "{color.mint}" } } } }, ["tokens"], /^frame\.edge: .*design system/],
    [
      "a shadow in the kit's tokens",
      { own: { lift: { $type: "shadow", $value: { offsetX: px(0).$value, offsetY: px(1).$value, blur: px(2).$value, spread: px(0).$value, color: "#102030" } } } },
      ["tokens"],
      /^lift: .*design system/,
    ],
    ["a name that the system has", { tokens: (t) => (t.space = { edge: px(80) }), own: { space: { edge: px(90) } } }, ["tokens"], /^space\.edge: comes from the design system/],
    [
      "a name that the system has, marked as a deviation",
      { tokens: (t) => (t.space = { edge: px(80) }), own: { space: { edge: { ...px(90), $extensions: { "cc-visuals": { deviates: "Frames need more" } } } } } },
      ["tokens"],
      /^space\.edge: comes from the design system/,
    ],
    ["a name that the system has with a type nobody reads", { tokens: (t) => (t.odd = { $type: "border", $value: {} }), own: { odd: px(1) } }, ["tokens"], /^odd: comes from the design system/],
    ["a name that gives a CSS variable of the system", { tokens: (t) => (t.space = { edge: px(80) }), own: { "space-edge": px(90) } }, ["tokens"], /--space-edge/],
    ["a token below a token of the system", { tokens: (t) => (t.space = px(80)), own: { space: { edge: px(90) } } }, ["tokens"], /space\.edge/],
    ["a token file that is missing", { kit: (k) => (k.tokens = "nope.json") }, ["tokens"], /does not exist/],
    ["a world the system does not have", { kit: (k) => (k.worlds.noon = k.worlds.day) }, ["worlds.noon"], /design system/],
    ["a mode that does not exist", { kit: (k) => (k.worlds.day.bold.mode = "dim") }, ["worlds.day.bold.mode"], /light/],
    ["a mode that this world does not have", { system: (s) => ((s.worlds.day.modes = ["light"]), delete s.worlds.day.logos), tokens: (t) => delete t.role.day.dark }, ["worlds.day.bold.mode"], /light/],
    ["a part without a mode", { kit: (k) => delete k.worlds.day.graphic.mode }, ["worlds.day.graphic.mode"], /light/],
    ["a missing part", { kit: (k) => delete k.worlds.day.quiet }, ["worlds.day.quiet"], /quiet/],
    ["a single role that is no reference", { kit: (k) => (k.worlds.day.bold.accent = "#102030") }, ["worlds.day.bold.accent"], /must refer/],
    ["a role a template needs and nobody gives", { kit: (k) => delete k.worlds.day.document.band }, ["worlds.day.document.band"], /required/],
    ["a system that does not exist", { kit: (k) => (k.system = "../nope.json") }, ["system"], /does not exist/],
    ["a system without a path", { kit: (k) => (k.system = null) }, ["system"], /path/],
    ["a broken system", { system: (s) => ((s.version = ""), (s.defaultWorld = "nope")) }, ["system: version", "system: defaultWorld"], /required/],
    ["a broken system and a doubled field", { kit: (k) => (k.fonts = []), system: (s) => (s.version = "") }, ["fonts", "system: version"], /comes from/],
  ])
    test(label, async () => {
      const { kit, errors } = await loadTwin(changes);
      assert.equal(kit, null);
      assert.deepEqual(errors.map((e) => e.field), fields);
      assert.match(errors[0].message, message);
    });

  test("a system outside the project", async () => {
    const { project, kit } = twinOf("harbor");
    const { errors } = await loadKit(kit, kit);
    assert.deepEqual(errors.map((e) => [e.field, /outside the project/.test(e.message)]), [["system", true]]);
    assert.deepEqual((await loadKit(kit, project)).errors, []);
  });

  test("no wrong value stops the check, and each is named", async () => {
    const { project, kit: path } = twinOf("harbor", { own: { space: { edge: px(80) } } });
    const load = async () => {
      const { kit, errors } = await loadKit(path, project);
      return { loaded: kit, errors };
    };
    await tryWrongValuesIn(join(path, "kit.json"), (at) => ["system", "tokens", "worlds"].includes(at[0]), load);
  });
});

describe("what a kit takes from its design system", () => {
  test("each part shows the logo that fits its mode", async () => {
    const change = { system: (s) => (s.worlds.day.logos = { dark: { dark: "light" } }) };
    const { project, kit: path } = twinOf("harbor", change);
    const poster = join(path, "frames/poster.html");
    writeFileSync(poster, readFileSync(poster, "utf8").replace('data-logo="light"', 'data-logo="dark"'));
    const { kit, errors } = await loadKit(path, project);
    assert.deepEqual(errors, []);
    const logoIn = async (sample) => compose(kit, (await loadPiece(join(path, "samples", sample), kit)).piece).html.match(/data-logo="(\w+)" src="\/logo\/(\w+)/).slice(1);
    assert.deepEqual([await logoIn("poster"), await logoIn("sheet")], [["light", "light"], ["dark", "dark"]]);
    assert.deepEqual(kitForDocuments(kit).worldLogos.day, {});
    const dark = await valid({ ...change, kit: (k) => (k.worlds.day.document.mode = "dark") });
    assert.deepEqual(kitForDocuments(dark).worldLogos.day, { dark: "light" });
  });

  test("a sentence of the kit about a world wins over that of the system", async () => {
    const kit = await valid({ kit: (k) => (k.worlds.dusk.use = "Evening posts") });
    assert.equal(kit.worldUse.dusk, "Evening posts");
  });

  test("references in the kit lead to tokens of the system, also to its roles", async () => {
    const kit = await valid({ kit: (k) => ((k.worlds.day.bold.accent = "{role.day.light.accent}"), (k.palettes.categories = ["{role.dusk.light.accent}"])) });
    assert.equal(kit.worlds.day.bold.accent, kit.worlds.day.graphic.accent);
    assert.deepEqual(kit.palettes.categories, [kit.worlds.dusk.graphic.accent]);
  });

  test("tokens of the kit stand beside those of the system and may refer to them", async () => {
    const kit = await valid({ tokens: (t) => (t.space = { edge: px(80) }), own: { frame: { inset: px("{space.edge}"), gap: px(12), odd: { $type: "border", $value: {} } } } });
    for (const line of ["--color-mint: #7fe0b8;", "--space-edge: 80px;", "--frame-inset: 80px;", "--frame-gap: 12px;"]) assert.ok(kit.tokensCss.split("\n").includes(line), line);
    assert.deepEqual(kit.warnings.map((w) => [w.field, /frame\.odd/.test(w.detail)]), [["tokens", true]]);
  });

  test("a weak pair of the system is a warning and named once, a weak role of the kit where it stands", async () => {
    // The quiet part has a surface of its own, so its pair is another one.
    const fromSystem = await valid({ tokens: (t) => (t.role.day.light.muted.$value = "{color.haze}"), kit: (k) => ["quiet", "document"].forEach((part) => delete k.worlds.day[part].muted) });
    assert.deepEqual(fromSystem.warnings.map((w) => w.field), ["worlds.day.quiet.muted", "role.day.light.muted"]);
    const fromKit = await valid({ kit: (k) => (k.worlds.day.document.muted = "{color.haze}") });
    assert.deepEqual(fromKit.warnings.map((w) => w.field), ["worlds.day.document.muted"]);
  });
});

test("finished pieces record the version of the system, if there is one", async () => {
  const { project, kit: path } = twinOf("harbor");
  const { kit } = await loadKit(path, project);
  const { kit: original } = await loadKit(kitDir("harbor"), projectDir("harbor"));
  const manifest = (kit) => {
    const dir = tempDir();
    writeManifest(dir, { kit, piece: { form: "image", composition: "test" }, browser: { kind: "x", version: "1" }, files: [] });
    return JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  };
  assert.deepEqual([manifest(kit).kitVersion, manifest(kit).systemVersion], ["1.0.0", "3.2.0"]);
  assert.equal("systemVersion" in manifest(original), false);

  const graphics = join(project, "graphics");
  mkdirSync(graphics);
  writeFileSync(join(graphics, "steps.svg"), graphicFixture("harbor", "steps"));
  const { stderr } = await runCli(["graphic", join(graphics, "steps.svg"), "--kit", path, "--project", project]);
  const record = JSON.parse(readFileSync(join(graphics, "manifest.json"), "utf8")).graphics.steps;
  assert.deepEqual([record.kitVersion, record.systemVersion], ["1.0.0", "3.2.0"], stderr);
});
