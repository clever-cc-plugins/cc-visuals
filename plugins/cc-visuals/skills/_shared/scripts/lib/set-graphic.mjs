// These functions run in the page. Each writes one kind of help into the graphic, always from its attributes,
// so that a second call finds the same input and writes the same output.

// Fills the header from the kit's drawing with the title and the kicker of the graphic. Returns what forbids that.
export function setHeader(headerSvg) {
  const svg = globalThis.ccVisuals.graphic();
  const header = svg.querySelector("[data-header]");
  if (!header || !headerSvg) return [];
  const active = globalThis.ccVisuals.lintPart(headerSvg);
  if (active.length) return active;
  const drawing = document.importNode(new DOMParser().parseFromString(headerSvg, "image/svg+xml").documentElement, true);
  const words = { title: svg.querySelector(":scope > title")?.textContent ?? "", kicker: svg.dataset.kicker ?? "" };
  for (const slot of drawing.querySelectorAll("[data-slot]")) {
    slot.textContent = words[slot.dataset.slot] ?? "";
    if (!slot.textContent) slot.remove();
    else slot.id = `header-${slot.dataset.slot}`;
  }
  drawing.querySelectorAll("[data-fill]:not([id]), [data-stroke]:not([id])").forEach((el, i) => (el.id = `header-${i + 1}`));
  // What the drawing says as a whole, such as a color or a type size, holds for its parts.
  const whole = [...drawing.attributes].filter(({ name }) => !/^(xmlns|viewBox|width|height|x|y|id|version|preserveAspectRatio)$|:/.test(name));
  if (whole.length) {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    for (const { name, value } of whole) group.setAttribute(name, value);
    group.append(...drawing.childNodes);
    if (group.matches("[data-fill], [data-stroke]")) group.id = "header-all";
    header.replaceChildren(group);
  } else header.replaceChildren(...drawing.childNodes);
  return [];
}

// Font and direction for the whole graphic, a name for every element the tool helps with, and all colors.
export function setColors({ colors, font, rtl }) {
  const svg = globalThis.ccVisuals.graphic();
  svg.setAttribute("font-family", font);
  if (rtl) svg.setAttribute("direction", "rtl");
  else if (svg.getAttribute("direction") === "rtl") svg.removeAttribute("direction"); // Left from another language.

  const ids = new Set([...svg.querySelectorAll("[id]")].map((el) => el.id));
  for (const el of svg.querySelectorAll("[data-width], [data-valign], [data-fill], [data-stroke], [data-icon]")) {
    if (el.id || ["tspan", "stop"].includes(el.localName)) continue;
    const kind = el.hasAttribute("data-icon") ? "icon" : { text: "text", g: "group" }[el.localName] ?? "shape";
    let n = 1;
    while (ids.has(`${kind}-${n}`)) n++;
    el.id = `${kind}-${n}`;
    ids.add(el.id);
  }

  const findings = [];
  for (const el of svg.querySelectorAll("[data-fill], [data-stroke]"))
    for (const property of ["fill", "stroke"]) {
      const name = el.getAttribute(`data-${property}`);
      if (name === null) continue;
      const target = el.localName === "stop" ? "stop-color" : property;
      if (Object.hasOwn(colors, name)) {
        el.setAttribute(target, colors[name]);
        // Drawing programs write colors into the style, where they would win.
        if (el.style.getPropertyValue(target)) el.style.removeProperty(target);
        if (el.getAttribute("style") === "") el.removeAttribute("style");
      } else findings.push({ code: "color-unknown", slot: el.closest("[id]")?.id, text: name, detail: `This world of the kit has no such color. It has: ${Object.keys(colors).join(", ")}.` });
    }
  return findings;
}

