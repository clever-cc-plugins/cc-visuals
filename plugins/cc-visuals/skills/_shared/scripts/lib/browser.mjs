import { execFile } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const pluginRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const SHELL = "chromium-headless-shell";
const MIN_NODE = 22;

// The most the tool sends to the browser at once. One message holds 100 MiB, in which a file takes a third more than its
// own size. A larger one makes the browser close the connection.
export const MOST_BYTES = 50_000_000;
export const TOO_LARGE = `more than ${MOST_BYTES / 1e6} MB, which the browser cannot take`;

export class SetupError extends Error {
  constructor(message, report) {
    super(message);
    this.report = report;
  }
}

export function findLibrary(dirs, name = "playwright-core") {
  for (const dir of dirs) {
    const path = join(dir, "node_modules", name);
    if (existsSync(join(path, "package.json"))) return path;
  }
  return null;
}

export const libraryPath = (dataDir, name) => findLibrary([pluginRoot, ...(dataDir ? [dataDir] : [])], name);

export async function loadPlaywright(dataDir) {
  const path = libraryPath(dataDir);
  return path ? import(pathToFileURL(join(path, "index.mjs")).href) : null;
}

// Nothing the tool opens needs the network. Hints such as prerender would reach it without a request that could be stopped.
const ARGS = ["--disable-lcd-text", "--host-resolver-rules=MAP * ~NOTFOUND"];
const NO_SANDBOX = /no usable sandbox|suid sandbox/i;

// Every browser is tried with its sandbox first. It is only given up for a browser
// that says the system offers none, for example in a container.
export async function tryLaunch(chromium) {
  const candidates = [["headless-shell", undefined]];
  if (!process.env.CC_VISUALS_NO_SYSTEM_BROWSER) candidates.push(["chrome", "chrome"], ["msedge", "msedge"]);
  const failures = [];
  const withoutSandbox = [];
  const attempt = async (kind, channel, chromiumSandbox) => {
    try {
      const browser = await chromium.launch({ channel, chromiumSandbox, args: ARGS });
      return { browser, info: { kind, version: browser.version(), sandbox: chromiumSandbox }, failures };
    } catch (error) {
      failures.push(`${kind}: ${error.message.split("\n")[0]}`);
      if (chromiumSandbox && NO_SANDBOX.test(error.message)) withoutSandbox.push([kind, channel]);
      return null;
    }
  };
  for (const [kind, channel] of candidates) {
    const result = await attempt(kind, channel, true);
    if (result) return result;
  }
  for (const [kind, channel] of withoutSandbox) {
    const result = await attempt(kind, channel, false);
    if (result) return result;
  }
  return { browser: null, info: null, failures };
}

export function sandboxWarnings(info) {
  return info.sandbox ? [] : [`${info.kind} runs without its sandbox, because this system offers none. Only render files you trust.`];
}

export async function launch({ dataDir } = {}) {
  const playwright = await loadPlaywright(dataDir);
  const result = playwright && (await tryLaunch(playwright.chromium));
  if (!result?.browser) throw new SetupError("No usable browser", await setupReport({ dataDir }));
  return { browser: result.browser, info: result.info };
}

export function parseLdd(output) {
  return [...output.matchAll(/^\s*(\S+) => not found/gm)].map((m) => m[1]);
}

// Path of the downloaded headless shell, or null if it was not downloaded.
async function shellBinary(library) {
  const { stdout } = await run(process.execPath, [join(library, "cli.js"), "install", "--dry-run", SHELL]);
  const dir = stdout.match(/Install location:\s+(.+)/)?.[1];
  if (!dir || !existsSync(dir)) return null;
  const file = readdirSync(dir, { recursive: true }).find((f) => /(^|[\\/])chrome-headless-shell(\.exe)?$/.test(f));
  return file ? join(dir, file) : null;
}

async function missingLibraries(binary) {
  if (process.platform !== "linux" || !binary) return [];
  try {
    return parseLdd((await run("ldd", [binary])).stdout);
  } catch {
    return []; // No ldd on this system: the launch failure is reported instead.
  }
}

async function installDepsCommand(library) {
  try {
    const { stdout } = await run(process.execPath, [join(library, "cli.js"), "install-deps", "--dry-run", SHELL]);
    return stdout.trim();
  } catch (error) {
    return `npx playwright install-deps ${SHELL} (${error.message.split("\n")[0]})`;
  }
}

