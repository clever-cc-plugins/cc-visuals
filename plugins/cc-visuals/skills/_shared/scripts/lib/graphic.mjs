// One graphic: an SVG file that is source and result at once.

import { createHash } from "node:crypto";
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
  ...active.map(finding("graphic-active", "A graphic must not run or load anything. Remove it, or export the drawing as plain SVG without editing data for the program.")),
  ...format.map(finding("graphic-format", "Drawing programs or document tools handle this badly. Use plain shapes, and attributes for colors and fonts.")),
];

// Finds what a graphic must not contain. Active content could do or load something; the rest is handled badly by
// drawing programs or document tools. `page` is any page opened with openIsolated.
export async function lintGraphic(page, source) {
  return lintFindings(await page.evaluate((text) => globalThis.ccVisuals.lint(text), source));
}

// Puts the drawing into the page and reads what the tool has to know about it. `kept` is the record of a file that
// somebody edited: programs drop attributes they do not know and choose their own viewBox.
function importGraphic({ source, kept }) {
  const lint = globalThis.ccVisuals.lint(source);
  if (lint.active.length) return { lint };
  const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
  const error = parsed.querySelector("parsererror");
  if (error) return { lint, error: error.querySelector("div")?.textContent.trim() ?? error.textContent.trim() };
  const root = parsed.documentElement;
  if (root.localName !== "svg" || root.namespaceURI !== "http://www.w3.org/2000/svg") return { lint, error: 'The file must hold one svg element with xmlns="http://www.w3.org/2000/svg".' };
  if (kept) {
    for (const [name, value] of Object.entries(kept.attributes)) if (value && !root.hasAttribute(name)) root.setAttribute(name, value);
    for (const name of ["desc", "title"]) {
      if (root.querySelector(`:scope > ${name}`)?.textContent.trim() || !kept[name]) continue;
      root.querySelector(`:scope > ${name}`)?.remove();
      const element = parsed.createElementNS(root.namespaceURI, name);
      element.textContent = kept[name];
      root.prepend(element);
    }
  }
  const outside = [...parsed.childNodes].map((node) => (node === root ? "" : node.nodeType === 8 ? new XMLSerializer().serializeToString(node) : null)).filter((s) => s !== null);
  const at = outside.indexOf("");
  const centre = document.querySelector(".centre").shadowRoot;
  centre.append(document.importNode(root, true));
  const strict = root.getAttribute("viewBox")?.trim().match(/^0[\s,]+0[\s,]+([\d.]+)[\s,]+([\d.]+)$/)?.slice(1).map(Number);
  const free = root.getAttribute("viewBox")?.trim().split(/[\s,]+/).slice(2).map(Number) ?? ["width", "height"].map((name) => parseFloat(root.getAttribute(name)));
  const isSize = (numbers) => numbers?.length === 2 && numbers.every((n) => n > 0 && n < Infinity);
  const size = (isSize(strict) ? strict : undefined) ?? (kept && isSize(free) ? free : undefined);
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

// With the `record` of an edited file, what a program dropped comes from there.
export async function openGraphic(browser, kit, source, record) {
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
  const kept = record && {
    title: record.title,
    desc: record.alt,
    attributes: { lang: record.language, "data-placements": record.placements.join(" "), "data-form": record.form, "data-kicker": record.kicker, "data-world": record.world === kit.defaultWorld ? "" : record.world },
  };
  const read = await page.evaluate(importGraphic, { source, kept });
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

export const cssName = (family) => (/^[a-z][\w-]*( [a-z][\w-]*)*$/i.test(family) ? family : cssString(family).replace(/^"(.*)"$/, "'$1'"));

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

const fingerprint = (look) => createHash("sha256").update(JSON.stringify(look)).digest("hex").slice(0, 16);

// What the elements the tool helps with look like now, as [id, description]. Colors as they are drawn, places in units
// of the drawing. A text lists all its colors, and its lines as they are seen. `matrix` is where its coordinates start.
// `look` stands for everything else the tool would write again: every part of an icon, a gradient or a text with
// several parts. `header` is the same for the header, without the words in it.
export async function describeDrawing({ page }) {
  const { elements, header } = await page.evaluate(() => {
    const { graphic, helped } = globalThis.ccVisuals;
    const svg = graphic();
    const origin = svg.getBoundingClientRect();
    const round = (n, digits = 10) => Math.round(n * digits) / digits || 0;
    const toRoot = svg.getScreenCTM().inverse();
    const unique = (list) => [...new Set(list)].join(" ");
    const STYLE = ["display", "visibility", "opacity", "fill", "fillOpacity", "fillRule", "stroke", "strokeOpacity", "strokeWidth", "strokeDasharray", "strokeLinecap", "strokeLinejoin", "filter", "mask", "clipPath"];
    const LETTERS = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "textAnchor"];
    const styleOf = (el, names = STYLE) => names.map((name) => getComputedStyle(el)[name]);
    // Paint and place of one element. Five points along a line also show when it was turned or flipped in its place.
    const lookOf = (el) => {
      if (el.localName === "text") return [...styleOf(el, [...STYLE, ...LETTERS]), el.getAttribute("x"), el.getAttribute("y"), el.getAttribute("transform")];
      if (!(el instanceof SVGGeometryElement)) return styleOf(el);
      const matrix = toRoot.multiply(el.getScreenCTM());
      const length = el.getTotalLength();
      const points = [0, 0.2, 0.45, 0.7, 1].map((share) => el.getPointAtLength(length * share).matrixTransform(matrix));
      return [...styleOf(el), Math.hypot(matrix.a, matrix.b).toFixed(3), ...points.flatMap(({ x, y }) => [round(x), round(y)])];
    };
    const partsOf = (el) => [...el.querySelectorAll("*")].filter((part) => part instanceof SVGGraphicsElement && !part.closest("text")?.contains(part.parentNode)).map(lookOf);

    const group = svg.querySelector("[data-header]");
    const elements = helped().map((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      const box = [x - origin.x, y - origin.y, width, height].map((n) => round(n));
      const paints = (els, property) => unique(els.map((e) => getComputedStyle(e)[property].replaceAll(" ", "")));
      if (/gradient$/i.test(el.localName)) return [el.id, { text: "", fill: paints([...el.children], "stopColor"), stroke: "none", box, look: [...el.children].map((stop) => styleOf(stop, ["stopColor", "stopOpacity"])) }];
      const isText = el.localName === "text";
      const isIcon = el.hasAttribute("data-icon");
      const drawn = isIcon ? [el.querySelector("path, circle, ellipse, rect, line, polyline, polygon") ?? el] : [el];
      const lines = [];
      const runs = [];
      if (isText) {
        const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let last;
        while (words.nextNode()) {
          const { data, parentElement: parent } = words.currentNode;
          if (!data.trim() || !parent.getNumberOfChars()) {
            if (lines.length) lines[lines.length - 1] += data;
            continue;
          }
          const start = parent.getStartPositionOfChar(0).matrixTransform(parent.getScreenCTM());
          const at = start.y;
          runs.push([...styleOf(parent, ["fill", "stroke"]), Math.round(start.x - origin.x), Math.round(start.y - origin.y)]);
          if (lines.length && Math.abs(at - last) < 0.5) lines[lines.length - 1] += data;
          else lines.push(data);
          last = at;
          if (parent !== el) drawn.push(parent);
        }
      }
      const { a, b, c, d, e, f } = toRoot.multiply((isIcon ? el.parentNode : el).getScreenCTM());
      const matrix = [a, b, c, d, e, f].map((n) => round(n, 1000)).join(" ");
      return [
        el.id,
        {
          text: lines.map((line) => line.replace(/\s+/g, " ").trim()).join("\n"),
          fill: paints(drawn, "fill"),
          stroke: paints(drawn, "stroke"),
          box,
          ...((isText || isIcon) && matrix !== "1 0 0 1 0 0" && { matrix }),
          ...(isIcon && { look: partsOf(el) }),
          ...(runs.length > 1 && { look: runs }),
        },
      ];
    });
    return { elements, header: group && partsOf(group) };
  });
  const paint = (value) => {
    const parsed = parseColor(value);
    if (!parsed) return value;
    const { colorSpace, components, alpha = 1 } = parsed;
    return `${toHex(colorSpace, components)}${alpha < 1 ? `/${alpha}` : ""}`;
  };
  const colors = (values) => values.split(" ").map(paint).join(" ");
  return {
    elements: elements.map(([id, { look, ...e }]) => [id, { ...e, fill: colors(e.fill), stroke: colors(e.stroke), ...(look && { look: fingerprint(look) }) }]),
    ...(header && { header: fingerprint(header) }),
  };
}

// The font the whole drawing asks for.
export const rootFont = ({ page }) => page.evaluate(() => globalThis.ccVisuals.familyOf({ attributes: {} }, globalThis.ccVisuals.graphic()));

// The part of a record that says what the tool wrote.
export async function recordDrawing(session) {
  const { elements, header } = await describeDrawing(session);
  return { font: await rootFont(session), ...(header && { header }), elements: Object.fromEntries(elements.filter(([id]) => id)) };
}
