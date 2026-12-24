const LETTER_OR_DIGIT = "[\\p{L}\\d]";
const DATE_OR_VERSION = /^\d{1,4}([./-])\d{1,2}\1\d{1,4}$/;
const TOKEN = new RegExp(`(?<!${LETTER_OR_DIGIT}|\\d[.,])\\d+(?:[./-]\\d+){2}(?!\\d)|(?<!${LETTER_OR_DIGIT})\\d+(?:[.,]\\d+)*`, "gu");

const decimalMark = (language) => new Intl.NumberFormat(language).formatToParts(1.5).find((p) => p.type === "decimal").value;

function normalize(token, language) {
  if (DATE_OR_VERSION.test(token)) return token;
  const marks = [...new Set(token.match(/[.,]/g) ?? [])];
  const last = Math.max(token.lastIndexOf("."), token.lastIndexOf(","));
  const isGrouped = (part, mark) => new RegExp(`^\\d{1,3}(?:\\${mark}\\d{3})+$`).test(part);
  let whole = token;
  let fraction = "";
  // Two kinds of marks: the last one is the decimal mark. One kind: it separates thousands
  // if it is not this language's decimal mark and stands before groups of three.
  if (marks.length === 2 || (marks.length === 1 && !(isGrouped(token, marks[0]) && (marks[0] !== decimalMark(language) || token.split(marks[0]).length > 2)))) {
    whole = token.slice(0, last);
    fraction = token.slice(last + 1);
  }
  return String(Number(`${whole.replace(/[.,]/g, "")}.${fraction || 0}`));
}

// The numbers a reader sees, in one normal form. Numbers inside names (H2O) and list markers are left out.
export function extractNumbers(text, language) {
  const plain = text.replace(/^\s*\d+[.)]\s/gm, "").replace(/(?<=\d)[\u00a0\u202f\u2009](?=\d{3}(?!\d))/g, "");
  return [...plain.matchAll(TOKEN)].map(([token]) => normalize(token, language));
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

// `visibleText` lists what the pages show: { page, slot, text }. Findings in the post text have page 0.
export function checkFacts({ planMd, postMd, visibleText, language, series }) {
  const findings = [];
  const known = new Set();
  for (const { fact, source } of readFacts(planMd)) {
    if (!source) findings.push({ code: "fact-without-source", severity: "block", page: 0, slot: "plan", text: fact, detail: "Name the source of this fact in plan.md, or leave the fact out." });
    // A fact may be noted in another number format than the text uses, and a date may be written out there.
    for (const reading of [language, "en", "de"])
      for (const number of extractNumbers(fact, reading)) {
        known.add(number);
        if (DATE_OR_VERSION.test(number)) for (const part of number.split(/[./-]/)) known.add(String(Number(part)));
      }
  }
  const numbering = series && new RegExp(`(?<!\\d)${series.part}\\s*(?:/|\\p{L}{2,5})\\s*${series.of}(?!\\d)`, "gu");
  for (const { page, slot, text } of [...visibleText, { page: 0, slot: "post", text: postMd }]) {
    const claims = extractNumbers(numbering ? text.replace(numbering, "") : text, language);
    for (const number of new Set(claims))
      if (!known.has(number)) findings.push({ code: "number-unsourced", severity: "block", page, slot, text: number, detail: "This number is not in the fact list of plan.md. Add it with its source, or remove it." });
  }
  return findings;
}

// Texts of all pages, without step numbers (data-structural) and the page number.
export const readVisibleText = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".frame")].flatMap((frame, i) =>
      [...frame.querySelectorAll("[data-slot]:not([data-slot='page'])")].map((slot) => {
        const root = slot.querySelector(".centre")?.shadowRoot ?? slot;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const texts = [];
        while (walker.nextNode()) {
          const parent = walker.currentNode.parentElement;
          if (!parent?.closest("[data-structural], style")) texts.push(walker.currentNode.data);
        }
        return { page: i + 1, slot: slot.dataset.slot, text: texts.join(" ") };
      }),
    ),
  );
