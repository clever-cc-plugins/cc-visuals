import assert from "node:assert/strict";
import { test } from "node:test";
import { compose } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/compose.mjs";
import { graphicColors } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit-graphics.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { loadPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/piece.mjs";
import { brokenKit, changeKit, copyProject, kitDir, kitNames, makePiece, projectDir, runCli, stripNewFields } from "./helpers.mjs";

const load = (name) => loadKit(kitDir(name), projectDir(name));

test("units become px as shown", async () => {
  const { kit } = await load("orchard");
  const { page } = kit.graphics.placements;
  assert.ok(Math.abs(page.shownAt - 604.72) < 0.01);
  assert.ok(Math.abs(page.minType - 9.333) < 0.001);
  assert.deepEqual([page.kind, page.width], ["document", 1200]);
});

test("palette names and roles share one list", async () => {
  const { kit } = await load("harbor");
  const colors = graphicColors(kit, "day");
  for (const name of ["surface", "field", "category-1", "status-good-area"]) assert.match(colors[name], /^#[0-9a-f]{6}$/);
  assert.match(graphicColors((await load("orchard")).kit, "summer")["step-3"], /^#[0-9a-f]{6}$/);
});

test("a role of the world replaces the palette color of the same name", async () => {
  const { kit } = await brokenKit("harbor", (k) => (k.worlds.day.graphic["category-1"] = "{color.charcoal}"));
  assert.equal(graphicColors(kit, "day")["category-1"], "#14211d");
  assert.notEqual(graphicColors(kit, "dusk")["category-1"], "#14211d");
});

test("the header knows its height, a kit with captions has none", async () => {
  assert.equal((await load("harbor")).kit.graphics.header.height, 180);
  assert.equal((await load("orchard")).kit.graphics.header, null);
});

test("worlds say when they apply and which logo they use", async () => {
  const { kit } = await load("harbor");
  assert.match(kit.worldUse.dusk, /\w/);
  const inEveryPart = (logos) => ({ bold: logos, quiet: logos, graphic: logos, document: logos });
  assert.deepEqual(kit.worldLogos, { day: inEveryPart({}), dusk: inEveryPart({ light: "dark" }) });
  assert.deepEqual(kit.iconTags.anchor, ["ship", "port"]);
});

test("a v0.1.0 kit still loads", async () => {
  const { kit, errors } = await brokenKit("harbor", stripNewFields);
  assert.deepEqual(errors, []);
  assert.equal(kit.graphics, null);
  assert.deepEqual([kit.fallbackFonts, kit.iconTags], [[], null]);
});

for (const name of kitNames)
  test(`${name}: a post made with a v0.1.0 kit is the same`, async () => {
    const { project, kitPath, dir } = makePiece(name);
    const composed = async () => {
      const { kit } = await loadKit(kitPath, project);
      const { html, files } = compose(kit, (await loadPiece(dir, kit)).piece);
      return { html, files };
    };
    const now = await composed();
    changeKit(kitPath, { json: stripNewFields });
    assert.deepEqual(await composed(), now);
  });

test("a kit may have graphics without frames", async () => {
  const { kit, errors } = await brokenKit("harbor", (k) => {
    for (const field of ["frames", "margin"]) delete k[field];
    for (const world of Object.values(k.worlds)) for (const role of ["bold", "quiet"]) delete world[role];
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(kit.frames, {});
});

test("an installed font has no file", async () => {
  const { kit, errors } = await brokenKit("harbor", (k) => k.fonts.push({ family: "Some Font", installed: true, weight: "400", style: "normal", license: "commercial" }));
  assert.deepEqual(errors, []);
  assert.equal(kit.fonts.at(-1).file, undefined);
});

const web = (k) => k.graphics.placements.web;
for (const [label, mutate, field, files] of [
  [
    "neither frames, graphics nor documents",
    (k) => {
      for (const part of ["frames", "graphics", "documents"]) delete k[part];
    },
    "frames",
  ],
  ["graphics without content", (k) => (k.graphics = null), "graphics"],
  ["placement without content", (k) => (k.graphics.placements.web = null), "graphics.placements.web"],
  ["palettes that are no group", (k) => (k.palettes = 5), "palettes"],
  ["fallback fonts that are no list", (k) => (k.fallbackFonts = "Space Grotesk"), "fallbackFonts"],
  ["no placement", (k) => (k.graphics.placements = {}), "graphics.placements"],
  ["unknown unit", (k) => (web(k).shownAt = "11em"), "graphics.placements.web.shownAt"],
  ["number without a unit", (k) => (web(k).minType = 14), "graphics.placements.web.minType"],
  ["unknown kind of placement", (k) => (web(k).kind = "tv"), "graphics.placements.web.kind"],
  ["placement without a width", (k) => delete web(k).width, "graphics.placements.web.width"],
  ["font that is not in the kit", (k) => (k.graphics.font = "Nope"), "graphics.font"],
  ["unknown place for the title", (k) => (k.graphics.title = "above"), "graphics.title"],
  ["title inside without a header", (k) => delete k.graphics.header, "graphics.header"],
  ["header without a title", () => {}, "graphics.header", { "frames/graphic-header.svg": (s) => s.replace('data-slot="title"', "") }],
  ["header with a color value", () => {}, "graphics.header", { "frames/graphic-header.svg": (s) => s.replace('data-fill="accent"', 'fill="#ff0000"') }],
  ["header without a size", () => {}, "graphics.header", { "frames/graphic-header.svg": (s) => s.replace(/viewBox="[^"]*"/, "") }],
  ["negative margin", (k) => (k.graphics.margin = -1), "graphics.margin"],
  ["unknown corner", (k) => (k.graphics.corners = ["big"]), "graphics.corners"],
  ["unknown connectors", (k) => (k.graphics.connectors = "wavy"), "graphics.connectors"],
  ["world without roles for graphics", (k) => delete k.worlds.day.graphic, "worlds.day.graphic"],
  ["missing role for graphics", (k) => delete k.worlds.day.graphic.field, "worlds.day.graphic.field"],
  ["palette entry that is no token", (k) => (k.palettes.categories[0] = "{color.nope}"), "palettes.categories[0]"],
  ["status without a line", (k) => delete k.palettes.status.good.line, "palettes.status.good.line"],
  ["fallback font that is not in the kit", (k) => (k.fallbackFonts = ["Nope"]), "fallbackFonts[0]"],
  ["world logo that does not exist", (k) => (k.worlds.dusk.logos.light = "nope"), "worlds.dusk.logos.light"],
  ["replaced logo that does not exist", (k) => (k.worlds.dusk.logos = { nope: "dark" }), "worlds.dusk.logos.nope"],
  ["missing file with icon tags", (k) => (k.icons.tags = "nope.json"), "icons.tags"],
  ["icon tags in the wrong form", () => {}, "icons.tags", { "../brand/icon-tags.json": () => '{"anchor":"ship"}' }],
  ["font with a file that is also installed", (k) => (k.fonts[0].installed = true), "fonts[0]"],
])
  test(label, async () => assert.deepEqual((await brokenKit("harbor", mutate, files)).errors.map((e) => e.field), [field]));

for (const name of kitNames) test(`${name} has no color warnings`, async () => assert.deepEqual((await load(name)).kit.warnings, []));

for (const [label, mutate, field] of [
  ["weak text in a graphic", (k) => (k.worlds.dusk.graphic.muted = "{color.haze}"), "worlds.dusk.graphic.muted"],
  ["weak text in a frame", (k) => (k.worlds.dusk.bold.muted = "{color.mint}"), "worlds.dusk.bold.muted"],
  ["weak text on the soft area", (k) => (k.worlds.day.graphic.field = "{color.slate}"), "worlds.day.graphic.field"],
  ["weak text on the accent", (k) => (k.worlds.day.graphic["on-accent"] = "{color.slate}"), "worlds.day.graphic.on-accent"],
  ["weak line", (k) => (k.worlds.day.graphic.line = "{color.haze}"), "worlds.day.graphic.line"],
  ["weak status text", (k) => (k.palettes.status.bad.text = "{color.blush}"), "palettes.status.bad.text"],
  ["categories that look alike without green cones", (k) => (k.palettes.categories = ["{color.rust}", "{color.ochre}"]), "palettes.categories[1]"],
])
  test(`warns: ${label}`, async () => {
    const { kit, errors } = await brokenKit("harbor", mutate);
    assert.deepEqual(errors, []);
    assert.deepEqual(kit.warnings.map((w) => w.field), [field]);
    assert.ok(kit.warnings[0].detail);
  });

test("a color with transparency is judged as it is seen", async () => {
  const clear = { "kit.tokens.json": (s) => s.replace('"mint"', '"ghost": { "$value": { "colorSpace": "srgb", "components": [0, 0, 0], "alpha": 0.1 } }, "mint"') };
  const { kit, errors } = await brokenKit("harbor", (k) => (k.worlds.day.graphic.muted = "{color.ghost}"), clear);
  assert.deepEqual(errors, []);
  assert.deepEqual(kit.warnings.map((w) => w.field), ["worlds.day.graphic.muted"]);
});

test("validate reports warnings and the look of graphics", async () => {
  const { project, kit } = copyProject("harbor");
  changeKit(kit, { json: (k) => (k.worlds.dusk.graphic.muted = "{color.haze}") });
  const { code, json: output } = await runCli(["validate", "--kit", kit, "--project", project]);
  assert.equal(code, 0);
  assert.deepEqual(output.warnings.map((w) => w.field), ["worlds.dusk.graphic.muted", "documents.templates.leaflet"]);
  assert.deepEqual(output.graphics, { font: "Space Grotesk", placements: { web: { kind: "website", width: 1200, minType: 15.3 } }, title: "inside", headerHeight: 180, margin: 40, corners: [0, "round"], connectors: "right-angled" });
  assert.deepEqual(output.worlds.map((w) => w.name), ["day", "dusk"]);
  assert.ok(output.worlds[1].use && output.worlds[1].colors.includes("category-1"));
});
