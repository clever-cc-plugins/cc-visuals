import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { checkEnlarged, checkPage } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/check-page.mjs";
import { addressesIn, foreignIn, keepShorthands, kindsOf, readValue } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/css-values.mjs";
import { addressesOfSet, lintPage } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/lint-page.mjs";
import { installPageTools } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/page-tools.mjs";
import { openPage } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/page-session.mjs";
import { checkPages } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/pages.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem, exportTheme, pngSize } from "./helpers.mjs";

let browser;
let reader;
before(async () => {
  ({ browser } = await launch());
  const context = await browser.newContext({ offline: true });
  reader = await context.newPage();
});
after(() => browser?.close());

// A copy of a system with the fixture pages for it as its website.
async function website(name, change) {
  const { project, file } = copySystem(name, change);
  const site = join(project, "design-system/website");
  cpSync(fileURLToPath(new URL(`fixtures/pages/${name}`, import.meta.url)), site, { recursive: true });
  const { system, errors } = await loadSystem(file, project);
  if (!system) throw new Error(JSON.stringify(errors));
  return { system, site, file, project };
}

// The fonts of the fixtures have no Arabic, so the system names one of the machine.
const withArabic = {
  "design-system/design-system.json": (json) => {
    json.fonts.push({ family: "Noto Sans Arabic", installed: true, weight: "400 700", style: "normal", license: "OFL-1.1" });
    json.fallbackFonts = ["Noto Sans Arabic"];
  },
};

describe("good pages have no finding in any width and mode", () => {
  for (const [name, page, change, modes] of [
    ["ferry", "index.html", undefined, ["light"]],
    ["ferry", "rtl.html", withArabic, ["light"]],
    ["ferry", "trip.html", undefined, ["light"]],
    ["quarry", "index.html", undefined, ["light", "dark"]],
    ["quarry", "ja.html", undefined, ["light", "dark"]],
  ])
    test(`${name} ${page}`, async () => {
      const { system, site, file: index, project } = await website(name, change);
      await exportTheme(index, project, site);
      const started = performance.now();
      const [{ file, findings, previews }] = await checkPages(browser, system, [join(site, page)], { packageDir: site });
      const seconds = (performance.now() - started) / 1000;
      assert.deepEqual(findings, []);
      assert.equal(file, join(site, page));
      const stem = page.replace(".html", "");
      assert.deepEqual(previews.map(({ file: path, width, mode }) => [path, width, mode]), [390, 1440].flatMap((width) => modes.map((mode) => [join(site, `preview/${stem}-${width}-${mode}.png`), width, mode])));
      for (const { file: path, width } of previews) assert.equal(pngSize(readFileSync(path))[0], width);
      assert.equal(readFileSync(join(site, "preview/.gitignore"), "utf8"), "*\n");
      // Alone on the development machine it takes less than 30 s. Beside other tests or programs it takes longer.
      assert.ok(seconds < 90, `${seconds} s`);
    });
});

const sites = {};
let count = 0;
// Puts a small page into the website of a fixture, with the styles of its good page. `files` maps names to contents.
async function made(body, { name = "ferry", css = "", head = "", files = {}, lang = "en", html } = {}) {
  sites[name] ??= await website(name);
  const { system, site } = sites[name];
  const file = join(site, `case-${count++}.html`);
  writeFileSync(file, html ?? `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Case</title><link rel="stylesheet" href="theme.css"><link rel="stylesheet" href="site.css"><style>${css}</style>${head}</head><body><main><h1>Title</h1>${body}</main></body></html>`);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(site, path)), { recursive: true });
    writeFileSync(join(site, path), content);
  }
  return { system, file, packageDir: site };
}
const lint = async (body, options) => lintPage(reader, await made(body, options));
async function check(body, { width = 390, mode = "light", enlarged = false, ...options } = {}) {
  const page = await made(body, options);
  const { findings } = await lintPage(reader, page);
  const session = await openPage(browser, { ...page, width, mode });
  try {
    findings.push(...(await checkPage(session, { system: page.system, width, mode })));
    if (enlarged) findings.push(...(await checkEnlarged(session)));
    return [...findings, ...session.findings];
  } finally {
    await session.close();
  }
}
const codes = (findings) => [...new Set(findings.map((f) => f.code))];
const shape = (findings) => {
  for (const f of findings) assert.ok(f.code && ["block", "warn"].includes(f.severity) && f.text && f.detail && f.page === 1, JSON.stringify(f));
};

const long = "The water pushes against the hull, the cable holds it, and the boat slides sideways to the other bank while the skipper turns the rudder. ";

