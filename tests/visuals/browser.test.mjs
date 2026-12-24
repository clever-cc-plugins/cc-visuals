import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, test } from "node:test";
import { findLibrary, launch, parseLdd } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { pluginRoot, runCli, tempDir } from "./helpers.mjs";

const noBrowser = { PLAYWRIGHT_BROWSERS_PATH: tempDir(), CC_VISUALS_NO_SYSTEM_BROWSER: "1" };

// Each test starts its own process or browser, so they can run side by side.
describe("setup and browser", { concurrency: 4 }, () => {
  test("setup reports node, library and browser", async () => {
    const { code, json } = await runCli(["setup"]);
    assert.equal(code, 0);
    assert.equal(json.node.ok, true);
    assert.equal(json.library.ok, true);
    assert.match(json.browser.kind, /^(headless-shell|chrome|msedge)$/);
    assert.equal(typeof json.browser.sandbox, "boolean");
    assert.deepEqual(json.nextSteps, []);
  });

  test("without a browser, setup exits 2 and names the next step", async () => {
    const { code, json } = await runCli(["setup"], { env: noBrowser });
    assert.equal(code, 2);
    assert.equal(json.browser, null);
    assert.ok(json.nextSteps.some((s) => s.includes("--install-browser")));
  });

  test("the library is found in the first folder that has it", () => {
    assert.equal(findLibrary([tempDir()]), null);
    assert.equal(findLibrary([tempDir(), pluginRoot]), join(pluginRoot, "node_modules/playwright-core"));
  });

  test("missing system libraries are parsed from ldd output", () => {
    assert.deepEqual(parseLdd("\tlibnss3.so => not found\n\tlibc.so.6 => /lib/libc.so.6 (0x0)"), ["libnss3.so"]);
  });

  test("launch opens a browser that renders", async () => {
    const { browser, info } = await launch();
    try {
      assert.match(info.version, /^\d+\./);
      const page = await browser.newPage();
      await page.setContent("<h1>ok</h1>");
      assert.equal(await page.textContent("h1"), "ok");
    } finally {
      await browser.close();
    }
  });

  test("self test renders ten pages", async () => {
    const { json } = await runCli(["setup", "--self-test"]);
    assert.equal(json.selfTest.pages, 10);
    assert.ok(json.selfTest.ms > 0);
    if (process.platform === "linux") assert.ok(json.selfTest.peakMemoryMb > 0);
  });

  test("unknown command exits 2 with usage", async () => {
    const { code, stderr } = await runCli(["nonsense"]);
    assert.equal(code, 2);
    assert.match(stderr, /Usage/);
  });

  test("unknown option exits 2 with usage", async () => {
    const { code, stderr } = await runCli(["setup", "--nope"]);
    assert.equal(code, 2);
    assert.match(stderr, /--nope/);
  });
});
