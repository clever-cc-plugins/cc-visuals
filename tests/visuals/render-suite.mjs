import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { exportFinal, exportPreviews } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/export.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { loadPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/piece.mjs";
import { makePiece, pngSize, runCli, withPiece } from "./helpers.mjs";

// The browser draws curved edges a shade differently now and then, so pictures are compared by color, not by byte.
async function strongestDifference(browser, ...pictures) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async (list) => {
      const [a, b] = await Promise.all(
        list.map(async (data) => {
          const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
          const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
          context.drawImage(bitmap, 0, 0);
          return context.getImageData(0, 0, bitmap.width, bitmap.height).data;
        }),
      );
      return a.reduce((most, value, i) => Math.max(most, Math.abs(value - b[i])), 0);
    }, pictures);
  } finally {
    await page.close();
  }
}

// Every rendering test runs against both kits, each in its own test file, so that they run side by side.
export function renderSuite(name) {
  let browser;
  before(async () => ({ browser } = await launch()));
  after(() => browser.close());

  const codes = (session) => session.findings.map((f) => f.code);
  const eight = Array.from({ length: 8 }, (_, i) => ({ role: i % 7 ? "quiet" : "bold", title: `Page title ${i + 1}` }));

  describe(name, { concurrency: 4 }, () => {
    const open = (spec, use) => withPiece(browser, name, spec, use);

    test("image exports a PNG in double resolution", () =>
      open({}, async (session, { dir, piece }) => {
        assert.deepEqual(session.findings, []);
        const { files } = await exportFinal(session, piece, dir);
        assert.deepEqual(files, ["image.png"]);
        assert.deepEqual(pngSize(readFileSync(join(dir, "image.png"))), [2160, 2700]);
      }));

    test("the frame's own background, color and font reach the page", () =>
      open({}, async ({ page }, { kit, piece }) => {
        const roles = kit.worlds[piece.world].bold;
        const style = await page.locator(".frame").evaluate((el) => {
          const { backgroundColor, color, fontFamily } = getComputedStyle(el);
          return { backgroundColor, color, fontFamily };
        });
        const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
        assert.equal(style.backgroundColor, rgb(roles.page ?? roles.surface));
        assert.equal(style.color, rgb(roles.heading ?? roles.text));
        assert.equal(style.fontFamily.replaceAll('"', ""), kit.fonts[0].family);
      }));

    test("previews in full and phone size stay out of Git", () =>
      open({}, async (session, { dir }) => {
        assert.deepEqual(await exportPreviews(session, dir), ["preview/01.png", "preview/01-phone.png"]);
        assert.deepEqual(pngSize(readFileSync(join(dir, "preview/01.png"))), [1080, 1350]);
        assert.deepEqual(pngSize(readFileSync(join(dir, "preview/01-phone.png"))), [360, 450]);
        assert.equal(readFileSync(join(dir, "preview/.gitignore"), "utf8"), "*\n");
      }));

    test("document exports a tagged PDF with exact pages and alt texts", () =>
      open({ form: "document", documentTitle: "Report & more", pages: eight }, async (session, { dir, piece }) => {
        assert.deepEqual(session.findings, []);
        assert.deepEqual((await exportFinal(session, piece, dir)).files, ["document.pdf"]);
        const pdf = join(dir, "document.pdf");
        const info = execFileSync("pdfinfo", [pdf], { encoding: "utf8" });
        assert.match(info, /Pages:\s+8\n/);
        assert.match(info, /Page size:\s+1080 x 1350 pts/);
        assert.match(info, /Tagged:\s+yes/);
        assert.match(info, /Title:\s+Report & more/);
        const structure = execFileSync("pdfinfo", ["-struct-text", pdf], { encoding: "utf8" });
        for (const letter of "abcdefgh") assert.match(structure, new RegExp(`Figure \\["Alt ${letter}"\\]`));
        assert.match(structure, /"Plain text"/);
        assert.match(execFileSync("pdftotext", ["-f", "3", "-l", "3", pdf, "-"], { encoding: "utf8" }), /3\/8/);
      }));

    test("the centre cannot reach the frame", async () => {
      const hostile =
        '<style>body,h1,.frame{display:none!important}</style><div style="position:fixed;left:-500px;top:-500px;width:5000px;height:5000px;z-index:9999;background:var(--role-accent)"></div>';
      const shot = (html) => open({ pages: [{ html }] }, async ({ page }) => (await page.screenshot({ mask: [page.locator('[data-slot="centre"]')], maskColor: "black" })).toString("base64"));
      const difference = await strongestDifference(browser, await shot(""), await shot(hostile));
      assert.ok(difference < 40, `a color channel differs by ${difference}`); // Up to 24 was measured between two pictures of the same page.
    });

    test("nothing is loaded from the network or from other folders", () =>
      open({ pages: [{ html: '<img src="https://example.com/x.png"><img src="/etc/hostname"><img src="../../kit/kit.json">' }] }, (session) => {
        assert.deepEqual(codes(session), ["blocked-resource", "blocked-resource", "blocked-resource"]);
        assert.ok(session.findings.every((f) => f.severity === "block" && f.page === 1));
      }));

    test("a user's image from the assets folder is shown", async () => {
      const made = makePiece(name, { pages: [{ html: '<img src="assets/Bild 1.svg">' }] });
      mkdirSync(join(made.dir, "assets"));
      writeFileSync(join(made.dir, "assets/Bild 1.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
      const { code, json } = await runCli(["render", made.dir, "--kit", made.kitPath, "--project", made.project]);
      assert.deepEqual(json.findings, []);
      assert.equal(code, 0);
    });

    test("a longer title gets a smaller step", async () => {
      const size = (title) => open({ pages: [{ title }] }, (s) => s.page.locator("h1").evaluate((el) => parseFloat(getComputedStyle(el).fontSize)));
      const { kit } = await loadKitOf(name);
      const steps = kit.frames[Object.keys(kit.frames)[0]].titleSteps;
      assert.equal(await size("Short"), steps[0]);
      assert.ok((await size("A title with quite a few more words that no longer fits the first and largest step")) < steps[0]);
    });

    test("one very long word is reported, not clipped", () =>
      open({ pages: [{ title: "Donaudampfschifffahrtsgesellschaftskapitänsmütze" }] }, (session) => {
        assert.deepEqual(codes(session), ["title-too-long"]);
        assert.equal(session.findings[0].severity, "block");
      }));

    test("special characters are shown literally", () =>
      open({ pages: [{ title: 'R&D < "Über" >', source: "<b>Müller & Co.</b>", alt: 'He said "a > b" & left' }] }, async ({ page }) => {
        assert.equal(await page.textContent("h1"), 'R&D < "Über" >');
        assert.equal(await page.textContent('[data-slot="source"]'), "<b>Müller & Co.</b>");
        assert.equal(await page.getAttribute("figure", "aria-label"), 'He said "a > b" & left');
      }));

    test("folders with spaces and umlauts work", () =>
      open({ folder: "Büro Ordner #1" }, async (session) => {
        assert.deepEqual(session.findings, []);
        assert.ok(await session.page.locator("[data-logo]").evaluate((img) => img.naturalWidth > 0));
      }));

    test("icons are inlined and an unknown one is reported", () =>
      open({ pages: [{ html: '<i data-icon="anchor" class="big"></i><i data-icon="nope"></i>' }] }, async (session) => {
        assert.equal(await session.page.locator("svg.big circle").count(), 1);
        assert.deepEqual(codes(session), ["icon-missing"]);
      }));
  });
}

async function loadKitOf(name) {
  const { kitPath, project } = makePiece(name);
  return loadKit(kitPath, project);
}
