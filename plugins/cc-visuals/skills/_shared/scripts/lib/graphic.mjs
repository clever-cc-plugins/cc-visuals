// One graphic: an SVG file that is source and result at once.

import { probeFonts, missingInstalledFonts } from "./check-paint.mjs";
import { direction, fontFaces, fontFiles, iconMissing, readIcon } from "./compose.mjs";
import { graphicColors } from "./kit-graphics.mjs";
import { isLanguage } from "./piece.mjs";
import { blockedResource, failedFonts, openIsolated } from "./session.mjs";
import { lettersInUse, setColors, setHeader, setIcons, setTexts } from "./set-graphic.mjs";
import { cssString } from "./tokens.mjs";

const TAG = /<[^!?/\s](?:"[^"]*"|'[^']*'|[^'">])*>/g;
const decode = (text) => text.replace(/&#(?:x([0-9a-f]+)|(\d+));/gi, (_, hex, dec) => String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec))).replace(/&quot;|&apos;/g, "'");
const element = (names) => new RegExp(`^<(?:[\\w-]+:)?(?:${names})(?![\\w-])`, "i");
const ACTIVE_ELEMENTS = element("script|foreignObject|handler|listener|animate\\w*|set|iframe|object|embed|audio|video");
const FORMAT_ELEMENTS = element("style|marker|filter|mask|image");
const GRADIENTS = element("(?:linear|radial)Gradient");

// Addresses and imports in a style or an attribute that lead out of the file.
const outside = (style) => [
  ...(/@import/i.test(style) ? ["@import"] : []),
  ...[...style.matchAll(/\burl\(\s*["']?\s*([^"')\s]*)/gi)].filter(([, target]) => !target.startsWith("#")).map(([, target]) => `the address ${target}`),
];

function lintTag(tag) {
  const name = tag.match(/^<([\w:-]+)/)?.[1] ?? tag;
  const attributes = [...tag.slice(name.length + 1).matchAll(/([^\s="'/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].toLowerCase(), decode(m[2] ?? m[3]).trim()]);
  const active = attributes.flatMap(([, value]) => outside(value));
  const format = [];
  if (ACTIVE_ELEMENTS.test(tag)) active.push(`the element ${name}`);
  if (FORMAT_ELEMENTS.test(tag)) format.push(`the element ${name}`);
  for (const [attribute, value] of attributes) {
    if (/^on/.test(attribute)) active.push(`the event handler ${attribute}`);
    if (/(^|:)href$/.test(attribute) && !value.startsWith("#") && !/^data:image\/(png|jpeg|webp|gif)/i.test(value)) active.push(`the link ${value}`);
    if (["class", "style"].includes(attribute)) format.push(`the attribute ${attribute}`);
  }
  if (GRADIENTS.test(tag) && !attributes.some(([a, v]) => a === "gradientunits" && v === "userSpaceOnUse")) format.push('a gradient without gradientUnits="userSpaceOnUse"');
  return { active, format };
}

// Finds what a graphic must not contain. Active content could do or load something; the rest is handled badly by
// drawing programs or document tools.
export function lintGraphic(source) {
  // The first of the two that begins wins, so that neither can hide markup from this check.
  const text = source.replace(/<!--.*?-->|<!\[CDATA\[(.*?)\]\]>/gs, (_, data) => data ?? "");
  const tags = (text.match(TAG) ?? []).map(lintTag);
  const styles = [...text.matchAll(/<(?:[\w-]+:)?style\b[^>]*>(.*?)<\//gs)].map((m) => decode(m[1]));
  const active = [...tags.flatMap((t) => t.active), ...styles.flatMap(outside)];
  const format = tags.flatMap((t) => t.format);
  if (/<!ENTITY/i.test(text)) active.push("an entity");
  else if (/<!DOCTYPE/i.test(text)) format.push("a DOCTYPE");
  if (/<\?xml-stylesheet/i.test(text)) active.push("a linked style sheet");
  const finding = (code, detail) => (what) => ({ code, severity: "block", page: 1, text: what, detail });
  return [
    ...[...new Set(active)].map(finding("graphic-active", "A graphic must not run or load anything. Remove it, or export the drawing as plain SVG.")),
    ...[...new Set(format)].map(finding("graphic-format", "Drawing programs or document tools handle this badly. Use plain shapes, and attributes for colors and fonts.")),
  ];
}

// Puts the drawing into the page and reads what the tool has to know about it.
function importGraphic(source) {
  const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
  const error = parsed.querySelector("parsererror");
  if (error) return { error: error.querySelector("div")?.textContent.trim() ?? error.textContent.trim() };
  const root = parsed.documentElement;
  if (root.localName !== "svg" || root.namespaceURI !== "http://www.w3.org/2000/svg") return { error: 'The file must hold one svg element with xmlns="http://www.w3.org/2000/svg".' };
  const outside = [...parsed.childNodes].map((node) => (node === root ? "" : node.nodeType === 8 ? new XMLSerializer().serializeToString(node) : null)).filter((s) => s !== null);
  const at = outside.indexOf("");
  const centre = document.querySelector(".centre").shadowRoot;
  centre.append(document.importNode(root, true));
  const size = root.getAttribute("viewBox")?.trim().match(/^0[\s,]+0[\s,]+([\d.]+)[\s,]+([\d.]+)$/)?.slice(1).map(Number);
  if (size) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`:host > svg { display: block; width: ${size[0]}px; height: ${size[1]}px; }`);
    centre.adoptedStyleSheets = [sheet];
  }
  const attribute = (name) => root.getAttribute(name) ?? "";
  const language = attribute("lang") || attribute("xml:lang");
  document.documentElement.lang = language;
  return { size, language, placements: attribute("data-placements").split(/\s+/).filter(Boolean), form: attribute("data-form"), world: attribute("data-world"), before: outside.slice(0, at), after: outside.slice(at + 1) };
}

export async function openGraphic(browser, kit, source) {
  const surface = kit.worlds[kit.defaultWorld].graphic.surface;
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Graphic</title>
<style>
${fontFaces(kit)}
html, body { margin: 0; }
.frame, .centre { overflow: hidden; width: 100vw; height: 100vh; background: ${surface}; }
/* Without this the browser rounds the width of every letter to whole pixels, and lines end elsewhere than in a PDF. */
.centre { position: relative; contain: strict; text-rendering: geometricPrecision; }
</style></head>
<body><section class="frame" data-page="1"><div class="centre"><template shadowrootmode="open"></template></div></section></body></html>`;
  const findings = [];
  const onBlocked = (url) => findings.push(blockedResource(url, 1, "A graphic must not load anything."));
  const { page, context } = await openIsolated(browser, { html, files: fontFiles(kit), viewport: { width: 1200, height: 800 }, onBlocked });
  const cdp = await context.newCDPSession(page);
  const session = { browser, page, cdp, findings, pageCount: 1, close: () => context.close() };

  const invalid = (text, detail) => findings.push({ code: "graphic-invalid", severity: "block", page: 1, text, detail });
  const read = await page.evaluate(importGraphic, source);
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
  if (findings.length) return { ...session, broken: true };

  const [width, height] = read.size;
  await page.setViewportSize({ width: Math.ceil(width), height: Math.ceil(height) });
  const { placements, form, language, before, after } = read;
  return { ...session, size: { width, height }, world, placements, form, language, around: { before, after } };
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
  await page.evaluate(setHeader, kit.graphics.header?.svg);
  const findings = await page.evaluate(setColors, { colors, font: cssName(kit.graphics.font), rtl: direction(language) === "rtl" });

  const names = await page.evaluate(() => [...new Set([...globalThis.ccVisuals.graphic().querySelectorAll("[data-icon]")].map((el) => el.dataset.icon))]);
  const icons = {};
  for (const name of names) {
    const icon = readIcon(kit, name);
    const active = icon && lintGraphic(icon).find((f) => f.code === "graphic-active");
    if (!icon) findings.push(iconMissing(name, 1));
    else if (active) findings.push({ ...active, detail: `This is in the kit's icon "${name}". ${active.detail}` });
    else icons[name] = icon;
  }
  findings.push(...(await page.evaluate(setIcons, { icons, colors })));

  const fallbacks = await findFallbacks(session, kit, await page.evaluate(lettersInUse, language));
  const texts = await page.evaluate(setTexts, { fallbacks, lang: language });
  findings.push(...texts.findings);
  const source = `${[...around.before, texts.source, ...around.after].join("\n")}\n`;
  return { source, findings: findings.map((f) => ({ severity: "block", page: 1, ...f })) };
}
