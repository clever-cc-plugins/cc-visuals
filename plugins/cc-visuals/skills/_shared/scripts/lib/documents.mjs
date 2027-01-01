// Designed PDF documents. WeasyPrint makes them, in a Python script that uv runs from its lock file.

import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SetupError } from "./browser.mjs";
import { writeInside } from "./export.mjs";
import { fontVariable } from "./kit-documents.mjs";
import { cssString } from "./tokens.mjs";

const SCRIPT = fileURLToPath(new URL("../document/document.py", import.meta.url));
const INSTALL = "setup --documents --install-documents";

// Python must neither pick up packages of the user nor leave files in the plugin folder.
function environment() {
  const { PYTHONPATH, PYTHONHOME, VIRTUAL_ENV, ...env } = process.env;
  return { ...env, PYTHONDONTWRITEBYTECODE: "1", PYTHONNOUSERSITE: "1", PYTHONUTF8: "1", UV_NO_PROGRESS: "1" };
}

// Started next to the script, so that nothing in the folder of a text can ever play a part. uv 0.14 ignores
// settings, environments and Python versions there anyway when it runs a script.
function uv(args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn("uv", args, { cwd: dirname(SCRIPT), env: environment() });
    const output = { stdout: "", stderr: "" };
    for (const name of ["stdout", "stderr"]) child[name].setEncoding("utf8").on("data", (text) => (output[name] += text));
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, ...output }));
    child.stdin.on("error", () => {}); // It ended before it read the job. Its exit code says why.
    child.stdin.end(input);
  });
}

export const python = (args, input) => uv(["run", "--quiet", "--offline", "--locked", "--script", SCRIPT, ...args], input);

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

// What documents need on this system. `nextSteps` is empty when everything is there.
export async function documentSetup() {
  const report = { uv: null, weasyprint: null, pango: null, nextSteps: [] };
  const version = await uv(["--version"]).catch(() => null);
  report.uv = version?.stdout.match(/\d+\.\d+\S*/)?.[0] ?? null;
  if (!report.uv) {
    report.nextSteps.push("Install uv, which runs the Python part for PDF documents: https://docs.astral.sh/uv/getting-started/installation/ (for example pipx install uv, or brew install uv).");
    return report;
  }
  const { code, stdout, stderr } = await python(["--check"]);
  const answer = parse(stdout);
  if (code === 0 && answer) return { ...report, ...answer, pango: true };
  if (answer?.missing === "pango") {
    report.pango = false;
    report.nextSteps.push(
      `WeasyPrint needs the system library Pango. Debian and Ubuntu, by an administrator: apt install libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0. macOS: brew install pango. Windows: Pango from MSYS2. (${answer.detail.split("\n")[0]})`,
    );
  } else report.nextSteps.push(`Run ${INSTALL} to load the Python packages into uv's cache. (${stderr.trim().split("\n").at(-1)})`);
  return report;
}

export async function installDocuments() {
  const result = await uv(["sync", "--locked", "--script", SCRIPT]).catch(() => null); // Without uv, documentSetup names the next step.
  if (result && result.code !== 0) throw new Error(`uv could not load the packages: ${result.stderr.trim()}`);
}

// The kit as Python gets it: plain data, paths instead of functions, and the CSS that every template can rely on.
export function kitForDocuments({ root, fonts, fallbackFonts, logos, iconsDir, worlds, worldLogos, defaultWorld, tokensCss, documents, graphics }) {
  const faces = fonts
    .filter((font) => !font.installed)
    // WeasyPrint ignores a range of weights with a warning. The weights of a variable font work without it.
    .map((font) => `@font-face { font-family: ${cssString(font.family)}; src: url("${pathToFileURL(font.file)}"); ${/ /.test(font.weight) ? "" : `font-weight: ${font.weight}; `}font-style: ${font.style}; }`);
  const families = [...new Set(fonts.map((font) => font.family))].map((family) => `${fontVariable(family)}: ${[...new Set([family, ...fallbackFonts])].map(cssString).join(", ")};`);
  const roles = Object.entries(worlds).map(([name, world]) => [name, `:root { ${Object.entries(world.document).map(([role, value]) => `--role-${role}: ${value};`).join(" ")} }`]);
  return {
    root,
    fonts,
    logos,
    iconsDir: iconsDir ?? null,
    worlds: Object.fromEntries(Object.entries(worlds).map(([name, world]) => [name, world.document])),
    worldLogos: Object.fromEntries(Object.entries(worldLogos).map(([name, parts]) => [name, parts.document])),
    defaultWorld,
    documents,
    placements: graphics?.placements ?? {},
    css: { base: [...faces, `:root { ${tokensCss} ${families.join(" ")} }`].join("\n"), worlds: Object.fromEntries(roles) },
  };
}

// Builds the documents of a job: { kit, imagesDir, documents: [{ id, source, dir, template, world, measure }], existing }.
// With `measure` a document also has `layout` and `figureWidths`.
// `existing` are PDFs to inspect: the answer says for each { ours, comments }. Findings are part of the result; only a broken setup or a bug throws.
export const runDocuments = (job) => runJob({ ...job, kit: kitForDocuments(job.kit) });

async function runJob(job) {
  const result = await python([], JSON.stringify(job)).catch(() => null);
  const answer = result && parse(result.stdout);
  if (result?.code === 0 && answer) return answer;
  const documents = await documentSetup();
  if (documents.nextSteps.length) throw new SetupError("PDF documents cannot be made on this system yet", { documents });
  throw new Error(`The document could not be built: ${result?.stderr.trim()}`);
}

const statOf = (file) => lstatSync(file, { throwIfNoEntry: false });

