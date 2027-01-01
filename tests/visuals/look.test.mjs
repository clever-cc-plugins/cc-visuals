import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { compareLook, lookOf } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/look.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { changeKit, copyProject, copySystem, kitDir, projectDir, systemFile, systemProject, twinOf } from "./helpers.mjs";

const sha = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const kitLook = async (kitPath, project) => {
  const { kit, errors } = await loadKit(kitPath, project);
  assert.deepEqual(errors, []);
  return lookOf(kit);
};
const systemLook = async (file, project) => {
  const { system, errors } = await loadSystem(file, project);
  assert.deepEqual(errors, []);
  return lookOf(system);
};
const harbor = () => kitLook(kitDir("harbor"), projectDir("harbor"));
const reversed = (object) => Object.fromEntries(Object.entries(object).reverse());

describe("the look of a kit", () => {
  test("holds the colors of roles and palettes, and what the font and logo files hold", async () => {
    const look = await harbor();
    const brand = join(projectDir("harbor"), "brand");
    assert.equal(look["worlds.day.bold.accent"], "#7fe0b8");
    assert.equal(look["worlds.dusk.document.mark"], "#17463a");
    assert.equal(look["palettes.categories[1]"], "#9a6b00");
    assert.equal(look["palettes.status.bad.area"], "#f8dfd6");
    assert.equal(look["fonts.Space Grotesk 700 normal"], sha(join(brand, "space-grotesk-latin-700-normal.woff2")));
    assert.equal(look["logos.dark"], sha(join(brand, "logo-dark.svg")));
    assert.ok(Object.values(look).every((value) => typeof value === "string"));
  });

  test("is the same in another folder and with fonts and logos in another order", async () => {
    const { project, kit } = copyProject("harbor", "elsewhere");
    changeKit(kit, {
      json: (k) => {
        k.fonts.reverse();
        k.logos = reversed(k.logos);
      },
    });
    assert.deepEqual(await kitLook(kit, project), await harbor());
  });

  test("notices each of several files for one weight, in any order", async () => {
    const { project, kit } = copyProject("harbor");
    const second = join(project, "brand/second.woff2");
    copyFileSync(join(project, "brand/space-grotesk-latin-700-normal.woff2"), second);
    changeKit(kit, { json: (k) => k.fonts.push({ ...k.fonts[0], file: "../brand/second.woff2" }) });
    const before = await kitLook(kit, project);
    changeKit(kit, { json: (k) => k.fonts.reverse() });
    assert.deepEqual(await kitLook(kit, project), before);
    appendFileSync(second, "x");
    assert.deepEqual(compareLook(before, await kitLook(kit, project)).map((f) => f.text), ["fonts.Space Grotesk 400 normal"]);
  });

  test("holds every token, because a frame may use any of them", async () => {
    const { project, kit } = copyProject("harbor");
    const tokens = join(kit, "kit.tokens.json");
    const write = (value) => writeFileSync(tokens, JSON.stringify({ ...JSON.parse(readFileSync(tokens, "utf8")), role: { gap: { $type: "dimension", $value: { value, unit: "px" } } } }));
    write(8);
    const before = await kitLook(kit, project);
    assert.equal(before["tokens.color.brick"], "#7a2e13");
    write(9);
    assert.deepEqual(compareLook(before, await kitLook(kit, project)).map((f) => [f.text, f.detail]), [["tokens.role.gap", "Approved: 8px. Now: 9px."]]);
  });

  test("holds the tokens of its design system, also a role that no part of the kit shows", async () => {
    const shadow = (color) => ({ $type: "shadow", $value: { offsetX: { value: 0, unit: "px" }, offsetY: { value: 2, unit: "px" }, blur: { value: 4, unit: "px" }, spread: { value: 0, unit: "px" }, color } });
    const onlyLight = (k) => Object.values(k.worlds).forEach((world) => (world.bold = { mode: "light" }));
    const lookWith = async (accent, color) => {
      const made = twinOf("harbor", {
        kit: onlyLight,
        tokens: (t) => {
          t.shadow = { card: shadow(color) };
          t.role.day.dark.accent.$value = accent;
        },
        own: { gap: { $type: "dimension", $value: { value: 8, unit: "px" } } },
      });
      return kitLook(made.kit, made.project);
    };
    const before = await lookWith("{color.mint}", "#000000");
    assert.equal(before["tokens.gap"], "8px");
    const changes = compareLook(before, await lookWith("{color.white}", "#000001"));
    assert.deepEqual(changes.map((f) => f.text).sort(), ["tokens.role.day.dark.accent", "tokens.shadow.card"]);
  });

  test("notices which logo each part shows, and the order of the replacement fonts", async () => {
    const { project, kit } = copyProject("harbor");
    const change = async (json) => {
      const before = await kitLook(kit, project);
      changeKit(kit, { json });
      return compareLook(before, await kitLook(kit, project)).map((f) => `${f.text}: ${f.detail}`);
    };
    const parts = ["bold", "document", "graphic", "quiet"];
    assert.deepEqual((await change((k) => (k.worlds.day.logos = { dark: "light" }))).sort(), parts.map((part) => `worldLogos.day.${part}.dark: Approved: not there. Now: light.`));
    assert.deepEqual(await change((k) => (k.worlds.day.logos.light = "light")), []); // The logo itself is no replacement.
    await change((k) => k.fonts.push({ family: "Second", installed: true, weight: "400", style: "normal", license: "OFL-1.1" }));
    assert.deepEqual(await change((k) => (k.fallbackFonts = ["Space Grotesk", "Second"])), ["fallbackFonts: Approved: not there. Now: Space Grotesk, Second."]);
    assert.deepEqual(await change((k) => k.fallbackFonts.reverse()), ["fallbackFonts: Approved: Space Grotesk, Second. Now: Second, Space Grotesk."]);
    const withoutQuiet = await change((k) => delete k.frames.sheet);
    assert.ok(withoutQuiet.includes("worldLogos.day.quiet.dark: Approved: light. Now: not there."));
  });

  test("reads the line endings of an SVG logo as one, and other files byte by byte", async () => {
    const { project, kit } = copyProject("harbor");
    const [svg, png] = ["brand/logo-dark.svg", "brand/logo.png"].map((file) => join(project, file));
    changeKit(kit, { json: (k) => (k.logos.picture = { file: "../brand/logo.png", alt: "Harbor" }) });
    const write = (ending) => [svg, png].forEach((file) => writeFileSync(file, ["<svg>", "é", "</svg>"].join(ending)));
    write("\n");
    const before = await kitLook(kit, project);
    write("\r\n");
    assert.deepEqual(compareLook(before, await kitLook(kit, project)).map((f) => f.text), ["logos.picture"]);
  });

  test("follows a change in the design system of the kit", async () => {
    const made = twinOf("harbor");
    const before = await kitLook(made.kit, made.project);
    const file = join(made.project, "design-system/system.tokens.json");
    writeFileSync(file, readFileSync(file, "utf8").replace("#7fe0b8", "#7fe0b9"));
    const changes = compareLook(before, await kitLook(made.kit, made.project));
    assert.ok(changes.some((f) => f.text === "worlds.day.bold.accent" && f.detail === "Approved: #7fe0b8. Now: #7fe0b9."));
  });
});

