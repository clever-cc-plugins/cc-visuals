// The website theme of a design system: one stylesheet of CSS variables, and the files that go with it.

import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { isInside } from "./assets.mjs";
import { toWebFont } from "./fonts.mjs";
import { REQUIRED, WEBSITE } from "./roles.mjs";
import { contrastWarnings } from "./system.mjs";
import { cssName, cssString } from "./tokens.mjs";

const MODES = ["light", "dark"];
// The token groups with one variable for each token: their type, the beginning of the variable, and its value.
const same = (css) => css;
const GROUPS = {
  color: ["color", "palette", same],
  chart: ["color", "chart", same],
  font: ["fontFamily", "font", withFallbacks],
  weight: ["fontWeight", "weight", same],
  leading: ["number", "leading", same],
  tracking: ["dimension", "tracking", same],
  measure: ["number", "measure", (css) => `${css}ch`],
  space: ["dimension", "space", same],
  radius: ["dimension", "radius", same],
  shadow: ["shadow", "shadow", same],
  duration: ["duration", "duration", same],
  easing: ["cubicBezier", "easing", same],
};

// Generic families of CSS that the token reader takes for names, and puts in quotes.
const MORE_GENERIC = new Set(["ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "math", "emoji", "fangsong"].map(cssString));

// The families of a token as CSS. Only names of fonts have quotes; quotes inside them are escaped.
const familiesIn = (css) => css.match(/"[^"]*"|[\w-]+/g).map((name) => (MORE_GENERIC.has(name) ? name.slice(1, -1) : name));

// Replacement fonts stand before the generic family, which has every character.
function withFallbacks(css, { fallbackFonts }) {
  const names = familiesIn(css);
  const generic = names.findIndex((name) => !name.startsWith('"'));
  const at = generic < 0 ? names.length : generic;
  return [...new Set([...names.slice(0, at), ...fallbackFonts.map(cssString), ...names.slice(at)])].join(", ");
}

const REM = 16;
const [PHONE, DESKTOP] = [390, 1440]; // Window widths in px between which sizes grow.
const inPx = (css) => parseFloat(css) * (css.endsWith("rem") ? REM : 1);
const round = (n) => Number(n.toFixed(5));

// Maps each level with both of its sizes to { phone, desktop } in px.
function sizesOf({ tokens }) {
  const levels = new Map();
  for (const [path, { type, css, deprecated }] of tokens) {
    const [, level, end] = path.match(/^size\.web\.(.+)\.(phone|desktop)$/) ?? [];
    if (level && type === "dimension" && !deprecated) levels.set(level, { ...levels.get(level), [end]: inPx(css) });
  }
  return new Map([...levels].filter(([, { phone, desktop }]) => phone !== undefined && desktop !== undefined));
}

function fluid({ phone, desktop }) {
  const rem = (px) => `${round(px / REM)}rem`;
  if (phone === desktop) return rem(phone);
  const slope = (desktop - phone) / (DESKTOP - PHONE);
  return `clamp(${rem(Math.min(phone, desktop))}, ${rem(phone - slope * PHONE)} + ${round(slope * 100)}vw, ${rem(Math.max(phone, desktop))})`;
}

function rolesOf({ roles, tokens }, world, mode) {
  return Object.fromEntries(Object.entries(roles[world][mode]).filter(([role]) => !tokens.get(`role.${world}.${mode}.${role}`)?.deprecated));
}

// All variables: `general` maps names to values, `worlds` are { world, modes, byMode } with such a Map for each mode.
// `clashes` are errors, `leftOut` the tokens that have no place here.
function variablesOf(system) {
  const [general, states, sources, clashes, leftOut] = [new Map(), { light: new Map(), dark: new Map() }, new Map(), [], []];
  const add = (target, name, value, source, path) => {
    const other = sources.get(name);
    if (other && other.source !== source) clashes.push({ field: path, message: `${other.path} and ${path} both become ${name} in the theme; rename one of them` });
    else sources.set(name, { source, path });
    target.set(name, value);
  };
  const worlds = Object.entries(system.worlds);
  const usedModes = new Set(worlds.flatMap(([, { modes }]) => modes));
  const sizes = sizesOf(system);

  for (const [path, { type, css, deprecated }] of system.tokens) {
    const [group, ...rest] = path.split(".");
    if (deprecated || group === "role" || group === "print") continue;
    const level = path.match(/^size\.web\.(.+)\.(?:phone|desktop)$/)?.[1];
    const [state, mode, part] = rest;
    if (sizes.has(level)) add(general, cssName(`size.${level}`), fluid(sizes.get(level)), level, path);
    else if (group === "status" && type === "color" && rest.length === 3 && usedModes.has(mode)) add(states[mode], cssName(`status.${state}.${part}`), css, `${state}.${part}`, path);
    else if (Object.hasOwn(GROUPS, group) && rest.length && type === GROUPS[group][0]) add(general, cssName([GROUPS[group][1], ...rest].join(".")), GROUPS[group][2](css, system), path, path);
    else leftOut.push(path);
  }
  leftOut.push(...system.ignored.filter((name) => !/^print(\.|$| )/.test(name)));

  const inMode = (world, mode) => new Map([...Object.entries(rolesOf(system, world, mode)).map(([role, css]) => [cssName(`color.${role}`), css]), ...states[mode]]);
  const byWorld = worlds.map(([world, { modes }]) => ({ world, modes, byMode: Object.fromEntries(modes.map((mode) => [mode, inMode(world, mode)])) }));
  const changing = [...new Set(byWorld.flatMap(({ byMode }) => Object.values(byMode).flatMap((values) => [...values.keys()])))];
  return { general, worlds: byWorld, changing, clashes, leftOut };
}

// The names of all variables that a page may use.
export function themeVariables(system) {
  const { general, changing } = variablesOf(system);
  return [...changing, ...general.keys()];
}

const rule = (selectors, lines) => `${selectors.join(",\n")} {\n${lines.map((line) => `  ${line}`).join("\n")}\n}`;

const explanation = (follows, severalWorlds) =>
  [
    "/*",
    " * Generated by cc-visuals from the design system. Change the system and export again instead of editing this file.",
    ...(follows ? [' * data-theme="light" or data-theme="dark" on any element sets the mode, which otherwise follows the visitor\'s system.', " * Variables that begin with --_ are for this file only."] : []),
    ...(severalWorlds ? [' * data-world="<name>" on any element sets the world.'] : []),
    " */",
  ].join("\n");

// `fontUrl` gives the address of a font of the system, from its entry and its place in the list.
//
// The mode and the world of an element are those of the nearest elements that set them. Selectors cannot say
// "nearest", but inherited variables can: --_light is `initial` in light mode, so that var(--_light, value) gives
// the value, and empty in dark mode, so that it gives nothing. --_dark is the other way round.
export function themeCss(system, { fontUrl }) {
  const { general, worlds, changing, clashes } = variablesOf(system);
  if (clashes.length) throw new Error(clashes[0].message);
  const faces = system.fonts.flatMap((font, i) =>
    font.installed ? [] : [rule(["@font-face"], [`font-family: ${cssString(font.family)};`, `src: url(${cssString(fontUrl(font, i))});`, `font-weight: ${font.weight};`, `font-style: ${font.style};`, "font-display: swap;"])],
  );
  const blocks = [...faces, rule([":root"], [...general].map(([name, value]) => `${name}: ${value};`))];

  const follows = worlds.some(({ modes }) => modes.length > 1);
  const inner = (mode, name) => `--_${mode}-${name.replace(/^--/, "")}`;
  const isDefault = ({ world }) => world === system.defaultWorld;
  // The default world comes first, because an attribute on the root element counts as much as :root.
  for (const entry of [...worlds].sort((a, b) => isDefault(b) - isDefault(a))) {
    const { world, modes, byMode } = entry;
    const selectors = [...(isDefault(entry) ? [":root"] : []), ...(worlds.length > 1 ? [`[data-world="${world}"]`] : [])];
    // What a world lacks is `initial`, or it would inherit the color of another world.
    const lines = (mode, name) => [`${name("color-scheme")}: ${mode};`, ...changing.map((variable) => `${name(variable)}: ${byMode[mode].get(variable) ?? "initial"};`)];
    if (!follows) blocks.push(rule(selectors, lines(modes[0], (name) => name)));
    else blocks.push(rule(selectors, MODES.flatMap((mode) => lines(modes.includes(mode) ? mode : modes[0], (name) => inner(mode, name)))));
  }
  if (follows) {
    const light = ["--_light: initial;", "--_dark:;"];
    const dark = ["--_light:;", "--_dark: initial;"];
    blocks.push(
      rule([":root"], light),
      `@media (prefers-color-scheme: dark) {\n${rule([":root"], dark).replace(/^/gm, "  ")}\n}`,
      rule(['[data-theme="light"]'], light),
      rule(['[data-theme="dark"]'], dark),
      rule([":root", "[data-world]", "[data-theme]"], ["color-scheme", ...changing].map((name) => `${name}: ${MODES.map((mode) => `var(--_${mode}, var(${inner(mode, name)}))`).join(" ")};`)),
    );
  }
  return `${explanation(follows, worlds.length > 1)}\n\n${blocks.join("\n\n")}\n`;
}

const finding = (code, severity, text, detail) => ({ code, severity, page: 0, text, detail });

// Zooming by z makes the window z times narrower. WCAG 2.2, 1.4.4 asks for 200%, which some zoom step has to reach.
export function zoomProblems(system) {
  return [...sizesOf(system)].flatMap(([level, { phone, desktop }]) => {
    const size = (width) => phone + (desktop - phone) * Math.min(1, Math.max(0, (width - PHONE) / (DESKTOP - PHONE)));
    const most = Math.min(...[1440, 1920].map((width) => Math.max(...[2, 3, 4, 5].map((z) => (z * size(width / z)) / size(width)))));
    if (most >= 2 - 1e-9) return []; // A size of 0 gives no number, which does not pass either.
    return [finding("size-ignores-zoom", "block", `size.web.${level}`, `Browser zoom enlarges this size to ${Math.floor(most * 100) || 0}% at most, 200% are needed. Bring the values for phone and desktop closer together.`)];
  });
}

// Families in the tokens that are neither in the fonts of the system nor generic. CSS ignores capital letters in names.
function unknownFamilies({ tokens, fonts }) {
  const known = new Set(fonts.map(({ family }) => cssString(family).toLowerCase()));
  return [...tokens]
    .filter(([path, { type, deprecated }]) => path.startsWith("font.") && type === "fontFamily" && !deprecated)
    .flatMap(([path, { css }]) => familiesIn(css).filter((name) => name.startsWith('"') && !known.has(name.toLowerCase())).map((name) => finding("font-not-in-system", "block", path, `${path} names ${name}, which is not among the fonts of the design system. Add the font there, or take the name out.`)));
}

// What stands against a theme: `errors` name missing colors and variables with two meanings, blocking findings
// are weak pairs, sizes that ignore zoom and unknown fonts, and warnings name what the theme does not have.
export function themeProblems(system) {
  const { worlds, changing, clashes, leftOut } = variablesOf(system);
  const errors = [...clashes];
  const roles = {};
  for (const { world, modes } of worlds) {
    roles[world] = Object.fromEntries(modes.map((mode) => [mode, rolesOf(system, world, mode)]));
    for (const mode of modes) for (const role of [...REQUIRED, ...WEBSITE]) if (!Object.hasOwn(roles[world][mode], role)) errors.push({ field: `role.${world}.${mode}.${role}`, message: "a website needs this color" });
  }
  const empty = worlds.flatMap(({ world, byMode }) => Object.entries(byMode).map(([mode, values]) => [`${world} ${mode}`, changing.filter((name) => !values.has(name))])).filter(([, names]) => names.length);
  const installed = new Set(system.fonts.filter((font) => font.installed).map((font) => font.family));
  const findings = [
    ...contrastWarnings(roles, new Map([...system.tokens].filter(([, { deprecated }]) => !deprecated))).map(({ field, detail }) => finding("contrast-weak", "block", field, detail)),
    ...zoomProblems(system),
    ...unknownFamilies(system),
    ...leftOut.map((path) => finding("token-not-in-theme", "warn", path, "The theme has no variable for this token. The format says which names and types it knows.")),
    ...empty.map(([place, names]) => finding("variable-empty", "warn", place, `These variables have no value here: ${names.join(", ")}`)),
    ...[...installed].map((family) => finding("font-not-included", "warn", family, "This font is only installed here, so the theme has its name but no file. Visitors without it see the next font. If its licence allows websites, put the file into the design system.")),
  ];
  return { errors, findings };
}

// The usual names of licence files. Others, such as a receipt or a licence key, are not meant for everybody.
const LICENCE = /^(font[-_ ]?)?(licen[cs]es?|copying|ofl|ufl)([-_ ]?(ofl|ufl|mit|apache))?([-_ ]?v?\d(\.\d)?)?(\.(txt|md|html|pdf))?$/i;

// The licences of a font lie beside it, or in the folder above if there are none. In the root of the project
// a licence that does not name fonts is that of the project.
function licencesOf(font, { root }) {
  const own = dirname(font.file);
  for (const dir of [own, dirname(own)]) {
    if (!isInside(root, realpathSync(dir))) continue;
    const isRoot = realpathSync(dir) === root;
    const found = readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && LICENCE.test(entry.name) && (!isRoot || /font|ofl|ufl/i.test(entry.name)));
    if (found.length) return found.map((entry) => join(dir, entry.name));
  }
  return [];
}

// Puts a file into the Map and gives its path there. Another file of the same name gets a number, the same file is
// stored once. Some file systems do not tell capital letters from small ones.
function place(files, folder, name, extension, data) {
  for (let n = 1; ; n++) {
    const path = `${folder}/${name}${n > 1 ? `-${n}` : ""}${extension}`;
    const taken = [...files.keys()].find((other) => other.toLowerCase() === path.toLowerCase());
    if (taken && !files.get(taken).equals(data)) continue;
    if (!taken) files.set(path, data);
    return taken ?? path;
  }
}

const stem = (file) => basename(file, extname(file));
const webFonts = (system) => system.fonts.filter((font) => !font.installed);

// The files that are copied as they are: licences and logos.
function copies(system) {
  const files = new Map();
  for (const file of new Set(webFonts(system).flatMap((font) => licencesOf(font, system)))) place(files, "fonts", stem(file), extname(file), readFileSync(file));
  for (const [name, { file }] of Object.entries(system.logos)) place(files, "assets/logo", name.replace(/[^\p{L}\p{N}_-]+/gu, "-"), extname(file), readFileSync(file));
  return files;
}

// Whether the package can have a file of this name. For fonts this is only certain once they are converted.
export function mayGenerate(system, name) {
  const isFont = ({ file }) => {
    const [begin, extension] = [`fonts/${stem(file)}`, extname(name).toLowerCase()];
    return name.startsWith(begin) && [".woff2", extname(file).toLowerCase()].includes(extension) && /^(-\d+)?$/.test(name.slice(begin.length, -extension.length));
  };
  return name === "theme.css" || copies(system).has(name) || webFonts(system).some(isFont);
}

// All files of the package. `errors` name damaged fonts.
export async function themeFiles(system) {
  const [files, errors, findings, urls] = [copies(system), [], [], []];
  for (const [i, font] of system.fonts.entries()) {
    if (font.installed) continue;
    const { file } = font;
    const { data, extension, failure, damaged } = await toWebFont(file);
    if (damaged) {
      errors.push({ field: `fonts[${i}].file`, message: `"${basename(file)}" cannot be read as a font: ${damaged}` });
      continue;
    }
    if (failure) findings.push(finding("font-not-converted", "warn", basename(file), `The original file goes into the theme, which works but loads more slowly. Making a woff2 file failed: ${failure}. It needs uv and its Python packages; \`setup --documents\` names what is missing.`));
    if (!licencesOf(font, system).length) findings.push(finding("font-without-licence", "warn", basename(file), "No licence file was found beside this font or in the folder above. Most open licences ask that their text goes along. Put it there as OFL.txt or LICENSE.txt, or check that the font may be on a website."));
    urls[i] = place(files, "fonts", stem(file), extension, data).split("/").map(encodeURIComponent).join("/");
  }
  if (!errors.length) files.set("theme.css", Buffer.from(themeCss(system, { fontUrl: (_, i) => urls[i] })));
  return { files, errors, findings };
}
