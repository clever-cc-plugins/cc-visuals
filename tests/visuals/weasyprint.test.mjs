// Documents are made with WeasyPrint, so a graphic has to look there as it does in the browser.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { promisify } from "node:util";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { graphicFixture, graphicFixtures, graphicWith, kitNames, tempDir, withGraphic } from "./helpers.mjs";

const run = promisify(execFile);
const PYTHON = ["run", "--no-project", "--with", "weasyprint==70.0", "python3", "-I"];
const available = await run("uv", [...PYTHON, "-c", "import weasyprint"], { timeout: 110_000 }).then(() => true, () => false);
if (!available && process.env.CC_VISUALS_REQUIRE_WEASYPRINT) throw new Error("WeasyPrint is required here, but cannot be started with uv.");

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

async function weasyprint(source, kit, { width, height }) {
  const dir = tempDir();
  const faces = kit.fonts.map((f) => `@font-face { font-family: "${f.family}"; src: url("file://${f.file}"); font-weight: ${f.weight}; font-style: ${f.style}; }`);
  writeFileSync(join(dir, "graphic.svg"), source);
  writeFileSync(join(dir, "page.html"), `<!doctype html><html lang="en"><title>Test</title><style>${faces.join("\n")} @page { size: ${width}px ${height}px; margin: 0 } body { margin: 0 } img { display: block; width: ${width}px }</style><img src="graphic.svg" alt="Test">`);
  const pdf = join(dir, "page.pdf");
  await run("uv", [...PYTHON, "-c", "import sys, weasyprint; weasyprint.HTML(sys.argv[1]).write_pdf(sys.argv[2])", join(dir, "page.html"), pdf]);
  await run("pdftoppm", ["-r", "96", "-png", "-singlefile", pdf, join(dir, "page")]);
  const { stdout } = await run("pdfimages", ["-list", pdf]);
  return { picture: readFileSync(join(dir, "page.png")), images: stdout.trim().split("\n").length - 2 };
}

// Share of the pixels that differ by more than 60 in a channel.
async function difference(...pictures) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async (list) => {
      const [a, b] = await Promise.all(
        list.map(async (data) => {
          const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
          const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
          context.drawImage(bitmap, 0, 0);
          return context.getImageData(0, 0, bitmap.width, bitmap.height);
        }),
      );
      if (a.width !== b.width || a.height !== b.height) throw new Error(`${a.width} x ${a.height} and ${b.width} x ${b.height}`);
      let different = 0;
      for (let i = 0; i < a.data.length; i += 4) if ([0, 1, 2].some((c) => Math.abs(a.data[i + c] - b.data[i + c]) > 60)) different++;
      return different / (a.width * a.height);
    }, pictures.map((p) => p.toString("base64")));
  } finally {
    await page.close();
  }
}

const compare = (kitName, source, rewrite = (s) => s, change) =>
  withGraphic(
    browser,
    kitName,
    source,
    async ({ page, size }, result, kit) => {
      assert.deepEqual(result.findings, []);
      // WeasyPrint draws an SVG text letter by letter, so it knows no kerning. That makes lines up to 1 % wider.
      await page.locator("svg").evaluate((svg) => ((svg.style.fontKerning = "none"), (svg.style.fontVariantLigatures = "none")));
      const [mine, { picture, images }] = await Promise.all([page.screenshot(), weasyprint(rewrite(result.source), kit, size)]);
      const keep = process.env.CC_VISUALS_KEEP && join(process.env.CC_VISUALS_KEEP, basename(tempDir()));
      if (keep) for (const [name, data] of Object.entries({ browser: mine, weasyprint: picture })) writeFileSync(`${keep}-${name}.png`, data);
      assert.equal(images, 0);
      return difference(mine, picture);
    },
    change,
  );

describe("WeasyPrint", { concurrency: 3, skip: !available && "uv or WeasyPrint is missing" }, () => {
  for (const name of kitNames)
    for (const file of graphicFixtures)
      test(`${name}/${file} looks as in the browser`, async () => {
        const share = await compare(name, graphicFixture(name, file));
        assert.ok(share <= 0.01, `${(share * 100).toFixed(2)} % of the pixels differ`);
      });

  const mixed = graphicWith("harbor", '<text x="600" y="150" font-size="90" text-anchor="middle" data-width="1100" data-fill="text">One <tspan font-weight="700">two</tspan> three</text>', { height: 220 });

  test("a centred line with three runs looks as in the browser", async () => assert.ok((await compare("harbor", mixed)) <= 0.01));

  test("the comparison notices runs that are drawn over each other", async () => {
    const relative = (source) => source.replace(/<tspan([^>]*)>/g, (_, attributes) => `<tspan${attributes.replace(/ (x|y|text-anchor)="[^"]*"/g, "")}>`);
    assert.ok((await compare("harbor", mixed, relative)) > 0.01);
  });
});
