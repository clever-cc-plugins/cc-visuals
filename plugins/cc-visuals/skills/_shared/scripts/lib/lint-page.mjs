// Checks the source of a website page: every address, also those the browser has not asked for, and whether colors,
// fonts and sizes come from the theme. The browser reads HTML, SVG and CSS in an empty page where nothing loads or runs.

import { ORIGIN } from "./session.mjs";
import { addressesIn, foreignIn, functionsIn, keepShorthands, kindsOf, propertyOf, readValue, shorthandsOfBrowser, variablesIn } from "./css-values.mjs";
import { onNetwork, outsidePackage, pageFiles } from "./page-files.mjs";
import { themeOf } from "./page-session.mjs";
import { CSS, HTML, SVG } from "./page-source.mjs";
import { installPageTools } from "./page-tools.mjs";
import { themeVariables } from "./theme.mjs";

const finding = (code, text, detail) => ({ code, severity: "block", page: 1, text, detail });
// More than anybody writes for one page. What lies above is refused, or reading it could take minutes.
const MOST_FILES = 500;
const MOST_TEXT = 5_000_000;

// Colors for print and for a high contrast that the visitor has set up are not those of the look.
// Of a list with commas, every part has to be for them.
const isAside = (media) => media.split(",").every((query) => /^\s*(only\s+)?print(\s+and\s|\s*$)/i.test(query) || (/\(\s*forced-colors\s*(:\s*active\s*)?\)/i.test(query) && !/\b(not|or)\b/i.test(query)));

// Reads style sheets in the page of the reader. `rules` are { selector, media, declarations }, where each declaration is
// [name, value] and `media` lists the conditions around the rule. `imports` are { href, media }.
function readStyles(texts) {
  const parsed = new DOMParser().parseFromString("", "text/html"); // In such a document a style sheet loads nothing.
  // The result of a function counts like the value of a variable, where the function is used.
  const readFunction = (rule, media, rules) => {
    const name = `${rule.name.toLowerCase()}()`;
    const declarations = rule.getParameters().map((parameter) => [parameter.name, parameter.defaultValue ?? ""]);
    const open = [...rule.cssRules];
    while (open.length) {
      const part = open.pop();
      if (part.cssRules) open.push(...part.cssRules);
      if (!part.style) continue;
      if (part.style.result) declarations.push([name, part.style.result]);
      const probe = parsed.createElement("i"); // The browser does not list the names of variables in a function, but here it does.
      probe.style.cssText = part.style.cssText;
      declarations.push(...[...probe.style].map((own) => [own, probe.style.getPropertyValue(own)]));
    }
    rules.push({ selector: `@function ${rule.name}`, media, declarations });
  };
  return texts.map((text) => {
    const style = parsed.head.appendChild(parsed.createElement("style"));
    style.textContent = text;
    const [rules, imports, unread] = [[], [], []];
    const open = [{ list: style.sheet.cssRules, selector: "", media: [] }];
    const readRule = (rule, outer, around) => {
      if (globalThis.CSSFunctionRule && rule instanceof CSSFunctionRule) {
        readFunction(rule, around, rules);
        return;
      }
      if (rule instanceof CSSImportRule) imports.push({ href: rule.href, media: [...around, rule.media.mediaText] });
      if (rule instanceof CSSPropertyRule) rules.push({ selector: `@property ${rule.name}`, media: around, declarations: [[rule.name, rule.initialValue ?? ""]] });
      const media = rule instanceof CSSPageRule ? [...around, "print"] : rule.media ? [...around, rule.media.mediaText] : around;
      const selector = rule.selectorText ?? (rule instanceof CSSFontFaceRule ? "@font-face" : rule.keyText ?? outer);
      if (rule.style) rules.push({ selector: selector.slice(0, 80), media, declarations: [...rule.style].filter(Boolean).map((name) => [name, rule.style.getPropertyValue(name)]) });
      if (rule.cssRules?.length) open.push({ list: rule.cssRules, selector, media });
    };
    while (open.length) {
      const { list, selector: outer, media: around } = open.pop();
      for (const rule of list) {
        try {
          readRule(rule, outer, around);
        } catch {
          unread.push(rule.cssText.slice(0, 80)); // A kind of rule that is newer than this check. The others still count.
        }
      }
    }
    style.remove();
    return { rules, imports, unread };
  });
}

