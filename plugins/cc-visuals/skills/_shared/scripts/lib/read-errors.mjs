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

export const tooDeep = (line) => new ReadError(line, `this is nested more than ${MOST_LEVELS} levels deep`);
