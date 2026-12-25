import { HEIGHT, WIDTH } from "./compose.mjs";
import { MIN_TYPE } from "./kit.mjs";

const MIN_TYPE_SMALL_SLOTS = 28;
const MAX_WORDS_BOLD = 50;
const MAX_ITEMS = 4;

// Computed colors that paint nothing, which means an alpha of 0. Plain black also ends in a zero, but has no alpha.
export const CLEAR = /^transparent$|^rgba\(.*,\s*0\)$|\/\s*0\)$/;

// Runs in the page. Reads the geometry of all texts and shapes; judging happens below.
function measure(clear) {
  const canvas = document.createElement("canvas").getContext("2d");
  const parentOf = (el) => el.parentElement ?? el.getRootNode().host ?? null;
  const box = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  const visible = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const isClear = (color) => clear.test(color);

  const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
  // The color an element stands on. The centre lies on the frame's surface.
  const backdrop = (el) => {
    for (let p = parentOf(el); p; p = parentOf(p)) {
      if (p.classList.contains("centre")) return rgb(getComputedStyle(p).getPropertyValue("--role-surface").trim());
      const { backgroundColor } = getComputedStyle(p);
      if (!isClear(backgroundColor)) return backgroundColor;
    }
    return "";
  };

  const scaleOf = (el) => {
    let scale = 1;
    for (let p = el; p; p = parentOf(p)) {
      const style = getComputedStyle(p);
      if (style.transform !== "none") {
        const m = new DOMMatrix(style.transform);
        scale *= Math.hypot(m.c, m.d);
      }
      if (style.scale !== "none") scale *= Number(style.scale.split(" ").at(-1));
    }
    return scale;
  };

  const blockOf = (el) => {
    let block = el;
    while (/^(inline|contents)$/.test(getComputedStyle(block).display) && parentOf(block)) block = parentOf(block);
    return block;
  };

  const { lang } = document.documentElement;
  const [wordParts, letters] = ["word", "grapheme"].map((granularity) => new Intl.Segmenter(lang, { granularity }));
  // Splits at spaces, and inside scripts that write without them by the browser's dictionary.
  const splitWords = (text) =>
    [...text.matchAll(/\S+/g)].flatMap(({ 0: run, index }) => {
      if (!/[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Thai}\p{sc=Laoo}\p{sc=Khmr}\p{sc=Mymr}]/u.test(run)) return [{ text: run, start: index }];
      const parts = [];
      for (const { segment, index: offset, isWordLike } of wordParts.segment(run)) {
        if (isWordLike || !parts.length) parts.push({ text: segment, start: index + offset });
        else parts.at(-1).text += segment; // Punctuation belongs to the word before it.
      }
      return parts;
    });

  // A word that breaks across lines becomes one piece per line. Only the first counts as a word.
  const splitLines = (node, { text, start }) => {
    const pieces = [];
    const range = document.createRange();
    for (const { segment, index } of letters.segment(text)) {
      range.setStart(node, start + index);
      range.setEnd(node, start + index + segment.length);
      const r = [...range.getClientRects()].at(-1); // The first letter after a hyphenation also has the hyphen's box.
      if (!r) continue;
      const piece = pieces.at(-1);
      if (piece && Math.abs(r.top - piece.top) < r.height / 2) {
        piece.text += segment;
        piece.left = Math.min(piece.left, r.left);
        piece.right = Math.max(piece.right, r.right);
      } else pieces.push({ text: segment, left: r.left, right: r.right, top: r.top, height: r.height, words: piece ? 0 : 1 });
    }
    return pieces;
  };

  // Words with the box of their visible letters, without the empty space the font reserves above and below.
  const wordsOf = (node) => {
    const el = node.parentElement;
    const style = getComputedStyle(el);
    canvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    return splitWords(node.data).flatMap((word) => splitLines(node, word)).map(({ text, ...r }) => {
      const m = canvas.measureText(style.textTransform === "uppercase" ? text.toLocaleUpperCase(lang) : text);
      const scale = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
      const baseline = r.top + m.fontBoundingBoxAscent * scale;
      return { words: r.words, left: r.left, right: r.right, top: baseline - m.actualBoundingBoxAscent * scale, bottom: baseline + m.actualBoundingBoxDescent * scale, middle: r.top + r.height / 2, height: r.height };
    });
  };

  const linesOf = (words) => {
    const lines = [];
    for (const word of words) {
      const line = lines.find((l) => Math.abs(l.middle - word.middle) < Math.min(l.height, word.height) / 2);
      if (!line) lines.push({ ...word });
      else {
        for (const side of ["left", "top"]) line[side] = Math.min(line[side], word[side]);
        for (const side of ["right", "bottom"]) line[side] = Math.max(line[side], word[side]);
        line.words += word.words;
      }
    }
    return lines;
  };

  const containersOf = (el) => {
    const boxes = [];
    for (let p = el; p && !p.classList.contains("frame"); p = parentOf(p))
      {
      const clips = getComputedStyle(p).overflow !== "visible";
      if (p.dataset.slot || clips) boxes.push({ ...box(p.getBoundingClientRect()), clips });
    }
    return boxes;
  };

  const outline = (shape) => {
    const style = getComputedStyle(shape);
    const stroked = style.stroke !== "none" && !isClear(style.stroke);
    if (!stroked && (style.fill === "none" || isClear(style.fill))) return null;
    const matrix = shape.getScreenCTM();
    const scale = Math.hypot(matrix.a, matrix.b);
    const length = shape.getTotalLength();
    const count = Math.max(2, Math.ceil((length * scale) / 4));
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const p = shape.getPointAtLength((length * i) / count).matrixTransform(matrix);
      return [p.x, p.y];
    });
    return { kind: shape.tagName, points, reach: stroked ? (parseFloat(style.strokeWidth) * scale) / 2 : 0 };
  };

  // Visible edges of an HTML box as thin rectangles.
  const edges = (el) => {
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const image = el.tagName === "IMG";
    const filled = image || style.backgroundImage !== "none" || (!isClear(style.backgroundColor) && style.backgroundColor !== backdrop(el));
    const width = (side) => (style[`border${side}Style`] === "none" || isClear(style[`border${side}Color`]) ? 0 : parseFloat(style[`border${side}Width`]));
    const [top, right, bottom, left] = ["Top", "Right", "Bottom", "Left"].map(width);
    return [
      (filled || top) && { ...box(r), bottom: r.top + top },
      (filled || right) && { ...box(r), left: r.right - right },
      (filled || bottom) && { ...box(r), top: r.bottom - bottom },
      (filled || left) && { ...box(r), right: r.left + left },
    ].filter(Boolean);
  };

  return [...document.querySelectorAll(".frame")].map((frame) => {
    const elements = [...frame.querySelectorAll("*")];
    for (const el of [...elements]) if (el.shadowRoot) elements.push(...el.shadowRoot.querySelectorAll("*"));
    const shown = elements.filter((el) => !/^(style|figure|template)$/i.test(el.tagName) && visible(el));

    const blocks = new Map();
    for (const el of shown.filter((e) => !(e instanceof SVGElement)))
      for (const node of el.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.data.trim()) continue;
        const block = blockOf(el);
        if (!blocks.has(block)) blocks.set(block, { texts: [], words: [], sizes: [], el: block });
        const entry = blocks.get(block);
        entry.texts.push(node.data.trim());
        entry.words.push(...wordsOf(node));
        entry.sizes.push(parseFloat(getComputedStyle(el).fontSize) * scaleOf(el));
      }

    return {
      top: frame.getBoundingClientRect().top,
      items: shown.filter((el) => el.matches("[data-item]")).length,
      svgTexts: shown.filter((el) => el instanceof SVGElement && el.tagName === "text").map((el) => el.textContent.trim()),
      texts: [...blocks.values()].map(({ texts, words, sizes, el }) => ({
        text: texts.join(" ").replace(/\s+/g, " "),
        slot: el.closest("[data-slot]")?.dataset.slot ?? "centre",
        near: el.closest("[data-near]")?.dataset.near ?? null,
        size: Math.min(...sizes),
        lines: linesOf(words),
        containers: containersOf(el),
      })),
      shapes: shown.filter((el) => el instanceof SVGGeometryElement).map(outline).filter(Boolean),
      boxes: shown.filter((el) => el instanceof HTMLElement && !el.classList.contains("centre")).map((el) => ({ kind: el.tagName.toLowerCase(), edges: edges(el) })),
    };
  });
}

