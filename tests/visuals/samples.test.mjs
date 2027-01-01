import assert from "node:assert/strict";
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { changeKit, conflict, filesIn, graphicFixture, graphicWith, kitNames, makeGraphics, makePiece, pngSize, runCli } from "./helpers.mjs";

const samples = ({ kitPath, project }, mode) => runCli(["samples", "--kit", kitPath, "--project", project, mode]);
const css = (made, frame, extra) => appendFileSync(join(made.kitPath, `frames/${frame}.css`), extra);
// Changes one color token by hand.
const changeColor = (made, from, to) => changeKit(made.kitPath, { files: { "kit.tokens.json": (text) => text.replace(from, to) } });
const lookWarnings = async ({ kitPath, project }) => (await runCli(["validate", "--kit", kitPath, "--project", project])).json.warnings.filter((w) => w.code === "look-changed");

describe("samples", { concurrency: 3 }, () => {
  for (const name of kitNames)
    test(`${name}: nothing has shifted right after approval`, async () => {
      const made = makePiece(name);
      const approved = await samples(made, "--approve");
      assert.equal(approved.code, 0);
      assert.equal(approved.json.samples.length, 2);
      assert.ok(existsSync(join(made.kitPath, "samples", approved.json.samples[0], "approved-01.png")));
      const compared = await samples(made, "--compare");
      assert.equal(compared.code, 0);
      assert.deepEqual(compared.json.findings, []);
    });

  test("a shift is reported with sample, element and both positions, a tiny one is not", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    css(made, "poster", '[data-slot="title"] { top: 151px; }');
    assert.deepEqual((await samples(made, "--compare")).json.findings, []);
    css(made, "poster", '[data-slot="title"] { top: 160px; }');
    const { code, json } = await samples(made, "--compare");
    assert.equal(code, 1);
    assert.deepEqual(json.findings.map((f) => [f.code, f.sample]), [["sample-shifted", "poster"]]);
    assert.match(json.findings[0].text, /A sample title/);
    assert.match(json.findings[0].detail, /150.*160/);
    assert.deepEqual(json.pictures.map((p) => p.sample), ["poster"]);
  });

  test("a changed color is named with both values and shown before and after, until it is approved", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    changeColor(made, "#7fe0b8", "#a0e8c8");
    const before = filesIn(made.project);
    const { code, json } = await samples(made, "--compare");
    assert.equal(code, 1);
    assert.deepEqual(json.findings.map((f) => [f.code, f.severity, f.text, f.detail]), ["worlds.day.bold.accent", "worlds.day.document.mark", "tokens.color.mint"].map((name) => ["look-changed", "block", name, "Approved: #7fe0b8. Now: #a0e8c8."]));
    assert.deepEqual(json.pictures.map((p) => p.sample), ["poster", "sheet"]);
    for (const { sample, approved, now } of json.pictures) {
      assert.equal(approved, join(made.kitPath, "samples", sample, "approved-01.png"));
      assert.ok(!now.startsWith(made.project), now);
      assert.deepEqual(pngSize(readFileSync(now)), [1080, 1350]);
    }
    const [poster] = json.pictures;
    assert.ok(!readFileSync(poster.approved).equals(readFileSync(poster.now)));
    assert.deepEqual(filesIn(made.project), before);
    await samples(made, "--approve");
    const again = await samples(made, "--compare");
    assert.deepEqual([again.code, again.json.findings, again.json.pictures], [0, [], []]);
  });

  test("a changed logo is noticed, and a picture that is not there is not named", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    appendFileSync(join(made.project, "brand/logo-dark.svg"), "<!-- new -->");
    rmSync(join(made.kitPath, "samples/poster/approved-01.png"));
    writeFileSync(join(made.kitPath, "samples/poster/approved-20261230.png"), "x"); // Must not count as twenty million pages.
    writeFileSync(join(made.kitPath, "samples/sheet/piece.json"), "{}");
    const { code, json } = await samples(made, "--compare");
    assert.equal(code, 1);
    assert.deepEqual(json.findings.filter((f) => f.code === "look-changed").map((f) => f.text), ["logos.dark"]);
    const [poster, stray, sheet] = json.pictures;
    assert.deepEqual([json.pictures.length, stray.now], [3, null]);
    assert.deepEqual([poster.approved, existsSync(poster.now)], [null, true]);
    assert.deepEqual([existsSync(sheet.approved), sheet.now], [true, null]);
  });

  test("a damaged approval stops posts and graphics with a readable message, before anything is written", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicFixture("harbor", "steps") });
    const { dir, kitPath, project } = makePiece("harbor");
    for (const kit of [made.kitPath, kitPath]) writeFileSync(join(kit, "samples/approved.json"), conflict);
    const before = [filesIn(made.project), filesIn(project)];
    for (const { code, stderr } of [await made.command("graphic", ["one.svg"]), await runCli(["render", dir, "--kit", kitPath, "--project", project])]) {
      assert.equal(code, 2);
      assert.match(stderr, /approved\.json cannot be read/);
      assert.doesNotMatch(stderr, /^\s+at /m);
    }
    assert.deepEqual([filesIn(made.project), filesIn(project)], before);
  });

  test("a look with a value that is no text is a damaged approval", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    const file = join(made.kitPath, "samples/approved.json");
    const approved = JSON.parse(readFileSync(file, "utf8"));
    for (const value of [5, null]) {
      writeFileSync(file, JSON.stringify({ ...approved, look: { ...approved.look, extra: value } }));
      const { code, stderr } = await samples(made, "--compare");
      assert.equal(code, 2);
      assert.match(stderr, /approved\.json cannot be read/);
      assert.doesNotMatch(stderr, /^\s+at /m);
      const { json } = await runCli(["validate", "--kit", made.kitPath, "--project", made.project]);
      assert.ok(json?.warnings.some((w) => w.code === "approval-damaged"), String(value));
    }
  });

  test("a new sample that cannot be drawn says why", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    mkdirSync(join(made.kitPath, "samples/second"));
    writeFileSync(join(made.kitPath, "samples/second/graphic.svg"), graphicFixture("harbor", "steps").replace("<path", "<script/><path"));
    const { code, json } = await samples(made, "--compare");
    assert.deepEqual([code, json.pictures, json.findings.map((f) => [f.code, f.severity, f.sample])], [0, [], [["sample-unapproved", "warn", "second"]]]);
    assert.match(json.findings[0].detail, /cannot be drawn.*graphic-active/);
  });

  test("an approval from before the look was recorded stays valid, without a word", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    const file = join(made.kitPath, "samples/approved.json");
    const { look, ...old } = JSON.parse(readFileSync(file, "utf8"));
    assert.equal(look["worlds.day.bold.accent"], "#7fe0b8");
    writeFileSync(file, JSON.stringify(old));
    changeColor(made, "#7fe0b8", "#a0e8c8");
    const { code, json } = await samples(made, "--compare");
    assert.deepEqual([code, json.findings, json.pictures], [0, [], []]);
    assert.deepEqual(await lookWarnings(made), []);
    writeFileSync(file, JSON.stringify({ ...old, look: "abc" })); // No record of a look either.
    assert.deepEqual((await samples(made, "--compare")).json.findings, []);
  });

  test("validate warns when values differ from the approved look", async () => {
    const made = makePiece("harbor");
    assert.deepEqual(await lookWarnings(made), []);
    await samples(made, "--approve");
    assert.deepEqual(await lookWarnings(made), []);
    changeColor(made, "#7fe0b8", "#a0e8c8");
    const [warning, ...others] = await lookWarnings(made);
    assert.deepEqual([warning.field, others], ["samples", []]);
    assert.match(warning.detail, /^3 values .*samples --compare/);
    for (const sample of ["poster", "sheet"]) rmSync(join(made.kitPath, "samples", sample), { recursive: true });
    assert.deepEqual(await lookWarnings(made), []); // Nothing is left to compare or approve.
  });

  test("an element that is gone or new is reported", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    appendFileSync(join(made.kitPath, "frames/sheet.html"), '<div class="extra" style="position:absolute;left:0;top:0;width:9px;height:9px"></div>');
    const { json } = await samples(made, "--compare");
    assert.deepEqual(json.findings.map((f) => [f.code, f.sample]), [["sample-changed", "sheet"]]);
  });

  test("a sample added after the approval is mentioned, a broken font is reported", async () => {
    const made = makePiece("harbor");
    await samples(made, "--approve");
    cpSync(join(made.kitPath, "samples/poster"), join(made.kitPath, "samples/second"), { recursive: true });
    const added = await samples(made, "--compare");
    assert.equal(added.code, 0);
    assert.deepEqual(added.json.findings.map((f) => [f.code, f.severity, f.sample]), [["sample-unapproved", "warn", "second"]]);
    assert.deepEqual(added.json.pictures.map((p) => [p.sample, p.approved, existsSync(p.now)]), [["second", null, true]]); // The copied picture shows another sample.
    const { fonts } = JSON.parse(readFileSync(join(made.kitPath, "kit.json"), "utf8"));
    writeFileSync(join(made.kitPath, fonts[0].file), "no font");
    const broken = await samples(made, "--compare");
    assert.equal(broken.code, 1);
    assert.ok(broken.json.findings.some((f) => f.code === "font-failed" && f.sample === "poster"));
  });

  test("a sample with blocking findings cannot be approved", async () => {
    const made = makePiece("harbor");
    writeFileSync(join(made.kitPath, "samples/poster/centre.html"), '<p style="font-size:12px;margin:60px">Tiny</p>');
    const { code, json } = await samples(made, "--approve");
    assert.equal(code, 1);
    assert.ok(json.findings.some((f) => f.code === "text-small" && f.sample === "poster"));
    assert.equal(existsSync(join(made.kitPath, "samples/approved.json")), false);
  });

  test("rendering mentions samples approved with another version", async () => {
    const made = makePiece("harbor");
    const render = async () => (await runCli(["render", made.dir, "--kit", made.kitPath, "--project", made.project])).json.findings;
    assert.deepEqual(await render(), []);
    await samples(made, "--approve");
    assert.deepEqual(await render(), []);
    const file = join(made.kitPath, "samples/approved.json");
    const approved = JSON.parse(readFileSync(file, "utf8"));
    writeFileSync(file, JSON.stringify({ ...approved, pluginVersion: "0.0.1" }));
    assert.deepEqual((await render()).map((f) => [f.code, f.severity]), [["samples-stale", "warn"]]);
  });

  test("a kit without samples is no error, comparing without approval is a clear message", async () => {
    const made = makePiece("harbor");
    const unapproved = await samples(made, "--compare");
    assert.equal(unapproved.code, 2);
    assert.match(unapproved.stderr, /--approve/);
    rmSync(join(made.kitPath, "samples"), { recursive: true });
    const none = await samples(made, "--compare");
    assert.equal(none.code, 0);
    assert.deepEqual(none.json, { samples: [], findings: [] });
  });

  test("a sample may be a graphic, also in a kit without frames", async () => {
    const made = makePiece("harbor");
    rmSync(join(made.kitPath, "samples"), { recursive: true });
    changeKit(made.kitPath, { json: (k) => delete k.frames });
    const file = join(made.kitPath, "samples/steps/graphic.svg");
    mkdirSync(join(made.kitPath, "samples/steps"), { recursive: true });
    writeFileSync(file, graphicFixture("harbor", "steps"));
    const approved = await samples(made, "--approve");
    assert.deepEqual([approved.code, approved.json], [0, { samples: ["steps"], findings: [] }]);
    assert.deepEqual(pngSize(readFileSync(join(made.kitPath, "samples/steps/approved-01.png"))), [1200, 620]);
    assert.deepEqual((await samples(made, "--compare")).json.findings, []);
    writeFileSync(file, readFileSync(file, "utf8").replace('<text x="600" y="430"', '<text x="605" y="430"'));
    const { code, json } = await samples(made, "--compare");
    assert.equal(code, 1);
    assert.deepEqual([...new Set(json.findings.map((f) => `${f.code} ${f.sample}`))], ["sample-shifted steps"]);
    writeFileSync(file, graphicFixture("harbor", "steps").replace("<path", "<script/><path"));
    assert.deepEqual((await samples(made, "--approve")).json.findings.map((f) => f.code), ["graphic-active"]);
  });

  test("a chart in a sample needs labels only where the drawing alone has to show them", async () => {
    const made = makePiece("harbor");
    rmSync(join(made.kitPath, "samples"), { recursive: true });
    mkdirSync(join(made.kitPath, "samples/chart"), { recursive: true });
    const approve = async (chart) => {
      writeFileSync(join(made.kitPath, "samples/chart/graphic.svg"), graphicWith("harbor", chart));
      return (await samples(made, "--approve")).json.findings.map((f) => f.code);
    };
    const points = [[200, 340, 12], [600, 260, 20]].map(([x, y, value]) => `<circle cx="${x}" cy="${y}" r="10" data-fill="accent" data-value="${value}"/>`).join("");
    assert.deepEqual(await approve(`<g data-chart="points" data-axis="y">${points}</g>`), []);
    assert.deepEqual(await approve('<g data-chart="bars" data-axis="x"><rect x="100" y="200" width="400" height="60" data-fill="accent" data-value="40"/></g>'), ["chart-label"]);
  });

  test("the graphic command mentions samples approved with another version", async () => {
    const made = makeGraphics("harbor", { "one.svg": graphicFixture("harbor", "steps") });
    writeFileSync(join(made.kitPath, "samples/approved.json"), JSON.stringify({ pluginVersion: "0.0.1", browser: { kind: "x", version: "1" }, layouts: {} }));
    const { code, json } = await made.command("graphic", ["one.svg"]);
    assert.deepEqual([code, json.findings.map((f) => f.code)], [0, ["samples-stale"]]);
  });

  test("exactly one of --approve and --compare is needed", async () => {
    const { code, stderr } = await runCli(["samples", "--kit", "x"]);
    assert.equal(code, 2);
    assert.match(stderr, /--approve or --compare/);
  });
});
