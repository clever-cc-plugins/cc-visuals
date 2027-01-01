import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { existsSync, appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { openGraphic, setGraphic } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/graphic.mjs";
import { checkGraphic } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-graphic.mjs";
import { kitForDocuments, runDocuments } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/documents.mjs";
import { runChecks } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/checks.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { loadPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/piece.mjs";
import { openPiece } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/session.mjs";

export const pluginRoot = fileURLToPath(new URL("../../plugins/cc-visuals/", import.meta.url));
const pluginCli = join(pluginRoot, "skills/_shared/scripts/visuals.mjs");

export const tempDir = () => realpathSync(mkdtempSync(join(tmpdir(), "cc-visuals-")));

export function runCli(args, { env = {}, cwd, cli = pluginCli } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { env: { ...process.env, ...env }, cwd });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) => {
      let json = null;
      try {
        json = JSON.parse(stdout);
      } catch {
        // Left as null: the assertion on json then shows the missing output.
      }
      resolve({ code, json, stderr });
    });
  });
}

export const kitNames = ["harbor", "orchard"];
export const projectDir = (name) => fileURLToPath(new URL(`fixtures/kits/${name}`, import.meta.url));
export const kitDir = (name) => join(projectDir(name), "kit");

// A copy of a fixture project that a test may change.
export function copyProject(name, folder = "project") {
  const project = join(tempDir(), folder);
  cpSync(projectDir(name), project, { recursive: true });
  return { project, kit: join(project, "kit") };
}

// Every file below a folder with the time of its last change, to show that nothing was written.
export const filesIn = (dir) => readdirSync(dir, { recursive: true }).sort().map((name) => [name, statSync(join(dir, name)).mtimeMs]);

// What Git leaves in approved.json when two approvals meet.
export const conflict = '<<<<<<< HEAD\n{ "layouts": {} }\n=======\n{ "layouts": { "a": [] } }\n>>>>>>> other\n';

// Changes a copied kit in place: `json` gets kit.json, `files` maps paths to functions on their content.
export function changeKit(kit, { json: mutate = () => {}, files = {} }) {
  const file = join(kit, "kit.json");
  const json = JSON.parse(readFileSync(file, "utf8"));
  mutate(json);
  writeFileSync(file, JSON.stringify(json));
  for (const [path, change] of Object.entries(files)) writeFileSync(join(kit, path), change(existsSync(join(kit, path)) ? readFileSync(join(kit, path), "utf8") : ""));
}

export function brokenKit(name, json, files) {
  const { project, kit } = copyProject(name);
  changeKit(kit, { json, files });
  return loadKit(kit, project);
}

// Puts wrong values in all places of kit.json that `select` accepts, one after the other. Loading must name each one.
export function tryWrongValues(name, select) {
  const { project, kit: path } = copyProject(name);
  return tryWrongValuesIn(join(path, "kit.json"), select, async () => {
    const { kit, errors } = await loadKit(path, project);
    return { loaded: kit, errors };
  });
}

// The same for any JSON file. `load` resolves to { loaded, errors }.
export async function tryWrongValuesIn(file, select, load) {
  const original = readFileSync(file, "utf8");
  const places = (value, at = []) => [at, ...(value !== null && typeof value === "object" ? Object.keys(value).flatMap((key) => places(value[key], [...at, key])) : [])];
  for (const at of places(JSON.parse(original)).filter(select))
    for (const wrong of [null, "nope", 5, [], [null], {}]) {
      const root = { json: JSON.parse(original) };
      const parent = at.slice(0, -1).reduce((value, key) => value[key], root.json);
      const isGroup = typeof (at.length ? parent[at.at(-1)] : parent) === "object";
      if (at.length) parent[at.at(-1)] = wrong;
      else root.json = wrong;
      writeFileSync(file, JSON.stringify(root.json));
      const label = `${at.join(".") || "the whole file"} = ${JSON.stringify(wrong)}`;
      const { loaded, errors } = await load().catch((error) => assert.fail(`${label}: ${error.stack}`));
      assert.equal(loaded === null, errors.length > 0, label);
      assert.ok(errors.every((e) => e.field && e.message), label);
      if (isGroup && ["nope", 5].includes(wrong)) assert.ok(errors.length, `${label} is accepted`);
    }
}

