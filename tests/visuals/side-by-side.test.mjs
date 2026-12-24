import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { kitDir, pngSize, runCli, tempDir } from "./helpers.mjs";

const picture = join(kitDir("harbor"), "../brand/logo-light.svg");

test("several previews become one picture to choose from", async () => {
  const dir = tempDir();
  const out = join(dir, "choice.png");
  const { code, json } = await runCli(["side-by-side", picture, picture, picture, "--out", out]);
  assert.equal(code, 0);
  assert.deepEqual(json, { file: out });
  const [width, height] = pngSize(readFileSync(out));
  assert.equal(width, 3 * 540 + 4 * 40);
  assert.ok(height > 700 && height < 900, `height ${height}`);
});

test("an existing picture is not overwritten", async () => {
  const out = join(tempDir(), "choice.png");
  writeFileSync(out, "mine");
  assert.equal((await runCli(["side-by-side", picture, "--out", out])).code, 2);
  assert.equal(readFileSync(out, "utf8"), "mine");
});

test("wrong calls say what is missing", async () => {
  const out = join(tempDir(), "choice.png");
  assert.equal((await runCli(["side-by-side", "--out", out])).code, 2);
  assert.equal((await runCli(["side-by-side", picture])).code, 2);
  assert.equal((await runCli(["side-by-side", "/nowhere/01.png", "--out", out])).code, 2);
  assert.ok(!existsSync(out));
});
