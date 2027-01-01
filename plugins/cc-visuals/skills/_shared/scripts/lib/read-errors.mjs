// What the readers of JSON, YAML and CSS have in common.

export const MOST_LEVELS = 50;

export class ReadError extends Error {
  constructor(line, message) {
    super(`line ${line}: ${message}`);
  }
}

// Says in which line a place of a text is. Asked from front to back it reads the text only once.
export function lineCounter(text) {
  let [line, next, last] = [1, text.indexOf("\n"), 0];
  return (index) => {
    if (index < last) [line, next] = [1, text.indexOf("\n")];
    for (; next >= 0 && next < index; next = text.indexOf("\n", next + 1)) line++;
    last = index;
    return line;
  };
}

// Digits and exponent of a number as it is written, so that 1.50 and 15e-1 are the same.
function digitsOf(text) {
  const match = text.length < 400 && text.match(/^[-+]?(\d*)\.?(\d*)(?:e([-+]?\d+))?$/i);
  if (!match) return null;
  const all = (match[1] + match[2]).replace(/^0+/, "");
  const digits = all.replace(/0+$/, "");
  return { digits, exponent: digits && Number(match[3] ?? 0) - match[2].length + all.length - digits.length };
}

// The number, or the text itself if it has more digits than JavaScript keeps.
export function exactNumber(text) {
  const written = digitsOf(text);
  const number = Number(text);
  const kept = written && digitsOf(number.toPrecision(Math.min(Math.max(written.digits.length, 1), 17)));
  return kept?.digits === written?.digits && kept?.exponent === written?.exponent && kept ? number : text;
}

// The lines of what a tree holds: for each Map its names, for each list its entries, or one line for all of them.
export const lineIn = (lines, container, key) => {
  const own = lines.get(container);
  return typeof own === "number" ? own : own instanceof Map ? own.get(key) : own[key];
};

export const tooDeep = (line) => new ReadError(line, `this is nested more than ${MOST_LEVELS} levels deep`);
