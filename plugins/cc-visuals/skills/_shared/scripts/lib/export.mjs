import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HEIGHT, WIDTH } from "./compose.mjs";

const clip = (number, scale) => ({ x: 0, y: (number - 1) * HEIGHT, width: WIDTH, height: HEIGHT, scale });

// `factor` is relative to the canvas: 1 gives 1080 px width, 2 the double resolution.
async function shoot({ cdp }, number, factor) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip: clip(number, factor), captureBeyondViewport: true });
  return Buffer.from(data, "base64");
}

export async function exportPreviews(session, dir) {
  mkdirSync(join(dir, "preview"), { recursive: true });
  writeFileSync(join(dir, "preview/.gitignore"), "*\n");
  const files = [];
  for (let i = 1; i <= session.pageCount; i++)
    for (const [suffix, factor] of [["", 1], ["-phone", 1 / 3]]) {
      const file = `preview/${String(i).padStart(2, "0")}${suffix}.png`;
      writeFileSync(join(dir, file), await shoot(session, i, factor));
      files.push(file);
    }
  return files;
}

export async function exportFinal(session, piece, dir) {
  if (piece.form === "image") {
    writeFileSync(join(dir, "image.png"), await shoot(session, 1, 2));
    return { files: ["image.png"], findings: [] };
  }
  // Printed a third larger, so that a page is exactly 1080 × 1350 pt. At 1:1, Chromium rounds the height up.
  await session.page.pdf({ path: join(dir, "document.pdf"), width: "1440px", height: "1800px", scale: 4 / 3, printBackground: true, tagged: true });
  return { files: ["document.pdf"], findings: [] };
}
