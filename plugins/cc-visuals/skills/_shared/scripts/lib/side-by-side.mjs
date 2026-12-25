import { readFileSync } from "node:fs";
import { extname } from "node:path";

const PORTRAIT = 540;
const LANDSCAPE = 960;
const GAP = 40;

// Puts pictures next to each other in their own proportions, numbered, so that they can be compared at a glance.
export async function sideBySide(browser, files) {
  const type = (file) => (extname(file).toLowerCase() === ".svg" ? "svg+xml" : "png");
  const figures = files.map((file, i) => `<figure><img src="data:image/${type(file)};base64,${readFileSync(file).toString("base64")}"><figcaption>${i + 1}</figcaption></figure>`);
  const page = await browser.newPage({ viewport: { width: files.length * (LANDSCAPE + GAP) + GAP, height: 400 }, javaScriptEnabled: false });
  try {
    await page.setContent(`<style>
      body { display: flex; gap: ${GAP}px; margin: 0; padding: ${GAP}px; }
      figure { margin: 0; }
      img { display: block; width: ${PORTRAIT}px; height: auto; outline: 1px solid; }
      figcaption { margin-top: 16px; font-size: 36px; text-align: center; }
    </style>${figures.join("")}`);
    const width = await page.evaluate((wide) => {
      for (const img of document.images) if (img.naturalWidth > img.naturalHeight) img.style.width = `${wide}px`;
      return [...document.images].reduce((sum, img) => sum + img.width, 0);
    }, LANDSCAPE);
    await page.setViewportSize({ width: width + (files.length + 1) * GAP, height: 400 });
    return await page.screenshot({ fullPage: true });
  } finally {
    await page.close();
  }
}
