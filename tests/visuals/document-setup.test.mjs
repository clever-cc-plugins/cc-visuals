import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { runDocuments } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/documents.mjs";
import { assertAccessible, pdfInfo, pluginRoot, pngSize, runCli, tempDir } from "./helpers.mjs";

// A folder with a program called uv that does what `script` says.
function fakeUv(script) {
  const dir = tempDir();
  writeFileSync(join(dir, "uv"), `#!/bin/sh\n${script}\n`);
  chmodSync(join(dir, "uv"), 0o755);
  return { PATH: dir };
}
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
    const { documents } = await runDocuments({ documents: [{ id: "one", source: "# Winter work\n\nThe hull dries.", dir: imagesDir }], imagesDir });
    assert.equal(documents[0].info.pageCount, 1);
    assert.equal(documents[0].info.title, "Winter work");
    assert.equal(pngSize(readFileSync(documents[0].pages[0]))[0], Math.ceil((210 / 25.4) * 110));
    assert.match(await pdfInfo(documents[0].pdf), /Creator:\s+cc-visuals/);
    await assertAccessible(documents[0].pdf);
    assert.equal(existsSync(join(pluginRoot, "skills/_shared/scripts/document/__pycache__")), false);
  });
});