export const systemNames = ["ferry", "quarry"];
export const systemProject = (name) => fileURLToPath(new URL(`fixtures/systems/${name}`, import.meta.url));
export const systemFile = (name, project = systemProject(name)) => join(project, "design-system/design-system.json");

// A copy of a fixture system that a test may change. `files` maps paths in the project to functions on their JSON.
export function copySystem(name, files = {}, folder = "project") {
  const project = join(tempDir(), folder);
  cpSync(systemProject(name), project, { recursive: true });
  for (const [path, change] of Object.entries(files)) {
    const json = JSON.parse(readFileSync(join(project, path), "utf8"));
    change(json);
    writeFileSync(join(project, path), JSON.stringify(json));
  }
  return { project, file: systemFile(name, project) };
}

// Exports the theme of a system into the folder of a website, as the skill does before it draws pages.
export async function exportTheme(file, project, out, ...options) {
  const { code, json, stderr } = await runCli(["theme", "--system", file, "--project", project, "--out", out, ...options]);
  assert.equal(code, 0, stderr || JSON.stringify(json));
}

// Takes the dark mode from the default world of a copy of quarry, so that only the other world has one.
export const onlyWaterIsDark = {
  "design-system/design-system.json": (json) => Object.assign(json.worlds.stone, { modes: ["light"], logos: {} }),
  "design-system/own.tokens.json": (json) => delete json.role.stone.dark,
};

// A copy of a kit fixture that looks the same, but takes everything it can from a design system. The bold parts
// use the dark mode, all others the light one, with single roles of their own where they differ.
// `kit`, `system`, `tokens` change the JSON files, `own` is the content of a token file of the kit.
export function twinOf(name, { kit: changeKitJson = () => {}, system: changeSystem = () => {}, tokens: changeTokens = () => {}, own } = {}) {
  const { project, kit } = copyProject(name);
  const read = (file) => JSON.parse(readFileSync(join(kit, file), "utf8"));
  const [json, tokens] = [read("kit.json"), read("kit.tokens.json")];
  rmSync(join(kit, "kit.tokens.json"));
  const system = { schema: 1, version: "3.2.0", rules: ["design-system.md"], tokens: [{ file: "system.tokens.json" }], worlds: {}, defaultWorld: json.defaultWorld };
  for (const field of ["fonts", "fallbackFonts", "logos", "icons"]) {
    if (json[field]) system[field] = json[field];
    delete json[field];
  }
  tokens.role = { $type: "color" };
  for (const [world, { use, logos = {}, ...parts }] of Object.entries(json.worlds)) {
    const modes = { dark: { field: parts.bold.surface, ...parts.bold }, light: parts.graphic };
    system.worlds[world] = { use, modes: Object.keys(modes), logos: { dark: logos, light: logos } };
    tokens.role[world] = Object.fromEntries(Object.entries(modes).map(([mode, roles]) => [mode, Object.fromEntries(Object.entries(roles).map(([role, $value]) => [role, { $value }]))]));
    json.worlds[world] = Object.fromEntries(
      Object.entries(parts).map(([part, roles]) => {
        const mode = part === "bold" ? "dark" : "light";
        return [part, { mode, ...Object.fromEntries(Object.entries(roles).filter(([role, value]) => modes[mode][role] !== value)) }];
      }),
    );
  }
  delete json.tokens;
  json.system = "../design-system/design-system.json";
  if (own) json.tokens = "own.tokens.json";
  changeKitJson(json);
  changeSystem(system);
  changeTokens(tokens);
  const folder = join(project, "design-system");
  mkdirSync(folder);
  writeFileSync(join(folder, "design-system.md"), "# Rules\n");
  writeFileSync(join(folder, "design-system.json"), JSON.stringify(system));
  writeFileSync(join(folder, "system.tokens.json"), JSON.stringify(tokens));
  writeFileSync(join(kit, "kit.json"), JSON.stringify(json));
  if (own) writeFileSync(join(kit, "own.tokens.json"), JSON.stringify(own));
  return { project, kit, file: join(folder, "design-system.json") };
}

