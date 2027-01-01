import assert from "node:assert/strict";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { themeCss, themeProblems, themeVariables, zoomProblems } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/theme.mjs";
import { copySystem, documentPython, filesIn, runCli, systemFile, systemNames, systemProject, tempDir } from "./helpers.mjs";

const own = "design-system/own.tokens.json";
const ferryTokens = "design-system/system.tokens.json";
const index = "design-system/design-system.json";
const px = (value) => ({ $type: "dimension", $value: { value, unit: "px" } });
const color = (hex) => ({ $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0], hex } });

async function load(name, files) {
  const { project, file } = files ? copySystem(name, files) : { project: systemProject(name), file: systemFile(name) };
  const { system, errors } = await loadSystem(file, project);
  if (!system) throw new Error(JSON.stringify(errors));
  return system;
}
const cssOf = (system) => themeCss(system, { fontUrl: (font) => `fonts/${basename(font.file)}` });
const texts = (findings, code) => findings.filter((f) => f.code === code).map((f) => f.text);

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser?.close());

// Opens a body with the theme. `read` gives a variable, or a property, of the element with an id.
async function withTheme(system, { html = '<p id="x">Text</p>', attributes = "", dark = false, width = 1440 }, use) {
  const page = await browser.newPage({ colorScheme: dark ? "dark" : "light", viewport: { width, height: 600 } });
  try {
    await page.setContent(`<!doctype html><html ${attributes}><style>${cssOf(system)}</style><body>${html}`);
    return await use((name, id = "x") => page.evaluate(([n, i]) => getComputedStyle(document.getElementById(i)).getPropertyValue(n).trim(), [name, id]), page);
  } finally {
    await page.close();
  }
}

async function assertShows(read, system, world, mode, id) {
  assert.equal(await read("color-scheme", id), mode, `${world} ${mode} ${id}`);
  for (const [role, value] of Object.entries(system.roles[world][mode])) assert.equal(await read(`--color-${role}`, id), value, `${world} ${mode} ${role}`);
}