// Reads one HTML or SVG file. `addresses` are { value, how, element, set, media }, `values` declarations of attributes, `styles`
// the style sheets inside as { text, media }, `inline` those of style attributes.
function readMarkup({ text, type }) {
  const { describe, freeNames } = globalThis.ccVisuals;
  const parsed = new DOMParser().parseFromString(text, type);
  freeNames(parsed, { ids: true });
  const isPage = type === "text/html";
  const answer = { addresses: [], values: [], styles: [], inline: [], charset: false, fits: false, words: "" };
  const LOADS = /(^|\s)([\w-]*icon[\w-]*|stylesheet|preload|modulepreload|prefetch|prerender|preconnect|dns-prefetch|manifest|compression-dictionary|[\w-]*startup-image)(\s|$)/i;
  const PAINT = /^(fill|stroke|color|stop-color|flood-color|lighting-color|font-family|font-size|font)$/;
  const ACTIVE = /^(script|iframe|frame|object|embed)$/; // These are findings of the opening, whatever they load.
  for (const el of parsed.querySelectorAll("*")) {
    const name = el.localName;
    if (ACTIVE.test(name)) continue;
    const media = el.getAttribute("media") ?? "";
    const at = (value, how, set = false) => answer.addresses.push({ value, how, set, media, element: describe(el) });
    const isDrawing = el.namespaceURI === "http://www.w3.org/2000/svg";
    if (name === "style") answer.styles.push({ text: el.textContent, media });
    for (const attribute of el.attributes) {
      const [key, value] = [attribute.localName.toLowerCase(), attribute.value];
      if (key === "style") answer.inline.push({ text: value, element: describe(el) });
      else if (key === "srcset" || key === "imagesrcset") at(value, key, true);
      else if (/^(src|poster|background)$/.test(key)) at(value, key);
      else if (key === "ping" || key === "attributionsrc") for (const part of value.trim().split(/\s+/)) at(part, key);
      else if (key === "href" && (isDrawing ? name !== "a" : name === "link" && LOADS.test(el.getAttribute("rel") ?? ""))) at(value, name === "link" ? el.getAttribute("rel") : key);
      else if (isDrawing ? PAINT.test(key) && !el.closest("mask, clipPath") : key === "bgcolor" || name === "font") answer.values.push({ property: key === "bgcolor" ? "color" : key === "face" ? "font-family" : key === "size" ? "font-size" : key, value, element: describe(el) });
      else if (isDrawing && /url\s*\(/i.test(value)) answer.values.push({ property: "", value, element: describe(el) });
    }
  }
  if (isPage) {
    // A browser looks for the encoding only in the beginning of a file.
    const start = new DOMParser().parseFromString(new TextDecoder().decode(new TextEncoder().encode(text).slice(0, 1024)), type);
    answer.charset = [...start.querySelectorAll("meta")].some((meta) => /^\s*utf-?8\s*$/i.test(meta.getAttribute("charset") ?? "") || (/^\s*content-type\s*$/i.test(meta.getAttribute("http-equiv") ?? "") && /charset\s*=\s*["']?utf-?8/i.test(meta.getAttribute("content") ?? "")));
    answer.fits = [...parsed.querySelectorAll("meta")].some((meta) => /^\s*viewport\s*$/i.test(meta.getAttribute("name") ?? "") && /(^|[\s,;])width\s*=\s*device-width/i.test(meta.getAttribute("content") ?? ""));
    const attributes = [...parsed.querySelectorAll("[alt], [title], [placeholder], [aria-label], meta[content]")].flatMap((el) => ["alt", "title", "placeholder", "aria-label", "content"].map((key) => el.getAttribute(key) ?? ""));
    for (const el of parsed.querySelectorAll("script, style")) el.remove();
    answer.words = [parsed.documentElement.textContent, ...attributes].join("\n").replace(/\s+/g, " ");
  }
  return answer;
}

// The addresses of a set of pictures, as the HTML standard splits it: each ends at a space or at a comma behind it.
export function addressesOfSet(text) {
  const addresses = [];
  const [start, end] = [/[^\s,]/g, /\s|$/g];
  for (let i = 0; ; ) {
    start.lastIndex = i;
    const first = start.exec(text);
    if (!first) return addresses;
    end.lastIndex = first.index;
    i = end.exec(text).index;
    const address = text.slice(first.index, i);
    const endsSet = address.endsWith(",");
    addresses.push(endsSet ? address.replace(/,{1,1000}$/, "") : address);
    if (endsSet) continue;
    const comma = text.indexOf(",", i);
    if (comma < 0) return addresses;
    i = comma + 1;
  }
}

// Reads the page and every style sheet and drawing it names. `styles` have the rules with the file they stand in,
// `attributes` the values of attributes.
async function readAll(reader, { address, find }) {
  const [findings, styles, attributes] = [[], [], []];
  const waiting = [{ url: new URL(address), exempt: false }]; // Grows while it is read.
  const known = new Map([[waiting[0].url.pathname, false]]); // Whether all that names a file is for print alone.
  const facts = { hasTheme: false, page: null };
  let length = 0;
  const shorthands = await reader.evaluate(shorthandsOfBrowser);

  const follow = (value, base, how, element, exempt = false) => {
    const trimmed = value.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const url = URL.parse(trimmed, base);
    const place = `${how}${element ? ` of ${element}` : ""}`;
    if (!url) return void findings.push(finding("file-missing", trimmed.slice(0, 120), `This is not a valid address (${place}).`));
    if (["data:", "blob:"].includes(url.protocol)) return void findings.push(finding("data-address", `${trimmed.slice(0, 60)}${trimmed.length > 60 ? "…" : ""}`, `Pictures, fonts and styles cannot stand in an address (${place}). Save it as a file in the package and use its path.`));
    if (url.protocol === "file:") return void findings.push(outsidePackage(url.href));
    if (url.protocol === "about:") return;
    if (url.origin !== ORIGIN) return void findings.push(onNetwork(url));
    if (known.has(url.pathname) && (exempt || !known.get(url.pathname))) return;
    waiting.push({ url, exempt });
    known.set(url.pathname, exempt);
  };

  for (const [i, { url, exempt: isFileExempt }] of waiting.entries()) {
    if (i > MOST_FILES) {
      findings.push(finding("page-unchecked", "files", `The page names more than ${MOST_FILES} files, so the others were not looked for. Split it into several pages.`));
      break;
    }
    const { name, problems, isTheme, contentType, body } = find(url);
    findings.push(...problems);
    facts.hasTheme ||= Boolean(isTheme);
    if (isTheme || !body) continue;
    if ([HTML, SVG, CSS].includes(contentType) && (length += body.length) > MOST_TEXT) {
      findings.push(finding("page-unchecked", name, `The page and its style sheets and drawings have more than ${MOST_TEXT / 1e6} MB of text up to this file, too much to check. Make them smaller, for example by saving drawings as pictures.`));
      break;
    }
    const base = `${ORIGIN}${url.pathname}`;
    const isStart = !facts.page;
    const sheets = [];
    if (contentType === CSS) sheets.push({ text: new TextDecoder().decode(body), name });
    else if (contentType === SVG || (contentType === HTML && isStart)) {
      const read = await reader.evaluate(readMarkup, { text: new TextDecoder().decode(body), type: contentType.split(";")[0] });
      if (isStart) facts.page = read;
      const at = isStart ? "" : `${name}: `;
      for (const { value, how, element, set, media } of read.addresses) for (const part of set ? addressesOfSet(value) : [value]) follow(part, base, how, `${at}${element}`, isAside(media));
      for (const { property, value, element } of read.values) {
        const parts = readValue(value);
        for (const part of addressesIn(parts)) follow(part, base, property || "an attribute", `${at}${element}`);
        if (isStart) attributes.push({ property, parts, where: element });
      }
      sheets.push(...read.styles.map(({ text, media }) => ({ text, name, exempt: isAside(media) })), ...read.inline.map(({ text, element }) => ({ text: `x{${text.replace(/[{}]/g, " ")}}`, name, element })));
    }
    if (!sheets.length) continue;
    const sheetsRead = await reader.evaluate(readStyles, sheets.map(({ text }) => keepShorthands(text, shorthands)));
    for (const [i, { rules, imports, unread }] of sheetsRead.entries()) {
      for (const rule of unread) findings.push(finding("page-unchecked", name, `The check cannot read this rule: ${rule}. Take it out, or look at its colors, sizes and addresses yourself.`));
      const isExempt = (media) => isFileExempt || Boolean(sheets[i].exempt) || media.some(isAside);
      for (const { href, media } of imports) follow(href, base, "@import", name, isExempt(media));
      for (const { selector, media, declarations } of rules) {
        const exempt = isExempt(media);
        const where = sheets[i].element ?? `${selector} in ${name}`;
        const own = declarations.map(([property, value]) => ({ property: propertyOf(property), parts: readValue(value), where, exempt, isFont: selector === "@font-face" }));
        for (const { property, parts } of own) for (const part of addressesIn(parts)) follow(part, base, property, where);
        if (contentType !== SVG) styles.push(...own); // The colors of a drawing are its own, like those of a photograph.
      }
    }
  }
  return { findings, declarations: [...styles, ...attributes], ...facts };
}

const REPAIRS = {
  color: "Write a role such as var(--color-text), or a color of the palette for shapes.",
  size: "Write a type size of the theme, var(--size-…), or a size in em.",
  family: "Write var(--font-…). The theme names the replacement fonts as well.",
  radius: "Write a corner of the theme, var(--radius-…), or 0 or 50%.",
  shadow: "Write a shadow of the theme, var(--shadow-…), or leave it out.",
};
const WHAT = { color: "color", size: "type size", family: "font", radius: "corner", shadow: "shadow" };

// Variables of the theme that begin like `name`, to choose the right one from.
function similar(name, known) {
  const group = name.split("-").slice(0, 3).join("-");
  const names = known.filter((other) => other.startsWith(`${group}-`));
  return names.length ? `The theme has ${names.slice(0, 15).join(", ")}${names.length > 15 ? " and others" : ""}.` : `The theme has variables that begin with ${[...new Set(known.map((other) => `--${other.split("-")[2]}-`))].join(", ")}.`;
}

// Declarations that do not take their value from the theme. A variable that the page sets itself counts where it is used,
// because only there it becomes a color or a size.
async function valueFindings(reader, declarations, system) {
  const known = themeVariables(system);
  const own = new Map();
  for (const declaration of declarations) if (declaration.property.startsWith("--")) own.set(declaration.property, own.get(declaration.property) ?? []).get(declaration.property).push(declaration);
  const [findings, candidates, used] = [[], [], new Set()];
  const followed = new Set();
  const judge = ({ parts, where, exempt, property }, kinds) => {
    if (exempt) return;
    for (const kind of kinds) for (const { text, word, isFallback } of foreignIn(kind, parts)) candidates.push({ kind, text, word, isFallback, property, where });
    for (const name of [...variablesIn(parts), ...functionsIn(parts)])
      for (const kind of kinds) {
        if (followed.has(`${kind} ${name}`)) continue;
        followed.add(`${kind} ${name}`);
        for (const declaration of own.get(name) ?? []) waiting.push([declaration, [kind]]);
      }
  };
  const waiting = [];
  const missing = new Set();
  for (const declaration of declarations) {
    if (declaration.isFont) {
      if (declaration.property === "font-family") findings.push(finding("font-foreign", `@font-face ${declaration.parts.map((part) => part.value).join(" ")}`, "Fonts come from the design system. Add this one there, or take the rule out and use var(--font-…)."));
      continue;
    }
    for (const name of variablesIn(declaration.parts)) {
      used.add(name);
      if (known.includes(name) || own.has(name) || missing.has(name)) continue;
      missing.add(name);
      findings.push(finding("role-missing", name, `The theme has no such variable, and the page does not set it (${declaration.property} of ${declaration.where}). ${similar(name, known)}`));
    }
    if (declaration.property.startsWith("--_")) findings.push(finding("role-missing", declaration.property, `Names that begin with --_ belong to the theme file alone (${declaration.where}). Give your own variable another name.`));
    else judge(declaration, declaration.property.startsWith("--") ? [] : kindsOf(declaration.property));
  }
  while (waiting.length) judge(...waiting.pop());
  // A variable of the theme with another value would change every place that uses it, also where nothing looks wrong.
  for (const [name, list] of own) if (known.includes(name)) for (const declaration of list) if (!declaration.exempt && !variablesIn(declaration.parts).length && !/^(inherit|initial|unset)$/.test(declaration.parts[0]?.value)) candidates.push({ kind: name.startsWith("--color") ? "color" : "size", text: declaration.parts.map(({ value, unit = "" }) => `${value}${unit}`).join(" "), property: name, where: declaration.where, sets: true });
  const words = [...new Set(candidates.filter(({ word }) => word).map(({ text }) => text.toLowerCase()))];
  const colors = new Set(await reader.evaluate((list) => list.filter((word) => CSS.supports("color", word)), words));
  for (const { kind, text, word, isFallback, property, where, sets } of candidates) {
    if (word && !colors.has(text.toLowerCase())) continue;
    if (sets) findings.push(finding("value-foreign", `${property}: ${text.slice(0, 60)}`, `The page gives a variable of the theme another value (${where}). Leave the variable as it is, or change the design system.`));
    else if (isFallback) findings.push(finding("value-foreign", `${property}: ${text.slice(0, 60)}`, `This ${WHAT[kind]} is the fallback of a variable (${where}). It can go: the theme sets its variables in every world and mode.`));
    else findings.push(finding("value-foreign", `${property}: ${text.slice(0, 60)}`, `This ${WHAT[kind]} does not come from the theme (${where}). ${REPAIRS[kind]}`));
  }
  return { findings, used: new Set([...used].filter((name) => known.includes(name))) };
}

// Words that stand in for a text. Single ones count only if they are in no living language.
const FILLER = /lorem[\s,.]{1,3}ipsum|dolor sit amet|\b(?:consectetur|adipiscing|adipisicing|eiusmod|incididunt)\b/i;

// `reader` is an empty page in which nothing loads. A `sheet` is not made for phones. `used` are the variables of the theme that the page uses.
export async function lintPage(reader, { file, packageDir, system, sheet = false }) {
  await reader.evaluate(installPageTools);
  const read = await readAll(reader, pageFiles({ file, packageDir, theme: themeOf(system) }));
  const { page, hasTheme, declarations } = read;
  if (!page) return { findings: read.findings, used: new Set() };
  const values = await valueFindings(reader, declarations, system);
  const findings = [...read.findings, ...values.findings];
  if (!page.charset) findings.push(finding("page-encoding", "<meta charset>", 'The page does not say in its first 1024 bytes that it is UTF-8, so a browser may guess wrong and spoil special characters. Write <meta charset="utf-8"> as the first element in <head>.'));
  if (!page.fits && !sheet) findings.push(finding("viewport-missing", '<meta name="viewport">', 'A phone shows this page as a small picture of the desktop page, which nobody can read. Write <meta name="viewport" content="width=device-width, initial-scale=1"> into <head>.'));
  if (!hasTheme) findings.push(finding("file-missing", "theme.css", 'The page does not load the theme, so its variables have no value. Add <link rel="stylesheet" href="…/theme.css"> before other styles.'));
  const filler = FILLER.exec(page.words);
  if (filler) findings.push(finding("filler-text", page.words.slice(Math.max(0, filler.index - 20), filler.index + 60).trim(), "This text only fills the space. Write what belongs there, or leave the part out."));
  const known = new Set();
  const unique = findings.filter(({ code, text, detail }) => !known.has(`${code} ${text} ${detail}`) && known.add(`${code} ${text} ${detail}`));
  return { findings: unique, used: values.used };
}
