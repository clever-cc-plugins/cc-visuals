// Finds the color codes in a document with rules. In finished work a short code in Markdown is mostly a ticket, but rules are
// about colors, so here it counts where it is meant as one.

import { colorsIn, hexOf } from "./find-colors.mjs";

const LINK = /(?:\]\(\s*<?|\]:\s*<?|\b(?:href|id|data-target)\s*=\s*["']?|\burl\(\s*["']?)$/i;
const COLOR = String.raw`hex|colou?rs?|\p{L}*farb(?:e|en|ton|töne)|background|hintergrund|fill|stroke|border|shadow|black|white|gr[ae]y|red|green|blue|yellow|orange|purple|violet|pink|brown|schwarz|weiß|grau|rot|grün|blau|gelb|lila|braun`;
const NAMED = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${COLOR})(?![\p{L}])`, "iu");
const BEHIND = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${COLOR})(?![\p{L}])[^.,;!?|]{0,15}$`, "iu");
const TICKET = /(?<!\p{L})(?:ticket|issue|bug|task|pull request|merge request|pr|mr|fix(?:e[sd])?|close[sd]?|see|siehe|no\.?|nr\.?)\s*$/iu;
const ANY_CODE = /(?<![\p{L}\p{N}_&/#-])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\p{L}\p{N}_]|-[\p{L}\p{N}_])/giu;
const BETWEEN = /^[\s`*"'(),/&]*(?:and|und|or|oder)?[\s`*"'(),/&]*$/i; // Two codes of a list, as in "Colors: #…, #… and #…".
const LONGEST = 200; // Of what is read before a code.

const isDelimiter = (line) => /^[\s|:-]{3,500}$/.test(line) && line.includes("-") && line.includes("|");

// The places of code marks in a line, each [start, end].
const marksIn = (line) => [...line.matchAll(/(?<!`)(`{1,3})(?!`)([^`]+)\1(?!`)/g)].map(({ 0: whole, index }) => [index, index + whole.length]);

// The short codes in each line.
function* shortCodes(text) {
  const lines = text.split("\n");
  let [fence, header] = [undefined, undefined]; // `header` is the first line of a table.
  for (const [i, line] of lines.entries()) {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (mark && (!fence || mark.startsWith(fence))) {
      fence = fence ? undefined : mark;
      continue;
    }
    if (isDelimiter(line) && lines[i - 1]?.includes("|")) header = lines[i - 1];
    else if (!line.includes("|")) header = undefined;
    const isRow = header !== undefined || /^\s*\|/.test(line);
    const marks = marksIn(line);
    let at = 0; // The mark that is open or comes next.
    let isOfColors; // Asked only if it matters, and once for a line.
    let [end, isListed] = [0, false]; // Of the code before, and whether a word for a color stands before it.
    for (const { 0: code, index } of line.matchAll(ANY_CODE)) {
      const before = line.slice(Math.max(0, index - LONGEST), index);
      const between = line.slice(end, index);
      end = index + code.length;
      isListed = (isListed && between.length < 20 && BETWEEN.test(between)) || BEHIND.test(before);
      if (code.length > 5) continue; // colorsIn finds these.
      const digits = code.slice(1);
      const after = line.slice(index + code.length, index + code.length + 20);
      if (LINK.test(before) || TICKET.test(before) || /^(?:\s*\{|[.:][a-z-])/i.test(after)) continue;
      while (marks[at]?.[1] <= index) at++;
      const isPlain = /^\d+$/.test(digits) && !/^(\d)\1+$/.test(digits); // It could be a ticket. Three times the same digit is a gray.
      const isMeant =
        marks[at]?.[0] < index ||
        isListed ||
        (isRow && (!isPlain || (isOfColors ??= NAMED.test(line) || NAMED.test(header ?? "")))) ||
        (fence !== undefined && /[:=][^;{}]*$/.test(before) && (!isPlain || NAMED.test(before)));
      if (isMeant) yield { text: code, hex: hexOf(code), line: i + 1 };
    }
  }
}

// As colorsIn gives them: a color that cannot be compared has no `hex`. White and black by name are words like any other.
export function ruleColorsIn(text) {
  const short = [...shortCodes(text)];
  const key = ({ text: code, line }) => `${line} ${code}`;
  const taken = new Set(short.map(key));
  const others = colorsIn(text, ".md", { all: true }).filter((color) => !/^(?:white|black)$/i.test(color.text) && !taken.has(key(color)));
  return [...short, ...others].sort((a, b) => a.line - b.line);
}
