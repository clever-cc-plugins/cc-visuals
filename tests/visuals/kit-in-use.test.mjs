import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { usedFonts } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-paint.mjs";
import { runChecks } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/checks.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { loadPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/piece.mjs";
import { openPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/session.mjs";
import { changeKit, makePiece, runCli } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

async function open(spec, change, use) {
  const { project, kitPath, dir } = makePiece("harbor", spec);
  changeKit(kitPath, change);
  const { kit, errors } = await loadKit(kitPath, project);
  assert.deepEqual(errors, []);
  const { piece } = await loadPiece(dir, kit);
  const session = await openPiece(browser, kit, piece);
  try {
    return await use(session, kit, piece);
  } finally {
    await session.close();
  }
}

test("a world can replace a logo", () => {
  const logo = (session) => session.page.locator("img[data-logo]").evaluate((img) => [new URL(img.src).pathname, img.naturalWidth > 0]);
  return Promise.all([
    open({}, {}, async (session) => assert.deepEqual(await logo(session), ["/logo/light.svg", true])),
    open({ world: "dusk" }, {}, async (session) => assert.deepEqual(await logo(session), ["/logo/dark.svg", true])),
  ]);
});

test("a logo may be named like a built-in property", () =>
  open({}, { json: (k) => (k.logos.constructor = k.logos.light), files: { "frames/poster.html": (s) => s.replace('data-logo="light"', 'data-logo="constructor"') } }, async ({ page }) =>
    assert.equal(await page.locator("img[data-logo]").evaluate((img) => new URL(img.src).pathname), "/logo/constructor.svg"),
  ));

const installed = (family) => ({
  json: (k) => {
    k.fonts = [{ family, installed: true, weight: "400 700", style: "normal", license: "commercial" }];
    k.graphics.font = family;
    delete k.documents;
  },
  files: { "frames/poster.css": (css) => css.replaceAll("Space Grotesk", family) },
});

test("an installed font is a font of the kit", () => open({}, installed("Liberation Sans"), async (session, kit, piece) => assert.deepEqual(await runChecks(session, kit, piece), [])));

test("an installed font that is missing is named, and nothing else about fonts", () =>
  open({}, installed("No Such Font"), async (session, kit, piece) => {
    const found = (await runChecks(session, kit, piece)).filter((f) => f.code.startsWith("font"));
    assert.deepEqual(found.map((f) => [f.code, f.severity, f.text]), [["font-missing", "block", "No Such Font"]]);
  }));

test("a kit without frames can be validated but makes no posts", async () => {
  const { project, kitPath, dir } = makePiece("harbor");
  changeKit(kitPath, { json: (k) => delete k.frames });
  const [valid, post] = await Promise.all([["validate"], ["render", dir]].map((args) => runCli([...args, "--kit", kitPath, "--project", project])));
  assert.deepEqual([valid.code, valid.json.frames, valid.json.graphics.title], [0, {}, "inside"]);
  assert.deepEqual([post.code, post.json.errors.map((e) => e.field)], [1, ["frames"]]);
});

// Under load, Chromium now and then answers with an empty list for text that is drawn. Measured: about 1 in 80.
test("an empty answer about the fonts of a text is not believed at once", async () => {
  const answering = (...answers) => ({ send: async () => ({ fonts: answers.length > 1 ? answers.shift() : answers[0] }) });
  const font = { familyName: "Some Font" };
  assert.deepEqual(await usedFonts(answering([], [font]), 1), [font]);
  assert.deepEqual(await usedFonts(answering([]), 1), []);
});
