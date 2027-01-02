// Reads the custom properties of a style sheet with their place. It goes through the file sign by sign, because a
// semicolon or a brace in a comment, a text or an address ends nothing. What a browser would skip without a word is an
// error here, or a value would vanish.

import { MOST_LEVELS, ReadError, lineCounter, tooDeep } from "./read-errors.mjs";

const PART = /\s+|[\w\x80-\uffff-]+\(?|\\[^]|[^]/y; // `url(` has to be one part.
const PROPERTY = /--(?:[^\s:;,{}()[\]%>+~"'\\/]|\\[^])*/y; // It ends before every sign behind which another one can begin, so that no text is read twice.
const CLOSES = { "(": ")", "[": "]", "{": "}" };

const DECLARATION = /[*_]?[a-z-][\w-]*\s*:/iy;
const WORD_END = /[\w\x80-\uffff-]$/;
const WORD_START = /^[\w\x80-\uffff(-]/;
const MEDIA = /@(?:media|container)\b/iy;
const VARIABLE = /^((?:\$|@(?!page[ :]))[\w-]+) ?:/i; // Of Less or Sass. `@page :first` is CSS.
const HOLDS_RULES = /^@(?:media|supports|layer|container|scope|starting-style|-moz-document|variants?)(?![\w-])/i; // Outside of a style rule they hold no declarations.
const WITHOUT_BLOCK = /^@(?:import|charset|namespace|apply|config|source|reference|tailwind|use|forward)(?![\w-])|^@plugin (?:"[^"]*"|'[^']*') ./i;

// Answers with the custom properties as `found`, each { path, value, isImportant, line, start, end }, in the order of the file, and
// with the statements that are `skipped`, each { path, value, why, line }.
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
  // The text from `start` to the sign that ends it outside of all brackets, without comments and with single spaces. A
  // selector or at-rule gets the same spaces however it is written, so that one place has one name. `firstLine` is the
  // text before the first line break if it seems complete and more text follows in the next line.
  const readTo = (start, ends, { isValue = false } = {}) => {
    const open = [];
    const parts = [];
    let [isSpaced, isCut, hasBreak] = [false, false, false]; // By white space, by a comment, and by a new line anywhere before.
    MEDIA.lastIndex = start;
    const [isRule, isMedia] = [css[start] === "@", MEDIA.test(css)];
    const put = (part) => {
      const last = parts.at(-1);
      const isNeeded = isCut && (isValue || (WORD_END.test(last) && WORD_START.test(part))); // A comment parts two words, but not .a and .b.
      const isCombinator = !isValue && !isRule && !open.length && /^[>+~]$/.test(part);
      const isTight = !isValue && (part === "," || (isMedia && (part === ":" || part === ")" || last === "(")));
      if (last !== undefined && !isTight && (isSpaced || isNeeded || isCombinator)) parts.push(" ");
      [isSpaced, isCut] = [isCombinator || (!isValue && (part === "," || (isMedia && part === ":"))), false];
      parts.push(part);
    };
    // Where a declaration begins although the one before it has not ended.
    const checkEnd = (at) => {
      if (open.length || !parts.length) return;
      PROPERTY.lastIndex = at;
      const isApart = isSpaced || isCut || (/[)\]}"'%]/.test(parts.at(-1).at(-1)) && parts.at(-1)[0] !== "\\"); // Unlike in .--x and \(--x.
      const name = isApart && css.startsWith("--", at) && PROPERTY.exec(css)[0];
      if (name && css[skip(at + name.length)] === ":") fail(at, `a semicolon is missing before ${name}`);
      if (!isValue || !hasBreak) return;
      DECLARATION.lastIndex = at;
      const next = isNewLine && DECLARATION.exec(css)?.[0];
      if (next || css[at] === "{") fail(at, `a semicolon is missing before ${next || "this {"}`);
    };
    let isNewLine = false;
    let firstLine;
    for (let i = start; i < css.length; ) {
      if (!open.length && ends.includes(css[i])) return { text: parts.join(""), parts, end: i, firstLine };
      if (css.startsWith("/*", i)) {
        i = behindComment(i);
        isCut = true;
        continue;
      }
      if (!/\s/.test(css[i])) {
        checkEnd(i);
        if (isNewLine) firstLine ??= open.length || css[i] === "," || /[,>+~]$/.test(parts.at(-1)) ? "" : parts.join("");
        isNewLine = false;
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
        if (part.includes("\n")) isNewLine = hasBreak = parts.length > 0;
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
    return open.length ? fail(open.at(-1).from, "this bracket is never closed") : { text: parts.join(""), parts, end: css.length };
  };

  const [found, skipped] = [[], []];
  let nameless = 0; // Layers.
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
    const pathTo = (name) => [...blocks.map(({ place }) => place), name];
    // Reads the value behind the colon.
    const take = (name, colon) => {
      const { parts, end } = readTo(colon + 1, ";}", { isValue: true });
      const mark = parts.lastIndexOf("!"); // An escaped one is another part.
      const isImportant = mark >= 0 && /^! ?important$/i.test(parts.slice(mark).join(""));
      const value = (isImportant ? parts.slice(0, parts[mark - 1] === " " ? mark - 1 : mark) : parts).join("");
      found.push({ path: pathTo(name), value, isImportant, line: lineOf(start), start, end });
      i = end;
    };
    if (css.startsWith("//", i)) fail(i, "// starts no comment in CSS, so a browser skips what follows; write /* */");
    PROPERTY.lastIndex = i;
    const name = PROPERTY.exec(css)?.[0];
    const colon = name && skip(i + name.length);
    if (name && css[colon] === ":") {
      if (!blocks.length) fail(i, `${name} stands outside of any rule; put it in :root { }`);
      take(name, colon);
    } else {
      const { text, end, firstLine } = readTo(i, ";{}");
      i = end;
      if (css[i] === "{") {
        if (blocks.length >= MOST_LEVELS) throw tooDeep(lineOf(i));
        if (VARIABLE.test(text)) fail(start, `${text.slice(0, 40)} opens no rule of CSS; end it with a semicolon, or write its values as custom properties`);
        if (lacksSemicolon(text, blocks.some(({ place }) => !HOLDS_RULES.test(place)) ? firstLine : "")) fail(start, `a semicolon is missing in "${text.slice(0, 60)}", or a selector has to be written on one line`);
        const isNameless = /^@layer$/i.test(text) && ++nameless > 1; // Each is a layer of its own.
        blocks.push({ place: isNameless ? `${text} ${nameless}` : text, start });
        i++;
        continue;
      }
      const variable = text.match(VARIABLE);
      const isDeclaration = blocks.length && /^[*_]?[a-z-][\w-]* ?:/i.test(text);
      if (text && text[0] !== "@" && !variable && !isDeclaration) fail(start, `"${text.slice(0, 40)}" is neither a rule nor "name: value"`);
      if (isDeclaration && /^@property /i.test(blocks.at(-1).place) && /^initial-value ?:/i.test(text)) take("initial-value", css.indexOf(":", start)); // Also a value of a custom property.
      else if (variable || text[0] === "@") {
        const written = css.slice(start, end);
        const name = variable?.[1] ?? text.match(/^@[\w-]*/)[0];
        skipped.push({ path: pathTo(name), value: written.slice(variable ? written.indexOf(":") + 1 : name.length).trim(), why: variable ? "variables of Less and Sass are not read; write it as a custom property" : name === "@import" ? "other files are not followed; read that file as well" : "only custom properties are read, and this statement holds none", line: lineOf(start) });
      }
    }
    if (css[i] === ";") i++;
    else if (css[i] === "}") closeBlock();
  }
  if (blocks.length) fail(blocks.at(-1).start, "this block is never closed");
  return { found, skipped };
}

// Whether the text before a { is a statement that should have ended before. Where declarations can stand, `color:red` can
// be the line above a selector. It looks like `a:hover`, so what counts is that the text goes on after this line.
function lacksSemicolon(text, firstLine = "") {
  const isLayers = /^@layer /i.test(text) && text.slice(7).split(",").some((name) => name.trim().includes(" "));
  return WITHOUT_BLOCK.test(text) || isLayers || /^[*_]?[a-z-][\w-]* ?: /i.test(text) || /^[*_]?[a-z-][\w-]* ?:(?!:)/i.test(firstLine);
}

function skipSpace(css, i) {
  while (i < css.length && /\s/.test(css[i])) i++;
  return i;
}
