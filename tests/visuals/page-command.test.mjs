import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, truncateSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { after, before, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { checkPages } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/pages.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem, exportTheme, onlyWaterIsDark, pluginRoot, pngSize, runCli, tempDir } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser?.close());

const html = (body, head = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page</title><link rel="stylesheet" href="theme.css"><style>body { background: var(--color-surface); color: var(--color-text); font: var(--size-body)/1.5 var(--font-body) } a { color: var(--color-link) }</style>${head}</head><body><main><h1>Title</h1>${body}</main></body></html>`;

// A project with a package that has these pages.
function site(name, pages, change) {
  const { project, file } = copySystem(name, change);
  const dir = join(project, "site");
  mkdirSync(dir);
  for (const [page, content] of Object.entries(pages)) writeFileSync(join(dir, page), content);
  return { project, file, dir };
}

test("the command checks pages, saves pictures and reports what blocks", async () => {
  const { project, file, dir } = site("ferry", { "good.html": html("<p>Text</p>"), "bad.html": html('<p>Text</p><img src="gone.png">') });
  const system = ["--system", file, "--project", project];
  const good = await runCli(["page", join(dir, "good.html"), ...system]);
  assert.equal(good.code, 0, good.stderr);
  assert.deepEqual(good.json.pages, [{ file: join(dir, "good.html"), findings: [], previews: [390, 1440].map((width) => ({ file: join(dir, `preview/good-${width}-light.png`), width, mode: "light" })) }]);
  assert.ok(good.json.browser);

  // Without --package the project is the limit, so a file beside the package may be used.
  writeFileSync(join(project, "beside.css"), "p { margin: 0 }");
  writeFileSync(join(dir, "bad.html"), html('<p>Text</p><img src="gone.png">', '<link rel="stylesheet" href="../beside.css">'));
  const both = await runCli(["page", join(dir, "good.html"), join(dir, "bad.html"), ...system]);
  assert.equal(both.code, 1);
  assert.deepEqual(both.json.pages.map((page) => page.findings.map((f) => f.code).sort()), [[], ["axe-image-alt", "file-missing"]]);
  assert.match(both.json.pages[1].findings.find((f) => f.code === "axe-image-alt").detail, /Seen at 320, 390, 768 and 1440 px\.$/);
  await exportTheme(file, project, dir);
  const limited = await runCli(["page", join(dir, "bad.html"), ...system, "--package", dir]);
  assert.deepEqual(limited.json.pages[0].findings.map((f) => f.code).filter((code) => code !== "theme-unused").sort(), ["axe-image-alt", "file-missing", "outside-package"]);
});

test("a sheet is checked in one width", async () => {
  const { project, file, dir } = site("quarry", { "sheet.html": html('<div style="width: 1200px"><p>Colors side by side</p></div>') });
  const { code, json } = await runCli(["page", join(dir, "sheet.html"), "--system", file, "--project", project, "--package", dir, "--sheet"]);
  assert.equal(code, 0, JSON.stringify(json));
  assert.deepEqual(json.pages[0].findings, []);
  assert.deepEqual(json.pages[0].previews.map(({ width, mode }) => [width, mode]), [[1440, "light"], [1440, "dark"]]);
});

test("wrong use and missing parts are named", async () => {
  const { project, file, dir } = site("ferry", { "a.html": html("") });
  const page = join(dir, "a.html");
  const system = ["--system", file, "--project", project];
  writeFileSync(join(dir, "a.txt"), "x");
  for (const [args, message] of [
    [[...system], /needs HTML files/],
    [[page], /--system/],
    [[join(dir, "no.html"), ...system], /not an HTML file/],
    [[join(dir, "a.txt"), ...system], /not an HTML file/],
    [[page, ...system, "--package", join(dir, "no")], /not a folder/],
    [[page, ...system, "--package", tempDir()], /outside the project/],
  ]) {
    const { code, stderr } = await runCli(["page", ...args]);
    assert.equal(code, 2, args.join(" "));
    assert.match(stderr, message);
  }

  // A copy of the plugin without its dependencies.
  const plugin = join(tempDir(), "plugin");
  cpSync(pluginRoot, plugin, { recursive: true, filter: (path) => basename(path) !== "node_modules" });
  const without = await runCli(["page", page, ...system, "--data", tempDir()], { cli: join(plugin, "skills/_shared/scripts/visuals.mjs") });
  assert.equal(without.code, 2);
  assert.match(without.stderr, /setup --pages/);

  // Pages that cannot be used are all named before a browser starts.
  const outside = join(tempDir(), "out.html");
  writeFileSync(outside, html(""));
  symlinkSync(outside, join(dir, "link.html"));
  writeFileSync(join(dir, "huge.html"), "");
  truncateSync(join(dir, "huge.html"), 60_000_000);
  const files = [join(dir, "link.html"), join(dir, "huge.html")];
  const unusable = await runCli(["page", ...files, page, ...system]);
  assert.equal(unusable.code, 1);
  assert.deepEqual(unusable.json.errors.map(({ field }) => field), files);
  assert.ok(!existsSync(join(dir, "preview")));
});

const check = async ({ project, file, dir }, names, options = {}) => {
  const { system, errors } = await loadSystem(file, project);
  assert.ok(system, JSON.stringify(errors));
  return checkPages(browser, system, names.map((name) => join(dir, name)), options);
};

test("equal findings of several widths and modes become one", async () => {
  const css = "<style>p { color: var(--color-muted) } @media (prefers-color-scheme: dark) { p { color: var(--color-line-soft) } } .both { color: var(--color-line-soft) } @media (min-width: 700px) { .low { height: 1em; overflow: hidden } }</style>";
  const [{ findings }] = await check(site("quarry", { "a.html": html('<p>Weak</p><b class="both">Both</b><div class="low">One<br>Two<br>Three</div>', css) }), ["a.html"]);
  assert.deepEqual(findings.map((f) => f.code).sort(), ["axe-color-contrast", "axe-color-contrast", "axe-color-contrast", "text-cut"], JSON.stringify(findings));
  // The colors differ by mode, so both are told.
  const colors = findings.filter((f) => f.code === "axe-color-contrast");
  assert.deepEqual(colors.map((f) => [f.text.includes("Both"), f.detail.match(/Seen at 320, 390, 768 and 1440 px in (\w+)\.$/)?.[1]]).sort(), [[false, "dark"], [true, "dark"], [true, "light"]]);
  assert.match(findings.find((f) => f.code === "text-cut").detail, /Seen at 768 and 1440 px in light and dark\.$/);
});

test("a mode that only another world has is opened as well", async () => {
  const body = '<section data-world="water" style="background: var(--color-surface); color: var(--color-text)"><p>Water</p><p style="color: var(--palette-slate-900)">Lost</p></section>';
  const [{ findings, previews }] = await check(site("quarry", { "a.html": html(body) }, onlyWaterIsDark), ["a.html"], { sheet: true });
  assert.deepEqual(findings.map((f) => f.code), ["axe-color-contrast"], JSON.stringify(findings));
  assert.match(findings[0].detail, /\b1:1\b.*in dark\.$/);
  assert.match(findings[0].text, /Lost/);
  assert.deepEqual(previews.map(({ mode }) => mode), ["light", "dark"]); // Those of the default world come first.
});

test("the same mistake of several elements is counted", async () => {
  const [{ findings }] = await check(site("ferry", { "a.html": html('<img src="gone.svg"><img src="gone.svg"><img src="other.svg">') }), ["a.html"]);
  const pictures = findings.filter((f) => f.code === "axe-image-alt");
  assert.deepEqual(pictures.map((f) => [f.text, /2 elements/.test(f.detail)]), [['img "gone.svg"', true], ['img "other.svg"', false]], JSON.stringify(pictures));
});

const PARTS = `<style>.small, .menu { display: none } @media (max-width: 500px) { .small { display: block } .big { display: none } } #open:checked ~ .menu { display: block }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%) } .jump { position: absolute; left: -200vw } .jump:focus { left: 0 } body { overflow-x: hidden } .up:checked + label { font-weight: var(--weight-title) } .up { opacity: 0 }</style>
  <a class="jump" href="#x">Jump</a><p class="small">For phones</p><p class="big" id="x">For desktops</p><p hidden>Hidden</p><span class="sr">For screen readers</span><details><summary>More</summary><p>In details</p></details><dialog><p>In a dialog</p></dialog>
  <input type="checkbox" class="up" id="up"><label for="up">Labelled</label><select aria-label="Choice"><option>One</option></select><svg width="9" height="9" role="img" aria-label="Sign"><title>Sign</title><defs><text>Unused</text></defs></svg>`;

test("content that no width shows is named once", async () => {
  const menu = '<input type="checkbox" id="open"><label for="open">Menu</label><div class="menu"><p>Secret way</p><button>Go there</button></div>';
  const pages = site("ferry", { "all.html": html(PARTS), "menu.html": html(PARTS + menu) });
  const [all, some] = await check(pages, ["all.html", "menu.html"]);
  assert.deepEqual(all.findings.filter((f) => f.code === "content-unseen"), []);
  const unseen = some.findings.filter((f) => f.code === "content-unseen");
  assert.deepEqual(unseen.map((f) => f.severity), ["warn"], JSON.stringify(some.findings));
  assert.match(unseen[0].detail, /Secret way.*Go there/);
  assert.doesNotMatch(unseen[0].detail.split("The check opens")[0], /phones|desktops|Hidden|readers|Jump|details|dialog|Labelled|Unused|Sign/);
});

test("elements nested too deeply are said in plain words", async () => {
  const [{ findings }] = await check(site("ferry", { "a.html": html(`${"<div>".repeat(5000)}x`) }), ["a.html"], { sheet: true });
  assert.deepEqual(findings.map((f) => f.code), ["page-unchecked"]);
  assert.match(findings[0].detail, /nested/);
  assert.doesNotMatch(findings[0].detail, /CBOR/);
});

test("very many stops end in a hint, and the other checks go on", { timeout: 230_000 }, async () => {
  const links = Array.from({ length: 700 }, (_, i) => `<p><a href="${i}.html">Link ${i}</a></p>`).join("");
  const [{ findings, previews }] = await check(site("quarry", { "a.html": html(`${links}<p class="broad">Broad</p>`, "<style>.broad { width: 500px; max-width: none }</style>") }), ["a.html"]);
  assert.deepEqual(findings.map((f) => [f.code, f.severity]), [["scrolls-sideways", "block"], ["stops-unchecked", "warn"]], JSON.stringify(findings));
  assert.match(findings[1].detail, /first 200 .*keyboard.*320, 390, 768 and 1440 px in light and dark/);
  assert.equal(previews.length, 4);
});

test("texts that never show as text, and those for print, are no hint", async () => {
  const css = '<style>.icon { display: block; width: 44px; height: 44px; text-indent: 100%; white-space: nowrap; overflow: hidden } .icon::before { content: "+" } .paper { display: none } @media print { .paper { display: block } }</style>';
  const body = '<h2 class="icon">Logo words</h2><label for="p">Done</label><progress id="p" value="1" max="2">Half</progress><label for="m">Depth</label><meter id="m" value="0.5">Deep</meter><p><ruby>A<rp>(</rp><rt>b</rt><rp>)</rp></ruby></p><div class="paper"><p>Printed on paper</p></div>';
  const [{ findings }] = await check(site("ferry", { "a.html": html(body, css) }), ["a.html"]);
  assert.deepEqual(findings, []);
});

test("texts that run forever are not cut in any width", async () => {
  const css = "<style>@keyframes run { to { transform: translateX(-50%) } } .belt { overflow: hidden } .track { display: flex; width: max-content; animation: run 30s linear infinite } .track p { flex: none; width: 200px }</style>";
  const [{ findings }] = await check(site("ferry", { "a.html": html(`<div class="belt"><div class="track">${Array.from({ length: 12 }, (_, i) => `<p>Word ${i}</p>`).join("")}</div></div>`, css) }), ["a.html"]);
  assert.deepEqual(findings, []);
});

test("equal hints about contrast become one with a count", async () => {
  const css = "<style>.over { background: linear-gradient(var(--color-field), var(--color-surface)) } .one { color: var(--color-field) }</style>";
  const [{ findings }] = await check(site("ferry", { "a.html": html(`${Array.from({ length: 12 }, (_, i) => `<p class="over">Over ${i}</p>`).join("")}<p class="one">x</p><h2 class="one">y</h2>`, css) }), ["a.html"]);
  assert.deepEqual(findings.map((f) => f.code), ["text-on-picture", "contrast-unmeasured", "contrast-unmeasured"], JSON.stringify(findings));
  assert.match(findings[0].detail, /12 elements.*Over 1.*and 4 more/);
});

test("addresses that the opening and the source both name are reported once", async () => {
  const body = '<p>Text</p><img src="https://example.com/a.png" alt="A"><img src="gone.png" alt="B"><img src="../../out.png" alt="C"><img src="data:image/png;base64,AAAA" alt="D">';
  const [{ findings }] = await check(site("ferry", { "a.html": html(body) }), ["a.html"], { sheet: true });
  assert.deepEqual(findings.map((f) => f.code).sort(), ["blocked-resource", "data-address", "file-missing", "outside-package"]);
});

test("pictures of an earlier check go, others stay", async () => {
  const pages = site("ferry", { "a.html": html("") });
  mkdirSync(join(pages.dir, "preview"));
  for (const name of ["a-390-light.png", "a-768-dark.png", "a-b-390-light.png", "a-photo.png"]) writeFileSync(join(pages.dir, "preview", name), "old");
  await check(pages, ["a.html"], { sheet: true });
  assert.deepEqual(readdirSync(join(pages.dir, "preview")).sort(), [".gitignore", "a-1440-light.png", "a-b-390-light.png", "a-photo.png"]);
});

test("a very long page gets a picture that ends somewhere", async () => {
  const [{ previews }] = await check(site("ferry", { "a.html": html('<div style="height: 90000px"></div>') }), ["a.html"], { sheet: true });
  assert.deepEqual(pngSize(readFileSync(previews[0].file)), [1440, 12_000]);
});

test("unused variables are a hint only when the whole package was handed over", async () => {
  const pages = site("ferry", { "a.html": html(""), "b.html": html('<p style="border: 1px solid var(--color-line)">x</p>') });
  const unusedOf = (result) => result.map(({ findings }) => findings.filter((f) => f.code === "theme-unused"));
  const all = unusedOf(await check(pages, ["a.html", "b.html"], { packageDir: pages.dir }));
  assert.deepEqual(all.map((list) => list.length), [0, 1]);
  assert.equal(all[1][0].severity, "warn");
  assert.match(all[1][0].detail, /--color-accent/);
  assert.doesNotMatch(all[1][0].detail, /--color-(line|text|surface|link)\b(?!-)/);
  assert.deepEqual(unusedOf(await check(pages, ["a.html"], { packageDir: pages.dir })), [[]]);
});

test("a package whose theme does not fit the system gets one warning", async () => {
  const pages = site("quarry", { "a.html": html("") });
  const outdated = async (options) => (await check(pages, ["a.html"], options))[0].findings.filter((f) => f.code === "theme-outdated");
  const only = async (message) => {
    const found = await outdated({ packageDir: pages.dir });
    assert.deepEqual(found.map((f) => [f.severity, f.text]), [["warn", "theme.css"]]);
    assert.match(found[0].detail, message);
  };
  const theme = join(pages.dir, "theme.css");
  await only(/has no exported theme/);
  await exportTheme(pages.file, pages.project, pages.dir);
  writeFileSync(theme, readFileSync(theme, "utf8").replaceAll("\n", "\r\n")); // As Git may check it out.
  assert.deepEqual(await outdated({ packageDir: pages.dir }), []);
  const good = readFileSync(theme);
  writeFileSync(theme, `${good}p { margin: 0 }`);
  await only(/edited/);
  rmSync(theme);
  await only(/theme\.css is missing/);
  writeFileSync(theme, good);

  // The theme shows the default world on every page that names none.
  const index = JSON.parse(readFileSync(pages.file, "utf8"));
  writeFileSync(pages.file, JSON.stringify({ ...index, defaultWorld: "water" }));
  await only(/defaultWorld/);
  const tokens = join(pages.project, "design-system/own.tokens.json");
  const json = JSON.parse(readFileSync(tokens, "utf8"));
  for (let i = 0; i < 9; i++) json.space = { $type: "dimension", ...json.space, [`s${i}`]: { $value: { value: i, unit: "px" } } };
  writeFileSync(tokens, JSON.stringify(json));
  await only(/defaultWorld, tokens\.space\.s0.* and 2 more/);
  assert.deepEqual([await outdated({}), await outdated({ packageDir: pages.dir, sheet: true })], [[], []]);
});

test("a large font file is a hint", async () => {
  const pages = site("ferry", { "a.html": html("") });
  const { system } = await loadSystem(pages.file, pages.project);
  const font = system.fonts.find((entry) => !entry.installed).file;
  mkdirSync(join(pages.dir, "fonts"));
  const exported = join(pages.dir, "fonts", font.split("/").at(-1));
  cpSync(font, exported);
  truncateSync(exported, 400_000);
  const [{ findings }] = await checkPages(browser, system, [join(pages.dir, "a.html")], { packageDir: pages.dir, sheet: true });
  assert.deepEqual(findings.map(({ code, severity }) => [code, severity]), [["font-large", "warn"]]);
  assert.match(findings[0].detail, /400 KB/);
});

test("a page that takes too long ends in a finding, and the next one is checked", { timeout: 60_000 }, async () => {
  const slow = html(`<p>${"word ".repeat(1_200_000)}</p>`); // A fast computer checks a tenth of it in two seconds.
  const pages = site("ferry", { "slow.html": slow, "good.html": html("") });
  const started = performance.now();
  const [first, second] = await check(pages, ["slow.html", "good.html"], { sheet: true, seconds: 6 });
  assert.ok(first.findings.length && first.findings.every((f) => f.code === "page-unchecked"));
  assert.ok(first.findings.some((f) => /too long/.test(f.detail)));
  assert.deepEqual(second.findings.map((f) => f.code), []);
  assert.ok(performance.now() - started < 30_000);

  // Also when the time is up while a page is still opening, nothing of it stays behind.
  const before = browser.contexts().length;
  const [late] = await check(pages, ["good.html"], { seconds: 0.001 });
  assert.ok(late.findings.length && late.findings.every((f) => f.code === "page-unchecked"));
  await new Promise((done) => setTimeout(done, 4000));
  assert.equal(browser.contexts().length, before);
});
