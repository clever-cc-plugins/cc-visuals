import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { checkWork } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-work.mjs";
import { colorsIn, familiesIn } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/find-colors.mjs";
import { listFiles } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/project-files.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem, tempDir } from "./helpers.mjs";

// A hook of Git names its own repository in the environment, and the one of a test is meant here.
const git = (dir, ...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe", env: Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_"))) });

function write(dir, files) {
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}
const paper = (value) => ({ color: { $type: "color", paper: { $value: value } } });

// Checks files that lie beside a copy of a system. `tokens` changes its token file.
async function check(files, { name = "ferry", tokens = () => {}, accepted } = {}) {
  const { project, file } = copySystem(name, name === "ferry" ? { "design-system/system.tokens.json": tokens } : {});
  write(project, files);
  const { system, errors } = await loadSystem(file, project);
  assert.deepEqual(errors, []);
  const listed = listFiles(project, { skip: [realpathSync(join(project, "design-system"))] });
  const work = checkWork(system, { files: listed.files, accepted });
  return { ...work, skipped: [...listed.skipped, ...work.skipped], project };
}
const hexes = (text, extension) => colorsIn(text, extension).map(({ hex }) => hex);
const families = (text, extension) => familiesIn(text, extension).map(({ family }) => family);
const each = (find, cases) => {
  for (const [text, extension, expected] of cases) assert.deepEqual(find(text, extension), expected, `${extension}: ${text}`);
};

// What is a color

test("the number of a ticket and a link are no colors", () => {
  each(hexes, [
    ["See #123 and #1234, also #fab.", ".md", []],
    ["/* #123 and #fab */ a { color: #456 }", ".css", ["#445566"]],
    ["a { } // see #123, don't\nb { color: #456 }", ".scss", ["#445566"]],
    ["<!-- #123 --><p>Ticket #123</p><a title='Ticket #123'>x</a>", ".html", []],
    ["// #123\nconst a = '#fab';", ".js", []],
    ["[up](#facade) [up](<#facade>)\n\n[up]: #facade\n", ".md", []],
    ['<a href="#facade"> <a href=#facade> <use xlink:href=\'#facade\'/> <a href="p.html#facade"> <a href="/#facade"> <b data-target="#add">', ".html", []],
    ['<rect fill="url(#facade)"/><rect fill="url(\'#fab\')"/><rect style="fill:url(&quot;#facade&quot;)"/>', ".svg", []],
    ['{ "href": "#facade" }', ".json", []],
    ["<script>document.querySelector('#add'); $(\"#fade\")</script>", ".html", []],
    ["<a href={'#facade'}>", ".jsx", []],
    ["&#123456; x#facade0 1#facade /#facade #facade-wide #facade0facade0", ".md", []],
  ]);
});

test("a color whose name only sounds like a link is a color", () => {
  each(hexes, [
    [":root { --chart-target: #e63946; --href: #abc }", ".css", ["#e63946", "#aabbcc"]],
    ['{ "actual": "#1d4b5c", "target": "#e63946", "hash": "#abcdef" }', ".json", ["#1d4b5c", "#e63946", "#abcdef"]],
    ["line(target='#e63946', hash = '#abcdef'); location.hash = '#facade'", ".js", ["#e63946", "#abcdef"]],
  ]);
});

test("the name of an element in a style sheet is no color", () => {
  each(hexes, [
    ["#facade { color: #abc } #add:hover, #cafe .x > b { margin: 0 }", ".css", ["#aabbcc"]],
    ["@media print { #facade { color: #abcdef } }", ".css", ["#abcdef"]],
    [".a { #facade { color: #abc } @include box(#fff) { top: 0 } }", ".scss", ["#aabbcc", "#ffffff"]],
    ["#facade\n  color: #abc\n.a #add\n  border: 1px solid #def", ".sass", ["#aabbcc", "#ddeeff"]],
    ["<style>#facade { color: #abc }</style>", ".html", ["#aabbcc"]],
  ]);
});

