// Reads the text format of protocol buffers, without knowing the schema.

// Both patterns can match a text in one way only, or a text that cannot be read would be tried in every way.
const SPACE = /(?:\s|#[^\n]*(?:\n|$))*/y; // Also comments.
// A string in either kind of quotes, a bare value, a mark, or the end.
const TOKEN = /("[^"\\\n]*(?:\\.[^"\\\n]*)*"|'[^'\\\n]*(?:\\.[^'\\\n]*)*')|([\w.+-]+)|([{}<>:,;]|$)/y;
const ESCAPE = /(\\(?:[0-7]{1,3}|x[\da-fA-F]{1,2}|u[\da-fA-F]{4}|U[\da-fA-F]{8}|.))/;
const LETTERS = { a: 7, b: 8, f: 12, n: 10, r: 13, t: 9, v: 11, "\\": 92, "'": 39, '"': 34, "?": 63 };
const DEPTH = 20;

// Gives an object with a list for each field name, of the strings of its values or of objects of the same kind.
// Throws a SyntaxError that names the line for anything it cannot read.
export function parseTextFormat(text) {
  let at = 0;
  let token = { at };
  const fail = (what) => {
    throw new SyntaxError(`line ${text.slice(0, token.at).split("\n").length}: ${what}`);
  };
  const next = () => {
    SPACE.lastIndex = at;
    SPACE.exec(text);
    token = { at: SPACE.lastIndex }; // Where the line of an error is counted to.
    TOKEN.lastIndex = SPACE.lastIndex;
    const match = TOKEN.exec(text) ?? fail("this cannot be read");
    [, token.string, token.word, token.mark] = match;
    at = TOKEN.lastIndex;
  };
  // The bytes of a string: an escape in octal or hex is one byte of UTF-8, not a character.
  const bytes = (string) =>
    string.slice(1, -1).split(ESCAPE).map((part, i) => {
      if (i % 2 === 0) return Buffer.from(part);
      const [, octal, hex, point, letter] = part.match(/^\\(?:([0-7]+)|x(.+)|[uU](.+)|(.))$/);
      const code = octal ? parseInt(octal, 8) : hex ? parseInt(hex, 16) : point ? parseInt(point, 16) : LETTERS[letter];
      if (code === undefined || code > (point ? 0x10ffff : 0xff)) fail(`unknown escape ${part}`);
      return point ? Buffer.from(String.fromCodePoint(code)) : Buffer.from([code]);
    });
  const message = (close, depth) => {
    const fields = Object.create(null); // No field name is special.
    for (next(); token.mark !== close; ) {
      const name = token.word;
      if (!/^[A-Za-z_]\w*$/.test(name ?? "")) fail(token.mark === "" ? "a block is not closed" : "a field name is expected");
      next();
      const colon = token.mark === ":";
      if (colon) next();
      let value;
      if (token.mark === "{" || token.mark === "<") {
        if (depth === DEPTH) fail("blocks are nested too deep");
        value = message(token.mark === "{" ? "}" : ">", depth + 1);
        next();
      } else if (colon && token.word !== undefined) {
        value = token.word;
        next();
      } else if (colon && token.string) {
        const parts = [];
        for (; token.string; next()) for (const part of bytes(token.string)) parts.push(part); // Adjacent strings are one.
        value = Buffer.concat(parts).toString("utf8");
      } else fail("a value is expected");
      (fields[name] ??= []).push(value);
      if (token.mark === "," || token.mark === ";") next();
    }
    return fields;
  };
  return message("", 0);
}
