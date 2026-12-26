import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { changeKit, copyProject, runCli, tempDir } from "./helpers.mjs";

const heads = { harbor: "template: leaflet\n  icon: anchor", orchard: "template: almanac\n  picture: ../../../brand/pictures/rows.jpg\n  picture-alt: Rows\n  picture-marked: no" };
const source = (name, body) => `---\ntitle: A sample\nlang: en\ndocument:\n  ${heads[name]}\n---\n\n${body}\n`;
const body = "## First\n\nText of the sample.\n\n## Second\n\nMore text.";

// A kit whose only sample is a document, and a system without a browser.
function sampled(name, text = body) {
  const { project, kit } = copyProject(name);
  rmSync(join(kit, "samples"), { recursive: true });
  mkdirSync(join(kit, "samples/long"), { recursive: true });
  const file = join(kit, "samples/long/document.md");
  writeFileSync(file, source(name, text));
  const env = { PLAYWRIGHT_BROWSERS_PATH: tempDir(), CC_VISUALS_NO_SYSTEM_BROWSER: "1" };
  const command = async (...args) => {
    const { code, json, stderr } = await runCli([...args, "--kit", kit, "--project", project], { env });
    return { code, json, stderr, found: json?.findings?.map((f) => [f.code, f.severity, f.sample]) };
  };
  return { kit, file, command, approvedFile: join(kit, "samples/approved.json") };
}

describe("samples of documents", { concurrency: 2 }, () => {
  test("they are approved and compared without a browser; a shifted heading is found, a tiny shift and another plugin are not", async () => {
    const { kit, file, command, approvedFile } = sampled("harbor");
    const approved = await command("samples", "--approve");
    assert.deepEqual([approved.code, approved.json], [0, { samples: ["long"], findings: [] }], approved.stderr);
    assert.ok(existsSync(join(kit, "samples/long/approved-01.png")));
    const record = JSON.parse(readFileSync(approvedFile, "utf8"));
    assert.deepEqual([record.browser, record.documents.kind], [null, "WeasyPrint"]);

    writeFileSync(approvedFile, JSON.stringify({ ...record, pluginVersion: "0.0.1" }));
    const css = join(kit, "documents/leaflet.css");
    appendFileSync(css, "main { margin-block-start: calc(7mm + 1px); }");
    assert.deepEqual((await command("samples", "--compare")).json.findings, []);
    const stale = await command("document", file);
    assert.deepEqual([stale.code, stale.found], [0, [["samples-stale", "warn", undefined]]]);

    const calm = readFileSync(css, "utf8");
    appendFileSync(css, "h2 { color: var(--role-surface); }");
    assert.deepEqual([...new Set((await command("samples", "--compare")).found.map(String))], ["contrast-low,block,long"]);

    writeFileSync(css, `${calm}h2 { padding-top: 9px; }`);
    const { code, json, found } = await command("samples", "--compare");
    assert.equal(code, 1);
    assert.deepEqual([...new Set(found.map(String))], ["sample-shifted,block,long"]);
    assert.match(json.findings[0].text, /First/);
  });

  test("images of pages that a sample no longer has are removed, and nothing else", async () => {
    const { kit, command } = sampled("harbor");
    for (const name of ["approved-07.png", "approved-notes.png"]) writeFileSync(join(kit, "samples/long", name), "x");
    assert.equal((await command("samples", "--approve")).code, 0);
    assert.deepEqual(readdirSync(join(kit, "samples/long")).sort(), ["approved-01.png", "approved-notes.png", "document.md"]);
  });

  test("a sample with blocking findings cannot be approved, and one that is new is mentioned", async () => {
    const { file, command, approvedFile } = sampled("harbor", "![](nope.png)");
    const { code, found } = await command("samples", "--approve");
    assert.deepEqual([code, found.map((f) => f[0])], [1, ["alt-missing", "file-refused"]]);
    assert.ok(!readdirSync(dirname(approvedFile)).includes("approved.json"));
    writeFileSync(file, source("harbor", body));
    await command("samples", "--approve");
    writeFileSync(approvedFile, JSON.stringify({ ...JSON.parse(readFileSync(approvedFile, "utf8")), layouts: {} }));
    assert.deepEqual((await command("samples", "--compare")).found, [["sample-unapproved", "warn", "long"]]);
  });

  test("validate compares the width of figures with the placement", async () => {
    const { kit, file, command } = sampled("orchard", "![Rows](../../../brand/pictures/rows.jpg)");
    const warnings = async () => (await command("validate")).json.warnings.map((w) => [w.code, w.field]);
    changeKit(kit, { json: (k) => delete k.frames });
    assert.deepEqual(await warnings(), []);
    changeKit(kit, { json: (k) => (k.graphics.placements.page.shownAt = "150mm") });
    assert.deepEqual(await warnings(), [["figures-differ", "graphics.placements.page.shownAt"]]);
    writeFileSync(file, source("orchard", body));
    assert.deepEqual(await warnings(), [["figures-missing", "samples.long"]]);
    rmSync(file);
    assert.deepEqual(await warnings(), [["sample-missing", "documents.templates.almanac"]]);
  });

  test("validate names a sample that cannot be built, and leaves nothing in the temporary folder", async () => {
    const { kit } = sampled("harbor", "![](nope.png)");
    changeKit(kit, { json: (k) => delete k.frames });
    const TMPDIR = tempDir();
    const { json } = await runCli(["validate", "--kit", kit, "--project", join(kit, "..")], { env: { TMPDIR } });
    assert.deepEqual(json.warnings.map((w) => [w.code, w.field]), [["sample-blocked", "samples.long"]]);
    assert.match(json.warnings[0].detail, /alt-missing, file-refused/);
    assert.deepEqual(readdirSync(TMPDIR).filter((name) => name.startsWith("cc-visuals")), []);
  });

  test("a comparison goes on where documents cannot be made", async () => {
    const { kit, command } = sampled("harbor");
    assert.equal((await command("samples", "--approve")).code, 0);
    const { code, json } = await runCli(["samples", "--compare", "--kit", kit, "--project", join(kit, "..")], { env: { PATH: tempDir() } });
    assert.deepEqual([code, json?.findings.map((f) => [f.code, f.severity, f.sample])], [0, [["samples-unchecked", "warn", "long"]]]);
  });

  test("validate goes on where documents cannot be made", async () => {
    const { kit } = sampled("harbor");
    changeKit(kit, { json: (k) => delete k.frames });
    const { code, json } = await runCli(["validate", "--kit", kit, "--project", join(kit, "..")], { env: { PATH: tempDir() } });
    assert.equal(code, 0);
    assert.deepEqual(json.warnings.map((w) => w.code), ["samples-unchecked"]);
  });
});
