import assert from "node:assert/strict";
import { cpSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, test } from "node:test";
import { findLibrary, launch, parseLdd, sandboxWarnings, tryLaunch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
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

  test("a second library is looked up on its own", () => {
    assert.equal(findLibrary([pluginRoot], "axe-core"), join(pluginRoot, "node_modules/axe-core"));
    assert.equal(findLibrary([tempDir()], "axe-core"), null);
  });

  test("setup --pages reports axe-core", async () => {
    const { code, json } = await runCli(["setup", "--pages"]);
    assert.equal(code, 0);
    assert.deepEqual(json, { pages: { axe: { ok: true, path: join(pluginRoot, "node_modules/axe-core") }, nextSteps: [] } });
  });

  test("an older installation without axe-core goes on working, and setup --pages names the next step", async () => {
    const [plugin, data] = [join(tempDir(), "plugin"), tempDir()];
    cpSync(pluginRoot, plugin, { recursive: true, filter: (path) => basename(path) !== "node_modules" });
    mkdirSync(join(data, "node_modules"));
    symlinkSync(join(pluginRoot, "node_modules/playwright-core"), join(data, "node_modules/playwright-core"), "junction");
    const cli = join(plugin, "skills/_shared/scripts/visuals.mjs");
    const plain = await runCli(["setup", "--data", data], { cli });
    assert.equal(plain.code, 0);
    assert.deepEqual(Object.keys(plain.json), ["node", "library", "browser", "missingLibraries", "warnings", "nextSteps"]);
    assert.deepEqual(plain.json.nextSteps, []);
    const pages = await runCli(["setup", "--pages", "--data", data], { cli });
    assert.equal(pages.code, 2);
    assert.deepEqual(pages.json.pages.axe, { ok: false, path: null });
    assert.match(pages.json.pages.nextSteps.join(), /--install-library/);
  });

  // Stands in for a browser that closed the connection but goes on running, which keeps the process of the tool alive.
  test("a command ends when the browser is gone", { timeout: 20_000 }, async () => {
    const [plugin, data] = [join(tempDir(), "plugin"), tempDir()];
    cpSync(pluginRoot, plugin, { recursive: true, filter: (path) => basename(path) !== "node_modules" });
    const library = join(data, "node_modules/playwright-core");
    mkdirSync(library, { recursive: true });
    writeFileSync(join(library, "package.json"), "{}");
    writeFileSync(join(library, "index.mjs"), 'const newContext = async () => { throw new Error("The browser has been closed\\nBrowser logs"); };\nexport const chromium = { launch: async () => (setInterval(() => {}, 1000), { version: () => "1", close: async () => {}, newContext }) };');
    const image = join(data, "a.png");
    writeFileSync(image, "x");
    const { code, json } = await runCli(["colors", image, "--data", data], { cli: join(plugin, "skills/_shared/scripts/visuals.mjs") });
    assert.deepEqual([code, json.errors], [1, [{ field: image, message: `${image} cannot be measured: The browser has been closed` }]]);
  });

  test("a browser that closes at once in a long temporary folder leads to TMPDIR before a download", async () => {
    const data = tempDir();
    const plugin = join(data, "plugin");
    cpSync(pluginRoot, plugin, { recursive: true, filter: (path) => basename(path) !== "node_modules" });
    const library = join(data, "node_modules/playwright-core");
    mkdirSync(library, { recursive: true });
    writeFileSync(join(library, "package.json"), "{}");
    writeFileSync(join(library, "cli.js"), ""); // Names no downloaded browser.
    writeFileSync(join(library, "index.mjs"), 'export const chromium = { launch: async () => { throw new Error("browserType.launch: Target page, context or browser has been closed"); } };');
    const long = join(data, "x".repeat(70));
    mkdirSync(long);
    const steps = async (folder) => (await runCli(["setup", "--data", data], { cli: join(plugin, "skills/_shared/scripts/visuals.mjs"), env: { TMPDIR: folder, TEMP: folder, TMP: folder } })).json.nextSteps;
    const [first, second] = await steps(long);
    assert.match(first, /TMPDIR/);
    assert.match(second, /--install-browser/);
    assert.deepEqual(await steps("/tmp"), [second]);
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

  // Stands in for a system whose browsers fail in a given way, which a test cannot set up for real.
  const failing = (messages) => {
    const attempts = [];
    const launch = async ({ channel, chromiumSandbox }) => {
      const kind = channel ?? "headless-shell";
      attempts.push(`${kind}:${chromiumSandbox}`);
      if (chromiumSandbox && messages[kind]) throw new Error(messages[kind]);
      return { version: () => "1.0" };
    };
    return { chromium: { launch }, attempts };
  };
  const noSandbox = "Failed to launch\n[FATAL:zygote_host_impl_linux.cc] No usable sandbox! If you are running on Ubuntu 23.10+";

  test("a sandboxed system browser is preferred over an unsandboxed one", async () => {
    const { chromium } = failing({ "headless-shell": noSandbox });
    const { info } = await tryLaunch(chromium);
    assert.deepEqual(info, { kind: "chrome", version: "1.0", sandbox: true });
  });

  test("the sandbox is only given up when the system has none", async () => {
    const { chromium } = failing({ "headless-shell": noSandbox, chrome: "Executable not found", msedge: "Executable not found" });
    const { info } = await tryLaunch(chromium);
    assert.deepEqual(info, { kind: "headless-shell", version: "1.0", sandbox: false });
  });

  test("any other launch error keeps the sandbox on", async () => {
    const other = "error while loading shared libraries: libnss3.so";
    const { chromium, attempts } = failing({ "headless-shell": other, chrome: other, msedge: other });
    const { browser } = await tryLaunch(chromium);
    assert.equal(browser, null);
    assert.ok(attempts.every((a) => a.endsWith(":true")));
  });

  test("running without a sandbox is a visible warning", () => {
    assert.match(sandboxWarnings({ kind: "headless-shell", version: "1.0", sandbox: false })[0], /without its sandbox/);
    assert.deepEqual(sandboxWarnings({ kind: "chrome", version: "1.0", sandbox: true }), []);
  });

  test("the edges of small letters have no colors", async () => {
    const { browser } = await launch();
    try {
      const page = await browser.newPage({ viewport: { width: 300, height: 60 } });
      await page.setContent('<body style="background:#fff;color:#000;font-size:16px">Many small letters in a row');
      const data = (await page.screenshot()).toString("base64");
      const strongest = await page.evaluate(async (png) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
        const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
        context.drawImage(bitmap, 0, 0);
        const { data: d } = context.getImageData(0, 0, bitmap.width, bitmap.height);
        let most = 0;
        for (let i = 0; i < d.length; i += 4) most = Math.max(most, Math.abs(d[i] - d[i + 2]));
        return most;
      }, data);
      assert.equal(strongest, 0);
    } finally {
      await browser.close();
    }
  });
});
