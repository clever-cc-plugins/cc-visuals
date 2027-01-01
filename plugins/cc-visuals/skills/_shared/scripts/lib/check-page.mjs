// The checks of a website page that need it open: contrast in every state, barriers, fonts and layout.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SetupError, libraryPath, pagesSetup } from "./browser.mjs";
import { checkFocus } from "./check-focus.mjs";
import { usedFonts } from "./check-paint.mjs";
import { contrast, luminance, over } from "./color.mjs";
import { installPageLooks } from "./page-looks.mjs";

export const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const MOST_ELEMENTS = 10_000;
const CONTROLS = "a[href], button, input, select, textarea, summary, label, [tabindex]";

const finding = (code, severity, text, detail) => ({ code, severity, page: 1, text: text.slice(0, 160), detail });
export const unchecked = (text, detail) => finding("page-unchecked", "block", text, detail);

// The source of axe-core, which runs in the page. Without it, the command ends as it does without a browser.
export function readAxe(dataDir) {
  const path = libraryPath(dataDir, "axe-core");
  if (!path) throw new SetupError("Checking website pages needs axe-core. Run setup --pages to see what to do.", { pages: pagesSetup(dataDir) });
  return readFileSync(join(path, "axe.min.js"), "utf8");
}

// Runs in the page. Results as plain data, one entry for each element. With `closely`, what axe-core could not measure
// comes with the colors that a text and its grounds have.
async function runAxe({ tags, rules, only, closely }) {
  const { describe, document } = globalThis.ccVisuals;
  const root = globalThis.ccVisualsLooks.root();
  const places = new Map([...document.getElementsByTagName("*")].map((el, i) => [el, i]));
  const readDrawing = closely ? globalThis.ccVisualsLooks.drawingReader() : () => null;
  const passes = Boolean(only);
  const results = await globalThis.axe.run(root, { runOnly: only ? { type: "rule", values: only } : { type: "tag", values: tags }, rules, elementRef: true, resultTypes: ["violations", "incomplete", ...(passes ? ["passes"] : [])] });
  const links = [...root.querySelectorAll("a[href]")];
  const entries = (list) =>
    list.flatMap(({ id, help, nodes }) =>
      nodes.map(({ element, any, all, none }) => {
        const checks = [...any, ...all, ...none];
        const { fgColor, bgColor, contrastRatio, expectedContrastRatio, messageKey } = checks[0]?.data ?? {};
        return { rule: id, help, place: places.get(element), element: describe(element), message: checks.map(({ message }) => message).join("; ").slice(0, 400), link: links.indexOf(element.closest("a[href]")), isOwnColor: getComputedStyle(element).color !== getComputedStyle(element.closest("a[href]") ?? element).color, fgColor, bgColor, ratio: contrastRatio, needed: parseFloat(expectedContrastRatio), reason: messageKey, drawn: element instanceof SVGElement ? readDrawing(element) : null, colors: closely && /pseudo|Obscur|Overlap/.test(messageKey) ? globalThis.ccVisualsLooks.groundsOf(element) : null, isOpened: Boolean(globalThis.ccVisualsOpened?.some((box) => box.contains(element))) };
      }),
    );
  return { violations: entries(results.violations), incomplete: entries(results.incomplete), measured: passes ? entries(results.passes) : [] };
}

const weak = ({ fgColor, bgColor, ratio, needed }) => `${fgColor} on ${bgColor} has a contrast of ${Math.floor(ratio * 100) / 100}:1, ${needed}:1 is needed. Use a role that is made for this ground.`;

// Sets states on all links and controls at once. Whoever points at a link also points at everything around it.
async function force(session, nodes, own, around) {
  await Promise.all([
    ...nodes.controls.map((nodeId) => session.cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: own })),
    ...nodes.around.map((nodeId) => session.cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: around })),
  ]);
  await session.page.evaluate(() => globalThis.ccVisualsLooks.settle());
}

// The modal dialog that is open, or 0. Nothing around it can be used then.
const modalNode = async (cdp, { nodeId }) => (await cdp.send("DOM.querySelector", { nodeId, selector: "dialog:modal:not(:has(dialog:modal))" })).nodeId;

