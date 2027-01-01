// Reads a strict part of YAML as Maps, lists and simple values: groups and lists by indentation or on one line, and
// values in quotes or without. Everything else is an error with its line, because a wrong guess would be a wrong value.

import { MOST_LEVELS, ReadError, exactNumber, tooDeep } from "./read-errors.mjs";

const NOT_READ = {
  "&": "anchors are not read; write the value out",
  "*": "aliases are not read; write the value out, or put a text that starts with * in quotes",
  "!": "tags are not read; remove it, or put a text that starts with ! in quotes",
  "|": "text over several lines is not read; write it on one line in quotes",
  ">": "text over several lines is not read; write it on one line in quotes",
};
const ESCAPES = { 0: "\0", a: "\x07", b: "\b", t: "\t", n: "\n", v: "\v", f: "\f", r: "\r", e: "\x1b", " ": " ", '"': '"', "/": "/", "\\": "\\", N: "\x85", _: "\xa0", L: "\u2028", P: "\u2029" };
const HEX = { x: 2, u: 4, U: 8 };
const NUMBER = /^[-+]?(?:\.\d+|(?:0|[1-9]\d*)(?:\.\d*)?)(?:[eE][-+]?\d+)?$/; // Without 010, which is 8 or 10 depending on the version of YAML.

const STRANGE = /^[\s\p{Cc}\p{Cf}]|[\s\p{Cc}\p{Cf}]$/u; // White space that is no ordinary space, and signs that nobody sees.

// Only spaces, and tabs at the end, may be left out. Any other white space belongs to the text in YAML.
function trimEnd(text) {
  let end = text.length;
  while (text[end - 1] === " " || text[end - 1] === "\t") end--;
  return text.slice(0, end);
}
const trimStart = (text) => text.replace(/^ +/, "");

const isItem = (text) => text === "-" || text.startsWith("- ");
const isNothing = (text) => text === "" || text[0] === "#";

function simple(text) {
  if (/^(?:~|null|Null|NULL)$/.test(text)) return null;
  if (/^(?:true|True|TRUE)$/.test(text)) return true;
  if (/^(?:false|False|FALSE)$/.test(text)) return false;
  return NUMBER.test(text) ? exactNumber(text) : text;
}

// The text in quotes that begins at `start`, and where it ends.
function quoted(text, start, fail) {
  const quote = text[start];
  const parts = [];
  for (let i = start + 1, from = i; ; i++) {
    if (i >= text.length) fail("this text has no closing quote in its line, and text over several lines is not read");
    if (text[i] === "\\" && quote === '"') {
      parts.push(text.slice(from, i++));
      const digits = Object.hasOwn(HEX, text[i]) ? text.slice(i + 1, i + 1 + HEX[text[i]]) : null;
      if (digits !== null) {
        const sign = parseInt(digits, 16);
        if (digits.length < HEX[text[i]] || !/^[0-9a-f]+$/i.test(digits) || sign > 0x10ffff) fail(`\\${text[i]}${digits} is no sign`);
        parts.push(String.fromCodePoint(sign));
        i += digits.length;
      } else if (Object.hasOwn(ESCAPES, text[i] ?? "")) parts.push(ESCAPES[text[i]]);
      else fail(`\\${text[i] ?? ""} is not known; write \\\\ for a backslash`);
      from = i + 1;
    } else if (text[i] === quote) {
      parts.push(text.slice(from, i));
      if (quote === '"' || text[i + 1] !== "'") return { value: parts.join(""), end: i + 1 };
      from = ++i; // Two single quotes are one.
    }
  }
}

