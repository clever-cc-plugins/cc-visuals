import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { isInside } from "./kit.mjs";
import { cssString } from "./tokens.mjs";

export const WIDTH = 1080;
export const HEIGHT = 1350;
const IMAGES = new Set([".svg", ".png", ".jpg", ".jpeg", ".webp"]);

const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const fontPaths = (kit) => kit.fonts.flatMap((font, i) => (font.installed ? [] : [{ font, path: `/font/${i}${extname(font.file)}` }]));

export const fontFiles = (kit) => new Map(fontPaths(kit).map(({ font, path }) => [path, font.file]));

// Installed fonts need no rule: they are used by their name.
export const fontFaces = (kit) =>
  fontPaths(kit)
    .map(({ font: f, path }) => `@font-face { font-family: ${cssString(f.family)}; src: url("${path}"); font-weight: ${f.weight}; font-style: ${f.style}; font-display: block; }`)
    .join("\n");

// Paths the page may load, mapped to files on disk. Nothing else is ever served.
function collectFiles(kit, piece) {
  const files = fontFiles(kit);
  for (const [name, logo] of Object.entries(kit.logos)) files.set(`/logo/${name}${extname(logo.file)}`, logo.file);
  const assets = join(piece.dir, "assets");
  if (existsSync(assets)) {
    const root = realpathSync(piece.dir);
    for (const path of readdirSync(assets, { recursive: true })) {
      const file = join(assets, path);
      if (IMAGES.has(extname(path).toLowerCase()) && isInside(root, realpathSync(file))) files.set(`/assets/${path.split(sep).join("/")}`, file);
    }
  }
  return files;
}

// The source of an icon of the kit, or null.
export function readIcon(kit, name) {
  const file = /^[\w-]+$/.test(name) && kit.iconsDir ? join(kit.iconsDir, `${name}.svg`) : null;
  return file && existsSync(file) && isInside(kit.root, realpathSync(file)) ? readFileSync(file, "utf8") : null;
}

export const iconMissing = (name, page) => ({ code: "icon-missing", severity: "block", page, text: name, detail: `The kit has no icon "${name}" inside the project.` });

function inlineIcons(html, kit, page, findings) {
  return html.replace(/<i\b([^>]*?)\sdata-icon="([^"]*)"([^>]*)>\s*<\/i>/g, (_, before, name, after) => {
    const icon = readIcon(kit, name);
    if (!icon) {
      findings.push(iconMissing(name, page));
      return "";
    }
    const svg = icon.match(/<svg\b([^>]*)>(.*)<\/svg>/s);
    const attributes = svg[1].replace(/\s(?:class|style|id|xmlns)="[^"]*"/g, "");
    return `<svg aria-hidden="true" data-icon="${name}"${attributes}${before}${after}>${svg[2]}</svg>`;
  });
}

function pageNumber(piece, i) {
  if (piece.pages.length > 1) return `${i + 1}/${piece.pages.length}`;
  return piece.series ? `${piece.series.part}/${piece.series.of}` : "";
}

export function direction(language) {
  const locale = new Intl.Locale(language);
  return (locale.getTextInfo?.() ?? locale.textInfo).direction; // Node 22 only has the property.
}

export function compose(kit, piece) {
  const findings = [];
  const files = collectFiles(kit, piece);

  const frames = [...new Set(piece.pages.map((p) => p.frame))].map((id) => `@scope (.frame-${id}) {\n${kit.frames[id].css}\n}`);

  const pages = piece.pages.map((page, i) => {
    const frame = kit.frames[page.frame];
    const roles = Object.entries(kit.worlds[piece.world][frame.role]).map(([role, value]) => `--role-${role}: ${value};`);
    const centre = `<figure aria-label="${escapeHtml(page.alt)}"><div class="centre"><template shadowrootmode="open">${inlineIcons(page.centreHtml, kit, i + 1, findings)}</template></div></figure>`;
    const slots = { kicker: escapeHtml(page.kicker), title: escapeHtml(page.title), source: escapeHtml(page.source), page: pageNumber(piece, i), centre };
    const html = frame.html
      .replace(/<[a-z][a-z0-9]*\b[^>]*\bdata-slot="(\w+)"[^>]*>/g, (tag, slot) => tag + slots[slot])
      .replace(/<img\b([^>]*)\bdata-logo="([^"]*)"/g, (_, before, wanted) => {
        const replaced = kit.worldLogos[piece.world][frame.role];
        const name = Object.hasOwn(replaced, wanted) ? replaced[wanted] : wanted;
        const logo = kit.logos[name];
        return `<img${before}data-logo="${name}" src="/logo/${name}${extname(logo.file)}" alt="${escapeHtml(logo.alt)}"`;
      });
    return `<section class="frame frame-${page.frame}" data-page="${i + 1}" style="${roles.join(" ")}">${html}</section>`;
  });

  const html = `<!doctype html>
<html lang="${escapeHtml(piece.language)}" dir="${direction(piece.language)}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(piece.documentTitle ?? piece.pages[0].title)}</title>
<style>
${fontFaces(kit)}
:root { ${kit.tokensCss} }
html, body { margin: 0; }
.frame { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; break-after: page; }
.frame:last-child { break-after: auto; }
figure, .centre { margin: 0; width: 100%; height: 100%; }
.centre { position: relative; contain: strict; overflow: hidden; }
${frames.join("\n")}
</style>
</head>
<body>${pages.join("\n")}</body>
</html>`;
  return { html, files, findings };
}
