// Opens website pages and design sheets, which can come from anywhere. Scripts are enabled, because axe-core and the
// checks of the tool need them, but a policy blocks those of the page itself.

import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { onNetwork, outsidePackage, pageFiles } from "./page-files.mjs";
import { HTML, SVG, readSources } from "./page-source.mjs";
import { installPageTools } from "./page-tools.mjs";
import { ORIGIN, failedFonts } from "./session.mjs";
import { modesOf } from "./system.mjs";
import { themeCss } from "./theme.mjs";

const HEIGHT = 900;
const BLANK = `${ORIGIN}/`;
// Everything has to be a file of the package, so the browser also refuses data: addresses, however they are written.
const POLICY = "default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'";

// Runs before anything of the page. Links to a place in the page still work. Playwright waits for a form that is
// stopped only at "navigate", so forms are stopped earlier.
function prepare({ world, policy }) {
  addEventListener("securitypolicyviolation", ({ originalPolicy, effectiveDirective, blockedURI, sourceFile, lineNumber }) => {
    // Scripts, frames and objects are found in the source, and a page can have thousands of handlers.
    if (originalPolicy === policy && !/^(script|frame|object)-src/.test(effectiveDirective)) globalThis.ccVisualsRefused({ directive: effectiveDirective, blocked: blockedURI, file: sourceFile, line: lineNumber });
  });
  navigation.addEventListener("navigate", (event) => event.hashChange || event.preventDefault());
  addEventListener("submit", (event) => event.preventDefault(), true);
  if (!world) return;
  // Before the first paint, or a transition of colors would still be running when the page is checked.
  const observer = new MutationObserver(() => {
    const root = Object.getOwnPropertyDescriptor(Document.prototype, "documentElement").get.call(document); // A picture with this name would replace the property.
    if (!root) return;
    root.dataset.world = world;
    observer.disconnect();
  });
  observer.observe(document, { childList: true });
}

// Pictures far down the page load only when somebody scrolls there, and fonts when a text needs them. A picture with
// the name "fonts" would replace document.fonts, so both come from the prototype.
async function loadAll() {
  const [images, fonts] = ["images", "fonts"].map((name) => [...Object.getOwnPropertyDescriptor(Document.prototype, name).get.call(document)]);
  for (const image of images) if (image.loading === "lazy") image.loading = "eager";
  await Promise.allSettled([...fonts.map((font) => font.load()), ...images.map((image) => image.decode())]);
}

// Opens a page or a picture from its place on the disk. Only files of `packageDir` are served, and those of `theme`:
// its `css` for every file named theme.css, and `fonts`, which maps addresses to files. `findings` goes on growing
// while the page is open, for example when a state needs another picture.
export async function openFile(browser, { file, packageDir, width, mode, world, theme }) {
  const { address, nameOf, find } = pageFiles({ file, packageDir, theme });
  const findings = [];
  const known = new Set();
  const add = (finding) => {
    const key = JSON.stringify([finding.code, finding.text, finding.detail]);
    if (!known.has(key)) findings.push(finding);
    known.add(key);
  };
  const refuse = (code, text, detail) => add({ code, severity: "block", page: 1, text, detail });
  // What the policy refused. The browser gives the whole address on the network, but only the beginning of others.
  const violated = ({ directive, blocked, file: from, line }) => {
    if (blocked.includes(":")) return add(onNetwork(new URL(blocked)));
    const place = from.startsWith(ORIGIN) ? ` The browser names ${nameOf(fileURLToPath(`file://${new URL(from).pathname}`))}, line ${line}.` : "";
    refuse("data-address", `${blocked}: (${directive})`, `Pictures, fonts and styles cannot stand in an address. Save it as a file in the package and use its path.${place}`);
  };

  const sources = new Map(); // Addresses with the text and type of what was served there.
  const answer = (url) => {
    const { name, problems, contentType, body } = find(url);
    problems.forEach(add);
    if (!body) return;
    if ([HTML, SVG].includes(contentType)) {
      const from = `${ORIGIN}${url.pathname}`;
      sources.set(from, { address: from, name, text: new TextDecoder().decode(body), type: contentType });
    }
    return { contentType, body };
  };

  const context = await browser.newContext({ viewport: { width, height: HEIGHT }, colorScheme: mode, serviceWorkers: "block", acceptDownloads: false });
  try {
    let opened = false;
    await context.exposeBinding("ccVisualsRefused", (_, violation) => violated(violation));
    await context.addInitScript(prepare, { world, policy: POLICY });
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      let served;
      let reason; // A navigation has to end as "aborted", any other error would replace the page.
      if (route.request().isNavigationRequest() && (opened || url.href !== address)) {
        reason = "aborted";
        if (url.href === BLANK) served = { contentType: HTML, body: "" };
      } else if (url.origin !== ORIGIN) add(onNetwork(url));
      else {
        opened = true; // The page itself is the first request.
        served = answer(url);
      }
      const done = served ? route.fulfill({ ...served, headers: { "content-security-policy": POLICY } }) : route.abort(reason);
      await done.catch(() => {}); // The page was closed in the meantime.
    });

    const page = await context.newPage();
    page.on("popup", (popup) => popup.close());
    page.on("requestfailed", (request) => request.url().startsWith("file:") && add(outsidePackage(request.url()))); // The browser refuses these itself.
    await page.goto(address);
    await page.evaluate(installPageTools);
    await page.evaluate(loadAll);
    findings.push(...(await failedFonts(page)));

    // In a page of its own, because the page could have a policy that forbids reading.
    const reader = await context.newPage();
    await reader.goto(BLANK);
    for (const { address: from, name, refused, active, hints } of await readSources(reader, [...sources.values()])) {
      const where = from === address ? "" : `In ${name}: `;
      for (const element of refused) refuse("page-markup", `<${element}>`, `${where}A page without scripts does not need this element, and it can hide something from the check. Remove it, also from comments.`);
      for (const found of active) refuse("page-active", found, `${where}Pages have no scripts, embedded pages or redirects. Nothing of this was run. Remove it.`);
      for (const href of hints) add(onNetwork(new URL(href)));
    }
    await reader.close();
    return { page, cdp: await context.newCDPSession(page), findings, close: () => context.close() };
  } catch (error) {
    await context.close();
    throw error;
  }
}

// The theme as the browser gets it, with the fonts from where the system has them.
export function themeOf(system) {
  const fonts = new Map();
  const fontUrl = (font, i) => {
    const url = `/cc-visuals/theme-font-${i}${extname(font.file)}`;
    fonts.set(url, font.file);
    return url;
  };
  return { css: themeCss(system, { fontUrl }), fonts };
}

// Opens a page or a sheet with the theme of a design system. Without `world` it is shown in the worlds it names itself.
export async function openPage(browser, { file, packageDir, system, width, mode, world }) {
  const name = world ?? system.defaultWorld;
  if (!Object.hasOwn(system.worlds, name)) throw new Error(`The design system has no world "${name}"`);
  if (!(world ? system.worlds[name].modes : modesOf(system)).includes(mode)) throw new Error(`The world "${name}" has no mode "${mode}"`);
  return openFile(browser, { file, packageDir, width, mode, world, theme: themeOf(system) });
}
