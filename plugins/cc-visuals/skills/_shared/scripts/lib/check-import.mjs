// Checks the table that says where each statement of a brand manual went: whether it covers all pages, whether the places
// exist, and whether a token has the color that its statement gives. Whether a row says what the page says is left to a
// reader.

import { basename } from "node:path";
import { isObject } from "./assets.mjs";
import { canBe, parseColor } from "./color.mjs";
import { cssOf } from "./convert-values.mjs";
import { readForeign } from "./read-values.mjs";
import { tokenNames } from "./tokens.mjs";

const SOURCES = ["source", "pages"];
const STATEMENTS = ["#", "statement", "source", "place"];
const HEADS = "| Source | Document | Pages | or | # | Statement | Source | Place |";
const KINDS = ["token", "rules", "index", "not taken over", "question", "elsewhere"];
const PLACES = '"token: <path>", "rules: <section>", "index: <field>", "not taken over: <reason>", "question" or "elsewhere: <what>"';
const WITHOUT = /^(?:[-*+] )?pages without a statement:/i;
const PAGES = /^(?:(?:pages?|pp?\.?) ?)?(\d{1,6})(?: ?[-–—] ?(\d{1,6}))?$/i;
const MOST_SHOWN = 50; // Of each code, and of the gaps in one source.

