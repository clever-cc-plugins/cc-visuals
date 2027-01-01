// Reads CSS colors and converts them to sRGB.

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

function hslToRgb([h, s, l]) {
  const [saturation, lightness] = [clamp(s, 0, 100) / 100, clamp(l, 0, 100) / 100];
  const strength = saturation * Math.min(lightness, 1 - lightness);
  return [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return lightness - strength * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });
}

// Matrices by Björn Ottosson, as in CSS Color 4.
function oklabToRgb([L, a, b]) {
  const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((n) => n ** 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((n) => (n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055));
}

const SPACES = {
  srgb: (rgb) => rgb,
  hsl: hslToRgb,
  oklab: oklabToRgb,
  oklch: ([l, c, h]) => oklabToRgb([l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]),
};

// `components` as in DTCG. Resolves to null for a color space that is not supported.
// Colors that sRGB cannot show are cut off per channel, which is what Chromium does too.
export function toHex(colorSpace, components) {
  if (!Object.hasOwn(SPACES, colorSpace)) return null;
  const rgb = SPACES[colorSpace](components.map((c) => (c === "none" ? 0 : c)));
  return `#${rgb.map((n) => Math.round(clamp(n, 0, 1) * 255).toString(16).padStart(2, "0")).join("")}`;
}

// JavaScript writes a small number with an exponent, such as 1e-7.
export const decimalsOf = (part) => {
  const [digits, exponent = 0] = String(part).split("e");
  return Math.max(0, (digits.split(".")[1] ?? "").length - exponent);
};
// Degrees and percent; all other components go from 0 to 1.
const isLarge = (colorSpace, i) => colorSpace === "hsl" || (colorSpace === "oklch" && i === 2);
// The colors at the corners of what rounded components can have been. `decimals` says for each component how exact it is.
function corners(colorSpace, components, decimals) {
  const around = (part, i) => {
    const half = 0.5 / 10 ** Math.max(isLarge(colorSpace, i) ? 0 : 2, decimals[i]);
    return part === "none" ? [0] : [part - half, part, part + half];
  };
  const [first, second, third] = components.map(around);
  return first.flatMap((one) => second.flatMap((two) => third.map((three) => [one, two, three])));
}
// Whether sRGB can show a color, so that its hex code is the color itself. Strong colors of sRGB lie a little outside once
// their components are rounded, so the color counts as inside if it can have been there before.
export function isInSrgb(colorSpace, components) {
  if (!Object.hasOwn(SPACES, colorSpace)) return false;
  // A tool rounds the components from 0 to 1 alike, and 0.250 arrives as 0.25.
  const alike = Math.max(...components.filter((part, i) => !isLarge(colorSpace, i)).map(decimalsOf));
  const colors = corners(colorSpace, components, components.map((part, i) => (isLarge(colorSpace, i) ? decimalsOf(part) : alike))).map(SPACES[colorSpace]);
  return [0, 1, 2].every((i) => Math.min(...colors.map((rgb) => rgb[i])) < 1.001 && Math.max(...colors.map((rgb) => rgb[i])) > -0.001);
}
// Whether a code of six digits can be the color of components that may be rounded: it has to lie between the colors that
// the components can have been, give or take 1, because some tools cut the code off instead of rounding it. Each component
// is as exact as its own decimals, or as `decimals` if they are more.
export function canBe(colorSpace, components, hex, decimals = 0) {
  const codes = corners(colorSpace, components, components.map((part) => Math.max(decimals, decimalsOf(part)))).map((color) => toHex(colorSpace, color));
  return [1, 3, 5].every((i) => {
    const channel = (code) => parseInt(code.slice(i, i + 2), 16);
    const possible = codes.map(channel);
    return channel(hex) >= Math.min(...possible) - 1 && channel(hex) <= Math.max(...possible) + 1;
  });
}

const round = (n) => Number(n.toFixed(4));
const DEGREES = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };
const NUMBER = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?$/i;

