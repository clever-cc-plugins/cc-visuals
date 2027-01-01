// Checks website pages and sheets in all widths and modes, and makes the pictures that people look at.

import { readdirSync, realpathSync, rmSync, statSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { isInside } from "./assets.mjs";
import { checkEnlarged, checkPage, readAxe, settlePage, unchecked, unfitFor, unseenIn } from "./check-page.mjs";
import { shoot, writeInside } from "./export.mjs";
import { exportOf } from "./generated.mjs";
import { measureLayout } from "./layout.mjs";
import { lintPage } from "./lint-page.mjs";
import { lookOf } from "./look.mjs";
import { openPage } from "./page-session.mjs";
import { modesOf } from "./system.mjs";
import { themeVariables } from "./theme.mjs";

const WIDTHS = [320, 390, 768, 1440];
const SHOWN = [390, 1440];
export const SECONDS = 240; // The most for one page in all widths and modes. An ordinary one needs less than 20.
const MOST_HEIGHT = 12_000; // Of a picture. A longer page is cut off there.
const LARGE_FONT = 300_000;

// Ends what is not done at `deadline`, a time of performance.now(). `stop` has to end the work itself.
async function within(deadline, work, stop) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => {
      Promise.resolve(stop()).catch(() => {});
      reject(new Error("It took too long."));
    }, deadline - performance.now());
  });
  work.catch(() => {}); // It fails too once it was stopped.
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

const viewsAt = (widths, system) => widths.flatMap((width) => modesOf(system).map((mode) => ({ width, mode })));

// The views that people get pictures of. The others are only checked.
export const shownViews = (system, sheet) => viewsAt(sheet ? [1440] : SHOWN, system);

const isPreviewOf = (name) => (file) => file.startsWith(`${name}-`) && /^\d+-(light|dark)\.png$/.test(file.slice(name.length + 1));

// The pictures lie in preview/ beside the page, which Git ignores. Those of the last time go first.
function clearPreviews(dir, name) {
  writeInside(dir, "preview/.gitignore", "*\n");
  for (const file of readdirSync(join(dir, "preview")).filter(isPreviewOf(name))) rmSync(join(dir, "preview", file));
}

const notFinished = (error) => {
  const reason = /CBOR|stack limit|call stack/i.test(error.message) ? "Its elements are nested too deeply." : error.message.split("\n")[0].slice(0, 200);
  return unchecked("the page", `The check did not get to its end: ${reason} Something in this page is unusual or very large. Take parts out until it works.`);
};

// A page as it is seen once it has loaded: its picture and the places of its elements. `unfit` says why there are none.
// Whatever changes the page has to come later.
export async function capture(session, width) {
  const unfit = unfitFor(await settlePage(session));
  const layout = unfit.length ? [] : await session.page.evaluate(measureLayout);
  const height = await session.page.evaluate(() => globalThis.ccVisuals.document.documentElement.scrollHeight);
  return { unfit, layout, data: await shoot(session, 1, 1, { width, height: Math.min(Math.max(1, height), MOST_HEIGHT) }) };
}

// Opens a page and hands the session to `use`, which answers with { findings } and more. If that does not come to its
// end before the deadline, the answer has only findings that say so.
export async function withView(browser, view, deadline, use) {
  let session;
  try {
    const opening = openPage(browser, view);
    session = await within(deadline, opening, () => opening.then((late) => late.close()));
    return await within(deadline, use(session), () => session.cdp.send("Runtime.terminateExecution"));
  } catch (error) {
    if (!browser.isConnected()) throw error;
    return { findings: [notFinished(error), ...(session?.findings ?? [])] };
  } finally {
    await session?.close();
  }
}

// With `record`, the picture and the places of the elements are in the answer, and no file is written.
const checkView = (browser, view, { shown, record, dir, name, enlarged, axe, deadline }) =>
  withView(browser, view, deadline, async (session) => {
    const { width, mode } = view;
    const pictures = [];
    if (shown) {
      const { data, layout } = await capture(session, width);
      const file = `preview/${name}-${width}-${mode}.png`;
      if (!record) writeInside(dir, file, data);
      pictures.push(record ? { width, mode, data, layout } : { file: join(dir, file), width, mode });
    }
    const findings = await checkPage(session, { ...view, axe });
    const isWhole = !findings.some(({ code }) => code === "page-unchecked");
    const unseen = isWhole ? await unseenIn(session) : [];
    const larger = enlarged && isWhole ? await checkEnlarged(session) : [];
    return { pictures, unseen, findings: [...findings, ...larger.filter(({ code, text }) => !findings.some((other) => other.code === code && other.text === text)), ...session.findings] };
  });