describe("theme: colors", () => {
  test("a system with one mode has no media query and no attribute", async () => {
    const system = await load("ferry");
    assert.doesNotMatch(cssOf(system), /@media|\[data-|--_/);
    for (const [attributes, dark] of [["", false], ["", true], ['data-theme="dark"', false], ['data-theme="light"', true]])
      await withTheme(system, { attributes, dark }, (read) => assertShows(read, system, "main", "light"));
  });

  test("the mode follows the visitor, unless the page sets it, in every world", async () => {
    const system = await load("quarry");
    for (const world of ["stone", "water"])
      for (const dark of [false, true])
        for (const theme of [undefined, "light", "dark"]) {
          const attributes = `${world === "stone" ? "" : `data-world="${world}"`} ${theme ? `data-theme="${theme}"` : ""}`;
          await withTheme(system, { attributes, dark }, (read) => assertShows(read, system, world, theme ?? (dark ? "dark" : "light")));
        }
    await withTheme(system, { attributes: 'data-world="stone"' }, (read) => assertShows(read, system, "stone", "light"));
  });

  test("inside a page the nearest attribute wins, however they are nested", async () => {
    const system = await load("quarry");
    const html = `<div id="a" data-theme="dark"><p id="b" data-world="stone">1</p><div data-theme="light"><div data-theme="dark"><p id="c" data-world="water">2</p></div><p id="d" data-world="water">3</p></div></div>
      <div data-world="stone"><p id="e" data-theme="dark">4</p><div data-world="water"><p id="f" data-theme="light">5</p></div></div><p id="g" data-world="stone" data-theme="dark">6</p>`;
    const shown = { a: ["water", "dark"], b: ["stone", "dark"], c: ["water", "dark"], d: ["water", "light"], e: ["stone", "dark"], f: ["water", "light"], g: ["stone", "dark"] };
    for (const dark of [false, true])
      await withTheme(system, { html, attributes: 'data-world="water" data-theme="light"', dark }, async (read) => {
        for (const [id, [world, mode]] of Object.entries(shown)) await assertShows(read, system, world, mode, id);
      });
  });

  test("a world with one mode keeps it, whatever the visitor or the page asks for", async () => {
    const system = await load("quarry", { [index]: (s) => ((s.worlds.water.modes = ["dark"])), [own]: (t) => delete t.role.water.light });
    for (const attributes of ['data-world="water"', 'data-world="water" data-theme="light"'])
      await withTheme(system, { attributes }, async (read) => {
        await assertShows(read, system, "water", "dark");
        assert.equal(await read("--status-error-text"), "#f3c0b3");
      });
  });

  test("a system whose only mode is dark is dark everywhere", async () => {
    const system = await load("ferry", { [index]: (s) => (s.worlds.main.modes = ["dark"]), [ferryTokens]: (t) => ((t.role.main.dark = t.role.main.light), delete t.role.main.light) });
    assert.doesNotMatch(cssOf(system), /@media|\[data-|--_/);
    for (const dark of [false, true])
      await withTheme(system, { attributes: 'id="root"', dark }, async (read) => {
        await assertShows(read, system, "main", "dark", "root");
        await assertShows(read, system, "main", "dark", "x");
      });
  });

  test("two worlds with one mode each need no media query", async () => {
    const system = await load("quarry", {
      [index]: (s) => ((s.worlds.water.modes = ["dark"]), (s.worlds.stone = { modes: ["light"] })),
      [own]: (t) => (delete t.role.water.light, delete t.role.stone.dark),
    });
    assert.doesNotMatch(cssOf(system), /@media/);
    const html = '<p id="x" data-world="water">1</p><div data-world="water"><p id="y" data-world="stone">2</p></div>';
    await withTheme(system, { html }, async (read) => {
      await assertShows(read, system, "water", "dark", "x");
      await assertShows(read, system, "stone", "light", "y");
    });
  });

  test("a role that a world lacks has no value there, instead of that of another world", async () => {
    const system = await load("quarry");
    await withTheme(system, { attributes: 'data-world="water"', html: '<p id="x" style="background: var(--color-raised, rgb(1, 2, 3))">Text</p>' }, async (read) => {
      assert.equal(await read("--color-raised"), "");
      assert.equal(await read("background-color"), "rgb(1, 2, 3)");
    });
    const [light] = themeProblems(system).findings.filter((f) => f.code === "variable-empty");
    assert.deepEqual([light.severity, light.text], ["warn", "water light"]);
    assert.match(light.detail, /--color-raised/);
  });

  test("states follow the mode, palette and chart do not", async () => {
    const system = await load("quarry");
    for (const [theme, area] of [["light", "#fbe9e4"], ["dark", "#3b1f19"]])
      await withTheme(system, { attributes: `data-theme="${theme}"` }, async (read) => {
        assert.deepEqual(await Promise.all(["--status-error-area", "--palette-slate-100", "--chart-2"].map((name) => read(name))), [area, "#eceff0", "#e39a2d"]);
      });
  });
});

describe("theme: other values", () => {
  test("a size grows evenly from 390 to 1440 px and not beyond", async () => {
    for (const [name, change, sizes] of [
      ["ferry", undefined, { 320: 32, 390: 32, 915: 40, 1440: 48, 1920: 48 }],
      ["ferry", (t) => ((t.size.web.title.phone = px(40)), (t.size.web.title.desktop = px(30))), { 320: 40, 390: 40, 915: 35, 1440: 30, 1920: 30 }],
      ["ferry", (t) => (t.size.web.title.phone = { $value: { value: 1.5, unit: "rem" } }), { 390: 24, 915: 36, 1440: 48 }],
    ]) {
      const system = await load(name, change && { [ferryTokens]: change });
      for (const [width, size] of Object.entries(sizes))
        await withTheme(system, { html: '<p id="x" style="font-size: var(--size-title)">Text</p>', width: Number(width) }, async (read) => {
          assert.ok(Math.abs(parseFloat(await read("font-size")) - size) < 0.1, `${size} px at ${width} px, not ${await read("font-size")}`);
        });
    }
    assert.match(cssOf(await load("quarry")), /--size-small: 0\.875rem;/);
  });

  test("everything else has its variable", async () => {
    await withTheme(await load("quarry"), {}, async (read) => {
      const expected = {
        "--font-title": '"Space Grotesk", "Noto Sans CJK JP", sans-serif',
        "--weight-title": "700",
        "--leading-body": "1.5",
        "--tracking-title": "-0.02rem",
        "--measure-body": "68ch",
        "--space-m": "16px",
        "--radius-box": "4px",
        "--shadow-box": "0px 2px 6px 0px #00000033",
        "--duration-quick": "150ms",
        "--easing-out": "cubic-bezier(0.2, 0, 0, 1)",
      };
      for (const [name, value] of Object.entries(expected)) assert.equal(await read(name), value);
    });
  });

  test("letter spacing as a number is a multiple of the type size", async () => {
    const system = await load("quarry", { [own]: (t) => (t.tracking = { title: { $type: "number", $value: -0.02 }, label: { $type: "dimension", $value: { value: 1, unit: "px" } }, caps: { $value: "{tracking.title}" } }) });
    const css = cssOf(system);
    for (const line of ["--tracking-title: -0.02em;", "--tracking-label: 1px;", "--tracking-caps: -0.02em;"]) assert.ok(css.includes(line), line);
    assert.deepEqual(texts(themeProblems(system).findings, "token-not-in-theme"), []);
    assert.equal(system.tokens.get("tracking.title").css, "-0.02", "a kit gets the value as it is");
  });

  test("replacement fonts stand before the generic family, and none twice", async () => {
    const system = await load("quarry", { [own]: (t) => ((t.font.body.$value = ["Space Grotesk", "Noto Sans CJK JP"]), (t.font.title.$value = "Space Grotesk"), (t.font.code = { $value: ["A, B", "ui-monospace", "monospace"] })) });
    const css = cssOf(system);
    for (const line of ['--font-body: "Space Grotesk", "Noto Sans CJK JP";', '--font-title: "Space Grotesk", "Noto Sans CJK JP";', '--font-code: "A, B", "Noto Sans CJK JP", ui-monospace, monospace;']) assert.ok(css.includes(line), line);
  });

  test("deprecated names and print values are left out without a word", async () => {
    const system = await load("quarry", { [own]: (t) => ((t.role.stone.light.old = { $value: "{color.white}", $deprecated: true }), (t.space = { $type: "dimension", gap: { ...px(3), $deprecated: true } })) });
    assert.doesNotMatch(cssOf(system), /granite|print|--space-gap|-old\b/);
    assert.deepEqual(texts(themeProblems(system).findings, "token-not-in-theme"), []);
  });

  test("tokens without a place in the theme are named", async () => {
    const system = await load("quarry", {
      [own]: (t) => {
        t.zoo = { cat: px(1) };
        t.leading.odd = px(2);
        t["print-ish"] = { a: { $type: "gradient", $value: [] } };
        t.border = { $type: "border", $value: {} };
        t.size.print = { title: px(3) };
        t.size.web.half = { phone: px(20) };
        t.status.error.sepia = { text: color("#111111") };
      },
    });
    const { findings } = themeProblems(system);
    assert.deepEqual(texts(findings, "token-not-in-theme").sort(), ["border", "leading.odd", "print-ish.a", "size.print.title", "size.web.half.phone", "status.error.sepia.text", "zoo.cat"]);
    assert.ok(findings.filter((f) => f.code === "token-not-in-theme").every((f) => f.severity === "warn"));
    assert.doesNotMatch(cssOf(system), /cat|odd|half|sepia/);
  });

  test("two tokens never share a variable in silence", async () => {
    const system = await load("quarry", {
      [own]: (t) => {
        t.status = { $type: "color", a: { light: { "b-c": color("#111111") } }, "a-b": { light: { c: color("#222222") } } };
        for (const mode of ["light", "dark"]) for (const part of ["area", "line", "text"]) t.role.stone[mode][`error-${part}`].$value = "{color.white}";
      },
    });
    const { errors } = themeProblems(system);
    assert.equal(errors.length, 1);
    assert.match(JSON.stringify(errors), /status\.a\.light\.b-c.*status\.a-b\.light\.c.*--status-a-b-c/);
    assert.throws(() => cssOf(system), /--status-a-b-c/);
  });

  test("a role and a color of the palette may have the same name", async () => {
    const system = await load("quarry", { [own]: (t) => (t.color.accent = color("#123456")) });
    await withTheme(system, {}, async (read) => assert.deepEqual([await read("--palette-accent"), await read("--color-accent")], ["#123456", "#8a4b0c"]));
  });

  test("the list of variables holds what pages may use and nothing else", async () => {
    for (const name of systemNames) {
      const system = await load(name);
      const declared = new Set([...cssOf(system).matchAll(/^\s*(--[\w-]+):/gm)].map(([, found]) => found).filter((found) => !found.startsWith("--_")));
      assert.deepEqual(themeVariables(system).sort(), [...declared].sort());
    }
  });

  test("fonts with a file get a rule, with a range of weights if they have one", async () => {
    const system = await load("quarry", { [index]: (s) => (s.fonts[0].weight = "300 600") });
    const calls = [];
    const css = themeCss(system, { fontUrl: (font, i) => (calls.push([font.family, i]), `a "b" ${i}.woff2`) });
    assert.deepEqual(calls, [["Space Grotesk", 0], ["Space Grotesk", 1]]);
    const page = await browser.newPage();
    try {
      await page.setContent(`<style>${css}</style>`);
      assert.deepEqual(await page.evaluate(() => [...document.fonts].map((f) => [f.weight, f.style, f.display])), [["300 600", "normal", "swap"], ["700", "normal", "swap"]]);
      assert.equal(await page.evaluate(() => document.styleSheets[0].cssRules[0].style.getPropertyValue("src").includes("a \\\"b\\\" 0.woff2")), true);
    } finally {
      await page.close();
    }
  });
});

describe("theme: what stops it", () => {
  test("a size that zoom cannot double is named", async () => {
    const sized = async (phone, desktop) => zoomProblems(await load("ferry", { [ferryTokens]: (t) => (t.size.web = { title: { phone: px(phone), desktop: px(desktop) } }) }));
    for (const [phone, desktop] of [[32, 48], [16, 16], [48, 32], [16, 40]]) assert.deepEqual(await sized(phone, desktop), [], `${phone} to ${desktop}`);
    for (const [phone, desktop] of [[16, 160], [16, 41], [0, 0]]) assert.deepEqual((await sized(phone, desktop)).map((f) => [f.code, f.severity, f.text]), [["size-ignores-zoom", "block", "size.web.title"]], `${phone} to ${desktop}`);
  });

  test("a missing role for websites is an error with its name", async () => {
    const system = await load("quarry", { [own]: (t) => (delete t.role.water.dark.focus, (t.role.stone.light.link.$deprecated = true)) });
    assert.deepEqual(themeProblems(system).errors.map((e) => e.field).sort(), ["role.stone.light.link", "role.water.dark.focus"]);
  });

  test("a weak pair blocks", async () => {
    const system = await load("ferry", { [ferryTokens]: (t) => (t.role.main.light.link.$value = "{color.sand}") });
    const weak = themeProblems(system).findings.filter((f) => f.code === "contrast-weak");
    assert.ok(weak.length);
    assert.ok(weak.every((f) => f.severity === "block" && f.text === "role.main.light.link" && /4\.5:1/.test(f.detail)));
  });

  test("a font family that the system does not have blocks, with the name of the token", async () => {
    const system = await load("quarry", {
      [own]: (t) => {
        t.font.code = { $value: ["Nowhere Mono", "monospace"] };
        t.font.fine = { $value: ["space grotesk", "Noto Sans CJK JP", "ui-rounded", "system-ui", "sans-serif"] };
        t.font.old = { $value: "Long Gone", $deprecated: true };
      },
    });
    const blocking = themeProblems(system).findings.filter((f) => f.severity === "block");
    assert.deepEqual(blocking.map((f) => [f.code, f.text]), [["font-not-in-system", "font.code"]]);
    assert.match(blocking[0].detail, /font\.code.*Nowhere Mono/);
  });

  test("a state whose text is weak on its area blocks", async () => {
    const system = await load("quarry", { [own]: (t) => (t.status.good = { light: { area: color("#eeeeee"), text: color("#ffffff") }, dark: { area: color("#eeeeee"), text: { ...color("#ffffff"), $deprecated: true } } }) });
    assert.deepEqual(themeProblems(system).findings.filter((f) => f.severity === "block").map((f) => [f.code, f.text]), [["contrast-weak", "status.good.light.text"]]);
  });

  test("the fixtures have nothing that stops a theme", async () => {
    for (const name of systemNames) {
      const system = await load(name);
      assert.deepEqual([themeProblems(system).errors, themeProblems(system).findings.filter((f) => f.severity === "block")], [[], []]);
    }
  });
});

// Turns the fonts of a copied system into TTF files, which a user is more likely to have.
async function withTtf(name, change = () => {}) {
  const copy = copySystem(name);
  const json = JSON.parse(readFileSync(copy.file, "utf8"));
  const dir = join(copy.project, "design-system");
  const files = json.fonts.filter((f) => f.file).map((f) => [join(dir, f.file), join(dir, f.file).replace(/woff2$/, "ttf")]);
  await documentPython('from fontTools.ttLib import TTFont\nfor a, b in job:\n    font = TTFont(a, recalcTimestamp=False)\n    font.flavor = None\n    font.save(b)\nanswer = True', files);
  for (const font of json.fonts) if (font.file) font.file = font.file.replace(/woff2$/, "ttf");
  change(json, dir);
  writeFileSync(copy.file, JSON.stringify(json));
  return { ...copy, dir };
}
const theme = ({ project, file }, options = [], env = {}) => runCli(["theme", "--system", file, "--project", project, "--out", join(project, "site"), ...options], { env });
const signature = (file) => readFileSync(file).subarray(0, 4).toString("latin1");

describe("theme: command", () => {
  test("a package has the theme, web fonts that load, licences and logos", async () => {
    const copy = await withTtf("quarry");
    const { code, json } = await theme(copy);
    assert.equal(code, 0, JSON.stringify(json));
    const out = join(copy.project, "site");
    const files = ["theme.css", "fonts/space-grotesk-latin-400-normal.woff2", "fonts/space-grotesk-latin-700-normal.woff2", "fonts/FONT-LICENSE", "assets/logo/main.svg", "assets/logo/main-light.svg"];
    assert.deepEqual([json.written.sort(), json.edited, json.changes], [files.sort(), [], []]);
    assert.deepEqual(filesIn(out).map(([name]) => name).filter((name) => extname(name) || /LICENSE/.test(name)).sort(), [...files, "generated.json"].sort());
    assert.deepEqual(texts(json.findings, "font-not-included"), ["Noto Sans CJK JP"]);
    assert.deepEqual(texts(json.findings, "font-not-converted"), []);
    assert.equal(signature(join(out, files.find((f) => f.includes("400")))), "wOF2");

    const page = await browser.newPage();
    try {
      await page.route("http://site.test/**", (route) => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        return path === "/" ? route.fulfill({ contentType: "text/html", body: '<link rel="stylesheet" href="theme.css"><p style="font-family: var(--font-body)">Text' }) : route.fulfill({ path: join(out, path) });
      });
      await page.goto("http://site.test/");
      assert.deepEqual(await page.evaluate(async () => (await document.fonts.load('16px "Space Grotesk"')).map((f) => f.status)), ["loaded"]);
    } finally {
      await page.close();
    }
  });

  test("a second run changes nothing, not even the fonts", async () => {
    const copy = await withTtf("ferry");
    assert.equal((await theme(copy)).code, 0);
    const out = join(copy.project, "site");
    const before = filesIn(out);
    const { code, json } = await theme(copy);
    assert.deepEqual([code, json.written, json.edited, json.changes], [0, [], [], []]);
    assert.deepEqual(filesIn(out).filter(([name]) => name !== "generated.json"), before.filter(([name]) => name !== "generated.json"));
    await runCli(["theme", "--system", copy.file, "--project", copy.project, "--out", join(copy.project, "again")]);
    for (const name of readdirSync(join(out, "fonts"))) assert.ok(readFileSync(join(out, "fonts", name)).equals(readFileSync(join(copy.project, "again/fonts", name))), name);
  });

  test("a woff2 file is copied as it is", async () => {
    const copy = copySystem("ferry");
    await theme(copy);
    const name = "fonts/bitter-latin-400-normal.woff2";
    assert.ok(readFileSync(join(copy.project, "site", name)).equals(readFileSync(join(copy.project, "design-system", name))));
  });

  test("without uv, or without its packages, the original font goes along", async () => {
    const copy = await withTtf("ferry");
    for (const env of [{ PATH: tempDir() }, { UV_CACHE_DIR: tempDir() }]) {
      const out = join(tempDir(), "site");
      const { code, json } = await runCli(["theme", "--system", copy.file, "--project", copy.project, "--out", out], { env });
      assert.equal(code, 0, JSON.stringify(json));
      assert.deepEqual(texts(json.findings, "font-not-converted"), ["bitter-latin-400-normal.ttf", "bitter-latin-700-normal.ttf"]);
      assert.ok(json.findings.every((f) => f.severity === "warn"));
      assert.match(json.findings[0].detail, env.PATH ? /uv/ : /network|cache|offline/i);
      assert.ok(readFileSync(join(out, "fonts/bitter-latin-400-normal.ttf")).equals(readFileSync(join(copy.dir, "fonts/bitter-latin-400-normal.ttf"))));
      assert.match(readFileSync(join(out, "theme.css"), "utf8"), /fonts\/bitter-latin-400-normal\.ttf/);
    }
  });

  test("why a font was not converted stands in the finding", async () => {
    const bin = tempDir();
    writeFileSync(join(bin, "uv"), "#!/bin/sh\necho first >&2\necho 'the disk is full' >&2\nexit 1\n");
    chmodSync(join(bin, "uv"), 0o755);
    const { json } = await theme(await withTtf("ferry"), [], { PATH: bin });
    assert.match(json.findings.find((f) => f.code === "font-not-converted").detail, /the disk is full/);
  });

  test("WeasyPrint and Pango play no part in converting a font", async () => {
    const copy = await withTtf("ferry");
    const bin = tempDir();
    writeFileSync(join(bin, "uv"), '#!/bin/sh\ncase "$*" in *--web-font*) echo \'{"woff2":"d09GMg=="}\';; *) exit 1;; esac\n');
    chmodSync(join(bin, "uv"), 0o755);
    assert.equal((await theme(copy, [], { PATH: bin })).code, 0);
    assert.equal(readFileSync(join(copy.project, "site/fonts/bitter-latin-400-normal.woff2"), "latin1"), "wOF2");
    const script = readFileSync(new URL("../../plugins/cc-visuals/skills/_shared/scripts/document/document.py", import.meta.url), "utf8");
    assert.ok(script.indexOf('"--web-font" in') < script.indexOf("import weasyprint"));
  });

  test("a damaged font is an error that names the file, and nothing is written", async () => {
    for (const damage of [(data) => data.subarray(0, data.length / 2), () => Buffer.from("no font"), () => Buffer.alloc(0)]) {
      const copy = await withTtf("ferry");
      const font = join(copy.dir, "fonts/bitter-latin-700-normal.ttf");
      writeFileSync(font, damage(readFileSync(font)));
      const { code, json } = await theme(copy);
      assert.equal(code, 1);
      assert.deepEqual(json.errors.map((e) => e.field), ["fonts[1].file"]);
      assert.match(json.errors[0].message, /bitter-latin-700-normal\.ttf/);
      assert.equal(existsSync(join(copy.project, "site")), false);
    }
  });

  test("a woff2 file without its signature is a damaged font too", async () => {
    for (const content of ["", "wOFF and more"]) {
      const copy = copySystem("ferry");
      writeFileSync(join(copy.project, "design-system/fonts/bitter-latin-700-normal.woff2"), content);
      const { code, json } = await theme(copy);
      assert.deepEqual([code, json.errors.map((e) => e.field), existsSync(join(copy.project, "site"))], [1, ["fonts[1].file"], false]);
      assert.match(json.errors[0].message, /bitter-latin-700-normal\.woff2/);
    }
  });

  test("a font that is no longer used is named until somebody deletes it", async () => {
    const copy = copySystem("ferry");
    await theme(copy);
    const json = JSON.parse(readFileSync(copy.file, "utf8"));
    json.fonts.pop();
    writeFileSync(copy.file, JSON.stringify(json));
    const old = "fonts/bitter-latin-700-normal.woff2";
    for (let run = 1; run <= 2; run++) {
      const result = await theme(copy);
      const [finding] = result.json.findings.filter((f) => f.code === "generated-leftover");
      assert.deepEqual([result.code, finding?.severity, finding?.text], [0, "warn", old], `run ${run}`);
    }
    rmSync(join(copy.project, "site", old));
    assert.deepEqual(texts((await theme(copy)).json.findings, "generated-leftover"), []);
  });

  test("fonts and licences with the same name do not replace each other", async () => {
    const copy = copySystem("ferry");
    const dir = join(copy.project, "design-system");
    mkdirSync(join(dir, "More"));
    copyFileSync(join(dir, "fonts/bitter-latin-700-normal.woff2"), join(dir, "More/Bitter-latin-400-normal.woff2"));
    writeFileSync(join(dir, "More/font-license"), "Another licence\n");
    const json = JSON.parse(readFileSync(copy.file, "utf8"));
    json.fonts[1].file = "More/Bitter-latin-400-normal.woff2";
    writeFileSync(copy.file, JSON.stringify(json));
    await theme(copy);
    assert.deepEqual(readdirSync(join(copy.project, "site/fonts")).sort(), ["Bitter-latin-400-normal-2.woff2", "FONT-LICENSE", "bitter-latin-400-normal.woff2", "font-license-2"]);
    assert.match(readFileSync(join(copy.project, "site/theme.css"), "utf8"), /fonts\/Bitter-latin-400-normal-2\.woff2/);
  });

  // Moves the fonts of ferry to `fonts` in the project, and puts files there. `licences` are paths in the project.
  function withLicences(fonts, licences) {
    const copy = copySystem("ferry");
    const dir = join(copy.project, "design-system");
    const json = JSON.parse(readFileSync(copy.file, "utf8"));
    mkdirSync(join(copy.project, fonts), { recursive: true });
    for (const font of json.fonts) {
      copyFileSync(join(dir, font.file), join(copy.project, fonts, basename(font.file)));
      font.file = `../${fonts}/${basename(font.file)}`;
    }
    writeFileSync(copy.file, JSON.stringify(json));
    for (const path of licences) writeFileSync(join(copy.project, path), `This is ${path}\n`);
    return copy;
  }
  const fontNames = ["bitter-latin-400-normal.woff2", "bitter-latin-700-normal.woff2"];

  test("a licence is found beside a font or in the folder above, and a font without one is named", async () => {
    for (const [fonts, licences, found] of [
      ["brand/bitter/static", ["brand/bitter/OFL.txt"], ["OFL.txt"]],
      ["brand/bitter/static", ["brand/bitter/OFL.txt", "brand/bitter/static/LICENSE.md"], ["LICENSE.md"]],
      ["brand/bitter/static", ["brand/OFL.txt"], []],
      ["fonts", ["LICENSE"], []], // That of the project.
      ["fonts", ["OFL.txt"], ["OFL.txt"]],
      [".", ["../LICENSE"], []], // Outside the project.
    ]) {
      const copy = withLicences(fonts, licences);
      const { code, json } = await theme(copy);
      const label = `${fonts}: ${licences}`;
      assert.equal(code, 0, label);
      assert.deepEqual(json.written.filter((name) => name.startsWith("fonts/") && !name.endsWith(".woff2")), found.map((name) => `fonts/${name}`), label);
      assert.deepEqual(texts(json.findings, "font-without-licence"), found.length ? [] : fontNames, label);
    }
  });

  test("only files with the name of a licence go along", async () => {
    const good = ["LICENSE", "licence.txt", "OFL.txt", "OFL-1.1.md", "UFL.txt", "COPYING", "Font-License.pdf", "LICENSE-OFL.html", "LICENSE_2.0.txt"];
    const bad = ["license-key.txt", "license-receipt.pdf", "OFLine.txt", "my-license.txt", "license.json", "license.ttf", "OFL.woff2", "license 48213377.pdf", "copying-machine.md"];
    const copy = withLicences("brand/bitter", [...good, ...bad].map((name) => `brand/bitter/${name}`));
    await theme(copy);
    assert.deepEqual(readdirSync(join(copy.project, "site/fonts")).filter((name) => !fontNames.includes(name)).sort(), good.sort());
  });

  test("a font with odd characters in its name has an address that works", async () => {
    const copy = copySystem("ferry");
    const dir = join(copy.project, "design-system");
    copyFileSync(join(dir, "fonts/bitter-latin-400-normal.woff2"), join(dir, "fonts/Schön #1 (100%).woff2"));
    const json = JSON.parse(readFileSync(copy.file, "utf8"));
    json.fonts[0].file = "fonts/Schön #1 (100%).woff2";
    writeFileSync(copy.file, JSON.stringify(json));
    await theme(copy);
    const css = readFileSync(join(copy.project, "site/theme.css"), "utf8");
    const [, url] = css.match(/url\("([^"]+)"\)/);
    assert.equal(decodeURIComponent(new URL(url, "http://a/").pathname), "/fonts/Schön #1 (100%).woff2");
  });

  test("an edited theme stops the export, is shown, and is replaced only by name", async () => {
    const copy = copySystem("quarry");
    await theme(copy);
    const out = join(copy.project, "site");
    const [file, clean] = [join(out, "theme.css"), readFileSync(join(out, "theme.css"), "utf8")];
    writeFileSync(file, clean.replace("--space-m: 16px;", "--space-m: 18px;"));
    writeFileSync(join(out, "fonts/FONT-LICENSE"), "gone");
    const before = filesIn(out);
    const stopped = await theme(copy);
    assert.deepEqual([stopped.code, stopped.json.written, stopped.json.edited.sort()], [1, [], ["fonts/FONT-LICENSE", "theme.css"]]);
    const finding = stopped.json.findings.find((f) => f.code === "generated-edited" && f.text === "theme.css");
    assert.equal(finding.severity, "block");
    assert.match(finding.detail, /--space-m: 18px;[^]*--space-m: 16px;/);
    assert.deepEqual(filesIn(out), before);
    assert.equal((await theme(copy, ["--replace", "theme.css"])).code, 1);
    const { code, json } = await theme(copy, ["--replace", "theme.css", "--replace", "./fonts/FONT-LICENSE"]);
    assert.deepEqual([code, json.edited], [0, []]);
    assert.equal(readFileSync(file, "utf8"), clean);
  });

  test("a record that is not ours is a conflict that only its name resolves", async () => {
    const copy = copySystem("ferry");
    const file = join(copy.project, "site/generated.json");
    mkdirSync(join(copy.project, "site"));
    writeFileSync(file, '{"mine":1}');
    const { code, json } = await theme(copy);
    assert.deepEqual([code, json.written, json.edited], [1, [], ["generated.json"]]);
    assert.deepEqual(texts(json.findings, "generated-edited"), ["generated.json"]);
    assert.deepEqual(readdirSync(join(copy.project, "site")), ["generated.json"]);
    assert.equal(readFileSync(file, "utf8"), '{"mine":1}');
    assert.equal((await theme(copy, ["--replace", "generated.json"])).code, 0);
    assert.equal(JSON.parse(readFileSync(file, "utf8")).schema, 1);
  });

  test("a place that cannot be written is a finding, not a crash", async () => {
    const copy = copySystem("ferry");
    mkdirSync(join(copy.project, "site/theme.css"), { recursive: true });
    const { code, json } = await theme(copy);
    assert.deepEqual([code, json.written, texts(json.findings, "generated-conflict")], [1, [], ["theme.css"]]);
    assert.deepEqual(readdirSync(join(copy.project, "site")), ["theme.css"]);
  });

  test("a link in the package is a conflict, and nothing it leads to is shown or changed", async () => {
    const secret = "do-not-show-this";
    const record = JSON.stringify({ schema: 1, files: {}, values: { "roles.main.light.text": secret } });
    for (const [name, content] of [["theme.css", `${secret}\n`], ["fonts/FONT-LICENSE", `${secret}\n`], ["generated.json", record], ["theme.css", null]]) {
      const copy = copySystem("ferry");
      await theme(copy);
      const [link, target] = [join(copy.project, "site", name), join(tempDir(), "target")];
      if (content) writeFileSync(target, content);
      rmSync(link);
      symlinkSync(target, link);
      for (const options of [[], ["--replace", name]]) {
        const { code, json, stderr } = await theme(copy, options);
        assert.deepEqual([code, json.written, texts(json.findings, "generated-conflict")], [1, [], [name]], name);
        assert.match(json.findings.find((f) => f.code === "generated-conflict").detail, /[Rr]emove the link first/);
        assert.ok(!(JSON.stringify(json) + stderr).includes(secret), name);
      }
      assert.equal(readlinkSync(link), target);
      assert.equal(existsSync(target) ? readFileSync(target, "utf8") : null, content);
    }
  });

  test("a folder that links to the package itself makes no leftovers", async () => {
    const copy = copySystem("ferry");
    await theme(copy);
    const out = join(copy.project, "site");
    symlinkSync(".", join(out, "self"));
    const record = JSON.parse(readFileSync(join(out, "generated.json"), "utf8"));
    record.files["self/theme.css"] = record.files["theme.css"];
    writeFileSync(join(out, "generated.json"), JSON.stringify(record));
    const { code, json } = await theme(copy);
    assert.deepEqual([code, json.leftover, json.leftoverChanged], [0, [], []]);
  });

  test("a changed color is named with its old and its new value", async () => {
    const copy = copySystem("ferry");
    await theme(copy);
    const tokens = join(copy.project, ferryTokens);
    writeFileSync(tokens, readFileSync(tokens, "utf8").replace("#1d4b5c", "#1d3b5c"));
    const { code, json } = await theme(copy);
    assert.deepEqual([code, json.written], [0, ["theme.css"]]);
    assert.deepEqual(json.changes.find((c) => c.name === "roles.main.light.accent"), { name: "roles.main.light.accent", from: "#1d4b5c", to: "#1d3b5c" });
  });

  test("weak pairs and missing roles stop it before anything is written", async () => {
    const weak = copySystem("ferry", { [ferryTokens]: (t) => (t.role.main.light.link.$value = "{color.sand}") });
    const one = await theme(weak);
    assert.deepEqual([one.code, one.json.written, existsSync(join(weak.project, "site"))], [1, [], false]);
    const missing = copySystem("ferry", { [ferryTokens]: (t) => delete t.role.main.light.focus });
    const two = await theme(missing);
    assert.deepEqual([two.code, two.json.errors.map((e) => e.field), existsSync(join(missing.project, "site"))], [1, ["role.main.light.focus"], false]);
  });

  test("wrong usage is named", async () => {
    const copy = copySystem("ferry");
    for (const [args, message] of [
      [["--system", copy.file], /--out/],
      [["--out", join(copy.project, "site")], /--system/],
      [["--system", copy.file, "--out", copy.file], /folder/],
      [["--system", copy.file, "--out", join(copy.project, "site"), "--replace", "pages/home.html"], /pages\/home\.html/],
      [["--system", copy.file, "--out", join(copy.project, "site"), "--replace", "fonts/none.woff2"], /fonts\/none\.woff2/],
    ]) {
      const { code, stderr } = await runCli(["theme", "--project", copy.project, ...args]);
      assert.equal(code, 2);
      assert.match(stderr, message);
    }
    assert.equal(existsSync(join(copy.project, "site")), false);
  });

  test("a wrong name to replace is named before weak pairs and fonts", async () => {
    const weak = copySystem("quarry", { [own]: (t) => (t.role.stone.light.link.$value = "{color.white}") });
    for (const name of ["pages/home.html", "assets/logo/none.svg", "fonts/none.woff2", "fonts/FONT-LICENSE-2"]) {
      const { code, stderr } = await theme(weak, ["--replace", name]);
      assert.equal(code, 2, name);
      assert.ok(stderr.includes(name), stderr);
    }
    for (const name of ["theme.css", "generated.json", "assets/logo/main.svg", "fonts/FONT-LICENSE", "fonts/space-grotesk-latin-400-normal.woff2"]) assert.equal((await theme(weak, ["--replace", name])).code, 1, name);
  });
});
