// One graphic: an SVG file that is source and result at once.

import { probeFonts, missingInstalledFonts } from "./check-paint.mjs";
import { parseColor, toHex } from "./color.mjs";
import { direction, fontFaces, fontFiles, iconMissing, readIcon } from "./compose.mjs";
import { graphicColors, minTypeIn } from "./kit-graphics.mjs";
import { isLanguage } from "./piece.mjs";
import { blockedResource, failedFonts, openIsolated } from "./session.mjs";
import { lettersInUse, setColors, setHeader, setIcons, setTexts } from "./set-graphic.mjs";
import { cssString } from "./tokens.mjs";

const finding = (code, detail) => (text) => ({ code, severity: "block", page: 1, text, detail });
const lintFindings = ({ active, format }) => [
  ...active.map(finding("graphic-active", "A graphic must not run or load anything. Remove it, or export the drawing as plain SVG.")),
  ...format.map(finding("graphic-format", "Drawing programs or document tools handle this badly. Use plain shapes, and attributes for colors and fonts.")),
];

// Finds what a graphic must not contain. Active content could do or load something; the rest is handled badly by
// drawing programs or document tools. `page` is any page opened with openIsolated.
export async function lintGraphic(page, source) {
  return lintFindings(await page.evaluate((text) => globalThis.ccVisuals.lint(text), source));
}

// Puts the drawing into the page and reads what the tool has to know about it.
function importGraphic(source) {
  const lint = globalThis.ccVisuals.lint(source);
  if (lint.active.length) return { lint };
  const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
  const error = parsed.querySelector("parsererror");
  if (error) return { lint, error: error.querySelector("div")?.textContent.trim() ?? error.textContent.trim() };
  const root = parsed.documentElement;
  if (root.localName !== "svg" || root.namespaceURI !== "http://www.w3.org/2000/svg") return { lint, error: 'The file must hold one svg element with xmlns="http://www.w3.org/2000/svg".' };
  const outside = [...parsed.childNodes].map((node) => (node === root ? "" : node.nodeType === 8 ? new XMLSerializer().serializeToString(node) : null)).filter((s) => s !== null);
  const at = outside.indexOf("");
  const centre = document.querySelector(".centre").shadowRoot;
  centre.append(document.importNode(root, true));
  const size = root.getAttribute("viewBox")?.trim().match(/^0[\s,]+0[\s,]+([\d.]+)[\s,]+([\d.]+)$/)?.slice(1).map(Number);
  if (size) {
    const sheet = new CSSStyleSheet();
    const place = `width: ${size[0]}px; height: ${size[1]}px;`;
    sheet.replaceSync(`:host > svg { display: block; ${place} }`);
    document.querySelector(".frame").style = place;
    centre.adoptedStyleSheets = [sheet];
  }
  const attribute = (name) => root.getAttribute(name) ?? "";
  const language = attribute("lang") || attribute("xml:lang");
  document.documentElement.lang = language;
  document.title = root.querySelector(":scope > title")?.textContent ?? "";
  return { lint, size, language, placements: attribute("data-placements").split(/\s+/).filter(Boolean), form: attribute("data-form"), title: root.querySelector(":scope > title")?.textContent ?? "", alt: root.querySelector(":scope > desc")?.textContent ?? "", kicker: attribute("data-kicker"), world: attribute("data-world"), before: outside.slice(0, at), after: outside.slice(at + 1) };
}

