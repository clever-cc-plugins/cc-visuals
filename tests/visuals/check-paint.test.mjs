import assert from "node:assert/strict";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { lintCentre } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-paint.mjs";
import { runChecks } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/checks.mjs";
import { findingsFor, makePiece, runCli, tempDir, withPiece } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

test("colors inside a user's image are not checked", async () => {
  const made = makePiece("harbor", { pages: [{ html: '<img src="assets/photo.svg" style="position:absolute;left:60px;top:60px;width:300px">' }] });
  mkdirSync(join(made.dir, "assets"));
  writeFileSync(join(made.dir, "assets/photo.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#ff00ff"/></svg>');
  const { json } = await runCli(["render", made.dir, "--kit", made.kitPath, "--project", made.project]);
  assert.deepEqual(json.findings, []);
});

for (const html of [
  "<script>1</script>",
  '<iframe src="x"></iframe>',
  "<object></object>",
  "<embed>",
  '<link rel="stylesheet" href="x">',
  '<meta http-equiv="refresh" content="0">',
  "</template><h1>x</h1>",
  "<svg><foreignObject></foreignObject></svg>",
  '<p onclick="x()">x</p>',
  "<style>@import 'x';</style>",
  "<style>@font-face { font-family: X }</style>",
  "<style>:host { overflow: visible !important }</style>",
])
  test(`refused in a centre: ${html}`, () => assert.deepEqual(lintCentre(html).map((f) => [f.code, f.severity]), [["centre-markup", "block"]]));

test("ordinary markup is accepted in a centre", () => {
  assert.deepEqual(lintCentre('<style>.a { color: var(--role-text) }</style><p class="a">Only one = sign, on = off</p><svg><path d="M0 0"/></svg>'), []);
});

test("numbers in alt texts and in the document title need a fact, step numbers do not", async () => {
  const step = '<p data-structural style="font-size:40px;margin:60px;color:var(--role-text)">3</p>';
  const pages = [{ html: step, alt: "Step 3 of the 4321 boats" }, ...Array.from({ length: 5 }, () => ({ role: "quiet" }))];
  const { dir, kitPath, project } = makePiece("harbor", { form: "document", documentTitle: "Why 97 boats sink", pages });
  const { code, json } = await runCli(["render", dir, "--kit", kitPath, "--project", project]);
  assert.equal(code, 1);
  assert.deepEqual(json.findings.filter((f) => f.code === "number-unsourced").map((f) => [f.page, f.slot, f.text]), [[0, "documentTitle", "97"], [1, "alt", "4321"]]);
});

test("an icon that leads out of the project is not read", async () => {
  const { dir, kitPath, project } = makePiece("harbor", { pages: [{ html: '<i data-icon="linked"></i>' }] });
  const outside = join(tempDir(), "outside.svg");
  writeFileSync(outside, '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="currentColor"/></svg>');
  symlinkSync(outside, join(project, "brand/icons/linked.svg"));
  const { code, json } = await runCli(["render", dir, "--kit", kitPath, "--project", project]);
  assert.deepEqual([code, json.findings.map((f) => f.code)], [1, ["icon-missing"]]);
});

test("the render command stops before rendering when the markup is refused", async () => {
  const { dir, kitPath, project } = makePiece("harbor", { pages: [{ html: "<script>1</script>" }] });
  const { code, json } = await runCli(["render", dir, "--kit", kitPath, "--project", project]);
  assert.equal(code, 1);
  assert.deepEqual(json.findings.map((f) => f.code), ["centre-markup"]);
  assert.deepEqual(json.previews, []);
});

for (const html of ["<p>x</p><!-- never closed", "<style>.a { color: red }", "<textarea>"])
  test(`markup that swallows the rest of the page is refused: ${html}`, async () => {
    const found = await findingsFor(browser, "harbor", html);
    assert.deepEqual(found.map((f) => [f.code, f.severity, f.page]), [["centre-markup", "block", 1]]);
  });

test("measuring contrast leaves the page as it was", () =>
  withPiece(
    browser,
    "harbor",
    { pages: [{ html: '<p style="margin:60px;font-size:40px;-webkit-text-fill-color:var(--role-accent)">Words</p><svg width="300" height="300"><circle cx="150" cy="150" r="100" style="visibility:visible" fill="var(--role-accent)"/><rect width="40" height="40" fill="var(--role-accent)"/></svg>' }] },
    async (session, { kit, piece }) => {
      const markup = () => session.page.evaluate(() => (document.querySelector(".centre").shadowRoot.innerHTML + document.querySelector('[data-slot="title"]').outerHTML).replaceAll(' style=""', ""));
      const before = await markup();
      await runChecks(session, kit, piece);
      assert.equal(await markup(), before);
    },
  ));