// A reader for one component: `one` is the value of a plain 1, `full` that of 100 %.
const amount = (one, full, low = -Infinity, high = Infinity) => (number, unit) => {
  if (unit && unit !== "%") return null;
  return round(clamp(unit ? (number / 100) * full : number * one, low, high));
};
const hue = (number, unit) => (unit === "%" ? null : round((((number * DEGREES[unit ?? "deg"]) % 360) + 360) % 360));
const channel = amount(1 / 255, 1, 0, 1);
const share = amount(1, 100, 0, 100);
const alphaValue = amount(1, 1, 0, 1);

const FUNCTIONS = {
  rgb: ["srgb", [channel, channel, channel]],
  hsl: ["hsl", [hue, share, share]],
  oklab: ["oklab", [amount(1, 1, 0, 1), amount(1, 0.4), amount(1, 0.4)]],
  oklch: ["oklch", [amount(1, 1, 0, 1), amount(1, 0.4, 0), hue]],
};

function read(part, reader) {
  if (/^none$/i.test(part)) return "none";
  const match = part.match(NUMBER);
  return match ? reader(Number(match[1]), match[2]?.toLowerCase()) : null;
}

// Turns a CSS color into a DTCG color value without `hex`. Null if it cannot be read exactly.
export function parseColor(text) {
  const hex = text.match(/^#(?:([0-9a-f]{3,4})|([0-9a-f]{6}|[0-9a-f]{8}))$/i);
  if (hex) {
    const digits = hex[2] ?? [...hex[1]].map((c) => c + c).join("");
    const [r, g, b, a] = digits.match(/../g).map((h) => round(parseInt(h, 16) / 255));
    return { colorSpace: "srgb", components: [r, g, b], ...(a === undefined ? {} : { alpha: a }) };
  }
  const call = text.match(/^(rgb|hsl|oklab|oklch)a?\(([^()]*)\)$/i);
  if (!call) return null;
  const [colorSpace, readers] = FUNCTIONS[call[1].toLowerCase()];
  const parts = call[2].trim().split(/\s*[,/]\s*|\s+/);
  if (parts.length < 3 || parts.length > 4 || (parts.length === 4 && !/[,/]/.test(call[2]))) return null;
  const components = readers.map((reader, i) => read(parts[i], reader));
  const alpha = parts[3] === undefined ? undefined : read(parts[3], alphaValue);
  if (components.includes(null) || alpha === null) return null;
  return { colorSpace, components, ...(alpha === undefined ? {} : { alpha: alpha === "none" ? 0 : alpha }) };
}

// Linear light of a hex color, from 0 to 1 per channel. Alpha is ignored.
const linear = (hex) =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });

export const luminance = (hex) => linear(hex).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

// The color seen where `front`, which may be translucent, lies on `back`.
export function over(front, back) {
  const alpha = front.length > 7 ? parseInt(front.slice(7), 16) / 255 : 1;
  const mixed = [1, 3, 5].map((i) => Math.round([front, back].map((hex) => parseInt(hex.slice(i, i + 2), 16)).reduce((f, b) => f * alpha + b * (1 - alpha))));
  return `#${mixed.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

// Contrast as in WCAG 2, from 1 to 21.
export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// What people without red or green cones see, in linear sRGB, after Viénot, Brettel and Mollon (1999).
const DICHROMACY = {
  protan: [[0.11238, 0.88762, 0], [0.11238, 0.88762, 0], [0.00401, -0.00401, 1]],
  deutan: [[0.29275, 0.70725, 0], [0.29275, 0.70725, 0], [-0.02234, 0.02234, 1]],
};

// The way into OKLab, again by Björn Ottosson.
function toOklab([r, g, b]) {
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

// Where a color lies in OKLab, from black at 0 to white at 100 in the first value. `kind` as for `distance`.
export const oklab = (hex, kind) => toOklab(kind ? DICHROMACY[kind].map((row) => row.reduce((sum, factor, i) => sum + factor * linear(hex)[i], 0)) : linear(hex)).map((v) => 100 * v);

// How different two colors look, 0 to about 100. `kind` is protan, deutan or nothing for normal vision.
export function distance(a, b, kind) {
  const [p, q] = [oklab(a, kind), oklab(b, kind)];
  return Math.hypot(...p.map((v, i) => v - q[i]));
}