// Draws the kit's icons. `icons` maps names to SVG sources.
export function setIcons({ icons, colors }) {
  const findings = [];
  const round = (n) => Number(n.toFixed(4));
  for (const el of globalThis.ccVisuals.graphic().querySelectorAll("[data-icon]")) {
    const { icon, box = "", color = "" } = el.dataset;
    if (!Object.hasOwn(icons, icon)) continue; // Reported by the caller.
    const place = box.trim().split(/[\s,]+/).map(Number);
    if (place.length !== 3 || !place.every(Number.isFinite) || place[2] <= 0) {
      findings.push({ code: "graphic-invalid", slot: el.id, text: box, detail: 'data-box needs the left edge, the upper edge and the size of the icon, as in "40 80 48".' });
      continue;
    }
    if (!Object.hasOwn(colors, color)) {
      findings.push({ code: "color-unknown", slot: el.id, text: color, detail: `data-color of an icon must be one of: ${Object.keys(colors).join(", ")}.` });
      continue;
    }
    const drawing = document.importNode(new DOMParser().parseFromString(icons[icon], "image/svg+xml").documentElement, true);
    const side = (name) => parseFloat(drawing.getAttribute(name));
    const [left, top, width, height] = drawing.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number) ?? [0, 0, side("width"), side("height")];
    const [x, y, size] = place;
    const scale = size / Math.max(width, height);
    el.setAttribute("transform", `translate(${round(x + (size - width * scale) / 2 - left * scale)} ${round(y + (size - height * scale) / 2 - top * scale)}) scale(${round(scale)})`);

    const shapes = document.createElementNS("http://www.w3.org/2000/svg", "g");
    shapes.setAttribute("fill", "currentColor"); // Without any color an icon would be black.
    for (const { name, value } of drawing.attributes) if (/^(fill|stroke)/.test(name)) shapes.setAttribute(name, value);
    shapes.append(...[...drawing.children].filter((child) => !["title", "desc", "metadata"].includes(child.localName)));
    for (const part of [shapes, ...shapes.querySelectorAll("*")]) for (const { name, value } of [...part.attributes]) if (/^currentcolor$/i.test(value)) part.setAttribute(name, colors[color]);
    el.replaceChildren(shapes);
  }
  return findings;
}

// Every letter the texts use, by font family.
export function lettersInUse(lang) {
  const { managedTexts, readRuns, familyOf, letters } = globalThis.ccVisuals;
  const used = {};
  for (const el of managedTexts())
    for (const run of readRuns(el)) for (const { segment } of letters(run.text, lang)) if (!/^[\s\u00AD]+$/.test(segment)) (used[familyOf(run, el)] ??= new Set()).add(segment);
  return Object.fromEntries(Object.entries(used).map(([family, set]) => [family, [...set]]));
}