async function readSource(browser, page, deadline) {
  const context = await browser.newContext({ offline: true, serviceWorkers: "block" });
  try {
    await context.route("**/*", (route) => route.abort());
    const reader = await context.newPage();
    const cdp = await context.newCDPSession(reader);
    return await within(deadline, lintPage(reader, page), () => cdp.send("Runtime.terminateExecution"));
  } catch (error) {
    if (!browser.isConnected()) throw error;
    return { findings: [notFinished(error)], used: new Set() };
  } finally {
    await context.close();
  }
}

const list = (parts) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);

const someOf = (names) => `${names.slice(0, 8).join(", ")}${names.length > 8 ? ` and ${names.length - 8} more` : ""}`;

// One finding for the same thing in several widths and modes, which its detail names. Numbers can differ between them,
// so those of the first width stay, but colors differ by mode, which has to be seen, and an element can
// be new in one width and gone in another. Equal hints about contrast become one for all their elements.
export function merge(views, modes) {
  const merged = new Map();
  for (const { width, mode, findings } of views)
    for (const found of findings) {
      const isHint = /^(contrast-unmeasured|text-on-picture)$/.test(found.code);
      const key = JSON.stringify([found.code, isHint ? "" : found.text, isHint || /contrast|^sample-changed$/.test(found.code) ? found.detail : ""]);
      const entry = merged.get(key) ?? { ...found, isHint, names: new Set(), widths: new Set(), modes: new Set(), counts: new Map() };
      entry.names.add(found.text);
      entry.widths.add(width);
      entry.modes.add(mode);
      entry.counts.set(`${width} ${mode}`, (entry.counts.get(`${width} ${mode}`) ?? 0) + 1);
      merged.set(key, entry);
    }
  const howMany = ({ isHint, names, counts }) => {
    const most = Math.max(...counts.values(), isHint ? names.size : 0);
    return most > 1 ? ` This is so for ${most} elements${isHint && names.size > 1 ? `: ${someOf([...names])}` : " that look the same in this list"}.` : "";
  };
  return [...merged.values()].map(({ isHint, names, widths, modes: own, counts, ...found }) => ({ ...found, detail: `${found.detail}${howMany({ isHint, names, counts })} Seen at ${list([...widths])} px${modes.length > 1 ? ` in ${list([...own])}` : ""}.` }));
}

// One hint for the texts and controls that no view has shown, such as a menu that opens with a hidden checkbox.
function neverSeen(views) {
  const places = views.map(({ unseen }) => new Map(unseen));
  const names = [...places[0]].filter(([place]) => places.every((others) => others.has(place))).map(([, name]) => name);
  if (!names.length) return [];
  return [{ code: "content-unseen", severity: "warn", page: 1, text: names[0], detail: `Nothing of this was checked, because it was hidden in every width: ${someOf(names)}. The check opens <details>, <dialog> and popovers, but nothing else. Use one of these, or look at it yourself in every state.` }];
}

// The font files that visitors load: from the package if they are exported, or else those that are web fonts already.
function largeFonts(system, packageDir) {
  return [...new Set(system.fonts.filter((font) => !font.installed).map((font) => font.file))].flatMap((file) => {
    const stem = basename(file, extname(file));
    const exported = [".woff2", extname(file)].map((extension) => join(packageDir, "fonts", `${stem}${extension}`)).find((path) => statSync(path, { throwIfNoEntry: false })?.isFile());
    const used = exported ?? (/\.woff2$/i.test(file) ? file : null);
    const size = used ? statSync(used).size : 0;
    return size > LARGE_FONT ? [{ code: "font-large", severity: "warn", page: 1, text: basename(used), detail: `This font has ${Math.round(size / 1000)} KB, so on a slow line the text changes its look late. Use a font with fewer characters or styles, if the languages of the site allow it.` }] : [];
  });
}