// Marks of Markdown that change nothing about the words, such as the code marks that keep a name as it is.
const MARKS = /\\([!-/:-@[-`{-~])|[`*]/g;
const clean = (text) => (/[\\`*]/.test(text) ? text.replace(MARKS, "$1") : text).replace(/\s+/g, " ").trim();
// Comments, tags and signs by name show no words of their own.
const HIDDEN = /<!--(?:(?!<!--).)*?-->|<\/?[a-z][a-z0-9-]*(?:\s[^<>]*|\/)?>|&#?[a-z0-9]{1,40};/gi;
const isFilled = (text) => /[\p{L}\p{N}]/u.test(text.replace(HIDDEN, " "));

// Codes as they stand in a text. Six digits alone could be anything, so they count only behind the word HEX, also several
// in a row.
const SIX = "[0-9a-f]{6}";
const BETWEEN = String.raw`[^\p{L}\p{N}]{1,5}`;
// Three whole numbers, such as 1 / 2 / 3, or each behind its letter, such as R 1 G 2 B 3.
const COUNT = String.raw`\d{1,3}`;
const PLAIN = String.raw`${COUNT}(?:[\s,/.|–-]{1,5}${COUNT}){2}`;
const LETTERS = ["r", "g", "b"].map((letter) => String.raw`${letter}[:=\s]{0,3}${COUNT}`).join(String.raw`[\s,;/.|–-]{0,5}`);
const WHOLE = new RegExp(String.raw`^(?:s?rgb[:\s]*(?:\(\s*)?)?(?:${PLAIN}|${LETTERS})\s*\)?$`, "i");
const CODES = new RegExp(String.raw`(?<![\p{L}\p{N}&#])(?:#[0-9a-f]{3,9}|hex(?:[ -]\p{L}{1,12})?(?:${BETWEEN})?${SIX}(?:${BETWEEN}${SIX})*|(?:(?:s?rgb[:\s]*)?${LETTERS}|(?<!color\(\s?)s?rgb[:\s]*${PLAIN})(?!\s?%)|(?:s?rgb|hsl|oklab|oklch)a?\s?\([^()]*\))(?![\p{L}\p{N}]|[.,]\d)`, "giu");
const codesIn = (text) =>
  (text.match(CODES) ?? []).flatMap((code) => {
    if (!/^hex/i.test(code)) return [code];
    const [first, ...more] = code.split(new RegExp(`(?<=${SIX})${BETWEEN}(?=${SIX})`, "iu"));
    return [first, ...more.filter((each) => !/^[a-z]+$/.test(each))]; // "facade" is a word.
  });

// What speaks of an RGB code, in whatever spelling: the word, R/G/B, or three words with r, g and b before a number each.
const RGB = new RegExp(String.raw`rgb|(?<!\p{L})r ?[/,|] ?g ?[/,|] ?b(?!\p{L})|(?<!\p{L})${["r", "g", "b"].map((letter) => String.raw`${letter}\p{L}{0,8}[^\p{L}\p{N}]{0,3}\d[\d.,]{0,5}`).join(String.raw`[^\p{L}\p{N}]{0,5}`)}`, "iu");
// Whether a text speaks of HEX or RGB without a code of that kind that could be read. `answers` are [code, answer].
const isUnread = (text, answers) =>
  [[/(?<!\p{L})hex(?!ag)/iu, /^(?:#|hex|[0-9a-f]{6}$)/i], [RGB, /^s?r/i]].some(([word, kind]) => word.test(text) && !answers.some(([code, answer]) => answer !== null && kind.test(code)));

// Whether a token with the value `css` has the color of a code. Null if the code is none that can be compared. Digits
// and whole numbers are exact, all other numbers are usually printed rounded.
function isSameColor(code, css) {
  if (/^#(?:.{5}|.{7}|.{9})$/.test(code)) return false; // A digit is missing or too many.
  const final = parseColor(WHOLE.test(code) ? `rgb(${code.match(/\d+/g)})` : /^(?:hex|[0-9a-f]{6}$)/i.test(code) ? `#${code.slice(-6)}` : code.replace(/^s(?=rgb)|\s(?=\()/gi, ""));
  if (!final || /^okl[^(]*\(\s*[\d.]+%?[\s,].*%/i.test(code)) return null; // Only the first number keeps its decimals when it is in percent.
  const given = cssOf({ type: "color", final });
  const channels = (code.match(/none|[\d.]+%?/gi) ?? []).slice(0, 3); // Not the transparency behind them.
  const isExact = final.colorSpace === "srgb" && !channels.some((channel) => channel.endsWith("%"));
  return isExact ? given === css : given.slice(7) === css.slice(7) && canBe(final.colorSpace, final.components, css.slice(0, 7));
}

// What can hide the lines behind it, also in a list or a quotation.
const WITHIN = String.raw`^[\s>]*(?:(?:[-*+]|\d+[.)])\s[\s>]*)*`;
const FENCE = new RegExp(`${WITHIN}(\`{3,}|~{3,})`);
const HTML = new RegExp(`${WITHIN}<(?:/?[a-z][a-z0-9-]*(?:[\\s/>]|$)|[!?](?!--))`, "i");
const leavesCommentOpen = (line) => line.lastIndexOf("<!--") > line.lastIndexOf("-->");
const isHeading = (line) => /^ {0,3}#{1,6}\s/.test(line);

// The lines of a document with rules. Those of code, comments, HTML and the head of the file are empty. In doubt a line is
// hidden, so that a heading is refused and never invented.
function visibleLines(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  let end = lines[0].trimEnd() === "---" ? (line) => line.trimEnd() === "---" : null; // Tells the last line of what is hidden.
  return lines.map((line, i) => {
    if (end) {
      if (i && end(line)) end = null;
      return "";
    }
    const [opening, fence] = line.match(FENCE) ?? [];
    const html = line.match(HTML)?.[0];
    if (fence && (fence[0] === "~" || !line.slice(opening.length).includes("`"))) {
      const indent = opening.length - fence.length;
      end = (later) => later.slice(indent).trim().length >= fence.length && !later.replace(/^[\s>]*/, "").trimEnd().replaceAll(fence[0], "") && later.search(/[^\s>]/) >= indent;
    } else if (html) {
      const isVerbatim = /<(?:pre|script|style|textarea)\b/i.test(html);
      end = isVerbatim ? (later) => /<\/(?:pre|script|style|textarea)>/i.test(later) : (later) => !later.trim();
      if (isVerbatim && end(line)) end = null;
    } else if (/^[\s>]*(?:[-*+]\s+)?<!--/.test(line)) {
      if (leavesCommentOpen(line)) end = (later) => later.includes("-->") && !leavesCommentOpen(later);
    } else return line;
    return "";
  });
}

// The words of a heading as a reader sees them.
const nameOfSection = (text) =>
  clean(text.replace(/\[([^[\]]*)\]\([^()\s]*\)/g, "$1").replace(/(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, "").replaceAll("&amp;", "&"))
    .replace(/ #+$/, "").normalize("NFC").toLowerCase();

// A heading can also be a line of its own with a line of "=" or "-" below it. What is no plain text there is none.
const sectionsIn = (text) => {
  const lines = visibleLines(text);
  const isUnderlined = (i) => /^ {0,3}(?:=+|-+)\s*$/.test(lines[i + 1] ?? "") && !lines[i - 1]?.trim() && /^ {0,3}(?![-+*]\s|\d+[.)]\s|[>|#<])\S/.test(lines[i]);
  return lines.flatMap((line, i) => (isHeading(line) ? [nameOfSection(line.replace(/^ *#+/, ""))] : isUnderlined(i) ? [nameOfSection(line)] : []));
};

const hasPipe = (line) => /(?<!\\)\|/.test(line);
const endsRow = (line) => /(?<!\\)\|$/.test(line.trimEnd());

// Lines that belong together: a table, or a paragraph, an entry of a list or a heading. Each is { line, lines }. Every
// line counts as it stands, also where Markdown would hide it: what could hide a row is refused.
function blocksIn(lines) {
  const blocks = [];
  let block = null;
  for (const [i, line] of lines.entries()) {
    const isTable = /^ {0,3}\|/.test(line);
    if (block?.isTable && isHeading(line) && endsRow(block.lines.at(-1))) block = null;
    if (!line.trim()) block = null;
    else if (block && (block.isTable || (!isTable && !isHeading(line) && !/^\s*[-*+]\s/.test(line)))) block.lines.push(line);
    else blocks.push((block = { isTable, line: i + 1, lines: [line] }));
    if (!block?.isTable && isHeading(line)) block = null;
  }
  return blocks;
}

// The rows of a table as lists of cells. A formatter may have wrapped them: a row ends where a line ends with "|" and the
// next one begins with it. A "|" with a backslash belongs to the text.
function rowsOf({ line, lines }) {
  const rows = [];
  let isEnded = true;
  for (const [i, text] of lines.entries()) {
    if (isEnded && text.trimStart().startsWith("|")) rows.push({ line: line + i, parts: [] });
    rows.at(-1).parts.push(text);
    isEnded = endsRow(text);
  }
  return rows.map(({ line, parts }) => {
    const cells = parts.join(" ").trim().split(/(?<!\\)\|/).slice(1);
    return { line, cells: (cells.at(-1) === "" ? cells.slice(0, -1) : cells).map(clean) };
  });
}

// Whether the index has a value in the field, such as logos.main.file or fonts[0]. A group counts if something is in it.
function isInIndex(index, field) {
  let at = index;
  for (const step of field.replace(/\[(\d+)\]/g, ".$1").split(".")) {
    const isThere = Array.isArray(at) ? /^(?:0|[1-9]\d*)$/.test(step) && Number(step) < at.length : isObject(at) && Object.hasOwn(at, step);
    if (!isThere) return false;
    at = at[step];
  }
  return at !== null && (typeof at === "object" ? Object.keys(at).length > 0 : String(at).trim() !== "");
}

// The first page and the last one of each gap. `ranges` are pairs of pages.
function gapsIn(ranges, count) {
  const gaps = [];
  let next = 1;
  for (const [from, to] of [...ranges, [count + 1, count + 1]].sort(([a], [b]) => a - b)) {
    if (from > next) gaps.push([next, from - 1]);
    next = Math.max(next, to + 1);
  }
  return gaps;
}

// The places where one of `blanks`, the pages without a statement, is also one of `rows`. All are { from, to, label }.
function clashesIn(blanks, rows) {
  const clashes = [];
  const furthest = {};
  for (const range of [...blanks.map((range) => ({ ...range, kind: "blank" })), ...rows.map((range) => ({ ...range, kind: "row" }))].sort((a, b) => a.from - b.from)) {
    const other = furthest[range.kind === "row" ? "blank" : "row"];
    if (other?.to >= range.from) clashes.push({ page: range.from, [range.kind]: range.label, [other.kind]: other.label });
    if (!(furthest[range.kind]?.to >= range.to)) furthest[range.kind] = range;
  }
  return clashes;
}

const number = (n) => n.toLocaleString("en");

// Keeps the first findings of each code and counts the rest.
function collector() {
  const byCode = new Map();
  return {
    add(code, text, detail) {
      const same = byCode.get(code) ?? { shown: [], more: 0 };
      byCode.set(code, same);
      if (same.shown.length < MOST_SHOWN) same.shown.push({ code, severity: "block", page: 0, text, detail });
      else same.more++;
    },
    list: () => [...byCode].flatMap(([code, { shown, more }]) => [...shown, ...(more ? [{ code, severity: "block", page: 0, text: "", detail: `${number(more)} more findings of this kind; settle these first.` }] : [])]),
  };
}

// `system` is what loadSystem gives. Gives the findings, all of which block, the number of rows, how many of them name
// each kind of place, and those with a color that a reader has to compare.
export function checkImport(markdown, system) {
  const { add, list } = collector();
  const sources = new Map();
  const statements = [];
  const without = [];

  const addSource = (line, name, pages) => {
    const count = /^[1-9]\d{0,5}$/.test(pages) ? Number(pages) : pages.toLowerCase() === "none" ? null : undefined;
    if (!/^\p{L}[^\s,;()]{0,39}$/u.test(name) || count === undefined) add("row-incomplete", `line ${line}`, 'A source needs a name in one word of at most 40 signs that begins with a letter and has no brackets, and the number of its pages, or "none" if it has no pages.');
    else if (sources.has(name.toLowerCase())) add("row-incomplete", `line ${line}`, `The source ${name} is listed already. Give this one another name.`);
    else sources.set(name.toLowerCase(), { name, count, blanks: [], rows: [], hasRow: false });
  };

  const lines = markdown.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  for (const [i, line] of lines.entries()) {
    const what = FENCE.test(line) ? "code block" : leavesCommentOpen(line) ? "comment of several lines" : HTML.test(line) ? "piece of HTML" : null;
    if (what) add("row-incomplete", `line ${i + 1}`, `A ${what} may begin or end here, and it could hide rows. This file holds only tables and plain text, so take it out.`);
  }

  for (const block of blocksIn(lines)) {
    if (!block.isTable) {
      const loose = block.lines.findIndex(hasPipe);
      if (loose >= 0) add("row-incomplete", `line ${block.line + loose}`, 'This line has a "|" but is in no table. Begin each row with a | at the left edge, directly below the other rows, and end it with one. Rows in a list, a quotation, a comment or code are not read. In other text a | needs a backslash before it.');
      const text = clean(block.lines.join(" "));
      const source = text.replace(WITHOUT, "").replace(/\.$/, "").trim();
      if (WITHOUT.test(text) && source.toLowerCase() !== "none") without.push({ label: `line ${block.line}`, source });
      continue;
    }
    const [head, ruler, ...rows] = rowsOf(block);
    const columns = head.cells.map((cell) => cell.toLowerCase());
    const isTable = ruler?.cells.length === columns.length && ruler.cells.every((cell) => /^:?-+:?$/.test(cell));
    const wanted = isTable && [STATEMENTS, SOURCES].find((names) => names.every((name) => columns.filter((column) => column === name).length === 1));
    if (!wanted) {
      add("row-incomplete", `line ${block.line}`, `The table that begins here is not read. It needs one of these heads, with each column once, a line of hyphens below it, and no empty line between its rows: ${HEADS}. Write anything else as a list.`);
      continue;
    }
    for (const { line, cells } of rows) {
      const [first, ...others] = wanted.map((name) => cells[columns.indexOf(name)] ?? "");
      const label = wanted === STATEMENTS && isFilled(first) ? `row ${first.slice(0, 40)} (line ${line})` : `line ${line}`;
      if (wanted === STATEMENTS) statements.push(label);
      const isEmpty = (cell, i) => !wanted.includes(columns[i]) && !isFilled(cell);
      if (cells.length !== columns.length) add("row-incomplete", label, `This row has ${cells.length} cells instead of ${columns.length}. It needs a | at its beginning and its end, and a | inside a text needs a backslash before it. Text below the table needs an empty line before it.`);
      else if (cells.some(isEmpty)) add("row-incomplete", label, `Nothing stands under ${head.cells.filter((_, i) => isEmpty(cells[i], i)).map((name, i) => name || `column ${i + 1}`).join(" and ")}. Fill it, or take the column out.`);
      if (cells.length !== columns.length) continue;
      if (wanted === SOURCES) addSource(line, first, ...others);
      else statements[statements.length - 1] = { label, number: first, statement: others[0], source: others[1], place: others[2] };
    }
  }
  if (!sources.size) add("page-missing", "sources", "No source is listed, so no page can be checked. Begin with a table | Source | Document | Pages |.");
  if (!statements.length) add("row-incomplete", "statements", "There is no statement yet. Each needs a row in a table | # | Statement | Source | Place |.");

  // Notes the pages in a text such as "book 3, 5–7; chart 1" under `list` of each source. Words in brackets are remarks.
  const addPages = (label, text, list) => {
    const parts = text.replace(/\([^()]*\)/g, " ").replace(/<br ?\/?>/gi, ";").split(";").map(clean).filter(Boolean);
    for (const part of parts.length ? parts : [text]) {
      let source;
      for (const piece of part.split(",").map(clean)) {
        const [name, ...rest] = piece.split(" ");
        const named = sources.get(name.toLowerCase());
        source = named ?? source;
        if (source && list === "rows") source.hasRow = true;
        if (source?.count === null) continue; // What follows says where in the document.
        const [, first, last = first] = (named ? rest.join(" ") : piece).match(PAGES) ?? [];
        const [from, to] = [Number(first), Number(last)];
        if (!source || !first || from > to) add("row-incomplete", label, `"${piece.slice(0, 60)}" does not say where the statement stands. Write a listed source and its pages, such as "${sources.values().next().value.name} 3, 5–7", and a ; before another source.`);
        else if (from < 1 || to > source.count) add("page-missing", label, `"${piece.slice(0, 60)}" names a page that does not exist: ${source.name} has pages 1 to ${number(source.count)}.`);
        else source[list].push({ from, to, label });
      }
    }
  };
  if (sources.size) for (const { label, source } of without) addPages(label, source, "blanks");

  const sections = new Set();
  for (const file of system.rules) {
    try {
      for (const name of sectionsIn(readForeign(file))) sections.add(name);
    } catch (error) {
      add("place-unknown", basename(file), `The sections of this document cannot be looked up: ${error.message}`);
    }
  }
  const tokens = new Set(tokenNames(system.tokensJson));
  const isKnown = {
    token: (path) => tokens.has(path) || `There is no token "${path}". Name one token with its whole path.`,
    rules: (section) => sections.has(nameOfSection(section)) || `No rules document has the heading "${section}". Headings in code, HTML or a list do not count.`,
    index: (field) => isInIndex(system.index, field) || `The index has no value in the field "${field}". Name it as in logos.main or fonts[0]. A name with a dot in it cannot be given; name the group above it.`,
  };

  const uncompared = { count: 0, rows: [] }; // Rows with the token of a color in which not every kind of code could be compared.
  const compareColors = (label, path, statement, source) => {
    const token = system.tokens.get(path);
    if (token?.type !== "color") return;
    const answers = codesIn(statement).map((code) => [code, isSameColor(code, token.css)]);
    if ((answers.every(([, answer]) => answer === null) || isUnread(statement, answers)) && ++uncompared.count <= MOST_SHOWN) uncompared.rows.push(label);
    const others = answers.filter(([, answer]) => answer === false).map(([code]) => code);
    if (others.length) add("color-differs", label, `The statement (${source.slice(0, 60)}) gives ${others.slice(0, 5).join(", ")}, but ${path} is ${token.css}. Read the page again and correct what is wrong. A code that belongs to another color gets a row of its own, with the token of that color or with "rules: <section>". If both codes are meant for this color, the user decides which one counts: the other one gets a row of its own, with the place "question" or "not taken over: <the decision>".${others.some((code) => /^#\d+$/.test(code)) ? " If a number with # is no color, such as the number of an order, write it without #." : ""}`);
  };

  const places = Object.fromEntries(KINDS.map((kind) => [kind, 0]));
  for (const { label, number, statement, source, place } of statements.filter(isObject)) {
    const missing = Object.entries({ "#": number, Statement: statement, Source: source, Place: place }).flatMap(([name, text]) => (isFilled(text) ? [] : [name]));
    if (missing.length) add("row-incomplete", label, `Nothing stands under ${missing.join(" and ")}.`);
    if (sources.size && isFilled(source)) addPages(label, source, "rows");
    if (!isFilled(place)) continue;
    const [start] = place.split(":", 1);
    const [kind, what] = [start.trim().toLowerCase(), place.slice(start.length + 1).trim()];
    if (!KINDS.includes(kind)) {
      add("place-unknown", label, `"${place.slice(0, 60)}" is no place. Write ${PLACES}.`);
      continue;
    }
    places[kind]++;
    if (kind !== "question" && !isFilled(what)) add("row-incomplete", label, `"${kind}:" needs something behind it. Write ${PLACES}.`);
    else if (Object.hasOwn(isKnown, kind)) {
      const answer = isKnown[kind](what);
      if (answer !== true) add("place-unknown", label, answer.length > 300 ? `${answer.slice(0, 300)}…` : answer);
      else if (kind === "token") compareColors(label, what, statement, source);
    }
  }

  for (const { name, count, blanks, rows, hasRow } of sources.values()) {
    if (count === null) {
      if (!hasRow) add("page-missing", name, "No row names this source.");
      continue;
    }
    for (const { page, row, blank } of clashesIn(blanks, rows)) add("page-missing", `${name} ${page}`, `Page ${page} is the source of ${row}, but ${blank} names it among the pages without a statement. Take it out of one of them.`);
    const gaps = gapsIn([...blanks, ...rows].map(({ from, to }) => [from, to]), count);
    const shown = gaps.slice(0, MOST_SHOWN).map(([from, to]) => (from === to ? from : `${from}–${to}`));
    const isOne = gaps.length === 1 && gaps[0][0] === gaps[0][1];
    if (gaps.length) add("page-missing", name, `Page${isOne ? "" : "s"} ${shown.join(", ")}${gaps.length > MOST_SHOWN ? ` and ${number(gaps.length - MOST_SHOWN)} more gaps` : ""} occur${isOne ? "s" : ""} in no row. Read ${isOne ? "it" : "them"} again, and name pages that say nothing in the line "Pages without a statement: ${name} …".`);
  }
  return { findings: list(), rows: statements.length, places, uncompared };
}