describe("a page with one mistake has exactly one kind of finding", () => {
  // Each: what is wrong, the code, the body, and the options. `about` is what the finding has to mention.
  const cases = [
    ["a picture without alternative text", "axe-image-alt", '<img src="images/mark.svg">', {}, /img/],
    ["weak text", "axe-color-contrast", '<p class="weak">Weak</p>', { css: ".weak { color: var(--color-field) }" }, /4\.5:1/],
    ["text in the color of its ground", "axe-color-contrast", '<p class="weak">Invisible</p>', { css: ".weak { color: var(--color-surface) }" }, /Invisible/],
    ["weak text in a drawing", "axe-color-contrast", '<svg width="100" height="40" role="img" aria-label="Depth"><text x="5" y="20" font-size="1em" class="weak">Depth</text></svg>', { css: ".weak { fill: var(--color-field) }" }, /4\.5:1/],
    ["targets that are too small", "axe-target-size", '<ul class="tiny"><li><a href="a.html">a</a></li><li><a href="b.html">b</a></li></ul>', { css: ".tiny { padding: 0; list-style: none } .tiny li { display: inline-block; height: 14px; line-height: 14px } .tiny a { display: inline-block; width: 12px; height: 12px }" }, /a/],
    ["a link that gets weak under the pointer", "contrast-hover", '<p><a href="a.html">Hover</a></p>', { css: "a:hover { color: var(--color-field) }" }, /Under the pointer/],
    ["a card whose text gets weak under the pointer", "contrast-hover", '<div class="card"><p>Words</p><a class="button" href="a.html">Go</a></div>', { css: ".card:hover { background: var(--color-text) }" }, /Words/],
    ["a slow change to a weak color", "contrast-hover", '<p><a class="slow" href="a.html">Slow</a></p>', { css: ".slow { transition: all 90s } .slow:hover { color: var(--color-field) }" }, /Slow/],
    ["a link that gets weak with the focus", "contrast-focus", '<p><a href="a.html">Focus</a></p>', { css: "a:focus-visible { background: var(--color-accent) }" }, /keyboard focus/],
    ["a visited link that is too weak", "contrast-visited", '<p><a href="a.html">Seen</a></p>', { css: "a:visited { color: var(--color-field) }" }, /visited/],
    ["no focus style", "focus-invisible", '<p><a href="a.html">No ring</a></p>', { css: ":focus-visible { outline: none }" }, /No ring/],
    ["a focus style without a color", "focus-invisible", '<p><a href="a.html">Clear ring</a></p>', { css: ":focus-visible { outline-color: transparent }" }, /Clear ring/],
    ["a focus style in the color of the ground", "focus-invisible", '<p><a href="a.html">Same ring</a></p>', { css: ":focus-visible { outline-color: var(--color-surface) }" }, /Same ring/],
    ["a skip link that never appears", "focus-invisible", '<a href="#x" class="away">Skip</a><p id="x">Text</p>', { css: ".away { position: absolute; left: -9999px }" }, /Skip/],
    ["a hidden field whose label does not show the focus", "focus-invisible", '<label class="choice"><input type="checkbox"><span>Yes</span></label>', { css: ".choice input:focus-visible + span { outline: none }" }, /input/],
    ["a stop below a header that stays", "focus-hidden", `<header class="top bar"><p>Head</p></header>${Array.from({ length: 30 }, (_, i) => `<p class="stop"><a href="${i}.html">Stop ${i}</a></p>`).join("")}`, { css: "html { scroll-padding: 0 } main { padding: 200px 0 0 } .bar { position: fixed; inset: 0 0 auto; height: 200px } .stop { margin: 0; height: 90px }" }, /Shift and Tab/],
    ["a stop below a bar at the bottom", "focus-hidden", '<p class="low"><a href="a.html">Below</a></p><div class="cover"><p>We use no cookies.</p></div>', { css: ".low { position: absolute; top: 850px } .cover { position: fixed; inset: auto 0 0; height: 120px; background: var(--color-field) }" }, /Below/],
    ["a page wider than the window", "scrolls-sideways", '<p class="broad">Broad</p>', { width: 320, css: ".broad { width: 500px; max-width: none }" }, /p\.broad/],
    ["text that scrolls in a box", "scrolls-sideways", `<div class="scroll" tabindex="0"><p class="line">${long}</p></div>`, { width: 320, css: ".line { white-space: nowrap; max-width: none }" }, /p\.line/],
    ["text cut off as it is", "text-cut", `<p class="cut">${long}</p>`, { css: ".cut { height: 3em; overflow: hidden }" }, /As it is/],
    ["text cut off by the window", "text-cut", `<p class="line">${long}</p>`, { width: 320, css: "body { overflow-x: hidden } .line { white-space: nowrap; max-width: none }" }, /p\.line/],
    ["text cut off with wider spacing", "text-cut", '<p class="cut">Wide</p>', { css: ".cut { width: 2.35em; overflow: hidden; white-space: nowrap }" }, /1\.4\.12/],
    ["spaced text in a script with single letters", "text-cut", '<p class="cut">abc</p>', { css: ".cut { width: 1.75em; overflow: hidden; white-space: nowrap }" }, /1\.4\.12/],
    ["text cut off when it is enlarged", "text-cut", '<p class="cut">Large text</p>', { width: 1440, enlarged: true, css: ".cut { width: 130px; height: 40px; overflow: hidden }" }, /twice/],
    ["a text cut short without a link to all of it", "text-shortened", `<main class="alone"><p class="short">${long}</p></main>`.replace(/<\/?main[^>]*>/g, ""), { css: ".short { overflow: hidden; white-space: nowrap; text-overflow: ellipsis }" }, /p\.short/],
    ["a sign that no font has", "font-foreign", "<p>Boat 🚢 約</p>", {}, /Boat/],
    ["a field in the font of the browser", "font-foreign", "<button>Send</button>", { css: "button { font-family: revert; padding: 1em }" }, /Send/],
    ["a sign from a style that no font has", "font-foreign", '<p class="mark"><b>Text</b></p>', { css: '.mark::before { content: "約" }' }, /before/],
    ["something wrong in a closed menu", "axe-image-alt", '<details><summary>Menu</summary><img src="images/mark.svg"></details>', {}, /img/],
    ["something wrong in a popover", "contrast-visited", '<button popovertarget="m">Menu</button><div id="m" popover><p><a href="a.html">Inside</a></p></div>', { css: "#m { color: var(--color-text); background: var(--color-surface) } #m a:visited { color: var(--color-field) }" }, /Inside/],
    ["a stop without a sign in a closed menu", "focus-invisible", '<details><summary>Menu</summary><p><a href="a.html">Inside</a></p></details>', { css: "p a:focus-visible { outline: none }" }, /Inside/],
    ["a skipped heading", "heading-skipped", "<h3>Third</h3>", {}, /Third/],
    ["text on a gradient", "text-on-picture", '<p class="over">Over</p>', { css: ".over { background: linear-gradient(var(--color-field), var(--color-surface)) }" }, /Over/],
    ["long lines", "line-long", `<p class="free">${long.repeat(4)}</p>`, { width: 1440, css: ".free { max-width: none }" }, /p\.free/],
    ["a stop behind a date field", "focus-invisible", '<label for="d">Day</label><input type="date" id="d"><p><a href="a.html">Behind</a></p>', { css: "p a:focus-visible { outline: none }" }, /Behind/],
    ["a ground made by a pseudo element", "contrast-unmeasured", '<p class="own">Words</p>', { css: ".own { position: relative; z-index: 0 } .own::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--color-accent) }" }, /Words/],
    ["a single weak character", "contrast-unmeasured", '<p class="one">x</p>', { css: ".one { color: var(--color-field) }" }, /p\.one/],
    ["something wrong in a dialog", "axe-image-alt", '<dialog><p>Inside</p><img src="images/mark.svg"></dialog>', {}, /mark\.svg/],
    ["a visited button that gets weak under the pointer", "contrast-visited", '<p><a class="b" href="a.html">Press</a></p>', { css: ".b { background: var(--color-accent); color: var(--color-on-accent) } .b:hover { background: var(--color-surface); color: var(--color-accent) } .b:visited { color: var(--color-on-accent) }" }, /pointer/],
    ["a visited link that gets weak with the focus", "contrast-visited", '<p><a class="b" href="a.html">Press</a></p>', { css: ".b { background: var(--color-accent); color: var(--color-on-accent) } .b:focus-visible { background: var(--color-surface); color: var(--color-accent) } .b:visited { color: var(--color-on-accent) }" }, /focus/],
    ["an outline that its box cuts off", "focus-invisible", '<div class="box"><a href="a.html">Cut ring</a></div>', { css: ".box { overflow: hidden } .box a { display: block }" }, /Cut ring/],
    ["a shadow in the color of the ground", "focus-invisible", '<p><a href="a.html">Pale</a></p>', { css: ":focus-visible { outline: none; box-shadow: 0 0 0 3px var(--color-surface) }" }, /Pale/],
    ["a field and a picture that html cuts off", "scrolls-sideways", '<label for="w">Name</label><input id="w" class="broad"><img class="broad" src="images/landing.svg" alt="A ferry">', { width: 320, css: "html { overflow-x: hidden } .broad { width: 600px; max-width: none }" }, /input#w/],
    ["a paragraph wholly below its box", "text-cut", '<div class="low"><p>One</p><p>Two</p></div>', { css: ".low { height: 50px; overflow: hidden } .low p { margin: 0; height: 50px }" }, /Two/],
    ["a form that scrolls in a box", "scrolls-sideways", '<div class="scroll" tabindex="0"><form class="broad"><label for="n">Name</label><input id="n"></form></div>', { width: 320, css: ".broad { width: 700px }" }, /form/],
    ["a ground that comes under the pointer", "contrast-unmeasured", '<p><a class="b" href="a.html">Press</a></p>', { css: ".b { position: relative; z-index: 0 } .b::before { content: ''; position: absolute; inset: 0; z-index: -1 } .b:hover::before { background: var(--color-link) }" }, /Under the pointer/],
    ["a ground that comes with the focus", "contrast-unmeasured", '<p><a class="b" href="a.html">Press</a></p>', { css: ".b { position: relative; z-index: 0 } .b::before { content: ''; position: absolute; inset: 0; z-index: -1 } .b:focus::before { background: var(--color-link) }" }, /With keyboard focus/],
    ["a gradient under the pointer", "text-on-picture", '<p><a class="b" href="a.html">Press</a></p>', { css: ".b:hover { background: linear-gradient(var(--color-field), var(--color-surface)) }" }, /Under the pointer/],
    ["a text in a drawing that gets weak under the pointer", "contrast-hover", '<a href="a.html"><svg width="100" height="40" role="img" aria-label="Depth"><text x="5" y="20" font-size="1em" class="t">Depth</text></svg></a>', { css: ".t { fill: var(--color-text) } a:hover .t { fill: var(--color-field) }" }, /Under the pointer/],
    ["a dialog that is not modal and too wide", "scrolls-sideways", '<button command="show" commandfor="d">Open</button><dialog id="d" class="broad"><p>Words</p></dialog>', { width: 320, css: ".broad { width: 36rem }" }, /dialog|Words/],
    ["the only button of a modal dialog without a focus style", "focus-invisible", '<dialog><p>Words</p><button>Close</button></dialog>', { css: "dialog button { font: inherit } dialog button:focus-visible { outline: none }" }, /Close/],
    ["a mistake in a menu of a modal dialog", "axe-image-alt", '<dialog><p>Words</p><details><summary>More</summary><img src="images/mark.svg"></details></dialog>', {}, /mark\.svg/],
    ["a mistake in a dialog of a dialog", "axe-color-contrast", '<dialog><p>Words</p><dialog><p class="weak">Weak</p></dialog></dialog>', { css: ".weak { color: var(--color-field) }" }, /Weak/],
    ["weak text in a popover of a modal dialog", "axe-color-contrast", '<dialog><p>Words</p><div popover><p class="weak">Weak</p></div></dialog>', { css: "[popover] { background: var(--color-surface) } .weak { color: var(--color-field) }" }, /Weak/],
    ["weak text in a modal dialog below its popover", "axe-color-contrast", '<dialog><p class="weak">Weak</p><div popover class="big"><p>Words</p></div></dialog>', { css: ".big { width: 100%; height: 100%; background: var(--color-surface) } .weak { color: var(--color-field) }" }, /Weak/],
    ["text in a modal dialog cut off when it is enlarged", "text-cut", '<dialog><p class="cut">Large text</p></dialog>', { width: 1440, enlarged: true, css: ".cut { width: 130px; height: 40px; overflow: hidden }" }, /twice/],
    ["a text below its box that came in with a movement", "text-cut", '<div class="low"><p>One</p><p class="in">Two</p></div>', { css: "@keyframes in { from { margin-top: 2em } } .low { height: 50px; overflow: hidden } .low p { margin: 0; height: 50px } .in { animation: in 600ms both }" }, /Two/],
    ["a text without a picture that its indent pushes out", "text-cut", '<p class="out">Words</p>', { css: ".out { text-indent: 100%; white-space: nowrap; overflow: hidden }" }, /Words|out/],
    ["a text that a hidden checkbox opens", "text-shortened", `<input type="checkbox" class="hidden" id="more"><div class="rest"><p>${long}</p></div><label for="more">Read more</label>`, { css: ".hidden { padding: 0 } .rest { max-height: 3.4em; overflow: hidden } #more:checked + .rest { max-height: none } #more:focus-visible ~ label { outline: 3px solid var(--color-focus) }" }, /checkbox/],
    ["a modal dialog that is always too wide", "scrolls-sideways", '<dialog><p>Words</p></dialog>', { width: 320, css: "dialog { min-width: 24rem }" }, /^dialog.* 384 px/],
    ["a modal dialog in a place of its own that is too wide", "scrolls-sideways", '<dialog><p>Words</p></dialog>', { width: 320, css: "dialog { position: absolute; left: 0; margin: 0; width: 30rem; max-width: none } body { overflow-x: hidden }" }, /^dialog.* 480 px/],
    ["a modal dialog without the limit of the browser", "scrolls-sideways", '<dialog><p>Words</p></dialog>', { width: 320, css: "dialog { width: 30rem; max-width: none }" }, /^dialog.* 480 px/],
    ["buttons in a row that do not wrap in a modal dialog", "scrolls-sideways", '<dialog><p>Words</p><div class="row"><button>Take it</button><button>Leave it</button><button>Ask me later</button></div></dialog>', { width: 320, css: ".row { display: flex } .row button { font: inherit; flex: none; width: 140px }" }, /button/],
    ["a table in a modal dialog without a box of its own", "scrolls-sideways", '<dialog tabindex="0"><table class="broad"><tr><td>Cell</td><td>Cell</td></tr></table></dialog>', { width: 320, css: ".broad { width: 600px }" }, /table|td/],
    ["a notice that stays in place and is too wide", "scrolls-sideways", '<div class="note" role="region" aria-label="Notice"><p>We use no cookies.</p></div>', { width: 320, css: ".note { position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: 500px; background: var(--color-surface) }" }, /note.* 500 px/],
    ["buttons beyond the window in a bar that stays in place", "scrolls-sideways", '<div class="note" role="region" aria-label="Notice"><button>Take it</button><button>Leave it</button><button>Ask me later</button></div>', { width: 320, css: ".note { position: fixed; bottom: 0; left: 0; right: 0; display: flex; background: var(--color-surface) } .note button { font: inherit; flex: none; width: 140px }" }, /button/],
    ["buttons beyond the window in a centred notice", "scrolls-sideways", "<div class=\"note row\" role=\"region\" aria-label=\"Notice\"><button>Take it</button><button>Leave it</button><button>Ask me later</button></div>", { width: 320, css: ".row { display: flex } .row button { font: inherit; flex: none; width: 140px } .note { position: fixed; bottom: 0; left: 0; right: 0; background: var(--color-surface) } .note { left: 50%; right: auto; width: 90%; transform: translateX(-50%) }" }, /button/],
    ["buttons beyond the window in a notice of its own layer", "scrolls-sideways", "<div class=\"note row\" role=\"region\" aria-label=\"Notice\"><button>Take it</button><button>Leave it</button><button>Ask me later</button></div>", { width: 320, css: ".row { display: flex } .row button { font: inherit; flex: none; width: 140px } .note { position: fixed; bottom: 0; left: 0; right: 0; background: var(--color-surface) } .note { transform: translateZ(0) }" }, /button/],
    ["buttons beyond the window in a notice that came in", "scrolls-sideways", "<div class=\"note row\" role=\"region\" aria-label=\"Notice\"><button>Take it</button><button>Leave it</button><button>Ask me later</button></div>", { width: 320, css: ".row { display: flex } .row button { font: inherit; flex: none; width: 140px } .note { position: fixed; bottom: 0; left: 0; right: 0; background: var(--color-surface) } @keyframes come { from { transform: translateY(100%) } to { transform: translateY(0) } } .note { animation: come 300ms both }" }, /button/],
    ["buttons beyond the window in a popover with a transform", "scrolls-sideways", "<button popovertarget=\"m\" class=\"b\">Menu</button><div id=\"m\" popover><div class=\"row\"><button>Take it</button><button>Leave it</button><button>Ask me later</button></div></div>", { width: 320, css: ".row { display: flex } .row button { font: inherit; flex: none; width: 140px } .note { position: fixed; bottom: 0; left: 0; right: 0; background: var(--color-surface) } .b { font: inherit } #m { inset: 0 auto auto 0; width: 300px; overflow: visible; color: var(--color-text); background: var(--color-surface); transform: translateY(0) }" }, /button/],
    ["a line that does not wrap in a notice", "scrolls-sideways", "<div class=\"note line\" role=\"region\" aria-label=\"Notice\"><p>We use no cookies, and we never will, whatever the others do</p></div>", { width: 320, css: ".row { display: flex } .row button { font: inherit; flex: none; width: 140px } .note { position: fixed; bottom: 0; left: 0; right: 0; background: var(--color-surface) } .line p { white-space: nowrap; max-width: none }" }, /cookies/],
    ["a long address in a notice", "scrolls-sideways", "<div class=\"note line\" role=\"region\" aria-label=\"Notice\"><p>a_very_long_address_without_any_place_to_break_it_anywhere_at_all@example.org</p></div>", { width: 320, css: ".row { display: flex } .row button { font: inherit; flex: none; width: 140px } .note { position: fixed; bottom: 0; left: 0; right: 0; background: var(--color-surface) } .line { overflow-wrap: normal } .line p { max-width: none; word-break: keep-all }" }, /a_very_long/],
    ["a picture in the scrolling body of a modal dialog", "scrolls-sideways", "<dialog><h2>Boat</h2><div class=\"body\" tabindex=\"0\"><img src=\"images/landing.svg\" alt=\"A ferry\" class=\"wide\"></div></dialog>", { width: 320, css: ".body { overflow-y: auto; max-height: 60vh } .wide { width: 900px; max-width: none }" }, /ferry/],
    ["a picture in the scrolling body of a modal dialog that cuts off", "scrolls-sideways", "<dialog><h2>Boat</h2><div class=\"body\" tabindex=\"0\"><img src=\"images/landing.svg\" alt=\"A ferry\" class=\"wide\"></div></dialog>", { width: 320, css: "dialog { overflow: hidden } .body { overflow-y: auto; max-height: 60vh } .wide { width: 300px; max-width: none }" }, /ferry/],
    ["a popover that is too wide", "scrolls-sideways", '<button popovertarget="m" class="b">Menu</button><div id="m" popover><p>Words</p></div>', { width: 320, css: ".b { font: inherit } #m { width: 30rem; color: var(--color-text); background: var(--color-surface) }" }, /div#m.* 480 px|Words/],
    ["an id that would mislead the checks", "page-unchecked", '<form><label for="parentNode">Name</label><input id="parentNode"></form>', {}, /parentNode/],
    ["too many elements", "page-unchecked", "<i></i>".repeat(10_001), {}, /10\d\d\d/],
  ];
  for (const [label, code, body, options, about] of cases)
    test(`${code}: ${label}`, async () => {
      const findings = await check(body, options);
      shape(findings);
      assert.deepEqual(codes(findings), [code], JSON.stringify(findings, null, 1));
      assert.ok(findings.some(({ text, detail }) => about.test(`${text} ${detail}`)), JSON.stringify(findings));
      const warns = ["heading-skipped", "text-on-picture", "line-long", "contrast-unmeasured", "text-shortened"].includes(code);
      assert.ok(findings.every(({ severity }) => severity === (warns ? "warn" : "block")));
    });

  test("a picture that is too wide for a modal dialog is named", async () => {
    const findings = await check('<dialog><p>Words</p><img src="images/landing.svg" alt="A ferry" width="900" id="ferry"></dialog>', { width: 320, css: "#ferry { max-width: none }" });
    assert.deepEqual(findings.filter(({ code }) => code !== "axe-scrollable-region-focusable").map(({ code, text }) => [code, text]), [["scrolls-sideways", 'img#ferry "A ferry"']], JSON.stringify(findings));
  });

  test("long lines in Japanese begin at 40 characters", async () => {
    const text = "水は船を押し、綱はそれを支え、船は横へ滑ってもう一方の岸に着きます。".repeat(8);
    const options = (width) => ({ name: "quarry", lang: "ja", width: 1440, css: `.ja { max-width: ${width}em }` });
    assert.deepEqual(codes(await check(`<p class="ja">${text}</p>`, options(48))), ["line-long"]);
    assert.deepEqual(await check(`<p class="ja">${text}</p>`, options(36)), []);
  });

  // Pictures and forms with a name take the place of properties of the document, and fields those of their form.
  test("no name of an element silences a check", async () => {
    const used = [...new Set(["page-looks", "check-focus", "check-page", "page-tools"].flatMap((file) => [...readFileSync(new URL(`../../plugins/cc-visuals/skills/_shared/scripts/lib/${file}.mjs`, import.meta.url), "utf8").matchAll(/\.([a-zA-Z]+)\b/g)].map(([, name]) => name)))];
    const [ofDocument, ofForm] = await reader.evaluate((names) => [Document, HTMLFormElement].map(({ prototype }) => names.filter((name) => name in prototype)), [...used, "scrollingElement", "body", "activeElement"]);
    assert.ok(ofDocument.length > 15 && ofForm.length > 30, `${ofDocument} ${ofForm}`);
    const picture = 'src="images/mark.svg" alt="" width="9" height="9"';
    const names = ofDocument.map((name) => `<img id="${name}" name="x" ${picture}><img name="${name}" ${picture}><form name="${name}"></form>`).join("");
    const body = `<div class="broad">Broad</div><p class="weak">Weak</p><p><a class="bare" href="a.html">Bare</a></p><div class="cut">One<br>Two<br>Three</div>`;
    const css = ".broad { width: 500px } .weak { color: var(--color-field) } .bare:focus-visible { outline: none } .cut { height: 1.5em; overflow: hidden }";
    const expected = codes(await check(body, { css, width: 320 })).sort();
    assert.deepEqual(expected, ["axe-color-contrast", "focus-invisible", "scrolls-sideways", "text-cut"]);
    assert.deepEqual(codes(await check(names + body, { css, width: 320 })).sort(), expected);

    const page = await browser.newPage();
    try {
      await page.setContent(`${ofDocument.map((name) => `<img id="${name}" name="x"><object id="${name}"></object><object name="${name}"></object><embed name="${name}"><iframe name="${name}"></iframe><form name="${name}"></form>`).join("")}<form id="f">${ofForm.map((name) => `<input id="${name}"><input name="${name}">`).join("")}</form>`);
      await page.evaluate(installPageTools);
      const { wrong, taken } = await page.evaluate((list) => {
        const real = (name) => Reflect.get(Document.prototype, name, document);
        const isRead = (name) => (typeof real(name) === "function" ? typeof globalThis.ccVisuals.document[name] === "function" : !(real(name) instanceof Node) || globalThis.ccVisuals.document[name] === real(name));
        const misread = list.filter((name) => !isRead(name)); // Before any name is gone.
        const taken = globalThis.ccVisuals.freeNames(document);
        const wrong = list.filter((name) => !taken.includes(name) && real(name) !== document[name] && document[name] instanceof Element);
        return { wrong: [...misread, ...wrong], taken };
      }, ofDocument);
      assert.deepEqual(wrong, []);
      assert.ok(["closest", "contains", "matches", "parentElement", "focus", "blur"].every((name) => taken.includes(name)), taken.join(" "));
    } finally {
      await page.close();
    }
  });

  test("two pictures with the same mistake are told apart", async () => {
    const findings = await check('<img src="images/mark.svg"><img src="images/landing.svg">');
    assert.deepEqual(findings.map(({ text }) => text), ['img "mark.svg"', 'img "landing.svg"']);
  });

  test("a drawing with very many texts and shapes is checked in time", { timeout: 90_000 }, async () => {
    const texts = Array.from({ length: 1500 }, (_, i) => `<text x="${(i % 30) * 40}" y="${Math.floor(i / 30) * 20 + 15}" font-size="0.6em">T${i}</text>`).join("");
    const paths = Array.from({ length: 3000 }, (_, i) => `<path d="M${i % 1200} ${i % 1000} l3 3" stroke="currentColor"/>`).join("");
    const started = performance.now();
    await check(`<svg width="1200" height="1000" viewBox="0 0 1200 1000" role="img" aria-label="Plan">${paths}${texts}</svg>`, { width: 1440 });
    assert.ok(performance.now() - started < 60_000, `${performance.now() - started} ms`);
  });

  test("a dark mode of its own is measured", async () => {
    const css = ".dim { color: var(--color-muted) } @media (prefers-color-scheme: dark) { .dim { color: var(--color-line-soft) } }";
    assert.deepEqual(await check('<p class="dim">Dim</p>', { name: "quarry", css }), []);
    assert.deepEqual(codes(await check('<p class="dim">Dim</p>', { name: "quarry", css, mode: "dark" })), ["axe-color-contrast"]);
  });

  test("a sheet needs no navigation, landmark or heading", async () => {
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sheet</title><link rel="stylesheet" href="theme.css"><link rel="stylesheet" href="site.css"></head><body><p>One</p><p><a href="#a">Two</a></p></body></html>';
    assert.deepEqual(await check("", { html, width: 1440 }), []);
  });
});

describe("good parts that look like a mistake", () => {
  const cases = {
    "a carousel that scrolls, with narrow cards": ['<div class="scroll cards" tabindex="0"><p>One card with some words in it</p><p>Another card with some words</p></div>', { width: 320, css: ".cards { display: flex; gap: var(--space-m) } .cards p { flex: none; width: 240px }" }],
    "a shape that sticks out behind body { overflow-x: hidden }": ['<div class="shape"></div><p>Text</p>', { width: 320, css: "body { overflow-x: hidden } .shape { position: absolute; right: -80px; width: 160px; height: 60px; background: var(--color-field) }" }],
    "a field in a form with names of functions": ['<form><label for="a">Children</label><input id="a" name="children"><label for="b">Matches</label><input id="b" name="matches"><input type="hidden" name="parentNode"><button class="button" name="submit" id="submit">Send</button></form>', {}],
    "a focus shown by a drawing inside": ['<p><a class="own" href="a.html"><svg class="icon" viewBox="0 0 9 9" aria-hidden="true"><rect width="9" height="9" fill="currentColor"/></svg> Drawing</a></p>', { css: ".own:focus-visible { outline: none } .own:focus-visible rect { transform: scale(0.4) }" }],
    "a focus shown around the card of a link": ['<div class="card"><p>Words about it</p><p>More words</p><a href="a.html">Card</a></div>', { css: ".card { padding: 60px } .card a:focus-visible { outline: none } .card:has(:focus-visible) { box-shadow: 2px 0 0 3px var(--color-focus) }" }],
    "a focus shown by a pseudo element that fills the card": ['<div class="card"><p>Words about it</p><p>More words</p><a href="a.html">Card</a></div>', { css: ".card { position: relative; padding: 60px } .card a:focus-visible { outline: none } .card a::after { content: ''; position: absolute; inset: 0 } .card a:focus-visible::after { outline: 3px solid var(--color-focus) }" }],
    "a text field that shows its cursor": ['<label for="t">Name</label><input id="t">', { css: "input:focus-visible { outline: none }" }],
    "a pale ground made by a pseudo element": ['<p class="own">Words</p>', { css: ".own { position: relative; z-index: 0 } .own::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--color-field) }" }],
    "a modal dialog that the browser keeps in the window": ['<button command="show-modal" commandfor="d">Open</button><dialog id="d" class="broad"><p>Words</p><button command="close" commandfor="d">Close</button></dialog>', { width: 320, css: ".broad { width: 36rem } button { font: inherit }" }],
    "a line of words that runs forever": [`<div class="belt"><div class="track">${Array.from({ length: 12 }, (_, i) => `<p>Word number ${i}</p>`).join("")}</div></div>`, { css: "@keyframes run { to { transform: translateX(-50%) } } .belt { overflow: hidden } .track { display: flex; gap: var(--space-m); width: max-content; animation: run 30s linear infinite } .track p { flex: none }" }],
    "a line of words that begins to run in a dialog": [`<dialog><div class="belt"><p class="track">${long}</p></div></dialog>`, { css: "@keyframes run { to { margin-left: -100% } } .belt { overflow: hidden } .track { white-space: nowrap; animation: run 30s linear infinite }" }],
    "a link whose text gives way to an icon": ['<p><a class="own" href="a.html">Our map</a></p>', { css: ".own { display: block; width: 44px; height: 44px; text-indent: 100%; white-space: nowrap; overflow: hidden; background: url(images/mark.svg) }" }],
    "a thin line of the text color on a ground, both made by pseudo elements": ['<p class="own">Words</p>', { css: ".own { position: relative; z-index: 0 } .own::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--color-field) } .own::after { content: ''; position: absolute; inset: auto 0 0; height: 3px; background: var(--color-text) }" }],
    "a mark beside a text on a ground, both made by pseudo elements": ['<p class="own">Words</p>', { css: ".own { position: relative; z-index: 0; padding-left: 40px } .own::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--color-field) } .own::after { content: ''; position: absolute; inset: 0 auto 0 0; width: 30px; background: var(--color-text) }" }],
    "hints that all open at once under the pointer": [Array.from({ length: 6 }, (_, i) => `<p><a class="tip" href="${i}.html">Link ${i}<span>Hint for this link in a few words</span></a></p>`).join(""), { css: ".tip { position: relative } .tip span { display: none; position: absolute; z-index: 2; top: 100%; left: 0; width: 12em; padding: 1em; background: var(--color-text); color: var(--color-surface) } .tip:hover span { display: block }" }],
    "a table, code and a row of cards in boxes of their own in a modal dialog": ['<dialog><div class="scroll" tabindex="0" role="region" aria-label="Trips"><table class="broad"><tr><td>One</td><td>Two</td></tr></table></div><pre tabindex="0">a very long line of code that does not wrap in any window of a phone</pre><div class="scroll row" tabindex="0" role="region" aria-label="Cards"><p>One card</p><p>Two cards</p><p>Three cards</p></div></dialog>', { width: 320, css: ".broad { width: 600px } .row { display: flex } .row p { flex: none; width: 200px }" }],
    "a centred notice with a text cut short and a row that moves": ['<div class="note" role="region" aria-label="Notice"><p class="short"><a href="a.html">We use no cookies, and we never will, whatever the others do</a></p><div class="scroll row" tabindex="0" role="region" aria-label="Cards"><p>One card</p><p>Two cards</p></div></div>', { width: 320, css: ".note { position: fixed; bottom: 0; left: 50%; width: 90%; transform: translateX(-50%); background: var(--color-surface) } .short { overflow: hidden; padding: 4px; white-space: nowrap; text-overflow: ellipsis } .row { display: flex } .row p { flex: none; width: 200px }" }],
    "parts in place that wait beside the window, and a shape": ['<div class="shape"></div><nav class="side" aria-label="Side"><p>Waiting menu</p></nav><nav class="peek" aria-label="Tools"><p>Peeking</p></nav><nav class="bar" aria-label="Bar"><p>Bar</p><p class="off">Later</p></nav><span class="hidden fixed">Only heard</span>', { width: 320, css: ".shape { position: fixed; z-index: -1; width: 600px; height: 60px; bottom: 0; background: var(--color-field) } .side { position: fixed; top: 0; right: -300px; width: 300px } .peek { position: fixed; top: 300px; right: 0; width: 200px; transform: translateX(150px) } .bar { position: fixed; bottom: 0; left: 0; right: 0 } .off { position: absolute; top: 0; left: 0; transform: translateX(400px) } .fixed { position: fixed; left: 319px }" }],
    "a cell that is only partly in its scrolling box": ['<div class="scroll" tabindex="0" role="region" aria-label="Trips"><table><tr><td>One river and its bank</td><td>Another river and its bank</td><td>A third river</td></tr></table></div>', { width: 320 }],
    "a colored change that takes its time": ['<p><a class="slow" href="a.html">Slow</a></p>', { css: ".slow { transition: all 5s } .slow:hover { color: var(--color-text) }" }],
    "a slow arrival, halfway in the color of the ground": ['<p class="late">Late</p>', { css: "@keyframes come { from { color: var(--color-surface) } } .late { animation: come 90s both }" }],
    "a closed box and text for screen readers": [`<div class="closed"><p>${long}</p></div><span class="hidden">${long}</span>`, { css: ".closed { max-height: 0; overflow: hidden } .hidden { width: 2px; height: 2px; line-height: 1 }" }],
    "a tight title in a box that cuts off": ['<h2 class="tight">Gyre, jolly quay</h2>', { css: ".tight { overflow: hidden; line-height: 1 }" }],
    "text for screen readers with a padding, as skip links have it": [`<a class="pad" href="#x">Skip to the content of this page</a><p id="x">Text</p><span class="pad">${long}</span>`, { css: ".pad { position: absolute; width: 1px; height: 1px; padding: 12px 20px; overflow: hidden; clip-path: inset(50%) } .pad:focus { width: auto; height: auto; clip-path: none; background: var(--color-surface) }" }],
    "the same with the old clip": [`<span class="pad">${long}</span>`, { css: ".pad { position: absolute; width: 1px; height: 1px; padding: 12px 20px; overflow: hidden; clip: rect(0, 0, 0, 0) }" }],
    "parts that wait outside the window": ['<nav class="side" aria-label="Side"><p>Waiting menu</p><img src="images/landing.svg" alt="A ferry"></nav><div class="frame"><div class="track"><p>First</p><p>Second</p></div></div>', { width: 320, css: "html { overflow-x: hidden } .side { position: fixed; top: 0; left: 0; width: 300px; transform: translateX(400px) } .frame { overflow: hidden } .track { display: flex; transition: transform 1s } .track p { flex: none; width: 100% }" }],
    "a cut text that is only there for the eye": [`<p class="cut" aria-hidden="true">${long}</p>`, { css: ".cut { height: 3em; overflow: hidden }" }],
    "Arabic script is not spaced out": ['<p lang="ar" class="ar" aria-hidden="true">abc</p>', { css: ".ar { width: 1.75em; overflow: hidden; white-space: nowrap }" }],
  };
  for (const [label, [body, options]] of Object.entries(cases))
    test(label, async () => assert.deepEqual(await check(body, options), []));
});

describe("the source of a page", () => {
  const network = "https://example.com/x";
  const data = "data:image/png;base64,AAAA";
  const addresses = {
    "a set of pictures": (a) => [`<img src="images/mark.svg" srcset="images/mark.svg 1x, ${a} 2x" alt="">`],
    "a picture for another width": (a) => [`<picture><source media="(min-width: 9999px)" srcset="${a}"><img src="images/mark.svg" alt=""></picture>`],
    "a video": (a) => [`<video preload="none" src="${a}"></video>`],
    "the picture of a video": (a) => [`<video preload="none" poster="${a}"></video>`],
    "the source of a sound": (a) => [`<audio preload="none"><source src="${a}"></audio>`],
    "an icon of the page": (a) => ["", { head: `<link rel="apple-touch-icon" href="${a}">` }],
    "a style sheet that is switched off": (a) => ["", { head: `<link rel="alternate stylesheet" disabled href="${a}">` }],
    "a preload": (a) => ["", { head: `<link rel="preload" as="image" media="print" href="${a}">` }],
    "a ping": (a) => [`<a href="a.html" ping="${a}">Go</a>`],
    "<use>": (a) => [`<svg><use href="${a}#a"/></svg>`],
    "the ground of a state": (a) => ["", { css: `a:hover { background: url(${a}) }` }],
    "a style for print": (a) => ["", { css: `@media print { @supports (display: grid) { a { &:hover { background: var(--color-text) url("${a}"); background-size: 0 } } } }` }],
    "an unused variable": (a) => ["", { css: `a { --ground: url( ${a} ) }` }],
    "a set in a style": (a) => ["", { css: `a:hover { background-image: image-set("${a}" 2x) }` }],
    "a style attribute": (a) => [`<p hidden style="background: url('${a}') var(--color-field)">x</p>`],
    "an imported style sheet": (a) => ["", { css: `@import url("${a}") print;` }],
    "an import in a file for print": (a) => ["", { head: '<link rel="stylesheet" media="print" href="print/a.css">', files: { "print/a.css": `@import "b.css";`, "print/b.css": `a { background: url(${a}) }` } }],
    "a font": (a) => ["", { css: `@font-face { font-family: Bitter; src: url(${a}) }` }],
    "a report of a click": (a) => [`<a href="a.html" attributionsrc="${a}">Go</a>`],
    "a dictionary": (a) => ["", { head: `<link rel="compression-dictionary" href="${a}">` }],
    "a drawing": (a) => ['<img src="own.svg" alt="">', { files: { "own.svg": `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><image xlink:href="${a}"/></svg>` } }],
    "the style of a drawing": (a) => ['<img src="own.svg" alt="">', { files: { "own.svg": `<svg xmlns="http://www.w3.org/2000/svg"><style>path { fill: url(${a}) }</style><path mask="url(#m)"/></svg>` } }],
  };
  for (const [label, make] of Object.entries(addresses))
    test(`addresses are found in ${label}`, async () => {
      for (const [address, code, text] of [[network, "blocked-resource", network], [data, "data-address", data], ["gone.png", "file-missing", /gone\.png$/], ["../../out.png", "outside-package", /out\.png$/]]) {
        const [body, options] = make(address);
        const { findings } = await lint(body, options);
        const found = findings.filter((f) => f.code !== "font-foreign");
        shape(found);
        assert.deepEqual(codes(found), [code], `${address} ${JSON.stringify(found)}`);
        assert.ok(typeof text === "string" ? found[0].text.startsWith(text) : text.test(found[0].text), found[0].text);
      }
    });

  test("links to other websites and names of the page are fine", async () => {
    const head = '<link rel="canonical" href="https://example.com/"><link rel="author" href="https://example.com/me"><meta property="og:image" content="https://example.com/a.png">';
    assert.deepEqual((await lint('<a href="https://example.com/">Out</a><a href="later.html">Later</a><form action="https://example.com/send"></form>', { head })).findings, []);
  });

  test("a set of pictures is split as the standard says", () => {
    assert.deepEqual(addressesOfSet(" a.png, b,c.png 2x , data:x;base64,AA== 100w,d.png,"), ["a.png", "b,c.png", "data:x;base64,AA==", "d.png"]);
    assert.deepEqual(addressesOfSet(""), []);
  });

  const foreign = {
    "a color": "p { color: #123456 }",
    "a color by name": "p { border: 1px solid Tomato }",
    "a color as a function": "p { outline: 1px solid rgb(1 2 3 / 50%) }",
    "a color in a shorthand with a variable, half replaced": "p { border: 1px solid var(--line-color, red); border-bottom-width: 0 }",
    "a color in a gradient": "p { background: linear-gradient(var(--color-text), #abc); background-size: 1em }",
    "a color in a shadow line": "p { box-shadow: 0 0 0 1px blue }",
    "a color in a variable": "p { --own: hsl(1 2% 3%); --second: var(--own); color: var(--second) }",
    "a variable of the theme with another value": ".hero { --color-text: red }",
    "a color for wide windows": "@media (min-width: 2000px) { @layer x { p { &:hover { color: red } } } }",
    "a color in an animation": "@keyframes x { to { color: red } }",
    "a font": 'p { font-family: "Some Serif", serif }',
    "a generic font": "p { font-family: monospace }",
    "a font in a shorthand": "p { font: 700 1em/1.2 var(--font-body), Georgia }",
    "a type size": "p { font-size: 18px }",
    "a type size in rem": "p { font-size: calc(var(--size-body) + 0.5rem) }",
    "a type size by name": "p { font-size: large }",
    "a type size that follows the window": "p { font: 5vw/1 var(--font-body) }",
    "a corner": "p { border-radius: var(--radius-box) 8px }",
    "blur behind a variable": "p { box-shadow: 0 var(--space-s) 8px var(--color-line) }",
    "blur behind a calculation": "p { box-shadow: 0 calc(1px + 1px) 8px var(--color-line) }",
    "blur of a drawn shadow": "p { filter: drop-shadow(0 2px 8px var(--color-line)) }",
    "a color for the screen and for forced colors": "@media (forced-colors: active), all { p { color: red } }",
    "a color for print and wide windows": "@media print, (min-width: 60em) { p { color: red } }",
    "a color without print": "@media not print { p { color: red } }",
    "the result of a function": "@function --tint(--c: 1) { --d: 2; result: red } p { color: --tint(var(--color-text)) }",
    "a soft shadow": "p { box-shadow: 0 2px 8px var(--color-line) }",
  };
  for (const [label, css] of Object.entries(foreign))
    test(`value-foreign: ${label}`, async () => {
      const { findings } = await lint("", { css });
      shape(findings);
      assert.deepEqual(codes(findings).filter((code) => code !== "role-missing" || !css.includes("line-color")), ["value-foreign"], JSON.stringify(findings));
    });

  test("value-foreign: attributes and style attributes", async () => {
    for (const body of ['<p style="color: red">x</p>', '<svg><path fill="#123"/></svg>', '<svg><text font-family="Some Serif">x</text></svg>', '<table bgcolor="red"></table>']) assert.deepEqual(codes((await lint(body)).findings), ["value-foreign"], body);
  });

  test("values that are free or come from the theme", async () => {
    const css = `p { color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 50%; font-size: 0.9em; margin: 3px; width: 200px; line-height: 1.3 }
      .a { font: var(--weight-body) calc(var(--size-body) * 1.2)/1.4 var(--font-body), serif; border-radius: 0 0 0.3em calc(var(--radius-box) - 2px) }
      .b { box-shadow: inset 0 -3px 0 var(--color-accent), 0 0 0 2px var(--color-focus); --cols: 3; columns: var(--cols) }
      .h { box-shadow: var(--color-line) 0 3px 0, 0 calc(1px + 1px) 0 2px var(--color-line); filter: drop-shadow(0 2px 0 var(--color-line)) }
      @function --mix(--c) returns <color> { --half: 50%; result: color-mix(in srgb, var(--c) var(--half), transparent) } .i { color: --mix(var(--color-text)) }
      @media only print and (orientation: portrait), print and (color) { p { color: black } } @media screen and (forced-colors: active) { p { color: red } }
      .c { background: color-mix(in srgb, var(--color-text) 20%, transparent); color: rgb(from var(--color-text) r g b / 90%) }
      .d { mask-image: linear-gradient(#000, transparent); -webkit-mask: linear-gradient(black, white); --own: var(--color-text); color: var(--own) }
      .e { --color-surface: var(--color-accent); --name: "red"; animation-name: red; grid-area: tan; font-size: 100%; text-shadow: none }
      .f::after { content: "#fff red" } /* color: red */
      @media print { p { color: black; font-size: 11pt } } @media (forced-colors: active) { p { border-color: CanvasText } }
      @property --turn { syntax: "<angle>"; inherits: false; initial-value: 0deg } .g { rotate: var(--turn) }`;
    const { findings, used } = await lint('<svg><mask id="m"><path fill="white"/></mask><path fill="none" stroke="var(--color-line)" mask="url(#m)"/></svg>', { css });
    assert.deepEqual(findings, []);
    assert.ok(["--color-line", "--color-focus", "--weight-body"].every((name) => used.has(name)));
    assert.ok(!used.has("--cols"));
  });

  test("a style sheet for print alone may have values of its own", async () => {
    const files = { "print.css": '@import "deeper.css"; body { color: black; font-size: 11pt }', "deeper.css": "p { color: gray }" };
    for (const options of [{ head: '<link rel="stylesheet" media="print" href="print.css">' }, { head: "<style media='print'>p { color: black }</style>" }, { css: '@import "print.css" print;' }]) assert.deepEqual((await lint("", { ...options, files })).findings, [], JSON.stringify(options));
    // In either order, what is also loaded for the screen counts.
    const links = ['<link rel="stylesheet" media="print" href="print.css">', '<link rel="stylesheet" href="print.css">'];
    for (const head of [links.join(""), links.toReversed().join(""), '<link rel="stylesheet" media="print, screen" href="print.css">']) {
      const { findings } = await lint("", { head, files });
      assert.deepEqual(findings.map(({ code, text }) => [code, text]).sort(), [["value-foreign", "color: black"], ["value-foreign", "color: gray"], ["value-foreign", "font-size: 11pt"]], head);
    }
  });

  // As long as Node is busy, the time limit of a page cannot end anything.
  test("a variable that is set very often does not keep Node busy", async () => {
    let [last, longest] = [performance.now(), 0];
    const beat = () => ([last, longest] = [performance.now(), Math.max(longest, performance.now() - last)]);
    const timer = setInterval(beat, 100);
    const { findings } = await lint("", { css: `${"a{--x:0}".repeat(150_000)} p { color: var(--x) }` });
    beat();
    clearInterval(timer);
    assert.deepEqual(findings, []);
    assert.ok(longest < 8000, `${longest} ms`);
  });

  test("a finding names the selector as it is written", async () => {
    for (const selector of [".container:hover", "font:hover", "a:hover, .border:not(.x)"]) {
      const { findings } = await lint("", { css: `p { margin: 0 } ${selector} { color: red; border: 1px solid blue; border-top-width: 0 }` });
      assert.deepEqual(findings.map(({ text }) => text).sort(), ["border: blue", "color: red"], selector);
      assert.ok(findings.every(({ detail }) => detail.includes(`(${selector} in case-`)), JSON.stringify(findings));
    }
  });

  test("a rule the check does not know loses no other finding", async () => {
    const css = "@position-try --p { left: 0 } @view-transition { navigation: auto } @font-palette-values --x { font-family: A; override-colors: 0 red } @font-feature-values A { @styleset { a: 1 } } @starting-style { p { opacity: 0 } } @unknown x { y: z } p { color: red }";
    assert.deepEqual((await lint("", { css })).findings.map(({ text }) => text), ["color: red"]);

    // Stands in for a rule that browsers will only have later.
    await reader.evaluate(() => Object.defineProperty(CSSPositionTryRule.prototype, "selectorText", { configurable: true, get: () => null.x }));
    try {
      const { findings } = await lint("", { css });
      assert.deepEqual(findings.map(({ code }) => code).sort(), ["page-unchecked", "value-foreign"]);
      assert.match(findings.find(({ code }) => code === "page-unchecked").detail, /@position-try --p/);
    } finally {
      await reader.evaluate(() => delete CSSPositionTryRule.prototype.selectorText);
    }
  });

  test("a fallback of a variable is named as one", async () => {
    const { findings } = await lint("", { css: "p { color: var(--color-text, black) }" });
    assert.deepEqual(codes(findings), ["value-foreign"]);
    assert.match(findings[0].detail, /fallback/);
  });

  test("a page has to fit itself to a phone", async () => {
    const page = (meta) => ({ html: `<!doctype html><html lang="en"><head><meta charset="utf-8">${meta}<title>x</title><link rel="stylesheet" href="theme.css"></head><body><p>x</p></body></html>` });
    for (const meta of ["", '<meta name="viewport" content="initial-scale=1">', '<meta name="viewport" content="width=1200">', '<!-- <meta name="viewport" content="width=device-width"> -->']) {
      const { findings } = await lint("", page(meta));
      shape(findings);
      assert.deepEqual(findings.map((f) => [f.code, f.severity]), [["viewport-missing", "block"]], meta);
    }
    assert.deepEqual((await lint("", page('<META NAME="Viewport" CONTENT="initial-scale=1, WIDTH = device-width">'))).findings, []);
  });

  test("role-missing names the variables that exist", async () => {
    const { findings } = await lint("", { css: "p { color: var(--color-txt); margin: var(--gap-x, 1em) } a { --_light-color-text: var(--color-text) }" });
    shape(findings);
    assert.deepEqual(findings.map((f) => [f.code, f.text]), [["role-missing", "--color-txt"], ["role-missing", "--gap-x"], ["role-missing", "--_light-color-text"]]);
    assert.match(findings[0].detail, /--color-text/);
  });

  test("a font rule of the page is foreign, also with the name of a font of the system", async () => {
    const { findings } = await lint("", { css: '@font-face { font-family: Bitter; src: local("Other") }' });
    assert.deepEqual(codes(findings), ["font-foreign"]);
  });

  test("filler text is found in texts and attributes, but not in living languages", async () => {
    for (const body of ["<p>Lorem <b>ipsum</b> dolor</p>", '<img src="images/mark.svg" alt="Consectetur adipiscing">']) assert.deepEqual(codes((await lint(body)).findings), ["filler-text"], body);
    assert.deepEqual((await lint('<p lang="es">Sin dolor no hay amor. Tempor, magna, minim.</p>')).findings, []);
  });

  test("a page has to say early that it is UTF-8", async () => {
    const page = (before, meta) => ({ html: `<!doctype html><html lang="en"><head>${before}${meta}<meta name="viewport" content="width=device-width"><title>x</title><link rel="stylesheet" href="theme.css"></head><body><p>x</p></body></html>` });
    const found = async (...parts) => (await lint("", page(...parts))).findings.map((f) => [f.code, f.text]);
    assert.deepEqual(await found("", '<META CHARSET="UTF-8">'), []);
    assert.deepEqual(await found("", '<meta http-equiv="Content-Type" content="text/html; charset=utf-8">'), []);
    assert.deepEqual(await found("", ""), [["page-encoding", "<meta charset>"]]);
    assert.deepEqual(await found("", '<!-- <meta charset="utf-8"> -->'), [["page-encoding", "<meta charset>"]]);
    assert.deepEqual(await found(`<!--${"x".repeat(1100)}-->`, '<meta charset="utf-8">'), [["page-encoding", "<meta charset>"]]);
  });

  test("a page without the theme is named", async () => {
    const { findings } = await lint("", { html: '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>x</title><p>x</p></html>' });
    assert.deepEqual(findings.map((f) => [f.code, f.text]), [["file-missing", "theme.css"]]);
  });

  test("names of fields do not mislead the reading", async () => {
    const names = ["getAttribute", "attributes", "closest", "localName", "querySelectorAll", "textContent"];
    const { findings } = await lint(`<form style="color: red">${names.map((name) => `<input name="${name}" id="${name}">`).join("")}</form>${names.map((name) => `<img name="${name}" src="images/mark.svg" alt="">`).join("")}`);
    assert.deepEqual(codes(findings), ["value-foreign"]);
  });

  test("no value takes long to read", () => {
    for (const part of ["a", "\\", "(", "url(", "'", "/*", "1", "#", ",", " ", "-", "border ", "border:", "var(--a", "+", ".", "1e", ")", "\\a "]) {
      const text = part.repeat(1e6 / part.length);
      const started = performance.now();
      const parts = readValue(text);
      for (const kind of ["color", "size", "family", "radius", "shadow"]) foreignIn(kind, parts);
      keepShorthands(text, ["border", "font", "margin-block", "a"]);
      addressesOfSet(text);
      assert.ok(performance.now() - started < 5000, part);
    }
  });

  test("escaped signs mean the same", () => {
    assert.deepEqual(addressesIn(readValue("\\75 rl(https://e.com/a\\)b)")), ["https://e.com/a)b"]);
    assert.deepEqual(foreignIn("color", readValue("r\\65 d")).map(({ text }) => text), ["red"]);
    assert.deepEqual(kindsOf("mask-border"), []);
  });

  test("too many files and too much text are a finding", async () => {
    const many = await lint(Array.from({ length: 600 }, (_, i) => `<img src="${i}.png" alt="">`).join(""));
    assert.ok(many.findings.some((f) => f.code === "page-unchecked"));
    const much = await lint(`<p>${"x".repeat(5_000_001)}</p>`);
    assert.deepEqual(codes(much.findings), ["page-unchecked"]);
  });
});