// The place for a PDF. With `numbered` it is the first free one: nothing lies there, and no other text of this run goes there.
function placeFor(target, numbered, taken) {
  const stem = target.slice(0, -extname(target).length);
  let place = target;
  for (let n = 2; numbered && (statOf(place) || (place !== target && taken.has(place))); n++) place = `${stem}-${n}.pdf`;
  taken.add(place);
  return place;
}

// Why an existing PDF is not replaced unasked. The earlier version may already be with others, so only the user decides about it.
function inTheWay({ ours, comments, appeared }) {
  if (ours && !comments) return { code: "pdf-exists", severity: "block", detail: "There already is a PDF in this place. Replace it with --replace, or write beside it with --numbered or --out." };
  const reason = ours ? `It holds ${comments} comment${comments === 1 ? "" : "s"} by readers.` : appeared ? "It appeared while this one was built." : "It comes from another tool.";
  return { code: "pdf-protected", severity: "block", detail: `There already is a PDF in this place. ${reason} Replace it with --replace-protected, or write beside it with --numbered or --out.` };
}

// Runs veraPDF on finished files, also from the folder of the script: Windows looks for programs there first. The answer maps each file to the rules it breaks, or to null if nothing was checked.
async function verify(files) {
  const stdout = await new Promise((done) => execFile("verapdf", ["--flavour", "ua1", "--format", "text", "-v", ...files], { cwd: dirname(SCRIPT), timeout: 180_000 }, (_, output) => done(output ?? "")));
  const result = new Map(files.map((file) => [file, null]));
  let current;
  for (const line of stdout.split(/\r?\n/)) {
    const [, verdict, path] = line.match(/^(PASS|FAIL) (.*) ua1\s*$/) ?? [];
    if (verdict) result.set((current = path), []);
    else if (current && /^\s+FAIL /.test(line)) result.get(current).push(line.trim().slice(5));
  }
  return result;
}

const idOf = (file) => createHash("sha256").update(file).digest("hex").slice(0, 16);

// The folder for page images. They show whole documents, so those that nobody has built for a week are cleared away. Without `data` it is a new one, because a name that can be guessed is unsafe on shared computers.
function imagesFolder(data) {
  const folder = data ? resolve(data, "documents") : mkdtempSync(join(tmpdir(), "cc-visuals-documents-"));
  mkdirSync(folder, { recursive: true });
  for (const name of readdirSync(folder).filter((name) => /^[0-9a-f]{16}$/.test(name))) {
    const old = Date.now() - lstatSync(join(folder, name)).mtimeMs > 7 * 86_400_000;
    if (old) rmSync(join(folder, name), { recursive: true, force: true });
  }
  return folder;
}

// An empty folder for the images of one file or folder, in place of those from the last time.
export function freshImagesFolder(path, data) {
  const folder = join(imagesFolder(data), idOf(path));
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder);
  return folder;
}

// Draws the pages of any PDF. Gives { pages } and with `text` also { texts }, with null for a broken page, or { problem }
// if the file cannot be read.
export const drawPages = (file, { data, text }) => runJob({ show: file, text, imagesDir: freshImagesFolder(file, data) });

// Builds texts into pages to look at and, with `final`, into PDFs beside them. `targets` maps a text to its PDF.
export async function makeDocuments(kit, files, targets, { final, replace, "replace-protected": replaceAny, numbered, data }) {
  const imagesDir = imagesFolder(data);
  for (const file of files) rmSync(join(imagesDir, idOf(file)), { recursive: true, force: true });

  const taken = new Set(targets.values());
  const places = new Map(final ? files.map((file) => [file, placeFor(targets.get(file), numbered, taken)]) : []);
  const existing = [...places.values()].filter((path) => statOf(path)?.isFile());
  const built = await runDocuments({ kit, imagesDir, existing, documents: files.map((file) => ({ id: idOf(file), source: readFileSync(file, "utf8"), dir: dirname(file) })) });

  const documents = files.map((file, i) => {
    const { info, pages, pdf, findings } = built.documents[i];
    const result = { file, template: info.template ?? null, world: info.world ?? null, pageCount: info.pageCount, pages, pdf: null, findings, outdated: false };
    if (!final) return result;
    const place = places.get(file);
    if (!findings.some((f) => f.severity === "block")) {
      const appeared = !existing.includes(place) && statOf(place)?.isFile(); // While this was building.
      const obstacle = appeared ? inTheWay({ appeared }) : built.existing[place] && inTheWay(built.existing[place]);
      if (!obstacle || replaceAny || (replace && obstacle.code === "pdf-exists")) {
        try {
          writeInside(dirname(place), basename(place), readFileSync(pdf));
          return { ...result, pdf: place };
        } catch (error) {
          findings.push({ page: 0, text: basename(place), code: "pdf-not-written", severity: "block", detail: `The PDF could not be written: ${error.message}` });
        }
      } else findings.push({ page: 0, text: basename(place), ...obstacle });
    }
    return { ...result, outdated: Boolean(statOf(targets.get(file))) };
  });

  const finished = documents.filter((d) => d.pdf);
  const broken = finished.length ? await verify(finished.map((d) => d.pdf)) : new Map();
  for (const document of finished) {
    const rules = broken.get(document.pdf);
    document.verified = rules?.length === 0;
    if (rules?.length) document.findings.push({ code: "accessibility", severity: "warn", page: 0, text: rules.join(", "), detail: "veraPDF found that the PDF breaks these rules of PDF/UA-1." });
  }
  return { documents, engine: engineOf(built) };
}

export const engineOf = ({ weasyprint }) => ({ kind: "WeasyPrint", version: weasyprint });
