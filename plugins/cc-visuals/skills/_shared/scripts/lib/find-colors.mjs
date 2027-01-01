// Finds colors and font families in any text file. It looks for what is written there and runs nothing, so a color that a
// script calculates is not found. Every search goes through the text once, so that no content makes it slow.

import { parseColor, toHex } from "./color.mjs";
import { endOfComment, endOfString, kindsOf } from "./css-values.mjs";
import { lineCounter } from "./read-errors.mjs";
import { GENERIC } from "./value-kind.mjs";

const STYLES = [".css", ".scss", ".sass", ".less"];
const PAGES = [".html", ".htm", ".svg"];
const MARKUP = [...PAGES, ".xml", ".vue", ".svelte", ".astro", ".php"];

// The named colors of CSS.
const pairs = "black 000000 white ffffff aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32".match(/\w+ \w+/g);
const NAMED = new Map(pairs.map((pair) => pair.split(" ")).map(([name, code]) => [name, `#${code}`]));

// Six digits without transparency for a color in any notation, or nothing.
export function hexOf(text) {
  const color = parseColor(text.trim().replace(/\s+/g, " "));
  return color ? toHex(color.colorSpace, color.components) : NAMED.get(text.trim().toLowerCase());
}

// The same few values stand in a file again and again, and each is read once.
function remembered(read) {
  const known = new Map();
  return (value) => {
    if (!known.has(value)) known.set(value, read(value));
    return known.get(value);
  };
}

const endOfLine = (text, start) => {
  const end = text.indexOf("\n", start);
  return end < 0 ? text.length : end;
};
const QUOTE = "\ue000"; // Stands for a quote that is written as &quot;, which ends no attribute.

