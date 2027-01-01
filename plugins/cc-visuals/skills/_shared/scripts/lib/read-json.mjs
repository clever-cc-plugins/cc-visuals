// Reads JSON with comments and trailing commas as Maps, lists and simple values. JSON.parse would drop the first of
// two entries with the same name without a word, and sort names that are numbers.

import { MOST_LEVELS, ReadError, exactNumber, lineCounter, tooDeep } from "./read-errors.mjs";

const SPACE = /[ \t\n\r]*/y;
const SCALAR = /(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)(?![\w.+-])/y;

// Answers with the tree and the `lines` for lineIn.
export function readJson(text) {
  const lineOf = lineCounter(text);
  const lines = new Map();
  let i = 0;
  const fail = (message, at = i) => {
    throw new ReadError(lineOf(at), at >= text.length ? `the file ends too early: ${message}` : message);
  };
  const skip = () => {
    for (;;) {
      SPACE.lastIndex = i;
      SPACE.exec(text);
      i = SPACE.lastIndex;
      const isLine = text.startsWith("//", i);
      if (!isLine && !text.startsWith("/*", i)) return;
      const end = text.indexOf(isLine ? "\n" : "*/", i + 2);
      if (end < 0 && !isLine) fail("this comment is never closed");
      i = end < 0 ? text.length : end + (isLine ? 1 : 2);
    }
  };
  const string = () => {
    const start = i;
    for (i++; text[i] !== '"'; i += text[i] === "\\" ? 2 : 1) if (i >= text.length || text[i] === "\n") fail("this text has no closing quote in its line", start);
    i++;
    try {
      return JSON.parse(text.slice(start, i));
    } catch {
      return fail('this text has a sign that JSON does not allow; write it as an escape such as "\\t"', start);
    }
  };
  const scalar = () => {
    SCALAR.lastIndex = i;
    const word = SCALAR.exec(text)?.[0];
    if (word === undefined) fail("a value is expected here: a text in double quotes, a number, true, false, null, a list or a group");
    i += word.length;
    return /^[tfn]/.test(word) ? JSON.parse(word) : exactNumber(word);
  };
  const value = (depth) => {
    if (text[i] === '"') return string();
    if (text[i] !== "{" && text[i] !== "[") return scalar();
    if (depth === MOST_LEVELS) throw tooDeep(lineOf(i));
    const isGroup = text[i] === "{";
    const [close, found] = isGroup ? ["}", new Map()] : ["]", []];
    const own = isGroup ? new Map() : [];
    lines.set(found, own);
    i++;
    for (skip(); text[i] !== close; skip()) {
      if (isGroup) {
        const start = i;
        if (text[i] !== '"') fail("a name in double quotes is expected here");
        const name = string();
        if (found.has(name)) fail(`"${name}" is there twice in the same group; remove one`, start);
        skip();
        if (text[i] !== ":") fail(`a colon is expected after "${name}"`);
        i++;
        skip();
        own.set(name, lineOf(start));
        found.set(name, value(depth + 1));
      } else {
        own.push(lineOf(i));
        found.push(value(depth + 1));
      }
      skip();
      if (text[i] === ",") i++;
      else if (text[i] !== close) fail(`a comma or ${close} is expected here`);
    }
    i++;
    return found;
  };
  skip();
  if (i < text.length && !/[{[]/.test(text[i])) fail("the file must hold a group or a list");
  const root = value(0);
  skip();
  if (i < text.length) fail("the file goes on after its end; it may hold one group or list only");
  return { root, lines };
}