async function stateNodes({ cdp }) {
  const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
  const modal = await modalNode(cdp, root);
  const find = async (selector) => (await cdp.send("DOM.querySelectorAll", { nodeId: modal || root.nodeId, selector })).nodeIds;
  const [controls, all, links] = [await find(CONTROLS), await find(`:has(${CONTROLS})`), await find("a[href]")];
  if (modal) all.push(modal);
  const own = new Set(controls);
  return { controls, around: all.filter((id) => !own.has(id)), links };
}

// The color a link has once somebody followed it, in the states `own`. A page never learns it, but the developer tools do.
async function visitedColors(session, links, own = []) {
  const { cdp } = session;
  await Promise.all(links.map((nodeId) => cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [...own, "visited"] })));
  const { documents: [{ nodes, layout }], strings } = await cdp.send("DOMSnapshot.captureSnapshot", { computedStyles: ["color"] }); // In one go, because one by one takes seconds for hundreds of links.
  const { nodeIds } = await cdp.send("DOM.pushNodesByBackendIdsToFrontend", { backendNodeIds: layout.nodeIndex.map((node) => nodes.backendNodeId[node]) });
  const drawn = new Map(nodeIds.map((nodeId, i) => [nodeId, strings[layout.styles[i][0]]]));
  const colorOf = async (nodeId) => (await cdp.send("CSS.getComputedStyleForNode", { nodeId })).computedStyle.find(({ name }) => name === "color")?.value; // For links without a box.
  const colors = await Promise.all(links.map((nodeId) => drawn.get(nodeId) ?? colorOf(nodeId)));
  await Promise.all(links.map((nodeId) => cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: own })));
  return session.page.evaluate((list) => list.map(globalThis.ccVisualsLooks.hexOf), colors);
}

// Text in exactly the color of its ground is left to a person by axe-core, because it could be hidden on purpose.
const weakIn = ({ violations, incomplete }) => [...violations, ...incomplete.filter(({ reason }) => reason === "equalRatio")];

// Links that get too weak once they were followed. `state` is what the finding begins with.
function visitedFindings({ measured, violations }, colors, state) {
  return [...measured, ...violations].flatMap(({ element, link, isOwnColor, bgColor, needed }) => {
    if (link < 0 || isOwnColor || !bgColor || !colors[link]) return [];
    const seen = over(colors[link], bgColor);
    const ratio = contrast(seen, bgColor);
    return ratio >= needed ? [] : [finding("contrast-visited", "block", element, `${state}: ${weak({ fgColor: seen, bgColor, ratio, needed })}`)];
  });
}

// Why axe-core could not measure a contrast. Whatever is missing here is told in its own words.
const PICTURES = ["bgImage", "bgGradient", "imgNode"];
const REASONS = {
  pseudoContent: "its ground may be made by ::before or ::after",
  bgOverlap: "another element lies over it",
  elmPartiallyObscured: "another element covers a part of it",
  elmPartiallyObscuring: "it stands only partly on its ground",
  complexTextShadows: "it has several shadows",
  shortTextContent: "a single character can be a text or a sign",
};

// Whether a text is strong enough on its ground and on everything that may lie between. Anything half transparent is
// somewhere between two grounds, which is only safe if both are lighter than the text or both darker.
function isFineOnAll({ fill, ground, grounds, isLarge }) {
  const all = [ground, ...grounds.map((color) => over(color, ground))];
  const text = over(fill, ground);
  return all.every((color) => contrast(text, color) >= (isLarge ? 3 : 4.5)) && new Set(all.map((color) => luminance(color) > luminance(text))).size === 1;
}

