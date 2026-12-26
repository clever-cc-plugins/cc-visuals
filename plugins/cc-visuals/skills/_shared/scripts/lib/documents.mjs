// Designed PDF documents. WeasyPrint makes them, in a Python script that uv runs from its lock file.

import { spawn } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SetupError } from "./browser.mjs";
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

const python = (args, input) => uv(["run", "--quiet", "--offline", "--locked", "--script", SCRIPT, ...args], input);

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
  const { code, stderr } = await uv(["sync", "--locked", "--script", SCRIPT]);
  if (code !== 0) throw new Error(`uv could not load the packages: ${stderr.trim()}`);
}

// The kit as Python gets it: plain data, paths instead of functions, and the CSS that every template can rely on.
export function kitForDocuments({ root, fonts, fallbackFonts, logos, iconsDir, worlds, worldLogos, defaultWorld, tokensCss, documents, graphics }) {
  const faces = fonts
    .filter((font) => !font.installed)
    .map((font) => `@font-face { font-family: ${cssString(font.family)}; src: url("${pathToFileURL(font.file)}"); font-weight: ${font.weight}; font-style: ${font.style}; }`);
  const families = [...new Set(fonts.map((font) => font.family))].map((family) => `${fontVariable(family)}: ${[...new Set([family, ...fallbackFonts])].map(cssString).join(", ")};`);
  const roles = Object.entries(worlds).map(([name, world]) => [name, `:root { ${Object.entries(world.document).map(([role, value]) => `--role-${role}: ${value};`).join(" ")} }`]);
  return {
    root,
    fonts,
    logos,
    iconsDir: iconsDir ?? null,
    worlds: Object.fromEntries(Object.entries(worlds).map(([name, world]) => [name, world.document])),
    worldLogos,
    defaultWorld,
    documents,
    placements: graphics?.placements ?? {},
    css: { base: [...faces, `:root { ${tokensCss} ${families.join(" ")} }`].join("\n"), worlds: Object.fromEntries(roles) },
  };
}

// Builds the documents of a job: { kit, imagesDir, documents: [{ id, source, dir, template, world }] }. Findings are part of the result; only a broken setup or a bug throws.
export async function runDocuments(job) {
  const result = await python([], JSON.stringify({ ...job, kit: kitForDocuments(job.kit) })).catch(() => null);
  const answer = result && parse(result.stdout);
  if (result?.code === 0 && answer) return answer;
  const documents = await documentSetup();
  if (documents.nextSteps.length) throw new SetupError("PDF documents cannot be made on this system yet", { documents });
  throw new Error(`The document could not be built: ${result?.stderr.trim()}`);
}
