import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { importClaudeTokens } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/import-tokens.mjs";
import { mergeTokens, readTokens, tokensToCss } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/tokens.mjs";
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

test("import-tokens without a result is an error and writes nothing", async () => {
  const dir = tempDir();
  const [input, out] = [join(dir, "tokens.json"), join(dir, "kit.tokens.json")];
  const nothing = [{}, { palette: { ink: 1 } }, { color: { themes: [{ id: "light" }], tokens: [{ name: "ink", value: "calc(1)" }] } }, { spacing: { s: "4px" } }];
  for (const json of nothing) {
    writeFileSync(input, JSON.stringify(json));
    const { code, json: output } = await runCli(["import-tokens", input, "--out", out]);
    assert.equal(code, 1, JSON.stringify(json));
    assert.match(output.errors[0].message, /nothing.*import-values/);
    assert.ok(Array.isArray(output.ignored));
    assert.equal(existsSync(out), false);
  }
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

const part = (file, json) => ({ file, json });
const ink = { $value: "#111111" };
const px = (value) => ({ value, unit: "px" });
const deviates = (reason) => ({ $extensions: { "cc-visuals": { deviates: reason } } });

test("several token files are read together, and references cross them", () => {
  const { json, errors } = mergeTokens([part("a.json", { color: { $type: "color", ink } }), part("b.json", { role: { $type: "color", text: { $value: "{color.ink}" } }, color: { $type: "color", paper: { $value: "#eeeeee" } } })]);
  assert.deepEqual(errors, []);
  const { tokens, errors: wrong } = readTokens(json);
  assert.deepEqual(wrong, []);
  assert.deepEqual(Object.fromEntries([...tokens].map(([path, { css }]) => [path, css])), { "color.ink": "#111111", "role.text": "#111111", "color.paper": "#eeeeee" });
});

test("what a group says holds for its own file only", () => {
  const { json } = mergeTokens([part("a.json", { box: { $type: "color", $deprecated: true, ink } }), part("b.json", { box: { $type: "dimension", edge: { $value: px(4) } } })]);
  const { tokens, errors } = readTokens(json, { wide: true });
  assert.deepEqual(errors, []);
  assert.deepEqual(Object.fromEntries(tokens), { "box.ink": { type: "color", css: "#111111", deprecated: true }, "box.edge": { type: "dimension", css: "4px" } });
});

test("the same token in two files is an error that names both, unless the later one says why", () => {
  const both = (more) => mergeTokens([part("a.json", { color: { $type: "color", ink } }), part("b.json", { color: { $type: "color", ink: { $value: "#222222", ...more } } })]);
  for (const more of [{}, deviates(""), deviates(true), { $extensions: { other: { deviates: "why" } } }, { $extensions: { "cc-visuals": null } }]) {
    const { errors } = both(more);
    assert.equal(errors.length, 1, JSON.stringify(more));
    assert.match(errors[0], /color\.ink.*a\.json.*b\.json/);
  }
  const { json, errors } = both(deviates("Too pale on paper"));
  assert.deepEqual(errors, []);
  assert.equal(readTokens(json).tokens.get("color.ink").css, "#222222");
});

test("the reason counts in the later file only", () => {
  const { errors } = mergeTokens([part("a.json", { ink: { ...ink, ...deviates("why") } }), part("b.json", { ink })]);
  assert.match(errors[0], /ink.*a\.json.*b\.json/);
});

test("a token that is a group in another file is an error, in both orders", () => {
  const [token, group] = [part("a.json", { color: { ink } }), part("b.json", { color: { ink: { light: ink } } })];
  for (const parts of [[token, group], [group, token]]) assert.match(mergeTokens(parts).errors[0], /color\.ink.*a\.json.*b\.json/);
});

test("a circle across files names the path", () => {
  const { json } = mergeTokens([part("a.json", { a: { $type: "color", $value: "{b}" } }), part("b.json", { b: { $type: "color", $value: "{a}" } })]);
  assert.match(readTokens(json).errors[0], /^a: .*a -> b -> a/);
});

test("hostile names stay ordinary names when files are read together", () => {
  const { json, errors } = mergeTokens([part("a.json", JSON.parse('{"__proto__":{"polluted":{"$type":"number","$value":1}},"constructor":{"x":{"$type":"number","$value":2}}}'))]);
  assert.deepEqual(errors, []);
  assert.equal({}.polluted, undefined);
  assert.deepEqual([...readTokens(json).tokens.keys()], ["__proto__.polluted", "constructor.x"]);
});

test("an old name marked as deprecated still resolves", () => {
  const { tokens, errors } = readTokens({ color: { $type: "color", ink, old: { $value: "{color.ink}", $deprecated: "Use color.ink" }, text: { $value: "{color.old}" } } }, { wide: true });
  assert.deepEqual(errors, []);
  assert.equal(tokens.get("color.text").css, "#111111");
  assert.deepEqual([...tokens].filter(([, token]) => token.deprecated).map(([path]) => path), ["color.old"]);
});

test("a token may opt out of a group that is deprecated", () => {
  const { tokens } = readTokens({ color: { $type: "color", $deprecated: true, ink: { ...ink, $deprecated: false }, old: ink } }, { wide: true });
  assert.deepEqual([...tokens].filter(([, token]) => token.deprecated).map(([path]) => path), ["color.old"]);
});

const wide = (type, $value, more = {}) => readTokens({ color: { $type: "color", ink: { $value: "#11111180" } }, x: { $type: type, $value }, ...more }, { wide: true });
const shadow = { color: "{color.ink}", offsetX: px(0), offsetY: px(2), blur: px(6), spread: px(0) };

for (const [label, type, value, css] of [
  ["a shadow", "shadow", shadow, "0px 2px 6px 0px #11111180"],
  ["an inner shadow", "shadow", { ...shadow, inset: true }, "inset 0px 2px 6px 0px #11111180"],
  ["several shadows", "shadow", [shadow, { ...shadow, offsetY: { value: -0.5, unit: "rem" } }], "0px 2px 6px 0px #11111180, 0px -0.5rem 6px 0px #11111180"],
  ["a shadow with references", "shadow", ["{soft}", { ...shadow, blur: "{edge}" }], "0px 2px 6px 0px #11111180, 0px 2px 9px 0px #11111180"],
  ["milliseconds", "duration", { value: 150, unit: "ms" }, "150ms"],
  ["seconds", "duration", { value: 0.2, unit: "s" }, "0.2s"],
  ["an easing", "cubicBezier", [0.2, 0, 0, 1], "cubic-bezier(0.2, 0, 0, 1)"],
])
  test(`a system reads ${label}`, () => {
    const { tokens, errors } = wide(type, value, { soft: { $type: "shadow", $value: shadow }, edge: { $type: "dimension", $value: px(9) } });
    assert.deepEqual(errors, []);
    assert.equal(tokens.get("x").css, css);
  });

for (const [label, type, value] of [
  ["a shadow without spread", "shadow", { ...shadow, spread: undefined }],
  ["a shadow with a negative blur", "shadow", { ...shadow, blur: px(-1) }],
  ["a shadow whose inset is no yes or no", "shadow", { ...shadow, inset: "yes" }],
  ["a shadow that is no object", "shadow", "soft"],
  ["an empty list of shadows", "shadow", []],
  ["a list in a list of shadows", "shadow", [[shadow]]],
  ["a shadow that refers to itself", "shadow", ["{x}"]],
  ["a duration without a unit", "duration", { value: 150 }],
  ["a negative duration", "duration", { value: -1, unit: "ms" }],
  ["an easing with three numbers", "cubicBezier", [0.2, 0, 0]],
  ["an easing with x beyond 1", "cubicBezier", [1.2, 0, 0, 1]],
  ["a transparency below 0", "color", { colorSpace: "srgb", components: [0, 0, 0], alpha: -0.5 }],
  ["a transparency in the hex value of a color", "color", { colorSpace: "srgb", components: [0, 0, 0], hex: "#00000010" }],
  ["a short hex value of a color", "color", { colorSpace: "srgb", components: [0, 0, 0], hex: "#000" }],
  ["an empty hex value of a color", "color", { colorSpace: "srgb", components: [0, 0, 0], hex: "" }],
  ["a transparency as text", "color", { colorSpace: "srgb", components: [0, 0, 0], alpha: "50%" }],
])
  test(`a system refuses ${label}`, () => assert.deepEqual(wide(type, value).errors.map((e) => e.split(":")[0]), ["x"]));

test("a kit still ignores a shadow, an easing and a duration, even odd ones", () => {
  const { tokens, ignored, errors } = readTokens({ s: { $type: "shadow", $value: "odd" }, e: { $type: "cubicBezier", $value: 5 }, d: { $type: "duration", $value: null }, old: { $type: "number", $value: 1, $deprecated: true } });
  assert.deepEqual([ignored, errors], [["s", "e", "d"], []]);
  assert.deepEqual([...tokens], [["old", { type: "number", css: "1" }]]);
});

const unread = (...jsons) => {
  const { json, errors, ignored } = mergeTokens(jsons.map((content, i) => part(`${"abc"[i]}.json`, content)));
  const read = readTokens(json, { wide: true });
  return { errors: [...errors, ...read.errors], ignored: [...ignored, ...read.ignored], names: [...read.tokens.keys()] };
};
const pointer = { $ref: "#/color/ink" };

test("a token or group in a form that is not read is listed with the form", () => {
  const json = { color: { $type: "color", ink, copy: pointer, more: { $extends: "{color}", own: ink } } };
  assert.deepEqual(unread(json), { errors: [], ignored: ["color.copy ($ref)", "color.more ($extends)"], names: ["color.ink", "color.more.own"] });
  assert.deepEqual(readTokens(json, { wide: true }).ignored, ["color.copy ($ref)", "color.more ($extends)"]);
  assert.deepEqual(unread({ $extends: "#/x", ink: { $type: "color", ...ink } }).ignored, ["the whole file ($extends)"]);
});

test("a kit does not list these forms", () => {
  assert.deepEqual(readTokens({ color: { $type: "color", ink, copy: pointer, more: { $extends: "{color}" } } }).ignored, []);
});

test("a later file may write out a token in such a form, but not the other way round", () => {
  const [form, value] = [{ color: { x: pointer } }, { color: { x: { $type: "color", ...ink } } }];
  assert.deepEqual(unread(form, value), { errors: [], ignored: [], names: ["color.x"] });
  assert.deepEqual(unread(value, form), { errors: [], ignored: ["color.x ($ref)"], names: ["color.x"] });
});

test("such a form below a token of another file is an error like any other", () => {
  const [token, below] = [{ color: { ink: { $type: "color", ...ink } } }, { color: { ink: { light: pointer } } }];
  for (const [parts, files] of [[[token, below], /color\.ink.*a\.json.*b\.json/], [[below, token], /color\.ink.*b\.json.*a\.json/]]) {
    const { errors } = unread(...parts);
    assert.equal(errors.length, 1);
    assert.match(errors[0], files);
  }
});

test("a kit still takes a hex value with eight digits, without its transparency", () => {
  assert.equal(readTokens({ c: { $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0], hex: "#00000010" } } }).tokens.get("c").css, "#000000");
});

