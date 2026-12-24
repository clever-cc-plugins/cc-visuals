import { mkdirSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HEIGHT, WIDTH } from "./compose.mjs";
import { isInside } from "./kit.mjs";

// Writes a file below `dir`. A link in the way is replaced, never followed out of the folder.
export function writeInside(dir, path, data) {
  const target = join(dir, path);
  mkdirSync(dirname(target), { recursive: true });
  if (!isInside(realpathSync(dir), realpathSync(dirname(target)))) throw new Error(`${path} leads outside ${dir}`);
  const temporary = `${target}.${process.pid}.tmp`;
  writeFileSync(temporary, data, { flag: "wx" });
  renameSync(temporary, target);
}

const clip = (number, scale) => ({ x: 0, y: (number - 1) * HEIGHT, width: WIDTH, height: HEIGHT, scale });

// `factor` is relative to the canvas: 1 gives 1080 px width, 2 the double resolution.
async function shoot({ cdp }, number, factor) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip: clip(number, factor), captureBeyondViewport: true });
  return Buffer.from(data, "base64");
}

export async function exportPreviews(session, dir) {
  writeInside(dir, "preview/.gitignore", "*\n");
  const files = [];
  for (let i = 1; i <= session.pageCount; i++)
    for (const [suffix, factor] of [["", 1], ["-phone", 1 / 3]]) {
      const file = `preview/${String(i).padStart(2, "0")}${suffix}.png`;
      writeInside(dir, file, await shoot(session, i, factor));
      files.push(file);
    }
  return files;
}

export async function exportFinal(session, piece, dir) {
  if (piece.form === "image") {
    writeInside(dir, "image.png", await shoot(session, 1, 2));
    return { files: ["image.png"], findings: [] };
  }
  // Printed a third larger, so that a page is exactly 1080 × 1350 pt. At 1:1, Chromium rounds the height up.
  writeInside(dir, "document.pdf", await session.page.pdf({ width: "1440px", height: "1800px", scale: 4 / 3, printBackground: true, tagged: true }));
  return { files: ["document.pdf"], findings: [] };
}