const THEME_STATES = {
  none: "The package has no exported theme, or its record generated.json is missing or damaged.",
  missing: "The file theme.css is missing in the package.",
  edited: "Somebody has edited theme.css in the package since the export. This check takes the values of the design system, so it has not seen that.",
};

// Pages are shown with the values of the system, but visitors get the theme that lies in the package.
function themeOutdated(system, packageDir, severity) {
  const { state, changes } = exportOf(packageDir, "theme.css", lookOf(system));
  const reasons = [THEME_STATES[state], changes.length && `The design system has changed since the export: ${someOf(changes.map(({ name }) => name))}.`].filter(Boolean);
  return reasons.length ? [{ code: "theme-outdated", severity, page: 0, text: "theme.css", detail: `${reasons.join(" ")} Export the theme into the package with the command theme, then check again.` }] : [];
}

// The pages of a package. What the tool itself puts there, previews and the approved pictures in `screens`, is none.
const pagesIn = (dir, screens) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.html?$/i.test(entry.name))
    .filter(({ parentPath }) => !relative(dir, parentPath).split(sep).includes("preview") && !(screens && isInside(screens, realpathSync(parentPath))))
    .map((entry) => join(entry.parentPath, entry.name));

// `packageDir` is the folder that will be handed over; without it, the project is the limit. A sheet is shown at the
// widest width only and needs neither navigation nor an exported theme. The answer has one entry for each file, with absolute paths.
// With `record`, `pictures` of the shown views take the place of the previews, for an approval in the folder `screens`.
export async function checkPages(browser, system, files, { packageDir, sheet = false, record = false, screens, dataDir, seconds = SECONDS } = {}) {
  const axe = readAxe(dataDir);
  const root = packageDir ?? system.root;
  const modes = modesOf(system);
  const pages = [];
  const used = new Set();
  for (const file of files.map((path) => resolve(path))) {
    const [dir, name] = [dirname(file), basename(file, extname(file))];
    const deadline = performance.now() + seconds * 1000;
    const source = await readSource(browser, { file, packageDir: root, system, sheet }, deadline);
    for (const variable of source.used) used.add(variable);
    if (!record) clearPreviews(dir, name);
    const views = [];
    const isRead = !source.findings.some(({ code, text }) => code === "page-unchecked" && text === "the page");
    for (const { width, mode } of !isRead ? [] : viewsAt(sheet ? [1440] : WIDTHS, system)) {
      const view = { file, packageDir: root, system, width, mode };
      views.push({ width, mode, ...(await checkView(browser, view, { shown: SHOWN.includes(width), record, dir, name, enlarged: !sheet && width === 1440 && mode === modes[0], axe, deadline })) });
      if (views.at(-1).findings.some(({ code }) => code === "page-unchecked")) break; // It would be the same in the others.
    }
    // Both read addresses, in the same words except for data addresses, where only the source names the element.
    const isNamed = new Set(source.findings.map(({ code, text }) => (code === "data-address" ? code : `${code} ${text}`)));
    const isWhole = views.length && views.every(({ findings }) => !findings.some(({ code }) => code === "page-unchecked"));
    const seen = [...merge(views, modes), ...(isWhole && !sheet ? neverSeen(views) : [])].filter(({ code, text }) => !isNamed.has(code) && !isNamed.has(`${code} ${text}`));
    pages.push({ file, findings: [...source.findings, ...seen, ...largeFonts(system, root)], [record ? "pictures" : "previews"]: views.flatMap(({ pictures = [] }) => pictures) });
  }
  if (packageDir && !sheet) pages.at(-1).findings.push(...themeOutdated(system, root, record ? "block" : "warn"));
  if (packageDir && !sheet && pagesIn(root, screens).every((file) => pages.some((page) => page.file === file))) {
    const unused = themeVariables(system).filter((variable) => !used.has(variable));
    if (unused.length) pages.at(-1).findings.push({ code: "theme-unused", severity: "warn", page: 0, text: `${unused.length} variables`, detail: `No page of this package uses ${list(unused)}. That is fine for parts that are still to come; otherwise the pages may have missed something of the design system.` });
  }
  return pages;
}
