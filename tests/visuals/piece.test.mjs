import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { loadPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/piece.mjs";
import { makePiece, runCli } from "./helpers.mjs";

for (const [label, change, field] of [
  ["image with two pages", (p) => p.pages.push(p.pages[0]), "pages"],
  ["document with five pages", (p) => Object.assign(p, { form: "document", documentTitle: "T", pages: Array(5).fill(p.pages[0]) }), "pages"],
  ["document without a title", (p) => Object.assign(p, { form: "document", pages: Array(6).fill(p.pages[0]) }), "documentTitle"],
  ["language as a word", (p) => (p.language = "German"), "language"],
  ["language in the wrong form", (p) => (p.language = "de_DE"), "language"],
  ["unknown frame", (p) => (p.pages[0].frame = "nope"), "pages[0].frame"],
  ["unknown world", (p) => (p.world = "constructor"), "world"],
  ["missing alt text", (p) => (p.pages[0].alt = " "), "pages[0].alt"],
  ["missing centre file", (p) => (p.pages[0].centre = "pages/09.html"), "pages[0].centre"],
  ["centre that is a folder", (p) => (p.pages[0].centre = "pages"), "pages[0].centre"],
  ["centre that is a pipe", (p, dir) => (assert.equal(spawnSync("mkfifo", [join(dir, "pages/pipe.html")]).status, 0), (p.pages[0].centre = "pages/pipe.html")), "pages[0].centre"],
  ["centre outside the piece", (p) => (p.pages[0].centre = "../../kit/frames/poster.html"), "pages[0].centre"],
  ["series part out of range", (p) => (p.series = { name: "S", part: 3, of: 2 }), "series"],
])
  test(`piece: ${label}`, async () => {
    const { dir, kitPath, project } = makePiece("harbor");
    const file = join(dir, "piece.json");
    const json = JSON.parse(readFileSync(file, "utf8"));
    change(json, dir);
    writeFileSync(file, JSON.stringify(json));
    const { kit } = await loadKit(kitPath, project);
    const { piece, errors } = await loadPiece(dir, kit);
    assert.equal(piece, null);
    assert.deepEqual(errors.map((e) => e.field), [field]);
  });

test("the render command writes previews, and exports only with --final", async () => {
  const { dir, kitPath, project } = makePiece("orchard");
  const args = ["render", dir, "--kit", kitPath, "--project", project];
  const draft = await runCli(args);
  assert.equal(draft.code, 0);
  assert.deepEqual(draft.json.previews, ["preview/01.png", "preview/01-phone.png"]);
  assert.equal(existsSync(join(dir, "image.png")), false);
  const final = await runCli([...args, "--final"]);
  assert.deepEqual(final.json.files, ["image.png", "manifest.json"]);
  assert.ok(existsSync(join(dir, "image.png")));
});
