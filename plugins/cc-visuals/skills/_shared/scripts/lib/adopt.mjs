// Compares an edited graphic with the record of what the tool wrote. What was edited is let go, the rest still follows
// the kit. Compared is what a reader sees, because programs write the same drawing in many ways.

import { cssName, describeDrawing, rootFont } from "./graphic.mjs";

const WEIGHTS = { thin: 100, hairline: 100, extralight: 200, ultralight: 200, light: 300, regular: 400, normal: 400, roman: 400, book: 400, medium: 500, semibold: 600, demibold: 600, bold: 700, extrabold: 800, ultrabold: 800, black: 900, heavy: 900 };
const plain = (name) => name.toLowerCase().replace(/[\s_-]/g, "");

// Programs name a font by its file: "FamilyName-BoldItalic". Returns the family, weight and style of the kit.
export function findFont(name, families) {
  const own = families.toSorted((a, b) => b.length - a.length).find((family) => plain(name).startsWith(plain(family)));
  if (!own) return null;
  const rest = plain(name).slice(plain(own).length);
  const upright = rest.replace(/(italic|oblique)$/, "");
  if (upright && !WEIGHTS[upright]) return null;
  return { family: own, name: cssName(own), weight: WEIGHTS[upright], italic: upright !== rest };
}

// Runs in the page. Lists the font names in use, or replaces them.
function fonts(found) {
  const { graphic, familyOf } = globalThis.ccVisuals;
  const svg = graphic();
  const elements = [svg, ...svg.querySelectorAll("*")].filter((el) => el.hasAttribute("font-family") || el.style?.fontFamily || (el.localName === "text" && getComputedStyle(el).fontFamily !== getComputedStyle(svg).fontFamily));
  const names = elements.map((el) => familyOf({ attributes: {} }, el));
  if (!found) return [...new Set(names)];
  elements.forEach((el, i) => {
    const font = found[names[i]];
    if (!font) return;
    const values = { "font-family": font.name, ...(font.weight && { "font-weight": String(font.weight) }), ...(font.italic && { "font-style": "italic" }) };
    for (const [property, value] of Object.entries(values)) {
      el.setAttribute(property, value);
      el.style.removeProperty(property);
    }
    // A style sheet in the file wins over attributes.
    if (familyOf({ attributes: {} }, el) !== font.family) for (const [property, value] of Object.entries(values)) el.style.setProperty(property, value);
    if (el.getAttribute("style") === "") el.removeAttribute("style");
  });
}

// Runs in the page. The tool writes the kit's font into the svg element again, so a font that somebody chose for the
// whole drawing is given to its texts.
function keepFont() {
  const svg = globalThis.ccVisuals.graphic();
  const { fontFamily } = getComputedStyle(svg);
  for (const el of svg.querySelectorAll("text")) if (getComputedStyle(el).fontFamily === fontFamily) el.setAttribute("font-family", fontFamily.replaceAll('"', "'"));
}

// Runs in the page. Lets go of elements by their place in helped(), and writes edited words of the header back.
function release({ indexes, words, header }) {
  const { graphic, helped, release: letGo } = globalThis.ccVisuals;
  const svg = graphic();
  const elements = helped();
  indexes.forEach((i) => letGo(elements[i]));
  if (words.title) svg.querySelector(":scope > title").textContent = words.title;
  if (words.kicker) svg.setAttribute("data-kicker", words.kicker);
  if (header) svg.querySelector("[data-header]")?.removeAttribute("data-header");
  return new XMLSerializer().serializeToString(svg);
}

export async function adoptEdits(session, kit, record) {
  const { page, size, around } = session;
  const names = await page.evaluate(fonts);
  const families = [...new Set(kit.fonts.map((f) => f.family))];
  const found = Object.fromEntries(names.filter((name) => !families.includes(name)).map((name) => [name, findFont(name, families)]).filter(([, font]) => font));
  if (Object.keys(found).length) await page.evaluate(fonts, found);

  if (record.font && (await rootFont(session)) !== record.font) await page.evaluate(keepFont);

  const sameScale = Math.abs(size.width - record.size[0]) < 0.01;
  const near = (a, b) => Math.abs(a - b) <= 1;
  const samePaint = (now, then) => now.fill === then.fill && now.stroke === then.stroke && now.matrix === then.matrix;
  const same = (now, then) => sameScale && samePaint(now, then) && now.look === then.look && now.text === then.text && now.box.every((n, i) => near(n, then.box[i]));
  // Other words in the same place: the block may have become wider in any direction its alignment allows.
  const reworded = (now, then) => {
    const [[x, y, width], [oldX, oldY, oldWidth]] = [now.box, then.box];
    return sameScale && samePaint(now, then) && now.text !== then.text && near(y, oldY) && (near(x, oldX) || near(x + width, oldX + oldWidth) || near(x + width / 2, oldX + oldWidth / 2));
  };

  const { elements, header: headerNow } = await describeDrawing(session);
  const seen = new Set();
  const words = {};
  const freed = [];
  let header = false;
  elements.forEach(([id, now], i) => {
    const then = seen.has(id) ? undefined : record.elements[id];
    seen.add(id);
    if (then && same(now, then)) return;
    const slot = then && id.match(/^header-(title|kicker)$/)?.[1];
    if (slot && now.text !== then.text) words[slot] = now.text.replaceAll("\n", " ");
    if (slot && reworded(now, then)) return;
    if (id.startsWith("header-")) header = true;
    freed.push([id, i]);
  });
  if (Object.keys(record.elements).some((id) => id.startsWith("header-") && !seen.has(id))) header = true;

  const ids = freed.map(([id]) => id);
  if (headerNow && headerNow !== record.header && !header) {
    header = true;
    ids.push("header");
  }

  const svg = await page.evaluate(release, { indexes: freed.map(([, i]) => i), words, header });
  return { source: `${[...around.before, svg, ...around.after].join("\n")}\n`, freed: ids, changed: ids.length > 0 || Object.keys(words).length > 0 };
}
