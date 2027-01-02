// Reads the values of CSS declarations: which addresses and variables they name, and whether a color, font, size, corner
// or shadow stands there as it is instead of coming from the theme. The browser finds the rules and declarations; only
// the inside of a value is taken apart here, sign by sign, so that no content makes it slow.

const KEPT = "--cc-visuals-kept-";

// Runs in the browser: the names of all its shorthands, such as "border".
export function shorthandsOfBrowser() {
  const { style } = document.createElement("i");
  const names = new Set();
  for (const key in style) names.add(key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/^webkit-/, "-webkit-"));
  return [...names].filter((name) => {
    style.cssText = `${name}: inherit`;
    return style.length > 1;
  });
}

// Gives every shorthand in a style sheet or style attribute a name that the browser keeps with its text. Under its own
// name the browser forgets the text as soon as it holds a variable and another declaration of the rule replaces a part.
// Only the beginning of a declaration counts: "font:hover {" and ".container:hover {" are selectors.
export function keepShorthands(css, shorthands) {
  const names = new RegExp(`(?:${shorthands.toSorted((a, b) => b.length - a.length).join("|")})(?=\\s{0,20}:)`, "iy");
  const tokens = /["']|\/\*|[;{}]|\burl\(|[^\s;{}"'/u]+|[/u]/gi;
  let [kept, last, n, isStart] = ["", 0, 0, true];
  const skip = (from) => (css[from] === "/" ? endOfComment(css, from) : endOfString(css, from));
  // Where the declaration or selector that begins at `from` ends.
  const endFrom = (from) => {
    const inner = /["']|\/\*|[;{}]|$/g;
    inner.lastIndex = from;
    for (let match = inner.exec(css); ; match = inner.exec(css)) {
      if (/^$|[;{}]/.test(match[0])) return match.index;
      inner.lastIndex = skip(match.index);
    }
  };
  for (let match = tokens.exec(css); match; match = tokens.exec(css)) {
    const [token] = match;
    if (token === "/*" || token === '"' || token === "'") {
      tokens.lastIndex = skip(match.index);
      if (token !== "/*") isStart = false;
      continue;
    }
    if (/[;{}]/.test(token)) {
      isStart = true;
      continue;
    }
    if (isStart) {
      names.lastIndex = match.index;
      const name = names.exec(css)?.[0];
      if (name) {
        const end = endFrom(match.index + name.length);
        if (css[end] !== "{") {
          kept += `${css.slice(last, match.index)}${KEPT}${n++}-${name}`;
          last = match.index + name.length;
        }
        tokens.lastIndex = end;
        isStart = false;
        continue;
      }
    }
    isStart = false;
    if (/^url\($/i.test(token) && !/^\s{0,20}["']/.test(css.slice(tokens.lastIndex, tokens.lastIndex + 21))) {
      const close = css.indexOf(")", tokens.lastIndex);
      tokens.lastIndex = close < 0 ? css.length : close;
    }
  }
  return kept + css.slice(last);
}
export const propertyOf = (name) => (name.startsWith(KEPT) ? name.slice(KEPT.length).replace(/^\d+-/, "").toLowerCase() : name);

export const endOfComment = (css, start) => {
  const end = css.indexOf("*/", start + 2);
  return end < 0 ? css.length : end + 2;
};
// Behind the closing quote, or where a line ends without one.
export function endOfString(css, start) {
  for (let i = start + 1; i < css.length; i++) {
    if (css[i] === "\\") i++;
    else if (css[i] === css[start]) return i + 1;
    else if (css[i] === "\n") return i;
  }
  return css.length;
}
const plain = (text) => text.replace(/\\(?:([0-9a-f]{1,6})\s?|([^]))/gi, (_, hex, sign) => (hex ? String.fromCodePoint(Math.min(parseInt(hex, 16) || 0xfffd, 0x10ffff)) : sign === "\n" ? "" : sign));

const WORD = /(?:[\w\u0080-\uffff-]|\\(?:[0-9a-f]{1,6}\s?|[^\n]))+/iy;
const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy;
const at = (pattern, css, i) => {
  pattern.lastIndex = i;
  return pattern.exec(css)?.[0] ?? "";
};
const IMAGES = /^(url|src|image|(-webkit-)?image-set)$/;

// The parts of a value, each { type, value } with the functions it stands in as `inside`. Numbers have a `unit`.
export function readValue(css) {
  const parts = [];
  const inside = [];
  const put = (type, value, more) => parts.push({ type, value, inside: [...inside.slice(-20)], ...more }); // Deeper values are no real ones.
  for (let i = 0; i < css.length; ) {
    const sign = css[i];
    if (css.startsWith("/*", i)) i = endOfComment(css, i);
    else if (sign === '"' || sign === "'") {
      const end = endOfString(css, i);
      const text = plain(css.slice(i + 1, css[end - 1] === sign && end > i + 1 ? end - 1 : end));
      put(IMAGES.test(inside.at(-1)) ? "address" : "string", text);
      i = end;
    } else if (at(NUMBER, css, i)) {
      const number = at(NUMBER, css, i);
      i += number.length;
      const unit = css[i] === "%" ? "%" : at(WORD, css, i);
      i += unit.length;
      put("number", Number(number), { unit: unit.toLowerCase() });
    } else if (sign === "#") {
      const word = at(WORD, css, i + 1);
      put("hash", `#${word}`);
      i += 1 + word.length;
    } else if (at(WORD, css, i)) {
      const word = at(WORD, css, i);
      i += word.length;
      if (css[i] !== "(") {
        put("word", plain(word));
        continue;
      }
      const name = plain(word).toLowerCase();
      put("function", name);
      i++;
      const rest = /[^]\s*/y;
      rest.lastIndex = i - 1;
      const next = i - 1 + rest.exec(css)[0].length;
      if (name === "url" && css[next] !== '"' && css[next] !== "'") {
        let end = next;
        while (end < css.length && css[end] !== ")") end += css[end] === "\\" ? 2 : 1;
        put("address", plain(css.slice(next, end)).trim());
        i = end + 1;
      } else inside.push(name);
    } else {
      if (sign === "(") inside.push("");
      if (sign === ")") inside.pop();
      if (sign === "," || sign === "/") put("sign", sign);
      i++;
    }
  }
  return parts;
}

export const addressesIn = (parts) => parts.filter((part) => part.type === "address").map((part) => part.value);
export const functionsIn = (parts) => parts.filter((part) => part.type === "function" && part.value.startsWith("--")).map((part) => `${part.value}()`);
export const variablesIn = (parts) => parts.filter((part) => part.type === "word" && part.value.startsWith("--") && part.inside.at(-1) === "var").map((part) => part.value);

// What a property holds that has to come from the theme.
export function kindsOf(property) {
  if (/mask|clip-path/.test(property)) return []; // The colors of a mask are never seen.
  if (/^(box|text)-shadow$/.test(property)) return ["color", "shadow"];
  if (/radius$/.test(property)) return ["radius"];
  if (property === "font") return ["size", "family"];
  if (property === "font-size") return ["size"];
  if (property === "font-family") return ["family"];
  if (/^(backdrop-)?filter$/.test(property)) return ["color", "shadow"];
  if (/(^|-)color$|^(fill|stroke|-webkit-text-stroke|background(-image)?|border.*|outline|column-rule|list-style(-image)?|text-decoration|text-emphasis)$/.test(property)) return ["color"];
  return [];
}

const WIDE = /^(inherit|initial|unset|revert|revert-layer)$/i;
const OF_THE_TEXT = /^(|%|em|ex|ch|cap|ic|lh)$/; // These follow the size around them.
const COLOR = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|device-cmyk)$/;
const SIZES = /^((xx?x?|x)-(small|large)|small|medium|large)$/i;
const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|math|emoji|fangsong)$/i;
const FONT_WORDS = /^(normal|italic|oblique|bold|bolder|lighter|small-caps|((ultra|extra|semi)-)?(condensed|expanded)|smaller|larger|(xx?x?|x)-(small|large)|small|medium|large)$/i;
const MATH = /^(calc|min|max|clamp)$/;

const written = ({ value, unit = "" }) => `${value}${unit}`;

// The parts of a value that do not come from the theme, as they are written. A word in `color` may be the name of a
// color or not, which only the browser knows.
const FOREIGN = {
  color: (parts) =>
    parts.flatMap((part, i) => {
      if (part.type === "hash" && /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(part.value)) return [{ text: part.value, isFallback: isFallback(part) }];
      if (part.type === "function" && COLOR.test(part.value) && !/^from$/i.test(parts[i + 1]?.value)) return [{ text: colorText(parts, i), isFallback: isFallback(part) }];
      if (part.type === "word" && !part.value.startsWith("--") && !WIDE.test(part.value) && !/^(currentcolor|transparent)$/i.test(part.value)) return [{ text: part.value, word: true, isFallback: isFallback(part) }];
      return [];
    }),
  size: (parts) =>
    parts
      .filter((part, i) => (part.type === "number" ? part.value && !OF_THE_TEXT.test(part.unit) && !isLeading(parts, i) : part.type === "word" && SIZES.test(part.value)))
      .map((part) => ({ text: written(part), isFallback: isFallback(part) })),
  family: (parts) => {
    const hasVariable = variablesIn(parts).length > 0;
    return parts.filter((part) => part.type === "string" || (part.type === "word" && !part.value.startsWith("--") && !WIDE.test(part.value) && !FONT_WORDS.test(part.value) && !(hasVariable && GENERIC.test(part.value)))).map((part) => ({ text: part.value, isFallback: isFallback(part) }));
  },
  radius: (parts) => {
    const hasVariable = variablesIn(parts).length > 0; // calc(var(--radius-box) - 1px) fits an inner corner to an outer one.
    return parts.filter((part) => part.type === "number" && part.value && !(part.unit === "%" ? part.value === 50 : OF_THE_TEXT.test(part.unit)) && !(hasVariable && part.inside.some((name) => MATH.test(name)))).map((part) => ({ text: written(part), isFallback: isFallback(part) }));
  },
  // Without blur it is a line, and lines are free. A calculation is a length, and so is a variable between two of them; before
  // the first it can as well be the color.
  shadow: (parts) => {
    let [lengths, waiting] = [0, 0];
    return parts.flatMap((part) => {
      const place = part.inside.filter((name) => name !== "drop-shadow");
      if (part.value === "drop-shadow" || (part.type === "sign" && part.value === "," && !place.length)) [lengths, waiting] = [0, 0];
      if (place.length) return [];
      if (part.type === "function" && part.value === "var") waiting = lengths ? 1 : 0;
      const isLength = part.type === "number" || (part.type === "function" && MATH.test(part.value));
      if (!isLength) return [];
      lengths += 1 + waiting;
      waiting = 0;
      return lengths === 3 && part.type === "number" && part.value > 0 ? [{ text: `${written(part)} of blur` }] : [];
    });
  },
};
const isFallback = (part) => part.inside.includes("var");
const isLeading = (parts, i) => parts[i - 1]?.type === "sign" && parts[i - 1].value === "/";

// A color function as a person would look for it. The browser writes colors with # as rgb(…).
function colorText(parts, i) {
  const own = [];
  for (let k = i + 1; k < parts.length && parts[k].inside.length > parts[i].inside.length; k++) if (parts[k].type === "number") own.push(parts[k]);
  if (/^rgba?$/.test(parts[i].value) && own.length === 3 && own.every(({ unit }) => !unit)) return `#${own.map(({ value }) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
  return `${parts[i].value}(${own.map(written).join(" ")})`;
}

export const foreignIn = (kind, parts) => FOREIGN[kind](parts);
