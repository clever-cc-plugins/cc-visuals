// Finds color literals in the stylesheets and HTML parts of a kit.

const COLOR_VALUE = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(/i;
const COLOR_NAME =
  /\b(?:white|black|red|green|blue|yellow|orange|purple|pink|brown|gr[ae]y|navy|teal|olive|maroon|lime|aqua|cyan|magenta|fuchsia|silver|gold|beige|ivory|coral|salmon|crimson|indigo|violet|turquoise|tomato|khaki)\b/i;

const withoutComments = (css) => css.replace(/\/\*.*?\*\//gs, "");
const asDeclaration = (text) => {
  const [property, ...rest] = text.split(":");
  return { property: property.trim().toLowerCase(), value: rest.join(":").trim() };
};

// Every declaration of a stylesheet with its property and value, on all levels. An @page rule, for example,
// has declarations of its own beside the boxes in its margin.
export const declarations = (css) =>
  // Every character fits exactly one of the choices, so that a mark without its partner costs no time.
  [...withoutComments(css).matchAll(/((?:"[^"]*"|'[^']*'|url\([^)]*\)|(?!"[^"]*"|'[^']*'|url\([^)]*\))[^{};])*)([{};]|$)/g)]
    .filter(([, text, end]) => end !== "{" && text.includes(":"))
    .map(([, text]) => asDeclaration(text));

function colorIn(list) {
  for (const { property, value } of list) {
    const literal = value.replace(/var\([^)]*\)/g, "");
    const hit = literal.match(COLOR_VALUE) ?? (/color|background|border|fill|stroke|outline|shadow/.test(property) && literal.match(COLOR_NAME));
    if (hit) return hit[0];
  }
  return null;
}

// The first color literal in the innermost blocks of a stylesheet, which is all a frame has needed so far.
export const cssColor = (css) => colorIn([...withoutComments(css).matchAll(/\{([^{}]*)\}/g)].flatMap(([, block]) => block.split(";").map(asDeclaration)));

// The first color literal on any level. What stands in quotation marks is text and no color.
export const deepCssColor = (css) => colorIn(declarations(css).map(({ property, value }) => ({ property, value: value.replace(/"[^"]*"|'[^']*'/g, "") })));

export function htmlColor(html) {
  for (const [, name, value] of html.matchAll(/\s(style|fill|stroke|color|bgcolor|stop-color)\s*=\s*["']([^"']*)["']/gi)) {
    const hit = name.toLowerCase() === "style" ? cssColor(`{${value}}`) : (value.match(COLOR_VALUE) ?? value.match(COLOR_NAME))?.[0];
    if (hit) return hit;
  }
  return null;
}
