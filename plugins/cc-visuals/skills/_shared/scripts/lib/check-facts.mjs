// Numbers inside names such as H2O are no claims. Other scripts may attach a number to a word: 約40隻.
const NAME = "[\\p{sc=Latn}\\p{sc=Grek}\\p{sc=Cyrl}\\d]";
const DATE_OR_VERSION = /^\d{1,4}([./-])\d{1,2}\1\d{1,4}$/;
// A date or version has one kind of mark. 1.5-2.5 is a range of two numbers.
const TOKEN = new RegExp(`(?<!${NAME}|\\d[.,])\\d{1,4}([./-])\\d{1,2}\\1\\d{1,4}(?!\\d|\\1\\d|[.,]\\d)|(?<!${NAME})\\d+(?:[.,]\\d+)*`, "gu");

// How a language writes numbers: its decimal mark, and whether spaces separate thousands.
function marksOf(language) {
  const [locale = "en"] = Intl.NumberFormat.supportedLocalesOf(language);
  const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn" }).formatToParts(1234567.5);
  const mark = (type) => parts.find((p) => p.type === type)?.value ?? "";
  return { decimal: mark("decimal"), spaced: /^\s$/.test(mark("group")) };
}

// Digits of every script as 0 to 9. Unicode keeps each set of ten in one ascending run.
const plainDigits = (text) =>
  text.replace(/(?![0-9])\p{Nd}/gu, (digit) => {
    let first = digit.codePointAt(0);
    while (/\p{Nd}/u.test(String.fromCodePoint(first - 1))) first--;
    return String((digit.codePointAt(0) - first) % 10);
  });

const plain = (whole, fraction = "") => String(Number(`${whole.replace(/[.,]/g, "")}.${fraction || 0}`));

function normalize(token, decimal) {
  if (DATE_OR_VERSION.test(token)) return [token];
  const marks = token.match(/[.,]/g) ?? [];
  if (!marks.length) return [plain(token)];
  const last = Math.max(token.lastIndexOf("."), token.lastIndexOf(","));
  const asDecimal = [plain(token.slice(0, last), token.slice(last + 1))];
  // Two kinds of marks: the last one is the decimal mark.
  if (new Set(marks).size > 1) return asDecimal;
  // One kind: it separates thousands if it stands before groups of three (in India also of two)
  // and is not the decimal mark of the language.
  const isGrouped = new RegExp(`^[1-9]\\d{0,2}(?:\\${marks[0]}\\d{2,3})*\\${marks[0]}\\d{3}$`).test(token);
  if (marks.length > 1) return isGrouped ? [plain(token)] : token.split(marks[0]).map((n) => plain(n)); // Otherwise a list: 1,2,3
  return isGrouped && marks[0] !== decimal ? [plain(token)] : asDecimal;
}

// The signs a number is shown with: "-" with a minus sign or in brackets, "+" without. A dash can also stand between
// two numbers or after a word, so "Hull - 12" is both.
function signsOf(before, after) {
  const [, lead, dash] = before.match(/(^|[^])([-\u2212\u2012\u2013\ufe63\uff0d])[\s\u00a0]?[^\d\s\p{L}]?[\s\u00a0]?$/u) ?? [];
  const ahead = before.slice(0, before.lastIndexOf(dash)).trimEnd();
  const between = dash && (/[\d%\p{Sc}]$/u.test(ahead) || /[\p{L}\d]/u.test(lead));
  const trailing = /^[-\u2212](?![\d\p{L}])/u.test(after) && !dash;
  if ((/\($/.test(before) && /^\)/.test(after)) || trailing) return ["-"];
  if (!dash || between) return ["+"];
  return !ahead || dash === "\u2212" ? ["-"] : ["+", "-"];
}

// The numbers a reader sees, in one normal form. Numbers inside names and list markers are left out.
export const extractNumbers = (text, language, decimal) => readNumbers(text, language, decimal).map(({ number }) => number);