const boldFrame = { harbor: "poster", orchard: "card" };
const quietFrame = { harbor: "sheet", orchard: "note" };
export const frameFor = (name, role = "bold") => (role === "bold" ? boldFrame : quietFrame)[name];

export const plainCentre = '<p style="font-size:40px;margin:60px;color:var(--role-text)">Plain text</p>';

// Writes a piece into a copy of a fixture project. Each page may set `html` for its centre.
export function makePiece(name, { pages = [{}], folder, ...piece } = {}) {
  const { project, kit } = copyProject(name, folder);
  const dir = join(project, "posts/2026-01-02-test");
  mkdirSync(join(dir, "pages"), { recursive: true });
  const full = pages.map(({ html = plainCentre, role, ...page }, i) => {
    const centre = `pages/${String(i + 1).padStart(2, "0")}.html`;
    writeFileSync(join(dir, centre), html);
    return { frame: frameFor(name, role), kicker: "Kicker", title: "A short title", source: "", alt: `Alt ${String.fromCharCode(97 + i)}`, centre, ...page };
  });
  writeFileSync(join(dir, "piece.json"), JSON.stringify({ schema: 1, form: "image", language: "en", composition: "test", pages: full, ...piece }));
  return { project, kitPath: kit, dir };
}

// Opens a generated piece and hands the session to `use`.
export async function withPiece(browser, name, spec, use) {
  const made = makePiece(name, spec);
  const { kit, errors } = await loadKit(made.kitPath, made.project);
  const loaded = await loadPiece(made.dir, kit);
  const problems = [...errors, ...loaded.errors];
  if (problems.length) throw new Error(JSON.stringify(problems));
  const session = await openPiece(browser, kit, loaded.piece);
  try {
    return await use(session, { ...made, kit, piece: loaded.piece });
  } finally {
    await session.close();
  }
}

export const pngSize = (buffer) => [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];

// The findings of a one-page piece with the given centre. `page` overrides title, role and so on.
export const findingsFor = (browser, name, html, page = {}) =>
  withPiece(browser, name, { pages: [{ html, ...page }] }, async (session, { kit, piece }) => [...session.findings, ...(session.broken ? [] : await runChecks(session, kit, piece))]);

// Findings of a plain piece whose frame has extra CSS.
export async function brokenFrame(browser, name, frame, css, page = {}) {
  const { project, kitPath, dir } = makePiece(name, { pages: [page] });
  appendFileSync(join(kitPath, `frames/${frame}.css`), css);
  const { kit } = await loadKit(kitPath, project);
  const { piece } = await loadPiece(dir, kit);
  const session = await openPiece(browser, kit, piece);
  try {
    return [...session.findings, ...(await runChecks(session, kit, piece))];
  } finally {
    await session.close();
  }
}

// Checks many centres in one document, one page each, which is far quicker than one browser page per
// centre. Resolves to a list of findings per page. Longer than a real document may be, so it skips loadPiece.
export async function findingsPerPage(browser, name, pages, overrides = {}) {
  const { project, kitPath, dir } = makePiece(name, { pages, ...overrides });
  const { kit } = await loadKit(kitPath, project);
  const json = JSON.parse(readFileSync(join(dir, "piece.json"), "utf8"));
  const piece = { ...json, dir, world: kit.defaultWorld, pages: json.pages.map((page, i) => ({ ...page, centreHtml: pages[i].html ?? plainCentre })) };
  const session = await openPiece(browser, kit, piece);
  try {
    const findings = [...session.findings, ...(await runChecks(session, kit, piece))];
    return pages.map((_, i) => findings.filter((f) => f.page === i + 1));
  } finally {
    await session.close();
  }
}

