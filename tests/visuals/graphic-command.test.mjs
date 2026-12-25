import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { graphicFixture, graphicWith, makeGraphics, pngSize, tempDir } from "./helpers.mjs";

const run = (tool, ...args) => execFileSync(tool, args, { encoding: "utf8" });
const label = (words, attributes = "") => `<text x="300" y="200" font-size="40" data-width="800" data-fill="text" ${attributes}>${words}</text>`;

describe("graphic", { concurrency: 3 }, () => {
  test("sets the file, writes previews and says what it did", async () => {
    const made = makeGraphics("harbor", { "steps.svg": graphicFixture("harbor", "steps") });
    const { code, json } = await made.command("graphic", ["steps.svg"]);
    assert.equal(code, 0);
    assert.match(json.browser.version, /^\d+\./);
    assert.deepEqual(json.graphics, [{ file: join(made.dir, "steps.svg"), size: { width: 1200, height: 620 }, findings: [], previews: ["preview/steps.png", "preview/phone/steps.png"], exports: [] }]);
    assert.match(made.read("steps.svg"), /data-line=""/);
    assert.deepEqual(pngSize(readFileSync(join(made.dir, "preview/steps.png"))), [1200, 620]);
    assert.deepEqual(pngSize(readFileSync(join(made.dir, "preview/phone/steps.png"))), [360, 186]);
    const once = [made.read("steps.svg"), made.read("manifest.json")];
    await made.command("graphic", ["steps.svg"]);
    assert.deepEqual([made.read("steps.svg"), made.read("manifest.json")], once);
  });

  test("previews of two graphics never share a name", async () => {
    const steps = graphicFixture("harbor", "steps");
    const made = makeGraphics("harbor", { "boat.svg": steps, "boat-phone.svg": steps });
    const { json } = await made.command("graphic", ["boat.svg", "boat-phone.svg"]);
    assert.equal(new Set(json.graphics.flatMap((g) => g.previews)).size, 4);
  });

  test("a missing header is named when the kit puts titles inside", async () => {
    const steps = graphicFixture("harbor", "steps");
    const codes = async (kit, source) => {
      const made = makeGraphics(kit, { "one.svg": source });
      return (await made.command("graphic", ["one.svg"])).json.graphics[0].findings.map((f) => [f.code, f.severity]);
    };
    assert.deepEqual(await codes("harbor", steps.replace('<g data-header=""/>', "")), [["header-missing", "warn"]]);
    assert.deepEqual(await codes("orchard", graphicFixture("orchard", "steps").replace('<g data-header=""/>', "")), []);
  });

  test("the record names what the tool wrote", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicWith("harbor", `${label("Boats")}<g data-icon="leaf" data-box="100 300 48" data-color="accent"/>`) });
    await made.command("graphic", ["one.svg"]);
    const { sha256, elements, pluginVersion, ...record } = made.manifest().graphics.one;
    assert.match(sha256, /^[0-9a-f]{64}$/);
    assert.match(pluginVersion, /^\d+\.\d+\.\d+/);
    assert.deepEqual(record, { kitVersion: "1.0.0", language: "en", world: "day", form: "test", placements: ["web"], title: "Title", alt: "Description", kicker: "", size: [1200, 600], edited: false, finished: false, font: "Space Grotesk", exports: [] });
    assert.deepEqual(Object.keys(elements), ["shape-1", "text-1", "icon-1"]);
    assert.deepEqual(elements["shape-1"], { text: "", fill: "#ffffff", stroke: "none", box: [0, 0, 1200, 600] });
    assert.deepEqual([elements["text-1"].text, elements["text-1"].fill], ["Boats", "#14211d"]);
    assert.equal(elements["icon-1"].stroke, "#17463a");
  });

  test("active content leaves the file as it was", async () => {
    const source = graphicWith("harbor", `${label("Boats")}<script>1</script>`);
    const made = makeGraphics("harbor", { "one.svg": source });
    const { code, json } = await made.command("graphic", ["one.svg"], "--final");
    assert.equal(code, 1);
    assert.deepEqual(json.graphics[0].findings.map((f) => f.code), ["graphic-active"]);
    assert.equal(made.read("one.svg"), source);
    assert.ok(!existsSync(join(made.dir, "preview")) && !existsSync(join(made.dir, "manifest.json")));
  });

  test("a website gets a PNG, in double size on request, and a PDF on request", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicFixture("harbor", "steps") });
    const { json } = await made.command("graphic", ["one.svg"], "--final", "--pdf");
    assert.deepEqual(json.graphics[0].exports, ["export/one.png", "export/one.pdf"]);
    assert.deepEqual(made.manifest().graphics.one.exports, ["export/one.png", "export/one.pdf"]);
    assert.deepEqual(pngSize(readFileSync(join(made.dir, "export/one.png"))), [1200, 620]);
    const pdf = join(made.dir, "export/one.pdf");
    assert.match(run("pdfinfo", pdf), /Title:\s+From the water to the winter shed\n/);
    assert.match(run("pdfinfo", pdf), /Pages:\s+1\n[^]*Page size:\s+1200 x (619\.9\d*|620) pts/);
    assert.equal(run("pdfimages", "-list", pdf).trim().split("\n").length, 2);
    for (const font of run("pdffonts", pdf).trim().split("\n").slice(2)) assert.match(font, /SpaceGrotesk.* yes yes yes/);
    const again = await made.command("graphic", ["one.svg"], "--final", "--double");
    assert.deepEqual(again.json.graphics[0].exports, ["export/one.png", "export/one.pdf"]);
    assert.ok(existsSync(pdf));
    assert.deepEqual(pngSize(readFileSync(join(made.dir, "export/one.png"))), [2400, 1240]);
    // What was exported once is made again. Whoever does not want it any more deletes it.
    rmSync(pdf);
    const last = await made.command("graphic", ["one.svg"], "--final");
    assert.deepEqual(last.json.graphics[0].exports, ["export/one.png"]);
    assert.deepEqual(pngSize(readFileSync(join(made.dir, "export/one.png"))), [2400, 1240]);
  });

  test("a document uses the SVG, except for texts that document tools take apart", async () => {
    const made = makeGraphics("orchard", { "en.svg": graphicWith("orchard", label("Boats")), "ar.svg": graphicWith("orchard", label("Boats", 'transform="translate(400)"'), { lang: "ar" }) });
    const { json } = await made.command("graphic", ["en.svg", "ar.svg"], "--final");
    assert.deepEqual(json.graphics.map((g) => [g.findings, g.exports]), [[[], []], [[], ["export/ar.png"]]]);
    assert.deepEqual((await made.command("graphic", ["en.svg"], "--final", "--png")).json.graphics[0].exports, ["export/en.png"]);
  });

  test("numbers may come from the text the graphic stands in", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicWith("harbor", `<g data-header=""/>${label("40 boats").replace('y="200"', 'y="300"')}`), "text.md": "We counted 40 boats.\n" });
    const bare = await made.command("graphic", ["one.svg"]);
    assert.deepEqual([bare.code, bare.json.graphics[0].findings.map((f) => f.code)], [1, ["number-unsourced"]]);
    const sourced = await made.command("graphic", ["one.svg"], "--text", join(made.dir, "text.md"));
    assert.deepEqual([sourced.code, sourced.json.graphics[0].findings], [0, []]);
    writeFileSync(join(made.dir, "plan.md"), "## Facts\n\n| Fact | Source |\n| --- | --- |\n| 40 boats | the request |\n");
    assert.equal((await made.command("graphic", ["one.svg"])).code, 0);
    assert.equal((await made.command("graphic", ["one.svg"], "--text", join(made.dir, "missing.md"))).code, 2);
  });

  test("a refused export removes the older one", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicWith("harbor", label("Boats")), "two.svg": graphicWith("harbor", label("Sails")) });
    await made.command("graphic", ["one.svg", "two.svg"], "--final");
    writeFileSync(join(made.dir, "one.svg"), made.read("one.svg").replace('data-width="800"', 'data-width="20"'));
    const { code, json } = await made.command("graphic", ["one.svg", "two.svg"], "--final");
    assert.equal(code, 1);
    assert.deepEqual(json.graphics.map((g) => [g.exports, g.removed]), [[[], ["export/one.png"]], [["export/two.png"], undefined]]);
    assert.equal(existsSync(join(made.dir, "export/one.png")), false);
    assert.deepEqual(made.manifest().graphics.one.exports, []);
  });

  test("an export refused in between comes back in the same formats and size", async () => {
    const good = graphicWith("harbor", label("Boats"));
    const made = makeGraphics("harbor", { "one.svg": good });
    const final = (...options) => made.command("graphic", ["one.svg"], "--final", ...options);
    await final("--pdf", "--double");
    writeFileSync(join(made.dir, "one.svg"), graphicWith("harbor", label("999 boats")));
    assert.deepEqual((await final()).json.graphics[0].removed, ["export/one.png", "export/one.pdf"]);
    assert.equal((await final()).json.graphics[0].removed, undefined);
    writeFileSync(join(made.dir, "one.svg"), good);
    assert.deepEqual((await final()).json.graphics[0].exports, ["export/one.png", "export/one.pdf"]);
    assert.equal(pngSize(readFileSync(join(made.dir, "export/one.png")))[0], 2400);
    assert.equal("withdrawn" in made.manifest().graphics.one, false);
  });

  test("a preview that cannot be written leaves the drawing as it was", async () => {
    const source = graphicWith("harbor", label("Boats"));
    const made = makeGraphics("harbor", { "one.svg": source, preview: "in the way" });
    assert.notEqual((await made.command("graphic", ["one.svg"])).code, 0);
    assert.equal(made.read("one.svg"), source);
  });

  test("a graphic may be named like a built-in property", async () => {
    const made = makeGraphics("harbor", { "constructor.svg": graphicWith("harbor", label("Boats")) });
    assert.equal((await made.command("adopt", ["."])).json.files[0].status, "new");
    assert.equal((await made.command("graphic", ["constructor.svg"], "--final")).code, 0);
    assert.equal((await made.command("adopt", ["."])).json.files[0].status, "unchanged");
  });

  test("Git sees the kept exports only", async () => {
    const made = makeGraphics("harbor", { "a [1].svg": graphicWith("harbor", label("Boats")), "two.svg": graphicWith("harbor", label("Sails")) });
    const git = (...args) => run("git", "-C", made.dir, "-c", "core.quotePath=false", ...args);
    git("init", "-q");
    const status = () => git("status", "--porcelain", "-uall", "--", ".").trim().split("\n").map((line) => line.slice(3).replaceAll('"', "")).sort();
    await made.command("graphic", ["a [1].svg", "two.svg"], "--final", "--keep", join(made.dir, "export/a [1].png"));
    const kept = [".gitignore", "a [1].svg", "export/a [1].png", "manifest.json", "two.svg"];
    assert.deepEqual(status(), kept);
    await made.command("graphic", ["two.svg"], "--final");
    assert.deepEqual(status(), kept);
    assert.equal((await made.command("graphic", ["two.svg"], "--keep", join(made.project, "elsewhere.png"))).code, 2);
  });

  test("a linked export folder that leads outside is neither emptied nor filled", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicWith("harbor", label("Boats")) });
    await made.command("graphic", ["one.svg"], "--final");
    const outside = tempDir();
    writeFileSync(join(outside, "one.png"), "keep me");
    renameSync(join(made.dir, "export"), join(made.dir, "old"));
    symlinkSync(outside, join(made.dir, "export"));
    const { code, stderr } = await made.command("graphic", ["one.svg"], "--final");
    assert.equal(code, 2);
    assert.match(stderr, /outside/);
    assert.equal(readFileSync(join(outside, "one.png"), "utf8"), "keep me");
  });

  test("lines somebody added to our .gitignore stay", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicWith("harbor", label("Boats")) });
    await made.command("graphic", ["one.svg"], "--final", "--keep", join(made.dir, "export/one.png"));
    writeFileSync(join(made.dir, ".gitignore"), `${made.read(".gitignore")}\n# Drafts\n*.afdesign\n`.replaceAll("\n", "\r\n"));
    for (let i = 0; i < 2; i++) await made.command("graphic", ["one.svg"]);
    assert.deepEqual(made.read(".gitignore").split("\n").slice(1), ["preview/", "export/*", "!export/one.png", "", "# Drafts", "*.afdesign", ""]);
  });

  test("a .gitignore of the project's own is left alone", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicWith("harbor", label("Boats")), ".gitignore": "*.tmp\n" });
    await made.command("graphic", ["one.svg"]);
    assert.equal(made.read(".gitignore"), "*.tmp\n");
  });

  test("spaces and umlauts in names work", async () => {
    const made = makeGraphics("harbor", { "ablauf prüfung.svg": graphicWith("harbor", label("Prüfung")) }, { folder: "Grafiken für Übersicht" });
    const { code, json } = await made.command("graphic", ["ablauf prüfung.svg"], "--final");
    assert.equal(code, 0);
    assert.deepEqual(json.graphics[0].exports, ["export/ablauf prüfung.png"]);
    assert.ok(existsSync(join(made.dir, "export/ablauf prüfung.png")));
  });

  test("a kit without the part for graphics names the field", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicWith("harbor", label("Boats")) }, { change: { json: (k) => delete k.graphics } });
    const { code, json } = await made.command("graphic", ["one.svg"]);
    assert.deepEqual([code, json.errors.map((e) => e.field)], [1, ["graphics"]]);
  });

  test("wrong files are a usage error", async () => {
    const made = makeGraphics("harbor", { "one.png": "x" });
    mkdirSync(join(made.dir, "folder.svg"));
    const results = await Promise.all([["one.png"], ["missing.svg"], ["folder.svg"], []].map((files) => made.command("graphic", files)));
    assert.deepEqual(results.map((r) => r.code), [2, 2, 2, 2]);
  });
});
