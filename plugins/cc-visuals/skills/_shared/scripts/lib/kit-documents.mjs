// The part of a kit that documents need. All of it is optional. The plugin knows no kind of document: which
// templates, settings and blocks exist is up to the kit alone.

import { readFileSync } from "node:fs";
import { length } from "./kit-graphics.mjs";
import { declarations, deepCssColor, htmlColor } from "./kit-lint.mjs";

const NAME = /^[a-z][a-z0-9-]*$/;
const KINDS = ["text", "date", "icon", "picture", "logo", "choice", "list"];
const TAKES = ["section", "heading", "element", "nothing"];
const PICTURES = [".jpg", ".jpeg", ".png", ".webp", ".svg"];
// What a text gives without the template asking for it.
const GIVEN = ["title", "author", "date"];
const TAKEN = [...GIVEN, "template", "world", "lang", "label", "content", "number", "wording"];
const COMPANION = /-(?:alt|part|marked)$/;
const INSTRUCTIONS = ["skip", "contents", "opening", "page-break", "sources"];
// Which kinds of blocks can stand in an automatic place.
const PLACES = [
  [/^quotation$/, ["element"]],
  [/^(?:numbered-)?heading-[1-6]$/, ["heading", "section"]],
  [/^(?:start|end)$/, ["nothing"]],
];

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isCount = (v, least) => Number.isInteger(v) && v >= least;
const matches = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1]);

function readFields(at, json, { fail, inBlock }) {
  const settings = {};
  if (!isObject(json)) fail(at, "must be an object");
  else
    for (const [name, setting] of Object.entries(json)) {
      const field = `${at}.${name}`;
      if (!NAME.test(name)) fail(field, "names use lowercase letters, digits and hyphens");
      else if (TAKEN.includes(name) || COMPANION.test(name)) fail(field, "this name has a meaning of its own");
      else if (!isObject(setting)) fail(field, "must be an object");
      else {
        const { kind, required = false, default: value = null, alt = null, options = null } = setting;
        if (!KINDS.includes(kind)) fail(`${field}.kind`, `must be one of ${KINDS.join(", ")}`);
        for (const [part, text] of Object.entries({ default: value, alt })) if (text !== null && !isText(text)) fail(`${field}.${part}`, "must be a text");
        if (kind === "list" && inBlock) fail(`${field}.kind`, "a block has no lists, because an instruction is a single line");
        if (kind === "choice" && !(Array.isArray(options) && options.length && options.every(isText))) fail(`${field}.options`, "a list of names is required");
        else if (kind === "choice" && isText(value) && !options.includes(value)) fail(`${field}.default`, "must be one of the options");
        settings[name] = { kind, required: Boolean(required), default: isText(value) ? value : null, alt, options };
      }
    }
  return settings;
}

// Reads one HTML part. `settings` are those it may show.
function readPart(at, path, settings, tools, { needs, slots: own = [] }) {
  const { fail, file, logos, used, marked } = tools;
  const target = file(at, path, [".html"]);
  if (!target) return null;
  const html = readFileSync(target, "utf8").split(/<!--.*?-->/s).join("");
  const problem = (message) => (fail(at, message), null);
  if (html.includes("<!--")) return problem("a comment has no end, or stands inside another one");

  const forbidden = html.match(/<(script|style|link|meta|iframe|object|embed|base|form|svg)\b/i);
  if (forbidden) return problem(`<${forbidden[1]}> is not allowed here`);
  const color = htmlColor(html.replaceAll("'", "")); // Attributes stand in double quotes, so these belong to a value.
  if (color) return problem(`use a role instead of the color ${color}`);
  const slots = matches(html, /\sdata-slot="([^"]*)"/g);
  const known = [...GIVEN, ...own, ...Object.keys(settings)];
  for (const slot of new Set(slots)) {
    if (!known.includes(slot)) return problem(`slot "${slot}" is no setting, known are ${known.join(", ")}`);
    if (slots.filter((s) => s === slot).length > 1) return problem(`slot "${slot}" exists more than once`);
  }
  if (needs && !slots.includes(needs)) return problem(`slot "${needs}" is required`);

  for (const [tag, name] of html.matchAll(/<(\w+)\b(?:"[^"]*"|'[^']*'|[^'">])*>/g)) {
    // The checks below read attributes in one form only, so another form must not slip through.
    const names = tag.replace(/(?<=[a-z0-9-])="[^"]*"/g, "");
    if (/=|\s\S*[A-Z]/.test(names)) return problem(`write attributes in lower case and with double quotes, such as class="a": ${tag}`);
    const attribute = (key) => tag.match(new RegExp(`\\s${key}="([^"]*)"`))?.[1];
    const kind = settings[attribute("data-slot")]?.kind;
    const [has, note, logo, role, stroke, src] = ["data-has", "data-note", "data-logo", "data-color", "data-stroke", "src"].map(attribute);
    if (["picture", "logo"].includes(kind) && name !== "img") return problem(`the slot for a ${kind} must be an img`);
    if (kind === "list" && !["ul", "ol"].includes(name)) return problem("the slot for a list must be ul or ol");
    if (kind === "icon" && !role) return problem('the slot for an icon needs data-color="<role>"');
    if (stroke !== undefined && !/^\d+(\.\d+)?$/.test(stroke)) return problem(`data-stroke="${stroke}" must be a number, in the units of the icon`);
    if (role) used.roles.add(role);
    if (has !== undefined && !known.includes(has)) return problem(`data-has="${has}" is no setting`);
    if (note !== undefined && settings[note]?.kind !== "picture") return problem(`data-note="${note}" is no picture`);
    if (logo !== undefined && !Object.hasOwn(logos, logo)) return problem(`logo "${logo}" is not in logos`);
    if (src !== undefined) {
      if (!file(at, src, PICTURES, target)) return null;
      if (!isText(attribute("alt"))) return problem(`${src} needs an alternative text`);
    }
  }
  const notes = matches(html, /\sdata-note="([^"]*)"/g);
  const bare = marked && slots.find((slot) => settings[slot]?.kind === "picture" && !notes.includes(slot));
  if (bare) return problem(`the picture "${bare}" needs an element with data-note="${bare}", because pictures can be marked`);
  for (const word of matches(html, /\sdata-word="([^"]*)"/g)) used.words.add(word);
  return { file: target, html };
}

