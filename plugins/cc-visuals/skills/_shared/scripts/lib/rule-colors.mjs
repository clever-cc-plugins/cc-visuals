// Finds the color codes in a document with rules. In finished work a short code in Markdown is mostly a ticket, but rules are
// about colors, so here it counts where it is meant as one.

import { colorsIn, hexOf } from "./find-colors.mjs";

const LINK = /(?:\]\(\s*<?|\]:\s*<?|\b(?:href|id|data-target)\s*=\s*["']?|\burl\(\s*["']?)$/i;
const COLOR = String.raw`hex|colou?rs?|\p{L}*farb(?:e|en|ton|töne)|background|hintergrund|fill|stroke|border|shadow|black|white|gr[ae]y|red|green|blue|yellow|orange|purple|violet|pink|brown|schwarz|weiß|grau|rot|grün|blau|gelb|lila|braun`;
const NAMED = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${COLOR})(?![\p{L}])`, "iu");
const BEHIND = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${COLOR})(?![\p{L}])[^.,;!?|]{0,15}$`, "iu");
const TICKET = /(?<!\p{L})(?:ticket|issue|bug|task|pull request|merge request|pr|mr|fix(?:e[sd])?|close[sd]?|see|siehe|no\.?|nr\.?)[\s`*"'(]*$/iu;
const HEAD_OF_COLORS = new RegExp(String.raw`${NAMED.source}|(?<!\p{L})(?:codes?|values?|\p{L}*werte?)(?!\p{L})`, "iu"); // Of a column.
const HEAD_OF_TICKETS = /^[^\p{L}]*(?:tickets?|issues?|bugs?|tasks?|stor(?:y|ies)|pull requests?|merge requests?|prs?|mrs?|id|no|nr|number|nummer|vorgang|aufgabe)[^\p{L}]*$/iu;
const WORD = /^#(?:add|bad|bed|dad|fab|fad|fed|bead|beef|cafe|dead|deaf|deed|face|fade|feed)$/i; // Often the name of an element.
const ANY_CODE = /(?<![\p{L}\p{N}_&/#-])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\p{L}\p{N}_]|-[\p{L}\p{N}_])/giu;
const BETWEEN = /^[\s`*"'(),/&]*(?:and|und|or|oder)?[\s`*"'(),/&]*$/i; // Two codes of a list, as in "Colors: #…, #… and #…".
const LONGEST = 200; // Of what is read before a code.

const isDelimiter = (line) => /^[\s|:-]{3,500}$/.test(line) && line.includes("-") && line.includes("|");

const HTML_CELL = /<t[dh]\b[^<>]*>[^<>]*$/i;

const headsIn = (line) =>
  line.replace(/^\s*\|/, "").split("|").map((cell) => cell.slice(0, LONGEST)).map((cell) => ({ isOfColors: HEAD_OF_COLORS.test(cell), isOfTickets: HEAD_OF_TICKETS.test(cell) }));

// The places of code marks in a line, each [start, end].
const marksIn = (line) => [...line.matchAll(/(?<!`)(`{1,3})(?!`)([^`]+)\1(?!`)/g)].map(({ 0: whole, index }) => [index, index + whole.length]);

// The short codes in each line.
function* shortCodes(text) {
  const lines = text.split("\n");
  let [fence, heads] = [undefined, undefined]; // `heads` are the cells in the first line of a table.
  for (const [i, line] of lines.entries()) {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (mark && (!fence || mark.startsWith(fence))) {
      fence = fence ? undefined : mark;
      continue;
    }
    if (isDelimiter(line) && lines[i - 1]?.includes("|")) heads = headsIn(lines[i - 1]);
    else if (!line.includes("|")) heads = undefined;
    const isRow = heads !== undefined || /^\s*\|/.test(line);
    const marks = marksIn(line);
    let at = 0; // The mark that is open or comes next.
    let isOfColors; // Asked only if it matters, and once for a line.
    const namesColor = () => (isOfColors ??= NAMED.test(line));
    let column = /^\s*\|/.test(line) ? -1 : 0;
    let [end, isListed] = [0, false]; // Of the code before, and whether a word for a color stands before it.
    for (const { 0: code, index } of line.matchAll(ANY_CODE)) {
      const before = line.slice(Math.max(0, index - LONGEST), index);
      const between = line.slice(end, index);
      end = index + code.length;
      column += between.split("|").length - 1;
      isListed = (isListed && between.length < 20 && BETWEEN.test(between)) || BEHIND.test(before);
      if (code.length > 5) continue; // colorsIn finds these.
      const head = heads?.[column];
      const isNumber = /^#\d+$/.test(code) && !/^#(\d)\1+$/.test(code); // It could be a ticket. Three times the same digit is a gray.
      const isUnclear = isNumber || WORD.test(code);
      const after = line.slice(index + code.length, index + code.length + 20);
      if (head?.isOfTickets || LINK.test(before) || (isNumber && TICKET.test(before)) || /^(?:\s*\{|[.:][a-z-])/i.test(after)) continue;
      while (marks[at]?.[1] <= index) at++;
      const isMeant =
        (marks[at]?.[0] < index && !WORD.test(code)) ||
        isListed ||
        ((isRow || HTML_CELL.test(before)) && (!isUnclear || head?.isOfColors || namesColor())) ||
        (fence !== undefined && /[:=][^;{}]*$/.test(before) && (!isUnclear || NAMED.test(before) || /--[\w-]+\s*:[^;{}]*$/.test(before)));
      if (isMeant) yield { text: code, hex: hexOf(code), line: i + 1 };
    }
  }
}

// As colorsIn gives them: a color that cannot be compared has no `hex`. White and black by name are words like any other.
export function ruleColorsIn(content) {
  const text = content.replace(/(?<=#[0-9a-f]{3,8})\/(?=#[0-9a-f]{3})/gi, " "); // Codes with a slash between them are a list.
  const short = [...shortCodes(text)];
  const key = ({ text: code, line }) => `${line} ${code}`;
  const taken = new Set(short.map(key));
  const others = colorsIn(text, ".md", { all: true }).filter((color) => !/^(?:white|black)$/i.test(color.text) && !taken.has(key(color)));
  return [...short, ...others].sort((a, b) => a.line - b.line);
}