test("a code of six digits without a letter counts, unless it is the text of a link", () => {
  each(hexes, [
    ["| Ink | #333333 |", ".md", ["#333333"]],
    ["`#123456`", ".md", ["#123456"]],
    ["[#123456](https://example.org/1) and [#123457][tickets]", ".md", []],
    ["class='bg-[#123456]'", ".jsx", ["#123456"]],
  ]);
});

test("colors in all notations, with their text and line", () => {
  assert.deepEqual(colorsIn("a {\n  color: #FAB;\n  background: rgba(251,250,247,.5) }\n\nb { color: #FBFAF7cc }", ".css"), [
    { text: "#FAB", hex: "#ffaabb", line: 2 },
    { text: "rgba(251,250,247,.5)", hex: "#fbfaf7", line: 3 },
    { text: "#FBFAF7cc", hex: "#fbfaf7", line: 5 },
  ]);
  each(hexes, [
    ["hsl(0 100% 50%) oklch(1 0 0) oklab(0 0 0 / 50%) rgb(\n  1,\n  2, 3)", ".py", ["#ff0000", "#ffffff", "#000000", "#010203"]],
    ["rgb(var(--x)) rgb(1, 2) my-rgb(1,2,3) rgb(1 2 3", ".css", []],
    ["<p style='border:1px solid #123'>#abc</p><script>x = '#123'</script>", ".html", ["#112233", "#aabbcc", "#112233"]],
    ["<style>a { color: #abc }</style><script>x = '#abc'</script>", ".vue", ["#aabbcc"]],
    ["linear-gradient(#ffffff,#000000)", ".ts", ["#ffffff", "#000000"]],
  ]);
});

test("named colors count where a color is painted", () => {
  each(hexes, [
    ["a { color: Crimson; background: url(red.png) tan; border: 1px solid var(--red, teal) }", ".css", ["#dc143c", "#d2b48c", "#008080"]],
    ["a { color: black; fill: none; stroke: white; background: transparent; outline-color: currentColor }", ".css", []],
    ["a { color: $red; background: @tan; transition: color red; content: 'red'; --x: red } .red { top: 0 } color:hover { top: 0 }", ".scss", []],
    ["/* color: red; */", ".css", []],
    ['<path fill="crimson" stroke=\'none\' data-fill="red"/><p style="color: teal">red</p>', ".svg", ["#dc143c", "#008080"]],
    ["f'<path fill=\"crimson\" />' 'color: teal;'", ".py", ["#dc143c", "#008080"]],
    ["A color: red, or tan. The fill: red", ".md", []],
  ]);
});

test("font families are read one by one", () => {
  each(families, [
    ["a { font-family: 'Gill Sans', Open  Sans , serif, var(--x, Arial), -apple-system }", ".css", ["Gill Sans", "Open Sans"]],
    ["a { font: italic 700 12px/1.5 Source Sans 3, \"Foo 2 Bar\", serif !important; }", ".css", ["Source Sans 3", "Foo 2 Bar"]],
    ["a { font: var(--weight) 1rem/var(--leading) Inter } b { font: inherit } c { font: var(--all) } d { font-family: inherit !important; font: caption }", ".css", ["Inter"]],
    ["a { font-family: $body, #{$x}; } b { font-family: @body } /* font-family: Arial; */", ".scss", []],
    ["<text font-family=\"'Gill Sans', serif\">x</text><p style='font-family: &quot;Open Sans&quot;, serif'>", ".svg", ["Gill Sans", "Open Sans"]],
    ["a = \"font-family: Inter\" + b; c = 'font-family: \"Gill Sans\", serif;'; d = \"<p style=\\\"font-family: \\'Open Sans\\'\\\">\"", ".js", ["Inter", "Gill Sans", "Open Sans"]],
    ["a = \"font-family: \" + b + \"; top: 0\"; c = `font-family: ${d}; font-family: {e}`", ".js", []],
    ['{ "font-family": "Inter, sans-serif", "font-size": "12px", "css": "a{}\\nfont-family: Lora;" }', ".json", ["Inter", "Lora"]],
    ["font-family: Inter\nsize: 1", ".yaml", ["Inter"]],
    ["The font-family: we like Inter.\nUse `font-family: Lora`.", ".md", ["Lora"]],
  ]);
  assert.deepEqual(familiesIn("a {\n font-family: Inter }", ".css"), [{ family: "Inter", line: 2 }]);
});

