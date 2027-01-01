// Reads the custom properties of a style sheet with their place. It goes through the file sign by sign, because a
// semicolon or a brace in a comment, a text or an address ends nothing. What a browser would skip without a word is an
// error here, or a value would vanish.

import { MOST_LEVELS, ReadError, lineCounter, tooDeep } from "./read-errors.mjs";

const PART = /\s+|[\w\x80-\uffff-]+\(?|\\[^]|[^]/y; // `url(` has to be one part.
const PROPERTY = /--(?:[^\s:;{}()"'\\/]|\\[^])*/y;
const CLOSES = { "(": ")", "[": "]", "{": "}" };

// Answers with a list of { path, value, isImportant, line }, in the order of the file.
export function readCss(css) {
  const lineOf = lineCounter(css);
  const fail = (at, message) => {
    throw new ReadError(lineOf(at), message);
  };
  const behindComment = (start) => {
    const end = css.indexOf("*/", start + 2);
    return end < 0 ? fail(start, "this comment is never closed") : end + 2;
  };
  const behindString = (start) => {
    for (let i = start + 1; i < css.length && css[i] !== "\n"; i++) {
      if (css[i] === "\\") i++;
      else if (css[i] === css[start]) return i + 1;
    }
    return fail(start, "this text has no closing quote in its line");
  };
  const behindAddress = (start) => {
    for (let i = start; i < css.length; i++) {
      if (css[i] === "\\") i++;
      else if (css[i] === ")") return i + 1;
    }
    return fail(start, "this address is never closed");
  };
  const skip = (i) => {
    for (;;) {
      if (css.startsWith("/*", i)) i = behindComment(i);
      else if (i < css.length && /\s/.test(css[i])) i++;
      else return i;
    }
  };
  const blocks = []; // The open ones, { place, start }.
  // The text from `start` to the sign that ends it outside of all brackets, without comments and with single spaces.
  const readTo = (start, ends) => {
    const open = [];
    const parts = [];
    let isSpaced = false;
    const put = (part) => {
      if (isSpaced && parts.length) parts.push(" ");
      isSpaced = false;
      parts.push(part);
    };
    for (let i = start; i < css.length; ) {
      if (!open.length && ends.includes(css[i])) return { text: parts.join(""), end: i };
      if (css.startsWith("/*", i)) {
        i = behindComment(i);
        isSpaced = true;
        continue;
      }
      if (css[i] === '"' || css[i] === "'") {
        const end = behindString(i);
        put(css.slice(i, end));
        i = end;
        continue;
      }
      PART.lastIndex = i;
      const [part] = PART.exec(css);
      const from = i;
      i += part.length;
      if (/^\s/.test(part)) {
        isSpaced = true;
        continue;
      }
      if (/^url\($/i.test(part) && !/["']/.test(css[skipSpace(css, i)])) {
        i = behindAddress(i);
        put(css.slice(from, i));
        continue;
      }
      const sign = part.at(-1);
      if (part[0] !== "\\" && Object.hasOwn(CLOSES, sign)) {
        if (blocks.length + open.length >= MOST_LEVELS) throw tooDeep(lineOf(from));
        open.push({ close: CLOSES[sign], from });
      } else if (")]}".includes(part)) {
        const last = open.pop();
        if (last?.close !== part) fail(last?.from ?? from, last ? "this bracket is never closed" : `this ${part} closes nothing`);
      }
      put(part);
    }
    return open.length ? fail(open.at(-1).from, "this bracket is never closed") : { text: parts.join(""), end: css.length };
  };

  const found = [];
  let i = 0;
  const closeBlock = () => {
    if (!blocks.length) fail(i, "this } closes nothing");
    blocks.pop();
    i++;
  };
  for (;;) {
    i = skip(i);
    if (i >= css.length) break;
    const start = i;
    const inProperty = () => blocks.at(-1)?.place.startsWith("@property ");
    const put = (name, text) => {
      const value = text.replace(/ ?! ?important$/i, "");
      found.push({ path: [...blocks.map(({ place }) => place), name], value, isImportant: value !== text, line: lineOf(start) });
    };
    if (css.startsWith("//", i)) fail(i, "// starts no comment in CSS, so a browser skips what follows; write /* */");
    PROPERTY.lastIndex = i;
    const name = PROPERTY.exec(css)?.[0];
    const colon = name && skip(i + name.length);
    if (name && css[colon] === ":") {
      if (!blocks.length) fail(i, `${name} stands outside of any rule; put it in :root { }`);
      const { text, end } = readTo(colon + 1, ";}");
      put(name, text);
      i = end;
    } else {
      const { text, end } = readTo(i, ";{}");
      i = end;
      if (css[i] === "{") {
        if (blocks.length >= MOST_LEVELS) throw tooDeep(lineOf(i));
        blocks.push({ place: text, start });
        i++;
        continue;
      }
      const isDeclaration = blocks.length && /^[*_]?[a-z-][\w-]* ?:/i.test(text);
      if (text && text[0] !== "@" && !isDeclaration) fail(start, `"${text.slice(0, 40)}" is neither a rule nor "name: value"`);
      if (inProperty() && /^initial-value ?:/i.test(text)) put("initial-value", text.slice(text.indexOf(":") + 1).trim()); // Also a value of a custom property.
    }
    if (css[i] === ";") i++;
    else if (css[i] === "}") closeBlock();
  }
  if (blocks.length) fail(blocks.at(-1).start, "this block is never closed");
  return found;
}

function skipSpace(css, i) {
  while (i < css.length && /\s/.test(css[i])) i++;
  return i;
}
