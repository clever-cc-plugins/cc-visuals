import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, test } from "node:test";
import { deepCssColor } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit-lint.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { brokenKit, changeKit, copyProject, kitDir, kitNames, projectDir, runCli, stripNewFields, tempDir, tryWrongValues } from "./helpers.mjs";

const load = (name) => loadKit(kitDir(name), projectDir(name));

test("templates arrive complete, with defaults for what may be left out", async () => {
  const { leaflet } = (await load("harbor")).kit.documents.templates;
  assert.deepEqual(leaflet.css.map((file) => file.slice(kitDir("harbor").length)), ["/documents/base.css", "/documents/leaflet.css"]);
  assert.match(leaflet.opening.html, /data-slot="title"/);
  assert.equal(leaflet.opening.file, join(kitDir("harbor"), "documents/opening.html"));
  assert.deepEqual([leaflet.contents, leaflet.contentsDepth, leaflet.figures, leaflet.maxPages, leaflet.world], ["none", 2, null, 4, null]);
  assert.deepEqual(leaflet.settings.audience, { kind: "choice", required: false, default: null, alt: null, options: ["crew", "guests"] });
  assert.deepEqual([leaflet.blocks.box.takes, leaflet.blocks.box.place, leaflet.blocks.hint.settings], ["section", "flow", {}]);
  assert.deepEqual(leaflet.automatic, { quotation: "hint" });
});

test("lengths become px, pictures and words are complete", async () => {
  const { minType, edge, pictures, language } = (await load("orchard")).kit.documents;
  assert.deepEqual([minType, edge].map((n) => Math.round(n * 100) / 100), [9.33, 18.9]);
  assert.equal(pictures.fallback.file, join(projectDir("orchard"), "brand/pictures/pattern.jpg"));
  assert.deepEqual([pictures.catalogue, pictures.marked], [null, { nameContains: "-generated", word: "generated", required: true }]);
  assert.deepEqual(language.en.words.chapter, "Chapter");
  assert.deepEqual((await load("harbor")).kit.documents.pictures, { folders: [], catalogue: null, fallback: null, marked: null });
});

test("a kit made before documents loads as before", async () => {
  const { kit, errors } = await brokenKit("harbor", stripNewFields);
  assert.deepEqual([errors, kit.documents], [[], null]);
});

const documentsOnly = (k) => {
  for (const part of ["frames", "margin", "graphics", "palettes"]) delete k[part];
  for (const world of Object.values(k.worlds)) for (const use of ["bold", "quiet", "graphic"]) delete world[use];
};

test("a kit may have documents only, and validate then needs no browser", async () => {
  const { project, kit } = copyProject("harbor");
  changeKit(kit, { json: documentsOnly });
  const { code, json } = await runCli(["validate", "--kit", kit, "--project", project], { env: { PLAYWRIGHT_BROWSERS_PATH: tempDir(), CC_VISUALS_NO_SYSTEM_BROWSER: "1" } });
  assert.equal(code, 0);
  assert.deepEqual(json.documents.languages, ["en", "de"]);
  const { use, settings, oneOf, blocks } = json.documents.templates.leaflet;
  assert.match(use, /One subject/);
  assert.deepEqual([settings.icon.kind, oneOf, blocks.box.takes], ["icon", [["icon", "picture"]], "section"]);
  assert.equal(JSON.stringify(json).includes("data-slot"), false);
});

test("colors are found on every level of a stylesheet, but not in selectors", () => {
  assert.equal(deepCssColor("@page { background: #123456; @top-left { color: var(--role-text) } }"), "#123456");
  assert.equal(deepCssColor("@page { @top-left { content: none } border-top: 1pt solid red }"), "red");
  assert.equal(deepCssColor('#abc123 { content: "a; color: #fff}" } .red { white-space: pre } /* color: #000 */'), null);
});

const leaflet = (k) => k.documents.templates.leaflet;
const almanac = (k) => k.documents.templates.almanac;
test("a quotation mark that is never closed does not stop the check of a stylesheet", () => {
  const start = performance.now();
  assert.equal(deepCssColor(`p { color: red; src: ${"url()".repeat(26)}"`), "red");
  assert.ok(performance.now() - start < 1000);
  assert.equal(deepCssColor(`p { color: red; src: ${"a".repeat(50_000)}"`), "red");
  assert.ok(performance.now() - start < 2000);
});