// Comparing with the system

test("a color of the system is known in every notation and transparency", async () => {
  const tokens = (json) => (json.color.paper.$value = { colorSpace: "srgb", components: [0.9843, 0.9804, 0.9686], hex: "#fbfaf7" });
  const text = "a { color: #FBFAF7; fill: rgb(251 250 247); stroke: rgba(251,250,247,.5); background: #fbfaf7cc }";
  const { colors, searched } = await check({ "a.css": text }, { tokens });
  assert.deepEqual([colors, searched], [[], 1]);
});

test("the colors in shadows and translucent tokens are known", async () => {
  const shadow = { offsetX: { value: 0, unit: "px" }, offsetY: { value: 2, unit: "px" }, blur: { value: 4, unit: "px" }, spread: { value: 0, unit: "px" }, color: { colorSpace: "srgb", components: [0, 0.2, 0.4], alpha: 0.2 } };
  const tokens = (json) => {
    json.shadow = { $type: "shadow", box: { $value: shadow } };
    Object.assign(json.color, paper({ colorSpace: "srgb", components: [0.2, 0.4, 0.6], alpha: 0.5 }).color, { veil: { $value: { colorSpace: "srgb", components: [1, 0.2, 0.4], alpha: 0.5 } }, paper: json.color.paper });
  };
  assert.deepEqual((await check({ "a.css": "a { color: #003366; fill: #f36 }" }, { tokens })).colors, []);
});

test("a near miss has its nearest token, and not one that only refers to it", async () => {
  const { colors } = await check({ "a.css": "a { color: #fbf9f2 }" });
  const [{ nearest, ...color }] = colors;
  assert.deepEqual(color, { hex: "#fbf9f2", written: ["#fbf9f2"], count: 1, files: 1, folders: [{ folder: ".", count: 1 }], places: ["a.css:1"] });
  assert.deepEqual([nearest.token, nearest.hex], ["color.paper", "#fbf9f3"]);
  assert.ok(nearest.distance > 0 && nearest.distance < 1, String(nearest.distance));
});

test("one cause with many places is one entry, and the most frequent comes first", async () => {
  const many = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`out/p${String(i).padStart(2, "0")}.html`, '<p style="color:#AA0000">\n<p style="color:rgb(170,0,0);font-family:Lora">']));
  const { colors, fonts, searched } = await check({ ...many, "b/c.css": "a { color: #bb0000; font-family: Arial, LORA, bitter }" });
  assert.deepEqual(colors.map(({ hex, count, files }) => [hex, count, files]), [["#aa0000", 40, 20], ["#bb0000", 1, 1]]);
  assert.deepEqual(colors[0].folders, [{ folder: "out", count: 40 }]);
  assert.deepEqual(colors[0].written, ["#AA0000", "rgb(170,0,0)"]);
  assert.deepEqual(colors[0].places, ["out/p00.html:1", "out/p00.html:2", "out/p01.html:1", "out/p01.html:2", "out/p02.html:1"]);
  assert.deepEqual(fonts.map(({ family, count, files }) => [family, count, files]), [["LORA", 21, 21], ["Arial", 1, 1]]);
  assert.equal(searched, 21);
});

test("only the five most frequent folders are named", async () => {
  const files = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`f${n}/a.css`, "a { color: #aa0000 }\n".repeat(n)]));
  const { colors } = await check(files);
  assert.deepEqual(colors[0].folders.map(({ folder }) => folder), ["f6", "f5", "f4", "f3", "f2"]);
  assert.equal(colors[0].count, 21);
});

