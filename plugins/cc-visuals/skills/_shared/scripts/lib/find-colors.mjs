// Finds colors and font families in any text file. It looks for what is written there and runs nothing, so a color that a
// script calculates is not found. Every search goes through the text once, so that no content makes it slow.

import { parseColor, toHex } from "./color.mjs";
import { kindsOf } from "./css-values.mjs";
import { lineCounter } from "./read-errors.mjs";
import { QUOTE, divide, regionFinder } from "./text-regions.mjs";
import { GENERIC } from "./value-kind.mjs";

const PAGES = [".html", ".htm", ".svg"];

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

// Whether a place in a style sheet belongs to a selector, where # and letters are the name of an element. Behind an @ it is a
// value, such as in "@include box(#…) {". `css` is without comments and texts, because these can hold the same signs.
function selectorFinder(css, extension) {
  if (extension === ".sass") return (index) => !/[:=($]/.test(css.slice(Math.max(0, index - 200), index).split("\n").at(-1)); // It has no braces.
  const signs = /[;{}]/g;
  let [end, isSelector] = [-1, false];
  return (index) => {
    while (end < index) {
      const start = end + 1;
      const match = signs.exec(css);
      end = match?.index ?? Infinity;
      isSelector = match?.[0] === "{" && !/^\s*@/.test(css.slice(start, Math.min(end, start + LONGEST_VALUE)));
    }
    return isSelector && !/[@$][\w-]+\s*:\s*$/.test(css.slice(Math.max(0, index - 60), index)); // A parameter of Less has a value.
  };
}

// In an address of CSS, # is written as %23 and a quote as %22 or %27.
const HEX = /(?:(?<![\p{L}\p{N}_&/#])(?:#|%23)|(?<=%(?:20|22|27|3a|3d))%23)([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\p{L}\p{N}_]|-[\p{L}\p{N}_])/giu;
const FUNCTION = /(?<![\w-])(?:rgb|hsl|oklab|oklch)a?\([^()]{1,100}\)/gi;
// What stands before the # of a link: a link in Markdown, the address of CSS, an attribute that holds one, or a script that
// looks for an element.
const LINK = /(?:\]\(\s*<?|\burl\(\s*\\?["'\ue000]?|(?<!-)\b(?:href|hx-target|data-(?:bs-)?(?:target|parent))\\?["']?\s*[=:]\s*[{\\]*["'`]{0,2}|\.hash\s*={1,3}\s*["'`]|(?:\bquerySelector(?:All)?|\bclosest|\bmatches|\$)\(\s*["'`])$/i;
const LINK_TARGET = /\]:\s*<?$/; // As in "[name]: #place" of Markdown.
// A name that speaks of a color, such as backgroundColor, with the sign behind it and perhaps a type of TypeScript.
const OF_A_COLOR = /(?:[Cc]olou?r|COLOU?R|[Bb]ackground|BACKGROUND|(?<![A-Za-z])fill(?!ed)|Fill(?!ed)|FILL|[Ss]troke|STROKE|[Bb]order|BORDER|[Ss]hadow|SHADOW)[\w-]*["'`]?\s*(?::\s*\w+\s*=|=>|[:=]{1,3})\s*[{(]?/g;
// What can stand before a selector in the text of a script, and the block behind it. {alpha:02x} is a value of Python.
const [BEFORE_SELECTOR, BLOCK] = [/(?:^|["'`},>\n])\s*$/, /^(?:\s+\{\s*\}|\s*\{\s*[a-z-]{3,}\s*:(?:\s|#|[a-z]{3}))/i];

// Whether a place belongs to the value behind such a name: `line` is what stands before it. The value ends with a comma,
// a semicolon or another name, unless these stand in a text or in brackets.
function isOfAColor(line, after) {
  const plain = line.replaceAll("\\", "");
  const name = [...plain.matchAll(OF_A_COLOR)].at(-1);
  if (!name) return false;
  const value = plain.slice(name.index + name[0].length).replace(/[=!<>]==?|=>/g, "  ");
  let [quote, depth] = ["", 0];
  for (let i = 0; i < value.length; i++) {
    const sign = value[i];
    if (quote) quote = sign === quote ? "" : quote;
    else if (/["'`\ue000]/.test(sign) && !/\w/.test(value[i - 1] ?? "")) quote = sign; // Not in "it's".
    else if (sign === "(" || sign === "[") depth++;
    else if (sign === ")" || sign === "]") depth--;
    else if (/[;{}]/.test(sign) || (/[,=]/.test(sign) && depth <= 0)) return false;
  }
  return quote !== "" || /^\s*;/.test(after); // Or it is CSS in a text, such as "color: #…;".
}

function isHexColor(text, { 0: code, 1: digits, index }, extension, kind) {
  const isCss = kind === "css" || kind === "style";
  const isEncoded = code[0] === "%";
  if (isEncoded && !isCss) return false;
  const near = text.slice(Math.max(0, index - 60), index);
  const before = isEncoded ? near.replace(/%2[27]/g, '"').replace(/%3d/gi, "=") : near;
  const after = text.slice(index + code.length, index + code.length + 40);
  if (LINK.test(before) || (extension === ".md" && LINK_TARGET.test(before))) return false;
  if (/^[a-f]/i.test(digits) && (isCss ? /^[.:][a-z-]/i.test(after) : BEFORE_SELECTOR.test(before) && BLOCK.test(after))) return false; // The name of an element, which never begins with a digit.
  const hasLetter = /[a-f]/i.test(digits);
  const isValue = () => isCss || (kind !== "comment" && isOfAColor(text.slice(Math.max(0, index - LONGEST_LINE), index).split("\n").at(-1), after));
  if (digits.length === 8 && !hasLetter) return isValue(); // Elsewhere it is a date or an order.
  if (digits.length > 5) return hasLetter || !(before.endsWith("[") && /^\][([]/.test(after)); // Digits alone as the text of a link are a ticket.
  if (isValue()) return true;
  if (!PAGES.includes(extension)) return false;
  if (kind === "script") return hasLetter || /["'`]$/.test(before);
  return kind === "tag" && /["'`\ue000=([:;,]\s*$/.test(before); // A short word behind # in a title is none.
}

const LONGEST_LINE = 200; // Before a code, to find the name that it belongs to.
const LONGEST_VALUE = 1000;
// Variables of CSS, Sass and Less that hold fonts.
const FONT_VARIABLE = /(?<![\w$@-])((?:--|[$@])[\w-]{0,60}font[\w-]{0,60})\s{0,9}:/gi;
const IN_CODE = /(?:^|[\n{;"'`])\s*$/; // In Markdown a declaration stands in code, and "use this font-family: …" is a sentence.
// Behind \n in the text of a script, the n belongs to no name.
const DECLARATION = /(?<=^|[^\w$@\\-]|\\[nrt])(-?[a-z][a-z-]{2,40})\s{0,9}:(?![:=])/gi;

// The declarations of CSS whose property `fits`, each { property, value, index, isCss, stop }. `index` is the place of the
// value and `stop` the sign that ends it. Outside of CSS it can stand in any text, so a quote or the end of the line ends it too.
function* declarationsIn({ text, code, regions }, extension, fits, pattern = DECLARATION) {
  const regionAt = regionFinder(regions);
  const isMeant = remembered(fits);
  const names = new RegExp(pattern);
  for (let match = names.exec(text); match; match = names.exec(text)) {
    const property = match[1].toLowerCase();
    if (!isMeant(property)) continue;
    const index = match.index + match[0].length;
    const { kind, limit } = regionAt(match.index);
    if (kind === "comment" || kind === "tag") continue;
    const isCss = kind === "css" || kind === "style";
    if (extension === ".md" && !IN_CODE.test(text.slice(Math.max(0, match.index - 40), match.index))) continue;
    const written = code.slice(index, Math.min(limit, index + LONGEST_VALUE));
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
    if (value[i] !== "{") yield { property, value: value.slice(0, i), index, isCss, stop: value[i] }; // Before a { it was a selector.
  }
}

const isNamed = (word) => NAMED.has(word.toLowerCase()) && !/^(?:black|white)$/i.test(word); // These two are written everywhere without a thought.
const isAnyName = (word) => NAMED.has(word.toLowerCase());
const VARIABLE = /(?<![\w$@-])(?:--|[$@])[\w-]{1,60}\s{0,9}:\s{0,9}([a-z]{3,20})(?=\s{0,9}(?:[;}!]|$))/gi; // With one word as its value.
const WORDS = /"[^"]*"|'[^']*'|\burl\([^)]*\)|(?<![\w$@#.%&/-])[a-z]{3,20}(?![\w(.-])/gi; // Texts and addresses are found as a whole, so that no word in them counts.
const PAINT = /(?<![\w-])(?:fill|stroke|stop-color|flood-color|lighting-color)\s{0,9}=\s{0,9}\\?["']\s{0,9}([a-z]{3,20})\s{0,9}\\?["']/gi;

function* namedColors(divided, extension, isNamed) {
  const { text, code, regions } = divided;
  const regionAt = regionFinder(regions);
  const isPaint = (property) => kindsOf(property).includes("color") || /^(?:stop|flood|lighting)-color$/.test(property);
  for (const { value, index, isCss, stop } of declarationsIn(divided, extension, isPaint)) {
    if (!isCss && stop !== ";") continue; // "The color: red" can stand in any text.
    for (const { 0: word, index: at } of value.matchAll(WORDS)) if (isNamed(word)) yield { text: word, hex: NAMED.get(word.toLowerCase()), index: index + at };
  }
  for (const { 0: whole, 1: word, index } of text.matchAll(PAINT)) if (isNamed(word) && regionAt(index).kind !== "comment") yield { text: word, hex: NAMED.get(word.toLowerCase()), index: index + whole.length };
  if (isNamed !== isAnyName) return;
  for (const { 0: whole, 1: word, index } of code.matchAll(VARIABLE)) if (isNamed(word) && ["css", "style"].includes(regionAt(index).kind)) yield { text: word, hex: NAMED.get(word.toLowerCase()), index: index + whole.length };
}

const withLines = (text, found) => {
  const lineOf = lineCounter(text);
  return found.sort((a, b) => a.index - b.index).map(({ index, ...entry }) => ({ ...entry, line: lineOf(index) }));
};

// Where a color begins in a notation that may say nothing exact: another space, or one that is calculated from variables.
// Outside of CSS the same names are functions of a script, so there the inside has to look like a color as well.
const INSIDE = String.raw`\s*(?:[-+.\d]|none\b|from\b|calc\(|var\(|[$#]?\{)`;
// Functions of Sass and Less that make another color, with or without the name of a module.
const CHANGING = String.raw`(?:[\w-]{1,40}\.)?(?:darken|lighten|mix|(?:de)?saturate|gr[ae]yscale|complement|invert|spin|tint|shade|contrast|multiply|screen|overlay|softlight|hardlight|difference|exclusion|negation|average|adjust-hue|(?:adjust|scale|change|tint|shade|shift)-color)|[\w-]{1,40}\.(?:adjust|scale|change|hwb)`;
const CALL = new RegExp(String.raw`(?<![\w$@.-])(?:(?:rgb|hsl)a?|oklab|oklch|lab|lch|hwb|color|color-mix|contrast-color|device-cmyk|${CHANGING})\(`, "gi");
const ALSO_FILTER = /^(?:saturate|grayscale|invert|contrast)\(/i; // CSS has filters with these names.
const CALL_IN_TEXT = new RegExp(String.raw`(?<![\w$.-])(?:(?:(?:rgb|hsl)a?|oklab|oklch|lab|lch|hwb|device-cmyk)\((?=${INSIDE})|color\((?=\s*(?:from|srgb|srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz)\b)|color-mix\((?=\s*in\b))`, "gi");
const LONGEST_CALL = 300;
function callAt(text, index) {
  let depth = 0;
  for (let i = text.indexOf("(", index); i < Math.min(text.length, index + LONGEST_CALL); i++) {
    depth += text[i] === "(" ? 1 : text[i] === ")" ? -1 : 0;
    if (!depth) return text.slice(index, i + 1).replace(/\s+/g, " ");
  }
  return undefined;
}
// The parts of a text between signs that stand in no brackets.
function split(text, sign) {
  const parts = [""];
  let depth = 0;
  for (const char of text) {
    depth += char === "(" ? 1 : char === ")" ? -1 : 0;
    if (!depth && sign.test(char)) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}
// What a call does to a color. "same" is a look-up such as color("gray-0"), or a mere change of transparency, which is not
// compared: then only what stands in the call counts. A code is its color if only its transparency is open. Otherwise nothing.
function sourceOf(call) {
  const name = call.slice(0, call.indexOf("(")).toLowerCase();
  const inside = call.slice(name.length + 1, -1).trim();
  const list = split(inside, /,/);
  if (name === "color" && !/^(?:[a-z][\w-]*|--[\w-]+)\s/i.test(inside)) return "same";
  if (/(?:^|\.)(?:adjust|scale|change)(?:-color)?$/.test(name)) return list.length > 1 && list.slice(1).every((part) => /^\$alpha\s*:/.test(part)) ? "same" : undefined;
  if (name === "color-mix") return list.length === 3 && list.slice(1).some((part) => /^transparent(?:\s+[\d.]+%)?$/i.test(part)) ? "same" : undefined;
  if (!/^(?:(?:rgb|hsl)a?|oklab|oklch|lab|lch|hwb|color)$/.test(name)) return undefined;
  if (list.length === 2) return "same"; // A color and its transparency.
  const color = list.length === 4 ? list.slice(0, 3).join(", ") : list.length === 1 ? split(inside, /\//)[0] : inside;
  const words = split(color ?? "", /\s/);
  const channels = name === "color" ? /^(?:rgb|xyz)$/i : new RegExp(`^${name.replace(/^ok|(?<=rgb|hsl)a$/g, "")}$`, "i");
  if (words.length === 1 && list.length === 1) return "same"; // A variable with all parts.
  if (words[0]?.toLowerCase() === "from") return channels.test(words.slice(name === "color" ? 3 : 2).join("")) ? "same" : undefined;
  return hexOf(`${name}(${color})`);
}
// Whether a text that is meant as a color is one in a notation that cannot be compared, such as lab(…). It takes
// everything that colorsIn gives without a `hex`.
export function isUnreadColor(text) {
  const color = text.trim().replace(/\s+/g, " ");
  return color.search(CALL) === 0 && callAt(color, 0) === color && !parseColor(color);
}
function* unreadColors({ text, code, regions }) {
  const regionAt = regionFinder(regions);
  for (const [pattern, isForCss] of [[CALL, true], [CALL_IN_TEXT, false]]) {
    let end = 0; // What stands inside of a color that is named already is a part of it.
    for (const { index } of code.matchAll(pattern)) {
      const { kind } = regionAt(index);
      if (index < end || kind === "comment" || (kind === "css" || kind === "style") !== isForCss) continue;
      const before = text.slice(Math.max(0, index - 200), index);
      if (/@(?:include|mixin|function)\s+$/i.test(before)) continue;
      const whole = callAt(text, index);
      const call = whole ?? text.slice(index, index + 60);
      if (parseColor(call) || (ALSO_FILTER.test(call) && (/filter\s*:[^;{}]*$/i.test(before) || /^\w+\(\s*(?:[-+.\d)]|var\(|calc\()/i.test(call)))) continue;
      const source = whole && sourceOf(whole);
      if (source === "same") continue;
      end = index + call.length;
      yield { text: call, hex: source, index };
    }
  }
}

// The color as `hexOf` gives it, or nothing if it is fully transparent, because that paints nothing.
const paintedHex = (text) => (parseColor(text.replace(/\s+/g, " "))?.alpha === 0 ? undefined : hexOf(text));

// All colors that are written in a text, each { text, hex, line }. `extension` is that of the file, in small letters.
// With `all`, for a copy in which nothing may be overlooked, also white and black by name, names as the value of a variable,
// and colors that cannot be read, without a `hex`.
export function colorsIn(content, extension, { all = false } = {}) {
  const divided = divide(content, extension);
  const { text, bare, regions } = divided;
  const [regionAt, isSelector, read] = [regionFinder(regions), selectorFinder(bare, extension), remembered(paintedHex)];
  const found = [];
  for (const match of text.matchAll(HEX)) {
    const { kind } = regionAt(match.index);
    const hex = isHexColor(text, match, extension, kind) && !(kind === "css" && /^[a-f]/i.test(match[1]) && isSelector(match.index)) && read(`#${match[1]}`);
    if (hex) found.push({ text: match[0], hex, index: match.index });
  }
  for (const { 0: call, index } of text.matchAll(FUNCTION)) {
    const hex = read(call);
    if (hex) found.push({ text: call.replace(/\s+/g, " "), hex, index });
  }
  for (const color of namedColors(divided, extension, all ? isAnyName : isNamed)) found.push(color);
  if (all) for (const color of unreadColors(divided)) found.push(color);
  return withLines(text, found);
}

const NAME = /^[\p{L}\p{N}_-][\p{L}\p{M}\p{N} _.&'’-]*$/u; // Anything else comes from a template or is code.
const NO_NAME = /^(?:inherit|initial|unset|revert|revert-layer|math|emoji|fangsong|-apple-system|BlinkMacSystemFont)$/i; // The last two are the font of the system, as in system-ui.
const SIZE = /^.*?(?:(?<![\w.-])[\d.]+(?:[a-z]+|%)|\0|(?<![\w-])(?:(?:xx?x?-)?(?:small|large)|medium|smaller|larger)(?![\w-]))(?:\s*\/\s*[\w.%\0-]+)?\s+(?=\S)/is;

// Each call, such as var() with its fallback, as one sign. Brackets in a text open none.
function withoutCalls(value) {
  let [kept, depth] = ["", 0];
  for (const [part] of value.matchAll(/"[^"]*"|'[^']*'|[\w-]*\(|\)|[\w-]+|[^]/g)) {
    if (part.endsWith("(") && !/^["']/.test(part)) kept += depth++ ? "" : "\0";
    else if (part === ")") depth = Math.max(0, depth - 1);
    else if (!depth) kept += part;
  }
  return kept;
}

const MOST_PARTS = 5; // Before the families in `font`: style, weight, width, size and leading.

// The single names of a value of `font-family`, or with `isShort` of `font`, where they stand behind the size.
export function familyNames(written, isShort = false) {
  let value = withoutCalls(written.replaceAll(QUOTE, "'").replace(/!\s*[a-z]+\s*$/i, ""));
  if (isShort) {
    if (!SIZE.test(value)) return [];
    for (let i = 0; i < MOST_PARTS && !/^["']/.test(value) && SIZE.test(value.split(",", 1)[0]); i++) value = value.replace(SIZE, "");
  }
  return (value.match(/(?:"[^"]*"|'[^']*'|[^,"'])+/g) ?? []).flatMap((part) => {
    const quoted = part.trim().match(/^(["'])(.*)\1$/s);
    const names = quoted ? quoted[2].split(",").map((name, i) => (i ? name.trim() : name)) : [part.trim().replace(/\s+/g, " ")];
    return names.filter((name) => NAME.test(name) && !GENERIC.test(name) && !NO_NAME.test(name)).map((name) => name.trim());
  });
}

// An attribute, or a name in JSON or a script, with a text or a list of texts.
const FAMILY_NAME = /(?<![\w-])(?:font-family(?:\s{0,9}=|\\?["']\s{0,9}(?::|=>))|font_?family\\?["']?\s{0,9}(?:[:=]|=>))\s{0,9}(?:\{\s{0,9})?(\[\s{0,99})?\\?(["'`])/gi;
// Variables with "font" in their name whose text, such as "ss01", is no font.
const isSetting = (name) => /feature|variation|setting/i.test(name) || /-(?:src|path|url|file|weight|size|style)$/i.test(name);

// Whether the value of a variable is a list of families: it begins with a quote or ends with a generic one.
const isFamilyList = (value) => /^\s*["'\ue000]/.test(value) || GENERIC.test(value.replace(/!\s*[a-z]+\s*$/i, "").split(",").at(-1).trim());

// All font families that a text asks for, each { family, line }.
export function familiesIn(content, extension) {
  const divided = divide(content, extension);
  const { text, regions } = divided;
  const found = [];
  const [namesOf, namesOfShort] = [remembered((value) => familyNames(value)), remembered((value) => familyNames(value, true))];
  const take = (value, isShort, index) => {
    for (const family of (isShort ? namesOfShort : namesOf)(value)) found.push({ family, index });
  };
  for (const { property, value, index, stop } of declarationsIn(divided, extension, (name) => name === "font" || name === "font-family"))
    if (extension !== ".md" || (stop !== "\n" && stop !== undefined)) take(value, property === "font", index); // There it is a sentence.
  for (const { value, index, isCss } of declarationsIn(divided, extension, (name) => !isSetting(name), FONT_VARIABLE)) if (isCss && isFamilyList(value)) take(value, SIZE.test(value.split(/[,"']/, 1)[0]), index);
  const regionAt = regionFinder(regions);
  for (const { 0: start, 1: isList, 2: quote, index } of text.matchAll(FAMILY_NAME)) {
    if (regionAt(index).kind === "comment") continue;
    const from = index + start.length - (isList ? 1 : 0);
    const value = text.slice(from, from + LONGEST_VALUE);
    const end = value.indexOf(isList ? "]" : quote);
    if (end >= 0) take(value.slice(0, end).replace(/\\$/, ""), false, index);
  }
  return withLines(text, found);
}