describe("the look of a design system", () => {
  test("holds its roles, all other tokens, fonts and logos", async () => {
    const { system } = await loadSystem(systemFile("quarry"), systemProject("quarry"));
    const look = lookOf(system);
    assert.equal(look["roles.water.dark.surface"], system.roles.water.dark.surface);
    const others = [...system.tokens].filter(([name]) => !name.startsWith("role."));
    assert.ok(others.length);
    for (const [name, { css }] of others) assert.equal(look[`tokens.${name}`], css, name);
    assert.ok(!Object.keys(look).some((name) => name.startsWith("tokens.role.")));
    assert.equal(look["fonts.Noto Sans CJK JP 400 700 normal"], "installed");
    assert.equal(look["logos.main"], sha(join(systemProject("quarry"), "brand/logo.svg")));
    assert.equal(look.defaultWorld, "stone");
  });

  test("is the same in another folder and with fonts and logos in another order", async () => {
    const { project, file } = copySystem("quarry", {
      "design-system/design-system.json": (s) => {
        s.fonts.reverse();
        s.logos = reversed(s.logos);
      },
    }, "elsewhere");
    assert.deepEqual(await systemLook(file, project), await systemLook(systemFile("quarry"), systemProject("quarry")));
  });
});

test("a comparison says of a file that its content changed, without the hashes", () => {
  const [one, two] = ["a", "b"].map((digit) => digit.repeat(64));
  const details = (before, now) => compareLook(before, now).map((f) => f.detail);
  assert.deepEqual(details({ "logos.main": one }, { "logos.main": two }), ["The content of the file changed."]);
  assert.deepEqual(details({ "fonts.A 400 normal": "installed", gone: one }, { "fonts.A 400 normal": two }), ["Approved: installed. Now: a file.", "Approved: a file. Now: not there."]);
  assert.deepEqual(details({ "fonts.A 400 normal": one }, { "fonts.A 400 normal": `${one}, ${two}` }), ["Approved: a file. Now: a file, a file."]);
});

test("a new token is no change of a look, because nothing approved can have used it", async () => {
  assert.deepEqual(compareLook({ "tokens.a": "1", "tokens.gone": "2" }, { "tokens.a": "3", "tokens.new": "4", "roles.main.light.link": "5" }).map((f) => f.text), ["tokens.a", "tokens.gone", "roles.main.light.link"]);
  const made = twinOf("harbor");
  const before = await kitLook(made.kit, made.project);
  const file = join(made.project, "design-system/system.tokens.json");
  const px = (value) => ({ $value: { value, unit: "px" } });
  writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), size: { $type: "dimension", web: { body: { phone: px(16), desktop: px(18) } } } }));
  const now = await kitLook(made.kit, made.project);
  assert.equal(now["tokens.size.web.body.phone"], "16px");
  assert.deepEqual(compareLook(before, now), []);
});

test("a comparison names changed, vanished and new values, and nothing else", () => {
  assert.deepEqual(compareLook({ a: "1", b: "2" }, { b: "2", a: "1" }), []);
  assert.deepEqual(compareLook({ same: "0", a: "1", gone: "2" }, { fresh: "3", a: "4", same: "0" }), [
    { code: "look-changed", severity: "block", page: 0, text: "a", detail: "Approved: 1. Now: 4." },
    { code: "look-changed", severity: "block", page: 0, text: "gone", detail: "Approved: 2. Now: not there." },
    { code: "look-changed", severity: "block", page: 0, text: "fresh", detail: "Approved: not there. Now: 3." },
  ]);
});
