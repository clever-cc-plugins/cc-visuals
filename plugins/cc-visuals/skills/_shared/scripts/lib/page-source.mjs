// Reads the files of a website page as text. They can come from anywhere, so every pattern here has to stay fast for
// any content.

export const [HTML, SVG, CSS] = ["text/html", "image/svg+xml", "text/css"].map((type) => `${type}; charset=utf-8`);

const isUtf8 = (name) => /^utf-?8$/i.test(name);

// Whether a file is not UTF-8 or says so. The tool serves everything as UTF-8, but a website may leave the choice to
// the browser, and another encoding can turn harmless signs into markup. Too strict on purpose: it also finds a
// declaration in a comment or in a text about encodings.
export function isOtherEncoding(data, type) {
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return true;
  }
  if (/[\0\x0e\x0f\x1b]/.test(text)) return true; // UTF-16 without a mark, and signs that switch between the alphabets of old encodings.
  const declaration = text.startsWith("<?xml") ? text.slice(0, text.indexOf("?>") + 1 || undefined) : "";
  if ([...declaration.matchAll(/encoding\s*=[\s"']*([^\s"'?>]+)/gi)].some(([, name]) => !isUtf8(name))) return true;
  if (type === CSS) return [...text.matchAll(/@charset[\s"']*([^\s"';]+)/gi)].some(([, name]) => !isUtf8(name));
  if (type !== HTML) return false;
  const unescaped = text.replace(/&#x([0-9a-f]+);?|&#(\d+);?|&equals;/gi, (_, hex, decimal) => (hex || decimal ? String.fromCharCode(hex ? parseInt(hex, 16) : decimal) : "="));
  return [text, unescaped].some((source) => [...source.matchAll(/charset\s*=[\s"']*([^\s"'<>;,]+)/gi)].some(([, name]) => !isUtf8(name)));
}

// Elements that a page without scripts does not need. The content of the first two is read differently, or not at
// all, depending on the browser and its settings, and the third changes where all addresses lead. Refusing them leaves one
// way to read a page. They are looked for in the text, where nothing hides them, so one in a comment counts too.
const REFUSED = /<(?:[\w.-]+:)?(noscript|template|base)(?![\w.:-])/gi;

// Reads the elements of a source without running or loading anything. The answer has the names of all `elements`, what
// is `active`, and the `hints` that lead to the network. The fields of a form replace its properties, as in
// <input name="attributes">, so the properties of elements are read with the getters of the prototype.
function readElements({ text, type, address }) {
  const ADDRESSES = ["href", "src", "action", "formaction", "data", "to", "from", "by", "values"];
  const HINTS = /(^|\s)(preconnect|dns-prefetch|prerender|modulepreload|manifest)(\s|$)/i; // These never show up as a request that could be stopped.
  const [attributesOf, nameOf, htmlOf] = ["attributes", "localName", "outerHTML"].map((name) => {
    const { get } = Object.getOwnPropertyDescriptor(Element.prototype, name);
    return (el) => get.call(el);
  });
  // Without the content, which other elements in this list may be part of. That of a script is only its own text.
  const startOf = (el) => {
    const html = htmlOf(Node.prototype.cloneNode.call(el, false));
    return html.replace(/<\/[\w:.-]+>$/, "") + (nameOf(el) === "script" ? el.textContent : "");
  };
  const short = (value) => value.slice(0, 1000).replace(/\s+/g, " ").slice(0, 120);
  const [names, active, hints] = [new Set(), [], []];
  const walker = document.createTreeWalker(new DOMParser().parseFromString(text, type), NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_PROCESSING_INSTRUCTION);
  for (let el = walker.nextNode(); el; el = walker.nextNode()) {
    if (el instanceof ProcessingInstruction) {
      if (el.target === "xml-stylesheet") active.push(short(`<?xml-stylesheet ${el.data}?>`));
      continue;
    }
    const name = nameOf(el);
    const attributes = [...attributesOf(el)].map((attribute) => ({ name: attribute.name, key: attribute.localName.toLowerCase(), value: attribute.value }));
    const valueOf = (key) => attributes.find((attribute) => attribute.key === key)?.value;
    names.add(name);
    if (/^(script|iframe|frame|object|embed)$/.test(name) || (name === "meta" && (valueOf("http-equiv") ?? "content-type").trim().toLowerCase() !== "content-type")) active.push(short(startOf(el)));
    for (const { name: written, key, value } of attributes) {
      const plain = value.replace(/[\s\0-\x1f]/g, "");
      if (/^on[a-z]/.test(key) || (key === "attributename" && /^on/i.test(plain)) || (ADDRESSES.includes(key) && /(^|;)javascript:/i.test(plain))) active.push(`${short(`${written}="${value}"`)} on <${name}>`);
    }
    if (name === "link" && HINTS.test(valueOf("rel") ?? "")) {
      const url = URL.parse(valueOf("href") ?? "", address);
      if (/^https?:$/.test(url?.protocol) && url.origin !== location.origin) hints.push(url.href);
    }
  }
  return { elements: [...names], active, hints };
}

// Reads HTML and SVG, each { address, name, text, type }. `page` is an empty page without a policy that forbids reading.
// The answers add `refused` elements, what is `active`, and `hints`.
export async function readSources(page, sources) {
  const answers = [];
  for (const source of sources) {
    const { address, text, type } = source;
    const { elements, active, hints } = await page.evaluate(readElements, { text, type: type.split(";")[0], address });
    const refused = [...[...text.matchAll(REFUSED)].map(([, element]) => element.toLowerCase()), ...elements.filter((element) => /^(noscript|template|base)$/.test(element))]; // An entity of an SVG file can hide them from the text.
    answers.push({ ...source, refused: new Set(refused), active, hints });
  }
  return answers;
}
