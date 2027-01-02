// Divides a text file into the parts in which colors and fonts mean different things: style sheets, style attributes, tags,
// scripts, comments and plain text. It goes through the text once and keeps every place and line where it is.

import { endOfComment, endOfString } from "./css-values.mjs";

const STYLES = [".css", ".scss", ".sass", ".less"];
const MARKUP = [".html", ".htm", ".svg", ".xml", ".vue", ".svelte", ".astro", ".php"];
const PLAIN_CSS = [".css", ".html", ".htm", ".svg", ".xml", ".php"]; // Here // begins no comment.
const LONGEST_CODE = 500; // Of an attribute in braces.

export const QUOTE = "\ue000"; // Stands for a quote that is written as &quot; or &#x27;, which ends no attribute.
const ENTITY = /&(?:quot|apos|#0{0,5}3[49]|#x0{0,5}2[27]);/gi;

export const blank = (text) => text.replace(/[^\n]/g, " ");
function blanked(text, holes) {
  const parts = [];
  let last = 0;
  for (const { start, end } of holes) {
    parts.push(text.slice(last, start), blank(text.slice(start, end)));
    last = end;
  }
  return [...parts, text.slice(last)].join("");
}

// Where a tag ends. A > in the value of an attribute does not end it. A quote or brace that is never closed is an ordinary
// sign. `open` remembers such signs for the next tags, so that nothing is searched in vain again and again.
function endOfTag(text, start, open) {
  const signs = />|=\s{0,9}(["'{])/g;
  signs.lastIndex = start;
  for (let match = signs.exec(text); match; match = signs.exec(text)) {
    const from = signs.lastIndex;
    if (match[0] === ">") return from;
    if (match[1] === "{") {
      if (from < open.braceUntil) continue;
      const end = Math.min(text.length, from + LONGEST_CODE);
      let [i, depth] = [from, 1];
      for (; depth && i < end; i++) depth += text[i] === "{" ? 1 : text[i] === "}" ? -1 : 0;
      if (depth) open.braceUntil = end;
      else signs.lastIndex = i;
    } else if (!open.quotes.has(match[1])) {
      const close = text.indexOf(match[1], from);
      if (close < 0) open.quotes.add(match[1]); // Nor is there one for any later tag.
      else signs.lastIndex = close + 1;
    }
  }
  return text.length;
}

// The same text without the words of its comments, on the same lines. Comments of scripts are not known.
export function withoutComments(content, extension) {
  const { text, regions } = divide(content, extension);
  return blanked(text, regions.filter(({ kind }) => kind === "comment"));
}

// Gives the `text` with plain quotes, its `regions`, and two forms of it in which parts of the CSS are blank: in `code` the
// comments, in `bare` also texts and what Sass puts in with #{}. A region is { kind, start, end }, and its kind "css", "style"
// for a style attribute, "tag", "script", "comment" or "text". `limit` is where the CSS around a region ends.
export function divide(content, extension) {
  const text = content.replace(ENTITY, QUOTE);
  const [regions, comments, holes] = [[], [], []];
  let last = 0;
  const put = (kind, end, limit = end) => {
    regions.push({ kind, start: last, end, limit });
    last = end;
  };
  const putCss = (limit) => {
    const [start, css] = [last, text.slice(last, limit)];
    const signs = PLAIN_CSS.includes(extension) ? /\/\*|["']|#\{[^{}\n]*\}/g : /\/\*|["']|#\{[^{}\n]*\}|(?<![^\s;{}])\/\//g;
    for (let match = signs.exec(css); match; match = signs.exec(css)) {
      const { 0: sign, index } = match;
      const line = sign === "//" ? css.indexOf("\n", index) : -1;
      const end = sign === "/*" ? endOfComment(css, index) : sign === "//" ? (line < 0 ? css.length : line) : sign[0] === "#" ? index + sign.length : endOfString(css, index);
      const hole = { start: start + index, end: start + end };
      holes.push(hole);
      if (sign[0] === "/") {
        put("css", hole.start, limit);
        put("comment", hole.end);
        comments.push(hole);
      }
      signs.lastIndex = end;
    }
    put("css", limit);
  };

  if (STYLES.includes(extension)) putCss(text.length);
  else if (MARKUP.includes(extension)) {
    const open = { quotes: new Set(), braceUntil: 0 };
    const openers = /<!--|<(?:(style|script)(?=[\s>/])|[a-z])/gi;
    for (let match = openers.exec(text); match; match = openers.exec(text)) {
      put("text", match.index);
      if (match[0] === "<!--") {
        const close = text.indexOf("-->", last);
        put("comment", close < 0 ? text.length : close + 3);
      } else {
        const end = endOfTag(text, last, open);
        const tag = text.slice(last, end);
        const style = tag.match(/(?<![\w:-])style\s{0,9}=\s{0,9}(["']?)/i);
        if (style) {
          const from = style.index + style[0].length;
          const to = style[1] ? tag.indexOf(style[1], from) : from + tag.slice(from).match(/^[^\s>"'{`]*/)[0].length;
          const start = last;
          if (to >= 0) {
            put("tag", start + from);
            put("style", start + to);
          }
        }
        put("tag", end);
        if (match[1] && !tag.endsWith("/>")) {
          const closing = /^style$/i.test(match[1]) ? /<\/style/gi : /<\/script/gi;
          closing.lastIndex = end;
          const close = closing.exec(text)?.index ?? text.length;
          if (/^style$/i.test(match[1])) putCss(close);
          else put("script", close);
        }
      }
      openers.lastIndex = last;
    }
    put("text", text.length);
  } else put("text", text.length);
  return { text, regions, code: blanked(text, comments), bare: blanked(text, holes) };
}

// Gives the region of a place. Asked from front to back it goes through the list once.
export function regionFinder(regions) {
  let i = 0;
  return (index) => {
    if (index < regions[i].start) i = 0;
    while (index >= regions[i].end && i < regions.length - 1) i++;
    return regions[i];
  };
}