// Breaks the texts and writes their lines. `fallbacks` says which font draws a letter the family lacks:
// { family: { letter: CSS name of the other font } }.
export function setTexts({ fallbacks, lang }) {
  const { managedTexts, readRuns, familyOf, letters, splitWords, graphic } = globalThis.ccVisuals;
  const SHY = "\u00AD";
  const canvas = new OffscreenCanvas(1, 1).getContext("2d");
  const round = (n) => Number(n.toFixed(2));
  const findings = [];

  const splitByFont = (el) =>
    readRuns(el).flatMap(({ text, attributes }) => {
      const other = fallbacks[familyOf({ attributes }, el)] ?? {};
      const parts = [];
      for (const { segment } of letters(text, lang)) {
        const font = /^[\s\u00AD]+$/.test(segment) && parts.length ? parts.at(-1).font : other[segment];
        if (parts.length && parts.at(-1).font === font) parts.at(-1).text += segment;
        else parts.push({ text: segment, font });
      }
      return parts.map((part) => ({ text: part.text, attributes: part.font ? { ...attributes, "font-family": part.font, "data-fallback": "" } : attributes }));
    });

  // The parts between which a line may break. `before` says what stands there: a space, nothing, or a soft hyphen.
  const breakable = (text) => {
    const words = [];
    for (const { text: word, start } of splitWords(text, lang)) {
      const last = words.at(-1);
      const gap = last && text.slice(last.end, start);
      const end = start + word.length;
      if (last && gap && !gap.includes(" ")) last.end = end; // A space that must not break.
      else words.push({ start, end, before: gap === "" ? "none" : "space" });
    }
    words.forEach((word, i) => {
      const opening = text.slice(word.start, word.end).match(/[\p{Ps}\p{Pi}]+$/u)?.[0].length ?? 0;
      if (!opening || words[i + 1]?.before !== "none" || word.end - word.start === opening) return;
      word.end -= opening; // An opening bracket goes with the word after it.
      words[i + 1].start -= opening;
    });
    return words.flatMap(({ start, end, before }) => {
      const word = text.slice(start, end);
      const parts = [{ start, end, before, word: word.replaceAll(SHY, "") }];
      for (const { 0: mark, index } of word.matchAll(/(?<=\S)\u00AD(?=\S)|(?<=[\p{L}\p{N}]{2}-)(?=\p{L})/gu)) {
        parts.at(-1).end = start + index;
        parts.push({ start: start + index + mark.length, end, before: mark ? "hyphen" : "none", word: parts[0].word });
      }
      return parts;
    });
  };

  const tspan = ({ text, attributes }) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    el.textContent = text;
    return el;
  };

  const isPositive = (value) => /^\d+(\.\d+)?$/.test(value) && Number(value) > 0;
  const RULES = {
    "data-width": [isPositive, "a plain number of units above 0, as in 320"],
    "data-line-height": [(value) => isPositive(value) && Number(value) >= 0.9, "a plain number of at least 0.9, as in 1.25"],
    "data-valign": [(value) => ["top", "middle", "bottom"].includes(value), "top, middle or bottom"],
  };

  // Says what is wrong with the help a text asks for. Such a text stays as it is.
  const refuses = (el) => {
    const wrong = Object.entries(RULES).filter(([name, [fits]]) => el.hasAttribute(name) && !fits(el.getAttribute(name).trim()));
    for (const [name, [, allowed]] of wrong) findings.push({ code: "graphic-invalid", slot: el.id, text: el.getAttribute(name), detail: `${name} must be ${allowed}.` });
    const moved = el.querySelector("[dx]");
    if (moved) findings.push({ code: "graphic-invalid", slot: el.id, text: "dx", detail: "The tool sets the places in this text, so dx would be lost. Use a space, or a text of its own." });
    return wrong.length > 0 || Boolean(moved);
  };

  const setText = (el) => {
    if (refuses(el)) return;
    // Undoes what the last call wrote about the alignment, unless somebody has chosen another one since.
    if (el.dataset.anchor && (el.getAttribute("text-anchor") ?? "start") === "start") el.setAttribute("text-anchor", el.dataset.anchor);
    el.removeAttribute("data-anchor");
    const runs = splitByFont(el);
    if (!runs.length) return;
    // Inkscape drops a space at the start of a tspan, so it goes to the end of the one before.
    runs.forEach((run, i) => {
      if (!i || !run.text.startsWith(" ")) return;
      run.text = run.text.slice(1);
      if (!runs[i - 1].text.endsWith(" ")) runs[i - 1].text += " ";
    });
    const managed = el.hasAttribute("data-width") || el.hasAttribute("data-valign");
    if (!managed && runs.length === 1 && !el.querySelector("[data-line]") && !("data-fallback" in runs[0].attributes)) {
      const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        const composed = words.currentNode.data.normalize("NFC");
        if (composed !== words.currentNode.data) words.currentNode.data = composed;
      }
      return;
    }

    const text = runs.map((run) => run.text).join("");
    const slice = (start, end) => {
      let at = 0;
      return runs.flatMap((run) => {
        const part = run.text.slice(Math.max(0, start - at), Math.max(0, end - at));
        at += run.text.length;
        return part ? [{ ...run, text: part }] : [];
      });
    };

    const ruler = el.cloneNode(false);
    ruler.removeAttribute("id");
    ruler.style.whiteSpace = "pre";
    el.after(ruler);
    const widthOf = (parts) => {
      ruler.replaceChildren(...parts.map(tspan));
      return ruler.getComputedTextLength();
    };
    const hyphenated = (parts) => parts.map((part, i) => (i === parts.length - 1 ? { ...part, text: `${part.text}-` } : part));

    const max = el.hasAttribute("data-width") ? Number(el.dataset.width) : Infinity;
    const pieces = breakable(text);
    const lines = [];
    const tooWide = new Map();
    for (let i = 0; i < pieces.length; ) {
      let best;
      for (let j = i; j < pieces.length; j++) {
        const plain = slice(pieces[i].start, pieces[j].end);
        const parts = pieces[j + 1]?.before === "hyphen" ? hyphenated(plain) : plain;
        const width = max === Infinity ? 0 : widthOf(parts);
        if (j === i && width > max + 0.01 && !tooWide.has(pieces[i].word)) tooWide.set(pieces[i].word, width);
        if (j === i || width <= max + 0.01) best = { parts, last: j };
        else if (parts === plain || widthOf(plain) > max) break;
      }
      lines.push({ parts: best.parts, before: pieces[i].before });
      i = best.last + 1;
    }
    for (const [word, width] of tooWide)
      findings.push({ code: "word-too-wide", slot: el.id, text: word, detail: `The word needs ${Math.ceil(width)} units, the text has ${max}. Give it more room, use a shorter word, or mark where it may break with a soft hyphen.` });

    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize);
    canvas.font = `${style.fontStyle} ${style.fontWeight} 100px ${style.fontFamily}`;
    const capitals = (canvas.measureText("H").actualBoundingBoxAscent / 100) * size;
    const step = Number(el.dataset.lineHeight ?? 1.25) * size;
    for (const name of ["x", "y"]) if (!el.hasAttribute(name)) el.setAttribute(name, el.querySelector(`[${name}]`)?.getAttribute(name) ?? "0");
    const [x, y] = ["x", "y"].map((name) => parseFloat(el.getAttribute(name)));
    const height = (lines.length - 1) * step;
    const first = { middle: y + capitals / 2 - height / 2, bottom: y - height }[el.dataset.valign] ?? y;

    const anchor = { middle: 0.5, end: 1 }[style.textAnchor] ?? 0;
    const forward = style.direction === "rtl" ? -1 : 1;
    // Inkscape takes the alignment of the whole text from its first line. So the text starts at the left of every
    // line as soon as one of them has several parts, and data-anchor keeps what was asked for.
    const fixed = anchor > 0 && lines.some(({ parts }) => parts.length > 1);
    if (fixed) {
      el.setAttribute("data-anchor", style.textAnchor);
      el.setAttribute("text-anchor", "start");
    }
    const written = lines.flatMap(({ parts, before }, n) => {
      const baseline = first + n * step;
      // Runs beside each other each get a place of their own. Otherwise WeasyPrint draws them over each other when the
      // line is centred, and Inkscape drops the spaces between them.
      const start = parts.length > 1 || fixed ? x - forward * anchor * widthOf(parts) : x;
      return parts.map((part, i) => {
        const span = tspan(part);
        if (i === 0) span.setAttribute("data-line", "");
        if (i === 0 && n > 0 && before !== "space") span.setAttribute("data-break", before);
        if (parts.length > 1 || i === 0) {
          span.setAttribute("x", round(start + (i ? forward * widthOf(parts.slice(0, i)) : 0)));
          span.setAttribute("y", round(baseline + Number(part.attributes["data-shift"] ?? 0)));
        }
        return span;
      });
    });
    ruler.remove();
    const comments = document.createTreeWalker(el, NodeFilter.SHOW_COMMENT);
    const kept = [];
    while (comments.nextNode()) kept.push(comments.currentNode);
    el.replaceChildren(...kept, ...written);
  };

  managedTexts().forEach(setText);
  return { findings, source: new XMLSerializer().serializeToString(graphic()) };
}