// A text without quotes, as it stands there.
function plain(text, fail) {
  if (Object.hasOwn(NOT_READ, text[0])) fail(NOT_READ[text[0]]);
  if (/^(?:[%@`,[\]{}#"']|[-?:](?: |$))/.test(text)) fail(`a text that starts with ${text[0]} has to be put in quotes`);
  if (text.includes("\t")) fail("tabs are not read; use spaces, or put the text in quotes");
  if (STRANGE.test(text)) fail("an invisible sign or a special space stands at the beginning or end of a name or value; remove it, or put the text in quotes");
  if (text.includes(": ") || text.endsWith(":")) fail("a text with a colon and a space has to be put in quotes");
  return text;
}

const isOpen = (text) => ["()", "[]", "{}"].some(([open, close]) => text.split(open).length > text.split(close).length);

// Refuses a comment that is none for the person who wrote it, because a part of the value would vanish with it.
function checkComment(comment, before, fail) {
  const color = comment.match(/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\w-])/i)?.[0];
  if (color) fail(`${color} is a comment in YAML, not a color; put the whole value in quotes`);
  if (comment.startsWith("#{")) fail("#{ starts a comment in YAML, not a reference; put the whole value in quotes");
  if (isOpen(before)) fail(`"${before.slice(0, 40)}" is cut off by a comment inside a bracket; put the whole value in quotes`);
}

// A list or group on one line that begins at `start`, and where it ends.
function oneLine(text, start, depth, lines, line, fail) {
  const STOP = /:(?=[ ,[\]{}]|$)|[,[\]{}]| #/g;
  let i = start;
  const skip = () => {
    while (text[i] === " ") i++;
  };
  const word = () => {
    if (text[i] === '"' || text[i] === "'") {
      const { value, end } = quoted(text, i, fail);
      i = end;
      skip();
      return { value, isQuoted: true };
    }
    STOP.lastIndex = i;
    const end = STOP.exec(text)?.index ?? text.length;
    const value = trimEnd(text.slice(i, end));
    if (!value && text[end] !== ":" && end < text.length) fail("a value is missing between two commas or brackets");
    if (value) plain(value, fail);
    if (isOpen(value)) fail(`"${value}" is cut at a comma; put a value with commas in quotes`);
    i = end;
    return { value };
  };
  const value = (level) => {
    if (text[i] === "{" || text[i] === "[") return container(level);
    const found = word();
    return found.isQuoted ? found.value : simple(found.value);
  };
  const container = (level) => {
    if (level >= MOST_LEVELS) throw tooDeep(line);
    const isGroup = text[i] === "{";
    const [close, found] = isGroup ? ["}", new Map()] : ["]", []];
    lines.set(found, line);
    i++;
    for (skip(); text[i] !== close; skip()) {
      if (i >= text.length) fail(`${close} is missing; a list or group in brackets has to end on its line`);
      if (isGroup) {
        const { value: name } = word();
        if (text[i] !== ":") fail(`"${name}" has no value; write "name: value", and put a reference in braces in quotes`);
        if (name === "<<") fail("<< is not read; write the values out");
        if (found.has(name)) fail(`"${name}" is there twice in the same group; remove one`);
        i++;
        skip();
        found.set(name, text[i] === "," || text[i] === close ? null : value(level + 1));
      } else found.push(value(level + 1));
      skip();
      if (text[i] === ",") i++;
      else if (text[i] !== close) fail(`a comma or ${close} is expected after "${text.slice(start, i).slice(-40)}"`);
    }
    i++;
    return found;
  };
  return { value: container(depth), end: i };
}

// The name at the beginning of a row, and what stands behind its colon. Null if the row has none.
function nameOfRow(text, fail) {
  if (text[0] === '"' || text[0] === "'") {
    const { value, end } = quoted(text, 0, fail);
    const colon = end + text.slice(end).search(/[^ ]|$/);
    return text[colon] === ":" && (text[colon + 1] ?? " ") === " " ? { name: value, rest: trimStart(text.slice(colon + 1)) } : null;
  }
  if (text[0] === "{" || text[0] === "[") return null;
  const colon = text.search(/:(?: |$)/);
  const comment = text.indexOf(" #");
  if (colon < 0 || (comment >= 0 && comment < colon)) return null;
  if (!colon) fail("a name is missing before the colon");
  const name = plain(trimEnd(text.slice(0, colon)), fail);
  if (name === "<<") fail("<< is not read; write the values out");
  return { name, rest: trimStart(text.slice(colon + 1)) };
}

const failIn = (line) => (message) => {
  throw new ReadError(line, message);
};

// `written` are the lines of the document, and `first` is the number of the first one in its file. Answers with the tree
// and the `lines` for lineIn.
export function readYaml(written, first = 1) {
  const lines = new Map();
  const rows = [];
  let hasStart = false;
  written.forEach((full, n) => {
    const line = first + n;
    if (!full.trim()) return;
    const indent = full.search(/[^ ]/);
    if (full[indent] === "\t") throw new ReadError(line, "a tab stands at the beginning of this line; use spaces");
    const text = trimEnd(full.slice(indent));
    if (STRANGE.test(String.fromCodePoint(text.codePointAt(0)))) throw new ReadError(line, "an invisible sign or a special space, such as a no-break space, stands at the beginning of this line; use ordinary spaces");
    if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?: +#|$)/i.test(text)) checkComment(text, "", failIn(line)); // A color in a line of its own.
    if (isNothing(text)) return;
    if (!indent && text[0] === "%") throw new ReadError(line, "a line that starts with % is not read; remove it");
    if (!indent && /^(?:---|\.\.\.)(?:\s|$)/.test(text)) {
      if (rows.length || hasStart || text[0] === ".") throw new ReadError(line, "only one document in a file is read; keep the first one, and put others in files of their own");
      if (!isNothing(trimStart(text.slice(3)))) throw new ReadError(line, "the values have to begin below the line with ---");
      hasStart = true;
      return;
    }
    rows.push({ line, indent, text });
  });
  if (!rows.length) throw new ReadError(first, "there are no values here");

  let at = 0;
  // What stands behind a colon or a dash, or below it.
  const valueOf = (rest, { line, indent }, depth, isList) => {
    const fail = failIn(line);
    at++;
    if (isNothing(rest)) {
      checkComment(rest, "", fail);
      const next = rows[at];
      return next && (next.indent > indent || (!isList && next.indent === indent && isItem(next.text))) ? block(depth + 1) : null;
    }
    const isQuoted = rest[0] === '"' || rest[0] === "'";
    if (!isQuoted && rest[0] !== "{" && rest[0] !== "[") {
      const comment = rest.indexOf(" #");
      const text = trimEnd(comment < 0 ? rest : rest.slice(0, comment));
      if (comment >= 0) checkComment(rest.slice(comment + 1), text, fail);
      return simple(plain(text, fail));
    }
    const { value, end } = isQuoted ? quoted(rest, 0, fail) : oneLine(rest, 0, depth + 1, lines, line, fail);
    const left = rest.slice(end).replace(/^[ \t]+/, "");
    if (!isNothing(left) || rest[end] === "#") fail(`"${left.slice(0, 40)}" follows after the end of the value; put the whole value in quotes`);
    checkComment(left, "", fail);
    return value;
  };
  const block = (depth) => {
    if (depth >= MOST_LEVELS) throw tooDeep(rows[at].line);
    const { indent, text } = rows[at];
    const isList = isItem(text);
    const found = isList ? [] : new Map();
    const own = isList ? [] : new Map();
    lines.set(found, own);
    while (at < rows.length && rows[at].indent === indent && isItem(rows[at].text) === isList) {
      const row = rows[at];
      const fail = failIn(row.line);
      if (isList) {
        own.push(row.line);
        const rest = trimStart(row.text.slice(1));
        if (isItem(rest) || (!isNothing(rest) && nameOfRow(rest, fail))) {
          rows[at] = { line: row.line, indent: indent + row.text.length - rest.length, text: rest }; // The rows below it continue this group.
          found.push(block(depth + 1));
        } else found.push(valueOf(rest, row, depth, true));
        continue;
      }
      const entry = nameOfRow(row.text, fail);
      if (!entry) fail('"name: value" is expected here, with a space after the colon; text over several lines is not read');
      if (found.has(entry.name)) fail(`"${entry.name}" is there twice in the same group; remove one`);
      own.set(entry.name, row.line);
      found.set(entry.name, valueOf(entry.rest, row, depth, false));
    }
    return found;
  };
  const root = /^[[{]/.test(rows[0].text) ? valueOf(rows[0].text, rows[0], -1, false) : block(0);
  if (at < rows.length) throw new ReadError(rows[at].line, "this line does not fit the lines above it: its indentation belongs to no group, or it continues a value, which is not read");
  return { root, lines };
}
