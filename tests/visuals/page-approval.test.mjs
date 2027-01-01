import assert from "node:assert/strict";
import fs, { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, mock, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { approvePages, comparePages, readApproval } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/page-approval.mjs";
import { checkPages } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/pages.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { conflict, copySystem, exportTheme, filesIn, onlyWaterIsDark, pngSize, runCli, tempDir } from "./helpers.mjs";

let browser;
let info;
before(async () => ({ browser, info } = await launch()));
after(() => browser?.close());

const html = (body, head = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page</title><link rel="stylesheet" href="theme.css"><style>body { background: var(--color-surface); color: var(--color-text); font: var(--size-body)/1.5 var(--font-body) }</style>${head}</head><body><main><h1>Title</h1>${body}</main></body></html>`;

// A project whose website has these pages. `pages` maps paths in the folder to their content.
function website(name, pages = {}, change) {
  const { project, file } = copySystem(name, change);
  const site = join(project, "design-system/website");
  for (const [path, content] of Object.entries(pages)) {
    mkdirSync(dirname(join(site, path)), { recursive: true });
    writeFileSync(join(site, path), content);
  }
  const screens = join(site, "screens");
  const paths = (names) => names.map((path) => join(site, path));
  // As the command does it, but in the browser of this file. Sheets, because one width is enough for most cases.
  const run = async (work, names, options) => {
    const { system, errors } = await loadSystem(file, project);
    assert.deepEqual(errors, []);
    const { entries, findings } = readApproval(screens);
    assert.deepEqual(findings, []);
    return work(system, paths(names), { packageDir: site, sheet: true, screens, entries: entries ?? {}, ...options });
  };
  return {
    project,
    file,
    site,
    screens,
    approve: (names, options) => run((system, files, all) => approvePages(browser, info, system, files, all), names, options),
    compare: (names, options) => run((system, files, all) => comparePages(browser, info, system, files, all), names, options),
    cli: (names, ...options) => runCli(["page", ...paths(names), "--system", file, "--project", project, "--package", site, "--screens", screens, ...options]),
    record: () => JSON.parse(readFileSync(join(screens, "approved.json"), "utf8")),
    theme: (...options) => exportTheme(file, project, site, ...options),
    put: (path, content) => writeFileSync(join(site, path), content),
  };
}
// Replaces a function of the file system for everybody. `change` gets the real one and its arguments.
async function withFs(name, change, use) {
  const real = fs[name];
  mock.method(fs, name, (...args) => change((...own) => real(...own), ...args));
  syncBuiltinESMExports();
  try {
    return await use();
  } finally {
    mock.restoreAll();
    syncBuiltinESMExports();
  }
}
const codes = ({ findings }) => findings.map((f) => f.code);
const recolor = ({ project }, name, from, to) => {
  const file = join(project, name);
  const text = readFileSync(file, "utf8");
  assert.ok(text.includes(from));
  writeFileSync(file, text.replace(from, to));
};
const FERRY = "design-system/system.tokens.json";

test("the command approves a page and then names a changed color and a moved element, with pictures", { timeout: 240_000 }, async () => {
  const made = website("ferry");
  cpSync(fileURLToPath(new URL("fixtures/pages/ferry", import.meta.url)), made.site, { recursive: true });
  await made.theme();
  const none = await made.cli(["trip.html"], "--compare");
  assert.equal(none.code, 2);
  assert.match(none.stderr, /ever approved.*--approve/);

  const approved = await made.cli(["trip.html"], "--approve");
  assert.equal(approved.code, 0, JSON.stringify(approved));
  const pictures = ["trip-390-light.png", "trip-1440-light.png"];
  assert.deepEqual([approved.json.written, approved.json.removed, approved.json.findings], [[...pictures, "approved.json"], [], []]);
  assert.deepEqual(readdirSync(made.screens).sort(), [...pictures, "approved.json"].sort());
  assert.deepEqual(pictures.map((name) => pngSize(readFileSync(join(made.screens, name)))[0]), [390, 1440]);
  assert.ok(!existsSync(join(made.site, "preview")));

  // Nothing in the record belongs to this computer or this moment.
  const text = readFileSync(join(made.screens, "approved.json"), "utf8");
  const { pages } = JSON.parse(text);
  assert.deepEqual(Object.keys(pages), ["../trip.html"]);
  const { pluginVersion, browser: engine, systemVersion, sheet, look, layouts } = pages["../trip.html"];
  assert.deepEqual([sheet, systemVersion, Object.keys(engine), Object.keys(layouts)], [false, "1.0.0", ["kind", "version"], ["390-light", "1440-light"]]);
  assert.ok(pluginVersion && look["roles.main.light.accent"] === "#1d4b5c");
  assert.ok(!text.includes(made.project) && !/\d{4}-\d\d-\d\d/.test(text));

  // A copy of it all in another place compares as well.
  const [before, copy] = [filesIn(made.project), join(tempDir(), "elsewhere")];
  cpSync(made.project, copy, { recursive: true });
  const moved = join(copy, "design-system/website");
  const same = await runCli(["page", join(moved, "trip.html"), "--system", join(copy, "design-system/design-system.json"), "--project", copy, "--compare", "--screens", join(moved, "screens")]);
  assert.deepEqual([same.code, same.json.pages[0].findings, same.json.pages[0].pictures], [0, [], []]);
  recolor(made, FERRY, "#1d4b5c", "#204f60");
  appendFileSync(join(made.site, "trip.css"), "\nh1 { position: relative; left: 12px }\n");
  const changed = filesIn(made.project);
  assert.equal(changed.length, before.length);
  const { code, json } = await made.cli(["trip.html"], "--compare");
  assert.equal(code, 1);
  const [page] = json.pages;
  const color = page.findings.filter((f) => f.code === "look-changed");
  assert.ok(color.some((f) => f.text === "roles.main.light.accent" && f.detail === "Approved: #1d4b5c. Now: #204f60."), JSON.stringify(color));
  assert.ok(color.some((f) => f.text === "tokens.color.river"));
  const [shifted] = page.findings.filter((f) => f.code === "sample-shifted");
  assert.match(shifted.text, /h1\[\d+\]/);
  assert.match(shifted.detail, /Approved: x .*Now: x .*Seen at 390 and 1440 px\.$/);
  assert.deepEqual(page.pictures.map(({ width, mode, approved: old }) => [width, mode, old]), [[390, "light", join(made.screens, pictures[0])], [1440, "light", join(made.screens, pictures[1])]]);
  for (const { approved: old, now, width } of page.pictures) {
    assert.ok(!now.startsWith(made.project), now);
    assert.equal(pngSize(readFileSync(now))[0], width);
    assert.ok(!readFileSync(old).equals(readFileSync(now)));
  }
  assert.deepEqual(filesIn(made.project), changed);
});

test("an approval stops if the exported theme does not fit the system", async () => {
  const made = website("ferry", { "a.html": html('<p style="font-size: var(--size-huge)">Text</p>') });
  const tokens = join(made.project, FERRY);
  const change = (work) => {
    const json = JSON.parse(readFileSync(tokens, "utf8"));
    work(json);
    writeFileSync(tokens, JSON.stringify(json));
  };
  const addHuge = (json) => (json.size.web.huge = { phone: { $value: { value: 40, unit: "px" } }, desktop: { $value: { value: 60, unit: "px" } } });
  await made.theme();
  change(addHuge);
  const refused = await made.cli(["a.html"], "--approve");
  assert.deepEqual([refused.code, refused.json.written], [1, []]);
  const outdated = refused.json.pages[0].findings.filter((f) => f.severity === "block");
  assert.deepEqual(outdated.map((f) => [f.code, f.text]), [["theme-outdated", "theme.css"]], JSON.stringify(outdated));
  assert.match(outdated[0].detail, /tokens\.size\.web\.huge\.phone/);
  assert.ok(!existsSync(made.screens));
  await made.approve(["a.html"]); // A sheet belongs to no package that is handed over.

  await made.theme();
  const approved = await made.cli(["a.html"], "--approve");
  assert.deepEqual([approved.code, approved.json.written.length], [0, 3], JSON.stringify(approved.json));

  // With this color the theme cannot be exported at all.
  change((json) => (json.role.main.light["link-visited"].$value = json.role.main.light.field.$value));
  const weak = await made.cli(["a.html"], "--approve");
  assert.deepEqual([weak.code, weak.json.pages[0].findings.filter((f) => f.severity === "block").map((f) => f.code)], [1, ["theme-outdated"]]);
  assert.match(weak.json.pages[0].findings.find((f) => f.code === "theme-outdated").detail, /roles\.main\.light\.link-visited/);
  const compared = await made.cli(["a.html"], "--compare");
  assert.deepEqual([...new Set(codes(compared.json.pages[0]))], ["look-changed"]);
});

test("each mode has its picture, and the values of each page are its own", async () => {
  const made = website("quarry", { "a.html": html("<p>One</p>"), "b.html": html("<p>Two</p>") });
  await made.approve(["a.html", "b.html"]);
  const first = readFileSync(join(made.screens, "approved.json"), "utf8");
  await made.approve(["b.html", "a.html"]);
  assert.equal(readFileSync(join(made.screens, "approved.json"), "utf8"), first); // Git has nothing to show.
  const views = ["1440-light", "1440-dark"];
  assert.deepEqual(Object.keys(made.record().pages["../a.html"].layouts), views);

  const index = JSON.parse(readFileSync(made.file, "utf8"));
  writeFileSync(made.file, JSON.stringify({ ...index, defaultWorld: "water" }));
  const both = await made.compare(["a.html", "b.html"]);
  for (const page of both.pages) {
    assert.deepEqual(page.findings.map((f) => [f.code, f.text, f.detail]), [["look-changed", "defaultWorld", "Approved: stone. Now: water."]]);
    assert.deepEqual(page.pictures.map(({ width, mode }) => `${width}-${mode}`), views);
    assert.ok(page.pictures.every(({ approved, now }) => existsSync(approved) && existsSync(now)));
  }
  assert.equal(new Set(both.pages.flatMap((page) => page.pictures.map(({ now }) => now))).size, 4);

  const kept = readFileSync(join(made.screens, "b-1440-light.png"));
  await made.approve(["a.html"]);
  assert.ok(readFileSync(join(made.screens, "b-1440-light.png")).equals(kept));
  const again = await made.compare(["a.html", "b.html"]);
  assert.deepEqual(again.pages.map(codes), [[], ["look-changed"]]);

  // The system loses a mode. The next approval removes the pictures of it.
  const tokens = join(made.project, "design-system/own.tokens.json");
  const json = JSON.parse(readFileSync(tokens, "utf8"));
  for (const world of Object.values(json.role)) if (world?.dark) delete world.dark;
  writeFileSync(tokens, JSON.stringify(json));
  for (const world of Object.values(index.worlds)) Object.assign(world, { modes: ["light"], logos: {} });
  writeFileSync(made.file, JSON.stringify(index));
  const [{ pictures }] = (await made.compare(["b.html"])).pages;
  assert.deepEqual(pictures.map(({ mode, approved, now }) => [mode, Boolean(approved), Boolean(now)]), [["light", true, true], ["dark", true, false]]);
  const result = await made.approve(["b.html"]);
  assert.deepEqual(result.removed, ["b-1440-dark.png"]);
  assert.deepEqual(readdirSync(made.screens).sort(), ["a-1440-dark.png", "a-1440-light.png", "approved.json", "b-1440-light.png"]);
});

test("an approval from before a mode was opened says which pictures it lacks", async () => {
  const made = website("quarry", { "a.html": html('<p data-world="water">Water</p>') }, onlyWaterIsDark);
  assert.deepEqual((await made.approve(["a.html"])).written, ["a-1440-light.png", "a-1440-dark.png", "approved.json"]);
  const record = made.record();
  delete record.pages["../a.html"].layouts["1440-dark"];
  made.put("screens/approved.json", JSON.stringify(record));
  rmSync(join(made.screens, "a-1440-dark.png"));
  const [{ findings, pictures }] = (await made.compare(["a.html"])).pages;
  assert.deepEqual(findings.map((f) => [f.code, f.severity, f.text]), [["sample-unapproved", "warn", "../a.html"]]);
  assert.match(findings[0].detail, /approved without .*1440 px in dark/);
  assert.deepEqual(pictures.map(({ mode, approved, now }) => [mode, Boolean(approved), Boolean(now)]), [["light", true, true], ["dark", false, true]]);
  await made.approve(["a.html"]);
  assert.deepEqual(codes((await made.compare(["a.html"])).pages[0]), []);
});

test("a comparison says once that another browser or plugin made the approval", async () => {
  const made = website("ferry", { "a.html": html("<p>A</p>"), "b.html": html("<p>B</p>"), "c.html": html("<p>C</p>") });
  await made.approve(["a.html", "b.html", "c.html"]);
  assert.deepEqual((await made.compare(["a.html"])).findings, []);
  const record = made.record();
  for (const name of ["a", "b"]) record.pages[`../${name}.html`].pluginVersion = "0.0.1";
  delete record.pages["../c.html"].browser; // Somebody has repaired the record by hand.
  made.put("screens/approved.json", JSON.stringify(record));
  const { code, json } = await made.cli(["a.html", "b.html", "c.html"], "--compare");
  assert.deepEqual([code, json.findings.map((f) => [f.code, f.severity, f.text])], [0, [["samples-stale", "warn", "../a.html, ../b.html"]]]);
  assert.match(json.findings[0].detail, /plugin 0\.0\.1,/);
  assert.deepEqual(json.pages.map(({ findings, pictures }) => [findings, pictures]), Array(3).fill([[], []])); // No pictures to look at for a hint alone.
});

test("a page that is gone leaves with its pictures and nothing else, and a page may move", async () => {
  const made = website("ferry", { "pages/old.html": html("<p>Old</p>"), "pages/index.html": html("<p>Home</p>"), "c.html": html("<p>Other</p>") });
  await made.approve(["pages/old.html", "pages/index.html"]);
  const own = ["old-768-light.png", "old-1440-light-2.png", "old-1440-dark.png", "notes.txt"];
  for (const name of own) writeFileSync(join(made.screens, name), "mine");
  rmSync(join(made.site, "pages/old.html"));
  renameSync(join(made.site, "pages/index.html"), join(made.site, "index.html"));
  const { code, json, stderr } = await made.cli(["index.html", "c.html"], "--approve", "--sheet");
  assert.deepEqual([code, json?.removed], [0, ["old-1440-light.png"]], stderr);
  assert.deepEqual(readdirSync(made.screens).sort(), [...own, "approved.json", "c-1440-light.png", "index-1440-light.png"].sort());
  assert.deepEqual(Object.keys(made.record().pages), ["../c.html", "../index.html"]);
});

test("one page with a blocking finding stops the approval of all", async () => {
  const made = website("ferry", { "good.html": html("<p>Text</p>"), "bad.html": html('<img src="gone.png">') });
  const before = filesIn(made.project);
  const first = await made.cli(["good.html", "bad.html"], "--approve", "--sheet");
  assert.equal(first.code, 1);
  assert.deepEqual([first.json.written, first.json.removed, codes(first.json.pages[1]).sort()], [[], [], ["axe-image-alt", "file-missing"]]);
  assert.deepEqual(filesIn(made.project), before);
  await made.approve(["good.html"]);
  const approved = filesIn(made.screens);
  rmSync(join(made.site, "good.html")); // Even what is outdated stays then.
  await made.approve(["bad.html"]);
  assert.deepEqual(filesIn(made.screens), approved);
});

test("an approval that cannot be written completely leaves the old one", async () => {
  const made = website("ferry", { "a.html": html("<p>One</p>"), "gone.html": html("") });
  await made.approve(["a.html", "gone.html"]);
  rmSync(join(made.site, "gone.html"));
  made.put("a.html", html("<p>Another</p>"));
  made.put("b.html", html("<p>New</p>"));
  mkdirSync(join(made.screens, "b-1440-light.png")); // Stands in the way of the second picture.
  writeFileSync(join(made.screens, "b-1440-light.png/mine.txt"), "mine");
  const contents = () => readdirSync(made.screens, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => [e.name, readFileSync(join(e.parentPath, e.name), "latin1")]).sort();
  const before = contents();
  const { code, stderr } = await made.cli(["a.html", "b.html"], "--approve", "--sheet", "--replace", "b-1440-light.png");
  assert.equal(code, 2);
  assert.match(stderr, /could not be written.*earlier approval/s);
  assert.doesNotMatch(stderr, /^\s+at /m);
  assert.deepEqual(contents(), before);
  assert.deepEqual(readdirSync(made.screens).sort(), ["a-1440-light.png", "approved.json", "b-1440-light.png", "gone-1440-light.png"]);
});

test("pictures the tool did not record are never replaced unasked", async () => {
  const made = website("ferry", { "hero.html": html("<p>Hero</p>"), "b.html": html("<p>B</p>"), "screens/hero-1440-light.png": "mine" });
  const before = filesIn(made.project);
  const refused = await made.cli(["hero.html", "b.html"], "--approve", "--sheet");
  assert.deepEqual([refused.code, refused.json?.written, refused.json?.findings.map((f) => [f.code, f.severity, f.text])], [1, [], [["picture-foreign", "block", "hero-1440-light.png"]]], refused.stderr);
  assert.match(refused.json.findings[0].detail, /another folder.*--replace/);
  assert.deepEqual(filesIn(made.project), before);
  for (const [options, message] of [
    [["--approve", "--replace", "other.png"], /other\.png is not among/],
    [["--compare", "--replace", "hero-1440-light.png"], /--replace needs --approve/],
  ]) {
    const { code, stderr } = await made.cli(["hero.html"], "--sheet", ...options);
    assert.equal(code, 2);
    assert.match(stderr, message);
  }
  rmSync(join(made.screens, "hero-1440-light.png"));
  await made.approve(["hero.html", "b.html"]);

  // The repair of a damaged record: remove it, and approve everything again.
  rmSync(join(made.screens, "approved.json"));
  const names = ["hero-1440-light.png", "b-1440-light.png"];
  assert.deepEqual((await made.approve(["hero.html", "b.html"])).findings.map((f) => f.text), [names.join(", ")]);
  const repaired = await made.cli(["hero.html", "b.html"], "--approve", "--sheet", ...names.flatMap((name) => ["--replace", name]));
  assert.deepEqual([repaired.code, repaired.json?.written], [0, [...names, "approved.json"]], repaired.stderr);
});

test("an approval that breaks off anywhere loses nothing, and what stays behind is named", async () => {
  const made = website("ferry", { "a.html": html("<p>A</p>"), "b.html": html("<p>B</p>"), "old.html": html("<p>Old</p>") });
  await made.approve(["a.html", "b.html", "old.html"]);
  rmSync(join(made.site, "old.html"));
  const [a, b, old] = ["a", "b", "old"].map((name) => join(made.screens, `${name}-1440-light.png`));
  const [oldA, oldB] = [a, b].map((file) => readFileSync(file));
  for (const name of ["a.html", "b.html"]) made.put(name, html("<p>Changed</p>"));

  // The record cannot be written, and then the first step of undoing fails as well.
  const place = join(made.screens, "approved.json");
  let failed = 0;
  const breaks = (real, from, to) => {
    if (to === place) throw new Error("disk full");
    if (to === b && /old-b/.test(from) && ++failed) throw new Error("still full");
    return real(from, to);
  };
  const error = await withFs("renameSync", breaks, () => made.approve(["a.html", "b.html"]).then(() => null, (reason) => reason));
  assert.equal(failed, 1);
  assert.match(error.message, /disk full/);
  const [kept] = readdirSync(made.screens).filter((name) => name.startsWith(".approval-"));
  assert.ok(kept && error.message.includes(join(made.screens, kept)), error.message);
  assert.doesNotMatch(error.message, /Nothing has changed/);
  assert.ok(readFileSync(a).equals(oldA)); // The other steps went on.
  assert.ok(readFileSync(join(made.screens, kept, "old-b-1440-light.png")).equals(oldB));
  assert.ok(existsSync(old));

  // The next approval names the folder. What is outdated goes only after the record is there.
  const removals = [];
  const watch = (real, path, ...rest) => {
    if (path === old) removals.push(Object.keys(made.record().pages));
    if (/\.approval-/.test(path)) throw new Error("busy");
    return real(path, ...rest);
  };
  const done = await withFs("rmSync", watch, () => made.approve(["a.html", "b.html"]));
  assert.deepEqual(removals, [["../a.html", "../b.html"]]);
  assert.deepEqual([done.written.length, done.removed], [3, ["old-1440-light.png"]]);
  const folders = readdirSync(made.screens).filter((name) => name.startsWith(".approval-"));
  assert.equal(folders.length, 2); // The clean-up failed, the approval did not.
  assert.deepEqual(done.findings.map((f) => [f.code, f.severity, f.text]), folders.map((name) => ["approval-leftover", "warn", name]));
  assert.ok(existsSync(join(made.screens, kept, "old-b-1440-light.png")));

  // An outdated picture that cannot be removed does not undo the approval either.
  rmSync(join(made.site, "b.html"));
  const stuck = await withFs("rmSync", (real, path, ...rest) => {
    if (path === b) throw new Error("busy");
    return real(path, ...rest);
  }, () => made.approve(["a.html"]));
  assert.deepEqual([stuck.removed, stuck.findings.map((f) => f.text).includes("b-1440-light.png")], [[], true]);
  assert.deepEqual(Object.keys(made.record().pages), ["../a.html"]);
});

test("an approved picture that is missing is named", async () => {
  const made = website("ferry", { "a.html": html("<p>One</p>") });
  await made.approve(["a.html"]);
  rmSync(join(made.screens, "a-1440-light.png"));
  const { code, json } = await made.cli(["a.html"], "--compare");
  assert.equal(code, 0);
  const [{ findings, pictures }] = json.pages;
  assert.deepEqual(findings.map((f) => [f.code, f.severity, f.text]), [["picture-missing", "warn", "a-1440-light.png"]]);
  assert.deepEqual(pictures.map(({ approved, now }) => [approved, existsSync(now)]), [[null, true]]);
});

test("a comparison opens pages as they were approved and only says what changed", async () => {
  const wide = '<div style="width: 1200px"><p>Colors side by side</p></div>';
  const made = website("ferry", { "sheet.html": html(wide), "a.html": html('<p id="p">Text</p><details><summary>More</summary><p>Inside</p></details><form><label for="children">Children</label><input id="children"></form>'), "new.html": html("<p>New</p>") });
  await made.approve(["sheet.html", "a.html"]);
  // The option was forgotten: still one width. The new page has two, and no approval.
  const calm = await made.compare(["sheet.html", "a.html", "new.html"], { sheet: false });
  assert.deepEqual(calm.pages.map(codes), [[], [], ["sample-unapproved"]], JSON.stringify(calm.pages.map((page) => page.findings)));
  assert.equal(calm.pages[2].findings[0].severity, "warn");
  assert.deepEqual(calm.pages.map((page) => page.pictures.map(({ width, approved, now }) => [width, approved, existsSync(now)])), [[], [], [[390, null, true], [1440, null, true]]]);

  // A weak color and a missing alternative text belong to the check. A picture that is gone changes what one sees.
  made.put("a.html", html('<b>New</b><p id="p" style="color: var(--color-field)">Text</p><img src="gone.png">'));
  made.put("sheet.html", html(`${wide}<form><input id="parentNode"></form>`)); // Takes the place of what the measuring needs.
  const { pages } = await made.compare(["a.html", "sheet.html"], { sheet: false });
  assert.deepEqual(pages[0].pictures.map(({ width }) => width), [1440]);
  assert.deepEqual([...new Set(codes(pages[0]))].sort(), ["file-missing", "sample-changed", "sample-shifted"], JSON.stringify(pages[0].findings));
  assert.ok(pages[0].findings.some((f) => /b\[\d\] New/.test(f.text) && /new/.test(f.detail)));
  assert.deepEqual(codes(pages[1]), ["page-unchecked"]);
});

test("an element that is gone at one width and new at another is told as both", async () => {
  const hide = (query) => html('<p class="x">Here</p><p>End</p>', `<style>@media (${query}) { .x { visibility: visible; display: none } }</style>`);
  const made = website("ferry", { "a.html": hide("max-width: 500px") });
  await made.theme();
  await made.approve(["a.html"], { sheet: false });
  made.put("a.html", hide("min-width: 501px"));
  const [{ findings }] = (await made.compare(["a.html"])).pages;
  const told = findings.filter((f) => /Here/.test(f.text)).map((f) => f.detail);
  assert.deepEqual(told.sort(), ["This element is gone. Seen at 1440 px.", "This element is new. Seen at 390 px."]);
});

test("a damaged approval is a finding, and nothing replaces it", async () => {
  const made = website("ferry", { "a.html": html("<p>One</p>") });
  await made.approve(["a.html"]);
  const file = join(made.screens, "approved.json");
  const good = made.record();
  const [entry] = Object.values(good.pages);
  const withEntry = (change) => ({ pages: { "../a.html": { ...entry, ...change } } });
  const layout = entry.layouts["1440-light"];
  for (const wrong of [
    conflict,
    [],
    {},
    { pages: { "../a.html": null } },
    { pages: { [join(made.site, "a.html")]: entry } },
    { pages: { "../a.txt": entry } },
    withEntry({ look: { a: 5 } }),
    withEntry({ look: undefined }),
    withEntry({ sheet: "no" }),
    withEntry({ layouts: undefined }),
    withEntry({ layouts: { "../x": layout } }),
    withEntry({ layouts: { "1440-light": [null] } }),
    withEntry({ layouts: { "1440-light": [{ ...layout[0], x: "1" }] } }),
    withEntry({ layouts: { "1440-light": [{ ...layout[0], key: 1 }] } }),
  ]) {
    writeFileSync(file, typeof wrong === "string" ? wrong : JSON.stringify(wrong));
    const { entries, findings } = readApproval(made.screens);
    assert.deepEqual([entries, findings.map((f) => [f.code, f.severity, f.text])], [null, [["approval-damaged", "block", file]]], JSON.stringify(wrong).slice(0, 200));
  }
  // The record of something else must not be removed.
  for (const other of [{ pluginVersion: "0.3.0", layouts: {} }, []]) {
    writeFileSync(file, JSON.stringify(other));
    const [{ code, detail }] = readApproval(made.screens).findings;
    assert.equal(code, "approval-damaged");
    assert.match(detail, /belongs to something else.*another folder/);
    assert.doesNotMatch(detail, /remove/i);
  }
  writeFileSync(file, conflict);
  assert.match(readApproval(made.screens).findings[0].detail, /remove this file/);
  const before = filesIn(made.screens);
  for (const mode of ["--approve", "--compare"]) {
    const { code, json, stderr } = await made.cli(["a.html"], mode);
    assert.deepEqual([code, stderr, json.pages, codes(json)], [1, "", [], ["approval-damaged"]]);
  }
  assert.deepEqual(filesIn(made.screens), before);
});

test("wrong use is named before anything is written", async () => {
  const page = html("<p>Text</p>");
  const made = website("ferry", { "index.html": page, "Index.htm": page, "notes/index.html": page });
  const { project, site, file, screens } = made;
  const command = (names, ...options) => runCli(["page", ...names.map((name) => join(site, name)), "--system", file, "--project", project, ...options]);
  symlinkSync(tempDir(), join(site, "away"));
  const before = filesIn(project);
  for (const [names, options, message] of [
    [["index.html"], ["--approve", "--compare", "--screens", screens], /either --approve or --compare/],
    [["index.html"], ["--approve"], /needs? --screens/],
    [["index.html"], ["--compare"], /needs? --screens/],
    [["index.html"], ["--screens", screens], /--approve or --compare/],
    [["index.html"], ["--approve", "--screens", tempDir()], /outside the project/],
    [["index.html"], ["--approve", "--screens", join(site, "away/new")], /outside the project/],
    [["index.html"], ["--approve", "--screens", join(site, "index.html")], /not a folder/],
    [["index.html"], ["--approve", "--screens", join(site, "preview")], /preview/],
    [["index.html"], ["--approve", "--screens", site], /holds the page .*index\.html/],
    [["notes/index.html"], ["--compare", "--screens", site], /holds the page .*notes\/index\.html/],
    [["index.html", "notes/index.html"], ["--approve", "--screens", screens], /website\/index\.html and .*notes\/index\.html/],
    [["index.html", "Index.htm"], ["--approve", "--screens", screens], /index\.html and .*Index\.htm/],
  ]) {
    const { code, stderr } = await command(names, ...options);
    assert.equal(code, 2, options.join(" "));
    assert.match(stderr, message);
  }
  assert.deepEqual(filesIn(project), before);

  await made.approve(["index.html"]);
  const approved = filesIn(screens);
  const against = await made.cli(["notes/index.html"], "--approve");
  assert.equal(against.code, 2);
  assert.match(against.stderr, /notes\/index\.html and .*website\/index\.html/);
  const twice = await made.cli(["index.html", "notes/index.html"], "--compare");
  assert.equal(twice.code, 2);
  assert.deepEqual(filesIn(screens), approved);
});

test("files in preview/ and among the approved pictures are no pages of the package", async () => {
  const made = website("ferry", { "a.html": html(""), "preview/b.html": html(""), "screens/c.html": html("") });
  await made.theme();
  const { pages } = await made.approve(["a.html"], { sheet: false });
  assert.deepEqual(codes(pages[0]), ["theme-unused"]);
  const { system } = await loadSystem(made.file, made.project);
  const [page] = await checkPages(browser, system, [join(made.site, "a.html")], { packageDir: made.site });
  assert.deepEqual(codes(page), []); // Without the folder of the pictures, c.html is a page like any other.
});