export async function setupReport({ dataDir, selfTest = false } = {}) {
  const library = libraryPath(dataDir);
  const report = {
    node: { version: process.versions.node, ok: Number(process.versions.node.split(".")[0]) >= MIN_NODE },
    library: { ok: Boolean(library), path: library },
    browser: null,
    missingLibraries: [],
    warnings: [],
    nextSteps: [],
  };
  if (!report.node.ok) report.nextSteps.push(`Install Node.js ${MIN_NODE} or newer.`);
  if (!library) {
    report.nextSteps.push("Run setup --install-library to install playwright-core.");
    return report;
  }
  const { chromium } = await loadPlaywright(dataDir);
  const { browser, info, failures } = await tryLaunch(chromium);
  if (browser) {
    report.browser = info;
    report.warnings = sandboxWarnings(info);
    try {
      if (selfTest) report.selfTest = await runSelfTest(browser);
    } finally {
      await browser.close();
    }
    return report;
  }
  report.failures = failures;
  // A browser puts a socket there, whose path the system limits to about 100 characters.
  if (tmpdir().length > 70 && failures.some((failure) => failure.includes("has been closed"))) report.nextSteps.push(`A browser closed at once. The likely cause is the long path of the temporary folder, ${tmpdir()}: set TMPDIR to a shorter one, such as /tmp, and run setup again before you download anything.`);
  const binary = await shellBinary(library);
  if (!binary) {
    report.nextSteps.push("Run setup --install-browser to download a small headless Chromium into the home directory.");
    return report;
  }
  report.missingLibraries = await missingLibraries(binary);
  report.nextSteps.push(`An administrator has to install the browser's system libraries once: ${await installDepsCommand(library)}`);
  return report;
}

// Checking website pages needs axe-core, which installations made before design systems do not have.
export function pagesSetup(dataDir) {
  const path = libraryPath(dataDir, "axe-core");
  return { axe: { ok: Boolean(path), path }, nextSteps: path ? [] : ["Run setup --install-library to install axe-core, which checks website pages."] };
}

export async function installLibrary(dataDir) {
  mkdirSync(dataDir, { recursive: true });
  for (const file of ["package.json", "package-lock.json"]) copyFileSync(join(pluginRoot, file), join(dataDir, file));
  await run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: dataDir, shell: process.platform === "win32" });
}

export async function installBrowser(dataDir) {
  const library = libraryPath(dataDir);
  if (!library) throw new SetupError("playwright-core is missing", await setupReport({ dataDir }));
  await run(process.execPath, [join(library, "cli.js"), "install", SHELL], { maxBuffer: 1 << 26 });
}

// Memory of this process and all its descendants. Shared memory is counted once (PSS).
// One reading takes about 60 ms, so it must not run much more often than every 250 ms.
function treeMemoryMb() {
  const parents = new Map();
  for (const pid of readdirSync("/proc").filter((n) => /^\d+$/.test(n))) {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      parents.set(Number(pid), Number(stat.slice(stat.lastIndexOf(")") + 2).split(" ")[1]));
    } catch {
      // The process ended between listing and reading.
    }
  }
  const inTree = (pid) => {
    for (let p = pid; p > 1; p = parents.get(p) ?? 0) if (p === process.pid) return true;
    return false;
  };
  let kb = 0;
  for (const pid of [...parents.keys()].filter(inTree)) {
    try {
      kb += Number(readFileSync(`/proc/${pid}/smaps_rollup`, "utf8").match(/^Pss:\s+(\d+)/m)?.[1] ?? 0);
    } catch {
      // Ended, or not readable.
    }
  }
  return Math.round(kb / 1024);
}

async function runSelfTest(browser) {
  const pages = 10;
  const linux = process.platform === "linux";
  let peak = linux ? treeMemoryMb() : null;
  const timer = linux && setInterval(() => (peak = Math.max(peak, treeMemoryMb())), 250);
  const started = Date.now();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
    const section = (_, i) =>
      `<section style="height:1350px;break-after:page"><h1>${i + 1}</h1><svg width="900" height="900"><circle cx="450" cy="450" r="400"/></svg></section>`;
    await page.setContent(`<style>*{margin:0}</style>${Array.from({ length: pages }, section).join("")}`);
    for (const el of await page.locator("section").all()) await el.screenshot();
    await page.pdf({ width: "1440px", height: "1800px", scale: 4 / 3, printBackground: true, tagged: true });
  } finally {
    clearInterval(timer);
  }
  return { pages, ms: Date.now() - started, peakMemoryMb: peak };
}