test("a token below another one in the same file is an error that names both", () => {
  const json = { color: { $type: "color", ink: { ...ink, light: { ...ink, pale: ink }, more: { copy: pointer } } } };
  const pairs = [["color.ink", "color.ink.light"], ["color.ink", "color.ink.more.copy"], ["color.ink.light", "color.ink.light.pale"]];
  const named = (errors) => pairs.map(([token, below]) => errors.filter((error) => error.startsWith(`${token}: `) && error.split(/[ ;]/).includes(below)).length);
  for (const errors of [readTokens(json, { wide: true }).errors, mergeTokens([part("a.json", json)]).errors, unread(json).errors]) assert.deepEqual([errors.length, named(errors)], [3, [1, 1, 1]]);
  assert.match(mergeTokens([part("a.json", json)]).errors[0], /a\.json/);
  const kit = readTokens(json);
  assert.deepEqual([[...kit.tokens.keys()], kit.ignored, kit.errors], [["color.ink"], [], []]);
});

test("entries that are no tokens are listed", () => {
  const json = { color: { $type: "color", ink, plain: "#123456", old: { value: "#123456", comment: "x" }, value: ink }, list: null, x: { ...ink, $type: "color", note: "x" } };
  const expected = ["color.plain", "color.old", "list", "x.note"];
  assert.deepEqual(readTokens(json, { wide: true }).ignored, expected);
  assert.deepEqual(unread(json), { errors: [], ignored: expected, names: ["color.ink", "color.value", "x"] });
  assert.deepEqual(readTokens(json).ignored, []);
  const written = { color: { plain: { $type: "color", ...ink } } };
  assert.deepEqual(unread({ color: { plain: "#123456" } }, written).ignored, []);
  assert.deepEqual(unread(written, { color: { plain: "#123456" } }), { errors: [], ignored: ["color.plain"], names: ["color.plain"] });
});

test("a kit token file without an object is refused in the same words as before", () => {
  assert.throws(() => readTokens(null), /\$type/);
  for (const content of [5, "x"]) assert.throws(() => readTokens(content), /\$value/);
});
