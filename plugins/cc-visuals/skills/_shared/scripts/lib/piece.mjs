import { mkdirSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { readRegular } from "./assets.mjs";
import { isInside } from "./kit.mjs";

// A language code as in "de" or "pt-BR". Whether the language is widely known does not matter.
export function isLanguage(code) {
  try {
    return /^[a-z]{2,3}(-|$)/i.test(code) && Intl.getCanonicalLocales(code).length === 1;
  } catch {
    return false;
  }
}

const isText = (v) => typeof v === "string" && v.trim() !== "";

// A piece is one post: piece.json, one centre file per page, optional images in assets/.
export async function loadPiece(pieceDir, kit) {
  const errors = [];
  const fail = (field, message) => void errors.push({ field, message });
  const dir = resolve(pieceDir);
  let json;
  try {
    json = JSON.parse(readFileSync(join(dir, "piece.json"), "utf8"));
  } catch (error) {
    return { piece: null, errors: [{ field: "piece.json", message: error.message }] };
  }

  if (!Object.keys(kit.frames).length) return { piece: null, errors: [{ field: "frames", message: "this kit has no frames for posts yet" }] };
  if (json.schema !== 1) fail("schema", "must be 1");
  if (!isLanguage(json.language)) fail("language", "a language code such as en or pt-BR is required");
  if (!isText(json.composition)) fail("composition", "name the kind of composition in a few words");
  const world = json.world ?? kit.defaultWorld;
  if (!Object.hasOwn(kit.worlds, world)) fail("world", `the kit has no world "${world}"`);
  if (json.series) {
    const { name, part, of } = json.series;
    if (!isText(name) || !Number.isInteger(part) || !Number.isInteger(of) || part < 1 || part > of) fail("series", "needs a name and a part from 1 to of");
  }

  const count = Array.isArray(json.pages) ? json.pages.length : 0;
  if (json.form === "image") {
    if (count !== 1) fail("pages", "an image has exactly one page");
  } else if (json.form === "document") {
    if (count < 6 || count > 10) fail("pages", "a document has 6 to 10 pages");
    if (!isText(json.documentTitle)) fail("documentTitle", "a document needs a title");
  } else fail("form", "must be image or document");

  const pages = (count ? json.pages : []).map((page, i) => {
    const at = `pages[${i}]`;
    if (!Object.hasOwn(kit.frames, page.frame ?? "")) fail(`${at}.frame`, `the kit has no frame "${page.frame}"`);
    if (!isText(page.title)) fail(`${at}.title`, "a title is required");
    if (!isText(page.alt)) fail(`${at}.alt`, "describe what the page shows");
    const file = isText(page.centre) ? resolve(dir, page.centre) : null;
    try {
      const { data } = file && isInside(dir, file) && isInside(realpathSync(dir), realpathSync(file)) ? readRegular(file) : {};
      if (data) return { kicker: "", source: "", ...page, centreHtml: data.toString("utf8") };
    } catch {
      // Not there, or not readable.
    }
    fail(`${at}.centre`, "must name a file inside the piece");
    return null;
  });

  return errors.length ? { piece: null, errors } : { piece: { ...json, dir, world, pages }, errors };
}

// Creates a folder for a new post. An existing one is never reused.
export async function newPieceDir(outDir, date, slug) {
  mkdirSync(outDir, { recursive: true });
  for (let i = 1; ; i++) {
    const dir = join(outDir, `${date}-${slug}${i > 1 ? `-${i}` : ""}`);
    try {
      mkdirSync(dir);
    } catch (error) {
      if (error.code === "EEXIST") continue;
      throw error;
    }
    mkdirSync(join(dir, "pages"));
    return dir;
  }
}