export async function openGraphic(browser, kit, source) {
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Graphic</title>
<style>
${fontFaces(kit)}
html, body { margin: 0; }
.frame { overflow: hidden; background: var(--role-surface); }
/* Without this the browser rounds the width of every letter to whole pixels, and lines end elsewhere than in a PDF. */
.centre { position: relative; width: 100%; height: 100%; overflow: hidden; contain: strict; text-rendering: geometricPrecision; }
</style></head>
<body><section class="frame" data-page="1"><div class="centre"><template shadowrootmode="open"></template></div></section></body></html>`;
  const findings = [];
  const onBlocked = (url) => findings.push(blockedResource(url, 1, "A graphic must not load anything."));
  const { page, context } = await openIsolated(browser, { html, files: fontFiles(kit), viewport: { width: 1200, height: 800 }, onBlocked });
  const cdp = await context.newCDPSession(page);
  const session = { browser, page, cdp, findings, pageCount: 1, close: () => context.close() };

  const invalid = (text, detail) => findings.push({ code: "graphic-invalid", severity: "block", page: 1, text, detail });
  const read = await page.evaluate(importGraphic, source);
  const lint = lintFindings(read.lint);
  if (read.lint.active.length) return { ...session, findings: [...findings, ...lint], broken: true };
  const world = read.world || kit.defaultWorld;
  if (read.error) invalid("", read.error);
  else {
    const names = Object.keys(kit.graphics.placements);
    if (!read.size) invalid("viewBox", 'The svg element needs a viewBox that starts at "0 0".');
    if (!isLanguage(read.language)) invalid("lang", "The svg element needs the language of its texts, such as en or pt-BR.");
    if (!read.placements.length) invalid("data-placements", `Name where the graphic appears: ${names.join(", ")}.`);
    for (const name of read.placements) if (!names.includes(name)) invalid(name, `The kit has no such placement. It has: ${names.join(", ")}.`);
    if (!Object.hasOwn(kit.worlds, world)) invalid(world, `The kit has no such color world. It has: ${Object.keys(kit.worlds).join(", ")}.`);
  }
  if (!findings.length) {
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    await page.evaluate(() => Promise.allSettled([...document.fonts].map((font) => font.load())).then(() => {}));
    findings.push(...(await failedFonts(page)), ...(await missingInstalledFonts(session, kit)));
  }
  const broken = findings.length > 0;
  findings.unshift(...lint);
  if (broken) return { ...session, broken };

  const [width, height] = read.size;
  await page.setViewportSize({ width: Math.ceil(width), height: Math.ceil(height) });
  const { placements, form, title, alt, kicker, language, before, after } = read;
  await page.evaluate(
    (roles) => {
      const frame = document.querySelector(".frame");
      for (const [name, color] of Object.entries(roles)) frame.style.setProperty(`--role-${name}`, color);
    },
    graphicColors(kit, world),
  );
  // All sizes in units of the drawing. With several placements the strictest counts. 24 px, or 18.66 px in bold, is
  // where large type begins for a reader.
  const places = placements.map((name) => kit.graphics.placements[name]);
  const strictest = (minType) => Math.max(...places.map(({ shownAt }) => minTypeIn({ minType, shownAt }, width)));
  const minType = Math.max(...places.map((place) => minTypeIn(place, width)));
  const rules = { canvas: { width, height }, margin: kit.graphics.margin, minDistance: kit.minDistance, minType, minTypeSmall: minType, largeType: strictest(24), largeBoldType: strictest(18.66), svgText: true };
  return { ...session, size: { width, height }, rules, world, placements, form, title, alt, kicker, language, around: { before, after } };
}

const cssName = (family) => (/^[a-z][\w-]*( [a-z][\w-]*)*$/i.test(family) ? family : cssString(family).replace(/^"(.*)"$/, "'$1'"));

// For every family the letters it lacks, each with the first fallback font that has it.
async function findFallbacks(session, kit, used) {
  const has = (family, fonts) => fonts.length > 0 && fonts.every((f) => f.isCustomFont || f.familyName === family);
  const result = {};
  for (const [family, all] of Object.entries(used)) {
    const [drawn] = await probeFonts(session, [{ family, text: all.join(" ") }]);
    if (has(family, drawn)) continue;
    const lacking = async (candidate, letters) => {
      const fonts = await probeFonts(session, letters.map((text) => ({ family: candidate, text })));
      return letters.filter((_, i) => !has(candidate, fonts[i]));
    };
    let missing = await lacking(family, all);
    for (const fallback of kit.fallbackFonts) {
      const still = await lacking(fallback, missing);
      for (const letter of missing) if (!still.includes(letter)) (result[family] ??= {})[letter] = cssName(fallback);
      missing = still;
    }
  }
  return result;
}

// Writes header, colors, icons and lines into an opened graphic and returns its new source.
export async function setGraphic(session, kit) {
  const { page, world, language, around } = session;
  const colors = graphicColors(kit, world);
  const refused = (where, lint) => lintFindings({ active: lint, format: [] }).map((f) => ({ ...f, detail: `This is in ${where} of the kit. ${f.detail}` }));
  const findings = refused("the header", await page.evaluate(setHeader, kit.graphics.header?.svg));
  findings.push(...(await page.evaluate(setColors, { colors, font: cssName(kit.graphics.font), rtl: direction(language) === "rtl" })));

  const names = await page.evaluate(() => [...new Set([...globalThis.ccVisuals.graphic().querySelectorAll("[data-icon]")].map((el) => el.dataset.icon))]);
  const icons = {};
  for (const name of names) {
    const icon = readIcon(kit, name);
    if (!icon) {
      findings.push(iconMissing(name, 1));
      continue;
    }
    const active = await page.evaluate((text) => globalThis.ccVisuals.lintPart(text), icon);
    if (active.length) findings.push(...refused(`the icon "${name}"`, active));
    else icons[name] = icon;
  }
  findings.push(...(await page.evaluate(setIcons, { icons, colors })));

  const fallbacks = await findFallbacks(session, kit, await page.evaluate(lettersInUse, language));
  const texts = await page.evaluate(setTexts, { fallbacks, lang: language });
  findings.push(...texts.findings);
  const source = `${[...around.before, texts.source, ...around.after].join("\n")}\n`;
  return { source, findings: findings.map((f) => ({ severity: "block", page: 1, ...f })) };
}

// WeasyPrint draws the text of an SVG letter by letter. Scripts whose letters join or carry marks fall apart there.
export async function needsPicture({ page, language }) {
  const text = await page.evaluate(() => [...globalThis.ccVisuals.graphic().querySelectorAll("text")].map((el) => el.textContent).join(" "));
  return direction(language) === "rtl" || /[\p{M}\p{sc=Arab}\p{sc=Hebr}]/u.test(text);
}

// What every element the tool helps with looks like now. Colors as they are drawn, places in drawing units.
export async function describeElements({ page }) {
  const elements = await page.evaluate(() => {
    const svg = globalThis.ccVisuals.graphic();
    const origin = svg.getBoundingClientRect();
    return [...svg.querySelectorAll("[id]")]
      .filter((el) => ["data-width", "data-valign", "data-fill", "data-stroke", "data-icon"].some((name) => el.hasAttribute(name)))
      .map((el) => {
        const drawn = (el.hasAttribute("data-icon") && el.querySelector("path, circle, ellipse, rect, line, polyline, polygon")) || el;
        const { fill, stroke } = getComputedStyle(drawn);
        const { x, y, width, height } = el.getBoundingClientRect();
        const box = [x - origin.x, y - origin.y, width, height].map((n) => Math.round(n * 10) / 10);
        return [el.id, { text: el.localName === "text" ? el.textContent : "", fill, stroke, box }];
      });
  });
  const color = (value) => {
    const parsed = parseColor(value);
    return parsed ? toHex(parsed.colorSpace, parsed.components) : value;
  };
  return Object.fromEntries(elements.map(([id, e]) => [id, { ...e, fill: color(e.fill), stroke: color(e.stroke) }]));
}
