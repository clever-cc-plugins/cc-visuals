import { readFileSync } from "node:fs";
import { extname } from "node:path";

const WIDTH = 540;
const GAP = 40;

// Puts pictures of the 4:5 canvas next to each other, numbered, so that they can be compared at a glance.
export async function sideBySide(browser, files) {
  const type = (file) => (extname(file).toLowerCase() === ".svg" ? "svg+xml" : "png");
  const figures = files.map((file, i) => `<figure><img src="data:image/${type(file)};base64,${readFileSync(file).toString("base64")}"><figcaption>${i + 1}</figcaption></figure>`);
  const page = await browser.newPage({ viewport: { width: files.length * (WIDTH + GAP) + GAP, height: 400 }, javaScriptEnabled: false });
  try {
    await page.setContent(`<style>
      body { display: flex; gap: ${GAP}px; margin: 0; padding: ${GAP}px; }
      figure { margin: 0; }
      img { display: block; width: ${WIDTH}px; height: ${WIDTH * 1.25}px; object-fit: contain; outline: 1px solid; }
      figcaption { margin-top: 16px; font-size: 36px; text-align: center; }
    </style>${figures.join("")}`);
    return await page.screenshot({ fullPage: true });
  } finally {
    await page.close();
  }
}
