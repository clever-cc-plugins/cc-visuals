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
        // In units of the drawing, whatever unit the file uses.
        for (const { value } of child.dy?.baseVal ?? []) shift = Number((shift + value).toFixed(4));
        visit(child, own);
      }
    };
    visit(el, {});
    if (runs.length) runs.at(-1).text = runs.at(-1).text.replace(/ $/, "");
    return runs.filter((run) => run.text);
  };

  // How much larger or smaller an element of a drawing is shown than its own numbers say.
  const scaleOf = (el) => {
    const { c, d } = el.getScreenCTM();
    return Math.hypot(c, d);
  };

  // The first family of a run, which is the one the kit asked for.
  const familyOf = (run, el) => (run.attributes["font-family"] ?? getComputedStyle(el).fontFamily).split(",")[0].trim().replace(/^["']|["']$/g, "");

  // Texts whose lines the tool writes. Lines somebody placed themselves stay as they are.
  const managedTexts = () =>
    [...graphic().querySelectorAll("text")].filter((el) => {
      if (el.querySelector("textPath, a")) return false;
      if (el.hasAttribute("data-width") || el.hasAttribute("data-valign")) return true;
      if (el.querySelector("[dx]")) return false;
      return el.querySelectorAll("[data-line]").length === 1 || !el.querySelector("[x], [y], [data-line]");
    });

  const HELP = ["data-width", "data-valign", "data-line-height", "data-fill", "data-stroke", "data-icon", "data-box", "data-color"];
  const WRITTEN = ["data-anchor", "data-line", "data-break", "data-fallback", "data-shift"];

  // Elements in which the tool writes something. A text stands for its parts, a gradient for its stops.
  const helped = () =>
    [...graphic().querySelectorAll("*")].filter((el) => {
      if (["tspan", "stop"].includes(el.localName)) return false;
      if (el.matches("[data-header] [data-slot]")) return true;
      const parts = el.localName === "text" || /gradient$/i.test(el.localName) ? [el, ...el.querySelectorAll("*")] : [el];
      return parts.some((part) => HELP.some((name) => part.hasAttribute(name)));
    });

  // From now on the tool leaves this element as it is.
  const release = (el) => {
    const parts = el.localName === "text" || /gradient$/i.test(el.localName) ? [el, ...el.querySelectorAll("*")] : [el];
    for (const part of parts) for (const name of [...HELP, ...WRITTEN]) part.removeAttribute(name);
  };

  // A style as the browser understands it, once with and once without its comments, because either can hide something.
  const plainStyles = (style) => {
    const plain = (text) => text.replace(/\\([0-9a-f]{1,6})\s?/gi, (_, hex) => String.fromCodePoint(Math.min(parseInt(hex, 16) || 0xfffd, 0x10ffff))).replace(/\\(.)/g, "$1");
    return [plain(style), plain(style.replace(/\/\*[^]*?(\*\/|$)/g, ""))];
  };
  const HARMLESS = /^(#|data:(font\/|application\/(x-)?font|image\/(png|jpeg|webp|gif)[;,]))/i;

  // Addresses in a style or an attribute that lead out of the file.
  const outside = (style) =>
    plainStyles(style).flatMap((text) => [
      ...(text.match(/@import|\b(image-set|src)\(/gi) ?? []),
      ...[...text.matchAll(/url\(\s*["']?\s*([^"')]*)/gi)].filter(([, target]) => !HARMLESS.test(target.trim())).map(([, target]) => `the address ${target.trim()}`),
    ]);

  const ACTIVE = /^(script|foreignobject|handler|listener|animate\w*|set|iframe|object|embed|audio|video|canvas)$/;
  const FORMAT = /^(style|marker|filter|mask|clippath|image)$/;

  // Reads the source the way a browser does, so that nothing can hide between the lines. Parsing alone runs nothing.
  const lint = (source) => {
    const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
    const active = parsed.doctype && /<!ENTITY/i.test(source) ? ["an entity"] : []; // Elsewhere these are only words.
    const format = parsed.doctype ? ["a DOCTYPE"] : [];
    const isOfKit = (el) => el.closest("[data-icon], [data-header]") !== null; // The kit decides how its own parts are drawn. A style sheet would reach further.
    if (parsed.querySelector("parsererror")) return { active, format }; // Cannot be read. The callers refuse that.
    const nodes = parsed.createTreeWalker(parsed, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_PROCESSING_INSTRUCTION);
    while (nodes.nextNode()) {
      const node = nodes.currentNode;
      if (node.nodeType === 7) {
        if (node.target === "xml-stylesheet") active.push("a linked style sheet");
        continue;
      }
      const name = node.localName.toLowerCase();
      if (ACTIVE.test(name) || node.namespaceURI === "http://www.w3.org/1999/xhtml") active.push(`the element ${node.nodeName}`);
      if (name === "style" || (FORMAT.test(name) && !isOfKit(node))) format.push(`the element ${node.nodeName}`);
      if (name === "style") active.push(...outside(node.textContent));
      if (/^(linear|radial)gradient$/.test(name) && !isOfKit(node) && node.getAttribute("gradientUnits") !== "userSpaceOnUse") format.push('a gradient without gradientUnits="userSpaceOnUse"');
      for (const attribute of node.attributes) {
        const key = attribute.localName.toLowerCase();
        const value = attribute.value.trim();
        if (attribute.namespaceURI === "http://www.w3.org/2000/xmlns/") continue;
        if (key.startsWith("on")) active.push(`the event handler ${attribute.name}`);
        if (key === "href" && !HARMLESS.test(value)) active.push(`the link ${value}`);
        if (attribute.name === "xml:base") active.push("the attribute xml:base");
        if (["class", "style", "text-decoration"].includes(attribute.name) && !isOfKit(node)) format.push(`the attribute ${attribute.name}`);
        if (!key.startsWith("data-")) active.push(...outside(value)); // Those hold words, no addresses.
      }
    }
    return { active: [...new Set(active)], format: [...new Set(format)] };
  };

  // For icons and headers of the kit: a style sheet in them would change the whole graphic, so it is refused too.
  const lintPart = (source) => {
    if (new DOMParser().parseFromString(source, "image/svg+xml").querySelector("parsererror")) return ["markup that cannot be read"];
    const { active, format } = lint(source);
    return [...active, ...format.filter((what) => /^the element (\w+:)?style$/.test(what))];
  };

  // A picture called "body" takes the place of that property of the document, whatever is written over it. This reads
  // every property from the prototype instead, which only a script could change, and pages run none.
  const own = Document.prototype;
  const safeDocument = new Proxy(
    {},
    {
      get: (_, key) => {
        const value = Reflect.get(own, key, document);
        return typeof value === "function" ? value.bind(document) : value;
      },
      set: (_, key, value) => Reflect.set(own, key, value, document),
    },
  );

  // axe-core reads the document and forms as usual, so names that take the place of their properties go: a name no check
  // reads, and with it a picture is no longer found by its id either. An id stays in a page, where labels and styles
  // need it: the answer has those that would mislead the checks.
  const freeNames = (parsed, { ids = false } = {}) => {
    const { closest, getAttribute, hasAttribute, removeAttribute } = Element.prototype;
    const nameOf = Object.getOwnPropertyDescriptor(Element.prototype, "localName").get;
    const taken = [];
    for (const el of Document.prototype.querySelectorAll.call(parsed, "[name], [id]")) {
      const [name, id] = ["name", "id"].map((key) => getAttribute.call(el, key));
      if (!/^(input|button|select|textarea|fieldset|output|img|object|embed|iframe|form)$/.test(nameOf.call(el))) continue;
      const isPicture = nameOf.call(el) === "img";
      if (name in HTMLFormElement.prototype || name in own || (isPicture && id in own)) removeAttribute.call(el, "name");
      const isOfForm = id in HTMLFormElement.prototype && (closest.call(el, "form") || hasAttribute.call(el, "form"));
      if (isOfForm && ids) removeAttribute.call(el, "id");
      else if (isOfForm && (/[A-Z]/.test(id) || /^(attributes|blur|closest|contains|focus|matches)$/.test(id))) taken.push(id); // The others mislead nobody, for example "title".
      else if (id in own && nameOf.call(el) === "object") taken.push(id);
    }
    return taken;
  };

  // How a finding names an element, so that somebody who only reads the finding can look for it: button.main "Buy now".
  const describe = (el) => {
    const id = el.getAttribute("id");
    const [first] = (el.getAttribute("class") ?? "").trim().split(/\s+/, 1);
    let words = "";
    const texts = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT); // Stops early, because an element can hold the whole page.
    for (let i = 0; i < 50 && words.length < 60 && texts.nextNode(); i++) words += ` ${texts.currentNode.data.slice(0, 200)}`;
    words = words.replace(/\s+/g, " ").trim();
    const name = `${el.localName}${id ? `#${id}` : first ? `.${first}` : ""}`.slice(0, 60);
    const named = words || el.getAttribute("alt") || el.getAttribute("aria-label") || el.getAttribute("name") || el.getAttribute("href") || (el.getAttribute("src") ?? "").split(/[?#]/, 1)[0].split("/").at(-1) || "";
    return named ? `${name} "${named.length > 40 ? `${named.slice(0, 40).trim()}…` : named}"` : name;
  };

  globalThis.ccVisuals = { document: safeDocument, describe, freeNames, lint, lintPart, splitWords, letters, graphic, readRuns, scaleOf, familyOf, managedTexts, helped, release };
}