function readNumbers(text, language, decimal = marksOf(language).decimal) {
  let clean = plainDigits(text)
    .replace(/^\s*\d+[.)]\s/gm, "")
    .replace(/(?<=\d)\u066b(?=\d)/g, decimal) // Arabic decimal mark.
    .replace(/(?<=\d)[\u066c'’\u00a0\u202f\u2009](?=\d{3}(?!\d))/g, ""); // Marks that only ever separate thousands.
  if (marksOf(language).spaced) clean = clean.replace(/(?<![\d.,])\d{1,3}(?: \d{3})+(?!\d)/g, (n) => n.replaceAll(" ", ""));
  return [...clean.matchAll(TOKEN)].flatMap(({ 0: token, index }) => {
    const signs = signsOf(clean.slice(0, index), clean.slice(index + token.length));
    return normalize(token, decimal).map((number) => ({ number, signs }));
  });
}

// The same for 24.12.2026, 12/24/2026 and 2026-12-24.
function dateKey(token) {
  const parts = DATE_OR_VERSION.test(token) ? token.split(/[./-]/) : [];
  const year = parts.find((p) => p.length === 4);
  return year ? `${year}: ${parts.filter((p) => p !== year).map(Number).sort((a, b) => a - b)}` : token;
}

function readFacts(planMd) {
  const section = planMd.match(/^## Facts\s*$(.*?)(?=^## |$(?![\s\S]))/ms)?.[1] ?? "";
  return section
    .split("\n")
    .filter((line) => line.trim().startsWith("|"))
    .slice(2) // Heading and separator.
    .map((line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim()))
    .map(([fact = "", source = ""]) => ({ fact, source }));
}

// Every number the fact list of plan.md vouches for. `possible` holds readings with the marks of another language.
function numbersOfFacts(planMd, language) {
  const { decimal } = marksOf(language);
  const [known, possible, findings] = [new Set(), new Set(), []];
  for (const { fact, source } of readFacts(planMd)) {
    if (!source) findings.push({ code: "fact-without-source", severity: "block", page: 0, slot: "plan", text: fact, detail: "Name the source of this fact in plan.md, or leave the fact out." });
    addNumbers(known, extractNumbers(fact, language));
    // A fact copied from a source in another language: 1.200 can be 1200 or 1.2.
    for (const number of extractNumbers(fact, language, decimal === "," ? "." : ",")) possible.add(number);
  }
  return { known, possible, findings };
}

function addNumbers(known, numbers) {
  for (const number of numbers) {
    known.add(dateKey(number));
    if (dateKey(number) !== number) for (const part of number.split(/[./-]/)) known.add(plain(part)); // The date may be written out.
  }
}

// `visibleText` lists what the pages show: { page, slot, text, structural }, where `structural` holds the step numbers
// that may appear without a fact. Findings in the post text and the document title have page 0.
export function checkFacts({ planMd, postMd, visibleText, language, series }) {
  const { known, possible, findings } = numbersOfFacts(planMd, language);
  // "2 of 3" in any language and order: both numbers close together, with no sentence mark between them.
  const between = "[^\\d\\n.:;!?。：；！？]{1,10}";
  const numbering = series && new RegExp(`(?<!\\d)(?:${series.part}${between}${series.of}|${series.of}${between}${series.part})(?!\\d)`, "gu");
  for (const { page, slot, text, structural = "" } of [...visibleText, { page: 0, slot: "post", text: postMd }]) {
    const claims = extractNumbers(numbering ? plainDigits(text).replace(numbering, "") : text, language);
    const steps = extractNumbers(structural, language);
    for (const number of new Set(claims)) {
      if (known.has(dateKey(number)) || steps.includes(number)) continue;
      const add = (code, severity, detail) => findings.push({ code, severity, page, slot, text: number, detail });
      if (possible.has(number)) add("number-ambiguous", "warn", "The fact list has this number with marks that mean another number in the language of the post. Check it, and write the fact as the post does.");
      else add("number-unsourced", "block", "This number is not in the fact list of plan.md. Add it with its source, or remove it.");
    }
  }
  return findings;
}

// Everything up to the end of a comment, also of one that is never closed.
const withoutComments = (text) => text.split("<!--").map((part, i) => (i === 0 ? part : part.includes("-->") ? part.slice(part.indexOf("-->") + 3) : "")).join("");

// Alternative texts, captions and notes of graphics that already stand in the text would vouch for themselves.
function withoutGraphics(markdown) {
  // With its address, or with the name of one that stands elsewhere: ![Boats](boats.png), ![Boats][boats], ![Boats].
  // No two parts of the expression fit the same letters, or a broken image could take minutes.
  const image = /!\[(?:\\.|[^\]\\\n]|\](?!\()|\n(?!\s*\n))*\]\((?:<[^<>\n]*>|<(?![^<>\n]*>)|[^()<\n]|\([^()\n]*\))*\)|!\[(?:\\.|[^[\]\\\n]|\n(?!\s*\n))*\](?:\[[^\]\n]*\])?(?!\()/;
  // A caption is set in italics, or begins with a numbered label in bold: **Fig. 2: Boats.**
  const caption = /[ \t]*\n\s*(?:([_*])(?![_*\s])(?:(?!\n\s*\n).)*?\1[ \t]*(?=\n|$(?![^]))|\*\*[^*\n]*\d[^*\n]*\*\*(?:(?!\n\s*\n).)*)/;
  return withoutComments(markdown.replace(/\r\n/g, "\n"))
    .replace(new RegExp(`(?:${image.source})(?:${caption.source})?`, "gs"), "")
    .replace(/<figcaption\b.*?<\/figcaption>|<img\b[^>]*>/gis, "")
    .replace(/(?:^[ \t]*>.*(?:\n|$(?![^])))+/gm, (quote) => (/`[^`\n]+\.(svg|png|pdf)`/i.test(quote) ? "" : quote));
}

// The same for one graphic. Its numbers may also come from the text it stands in. Values of a chart need a visible
// label; points may be named in the text or the fact list instead.
export function checkGraphicFacts({ visibleText, values, sourceText, planMd, language }) {
  const { known, possible, findings } = numbersOfFacts(planMd, language);
  addNumbers(known, extractNumbers(withoutGraphics(sourceText), language));
  const shown = new Set(); // Each number with its sign.
  const reported = new Set();
  for (const { slot, text, structural = "", isMetadata = false } of visibleText) {
    const steps = extractNumbers(structural, language);
    for (const { number, signs } of readNumbers(text, language)) {
      if (!isMetadata) for (const sign of signs) shown.add(sign + number);
      if (known.has(dateKey(number)) || steps.includes(number) || reported.has(number)) continue;
      reported.add(number);
      const add = (code, severity, detail) => findings.push({ code, severity, page: 1, slot, text: number, detail });
      if (possible.has(number)) add("number-ambiguous", "warn", "The fact list has this number with marks that mean another number in the language of the graphic. Check it, and write the fact as the graphic does.");
      else add("number-unsourced", "block", "This number stands neither in the text nor in the fact list of plan.md. Correct it, or add it there with its source.");
    }
  }
  for (const { value, chart, slot } of values) {
    const number = String(Math.abs(value));
    if ((value ? [value < 0 ? "-" : "+"] : ["-", "+"]).some((sign) => shown.has(sign + number)) || (chart === "points" && known.has(number))) continue;
    findings.push({ code: "chart-label", severity: "block", page: 1, slot, text: String(value), detail: chart === "points" ? "This value stands neither in the graphic nor in the text or the fact list." : "This value is not written in the graphic, so nobody can check the drawing. Label it with the same number, a negative one with its minus sign." });
  }
  return findings;
}

// Texts of all pages, without step numbers (data-structural) and the page number, then what only assistive
// technology and the PDF reader show: alt texts, which may repeat the step numbers, and the document title.
export async function readVisibleText(page, piece) {
  const shown = await page.evaluate(() =>
    [...document.querySelectorAll(".frame")].flatMap((frame, i) => {
      const centre = frame.querySelector(".centre").shadowRoot;
      const structural = [...centre.querySelectorAll("[data-structural]")].map((el) => el.textContent).join(" ");
      const slots = [...frame.querySelectorAll("[data-slot]:not([data-slot='page'])")].map((slot) => {
        const root = slot.querySelector(".centre")?.shadowRoot ?? slot;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const texts = [];
        while (walker.nextNode()) {
          const parent = walker.currentNode.parentElement;
          if (!parent?.closest("[data-structural], style")) texts.push(walker.currentNode.data);
        }
        return { page: i + 1, slot: slot.dataset.slot, text: texts.join(" ") };
      });
      return [...slots, { page: i + 1, slot: "alt", text: "", structural }];
    }),
  );
  const texts = shown.map((entry) => (entry.slot === "alt" ? { ...entry, text: piece.pages[entry.page - 1].alt } : entry));
  return [{ page: 0, slot: "documentTitle", text: piece.documentTitle ?? "" }, ...texts];
}