test("what is accepted counts at its places only", async () => {
  const css = "a { color: #c00; font-family: 'Gill Sans' }";
  const inLogos = (path) => path.startsWith("logos/");
  const accepted = [{ value: "rgb(204, 0, 0)", fits: inLogos }, { value: "gill  sans", fits: inLogos }];
  const { colors, fonts } = await check({ "logos/a.css": css, "b.css": css }, { accepted });
  assert.deepEqual([...colors, ...fonts].map(({ count, places }) => [count, places]), [[1, ["b.css:1"]], [1, ["b.css:1"]]]);
  const named = await check({ "a.css": "a { color: #fff; fill: #000 }" }, { accepted: [{ value: "White", fits: () => true }, { value: "black", fits: () => true }] });
  assert.deepEqual(named.colors, []);
  const inside = await check({ "logos/a.css": css }, { accepted });
  assert.deepEqual([inside.colors, inside.fonts], [[], []]);
});

test("a system with several token files, and fonts of tokens", async () => {
  const { colors, fonts } = await check({ "a.css": "a { color: #aa0000; font-family: 'Space Grotesk', serif }" }, { name: "quarry" });
  assert.deepEqual([colors.length, fonts], [1, []]);
});

// Which files

const names = { "b.css": "", "a b/ü.css": "", "__proto__.css": "", "x.png": "", "UP.HTML": "" };
const sorted = ["UP.HTML", "__proto__.css", "a b/ü.css", "b.css"];

test("without Git all files but those of packages and builds are listed", () => {
  const dir = write(tempDir(), { ...names, "node_modules/a.css": "", "dist/a.css": "", "c/vendor/a.css": "", "c/.venv/a.py": "" });
  assert.deepEqual(listFiles(dir), { files: sorted, skipped: [] });
});

test("with Git the ignored files are left out, also in a folder of a repository", () => {
  const repository = tempDir();
  git(repository, "init", "-q");
  write(repository, { ".gitignore": "*.out.css\n", "outside.css": "", "p/gone.css": "", "p/dist/kept.css": "", "p/a.out.css": "", "p/node_modules/a.css": "" });
  const project = write(join(repository, "p"), names);
  git(repository, "add", "p/b.css", "p/gone.css");
  rmSync(join(project, "gone.css"));
  assert.deepEqual(listFiles(project), { files: [...sorted, "dist/kept.css"], skipped: [] });
});

test("a project that a repository around it ignores is searched as well", () => {
  const repository = tempDir();
  git(repository, "init", "-q");
  write(repository, { ".gitignore": "p/\n", "p/a.css": "" });
  assert.deepEqual(listFiles(join(repository, "p")).files, ["a.css"]);
});

test("a file that Git knows in a folder that is a file now is passed over", () => {
  const project = write(tempDir(), { "a/b.css": "", "c.css": "" });
  git(project, "init", "-q");
  git(project, "add", "a/b.css");
  rmSync(join(project, "a"), { recursive: true });
  writeFileSync(join(project, "a"), "");
  assert.deepEqual(listFiles(project), { files: ["c.css"], skipped: [] });
});

test("links and repositories inside are named, not followed", () => {
  const outside = write(tempDir(), { "a.css": "a { color: #aa0000 }" });
  const project = write(tempDir(), { "a.css": "", "moved/b.css": "", "inner/c.css": "" });
  git(project, "init", "-q");
  git(project, "add", "moved/b.css");
  git(join(project, "inner"), "init", "-q");
  rmSync(join(project, "moved/b.css"));
  renameSync(join(project, "moved"), join(project, "empty"));
  write(outside, { "b.css": "" });
  symlinkSync(outside, join(project, "moved"));
  symlinkSync(join(outside, "a.css"), join(project, "link.css"));
  const { files, skipped } = listFiles(project);
  assert.deepEqual(files, ["a.css"]);
  assert.deepEqual(skipped.map(({ file }) => file), ["inner", "link.css", "moved", "moved/b.css"]);
  const plain = write(tempDir(), { "a.css": "" });
  symlinkSync(outside, join(plain, "moved"));
  assert.deepEqual([listFiles(plain).files, listFiles(plain).skipped.map(({ file }) => file)], [["a.css"], ["moved"]]);
});

