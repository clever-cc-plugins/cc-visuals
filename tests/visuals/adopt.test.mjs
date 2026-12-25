import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { adoptGraphic, processGraphic } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/graphic-files.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { changeKit, graphicFixture, graphicWith, makeGraphics } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

const text = (y, words, attributes = "") => `<text x="60" y="${y}" font-size="30" data-width="700" data-fill="text" ${attributes}>${words}</text>`;
const boxes = `${text(100, "Hull")}${text(200, "Keel")}<rect x="60" y="300" width="200" height="60" data-fill="accent"/><g data-icon="leaf" data-box="400 300 60" data-color="accent"/>`;

// A graphic the tool has set once, and `edit` to change it the way a person or a program does.
async function delivered(source, kit = "harbor") {
  const made = makeGraphics(kit, { "one.svg": source });
  const file = join(made.dir, "one.svg");
  const code = ({ findings }) => (findings.some((f) => f.severity === "block") ? 1 : 0);
  // As the commands do it, but in one browser for all tests.
  const call = async (use) => {
    const { file: path, ...result } = await use((await loadKit(made.kitPath, made.project)).kit);
    assert.equal(path, file);
    return { code: code(result), ...result };
  };
  const adopt = (options) => call((kit) => adoptGraphic(browser, kit, file, options));
  const graphic = (options = {}) => call((kit) => processGraphic(browser, kit, file, { sourceText: "", ...options }));
  assert.equal((await graphic({ final: true })).code, 0);
  const edit = (...changes) => {
    let svg = made.read("one.svg");
    for (const [from, to] of changes) {
      assert.ok(from instanceof RegExp ? from.test(svg) : svg.includes(from), `${from} in ${svg}`);
      svg = svg.replace(from, to);
    }
    writeFileSync(file, svg);
  };
  return { ...made, edit, adopt, graphic, svg: () => made.read("one.svg") };
}

// From now on the accent is another color.
const recolor = (made) => changeKit(made.kitPath, { json: (kit) => ((kit.worlds.day.graphic.accent = "{color.rust}"), (kit.worlds.day.graphic.text = "{color.slate}")) });
const element = (svg, id) => svg.match(new RegExp(`<(\\w+)[^>]*\\bid="${id}"[^>]*>`))[0];
const paint = (svg, id, property = "fill") => element(svg, id).match(new RegExp(` ${property}="([^"]*)"`))?.[1];

// Roughly what drawing programs write: a DOCTYPE, their own data, everything in a moved group, styles instead of
// attributes, and nothing left of the attributes they do not know.
const asProgram = (svg) =>
  `<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n${svg}`
    .replace(/ data-[\w-]+="[^"]*"/g, "")
    .replace(/ lang="[^"]*"/, "")
    .replace(/<title>.*?<\/desc>/, '<style>.st0{stroke-width:2px}</style><draw:view xmlns:draw="https://example.org/draw" zoom="1"/><g transform="translate(10 5)"><g transform="translate(-10 -5)">')
    .replace("</svg>", "</g></g></svg>")
    .replace("<rect ", '<rect class="st0" ');

