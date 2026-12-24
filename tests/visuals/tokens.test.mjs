import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { importClaudeTokens } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/import-tokens.mjs";
import { readTokens, tokensToCss } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/tokens.mjs";
import { runCli, tempDir } from "./helpers.mjs";

const doc = {
  color: {
    $type: "color",
    ink: { $value: { colorSpace: "srgb", components: [0, 0.2, 0.4], hex: "#003366" } },
    text: { $value: "{color.ink}" },
  },
  space: { s: { $type: "dimension", $value: { value: 24, unit: "px" } } },
  motion: { fast: { $type: "duration", $value: { value: 100, unit: "ms" } } },
};

test("resolves references and types", () => {
  const { tokens, ignored, errors } = readTokens(doc);
  assert.equal(tokens.get("color.text").css, "#003366");
  assert.equal(tokens.get("color.text").type, "color");
  assert.equal(tokens.get("space.s").css, "24px");
  assert.deepEqual(ignored, ["motion.fast"]);
  assert.deepEqual(errors, []);
});

test("names a missing reference and a cycle", () => {
  assert.match(readTokens({ a: { $type: "color", $value: "{b}" } }).errors[0], /a.*b/);
  const cycle = readTokens({ a: { $type: "color", $value: "{b}" }, b: { $type: "color", $value: "{a}" } });
  assert.match(cycle.errors[0], /cycle/);
});

test("plain hex strings are accepted as colors", () => {
  assert.equal(readTokens({ c: { $type: "color", $value: "#ABCDEF" } }).tokens.get("c").css, "#abcdef");
  assert.equal(readTokens({ c: { $type: "color", $value: "#abc" } }).tokens.get("c").css, "#aabbcc");
});

test("sRGB components without hex are converted, with alpha", () => {
  const color = (extra) => ({ c: { $type: "color", $value: { colorSpace: "srgb", components: [1, 0.5, 0], ...extra } } });
  assert.equal(readTokens(color()).tokens.get("c").css, "#ff8000");
  assert.equal(readTokens(color({ alpha: 0.5 })).tokens.get("c").css, "#ff800080");
});