// What axe-core could not measure: { weak } if the colors of a drawing tell, the hint { code, detail }, or null if there is
// nothing to say. In a state, all things of the page have it at once, so there they lie over each other as they do when
// everything that can open is open.
function openQuestion({ reason, message, drawn, colors, isOpened, ...measured }, { opened, inState }) {
  if (colors && isFineOnAll(colors)) return null;
  if (drawn) {
    const [fgColor, needed] = [over(drawn.fill, drawn.ground), drawn.isLarge ? 3 : 4.5];
    const ratio = contrast(fgColor, drawn.ground);
    return ratio < needed ? { weak: { fgColor, bgColor: drawn.ground, ratio, needed } } : null;
  }
  if (PICTURES.includes(reason)) return { code: "text-on-picture", detail: "This text lies on a picture or gradient, so its contrast cannot be measured. Look at it in every width, or give the text a plain ground." };
  const isCrossing = /Obscur|Overlap/.test(reason);
  if (reason === "equalRatio" || (opened && (!isOpened || isCrossing)) || (inState && isCrossing && !colors)) return null;
  return { code: "contrast-unmeasured", detail: `The contrast of this text could not be measured: ${REASONS[reason] ?? message}.${measured.ratio ? ` By its colors, ${weak(measured)}` : ""} Look at it in every width and mode.` };
}

async function checkContrast(session, { opened }) {
  const findings = [];
  const only = { only: ["color-contrast"], closely: true };
  const nodes = await stateNodes(session);
  const plain = await session.page.evaluate(runAxe, only);
  for (const entry of weakIn(plain)) findings.push(finding("axe-color-contrast", "block", entry.element, weak(entry)));
  const named = new Set(plain.violations.map(({ place }) => place));
  for (const entry of plain.incomplete) {
    const open = openQuestion(entry, { opened });
    if (!open) continue;
    named.add(entry.place);
    findings.push(open.weak ? finding("axe-color-contrast", "block", entry.element, weak(open.weak)) : finding(open.code, "warn", entry.element, open.detail));
  }

  const followed = visitedFindings(plain, await visitedColors(session, nodes.links), "Once visited");
  findings.push(...followed);
  const isFollowed = new Set(followed.map(({ text }) => text));

  const known = new Set(weakIn(plain).map(({ element }) => element));
  const hints = new Map();
  for (const [code, state, own, around] of [
    ["contrast-hover", "Under the pointer", ["hover"], ["hover"]],
    ["contrast-focus", "With keyboard focus", ["focus", "focus-visible"], ["focus-within"]],
  ]) {
    await force(session, nodes, own, around);
    const results = await session.page.evaluate(runAxe, only);
    const visited = visitedFindings(results, await visitedColors(session, nodes.links, own), `${state} and once visited`);
    const isWeak = new Set(weakIn(results).map(({ element }) => element.slice(0, 160)));
    findings.push(...visited.filter(({ text }) => !isFollowed.has(text) && !isWeak.has(text)));
    for (const entry of weakIn(results)) if (!known.has(entry.element)) findings.push(finding(code, "block", entry.element, `${state}: ${weak(entry)}`));
    for (const entry of results.incomplete) {
      const open = named.has(entry.place) ? null : openQuestion(entry, { opened, inState: true });
      if (open?.weak) findings.push(finding(code, "block", entry.element, `${state}: ${weak(open.weak)}`));
      else if (open) hints.set(entry.place, { ...open, element: entry.element, states: [...(hints.get(entry.place)?.states ?? []), state] });
    }
  }
  await force(session, nodes, [], []);
  for (const { code, element, detail, states } of hints.values()) findings.push(finding(code, "warn", element, `${states.join(" and also ")}: ${detail}`));
  return findings;
}

async function checkBarriers({ page }) {
  const rules = { "color-contrast": { enabled: false }, "heading-order": { enabled: true }, "target-size": { enabled: true } }; // The last two are switched off in axe-core.
  const { violations } = await page.evaluate(runAxe, { tags: TAGS, rules });
  return violations.map(({ rule, help, element, message }) => (rule === "heading-order" ? finding("heading-skipped", "warn", element, "This heading skips a level. Use the next one, and set its size with a type size of the theme.") : finding(`axe-${rule}`, "block", element, `${help}. ${message}`)));
}

