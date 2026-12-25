// Runs once in every page that is opened, so that the functions evaluated there later can share these helpers.
export function installPageTools() {
  const segmenters = new Map();
  const segmenter = (lang, granularity) => {
    const key = `${lang} ${granularity}`;
    if (!segmenters.has(key)) segmenters.set(key, new Intl.Segmenter(lang, { granularity }));
    return segmenters.get(key);
  };

  // Splits at spaces, and inside scripts that write without them by the browser's dictionary.
  const splitWords = (text, lang) =>
    [...text.matchAll(/\S+/g)].flatMap(({ 0: run, index }) => {
      if (!/[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Thai}\p{sc=Laoo}\p{sc=Khmr}\p{sc=Mymr}]/u.test(run)) return [{ text: run, start: index }];
      const parts = [];
      for (const { segment, index: offset, isWordLike } of segmenter(lang, "word").segment(run)) {
        if (isWordLike || !parts.length) parts.push({ text: segment, start: index + offset });
        else parts.at(-1).text += segment; // Punctuation belongs to the word before it.
      }
      return parts;
    });

  const letters = (text, lang) => [...segmenter(lang, "grapheme").segment(text)];
  const graphic = () => document.querySelector(".centre").shadowRoot.querySelector("svg");

  const NOT_KEPT = ["id", "x", "y", "dx", "dy", "text-anchor", "data-line", "data-break", "data-fallback"];

  // The words of an SVG text as one list of runs { text, attributes }, with the tool's own line breaks undone.
  const readRuns = (el) => {
    const runs = [];
    let shift = 0;
    const ownLines = !el.querySelector("[data-line]");
    const add = (text, attributes) => {
      text = text.normalize("NFC").replace(/[ \t\r\n]+/g, " ");
      if (!runs.length || runs.at(-1).text.endsWith(" ")) text = text.replace(/^ /, "");
      if (!text) return;
      const all = shift ? { ...attributes, "data-shift": String(shift) } : attributes;
      if (runs.length && JSON.stringify(runs.at(-1).attributes) === JSON.stringify(all)) runs.at(-1).text += text;
      else runs.push({ text, attributes: all });
    };
    const visit = (node, attributes) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) add(child.data, attributes);
        if (child.nodeType !== 1) continue;
        const has = (name) => child.hasAttribute(name);
        const last = runs.at(-1);
        if (last && (has("data-line") || (ownLines && (has("x") || has("y"))))) {
          if (child.getAttribute("data-break") === "hyphen") last.text = `${last.text.replace(/-$/, "")}\u00AD`;
          else if (child.getAttribute("data-break") !== "none") add(" ", last.attributes);
        }
        const own = { ...attributes };
        for (const { name, value } of child.attributes) if (!NOT_KEPT.includes(name) && !(name === "font-family" && has("data-fallback"))) own[name] = value;
        shift += Number(child.getAttribute("dy") ?? 0);
        visit(child, own);
      }
    };
    visit(el, {});
    if (runs.length) runs.at(-1).text = runs.at(-1).text.replace(/ $/, "");
    return runs.filter((run) => run.text);
  };

  // The first family of a run, which is the one the kit asked for.
  const familyOf = (run, el) => (run.attributes["font-family"] ?? getComputedStyle(el).fontFamily).split(",")[0].trim().replace(/^["']|["']$/g, "");

  // Texts whose lines the tool writes. Lines somebody placed themselves stay as they are.
  const managedTexts = () =>
    [...graphic().querySelectorAll("text")].filter((el) => {
      if (el.querySelector("textPath, a")) return false;
      if (el.hasAttribute("data-width") || el.hasAttribute("data-valign")) return true;
      return el.querySelectorAll("[data-line]").length === 1 || !el.querySelector("[x], [y], [data-line]");
    });

  globalThis.ccVisuals = { splitWords, letters, graphic, readRuns, familyOf, managedTexts };
}