// Turns a kit.json into one that v0.1.0 could have written.
export function stripNewFields(json) {
  for (const field of ["graphics", "palettes", "fallbackFonts", "documents"]) delete json[field];
  delete json.icons?.tags;
  for (const [name, world] of Object.entries(json.worlds)) {
    if (name !== json.defaultWorld) delete json.worlds[name];
    for (const field of ["graphic", "document", "use", "logos"]) delete world[field];
  }
}

// What follows an image and is its caption, and what is none. Graphics and documents have to agree on it. Each holds "40 boats".
export const captions = ["\n\n_40 boats. Counted in spring._", "\n*40 boats.*", "\n\n**Fig. 2: Boats.** All 40 boats of the yard."];
export const noCaptions = ["\n\nWe counted 40 boats.", "\n\n_All_ 40 boats.", "\n\n**Note:** 40 boats.", "\n\nText.\n\n_40 boats, much later._"];

const placementFor = { harbor: "web", orchard: "page" };
export const graphicFixtures = ["steps", "bars", "formula"];
export const graphicFixture = (kitName, file) => readFileSync(new URL(`fixtures/graphics/${file}.svg`, import.meta.url), "utf8").replace("PLACEMENT", placementFor[kitName]);

// A graphic with the given content, 1200 units wide.
export const graphicWith = (kitName, content, { lang = "en", attributes = "", height = 600 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" lang="${lang}" data-placements="${placementFor[kitName]}" data-form="test" ${attributes}><title>Title</title><desc>Description</desc><rect width="1200" height="${height}" data-fill="surface"/>${content}</svg>`;

// Opens and sets a graphic. `use` gets the session, and the result of setGraphic. `change` goes to changeKit.
export async function withGraphic(browser, kitName, source, use, change) {
  const { project, kit: path } = change ? copyProject(kitName) : { project: projectDir(kitName), kit: kitDir(kitName) };
  if (change) changeKit(path, change);
  const { kit, errors } = await loadKit(path, project);
  if (errors.length) throw new Error(JSON.stringify(errors));
  const session = await openGraphic(browser, kit, source);
  try {
    return await use(session, session.broken ? { source, findings: session.findings } : await setGraphic(session, kit), kit);
  } finally {
    await session.close();
  }
}

// Writes graphics into a copy of a fixture project. `sources` maps file names to SVG sources.
export function makeGraphics(kitName, sources, { folder = "graphics", change } = {}) {
  const { project, kit } = copyProject(kitName);
  if (change) changeKit(kit, change);
  const dir = join(project, folder);
  mkdirSync(dir, { recursive: true });
  for (const [name, source] of Object.entries(sources)) writeFileSync(join(dir, name), source);
  const command = (name, files, ...options) => runCli([name, ...files.map((file) => join(dir, file)), "--kit", kit, "--project", project, ...options]);
  const read = (file) => readFileSync(join(dir, file), "utf8");
  return { project, kitPath: kit, dir, command, read, manifest: () => JSON.parse(read("manifest.json")) };
}

// All findings of a graphic, as the command would report them. `input` holds planMd, sourceText and others.
export const graphicFindings = (browser, kitName, source, change, input = {}) =>
  withGraphic(browser, kitName, source, async (session, { findings }, kit) => [...session.findings, ...findings, ...(session.broken ? [] : [...(await runChecks(session, kit)), ...(await checkGraphic(session, kit, input))])], change);

// Only what checkGraphic finds, which is much faster than all checks.
export const graphicRules = (browser, kitName, source, input = {}) =>
  withGraphic(browser, kitName, source, (session, _, kit) => {
    if (session.broken) throw new Error(JSON.stringify(session.findings));
    return checkGraphic(session, kit, input);
  });

const run = promisify(execFile);

let pythonPath;

// Runs Python with the packages of the document part. `code` reads `job` and sets `answer`.
export async function documentPython(code, job) {
  const folder = join(pluginRoot, "skills/_shared/scripts/document");
  const script = ["--offline", "--script", join(folder, "document.py")];
  pythonPath ??= run("uv", ["sync", "--quiet", "--locked", ...script]).then(() => run("uv", ["python", "find", ...script])); // The packages may not be set up yet in a fresh clone.
  const python = (await pythonPath).stdout.trim();
  const child = spawn(python, ["-c", `import json, sys\nfrom pathlib import Path\nsys.path.insert(0, ${JSON.stringify(folder)})\njob = json.load(sys.stdin)\n${code}\nprint(json.dumps(answer))`], { env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONUTF8: "1" } });
  let [stdout, stderr] = ["", ""];
  child.stdout.setEncoding("utf8").on("data", (text) => (stdout += text));
  child.stderr.setEncoding("utf8").on("data", (text) => (stderr += text));
  child.stdin.end(JSON.stringify(job));
  const exit = await new Promise((resolve) => child.on("close", resolve));
  if (exit !== 0) throw new Error(stderr);
  return JSON.parse(stdout);
}
export const pdfInfo = async (file) => (await run("pdfinfo", [file])).stdout;
export const pdfAttachments = async (file) => (await run("pdfdetach", ["-list", file])).stdout;
export const pdfImages = async (file) => (await run("pdfimages", ["-list", file])).stdout;
export const pdfDestinations = async (file) => (await run("pdfinfo", ["-dests", file])).stdout;
export const pdfText = async (file) => (await run("pdftotext", ["-layout", file, "-"])).stdout;

// Dresses Markdown texts with a kit, without making pages, in a copy with `change` or in `project`. `sources` maps labels to texts, the answer maps them to
// { html, info, findings, texts }.
export async function dressed(kitName, sources, { change, ...given } = {}) {
  const { project, kit: path } = given.project ? given : change ? copyProject(kitName) : { project: projectDir(kitName), kit: kitDir(kitName) };
  if (change) changeKit(path, change);
  const { kit, errors } = await loadKit(path, project);
  if (errors.length) throw new Error(JSON.stringify(errors));
  return documentPython(
    `import assets, source, template
def show(text):
    s = source.read_source(text, lambda address: assets.description(address, job["dir"]))
    html, info = template.build_html(s, job["kit"], job["dir"])
    return {"html": html, "info": info, "findings": s.findings, "texts": s.texts}
answer = {label: show(text) for label, text in job["sources"].items()}`,
    { sources, dir: project, kit: kitForDocuments(kit) },
  );
}

// Makes documents with a kit. The answer maps the labels to what runDocuments says about each.
export async function madeDocuments(kitName, sources, { change, files = {} } = {}) {
  const { project, kit: path } = copyProject(kitName);
  if (change) changeKit(path, change);
  for (const [name, data] of Object.entries(files)) {
    mkdirSync(dirname(join(project, name)), { recursive: true });
    writeFileSync(join(project, name), data);
  }
  const { kit, errors } = await loadKit(path, project);
  if (errors.length) throw new Error(JSON.stringify(errors));
  const documents = Object.entries(sources).map(([label, source], i) => ({ label, id: String(i), source, dir: project }));
  const made = await runDocuments({ kit, documents, imagesDir: process.env.CC_VISUALS_KEEP ? mkdtempSync(join(process.env.CC_VISUALS_KEEP, `${kitName}-`)) : tempDir() });
  return Object.fromEntries(documents.map(({ label }, i) => [label, made.documents[i]]));
}

export const documentText = (name) => readFileSync(new URL(`fixtures/documents/${name}.md`, import.meta.url), "utf8");

// Checks files against PDF/UA-1. Without veraPDF nothing is checked, except where it is required, as in CI.
export async function assertAccessible(...files) {
  const { stdout } = await run("verapdf", ["--flavour", "ua1", "--format", "text", ...files]).catch((error) => {
    if (error.code === "ENOENT" && !process.env.CC_VISUALS_REQUIRE_VERAPDF) return { stdout: files.map(() => "PASS").join("\n") };
    return error.stdout ? error : Promise.reject(error);
  });
  const verdicts = stdout.split("\n").filter((line) => /^(PASS|FAIL)/.test(line));
  if (verdicts.length !== files.length || verdicts.some((line) => !line.startsWith("PASS"))) throw new Error(`Not accessible: ${stdout}`);
}