const gap = (a, b) => Math.hypot(Math.max(0, b.left - a.right, a.left - b.right), Math.max(0, b.top - a.bottom, a.top - b.bottom));
const pointGap = (rect, [x, y]) => gap(rect, { left: x, right: x, top: y, bottom: y });

function nearest(line, page) {
  let best = { distance: Infinity };
  for (const { kind, points, reach } of page.shapes) {
    const distance = Math.min(...points.map((p) => pointGap(line, p))) - reach;
    if (distance < best.distance) best = { distance, kind };
  }
  for (const { kind, edges } of page.boxes)
    for (const edge of edges) if (gap(line, edge) < best.distance) best = { distance: gap(line, edge), kind };
  return { ...best, distance: Math.max(0, best.distance) };
}

export async function checkLayout(session, kit, piece) {
  const findings = [];
  const pages = await session.page.evaluate(measure, CLEAR);
  pages.forEach((page, i) => {
    const role = kit.frames[piece.pages[i].frame].role;
    const add = (code, severity, detail, { slot, text } = {}) => findings.push({ code, severity, page: i + 1, ...(slot && { slot }), ...(text && { text: text.slice(0, 80) }), detail });

    for (const text of page.svgTexts) add("svg-text", "block", "Text belongs in HTML, not in an SVG: it does not wrap there and escapes the other checks.", { slot: "centre", text });

    page.texts.forEach((block, b) => {
      const minimum = ["source", "page"].includes(block.slot) ? MIN_TYPE_SMALL_SLOTS : MIN_TYPE;
      if (block.size < minimum - 0.01) add("text-small", "block", `${block.size.toFixed(1)} px, at least ${minimum} px are needed to read it on a phone.`, block);

      const outside = (line, box) => Math.max(box.left - line.left, box.top - line.top, line.right - box.right, line.bottom - box.bottom);
      // Where nothing is cut off, accents (also stacked ones as in Vietnamese) and descenders may stand out of a box with tight lines.
      const roomy = (box, line) => (box.clips ? box : { ...box, top: box.top - line.height * 0.3, bottom: box.bottom + line.height * 0.3 });
      const cut = Math.max(...block.lines.flatMap((line) => block.containers.map((box) => outside(line, roomy(box, line)))));
      if (cut > 1) add("text-cut", "block", `The text leaves its box by ${Math.round(cut)} px.`, block);

      const { margin } = kit;
      const safe = { left: margin, top: page.top + margin, right: WIDTH - margin, bottom: page.top + HEIGHT - margin };
      const beyond = Math.max(...block.lines.map((line) => outside(line, safe)));
      if (beyond > 1) add("text-margin", "block", `The text reaches ${Math.round(beyond)} px into the page margin of ${margin} px.`, block);

      for (const other of page.texts.slice(b + 1))
        if (block.lines.some((x) => other.lines.some((y) => gap(x, y) === 0))) add("text-overlap", "block", `Overlaps the text "${other.text.slice(0, 40)}".`, block);

      const closest = block.lines.map((line) => nearest(line, page)).reduce((x, y) => (y.distance < x.distance ? y : x));
      if (closest.distance < kit.minDistance) {
        const detail = `${Math.round(closest.distance)} px from a shape (${closest.kind}), the kit asks for ${kit.minDistance} px.`;
        if (block.near === null) add("text-too-near", "block", detail, block);
        else add("near-exempt", "warn", `${detail} Declared as intended: ${block.near}`, block);
      }

      const [last, before] = block.lines.toReversed();
      const sameLine = before && last.middle - before.middle < Math.max(last.height, before.height) / 2; // A small unit beside a large number.
      const label = block.lines.reduce((sum, line) => sum + line.words, 0) <= 3; // A short label may end on one word.
      if (before && !sameLine && !label && last.words <= 1) add("last-line", "warn", "The last line is a single word.", block);
    });

    const words = page.texts.reduce((sum, t) => sum + t.lines.reduce((n, l) => n + l.words, 0), 0);
    if (role === "bold" && words > MAX_WORDS_BOLD) add("many-words", "warn", `${words} words, a bold page works best with at most ${MAX_WORDS_BOLD}.`);
    if (page.items > MAX_ITEMS) add("many-elements", "warn", `${page.items} elements to compare, more than ${MAX_ITEMS} are hard to take in at once.`);
  });
  return findings;
}