describe("adopt", { concurrency: 4 }, () => {
  test("an untouched file still follows the kit, a file without a record is new", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    assert.deepEqual(await made.adopt(), { code: 0, status: "unchanged", freed: [], findings: [] });
    recolor(made);
    await made.graphic();
    assert.equal(paint(made.svg(), "shape-2"), "#a8431f");
    writeFileSync(join(made.dir, "two.svg"), graphicFixture("harbor", "steps"));
    const { json } = await made.command("adopt", ["."]);
    assert.deepEqual(json.files.map((f) => f.status), ["unchanged", "new"]);
  });

  test("a changed word, color and place stay, everything else follows the kit", async () => {
    const made = await delivered(graphicWith("harbor", `${boxes}${text(500, "Mast")}`));
    made.edit([">Hull<", ">Bow<"], [/(<rect[^>]*id="shape-2"[^>]*) fill="[^"]*"/, '$1 fill="#a8431f"'], [/<tspan([^>]*) y="500"/, '<tspan$1 y="520"']);
    assert.deepEqual(await made.adopt(), { code: 0, status: "edited", freed: ["text-1", "shape-2", "text-3"], findings: [] });
    recolor(made);
    const { code, findings } = await made.graphic();
    assert.equal(code, 0);
    assert.ok(findings.every((f) => f.severity === "warn"));
    assert.ok(findings.some((f) => f.code === "edited-outside" && !f.wouldBlock));
    assert.ok(findings.some((f) => f.code === "color-foreign" && f.wouldBlock));
    const svg = made.svg();
    assert.match(svg, />Bow</);
    assert.match(svg, / y="520"/);
    assert.deepEqual(["text-1", "text-2", "text-3", "shape-2"].map((id) => paint(svg, id)), ["#14211d", "#46564f", "#14211d", "#a8431f"]);
    assert.match(svg.slice(svg.indexOf('id="icon-1"')), /^[^]*?stroke="#a8431f"/);
  });

  test("a color inside a text or a gradient counts as an edit", async () => {
    const gradient = '<defs><linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="900" y2="0"><stop offset="0" data-fill="accent"/><stop offset="1" data-fill="text"/></linearGradient></defs><rect x="60" y="300" width="800" height="90" fill="url(#fade)"/>';
    const made = await delivered(graphicWith("harbor", `${gradient}${text(100, 'Hull and <tspan data-fill="accent">keel</tspan>')}`));
    made.edit([/(<tspan[^>]*) fill="#17463a"/, '$1 fill="#a8431f"'], ['stop-color="#17463a"', 'stop-color="#a8431f"']);
    assert.deepEqual((await made.adopt()).freed, ["fade", "text-1"]);
    await made.graphic();
    assert.equal(made.svg().match(/#a8431f/g).length, 2);
  });

  test("a line break moved by hand stays", async () => {
    const made = await delivered(graphicWith("harbor", text(100, "Haul the boat out before the first frost comes over the lake").replace('"700"', '"400"')));
    const [, first, second] = made.svg().match(/<tspan[^>]*>([^<]*)<\/tspan><tspan[^>]*>([^<]*)<\/tspan>/);
    const word = first.trim().split(" ").at(-1);
    made.edit([`>${first}<`, `>${first.trim().slice(0, -word.length - 1)}<`], [`>${second}<`, `>${word} ${second}<`]);
    const edited = made.svg();
    assert.deepEqual((await made.adopt()).freed, ["text-1"]);
    await made.graphic();
    assert.ok(made.svg().includes(`>${word} ${second}<`), `${edited}\n${made.svg()}`);
  });

  test("changes between two calls of graphic are drawing, not editing", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([">Hull<", ">Bow<"], [/(<rect[^>]*id="shape-2"[^>]*) fill="[^"]*"/, '$1 fill="#a8431f"']);
    const { findings } = await made.graphic();
    assert.deepEqual(findings.map((f) => f.code), ["header-missing"]);
    assert.equal(paint(made.svg(), "shape-2"), "#17463a");
    assert.equal((await made.adopt()).status, "unchanged");
  });

  test("a file written by a drawing program is kept and exported, findings only warn", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    writeFileSync(join(made.dir, "one.svg"), asProgram(made.svg()));
    const adopted = await made.adopt();
    assert.deepEqual([adopted.code, adopted.status, adopted.freed], [0, "edited", []]);
    const { code, findings, exports } = await made.graphic({ final: true, pdf: true });
    assert.equal(code, 0);
    assert.deepEqual(exports, ["export/one.png", "export/one.pdf"]);
    assert.ok(findings.some((f) => f.code === "graphic-format" && f.wouldBlock));
    const svg = made.svg();
    assert.match(svg, /lang="en"/);
    assert.match(svg, /data-placements="web"/);
    assert.match(svg, /<title>Title<\/title><desc>Description<\/desc>/);
    assert.match(svg, /translate\(10 5\)/);
    assert.equal((await made.adopt()).status, "unchanged");
  });

  test("edits made in Inkscape stay, everything else still follows the kit", async () => {
    // Saved by Inkscape 1.4.4. An icon was moved and filled, a word added, a bar shortened and given a gradient, its label
    // changed. Inkscape writes colors as styles beside the attributes, and a tspan of its own around a changed line.
    const fixture = (name) => readFileSync(new URL(`fixtures/edited/${name}.svg`, import.meta.url), "utf8");
    const made = await delivered(fixture("inkscape-before"));
    const edited = fixture("inkscape-after");
    writeFileSync(join(made.dir, "one.svg"), edited);
    const { code, status, freed } = await made.adopt();
    assert.deepEqual([code, status, freed], [0, "edited", ["icon-2", "text-2", "shape-4", "text-3"]]);
    recolor(made);
    const result = await made.graphic({ final: true });
    assert.deepEqual([result.code, result.exports], [0, ["export/one.png"]]);
    const svg = made.svg();
    assert.match(svg, /id="icon-2" transform="matrix\(3\.3333,0,0,3\.3333,970,110\)" style="fill:#ff0000"/);
    assert.equal(svg.match(/fill:#ff0000/g).length, 4);
    assert.match(svg, />Dry the whole hull</);
    assert.match(svg, /fill:url\(#linearGradient13\)/);
    assert.match(svg, />New sails</);
    assert.match(svg.slice(svg.indexOf('id="icon-1"'), svg.indexOf('id="text-1"')), /stroke="#a8431f"/);
    assert.match(svg, /font-weight="700"[^>]*>first frost </);
    assert.equal((await made.adopt()).status, "unchanged");
  });

  test("another viewBox is accepted, and coordinates written new are left alone", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit(['viewBox="0 0 1200 600"', 'width="100%" viewBox="-100 -50 1400 700"']);
    const { status, freed } = await made.adopt();
    assert.deepEqual([status, freed], ["edited", ["shape-1", "text-1", "text-2", "shape-2", "icon-1"]]);
    const { code, size } = await made.graphic({ final: true });
    assert.deepEqual([code, size], [0, { width: 1400, height: 700 }]);
  });

  test("a move hidden in a group does not bring the old place back", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([/<text[^>]*id="text-1"[^]*?<\/text>/, (all) => `<g transform="translate(20 0)">${all.replaceAll('x="60"', 'x="40"')}</g>`], [/<g(?=[^>]*id="icon-1")[^]*?<\/g><\/g>/, (all) => `<g transform="translate(20 0)">${all.replace(/translate\(([\d.]+)/, (_, x) => `translate(${x - 20}`)}</g>`]);
    assert.deepEqual((await made.adopt()).freed, ["text-1", "icon-1"]);
  });

  test("active content is refused, with the way out", async () => {
    for (const [from, to] of [["</svg>", "<foreignObject/></svg>"], [/^/, '<!DOCTYPE svg [<!ENTITY ns "x">]>']]) {
      const made = await delivered(graphicWith("harbor", boxes));
      made.edit([from, to]);
      const before = made.svg();
      const { code, status, findings } = await made.adopt();
      assert.deepEqual([code, status, findings[0].code], [1, "edited", "graphic-active"]);
      assert.match(findings[0].detail, /plain SVG without editing data/);
      assert.equal(made.svg(), before);
    }
  });

  test("elements with a new name or a copy of one are left alone", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit(['id="text-1"', 'id="path12"'], [">Hull<", ">Bow<"], [/<text[^>]*id="text-2"[^]*?<\/text>/, (all) => `${all}${all.replaceAll('y="200"', 'y="260"')}`]);
    assert.deepEqual((await made.adopt()).freed, ["path12", "text-2"]);
    await made.graphic();
    assert.match(made.svg(), />Bow</);
    assert.equal(made.svg().match(/>Keel</g).length, 2);
    assert.match(made.svg(), / y="260"/);
  });

  test("new words in the header become the title, other changes free the header", async () => {
    const words = await delivered(graphicFixture("harbor", "steps"));
    words.edit([">From the water to the winter shed</text>", ">From the lake to the shed</text>"]);
    assert.deepEqual((await words.adopt()).freed, []);
    await words.graphic();
    assert.match(words.svg(), /<title>From the lake to the shed<\/title>/);
    assert.equal(words.svg().match(/From the lake to the shed/g).length, 2);

    const moved = await delivered(graphicFixture("harbor", "steps"));
    moved.edit([/(<text[^>]*id="header-title"[^>]*>)/, (all) => all.replace(/ x="40"/, ' x="90"')]);
    assert.deepEqual((await moved.adopt()).freed, ["header-title"]);
    await moved.graphic();
    assert.match(element(moved.svg(), "header-title"), / x="90"/);
  });

  test("a chosen color does not block later runs", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([/(<rect[^>]*id="shape-2"[^>]*) fill="[^"]*"/, '$1 fill="#123456"']);
    await made.adopt();
    for (let i = 0; i < 2; i++) assert.deepEqual([(await made.graphic({ final: true })).code, existsSync(join(made.dir, "export/one.png"))], [0, true]);
    assert.equal((await made.adopt()).status, "unchanged");
    assert.equal(paint(made.svg(), "shape-2"), "#123456");
  });

  test("a wrong number still says that it would block", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([">Hull<", ">41 hulls<"]);
    await made.adopt();
    const { code, findings } = await made.graphic();
    assert.equal(code, 0);
    assert.deepEqual(findings.filter((f) => f.code === "number-unsourced").map((f) => [f.severity, f.wouldBlock]), [["warn", true]]);
  });

  test("a font name written by a program means the font of the kit", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([/<text([^>]*)id="text-1"/, `<text font-family="'SpaceGrotesk-Bold', 'Space Grotesk'"$1id="text-1"`], [/<text([^>]*)id="text-2"/, `<text style="font-family:SpaceGrotesk-Regular"$1id="text-2"`]);
    await made.adopt();
    const { findings } = await made.graphic();
    assert.deepEqual(findings.filter((f) => f.code.startsWith("font-")), []);
    assert.match(element(made.svg(), "text-1"), /font-family="Space Grotesk"/);
    assert.match(element(made.svg(), "text-1"), /font-weight="700"/);
  });

  // Whatever the tool would write again, a person may have changed. Each of these has to be noticed and to survive.
  const icon = /<g(?=[^>]*id="icon-1")[^]*?<\/g><\/g>/;
  const inIcon = (from, to) => [icon, (all) => (assert.match(all, from), all.replace(from, to))];
  const three = text(100, "Haul the boat out before the first frost comes over the lake").replace('"700"', '"300"');
  const marked = text(100, 'Hull <tspan data-fill="accent">and</tspan> keel <tspan data-fill="text" font-weight="700">and</tspan> mast');
  for (const [label, source, change, freed, kept] of [
    ["the color of one part of an icon", boxes.replace("leaf", "anchor"), inIcon(/<path/, '<path stroke="#a8431f"'), "icon-1", /stroke="#a8431f"/],
    ["the stroke width of an icon", boxes, inIcon(/stroke-width="2"/, 'stroke-width="3"'), "icon-1", /stroke-width="3"/],
    ["an icon flipped in place", boxes, inIcon(/<g(?! data| id)([^>]*)>/, '<g$1 transform="matrix(-1 0 0 1 24 0)">'), "icon-1", /matrix\(-1 0 0 1 24 0\)/],
    ["a part taken out of an icon", boxes.replace("leaf", "anchor"), inIcon(/<path[^>]*\/>/, ""), "icon-1", /<circle/],
    ["the opacity of an icon", boxes, inIcon(/<path/, '<path opacity="0.5"'), "icon-1", /opacity="0.5"/],
    ["one line of three moved", three, [/(<tspan[^>]* y=")137.5"/, '$1145"'], "text-1", / y="145"/],
    ["a color given to a second word", marked, [/(<tspan[^>]*font-weight="700"[^>]*) fill="#14211d"/, '$1 fill="#17463a"'], "text-1", /font-weight="700"[^>]* fill="#17463a"/],
  ])
    test(`noticed and kept: ${label}`, async () => {
      const made = await delivered(graphicWith("harbor", source));
      made.edit(change);
      const { status, freed: list } = await made.adopt();
      assert.deepEqual([status, list], ["edited", [freed]]);
      const edited = made.svg();
      await made.graphic();
      assert.match(made.svg(), kept);
      assert.equal(made.svg(), edited);
    });

  test("noticed and kept: a shape added to the header, and one changed there", async () => {
    for (const [from, to, kept] of [[/(<g[^>]*data-header=""[^>]*>)/, '$1<circle cx="1100" cy="90" r="20" fill="#17463a"/>', /<circle cx="1100"/], [/(<rect[^>]*) height="8"(?=[^>]*id="header-\d")/, '$1 height="9"', /height="9"/]]) {
      const made = await delivered(graphicFixture("harbor", "steps"));
      made.edit([from, to]);
      assert.deepEqual((await made.adopt()).freed, ["header"]);
      await made.graphic();
      assert.match(made.svg(), kept);
    }
  });

  test("a record that cannot be read stops everything, and nothing is written", async () => {
    for (const record of ['<<<<<<< HEAD\n{ "schema": 1 }\n=======\n', '{ "name": "My app", "icons": [] }', '{ "schema": 1, "files": ["image.png"] }', "[]"]) {
      const made = await delivered(graphicWith("harbor", boxes));
      made.edit([/(<rect[^>]*id="shape-2"[^>]*) fill="[^"]*"/, '$1 fill="#a8431f"']);
      writeFileSync(join(made.dir, "manifest.json"), record);
      const before = made.svg();
      for (const [name, file] of [["adopt", "."], ["graphic", "one.svg"]]) {
        const { code, stderr } = await made.command(name, [file]);
        assert.equal(code, 2);
        assert.match(stderr, /manifest\.json/);
        assert.doesNotMatch(stderr, /\n +at /);
      }
      assert.deepEqual([made.svg(), made.read("manifest.json")], [before, record]);
    }
  });

  test("an edited file under a new name keeps its edits, a plain copy is new", async () => {
    const made = await delivered(graphicFixture("harbor", "steps"));
    const source = made.svg();
    writeFileSync(join(made.dir, "copy.svg"), source);
    writeFileSync(join(made.dir, "edited.svg"), source.replace(/(<g[^>]*id="icon-1"[^]*?)stroke-width="2"/, '$1stroke-width="3"').replace(">Repair &amp; dry<", ">Mend &amp; dry<"));
    const { json } = await made.command("adopt", ["."]);
    assert.deepEqual(json.files.map((f) => [f.status, f.freed]), [["new", []], ["edited", ["icon-1"]], ["unchanged", []]]);
    const { code } = await made.command("graphic", ["edited.svg"], "--final");
    assert.equal(code, 0);
    assert.match(made.read("edited.svg"), /id="icon-1"[^]*?stroke-width="3"/);
    assert.match(made.read("edited.svg"), />Mend &amp; dry</);
    assert.equal(made.manifest().graphics.edited.edited, true);
  });

  test("other line endings are no edit", async () => {
    const made = await delivered(graphicWith("harbor", `${boxes}\n`));
    writeFileSync(join(made.dir, "one.svg"), made.svg().replaceAll("\n", "\r\n"));
    assert.equal((await made.adopt()).status, "unchanged");
  });

  test("a file that is not in UTF-8 is refused and stays as it is", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    const latin = Buffer.from(made.svg().replace(">Hull<", ">Pr\u00fcfung<"), "latin1");
    writeFileSync(join(made.dir, "one.svg"), latin);
    for (const call of [made.adopt, made.graphic]) {
      const { code, findings } = await call();
      assert.deepEqual([code, findings.map((f) => f.code)], [1, ["graphic-invalid"]]);
      assert.match(findings[0].detail, /UTF-8/);
      assert.ok(readFileSync(join(made.dir, "one.svg")).equals(latin));
    }
  });

  test("an edited file can be checked strictly again, and keeps its edits", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([">Hull<", ">41 hulls<"], [/(<tspan[^>]*) y="200"/, '$1 y="210"']);
    await made.adopt();
    assert.equal((await made.graphic()).code, 0);
    const { code, findings } = await made.graphic({ strict: true });
    assert.deepEqual([code, findings.map((f) => f.code)], [1, ["number-unsourced"]]);
    assert.equal((await made.graphic()).code, 1);
    assert.match(made.svg(), / y="210"/);
  });

  test("a drawing that was never finished is not taken for an edit", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    await made.graphic(); // Somebody works on it again, and is interrupted after the next change.
    made.edit([">Hull<", ">Bow<"], [/(<rect[^>]*id="shape-2"[^>]*) fill="[^"]*"/, '$1 fill="#a8431f"']);
    const before = [made.svg(), made.read("manifest.json")];
    assert.deepEqual(await made.adopt(), { code: 0, status: "unfinished", freed: [], changed: ["text-1", "shape-2"], findings: [] });
    assert.deepEqual([made.svg(), made.read("manifest.json")], before);

    // A person says that these edits are theirs.
    const { code, json } = await made.command("adopt", ["."], "--edited", join(made.dir, "one.svg"));
    assert.deepEqual([code, json.files[0].status, json.files[0].freed], [0, "edited", ["text-1", "shape-2"]]);
    await made.graphic({ final: true });
    assert.match(made.svg(), />Bow</);
    assert.equal(paint(made.svg(), "shape-2"), "#a8431f");
    made.edit([">Keel<", ">Stern<"]);
    assert.equal((await made.adopt()).status, "edited");
  });

  test("a refused export leaves the drawing unfinished, a record from before says nothing", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([">Hull<", ">41 hulls<"]);
    assert.equal((await made.graphic({ final: true })).code, 1);
    made.edit([">41 hulls<", ">Bow<"]);
    assert.equal((await made.adopt()).status, "unfinished");
    const manifest = made.manifest();
    delete manifest.graphics.one.finished;
    writeFileSync(join(made.dir, "manifest.json"), JSON.stringify(manifest));
    assert.equal((await made.adopt()).status, "edited");
  });

  test("another font for the whole drawing stays", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([/(<svg[^>]*) font-family="[^"]*"/, '$1 font-family="Noto Sans CJK JP"']);
    assert.equal((await made.adopt()).status, "edited");
    await made.graphic();
    for (const id of ["text-1", "text-2"]) assert.match(element(made.svg(), id), /font-family="[^"]*Noto Sans CJK JP/);
  });

  test("a color that became translucent is an edit", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    made.edit([/(<rect[^>]*id="shape-2"[^>]*) fill="#17463a"/, '$1 fill="rgba(23,70,58,0.5)"']);
    assert.deepEqual((await made.adopt()).freed, ["shape-2"]);
  });

  test("adopt --edited needs a graphic of this folder", async () => {
    const made = await delivered(graphicWith("harbor", boxes));
    assert.equal((await made.command("adopt", ["."], "--edited", join(made.dir, "other.svg"))).code, 2);
  });

  test("adopt needs a folder", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicFixture("harbor", "steps") });
    assert.equal((await made.command("adopt", [])).code, 2);
    assert.equal((await made.command("adopt", ["one.svg"])).code, 2);
  });
});
