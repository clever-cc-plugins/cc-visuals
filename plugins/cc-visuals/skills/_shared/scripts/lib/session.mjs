import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { HEIGHT, WIDTH, compose } from "./compose.mjs";
import { MIN_TYPE } from "./kit.mjs";
import { installPageTools } from "./page-tools.mjs";

export const ORIGIN = "http://kit.invalid";
export const TYPES = {
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2",
};

// Tries the frame's title sizes from large to small. Returns the pages where none fits.
function fitTitles(steps) {
  // Measured line by line, because a title may stand at the bottom of its box and grow upwards.
  const fitsIn = (title) => {
    const range = document.createRange();
    range.selectNodeContents(title);
    const box = title.getBoundingClientRect();
    return [...range.getClientRects()].every((line) => {
      // The font reserves more height than a tight line height gives it. That part may stand out.
      const spare = Math.max(0, line.height - (parseFloat(getComputedStyle(title).lineHeight) || line.height)) / 2;
      const rounding = 2;
      return line.left >= box.left - rounding && line.right <= box.right + rounding && line.top + spare >= box.top - rounding && line.bottom - spare <= box.bottom + rounding;
    });
  };
  return steps.flatMap((sizes, i) => {
    const title = document.querySelector(`[data-page="${i + 1}"] [data-slot="title"]`);
    const fits = sizes.some((size) => {
      title.style.fontSize = `${size}px`;
      return fitsIn(title);
    });
    return fits ? [] : [{ page: i + 1, text: title.textContent }];
  });
}

// Opens a document in a page without scripts and network. Only the given files are served.
export async function openIsolated(browser, { html, files, viewport, onBlocked }) {
  const context = await browser.newContext({ viewport, javaScriptEnabled: false, serviceWorkers: "block" });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.href === `${ORIGIN}/`) return route.fulfill({ contentType: "text/html", body: html });
    const file = url.origin === ORIGIN && files.get(decodeURIComponent(url.pathname));
    if (file) return route.fulfill({ contentType: TYPES[extname(file).toLowerCase()], body: readFileSync(file) });
    onBlocked(url);
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(`${ORIGIN}/`);
  await page.evaluate(installPageTools);
  return { page, context };
}

export const blockedResource = (url, page, detail) => ({ code: "blocked-resource", severity: "block", page, text: url.href.replace(ORIGIN, ""), detail });

export async function failedFonts(page) {
  const failed = await page.evaluate(() => {
    const fonts = Object.getOwnPropertyDescriptor(Document.prototype, "fonts").get.call(document); // A picture with the name "fonts" would replace the property.
    return fonts.ready.then(() => [...fonts].filter((f) => f.status === "error").map((f) => `${f.family} ${f.weight}`));
  });
  return failed.map((text) => ({ code: "font-failed", severity: "block", page: 1, text, detail: "The font file could not be read." }));
}

export async function openPiece(browser, kit, piece) {
  const { html, files, findings } = compose(kit, piece);
  const onBlocked = (url) => {
    const name = url.pathname.split("/").pop();
    const page = piece.pages.findIndex((p) => p.centreHtml.includes(name)) + 1;
    findings.push(blockedResource(url, page || 1, "Only the kit's files and images in the piece's assets folder can be used."));
  };
  const { page, context } = await openIsolated(browser, { html, files, viewport: { width: WIDTH, height: HEIGHT }, onBlocked });
  const complete = await page.evaluate(() => [...document.querySelectorAll(".frame")].filter((f) => f.querySelectorAll("[data-slot]").length === 5 && f.querySelector(".centre")?.shadowRoot).length);
  if (complete < piece.pages.length) {
    // Something in this centre swallowed the rest of the document, so nothing after it can be judged.
    findings.push({ code: "centre-markup", severity: "block", page: complete + 1, slot: "centre", detail: "A comment, style or other element is not closed." });
    return { page, findings, broken: true, pageCount: piece.pages.length, close: () => context.close() };
  }
  findings.push(...(await failedFonts(page)));
  const steps = piece.pages.map((p) => kit.frames[p.frame].titleSteps);
  for (const { page: number, text } of await page.evaluate(fitTitles, steps))
    findings.push({ code: "title-too-long", severity: "block", page: number, slot: "title", text, detail: "The title does not fit in the smallest step. Shorten it, or split a long word." });

  // Sizes in px. Large type may have less contrast.
  const rules = { canvas: { width: WIDTH, height: HEIGHT }, margin: kit.margin, minDistance: kit.minDistance, minType: MIN_TYPE, minTypeSmall: 28, largeType: 72, largeBoldType: 56, svgText: false };
  return { browser, page, cdp: await context.newCDPSession(page), rules, findings, pageCount: piece.pages.length, close: () => context.close() };
}

// Size of the centre in each frame, which is what a drawing has to fit into.
export async function centreSizes(browser, kit) {
  const ids = Object.keys(kit.frames);
  const pages = ids.map((frame) => ({ frame, kicker: "", title: "-", source: "", alt: "-", centreHtml: "" }));
  const session = await openPiece(browser, kit, { dir: kit.dir, language: "en", world: kit.defaultWorld, pages });
  try {
    const sizes = await session.page.locator(".centre").evaluateAll((els) => els.map((el) => ({ width: el.clientWidth, height: el.clientHeight })));
    return Object.fromEntries(ids.map((id, i) => [id, sizes[i]]));
  } finally {
    await session.close();
  }
}
