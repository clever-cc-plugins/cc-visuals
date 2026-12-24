import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { lintCentre } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-paint.mjs";
import { findingsFor, makePiece, runCli } from "./helpers.mjs";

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
])
  test(`refused in a centre: ${html}`, () => assert.deepEqual(lintCentre(html).map((f) => [f.code, f.severity]), [["centre-markup", "block"]]));

test("ordinary markup is accepted in a centre", () => {
  assert.deepEqual(lintCentre('<style>.a { color: var(--role-text) }</style><p class="a">Only one = sign, on = off</p><svg><path d="M0 0"/></svg>'), []);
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