const add = (file, text) => ({ [`documents/${file}`]: (s) => s + text });
const [T, B] = ["documents.templates.leaflet", "documents.templates.leaflet.blocks"];
const cases = {
  harbor: [
    ["documents without content", (k) => (k.documents = null), "documents"],
    ["no template", (k) => (k.documents.templates = {}), "documents.templates"],
    ["template without content", (k) => (k.documents.templates.leaflet = null), T],
    ["template without a use", (k) => delete leaflet(k).use, `${T}.use`],
    ["template without a stylesheet", (k) => (leaflet(k).css = []), `${T}.css`],
    ["missing stylesheet", (k) => (leaflet(k).css[1] = "documents/nope.css"), `${T}.css[1]`],
    ["template without an opening", (k) => delete leaflet(k).opening, `${T}.opening`],
    ["world that does not exist", (k) => (leaflet(k).world = "night"), `${T}.world`],
    ["unknown kind of setting", (k) => (leaflet(k).settings.subtitle.kind = "video"), `${T}.settings.subtitle.kind`],
    ["name of a setting that is taken", (k) => (leaflet(k).settings.world = { kind: "text" }), `${T}.settings.world`],
    ["name of a setting that ends like a companion", (k) => (leaflet(k).settings["icon-alt"] = { kind: "text" }), `${T}.settings.icon-alt`],
    ["choice without options", (k) => delete leaflet(k).settings.audience.options, `${T}.settings.audience.options`],
    ["default that is no text", (k) => (leaflet(k).settings.kicker.default = 5), `${T}.settings.kicker.default`],
    ["alternative text that is no text", (k) => (leaflet(k).settings.icon.alt = {}), `${T}.settings.icon.alt`],
    ["default that is no option", (k) => (leaflet(k).settings.audience.default = "nobody"), `${T}.settings.audience.default`],
    ["default with an unknown part", (k) => (leaflet(k).settings.short.default = "{nope}"), `${T}.settings.short.default`],
    ["defaults that lead back to each other", (k) => ((leaflet(k).settings.subtitle.default = "{short}"), (leaflet(k).settings.short.default = "{subtitle}")), `${T}.settings.subtitle.default`, undefined, 2],
    ["default of a block that names a setting of the template", (k) => (leaflet(k).blocks.box.settings.label2 = { kind: "text", default: "{subtitle}" }), `${B}.box.settings.label2.default`],
    ["one of an unknown setting", (k) => (leaflet(k).oneOf = [["icon", "photo"]]), `${T}.oneOf[0]`],
    ["one of two settings that both have a default", (k) => leaflet(k).oneOf.push(["kicker", "short"]), `${T}.oneOf[1]`],
    ["one of a single setting", (k) => (leaflet(k).oneOf = [["icon"]]), `${T}.oneOf[0]`],
    ["name of a block that is an instruction", (k) => (leaflet(k).blocks.skip = leaflet(k).blocks.hint), `${B}.skip`],
    ["block that takes something unknown", (k) => (leaflet(k).blocks.hint.takes = "word"), `${B}.hint.takes`],
    ["block in an unknown place", (k) => (leaflet(k).blocks.hint.place = "foot"), `${B}.hint.place`],
    ["block with a list", (k) => (leaflet(k).blocks.box.settings.points = { kind: "list" }), `${B}.box.settings.points.kind`],
    ["block without a place for what it takes", () => {}, `${B}.hint.html`, { "documents/hint.html": () => "<div></div>" }],
    ["automatic block that does not exist", (k) => (leaflet(k).automatic.quotation = "nope"), `${T}.automatic.quotation`],
    ["automatic place that does not exist", (k) => (leaflet(k).automatic.table = "hint"), `${T}.automatic.table`],
    ["automatic block that takes something else", (k) => (leaflet(k).automatic["heading-2"] = "hint"), `${T}.automatic.heading-2`],
    ["unknown place for the contents", (k) => (leaflet(k).contents = "left"), `${T}.contents`],
    ["depth of the contents that is no level", (k) => (leaflet(k).contentsDepth = 0), `${T}.contentsDepth`],
    ["figures that stand on a website", (k) => (leaflet(k).figures = "web"), `${T}.figures`],
    ["negative number of pages", (k) => (leaflet(k).maxPages = -1), `${T}.maxPages`],
    ["type without a unit", (k) => (k.documents.minType = 7), "documents.minType"],
    ["no distance to the edge", (k) => delete k.documents.edge, "documents.edge"],
    ["no language", (k) => (k.documents.language = {}), "documents.language"],
    ["language that is no code", (k) => (k.documents.language.English = k.documents.language.en), "documents.language.English"],
    ["language without a word for contents", (k) => delete k.documents.language.de.contents, "documents.language.de.contents"],
    ["language without the name of a template", (k) => delete k.documents.language.de.labels, "documents.language.de.labels.leaflet"],
    ["world without roles for documents", (k) => delete k.worlds.dusk.document, "worlds.dusk.document"],
    ["role that only one world has", (k) => delete k.worlds.dusk.document.band, "worlds.dusk.document.band"],
    ["slot without a setting", () => {}, `${T}.opening`, add("opening.html", '<p data-slot="nope"></p>')],
    ["slot that exists twice", () => {}, `${T}.opening`, add("opening.html", '<p data-slot="title"></p>')],
    ["opening without a title", () => {}, `${T}.opening`, { "documents/opening.html": (s) => s.replace('data-slot="title"', "") }],
    ["icon without a role", () => {}, `${T}.opening`, { "documents/opening.html": (s) => s.replace(' data-color="mark"', "") }],
    ["icon with a line width that is no number", () => {}, `${T}.opening`, { "documents/opening.html": (s) => s.replace('data-stroke="1.5"', 'data-stroke="thin"') }],
    ["icon with a role that no world has", () => {}, "worlds.day.document.glitter", { "documents/opening.html": (s) => s.replace('data-color="mark"', 'data-color="glitter"') }, 2],
    ["picture in something other than an image", () => {}, `${T}.opening`, { "documents/opening.html": (s) => s.replace('<img class="photo"', '<div class="photo"') }],
    ["unknown logo", () => {}, `${T}.opening`, { "documents/opening.html": (s) => s.replace('data-logo="light"', 'data-logo="nope"') }],
    ["condition on an unknown setting", () => {}, `${T}.opening`, add("opening.html", '<p data-has="nope"></p>')],
    ["word that no language has", () => {}, "documents.language.en.words.part", add("opening.html", '<p data-word="part"></p>'), 2],
    ["script", () => {}, `${T}.opening`, add("opening.html", "<script>1</script>")],
    ["comment without an end", () => {}, `${T}.opening`, add("opening.html", "<!-- <p>a</p>")],
    ["attribute in single quotes", () => {}, `${T}.opening`, add("opening.html", "<img src='../../brand/logo-light.svg'>")],
    ["attribute without quotes", () => {}, `${T}.opening`, add("opening.html", "<p data-word=part></p>")],
    ["attribute with a space before its value", () => {}, `${T}.opening`, add("opening.html", '<p data-slot = "nope"></p>')],
    ["attribute in capitals", () => {}, `${T}.opening`, add("opening.html", '<p DATA-SLOT="nope"></p>')],
    ["color in an HTML part", () => {}, `${B}.box.html`, add("box.html", '<p style="color: #ff0000"></p>')],
    ["color behind a word in single quotes", () => {}, `${B}.box.html`, add("box.html", `<p style="font-family: 'X'; color: #ff0000"></p>`)],
    ["variable that only another template defines", (k) => {
      k.documents.templates.other = { ...structuredClone(leaflet(k)), css: ["frames/other.css"] };
      for (const language of Object.values(k.documents.language)) language.labels.other = "Other";
    }, `${T}.css[1]`, { ...add("leaflet.css", "p { margin: var(--gap) }"), "frames/other.css": () => "p { --gap: 1mm }" }],
    ["image without a file", () => {}, `${T}.opening`, add("opening.html", '<img src="nope.png" alt="a">')],
    ["image without an alternative text", () => {}, `${T}.opening`, add("opening.html", '<img src="../../brand/logo-light.svg">')],
    ["color beside the boxes of a page", () => {}, `${T}.css[1]`, add("leaflet.css", "@page { background: #123456; @top-right { content: none } }")],
    ["import", () => {}, `${T}.css[0]`, { "documents/base.css": (s) => `@import "x.css";${s}` }],
    ["font face", () => {}, `${T}.css[0]`, add("base.css", '@font-face { font-family: "X"; src: url(x.ttf) }')],
    ["address on the network", () => {}, `${T}.css[0]`, add("base.css", "a::after { content: url(https://example.com/a.svg) }")],
    ["file outside the project", () => {}, `${T}.css[0]`, add("base.css", "a::after { content: url(../../../../../../etc/hostname) }")],
    ["picture as a background", () => {}, `${T}.css[0]`, add("base.css", "p { background: url(../../brand/logo-light.svg) }")],
    ["variable that nobody defines", () => {}, `${T}.css[0]`, add("base.css", "p { margin: var(--gap) }")],
  ],
  orchard: [
    ["figures without a placement", (k) => (almanac(k).figures = "nope"), "documents.templates.almanac.figures"],
    ["numbered heading for a block that takes nothing", (k) => (almanac(k).automatic["numbered-heading-2"] = "aside"), "documents.templates.almanac.automatic.numbered-heading-2"],
    ["block at the end that takes something", (k) => (almanac(k).automatic.end = "chapter"), "documents.templates.almanac.automatic.end"],
    ["folder with pictures that does not exist", (k) => (k.documents.pictures.folders = ["nope"]), "documents.pictures.folders[0]"],
    ["fallback without an alternative text", (k) => delete k.documents.pictures.fallback.alt, "documents.pictures.fallback.alt"],
    ["mark without a part of the name", (k) => (k.documents.pictures.marked.nameContains = ""), "documents.pictures.marked.nameContains"],
    ["mark without its word", (k) => delete k.documents.language.en.words.generated, "documents.language.en.words.generated"],
    ["marked picture without a place for the note", () => {}, "documents.templates.almanac.opening", { "documents/cover.html": (s) => s.replace('data-note="picture"', "") }],
    ["note for something that is no picture", () => {}, "documents.templates.almanac.opening", add("cover.html", '<p data-note="season"></p>')],
    ["list in something other than a list", () => {}, "documents.templates.almanac.opening", { "documents/cover.html": (s) => s.replace('<ul class="topics" data-slot="topics"></ul>', '<p data-slot="topics"></p>') }],
  ],
};
describe("broken kits", { concurrency: 8 }, () => {
  for (const kit of kitNames)
    for (const [label, mutate, field, files, count = 1] of cases[kit])
      test(`${kit}: ${label}`, async () => {
        const fields = (await brokenKit(kit, mutate, files)).errors.map((e) => e.field);
        assert.deepEqual([fields[0], fields.length], [field, count], fields.join(", "));
      });
});

test("a kit whose graphics are broken is not blamed for its figures as well", async () => {
  const { errors } = await brokenKit("orchard", (k) => (k.graphics.placements = {}));
  assert.deepEqual(errors.map((e) => e.field), ["graphics.placements"]);
});

test("the value of an attribute may hold any sign", async () => {
  const { errors } = await brokenKit("harbor", () => {}, add("opening.html", `<p class="a" title="It's 2 > 1 = yes">x</p>`));
  assert.deepEqual(errors, []);
});

test("an url in a stylesheet starts at the stylesheet", async () => {
  const { errors } = await brokenKit("harbor", () => {}, { "documents/base.css": (s) => `${s} li::before { content: url("../../brand/logo-light.svg") }` });
  assert.deepEqual(errors, []);
});

for (const name of kitNames) test(`${name}: the colors for documents give no warning`, async () => assert.deepEqual((await load(name)).kit.warnings, []));

for (const name of kitNames) test(`${name}: no wrong value for documents stops the check`, () => tryWrongValues(name, (at) => at[0] === "documents"));
