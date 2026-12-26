import assert from "node:assert/strict";
import { once } from "node:events";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { describe, test } from "node:test";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { runDocuments } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/documents.mjs";
import { assertAccessible, kitDir, pdfAttachments, pdfInfo, pluginRoot, pngSize, projectDir, runCli, tempDir } from "./helpers.mjs";

// A folder with a program called uv that does what `script` says.
function fakeUv(script) {
  const dir = tempDir();
  writeFileSync(join(dir, "uv"), `#!/bin/sh\n${script}\n`);
  chmodSync(join(dir, "uv"), 0o755);
  return { PATH: dir };
}
const kit = async () => (await loadKit(kitDir("harbor"), projectDir("harbor"))).kit;
const settings = "---\nlang: en\ndocument:\n  template: leaflet\n  icon: anchor\n---\n\n";
const setup = (env, ...options) => runCli(["setup", "--documents", ...options], { env });

describe("documents: setup", { concurrency: 4 }, () => {
  test("a system that has everything has no next steps", async () => {
    const { code, json } = await setup({});
    assert.equal(code, 0);
    assert.deepEqual([json.documents.weasyprint, json.documents.pango, json.documents.nextSteps], ["70.0", true, []]);
    assert.match(json.documents.uv, /^\d+\./);
  });

  test("a missing uv is named, and posts do not ask for it", async () => {
    const { code, json } = await setup({ PATH: tempDir() });
    assert.equal(code, 2);
    assert.equal(json.documents.uv, null);
    assert.match(json.documents.nextSteps[0], /uv/);
    const plain = await runCli(["setup"], { env: { PATH: tempDir() } });
    assert.equal(plain.code, 0);
    assert.equal("documents" in plain.json, false);
  });

  test("loading the packages without uv names the next step as well", async () => {
    const { code, json } = await setup({ PATH: tempDir() }, "--install-documents");
    assert.equal(code, 2);
    assert.match(json.documents.nextSteps[0], /Install uv/);
  });

  test("packages that were never loaded are named with the command that loads them", async () => {
    const { code, json } = await setup(fakeUv('[ "$1" = --version ] && echo "uv 0.14.0" && exit 0; echo "Packages were unavailable because the network was disabled." >&2; exit 1'));
    assert.equal(code, 2);
    assert.match(json.documents.nextSteps[0], /setup --documents --install-documents/);
  });

  test("a missing Pango is named, with the packages for Debian and macOS", async () => {
    const { code, json } = await setup(fakeUv(`[ "$1" = --version ] && echo "uv 0.14.0" && exit 0; echo '{"missing":"pango","detail":"cannot load library"}'; exit 3`));
    assert.equal(code, 2);
    assert.equal(json.documents.pango, false);
    assert.match(json.documents.nextSteps[0], /libpango-1\.0-0.*brew install pango/s);
  });

  test("a document needs no browser and leaves nothing in the plugin folder", async () => {
    const imagesDir = tempDir();
    const { documents } = await runDocuments({ kit: await kit(), documents: [{ id: "one", source: `${settings}# Winter work\n\nThe hull dries.`, dir: imagesDir }], imagesDir });
    assert.equal(documents[0].info.pageCount, 1);
    assert.equal(documents[0].info.title, "Winter work");
    assert.equal(pngSize(readFileSync(documents[0].pages[0]))[0], Math.ceil((210 / 25.4) * 110));
    assert.match(await pdfInfo(documents[0].pdf), /Creator:\s+cc-visuals/);
    await assertAccessible(documents[0].pdf);
    assert.equal(existsSync(join(pluginRoot, "skills/_shared/scripts/document/__pycache__")), false);
  });

  test("a fault in one document does not stop the others", async () => {
    const imagesDir = tempDir();
    const broken = await kit();
    broken.documents.templates.broken = { ...broken.documents.templates.leaflet, opening: null };
    const document = (id, template) => ({ id, template, source: `${settings}# T\n\nText.`, dir: imagesDir });
    const { documents } = await runDocuments({ kit: broken, documents: [document("one", "broken"), document("two", "leaflet")], imagesDir });
    assert.deepEqual(documents[0].findings.map((f) => [f.code, f.severity]), [["build-failed", "block"]]);
    assert.match(documents[0].findings[0].detail, /TypeError.*template\.py/s);
    assert.deepEqual([documents[0].pdf, documents[0].info.pageCount, documents[1].findings, documents[1].info.pageCount], [null, 0, [], 1]);
  });

  test("a font with a range of weights gives no warning", async () => {
    const imagesDir = tempDir();
    const variable = await kit();
    variable.fonts = variable.fonts.map((font) => ({ ...font, weight: "200 800" }));
    const { documents } = await runDocuments({ kit: variable, documents: [{ id: "one", source: `${settings}# T\n\nText.`, dir: imagesDir }], imagesDir });
    assert.deepEqual(documents[0].findings.filter((f) => f.code === "css-ignored"), []);
  });

  test("settings for uv in the folder of the text are not read", async () => {
    const cwd = tempDir();
    writeFileSync(join(cwd, "uv.toml"), `cache-dir = "${join(cwd, "empty")}"`);
    assert.deepEqual((await runCli(["setup", "--documents"], { cwd })).json.documents.nextSteps, []);
  });

  test("a text cannot make WeasyPrint load a file or an address", async () => {
    const imagesDir = tempDir();
    writeFileSync(join(imagesDir, "secret.txt"), "secret");
    const asked = [];
    const server = createServer((request, response) => (asked.push(request.url), response.end())).listen(0, "127.0.0.1");
    await once(server, "listening");
    const local = `http://127.0.0.1:${server.address().port}`;
    const source = `${settings}# Title\n\n![a](${local}/picture.png)\n\n<link rel="stylesheet" href="${local}/a.css"><link rel="attachment" href="file://${imagesDir}/secret.txt">\n`;
    const { documents } = await runDocuments({ kit: await kit(), documents: [{ id: "one", source, dir: imagesDir }], imagesDir }).finally(() => server.close());
    assert.deepEqual(asked, []);
    assert.match(await pdfAttachments(documents[0].pdf), /^0 embedded files/);
  });
});