// The comments in CSS, and the parts between them. Less and Sass also have comments with //, but https:// is none.
function cssRegions(css, start) {
  const regions = [];
  const signs = /\/\*|["']|(?<![^\s;{}])\/\//g;
  let last = 0;
  for (let match = signs.exec(css); match; match = signs.exec(css)) {
    const { 0: sign, index } = match;
    if (sign === '"' || sign === "'") {
      signs.lastIndex = endOfString(css, index);
      continue;
    }
    const end = sign === "/*" ? endOfComment(css, index) : endOfLine(css, index);
    regions.push({ kind: "css", start: start + last, end: start + index }, { kind: "comment", start: start + index, end: start + end });
    signs.lastIndex = last = end;
  }
  return [...regions, { kind: "css", start: start + last, end: start + css.length }];
}

// Divides a text into regions { kind, start, end }: "css", "style" for a style attribute, "tag", "comment" and "text".
function regionsOf(text, extension) {
  if (STYLES.includes(extension)) return cssRegions(text, 0);
  if (!MARKUP.includes(extension)) return [{ kind: "text", start: 0, end: text.length }];
  const regions = [];
  let last = 0;
  const put = (kind, end) => {
    regions.push({ kind, start: last, end });
    last = end;
  };
  const behind = (sign, from) => {
    const at = text.indexOf(sign, from);
    return at < 0 ? text.length : at + sign.length;
  };
  const openers = /<!--|<(?:(style)\b|[a-z])/gi;
  for (let match = openers.exec(text); match; match = openers.exec(text)) {
    put("text", match.index);
    if (match[0] === "<!--") put("comment", behind("-->", last));
    else {
      const end = behind(">", last);
      const tag = text.slice(last, end);
      const style = tag.match(/(?<![\w:-])style\s{0,9}=\s{0,9}(["'])/i);
      const from = style && style.index + style[0].length;
      const to = style ? tag.indexOf(style[1], from) : -1;
      if (to >= 0) {
        const start = last;
        put("tag", start + from);
        put("style", start + to);
      }
      put("tag", end);
      if (match[1] && !tag.endsWith("/>")) {
        const closing = /<\/style/gi;
        closing.lastIndex = end;
        const close = closing.exec(text)?.index ?? text.length;
        for (const region of cssRegions(text.slice(end, close), end)) regions.push(region);
        last = close;
      }
    }
    openers.lastIndex = last;
  }
  put("text", text.length);
  return regions;
}

// Gives the region of a place. Asked from front to back it goes through the list once.
function regionFinder(regions) {
  let i = 0;
  return (index) => {
    if (index < regions[i].start) i = 0;
    while (index >= regions[i].end && i < regions.length - 1) i++;
    return regions[i];
  };
}

// Whether a place in a style sheet belongs to a selector, where #facade is the name of an element. Behind an @ it is a
// value, such as in "@include box(#fff) {".
function selectorFinder(css, extension) {
  if (extension === ".sass") return (index) => !/[:=($]/.test(css.slice(Math.max(0, index - 200), index).split("\n").at(-1)); // It has no braces.
  const signs = /[;}]|(?<!#)\{/g;
  let [start, end, isSelector] = [0, -1, false];
  return (index) => {
    while (end < index) {
      const match = signs.exec(css);
      start = end + 1;
      end = match?.index ?? Infinity;
      isSelector = match?.[0] === "{" && !/^(?:\s|\/\*[^*]*\*\/)*@/.test(css.slice(start, Math.min(end, start + 1000)));
    }
    return isSelector;
  };
}

const HEX = /(?<![\p{L}\p{N}_&/#])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\p{L}\p{N}_]|-[\p{L}\p{N}_])/giu;
const FUNCTION = /(?<![\w-])(?:rgb|hsl|oklab|oklch)a?\([^()]{1,100}\)/gi;
// What stands before the # of a link: a link in Markdown, the address of CSS, an attribute that holds one, or a script that
// looks for an element.
const LINK = /(?:\]\(\s*<?|\burl\(\s*\\?["'\ue000]?|(?<!-)\b(?:href|data-(?:bs-)?target)\\?["']?\s*[=:]\s*[{\\]*["'`]?|\.hash\s*={1,3}\s*["'`]|(?:\bquerySelector(?:All)?|\bclosest|\bmatches|\$)\(\s*["'`])$/i;
const LINK_TARGET = /\]:\s*<?$/; // As in "[name]: #facade" of Markdown.

function isHexColor(text, { 0: code, index }, extension, kind) {
  const before = text.slice(Math.max(0, index - 40), index);
  if (LINK.test(before) || (extension === ".md" && LINK_TARGET.test(before))) return false;
  const after = text.slice(index + code.length, index + code.length + 2);
  const hasLetter = /[a-f]/i.test(code);
  if (code.length > 5) return hasLetter || !(before.endsWith("[") && /^\][([]/.test(after)); // [#123456](…) is a ticket.
  if (kind === "css" || kind === "style") return true;
  return kind !== "comment" && PAGES.includes(extension) && (hasLetter || /["'=]$/.test(before)); // "Ticket #123" is none.
}

const LONGEST_VALUE = 1000;
// Behind \n in the text of a script, the n belongs to no name.
const DECLARATION = /(?<=^|[^\w$@\\-]|\\[nrt])(-?[a-z][a-z-]{2,40})\s{0,9}:(?![:=])/gi;

// The declarations of CSS whose property `fits`, each { property, value, index, kind, stop }. `index` is the place of the
// value and `stop` the sign that ends it. Outside of CSS it can stand in any text, so a quote or the end of the line ends it too.
function* declarationsIn(text, extension, regionAt, fits) {
  const isMeant = remembered(fits);
  const names = new RegExp(DECLARATION);
  for (let match = names.exec(text); match; match = names.exec(text)) {
    const property = match[1].toLowerCase();
    if (!isMeant(property)) continue;
    const index = match.index + match[0].length;
    const { kind, end } = regionAt(match.index);
    if (kind === "comment" || kind === "tag") continue;
    const isCss = kind !== "text";
    const written = text.slice(index, Math.min(end, index + LONGEST_VALUE));
    const value = isCss ? written : written.replaceAll('\\"', '"').replaceAll("\\'", "'");
    const signs = isCss ? (extension === ".sass" ? /[;{}"'\n]/g : /[;{}"']/g) : /[;{}"'<>`\n]/g;
    let i;
    for (;;) {
      i = signs.exec(value)?.index ?? value.length;
      if (value[i] !== '"' && value[i] !== "'") break;
      const before = value.slice(0, i);
      const opens = isCss || /(?:^|,)\s*$/.test(before) || (property === "font" && /\s$/.test(before));
      const close = opens ? value.indexOf(value[i], i + 1) : -1;
      if (close < 0) break;
      signs.lastIndex = close + 1;
    }
    names.lastIndex = index + i; // No value is read twice.
    if (value[i] !== "{") yield { property, value: value.slice(0, i), index, kind, stop: value[i] }; // Before a { it was a selector.
  }
}

const isNamed = (word) => NAMED.has(word.toLowerCase()) && !/^(?:black|white)$/i.test(word); // These two are written everywhere without a thought.
const WORDS = /"[^"]*"|'[^']*'|\burl\([^)]*\)|(?<![\w$@#.%&/-])[a-z]{3,20}(?![\w(.-])/gi; // Texts and addresses are found as a whole, so that no word in them counts.
const PAINT = /(?<![\w-])(?:fill|stroke|stop-color|flood-color|lighting-color)\s{0,9}=\s{0,9}\\?["']\s{0,9}([a-z]{3,20})\s{0,9}\\?["']/gi;

function* namedColors(text, extension, regionAt) {
  const isPaint = (property) => kindsOf(property).includes("color") || /^(?:stop|flood|lighting)-color$/.test(property);
  for (const { value, index, kind, stop } of declarationsIn(text, extension, regionAt, isPaint)) {
    if (kind === "text" && stop !== ";") continue; // "The color: red" can stand in any text.
    for (const { 0: word, index: at } of value.matchAll(WORDS)) if (isNamed(word)) yield { text: word, hex: NAMED.get(word.toLowerCase()), index: index + at };
  }
  for (const { 0: whole, 1: word, index } of text.matchAll(PAINT)) if (isNamed(word) && regionAt(index).kind !== "comment") yield { text: word, hex: NAMED.get(word.toLowerCase()), index: index + whole.length };
}

const withLines = (text, found) => {
  const lineOf = lineCounter(text);
  return found.sort((a, b) => a.index - b.index).map(({ index, ...entry }) => ({ ...entry, line: lineOf(index) }));
};

// All colors that are written in a text, each { text, hex, line }. `extension` is that of the file, in small letters.
export function colorsIn(content, extension) {
  const text = content.replace(/&quot;|&#34;|&apos;|&#39;/g, QUOTE);
  const regions = regionsOf(text, extension);
  const [regionAt, isSelector] = [regionFinder(regions), selectorFinder(text, extension)];
  const readHex = remembered(hexOf);
  const found = [];
  for (const match of text.matchAll(HEX)) {
    const { kind } = regionAt(match.index);
    if (isHexColor(text, match, extension, kind) && !(kind === "css" && isSelector(match.index))) found.push({ text: match[0], hex: readHex(match[0]), index: match.index });
  }
  for (const { 0: call, index } of text.matchAll(FUNCTION)) {
    const hex = readHex(call);
    if (hex) found.push({ text: call.replace(/\s+/g, " "), hex, index });
  }
  for (const color of namedColors(text, extension, regionFinder(regions))) found.push(color);
  return withLines(text, found);
}

const NAME = /^[\p{L}\p{N}_-][\p{L}\p{M}\p{N} _.&'’-]*$/u; // Anything else comes from a template or is code.
const NO_NAME = /^(?:inherit|initial|unset|revert|revert-layer|math|emoji|fangsong|-apple-system|BlinkMacSystemFont)$/i; // The last two are the font of the system, as in system-ui.
const SIZE = /^.*?(?:(?<![\w.-])[\d.]+(?:[a-z]+|%)|\0|(?<![\w-])(?:(?:xx?x?-)?(?:small|large)|medium|smaller|larger)(?![\w-]))(?:\s*\/\s*[\w.%\0-]+)?\s+(?=\S)/is;

// The single names of a value of `font-family`, or with `isShort` of `font`, where they stand behind the size.
export function familyNames(written, isShort = false) {
  let value = written.replaceAll(QUOTE, "'").replace(/!\s*[a-z]+\s*$/i, "");
  for (let before; before !== value; ) [before, value] = [value, value.replace(/[\w-]+\([^()]*\)/g, "\0")]; // var() and its fallback are judged elsewhere.
  if (isShort) {
    if (!SIZE.test(value)) return [];
    while (!/^["']/.test(value) && SIZE.test(value.split(",")[0])) value = value.replace(SIZE, "");
  }
  return (value.match(/(?:"[^"]*"|'[^']*'|[^,"'])+/g) ?? []).flatMap((part) => {
    const quoted = part.trim().match(/^(["'])(.*)\1$/s);
    const names = quoted ? quoted[2].split(",").map((name, i) => (i ? name.trim() : name)) : [part.trim().replace(/\s+/g, " ")];
    return names.filter((name) => NAME.test(name) && !GENERIC.test(name) && !NO_NAME.test(name)).map((name) => name.trim());
  });
}

const FAMILY_ATTRIBUTE = /(?<![\w-])font-family(?:\s{0,9}=|\\?["']\s{0,9}:)\s{0,9}\\?(["'])/gi; // Also as a name in JSON and scripts.

// All font families that a text asks for, each { family, line }.
export function familiesIn(content, extension) {
  const text = content.replace(/&quot;|&#34;|&apos;|&#39;/g, QUOTE);
  const regions = regionsOf(text, extension);
  const found = [];
  const [namesOf, namesOfShort] = [remembered((value) => familyNames(value)), remembered((value) => familyNames(value, true))];
  const take = (value, isShort, index) => {
    for (const family of (isShort ? namesOfShort : namesOf)(value)) found.push({ family, index });
  };
  for (const { property, value, index, kind, stop } of declarationsIn(text, extension, regionFinder(regions), (name) => name === "font" || name === "font-family"))
    if (!(extension === ".md" && kind === "text" && (stop === "\n" || stop === undefined))) take(value, property === "font", index); // There it is a sentence.
  const regionAt = regionFinder(regions);
  for (const { 0: start, 1: quote, index } of text.matchAll(FAMILY_ATTRIBUTE)) {
    if (regionAt(index).kind === "comment") continue;
    const from = index + start.length;
    const value = text.slice(from, from + LONGEST_VALUE);
    const end = value.indexOf(quote);
    if (end >= 0) take(value.slice(0, end).replace(/\\$/, ""), false, index);
  }
  return withLines(text, found);
}
