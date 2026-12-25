import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { writeInside } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/export.mjs";
import { tempDir } from "./helpers.mjs";

test("writing replaces a link instead of following it", () => {
  const [dir, outside] = [tempDir(), join(tempDir(), "victim.txt")];
  writeFileSync(outside, "keep me");
  symlinkSync(outside, join(dir, "image.png"));
  writeInside(dir, "image.png", "new");
  assert.equal(readFileSync(outside, "utf8"), "keep me");
  assert.equal(readFileSync(join(dir, "image.png"), "utf8"), "new");
  assert.deepEqual(readdirSync(dir), ["image.png"]);
});

test("no folder is made behind a link that leads outside", () => {
  const [dir, outside] = [tempDir(), tempDir()];
  symlinkSync(outside, join(dir, "preview"));
  assert.throws(() => writeInside(dir, "preview/phone/01.png", "new"), /outside/);
  assert.deepEqual(readdirSync(outside), []);
});

test("a linked folder that leads outside is refused", () => {
  const [dir, outside] = [tempDir(), tempDir()];
  symlinkSync(outside, join(dir, "preview"));
  assert.throws(() => writeInside(dir, "preview/01.png", "new"), /outside/);
  assert.deepEqual(readdirSync(outside), []);
});

test("missing folders are created and existing files replaced", () => {
  const dir = tempDir();
  mkdirSync(join(dir, "preview"));
  writeInside(dir, "preview/01.png", "a");
  writeInside(dir, "preview/01.png", "b");
  writeInside(dir, "other/02.png", "c");
  assert.equal(readFileSync(join(dir, "preview/01.png"), "utf8"), "b");
  assert.equal(readFileSync(join(dir, "other/02.png"), "utf8"), "c");
});