// `defined` collects the variables that the stylesheets of one template define.
function readStylesheet(at, path, { fail, file, used }, defined) {
  const target = file(at, path, [".css"]);
  if (!target) return null;
  const css = readFileSync(target, "utf8").replace(/\/\*.*?\*\//gs, "");
  const rule = css.match(/@(?:import|font-face)\b/i);
  if (rule) fail(at, `${rule[0]} is not allowed: list every stylesheet in css, and the fonts of the kit are always there`);
  else if (deepCssColor(css)) fail(at, `use a role instead of the color ${deepCssColor(css)}`);
  else
    for (const { property, value } of declarations(css)) {
      for (const url of matches(value, /\burl\(\s*["']?([^"')]*)/gi)) {
        if (/^background/.test(property)) return fail(at, "pictures as a background vanish in some PDF readers, use an img in the HTML part"), null;
        if (/^[a-z][a-z0-9+.-]*:|^\/\/|^#/i.test(url)) return fail(at, `"${url}" is no file of the project`), null;
        if (!file(at, url, PICTURES, target)) return null;
      }
    }
  matches(css, /(--[\w-]+)\s*:/g).forEach((name) => defined.add(name));
  for (const name of matches(css, /var\(\s*(--[\w-]+)/g)) used.variables.push([at, name, defined]);
  return target;
}

function readAutomatic(at, json, blocks, fail) {
  if (!isObject(json)) return fail(at, "must be an object"), {};
  for (const [place, name] of Object.entries(json)) {
    const takes = PLACES.find(([pattern]) => pattern.test(place))?.[1];
    if (!takes) fail(`${at}.${place}`, "must be quotation, heading-1 to heading-6, numbered-heading-1 to numbered-heading-6, start or end");
    else if (!Object.hasOwn(blocks, name)) fail(`${at}.${place}`, "must name a block of this template");
    else if (blocks[name].takes && !takes.includes(blocks[name].takes)) fail(`${at}.${place}`, `needs a block that takes ${takes.join(" or ")}`);
  }
  return json;
}

function readTemplate(name, json, tools) {
  const { fail, worlds, placements, hasPlacements } = tools;
  const at = `documents.templates.${name}`;
  if (!NAME.test(name)) return fail(at, "names use lowercase letters, digits and hyphens");
  if (!isObject(json)) return fail(at, "must be an object");
  const { use, world = null, contents = "none", contentsDepth = 2, figures = null, maxPages = 0, oneOf = [] } = json;
  if (!isText(use)) fail(`${at}.use`, "one sentence that says what this template is for");
  if (world !== null && !Object.hasOwn(worlds, world)) fail(`${at}.world`, "must name one of the worlds");

  const settings = readFields(`${at}.settings`, json.settings ?? {}, tools);
  const groups = Array.isArray(oneOf) ? oneOf : [oneOf];
  groups.forEach((group, i) => {
    if (!Array.isArray(group) || group.length < 2 || !group.every((s) => Object.hasOwn(settings, s))) fail(`${at}.oneOf[${i}]`, "a list of two or more settings of this template is required");
    else if (group.filter((s) => settings[s].default !== null).length > 1) fail(`${at}.oneOf[${i}]`, "only one of these settings can have a default");
  });

  const blocks = {};
  if (!isObject(json.blocks ?? {})) fail(`${at}.blocks`, "must be an object");
  else
    for (const [id, block] of Object.entries(json.blocks ?? {})) {
      const field = `${at}.blocks.${id}`;
      if (!NAME.test(id) || INSTRUCTIONS.includes(id)) fail(field, `names use lowercase letters, digits and hyphens, and none of ${INSTRUCTIONS.join(", ")}`);
      else if (!isObject(block)) fail(field, "must be an object");
      else {
        const { takes, place = "flow" } = block;
        if (!TAKES.includes(takes)) {
          fail(`${field}.takes`, `must be one of ${TAKES.join(", ")}`);
          blocks[id] = { takes: null, settings: {} };
          continue;
        }
        if (!["flow", "margin"].includes(place)) fail(`${field}.place`, "must be flow or margin");
        const own = readFields(`${field}.settings`, block.settings ?? {}, { ...tools, inBlock: true });
        const slots = { nothing: [], heading: ["content", "number", "wording"] }[takes] ?? ["content"];
        const part = readPart(`${field}.html`, block.html, own, tools, { needs: takes === "nothing" ? null : "content", slots });
        blocks[id] = { ...part, takes, place, settings: own };
      }
    }

  // A default shows settings beside it: those of the template, or those of the same block.
  for (const [field, own] of [[`${at}.settings`, settings], ...Object.entries(blocks).map(([id, block]) => [`${at}.blocks.${id}.settings`, block.settings])]) {
    const texts = Object.keys(own).filter((s) => ["text", "date", "choice"].includes(own[s].kind));
    const partsOf = (setting) => matches(own[setting].default ?? "", /\{([^{}]*)\}/g);
    const leadsTo = (setting, wanted, seen = new Set()) =>
      partsOf(setting).some((part) => part === wanted || (texts.includes(part) && !seen.has(part) && leadsTo(part, wanted, seen.add(part))));
    for (const setting of Object.keys(own)) {
      if (partsOf(setting).includes("label")) tools.used.labels.add(name);
      const unknown = partsOf(setting).find((part) => ![...GIVEN, "label", ...texts].includes(part));
      if (unknown !== undefined) fail(`${field}.${setting}.default`, `"{${unknown}}" is not known here`);
      else if (leadsTo(setting, setting)) fail(`${field}.${setting}.default`, "this default leads back to itself");
    }
  }

  const defined = new Set();
  const css = Array.isArray(json.css) ? json.css.map((path, i) => readStylesheet(`${at}.css[${i}]`, path, tools, defined)) : [];
  if (!css.length) fail(`${at}.css`, "at least one stylesheet is required");
  const opening = readPart(`${at}.opening`, json.opening, settings, tools, { needs: "title", slots: ["content"] });
  const automatic = readAutomatic(`${at}.automatic`, json.automatic ?? {}, blocks, fail);
  if (!["after-opening", "none"].includes(contents)) fail(`${at}.contents`, "must be after-opening or none");
  if (!isCount(contentsDepth, 1)) fail(`${at}.contentsDepth`, "a number of levels from 1 is required");
  if (figures !== null && hasPlacements && placements[figures]?.kind !== "document") fail(`${at}.figures`, "must name a placement of graphics with the kind document");
  if (!isCount(maxPages, 0)) fail(`${at}.maxPages`, "a number of pages is required, 0 for no limit");
  return { use, css, opening, world, settings, oneOf: groups, blocks, automatic, contents, contentsDepth, figures, maxPages };
}

function readPictures(json, { fail, file, folder }) {
  const at = "documents.pictures";
  if (!isObject(json)) return fail(at, "must be an object");
  const { folders: paths = [] } = json;
  if (!Array.isArray(paths)) return fail(`${at}.folders`, "a list of folders is required");
  const folders = paths.map((path, i) => folder(`${at}.folders[${i}]`, path));
  const catalogue = json.catalogue === undefined ? null : file(`${at}.catalogue`, json.catalogue, [".md", ".json", ".csv"]);
  let fallback = null;
  if (json.fallback !== undefined) {
    fallback = { file: file(`${at}.fallback.file`, json.fallback?.file, PICTURES), alt: json.fallback?.alt };
    if (!isText(fallback.alt)) fail(`${at}.fallback.alt`, "an alternative text is required");
  }
  let marked = null;
  if (json.marked !== undefined) {
    const { nameContains, word, required = false } = json.marked ?? {};
    if (!isText(nameContains)) fail(`${at}.marked.nameContains`, "the part of a file name that marks such pictures is required");
    if (!isText(word)) fail(`${at}.marked.word`, "the name of a word from language.<lang>.words is required");
    marked = { nameContains, word, required: Boolean(required) };
  }
  return { folders, catalogue, fallback, marked };
}

function readLanguages(json, { fail, used }) {
  const at = "documents.language";
  const languages = {};
  if (!isObject(json) || !Object.keys(json).length) return fail(at, "at least one language is required");
  for (const [code, entry] of Object.entries(json)) {
    const field = `${at}.${code}`;
    if (!/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(code)) fail(field, "must be a language code such as en or pt-BR");
    else if (!isObject(entry)) fail(field, "must be an object");
    else {
      const { contents, keepTogether = [] } = entry;
      const [labels, words] = ["labels", "words"].map((part) => (isObject(entry[part] ?? {}) ? (entry[part] ?? {}) : (fail(`${field}.${part}`, "must be an object"), {})));
      if (!isText(contents)) fail(`${field}.contents`, "the heading of the contents is required");
      for (const name of used.labels) if (!isText(labels[name])) fail(`${field}.labels.${name}`, "the name of this template in this language is required, because a setting shows it");
      for (const word of used.words) if (!isText(words[word])) fail(`${field}.words.${word}`, "this word is used in a template");
      if (!Array.isArray(keepTogether) || !keepTogether.every(isText)) fail(`${field}.keepTogether`, "must be a list of texts");
      languages[code] = { contents, labels, words, keepTogether };
    }
  }
  return languages;
}

// `tools` come from loadKit: fail, file(field, path, extensions, from), folder(field, path), logos, worlds,
// graphics, families, variables (names of the CSS variables of the tokens, null if they cannot be read). `roles` in the answer are the roles that the
// templates ask for.
export function readDocuments(json, tools) {
  if (json === undefined) return { documents: null, roles: [] };
  const { fail, graphics, variables, families } = tools;
  if (!isObject(json)) return fail("documents", "must be an object"), { documents: null, roles: [] };
  const used = { roles: new Set(), words: new Set(), labels: new Set(), variables: [] };
  const own = { ...tools, used, marked: json.pictures?.marked, placements: graphics?.placements ?? {}, hasPlacements: !graphics || Boolean(graphics.placements) };

  const pictures = json.pictures === undefined ? { folders: [], catalogue: null, fallback: null, marked: null } : readPictures(json.pictures, own);
  if (pictures?.marked?.word) used.words.add(pictures.marked.word);
  const templates = {};
  if (!isObject(json.templates) || !Object.keys(json.templates).length) fail("documents.templates", "at least one entry is required");
  else for (const [name, template] of Object.entries(json.templates)) templates[name] = readTemplate(name, template, own);

  const known = new Set([...(variables ?? []), ...families.map(fontVariable)]);
  // Without readable tokens or fonts, every variable would be unknown. One error is enough.
  const unreadable = (name) => (name.startsWith("--font-") ? !families.length : !variables);
  for (const [at, name, defined] of used.variables)
    if (name.startsWith("--role-")) used.roles.add(name.slice("--role-".length));
    else if (!known.has(name) && !defined.has(name) && !unreadable(name)) fail(at, `${name} is no role, no token and no font of the kit`);
  const sizes = Object.fromEntries(["minType", "edge"].map((field) => [field, length(json[field]) ?? fail(`documents.${field}`, 'a length such as "7.5pt" or "5mm" is required')]));
  return { documents: { templates, pictures, ...sizes, language: readLanguages(json.language, own) }, roles: [...used.roles] };
}

export const fontVariable = (family) => `--font-${family.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

// What someone who sets a text has to know.
export function describeDocuments({ documents, dir }) {
  if (!documents) return null;
  const plain = (settings) => Object.fromEntries(Object.entries(settings).map(([name, setting]) => [name, Object.fromEntries(Object.entries(setting).filter(([, value]) => value))]));
  const templates = Object.entries(documents.templates).map(([name, { use, world, settings, oneOf, blocks, automatic, contents, figures, maxPages }]) => [
    name,
    { use, world, settings: plain(settings), oneOf, blocks: Object.fromEntries(Object.entries(blocks).map(([id, b]) => [id, { takes: b.takes, place: b.place, settings: plain(b.settings) }])), automatic, contents, figures, maxPages },
  ]);
  const { folders, catalogue, fallback, marked } = documents.pictures;
  return { kit: dir, templates: Object.fromEntries(templates), pictures: { folders, catalogue, fallback: fallback?.file ?? null, marked }, languages: Object.keys(documents.language) };
}
