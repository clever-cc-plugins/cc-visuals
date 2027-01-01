import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HEIGHT, WIDTH } from "./compose.mjs";
import { isInside } from "./kit.mjs";

// The place of a file below `dir`. Throws if a linked folder on the way leads elsewhere.
export function targetInside(dir, path) {
  const target = join(dir, path);
  let folder = dirname(target);
  while (!existsSync(folder)) folder = dirname(folder);
  if (!isInside(realpathSync(dir), realpathSync(folder))) throw new Error(`${path} leads outside ${dir}`);
  return target;
}

export function removeInside(dir, path) {
  if (existsSync(join(dir, path))) rmSync(targetInside(dir, path));
}

// Writes a file below `dir`. A link in the way is replaced, never followed out of the folder.
export function writeInside(dir, path, data) {
  mkdirSync(dir, { recursive: true });
  const target = targetInside(dir, path); // Before the folders on the way are made.
  mkdirSync(dirname(target), { recursive: true });
  const temporary = `${target}.${process.pid}.tmp`;
  writeFileSync(temporary, data, { flag: "wx" });
  renameSync(temporary, target);
}

const POST = { width: WIDTH, height: HEIGHT };

// `factor` is relative to the canvas: 1 gives a post 1080 px width, 2 the double resolution.
export async function shoot({ cdp }, number, factor, { width, height } = POST) {
  const clip = { x: 0, y: (number - 1) * height, width, height, scale: factor };
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: true });
  return Buffer.from(data, "base64");
}

export async function exportPreviews(session, dir) {
  writeInside(dir, "preview/.gitignore", "*\n"); // Also refuses a preview folder that leads elsewhere.
  for (const name of readdirSync(join(dir, "preview"))) if (/^\d\d(-phone)?\.png$/.test(name)) rmSync(join(dir, "preview", name));
  const files = [];
  for (let i = 1; i <= session.pageCount; i++)
    for (const [suffix, factor] of [["", 1], ["-phone", 1 / 3]]) {
      const file = `preview/${String(i).padStart(2, "0")}${suffix}.png`;
      writeInside(dir, file, await shoot(session, i, factor));
      files.push(file);
    }
  return files;
}

const MAX_IMAGE_BYTES = 5_000_000;

// Compares a finished file with what LinkedIn and the piece ask for.
export function judgeExport(piece, data) {
  const finding = (code, detail) => [{ code, severity: "block", page: 0, detail }];
  if (piece.form === "image") {
    const [width, height] = [data.readUInt32BE(16), data.readUInt32BE(20)];
    if (width !== 2 * WIDTH || height !== 2 * HEIGHT) return finding("export-wrong", `The image has ${width} × ${height} px.`);
    if (data.length > MAX_IMAGE_BYTES) return finding("file-too-large", `The image has ${(data.length / 1e6).toFixed(1)} MB, 5 MB are allowed. Use a simpler or smaller supplied picture.`);
    return [];
  }
  const text = data.toString("latin1");
  const pages = text.match(/\/Type\s*\/Page\b(?!s)/g)?.length ?? 0;
  const boxes = [...new Set([...text.matchAll(/\/MediaBox\s*\[([^\]]*)\]/g)].map((m) => m[1].trim()))];
  if (pages !== piece.pages.length) return finding("export-wrong", `The PDF has ${pages} pages instead of ${piece.pages.length}.`);
  if (boxes.length !== 1 || boxes[0] !== `0 0 ${WIDTH} ${HEIGHT}`) return finding("export-wrong", `The PDF has pages of the size ${boxes.join(" and ")}.`);
  return [];
}

// Printed a third larger, so that a page of a post is exactly 1080 × 1350 pt. At 1:1, Chromium rounds the height up.
export const printPdf = ({ page }, { width, height } = POST, options = {}) =>
  page.pdf({ width: `${(width * 4) / 3}px`, height: `${(height * 4) / 3}px`, scale: 4 / 3, printBackground: true, tagged: true, ...options });

export async function exportFinal(session, piece, dir) {
  const [name, data] = piece.form === "image" ? ["image.png", await shoot(session, 1, 2)] : ["document.pdf", await printPdf(session)];
  const findings = judgeExport(piece, data);
  if (findings.length) return { files: [], findings };
  writeInside(dir, name, data);
  return { files: [name], findings };
}

export function readManifest(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  } catch {
    return null; // Missing, not one of ours, or damaged.
  }
}

// Removes what the last export wrote, so that a refused export leaves no outdated files that look finished.
export function withdrawExport(dir) {
  const files = readManifest(dir)?.files;
  if (!Array.isArray(files)) return;
  for (const name of ["image.png", "document.pdf"]) if (files.includes(name)) rmSync(join(dir, name), { force: true });
  rmSync(join(dir, "manifest.json"));
}

export const pluginVersion = () => JSON.parse(readFileSync(new URL("../../../../.claude-plugin/plugin.json", import.meta.url), "utf8")).version;

export function writeManifest(dir, { kit, piece, browser, files }) {
  const manifest = {
    schema: 1,
    createdAt: new Date().toISOString(),
    kitVersion: kit.version,
    ...(kit.system && { systemVersion: kit.system.version }),
    pluginVersion: pluginVersion(),
    browser: { kind: browser.kind, version: browser.version },
    form: piece.form,
    composition: piece.composition,
    files,
  };
  writeInside(dir, "manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
}

// Manifests of the other posts in the output folder. Parts of a series lie one folder deeper.
function otherManifests(piece) {
  const root = piece.series ? dirname(dirname(piece.dir)) : dirname(piece.dir);
  const folders = (dir) => readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => join(dir, e.name));
  return folders(root)
    .flatMap((dir) => [dir, ...folders(dir)])
    .filter((dir) => dir !== piece.dir)
    .map(readManifest)
    .filter(Boolean);
}

export function checkRepetition(piece) {
  const recent = otherManifests(piece).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 3);
  if (!recent.some((m) => m.composition === piece.composition)) return [];
  return [{ code: "composition-repeated", severity: "warn", page: 0, text: piece.composition, detail: "One of the last three posts uses the same composition. Vary it if the message allows." }];
}