// Characters that no font of the system has. The fonts of the page's own rules are found in its source.
async function checkFonts({ cdp }, system) {
  const installed = new Set(system.fonts.filter((font) => font.installed).map((font) => font.family));
  const { root } = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
  const modal = await modalNode(cdp, root);
  const texts = [];
  const waiting = [root];
  while (waiting.length) {
    const node = waiting.pop();
    if (node.nodeId === modal) texts.length = waiting.length = 0; // Only what is inside is new.
    if (/^(HEAD|STYLE|SCRIPT)$/i.test(node.nodeName)) continue;
    const children = [...(node.children ?? []), ...(node.shadowRoots ?? [])];
    const text = children.filter((child) => child.nodeType === 3).map((child) => child.nodeValue).join(" ").replace(/\s+/g, " ").trim();
    if (text || /^(before|after|marker)$/.test(node.pseudoType ?? "")) texts.push({ node, text });
    waiting.push(...children.toReversed(), ...(text ? [] : (node.pseudoElements ?? []))); // With a text, the answer for it includes them.
  }
  const foreign = new Map();
  const drawn = await Promise.all(texts.map(({ node }) => usedFonts(cdp, node.nodeId)));
  for (const [i, { node, text }] of texts.entries())
    for (const { isCustomFont, familyName, glyphCount } of drawn[i]) {
      if (isCustomFont || installed.has(familyName)) continue;
      const entry = foreign.get(familyName) ?? { place: text.slice(0, 60) || `::${node.pseudoType}`, texts: 0, signs: 0 };
      entry.texts++;
      entry.signs += glyphCount;
      foreign.set(familyName, entry);
    }
  return [...foreign].map(([family, { place, texts: count, signs }]) =>
    finding("font-foreign", "block", place, `${signs} ${signs === 1 ? "character is" : "characters are"} drawn with ${family}${count > 1 ? `, here and in ${count - 1} more places` : ""}, which is not a font of the design system. Replace characters its fonts lack, also in ::before and ::after, or give the element var(--font-…). Fields, buttons and code do not take the font of the page by themselves.`),
  );
}

const cutFinding = (state) => ({ element, px, short, opens }) => opens ? finding("text-shortened", "warn", element, `${state}, a part of this text cannot be seen until a checkbox is ticked. The check only made sure that all of it is there then, so look at it in both states, or use <details>.`) : short ? finding("text-shortened", "warn", element, `${state}, this text is cut short on purpose, and nothing leads to the whole of it. Show all of it, or link to where it stands.`) : finding("text-cut", "block", element, `${state}, a part of this text cannot be seen${px ? ` (${px} px)` : ""}. Let its box grow: min-height instead of height, and no overflow: hidden around text.`);

async function checkLayout({ page }, width) {
  const cut = await page.evaluate(() => globalThis.ccVisualsLooks.cutByState());
  const isKnown = new Set(cut.plain.map(({ element }) => element));
  const findings = [...cut.plain.map(cutFinding("As it is")), ...cut.spaced.filter(({ element }) => !isKnown.has(element)).map(cutFinding("With the wider text spacing of WCAG 1.4.12"))];
  for (const { element, width: size } of await page.evaluate(() => globalThis.ccVisualsLooks.cutParts())) findings.push(finding("scrolls-sideways", "block", element, `This is ${size} px wide and sticks out of the window, where html or body hides the rest, so nobody can reach it. Give it max-width: 100%, and take overflow-x: hidden away from html and body to see what else sticks out.`));
  if (width === 1440)
    for (const { element, average, most } of await page.evaluate(() => globalThis.ccVisualsLooks.longLines())) findings.push(finding("line-long", "warn", element, `Lines have ${average} characters on average, more than ${most} are hard to read. Limit the width. The unit ch is the width of a zero, and most letters are narrower, so 60ch can hold more than 80 of them.`));
  if (width === 320) {
    const { wide, page: size, culprit } = await page.evaluate(() => globalThis.ccVisualsLooks.sideways());
    if (size) findings.push(finding("scrolls-sideways", "block", culprit, `The page is ${size} px wide in a window of 320 px. Let this element shrink or wrap; a table or code gets a box of its own with overflow-x: auto.`));
    for (const element of wide) findings.push(finding("scrolls-sideways", "block", element, "This is wider than its box, so all of it has to be scrolled sideways in a window of 320 px. Let it wrap or shrink. Only tables and code may scroll in a box."));
    const isNamed = new Set(findings.filter(({ code }) => code === "scrolls-sideways").map(({ text }) => text));
    for (const { element, width: own, room } of await page.evaluate(() => globalThis.ccVisualsLooks.wideInPlace())) if (!isNamed.has(element.slice(0, 160))) findings.push(finding("scrolls-sideways", "block", element, `This is ${own} px wide and sticks out of the ${room} px that a dialog, popover or part with a fixed place has for it in a window of 320 px. Give it max-width: 100%, or let it shrink or wrap; a table or code gets a box of its own with overflow-x: auto.`));
  }
  return findings;
}