test("only and skip narrow the list, and a place without files is named", () => {
  const dir = write(tempDir(), { "a/x.css": "", "a/b/y.css": "", "ab/z.css": "", "c.css": "" });
  assert.deepEqual(listFiles(dir, { only: ["a", "c.css"], skip: [join(dir, "a/b")] }), { files: ["a/x.css", "c.css"], skipped: [] });
  assert.deepEqual(listFiles(dir, { only: [join(dir, "ab/")] }).files, ["ab/z.css"]);
  assert.deepEqual(listFiles(dir, { only: ["."], skip: [join(dir, "c.css")] }).files, ["a/b/y.css", "a/x.css", "ab/z.css"]);
  const nothing = listFiles(dir, { only: ["gone", ".."] });
  assert.deepEqual([nothing.files, nothing.skipped.map(({ file }) => file)], [[], ["gone", ".."]]);
});

test("large, binary and lost files are named", async () => {
  const { colors, searched, skipped } = await check({ "large.css": " ".repeat(5 * 1024 * 1024 + 1), "binary.css": "a { color: #aa0000 }\0", "old.css": Buffer.from("/* \xfc */ a { color: #aa0000 }", "latin1") });
  assert.deepEqual([searched, skipped.map(({ file }) => file)], [1, ["binary.css", "large.css"]]);
  assert.ok(skipped.every(({ why }) => why));
  assert.deepEqual(colors[0].places, ["old.css:1"]);
  const { project, file } = copySystem("ferry");
  symlinkSync(write(tempDir(), { "a.css": "a { color: #aa0000 }" }), join(project, "out"));
  const { system } = await loadSystem(file, project);
  const work = checkWork(system, { files: ["gone.css", "out/a.css"] });
  assert.deepEqual([work.colors, work.searched, work.skipped.map(({ file }) => file)], [[], 0, ["gone.css", "out/a.css"]]);
});

test("names like those of every object are names like any other", async () => {
  const { colors, fonts } = await check({ "__proto__.css": "a { color: #aa0000; font-family: constructor, __proto__ }", "constructor/a.css": "a { color: #aa0000; fill: constructor }" });
  assert.deepEqual(colors[0].places, ["__proto__.css:1", "constructor/a.css:1"]);
  assert.deepEqual(colors[0].folders.map(({ folder }) => folder), [".", "constructor"]);
  assert.deepEqual(fonts.map(({ family }) => family), ["__proto__", "constructor"]);
});

// Time

test("2,000 files are searched in less than 20 seconds", async () => {
  const words = "The ferry leaves the landing at seven, and a boat follows it. ".repeat(3);
  const css = Array.from({ length: 80 }, (_, i) => `/* ${words} */ .a${i} > b { color: #${(i * 977 + 0x100000).toString(16)}; border: 1px solid red; font-family: Lora, serif }\n`).join("").slice(0, 20_000);
  const files = Object.fromEntries(Array.from({ length: 2000 }, (_, i) => [`d${i % 50}/f${i}.${["css", "html", "js", "md"][i % 4]}`, i % 4 === 1 ? `<style>${css}</style>` : css]));
  const start = performance.now();
  const { searched } = await check(files);
  assert.equal(searched, 2000);
  assert.ok(performance.now() - start < 20_000, `${performance.now() - start} ms`);
});

test("no content of a large file makes the search slow", () => {
  const parts = ["#", "#facade ", "a{color:#abc;font:12px/1 Foo}", "rgb(", "rgb(1,", "/*", "// ", '"', "'", '\\"', "<a ", "<style>", "<style>/*</style>", "<a style='", "<!--", "font-family:", 'font-family="', "font-family:'", "color:red", "color: ", "a-", "fill=", "{", "url(", "&quot;", " ", "\n", "font-family: 1px "];
  for (const part of parts)
    for (const extension of [".css", ".html", ".js"]) {
      const text = part.repeat(Math.floor((512 * 1024) / part.length));
      const start = performance.now();
      colorsIn(text, extension);
      familiesIn(text, extension);
      assert.ok(performance.now() - start < 2500, `${JSON.stringify(part)} in ${extension}: ${Math.round(performance.now() - start)} ms`);
    }
});
