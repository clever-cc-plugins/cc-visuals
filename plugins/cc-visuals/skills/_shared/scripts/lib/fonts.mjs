// Fetches openly licensed fonts, and makes font files for websites.

import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { readRegular } from "./assets.mjs";
import { python } from "./documents.mjs";
import { writeInside } from "./export.mjs";
import { parseTextFormat } from "./text-format.mjs";

// The only address the plugin ever asks. Its folders are named after the licence of the families in them.
const REPOSITORY = "https://raw.githubusercontent.com/google/fonts/main/";
const LICENCES = [
  ["ofl", "OFL-1.1", "OFL.txt"],
  ["apache", "Apache-2.0", "LICENSE.txt"],
  ["ufl", "Ubuntu-font-1.0", "UFL.txt"],
];
const SECONDS = 120; // For each request.
const MEGABYTES = 100; // For each file: the largest CJK fonts have some tens.
const METADATA_MEGABYTES = 1; // The largest METADATA.pb has some tens of kilobytes.
const FILES = 40; // Of a family: static families with every weight upright and italic have 18.

export class FontError extends Error {
  constructor(code, text, detail) {
    super(detail);
    Object.assign(this, { code, text });
  }
}

// One request. Resolves to the content, for HEAD to the size, and to null for a 404.
async function request(url, get, method = "GET", megabytes = MEGABYTES) {
  try {
    const response = await get(url, { method, redirect: "error", signal: AbortSignal.timeout(SECONDS * 1000), ...(method === "HEAD" && { headers: { "accept-encoding": "identity" } }) });
    if (response.status === 404) return null;
    if (response.status !== 200) throw new Error(`it answered ${response.status}`);
    if (method === "HEAD") {
      const size = Number(response.headers.get("content-length"));
      if (!size) throw new Error("it does not name the size");
      return size;
    }
    const chunks = [];
    let length = 0;
    for await (const chunk of response.body) {
      length += chunk.length;
      if (length > megabytes * 1024 * 1024) throw new Error(`it is larger than the limit of ${megabytes} MB`);
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (error) {
    const reason = error.name === "TimeoutError" ? `no complete answer within the limit of ${SECONDS} seconds` : (error.cause?.message || error.cause?.code || error.message);
    throw new FontError("network-missing", url, `${url} could not be fetched: ${reason}. Try again later, or put the font file and its licence into the project yourself.`);
  }
}

// A file that the metadata promises. A 404 here is a failure of the repository, not an unknown family.
async function present(url, get, method) {
  const answer = await request(url, get, method);
  if (answer === null) throw new FontError("network-missing", url, `${url} could not be fetched: the repository answered 404 for a file of this family. Try again later, or put the font file and its licence into the project yourself.`);
  return answer;
}

// What METADATA.pb says about a family. A font's fields are those of its own block, everything else is read at the top.
function readMetadata(metadata, address) {
  const fail = (what) => {
    throw new FontError("font-damaged", address, `${address}METADATA.pb ${what}, so nothing was fetched.`);
  };
  let top;
  try {
    top = parseTextFormat(metadata);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    fail(`cannot be read, ${error.message}`);
  }
  // The text of a field that stands once.
  const one = (message, name) => (message[name]?.length === 1 && typeof message[name][0] === "string" ? message[name][0] : undefined);
  const axes = top.axes ?? [];
  if (!axes.every((axis) => one(axis, "tag"))) fail("has an axis without a readable tag");
  const wght = axes.find((axis) => one(axis, "tag") === "wght");
  let range;
  if (wght) {
    const ends = ["min_value", "max_value"].map((key) => one(wght, key));
    const [min, max] = ends.map(Number);
    if (!(ends.every((end) => /^\d+(\.\d+)?$/.test(end)) && 1 <= min && min <= max && max <= 1000)) fail("has no usable weight range");
    range = `${Math.round(min)} ${Math.round(max)}`;
  }
  const fonts = (top.fonts ?? []).map((block) => {
    const [name, style, weight] = ["filename", "style", "weight"].map((key) => one(block, key));
    // No folder, no "..", nothing but a font file: the name becomes part of an address and of a path.
    if (!/^[\w,[\]-]{1,100}\.(ttf|otf)$/i.test(name ?? "")) fail(`names the file "${name?.slice(0, 100)}"`); // The limit also keeps the pattern below quick.
    if (!["normal", "italic"].includes(style) || !/^\d{1,4}$/.test(weight)) fail(`has no usable style and weight for ${name}`);
    return { name, style, weight: range && /\[.*wght.*\]/.test(name) ? range : weight };
  });
  const family = one(top, "name");
  if (!family || !fonts.length) fail("names no family or no font");
  if (fonts.length > FILES) fail(`lists ${fonts.length} files, more than the limit of ${FILES}`);
  if (new Set(fonts.map((font) => font.name.toLowerCase())).size < fonts.length) fail("names a file twice");
  const subsets = top.subsets ?? [];
  if (!subsets.every((subset) => typeof subset === "string")) fail("has subsets that are not text");
  return { family, fonts, subsets: subsets.filter((subset) => subset !== "menu") }; // "menu" is no script.
}

// The revision of a font, from the `head` table that its table directory names. Null if the data is not a
// TrueType or OpenType font, has no such table, or breaks off before the end of any table.
function revisionOf(data) {
  if (data.length < 12 || !["\x00\x01\x00\x00", "OTTO"].includes(data.toString("latin1", 0, 4))) return null;
  const end = 12 + 16 * data.readUInt16BE(4); // Of the table directory.
  if (end > data.length) return null;
  let revision = null;
  for (let at = 12; at < end; at += 16) {
    const [table, length] = [data.readUInt32BE(at + 8), data.readUInt32BE(at + 12)];
    if (table + length > data.length) return null; // The font breaks off.
    if (data.toString("latin1", at, at + 4) === "head" && length >= 8) revision = (data.readInt32BE(table + 4) / 65536).toFixed(3); // A 16.16 fixed number.
  }
  return revision;
}

// Looks for a family in the three folders. `name` comes from the user, and only such a name can never change the address.
async function findFamily(name, get) {
  const trimmed = name.trim();
  if (!/^[A-Za-z0-9 ]+$/.test(trimmed)) throw new FontError("font-name", name, `"${name}" is not the name of a family: only letters, digits and spaces are possible.`);
  const slug = trimmed.toLowerCase().replaceAll(" ", "");
  for (const [folder, license, licenceName] of LICENCES) {
    const source = `${REPOSITORY}${folder}/${slug}/`;
    const metadata = await request(`${source}METADATA.pb`, get, "GET", METADATA_MEGABYTES);
    if (metadata !== null) return { slug, license, licenceName, source, ...readMetadata(metadata.toString("utf8"), source) };
  }
  throw new FontError("font-unknown", trimmed, `The Google Fonts repository has no family "${trimmed}". Check the spelling, or put the font file and its licence into the project yourself.`);
}

const addressOf = (source, name) => source + encodeURIComponent(name);
const total = (sizes) => sizes.reduce((sum, size) => sum + size, 0);

// What fetching would bring, without fetching or storing any font.
export async function lookFont(name, { get = fetch } = {}) {
  const { family, slug, fonts, license, subsets, source } = await findFamily(name, get);
  const files = [];
  for (const font of fonts) files.push({ file: `${slug}/${font.name}`, weight: font.weight, style: font.style, bytes: await present(addressOf(source, font.name), get, "HEAD") });
  return { family, files, license, subsets, source, bytes: total(files.map((file) => file.bytes)) };
}

// Stores all files of a family and its licence in a folder of their own below `outDir`, or nothing at all.
export async function fetchFont(name, outDir, { get = fetch } = {}) {
  const { family, slug, fonts, license, licenceName, subsets, source } = await findFamily(name, get);
  const downloads = [];
  for (const font of fonts) {
    const data = await present(addressOf(source, font.name), get);
    const version = revisionOf(data);
    if (!version) throw new FontError("font-damaged", font.name, `${addressOf(source, font.name)} is not a TrueType or OpenType font with a readable head table, so nothing was stored.`);
    downloads.push({ ...font, file: `${slug}/${font.name}`, version, data });
  }
  const licence = { file: `${slug}/${licenceName}`, data: await present(addressOf(source, licenceName), get) };
  if (!licence.data.length) throw new FontError("font-damaged", licenceName, `${addressOf(source, licenceName)} is empty, so nothing was stored.`);

  const taken = (path) => {
    throw new FontError("font-exists", path, `${path} already exists with other content, or is a link. Nothing was written. Move it away, or choose another folder.`);
  };
  const folder = lstatSync(join(outDir, slug), { throwIfNoEntry: false });
  if (folder && !folder.isDirectory()) taken(join(outDir, slug));
  const missing = [licence, ...downloads].filter(({ file, data }) => {
    const path = join(outDir, file);
    let isSame = false;
    try {
      isSame = Boolean(readRegular(path).data?.equals(data));
    } catch {
      // Nothing is there, or nothing that can be read; the next line tells them apart.
    }
    const entry = lstatSync(path, { throwIfNoEntry: false });
    if (entry && !(entry.isFile() && isSame)) taken(path);
    return !entry;
  });
  for (const { file, data } of missing) writeInside(outDir, file, data);

  const files = downloads.map(({ file, weight, style, version, data }) => ({ file, weight, style, version, sha256: createHash("sha256").update(data).digest("hex") }));
  return { family, files, license, licenseFile: licence.file, subsets, source, bytes: total(downloads.map(({ data }) => data.length)) };
}

// Resolves to { data, extension } of a font for a website, or to { damaged } with the reason. If the original
// has to do, because uv or its Python packages are missing or fail, `failure` says why. The same font always gives the same bytes.
export async function toWebFont(file) {
  const extension = extname(file).toLowerCase();
  const original = () => ({ data: readFileSync(file), extension });
  if (extension === ".woff2") {
    const font = original();
    return font.data.subarray(0, 4).toString("latin1") === "wOF2" ? font : { damaged: "it does not begin like a woff2 file" };
  }
  const result = await python(["--web-font", file]).catch((error) => ({ stderr: error.message })); // Rejects without uv.
  if (result.code !== 0) {
    const lines = result.stderr.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("hint:")); // uv ends with hints on how packages belong together.
    return { ...original(), failure: lines.at(-1) ?? `exit code ${result.code}` };
  }
  const { woff2, damaged } = JSON.parse(result.stdout);
  return damaged ? { damaged } : { data: Buffer.from(woff2, "base64"), extension: ".woff2" };
}