// Text at twice its size in a window of 720 px, which is what a zoom of 200% leaves of 1440 px. Changes the page for good.
export async function checkEnlarged({ page }) {
  await page.setViewportSize({ width: 720, height: page.viewportSize().height });
  return (await page.evaluate(() => globalThis.ccVisualsLooks.cutWhenEnlarged())).map(cutFinding("With text at twice its size in a window of 720 px"));
}

// Brings an open page to rest, as it is seen once it has loaded. Pictures of it come after this. The answer has the
// number of its elements, and the ids that would mislead the checks.
export async function settlePage({ page }) {
  await page.evaluate(installPageLooks);
  return page.evaluate(() => {
    const taken = globalThis.ccVisuals.freeNames(document);
    globalThis.ccVisuals.document.documentElement.style.setProperty("scroll-behavior", "auto", "important");
    globalThis.ccVisualsLooks.settle();
    return { elements: globalThis.ccVisuals.document.getElementsByTagName("*").length, taken };
  });
}

// Texts and controls that were not shown while the page was checked, as [place in the document, name]. Those for paper
// are left out.
export async function unseenIn({ page }) {
  const unseen = await page.evaluate(() => globalThis.ccVisualsLooks.unseen());
  if (!unseen.length) return [];
  await page.emulateMedia({ media: "print" });
  const printed = new Set(await page.evaluate((places) => globalThis.ccVisualsLooks.printed(places), unseen.map(([place]) => place)));
  await page.emulateMedia({ media: "screen" });
  return unseen.filter(([place]) => !printed.has(place));
}

// Why a page cannot be measured, by the answer of settlePage.
export function unfitFor({ elements, taken }) {
  if (elements > MOST_ELEMENTS) return [unchecked("elements", `The page has ${elements} elements, more than ${MOST_ELEMENTS} cannot be checked. Split it into several pages.`)];
  if (taken.length) return [unchecked(`id="${taken[0]}"`, `A field with this id takes the place of a function that the checks need, so they would be wrong. Give it another id${taken.length > 1 ? `, and also ${taken.slice(1, 10).join(", ")}` : ""}.`)];
  return [];
}

// All checks of an open page in its width and mode. First as it opens, then once more for what a visitor can open.
// The page is not the same afterwards. `axe` is the source from `readAxe`.
export async function checkPage(session, { system, width, mode, axe = readAxe() }) {
  const { page, cdp } = session;
  const unfit = unfitFor(await settlePage(session));
  if (unfit.length) return unfit;
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  await page.evaluate(axe);

  const isMain = mode === system.worlds[system.defaultWorld].modes[0];
  const all = async (opened) => [
    ...(await checkBarriers(session)),
    ...(await checkContrast(session, { opened })),
    ...(await checkFonts(session, system)),
    ...(await checkLayout(session, width)),
    ...(await checkFocus(session, { opened, backwards: isMain })),
  ];
  const findings = [];
  const round = async (opened) => {
    await page.evaluate(() => globalThis.ccVisualsLooks.look());
    const known = new Set(findings.map(({ code, text }) => `${code} ${text}`));
    findings.push(...(await all(opened)).filter(({ code, text }) => !known.has(`${code} ${text}`)));
  };
  await round(false);
  const { isOpened, modals } = await page.evaluate(() => globalThis.ccVisualsLooks.openAll());
  if (isOpened) await round(true);
  for (let i = 0; i < modals; i++) {
    await page.evaluate((k) => globalThis.ccVisualsLooks.openModal(k), i);
    await round(true);
    await page.evaluate(() => globalThis.ccVisualsLooks.closeModal());
  }
  return findings;
}
