import assert from "node:assert/strict";
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { changeKit, graphicFixture, graphicWith, kitNames, makeGraphics, makePiece, pngSize, runCli } from "./helpers.mjs";

const samples = ({ kitPath, project }, mode) => runCli(["samples", "--kit", kitPath, "--project", project, mode]);
const css = (made, frame, extra) => appendFileSync(join(made.kitPath, `frames/${frame}.css`), extra);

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
