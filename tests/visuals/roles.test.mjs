import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, toHex } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/color.mjs";
import { OPTIONAL, REQUIRED, WEBSITE, weakPairs } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/roles.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem, systemFile, systemNames, systemProject } from "./helpers.mjs";

const [black, white, pale] = ["#000000", "#ffffff", "#eeeeee"];
const strong = { surface: white, field: white, text: black, muted: black, accent: black, "on-accent": white, line: black };
const weak = (roles) => weakPairs({ ...strong, ...roles }).map(({ front, back, needed }) => `${front} on ${back} ${needed}`);

test("the names of the roles", () => {
  assert.deepEqual(REQUIRED, ["surface", "field", "text", "muted", "accent", "on-accent", "line"]);
  assert.deepEqual(WEBSITE, ["link", "link-visited", "focus"]);
  assert.deepEqual(OPTIONAL, ["raised", "brand", "on-brand", "line-soft", "accent-hover", "code-field", "code-text"]);
});

for (const name of systemNames)
  test(`${name} has no weak pair`, async () => {
    const { system, errors } = await loadSystem(systemFile(name), systemProject(name));
    assert.deepEqual([errors, system.warnings], [[], []]);
  });

for (const [label, roles, expected] of [
  ["roles that a system leaves out", {}, []],
  ["text on every ground", { raised: white, text: pale }, ["text on surface 4.5", "text on field 4.5", "text on raised 4.5"]],
  ["links", { link: pale, "link-visited": pale }, ["link on surface 4.5", "link on field 4.5", "link-visited on surface 4.5", "link-visited on field 4.5"]],
  ["text on the accent, also under the pointer", { "accent-hover": pale }, ["on-accent on accent-hover 4.5"]],
  ["text on the brand color", { brand: pale, "on-brand": white }, ["on-brand on brand 4.5"]],
  ["shapes, which need less", { line: "#8c8c8c", focus: pale }, ["focus on surface 3", "focus on field 3"]],
  ["code on its ground", { "code-field": pale, "code-text": white }, ["code-text on code-field 4.5"]],
  ["readable code", { "code-field": pale, "code-text": black }, []],
  ["code without a ground of its own", { "code-text": white }, []],
  ["the text of a state on its area", { "error-area": pale, "error-text": white, "all-good-area": pale, "all-good-text": white }, ["error-text on error-area 4.5", "all-good-text on all-good-area 4.5"]],
  ["readable text of a state", { "error-area": pale, "error-text": black }, []],
  ["a state without a text or without an area", { "error-area": pale, "good-text": white }, []],
  ["a quiet divider", { "line-soft": pale }, []],
  ["only the ground that is too close", { field: "#333333" }, ["text on field 4.5", "muted on field 4.5", "accent on field 4.5", "line on field 3"]],
])
  test(`pairs: ${label}`, () => assert.deepEqual(weak(roles), expected));

test("a translucent color counts as it is seen on its ground", () => {
  const [half] = weakPairs({ ...strong, muted: "#00000080" });
  assert.deepEqual([half.front, half.back], ["muted", "surface"]);
  assert.ok(Math.abs(half.ratio - contrast("#7f7f7f", white)) < 0.01, String(half.ratio));
  // Half black on white is a middle gray, and half black text on that is seen as a darker one.
  const field = weakPairs({ ...strong, field: "#00000080", text: "#00000080" }).find((pair) => pair.front === "text" && pair.back === "field");
  assert.ok(Math.abs(field.ratio - contrast("#404040", "#7f7f7f")) < 0.05, String(field.ratio));
});

test("a color that cannot be calculated is weak, not fine", () => assert.ok(weak({ text: "#NaNNaNNaN" }).includes("text on surface 4.5")));

const quarry = async (change) => {
  const { project, file } = copySystem("quarry", { "design-system/own.tokens.json": change });
  return loadSystem(file, project);
};

test("a brand color as accent gives warnings with the contrast", async () => {
  const { system, errors } = await quarry((t) => (t.role.stone.light.accent.$value = "{role.stone.light.brand}"));
  assert.deepEqual(errors, []);
  const { accent, surface } = system.roles.stone.light;
  const found = weakPairs(system.roles.stone.light).find((pair) => pair.front === "accent" && pair.back === "surface");
  assert.ok(Math.abs(found.ratio - contrast(accent, surface)) < 0.001 && Math.abs(found.ratio - 2.35) < 0.01);
  const warning = system.warnings.find((w) => w.field === "role.stone.light.accent");
  assert.match(warning.detail, /accent on surface.* 2\.3\d?:1.*4\.5:1/);
  assert.ok(system.warnings.every((w) => w.field.startsWith("role.stone.light.")));
});

test("a color from OKLCH that sRGB cannot show gives a number", async () => {
  const vivid = [0.85, 0.4, 150];
  const { system, errors } = await quarry((t) => {
    t.color.vivid = { $value: { colorSpace: "oklch", components: vivid, alpha: 0.5 } };
    t.role.water.light.link.$value = "{color.vivid}";
  });
  assert.deepEqual(errors, []);
  assert.equal(system.roles.water.light.link, `${toHex("oklch", vivid)}80`);
  const pairs = weakPairs(system.roles.water.light);
  assert.deepEqual(pairs.map((pair) => pair.back), ["surface", "field"]);
  assert.ok(pairs.every(({ ratio }) => ratio >= 1 && ratio < 4.5));
});

test("the text of a state in the tokens is checked on its area, in the modes that a world has", async () => {
  const { system, errors } = await quarry((t) => {
    const color = (hex, alpha) => ({ $value: { colorSpace: "srgb", components: [0, 0, 0], hex, ...(alpha !== undefined && { alpha }) } });
    t.status.fine = { light: { area: color(pale), text: color(black) } };
    t.status.weak = { light: { area: color(pale), text: color(white) }, dark: { area: color(black), text: color(white), line: color(black) }, sepia: { area: color(white), text: color(white) } };
    t.status.half = { dark: { area: color(white, 0), text: color(black) } }; // Seen on the dark surface.
    t.status.alone = { light: { text: color(white) } };
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(system.warnings.map((w) => w.field), ["status.weak.light.text", "status.half.dark.text"]); // Once, not for each world.
  assert.match(system.warnings[0].detail, /1\.1\d?:1.*4\.5:1/);
});
