import assert from "node:assert/strict";
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { test } from "node:test";
import { OPTIONAL, REQUIRED, WEBSITE } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/roles.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem, kitDir, pluginRoot, projectDir, runCli, systemFile, systemNames, systemProject, tempDir, tryWrongValuesIn } from "./helpers.mjs";

const load = (name) => loadSystem(systemFile(name), systemProject(name));
const INDEX = "design-system/design-system.json";
const OWN = "design-system/own.tokens.json";
const broken = (files) => {
  const { project, file } = copySystem("quarry", files);
  return loadSystem(file, project);
};

for (const name of systemNames)
  test(`${name} is valid`, async () => {
    const { system, errors } = await load(name);
    assert.deepEqual(errors, []);
    assert.equal(system.file, systemFile(name));
    assert.equal(system.dir, dirname(system.file));
    for (const modes of Object.values(system.roles)) for (const roles of Object.values(modes)) for (const role of [...REQUIRED, ...WEBSITE]) assert.match(roles[role], /^#[0-9a-f]{6}$/, role);
  });

test("a small system leaves out what it does not need", async () => {
  const { system } = await load("ferry");
  assert.deepEqual(system.worlds, { main: { use: undefined, modes: ["light"], logos: { light: {} } } });
  assert.deepEqual([system.logos, system.iconsDir, system.iconTags, system.fallbackFonts, system.sources, system.precedence], [{}, undefined, null, [], {}, []]);
  assert.deepEqual(Object.keys(system.roles.main.light).filter((role) => OPTIONAL.includes(role)), []);
});

test("a large system comes with everything", async () => {
  const { system } = await load("quarry");
  assert.deepEqual([system.version, system.defaultWorld, system.root], ["2.1.0", "stone", systemProject("quarry")]);
  assert.equal(system.tokens.get("radius.box").css, "4px");
  assert.equal(system.tokens.get("shadow.box").css, "0px 2px 6px 0px #00000033");
  assert.equal(system.tokens.get("color.granite").deprecated, true);
  assert.equal(system.tokens.get("print.lagoon").refersTo, "color.lagoon");
  assert.match(system.tokensCss, /^--duration-quick: 150ms;$/m);
  assert.equal(system.roles.stone.dark.accent, system.tokens.get("color.glow").css);
  assert.deepEqual(system.worlds.water, { use: "Lakes in old quarries", modes: ["light", "dark"], logos: { light: {}, dark: { main: "main-light" } } });
  assert.deepEqual([system.logos.main.alt, system.logos.main.ground, isAbsolute(system.logos.main.file)], ["Quarry", "light", true]);
  assert.deepEqual(system.fonts.map((font) => [font.family, font.use, Boolean(font.file)]), [["Space Grotesk", ["website", "documents"], true], ["Space Grotesk", ["website", "documents"], true], ["Noto Sans CJK JP", ["documents"], false]]);
  assert.deepEqual([system.fallbackFonts, system.iconTags.anchor], [["Noto Sans CJK JP"], ["ship", "port"]]);
  assert.deepEqual([system.sources.original.copy, system.precedence], [true, ["chart", "original", "own"]]);
});

for (const name of systemNames)
  test(`no wrong value in the index of ${name} stops the check, and each is named`, () => {
    const { project, file } = copySystem(name);
    return tryWrongValuesIn(file, () => true, async () => {
      const { system, errors } = await loadSystem(file, project);
      return { loaded: system, errors };
    });
  });

for (const [label, change, field] of [
  ["schema of another version", (s) => (s.schema = 2), "schema"],
  ["no version", (s) => delete s.version, "version"],
  ["no rules", (s) => (s.rules = []), "rules"],
  ["rules that do not exist", (s) => (s.rules[0] = "nope.md"), "rules[0]"],
  ["no token file", (s) => (s.tokens = []), "tokens"],
  ["a token file that does not exist", (s) => (s.tokens[1].file = "nope.json"), "tokens[1].file"],
  ["a token file from an unknown source", (s) => (s.tokens[1].source = "nope"), "tokens[1].source"],
  ["a source named like a built-in property", (s) => (s.tokens[1].source = "constructor"), "tokens[1].source"],
  ["a token file whose source is a list", (s) => (s.tokens[1].source = ["own"]), "tokens[1].source"],
  ["a default world in a list", (s) => (s.defaultWorld = ["stone"]), "defaultWorld"],
  ["a world logo in a list", (s) => (s.worlds.stone.logos.dark.main = ["main-light"]), "worlds.stone.logos.dark.main"],
  ["a source without a description", (s) => delete s.sources.chart.what, "sources.chart.what"],
  ["a source whose age is no text", (s) => (s.sources.chart.asOf = 2025), "sources.chart.asOf"],
  ["a source whose copy is no yes or no", (s) => (s.sources.chart.copy = "yes"), "sources.chart.copy"],
  ["a precedence with an unknown source", (s) => (s.precedence[1] = "nope"), "precedence[1]"],
  ["a font without a licence note", (s) => delete s.fonts[0].license, "fonts[0].license"],
  ["a font whose use is no list", (s) => (s.fonts[1].use = "website"), "fonts[1].use"],
  ["a fallback font that is not in the system", (s) => (s.fallbackFonts = ["Nope"]), "fallbackFonts[0]"],
  ["a file outside the project", (s) => (s.logos.main.file = "/etc/hostname.svg"), "logos.main.file"],
  ["a logo on an unknown ground", (s) => (s.logos.main.ground = "blue"), "logos.main.ground"],
  ["icons without a folder", (s) => delete s.icons.dir, "icons.dir"],
  ["no mode", (s) => (s.worlds.stone.modes = []), "worlds.stone.modes"],
  ["an unknown mode", (s) => (s.worlds.stone.modes = ["light", "dark", "dim"]), "worlds.stone.modes"],
  ["a mode twice", (s) => (s.worlds.stone.modes = ["light", "dark", "dark"]), "worlds.stone.modes"],
  ["a use that is no text", (s) => (s.worlds.stone.use = 5), "worlds.stone.use"],
  ["logos for a mode the world does not have", (s) => (s.worlds.stone.logos.dim = {}), "worlds.stone.logos.dim"],
  ["a world logo that does not exist", (s) => (s.worlds.stone.logos.dark.main = "nope"), "worlds.stone.logos.dark.main"],
  ["an unknown default world", (s) => (s.defaultWorld = "nope"), "defaultWorld"],
  ["a world without roles", (s) => (s.worlds.sky = { modes: ["light"] }), "role.sky.light"],
  ["a world named like a built-in property", (s) => (s.worlds.constructor = { modes: ["light"] }), "role.constructor.light"],
])
  test(`index: ${label}`, async () => {
    const { system, errors } = await broken({ [INDEX]: change });
    assert.equal(system, null);
    assert.deepEqual(errors.map((e) => e.field), [field]);
  });

const stone = (t) => t.role.stone;
for (const [label, change, field, message = /./] of [
  ["a color instead of a reference", (t) => (stone(t).light.text = { $value: "#111111" }), "role.stone.light.text", /refer/],
  ["a missing role", (t) => delete stone(t).dark.muted, "role.stone.dark.muted", /required/],
  ["a role that is no color", (t) => (stone(t).light.text = { $type: "dimension", $value: "{space.s}" }), "role.stone.light.text", /color/],
  ["a role of an unknown type", (t) => (stone(t).light.text = { $type: "gradient", $value: "{space.s}" }), "role.stone.light.text", /required/],
  ["a mode without roles", (t) => delete stone(t).dark, "role.stone.dark"],
  ["roles for a world the index does not have", (t) => (t.role.sky = { light: { text: { $value: "{color.amber}" } } }), "role.sky.light.text"],
  ["roles for a mode the world does not have", (t) => (stone(t).dim = { text: { $value: "{color.amber}" } }), "role.stone.dim.text"],
  ["a role in the wrong place", (t) => (t.role.text = { $value: "{color.amber}" }), "role.text"],
  ["a ground that lets something through", (t) => (stone(t).light.surface.$value = "{color.shade}"), "role.stone.light.surface", /transparent/],
  ["a reference to nothing", (t) => (stone(t).light.text.$value = "{color.nope}"), "tokens", /role\.stone\.light\.text.*color\.nope/],
  ["two names that give the same CSS variable", (t) => (t.color["slate-500"] = { $value: "{color.amber}" }), "tokens", /color\.slate\.500.*color\.slate-500.*--color-slate-500/],
  ["steps below a base color", (t) => (t.color.amber.pale = { $value: "{color.glow}" }), "tokens", /color\.amber.*color\.amber\.pale/],
  ["a token that the original has as well", (t) => delete t.radius.box.$extensions, "tokens", /radius\.box.*original\.tokens\.json.*own\.tokens\.json/],
])
  test(`tokens: ${label}`, async () => {
    const { errors } = await broken({ [OWN]: change });
    assert.deepEqual(errors.map((e) => e.field), [field]);
    assert.match(errors[0].message, message);
  });

test("transparency in the hex value of a color is named, there and in the role that uses it", async () => {
  const { system, errors } = await broken({ [OWN]: (t) => ((t.color.ghost = { $value: { colorSpace: "srgb", components: [0, 0, 0], hex: "#00000010" } }), (stone(t).light.text.$value = "{color.ghost}")) });
  assert.equal(system, null);
  assert.deepEqual(errors.map((e) => [e.field, e.message.split(":")[0]]), [["tokens", "color.ghost"], ["tokens", "role.stone.light.text"]]);
});

test("a system may have more roles than the plugin knows", async () => {
  const { system, errors } = await broken({ [OWN]: (t) => (stone(t).light.band = { $value: "{color.amber}" }) });
  assert.deepEqual(errors, []);
  assert.equal(system.roles.stone.light.band, "#e39a2d");
});

test("a surface whose opacity is written out is no transparent one", async () => {
  const { errors } = await broken({ [OWN]: (t) => ((t.color.chalk = { $value: "#ffffffff" }), (stone(t).light.surface.$value = "{color.chalk}")) });
  assert.deepEqual(errors, []);
});

test("token types that nobody reads are listed", async () => {
  const { system } = await broken({ [OWN]: (t) => (t.sky = { $type: "gradient", $value: [] }) });
  assert.deepEqual(system.warnings.map((w) => w.field), ["tokens"]);
  assert.match(system.warnings[0].detail, /sky/);
});

test("tokens in a form of the standard that is not read are listed", async () => {
  const { project, file } = copySystem("quarry", { "brand/original.tokens.json": (t) => ((t.color.copy = { $ref: "#/color/white" }), (t.space.$extends = "{radius}")) });
  const { code, json } = await runCli(["validate", "--system", file, "--project", project]);
  assert.equal(code, 0);
  assert.equal(json.warnings.length, 1);
  assert.match(json.warnings[0].detail, /color\.copy \(\$ref\).*space \(\$extends\)/);
});

test("all errors are reported at once", async () => {
  const { errors } = await broken({ [INDEX]: (s) => delete s.version, [OWN]: (t) => delete stone(t).light.text });
  assert.deepEqual(errors.map((e) => e.field), ["version", "role.stone.light.text"]);
});

test("an index that cannot be used is a clear error", async () => {
  const { project, file } = copySystem("ferry");
  const other = join(project, "other.json");
  const outcome = async (path) => (await loadSystem(path, project)).errors.map((e) => e.field);
  assert.deepEqual(await outcome(other), ["design-system.json"]);
  assert.deepEqual(await outcome(dirname(file)), ["design-system.json"]);
  for (const text of ["{", "[]", "null"]) {
    writeFileSync(other, text);
    assert.deepEqual(await outcome(other), ["design-system.json"], text);
  }
  for (const text of ["{", "[]", "5"]) {
    writeFileSync(join(project, "design-system/system.tokens.json"), text);
    assert.deepEqual(await outcome(file), ["tokens[0].file"], text);
  }
});

test("a system outside the project is refused, also behind a link", async () => {
  const { project, file } = copySystem("ferry");
  const elsewhere = tempDir();
  assert.match((await loadSystem(file, elsewhere)).errors[0].message, /outside the project/);
  symlinkSync(join(project, "design-system"), join(elsewhere, "design-system"));
  assert.match((await loadSystem(systemFile("ferry", elsewhere), elsewhere)).errors[0].message, /outside the project/);
});

test("validate answers for a system, without a browser", async () => {
  const good = await runCli(["validate", "--system", systemFile("quarry"), "--project", systemProject("quarry")]);
  assert.equal(good.code, 0);
  assert.deepEqual(Object.keys(good.json), ["errors", "warnings", "version", "worlds", "roles"]);
  assert.deepEqual([good.json.version, good.json.worlds.water.modes, good.json.roles.stone.light.brand], ["2.1.0", ["light", "dark"], "#e39a2d"]);
  const { project, file } = copySystem("ferry", { [INDEX]: (s) => delete s.worlds });
  const bad = await runCli(["validate", "--system", file, "--project", project]);
  assert.equal(bad.code, 1);
  assert.ok(bad.json.errors.some((e) => e.field === "worlds"));
});

test("validate takes either a kit or a system", async () => {
  for (const args of [[], ["--kit", kitDir("harbor"), "--system", systemFile("ferry"), "--project", projectDir("harbor")]]) {
    const { code, stderr } = await runCli(["validate", ...args]);
    assert.equal(code, 2);
    assert.match(stderr, /--kit.*--system/);
  }
});

const format = () => readFileSync(join(pluginRoot, "skills/_shared/design-system-format.md"), "utf8");

test("the example of the format is a valid system", async () => {
  const project = tempDir();
  const files = [...format().matchAll(/^`(design-system\/[\w./-]+)`:\n\n```\w+\n([\s\S]*?)^```$/gm)];
  assert.ok(files.length >= 2);
  const put = (path, data) => (mkdirSync(dirname(join(project, path)), { recursive: true }), writeFileSync(join(project, path), data));
  for (const [, path, text] of files) put(path, text);
  const index = JSON.parse(files.find(([, path]) => path.endsWith("design-system.json"))[2]);
  for (const { file } of [...index.fonts, ...Object.values(index.logos)]) put(`design-system/${file}`, "stand-in");
  for (const file of index.rules) put(`design-system/${file}`, "# Rules\n");
  mkdirSync(join(project, "design-system", index.icons.dir), { recursive: true });
  const { system, errors } = await loadSystem(systemFile("example", project), project);
  assert.deepEqual(errors, []);
  assert.deepEqual(system.warnings, []);
});

test("the format explains every role, token group and field of the index", () => {
  const text = format();
  for (const role of [...REQUIRED, ...WEBSITE, ...OPTIONAL, "<state>-area", "<state>-line", "<state>-text"]) assert.ok(text.includes(`\`${role}\``), role);
  for (const group of ["color.<name>", "role.<world>.<mode>.<role>", "font.<use>", "size.web.<level>.phone", "weight", "leading", "tracking", "measure", "space", "radius", "shadow", "duration", "easing", "chart", "status.<state>.<mode>.<part>", "print.<name>"]) assert.ok(text.includes(`\`${group}`), group);
  for (const field of Object.keys(JSON.parse(readFileSync(systemFile("quarry"), "utf8")))) assert.ok(text.includes(`\`${field}\``), field);
  for (const name of ["color-<role>", "palette-<name>", "chart-<name>", "status-<state>-<part>", "font-<use>", "size-<level>", "measure-<use>"]) assert.ok(text.includes(`\`--${name}\``), name);
  for (const name of ["OFL", "UFL", "LICENSE", "COPYING", "FONT-LICENSE"]) assert.ok(text.includes(`\`${name}\``), name);
  for (const section of ["Basis", "Color", "Type", "Signature shapes", "Loudness", "Occasions", "Logo", "Icons", "Images", "Words in designs", "Outputs", "Do and don't", "Decisions", "Open points"]) assert.match(text, new RegExp(`^\\| ${section} `, "m"), section);
});
