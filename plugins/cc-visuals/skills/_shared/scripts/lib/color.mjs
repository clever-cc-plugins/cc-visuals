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