test("other color spaces are converted, or need their hex value", () => {
  const color = (value) => readTokens({ c: { $type: "color", $value: value } });
  const oklch = { colorSpace: "oklch", components: [0.5, 0.1, 200] };
  assert.equal(color({ ...oklch, hex: "#123456" }).tokens.get("c").css, "#123456");
  assert.match(color(oklch).tokens.get("c").css, /^#[0-9a-f]{6}$/);
  assert.equal(color({ colorSpace: "hsl", components: [210, 50, 40], alpha: 0.5 }).tokens.get("c").css, "#33669980");
  assert.equal(color({ colorSpace: "hsl", components: ["none", 0, 100] }).tokens.get("c").css, "#ffffff");
  assert.match(color({ colorSpace: "xyz-d65", components: [0.1, 0.1, 0.1] }).errors[0], /^c: .*hex/);
  assert.match(color({ colorSpace: "hsl", components: [210, "50%", 40] }).errors[0], /^c: /);
});

test("invalid values and tokens without a type are errors, not guesses", () => {
  assert.match(readTokens({ c: { $type: "color", $value: "reddish" } }).errors[0], /^c: /);
  assert.match(readTokens({ s: { $type: "dimension", $value: "wide" } }).errors[0], /^s: /);
  assert.match(readTokens({ x: { $value: 3 } }).errors[0], /^x: .*\$type/);
});

test("font family, weight, number and typography", () => {
  const { tokens, errors } = readTokens({
    font: { body: { $type: "fontFamily", $value: ["Kit Sans", "serif"] }, bold: { $type: "fontWeight", $value: 700 } },
    ratio: { $type: "number", $value: 1.2 },
    title: {
      $type: "typography",
      $value: { fontFamily: "{font.body}", fontSize: { value: 80, unit: "px" }, fontWeight: "{font.bold}", lineHeight: 1.1 },
    },
  });
  assert.deepEqual(errors, []);
  assert.equal(tokens.get("font.body").css, '"Kit Sans", serif');
  assert.equal(tokens.get("font.bold").css, "700");
  assert.equal(tokens.get("ratio").css, "1.2");
  assert.equal(tokens.get("title").css, '700 80px/1.1 "Kit Sans", serif');
});

test("tokens become custom properties", () => {
  assert.equal(tokensToCss(readTokens(doc).tokens), "--color-ink: #003366;\n--color-text: #003366;\n--space-s: 24px;");
});

const claude = {
  color: {
    themes: [{ id: "light" }, { id: "dark" }],
    tokens: [
      { name: "ink", value: { light: "#111111", dark: "#eeeeee" }, usage: "Text" },
      { name: "link", value: "{ink}" },
      { name: "paper", value: { light: "#ffffff" } },
    ],
  },
  type: {
    fonts: [{ family: "Kit Sans", file: "fonts/KitSans.woff2", weight: "400" }],
    families: { sans: '"Kit Sans", sans-serif' },
    groups: [{ name: "Text", family: "sans", styles: [{ name: "body", fontSize: "15px", lineHeight: "24px", fontWeight: 400 }] }],
  },
  spacing: { tokens: [{ name: "space-4", value: "16px" }] },
  shadow: { tokens: [{ name: "soft", value: "0 1px 2px #00000033" }] },
};

test("imports a Claude design system", () => {
  const { tokens: out, ignored } = importClaudeTokens(claude);
  assert.equal(out.color.light.ink.$value.hex, "#111111");
  assert.equal(out.color.light.ink.$description, "Text");
  assert.equal(out.color.dark.link.$value, "{color.dark.ink}");
  assert.equal(out.color.dark.paper.$value.hex, "#ffffff");
  assert.deepEqual(out.spacing["space-4"].$value, { value: 16, unit: "px" });
  assert.deepEqual(ignored, ["shadow"]);
  const read = readTokens(out);
  assert.deepEqual(read.errors, []);
  assert.equal(read.tokens.get("color.dark.link").css, "#eeeeee");
  assert.equal(read.tokens.get("type.Text.body").css, '400 15px/1.6 "Kit Sans", sans-serif');
});

test("imports every common way to write a color", () => {
  const written = { a: "hsl(210 50% 40%)", b: "hsla(210, 50%, 40%, 0.5)", c: "oklch(100% 0 0)", d: "rgb(20% 40% 60% / 50%)", e: "#369", f: "color(rec2020 1 0 0)" };
  const { tokens: out, ignored } = importClaudeTokens({ color: { themes: [{ id: "t" }], tokens: Object.entries(written).map(([name, value]) => ({ name, value })) } });
  const { tokens: read, errors } = readTokens(out);
  assert.deepEqual(errors, []);
  assert.deepEqual([...read.values()].map((t) => t.css), ["#336699", "#33669980", "#ffffff", "#33669980", "#336699"]);
  assert.deepEqual(out.color.t.a.$value, { colorSpace: "hsl", components: [210, 50, 40], hex: "#336699" });
  assert.deepEqual(ignored, ["color.t.f: color(rec2020 1 0 0)"]);
});

test("import-tokens writes a file and never overwrites one", async () => {
  const dir = tempDir();
  const [input, out] = [join(dir, "tokens.json"), join(dir, "kit.tokens.json")];
  writeFileSync(input, JSON.stringify(claude));
  const first = await runCli(["import-tokens", input, "--out", out]);
  assert.equal(first.code, 0);
  assert.deepEqual(first.json.ignored, ["shadow"]);
  assert.equal(JSON.parse(readFileSync(out, "utf8")).color.light.ink.$type, "color");
  const second = await runCli(["import-tokens", input, "--out", out]);
  assert.equal(second.code, 2);
  assert.match(second.stderr, /exists/);
});

test("names from a token file cannot reach built-in object properties", () => {
  const { tokens, ignored } = readTokens({ x: { $type: "constructor", $value: "</style><script>" } });
  assert.equal(tokens.size, 0);
  assert.deepEqual(ignored, ["x"]);
  assert.match(readTokens({ w: { $type: "fontWeight", $value: "constructor" } }).errors[0], /^w: /);
});

test("a font name cannot end the style element or its string", () => {
  const { tokens } = readTokens({ f: { $type: "fontFamily", $value: 'A</style>"\\\n' } });
  assert.equal(tokens.get("f").css, '"A\\3c /style\\3e \\22 \\5c \\a "');
});

test("importing hostile names leaves object prototypes alone", () => {
  const hostile = JSON.parse('{"type":{"families":{"s":"X"},"groups":[{"name":"__proto__","family":"s","styles":[{"name":"polluted","fontSize":"15px","lineHeight":1.5,"fontWeight":400}]}]}}');
  const { tokens } = importClaudeTokens(hostile);
  assert.equal({}.polluted, undefined);
  assert.ok(Object.hasOwn(tokens.type, "__proto__"));
});
