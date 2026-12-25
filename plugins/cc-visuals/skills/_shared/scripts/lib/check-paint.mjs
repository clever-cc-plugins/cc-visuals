import { CLEAR } from "./check-layout.mjs";

const FORBIDDEN = /<\/?(script|iframe|frame|object|embed|link|meta|base|template|foreignobject)\b|<[^>]*\s(on[a-z]+)\s*=|(@import|@font-face|:host)\b/gi;

// Looks at the source of a centre before it is put into a page.
export function lintCentre(html, page = 1) {
  const names = [...new Set([...html.matchAll(FORBIDDEN)].map((m) => (m[1] ?? m[2] ?? m[3]).toLowerCase()))];
  if (!names.length) return [];
  return [{ code: "centre-markup", severity: "block", page, slot: "centre", text: names.join(", "), detail: "A centre may only contain HTML text, inline SVG and its own styles." }];
}

// The fonts a text is drawn with. Under load the browser sometimes answers with an empty list first, so that answer is
// only believed when it stays the same, as it does for hidden text.
export async function usedFonts(cdp, nodeId) {
  let fonts = [];
  for (let i = 0; i < 5 && !fonts.length; i++) ({ fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId }));
  return fonts;
}

// The fonts that each { family, text } is really drawn with.
export async function probeFonts({ page, cdp }, samples) {
  await page.evaluate((list) => {
    for (const { family, text } of list) {
      const probe = document.body.appendChild(document.createElement("span"));
      probe.className = "font-probe";
      probe.style.fontFamily = CSS.escape(family);
      probe.textContent = text;
    }
    return document.fonts.ready.then(() => {});
  }, samples);
  const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
  const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: ".font-probe" });
  const drawn = [];
  for (const nodeId of nodeIds) drawn.push(await usedFonts(cdp, nodeId));
  await page.evaluate(() => document.querySelectorAll(".font-probe").forEach((el) => el.remove()));
  return drawn;
}

// Installed fonts of the kit that this machine does not have. The browser would quietly take another one.
export async function missingInstalledFonts({ page, cdp }, kit) {
  const families = [...new Set(kit.fonts.filter((f) => f.installed).map((f) => f.family))];
  if (!families.length) return [];
  const drawn = await probeFonts({ page, cdp }, families.map((family) => ({ family, text: "a" })));
  const missing = families.filter((family, i) => drawn[i][0]?.familyName !== family);
  return missing.map((text) => ({ code: "font-missing", severity: "block", page: 0, text, detail: "The kit uses this installed font, but this machine does not have it. Install it here, or draw where it is installed." }));
}

async function checkFonts(session, kit) {
  const { cdp } = session;
  const findings = [];
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const missing = await missingInstalledFonts(session, kit);
  if (missing.length) return missing;
  const installed = new Set(kit.fonts.filter((f) => f.installed).map((f) => f.family));
  const { root } = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
  const attribute = (node, name) => {
    const i = (node.attributes ?? []).indexOf(name);
    return i < 0 ? undefined : node.attributes[i + 1];
  };
  const visit = async (node, page, slot) => {
    page = Number(attribute(node, "data-page")) || page;
    slot = (session.rules.svgText ? attribute(node, "id") : attribute(node, "data-slot")) ?? slot;
    const text = (node.children ?? []).filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join("").trim();
    if (page && text && node.nodeName !== "STYLE") {
      const foreign = (await usedFonts(cdp, node.nodeId)).filter((f) => !f.isCustomFont && !installed.has(f.familyName));
      if (foreign.length)
        findings.push({
          code: "font-foreign",
          severity: "block",
          page,
          slot,
          text: text.slice(0, 80),
          detail: `${foreign.map((f) => `${f.glyphCount} characters are drawn with ${f.familyName}`).join(", ")}, which is not a font of the kit. Replace characters the font lacks.`,
        });
    }
    for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? [])]) await visit(child, page, slot);
  };
  await visit(root, 0, undefined);
  return findings;
}

// Weights and styles that no font of the kit has. The browser fakes them, document tools leave them out.
async function checkFaces({ page }, kit) {
  const used = await page.evaluate(() =>
    [...globalThis.ccVisuals.graphic().querySelectorAll("text, tspan")]
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()))
      .map((el) => {
        const { fontWeight, fontStyle } = getComputedStyle(el);
        return { slot: el.closest("[id]")?.id, text: el.textContent.trim(), family: globalThis.ccVisuals.familyOf({ attributes: {} }, el), weight: Number(fontWeight), style: fontStyle };
      }),
  );
  const number = (weight) => ({ normal: 400, bold: 700 })[weight] ?? Number(weight);
  const has = ({ family, weight, style }) =>
    kit.fonts.some((f) => {
      const [from, to = from] = String(f.weight).split(" ").map(number);
      return f.family === family && f.style === style && weight >= from && weight <= to;
    });
  return used
    .filter((u) => kit.fonts.some((f) => f.family === u.family) && !has(u))
    .map(({ slot, text, family, weight, style }) => ({ code: "font-faked", severity: "block", page: 1, slot, text: text.slice(0, 80), detail: `The kit has no ${family} in weight ${weight}, style ${style}. Use one it has.` }));
}

// Runs in the page. Collects painted colors that are no role of the page, and what only a style draws.
function inspectStyles(clear) {
  const COLOR = /(?:rgba?|hsla?|color|oklab|oklch|lab|lch)\([^()]*\)/g;
  const probe = document.body.appendChild(document.createElement("span"));
  const computed = (value) => {
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  const found = [...document.querySelectorAll(".frame")].flatMap((frame, i) => {
    const allowed = new Set([...frame.style].filter((p) => p.startsWith("--role-")).map((p) => computed(frame.style.getPropertyValue(p).trim())));
    const hits = new Map();
    const generated = [];
    for (const el of frame.querySelector(".centre").shadowRoot.querySelectorAll("*")) {
      const isStop = el.tagName === "stop";
      if (el.tagName === "STYLE" || (!isStop && !el.checkVisibility())) continue;
      const style = getComputedStyle(el);
      const values = [];
      if (isStop) values.push(style.stopColor);
      else if (el instanceof SVGElement) {
        const paints = el instanceof SVGGeometryElement || (el instanceof SVGTextContentElement && [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.data.trim()));
        values.push(...(paints ? [style.fill, style.stroke] : []), style.filter);
      }
      else {
        if ([...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.data.trim())) values.push(style.color, style.webkitTextFillColor);
        for (const side of ["Top", "Right", "Bottom", "Left"]) if (parseFloat(style[`border${side}Width`])) values.push(style[`border${side}Color`]);
        if (style.outlineStyle !== "none") values.push(style.outlineColor);
        values.push(style.backgroundColor, style.backgroundImage, style.boxShadow, style.textShadow, style.filter);
        for (const pseudo of ["::before", "::after"]) {
          const { content, display } = getComputedStyle(el, pseudo);
          if (!/^(none|normal)$/.test(content) && display !== "none") generated.push({ page: i + 1, text: `${pseudo} ${content}`.slice(0, 80) });
        }
        const marker = [getComputedStyle(el, "::marker").content, style.listStyleType].find((v) => /^["']/.test(v));
        if (style.display === "list-item" && marker) generated.push({ page: i + 1, text: `::marker ${marker}`.slice(0, 80) });
      }
      for (const color of values.flatMap((v) => v.match(COLOR) ?? []))
        if (!allowed.has(color) && !clear.test(color) && !hits.has(color)) hits.set(color, { text: (el.textContent.trim() || el.tagName.toLowerCase()).slice(0, 80), id: el.closest("[id]")?.id, icon: el.closest("[data-icon]")?.dataset.icon });
    }
    return [...[...hits].map(([color, hit]) => ({ page: i + 1, color, ...hit })), ...generated];
  });
  probe.remove();
  return found;
}

// Runs in the page. Finds what to measure and remembers the elements for hide().
function collectTargets({ svgText, largeType, largeBoldType }) {
  const targets = [];
  document.querySelectorAll(".frame").forEach((frame, i) => {
    const centre = frame.querySelector(".centre").shadowRoot;
    for (const el of [...frame.querySelectorAll("*"), ...centre.querySelectorAll("*")]) {
      if (/^(style|template|figure)$/i.test(el.tagName) || !el.checkVisibility({ visibilityProperty: true })) continue;
      const nodes = el instanceof SVGElement && !svgText ? [] : el.localName === "title" || el.localName === "desc" ? [] : [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.data.trim());
      const icon = el.closest("[data-icon]");
      const isShape = icon ? el === icon : el instanceof SVGGeometryElement;
      // Soft areas only group things. What stands on them is checked.
      const soft = svgText && /^(surface|field|status-.+-area)$/.test(el.dataset.fill ?? "") && !el.dataset.stroke && !el.dataset.value;
      if (!nodes.length && (!isShape || soft || el.closest("[data-decor]") || !centre.contains(el))) continue;
      const boxes = nodes.length
        ? nodes.flatMap((n) => {
            const range = document.createRange();
            range.selectNodeContents(n);
            return [...range.getClientRects()];
          })
        : [el.getBoundingClientRect()];
      const pad = nodes.length ? 0 : parseFloat(getComputedStyle(el).strokeWidth) || 0;
      const style = getComputedStyle(el);
      // Pixels of the outline. One that stands out is enough to see a shape, however pale and large its area is.
      const outline = isShape && !icon && !nodes.length && style.stroke !== "none" ? el.getTotalLength() * pad : 0;
      // Corners of a stroke can stand out of its box, and a filter paints even further.
      const matrix = isShape && el.getScreenCTM?.();
      const room = Math.ceil(8 + 4 * pad * (matrix ? Math.max(1, Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d)) : 1));
      let alone = false;
      for (let p = el; p; p = p.parentElement ?? p.getRootNode().host) alone ||= getComputedStyle(p).filter !== "none";
      targets.push({
        el,
        outline,
        room,
        alone,
        kind: nodes.length ? "text" : "shape",
        page: i + 1,
        slot: svgText ? el.closest("[id]")?.id : (el.closest("[data-slot]")?.dataset.slot ?? "centre"),
        text: (nodes.length ? nodes.map((n) => n.data.trim()).join(" ") : icon ? `icon ${icon.dataset.icon}` : el.tagName).slice(0, 80),
        large: parseFloat(style.fontSize) * (svgText ? globalThis.ccVisuals.scaleOf(el) : 1) >= (Number(style.fontWeight) >= 700 ? largeBoldType : largeType),
        left: Math.floor(Math.min(...boxes.map((b) => b.left)) - pad),
        top: Math.floor(Math.min(...boxes.map((b) => b.top)) - pad),
        right: Math.ceil(Math.max(...boxes.map((b) => b.right)) + pad),
        bottom: Math.ceil(Math.max(...boxes.map((b) => b.bottom)) + pad),
      });
    }
  });
  window.contrastTargets = targets.map(({ el }) => ({ el, style: el.getAttribute("style") }));
  window.contrastTexts = targets.filter((t) => t.kind === "text").map(({ el }) => window.contrastTargets.find((t) => t.el === el));
  return targets.map(({ el, ...rest }) => rest);
}

// Runs in the page. Hides some shapes, or all texts at once, and puts their own styles back.
function toggle({ indexes, hidden }) {
  const chosen = indexes ? indexes.map((i) => window.contrastTargets[i]) : window.contrastTexts;
  for (const { el, style } of chosen) {
    if (hidden) el.style.setProperty(...(!indexes && !(el instanceof SVGElement) ? ["-webkit-text-fill-color", "transparent"] : ["visibility", "hidden"]), "important");
    else el.setAttribute("style", style ?? "");
  }
}

// Shapes that lie clear of each other, so that hiding them together changes the same pixels as hiding them one by one.
function groupShapes(shapes) {
  const apart = (a, b) => {
    const room = Math.max(a.room, b.room);
    return a.x + a.width + room <= b.x || b.x + b.width + room <= a.x || a.y + a.height + room <= b.y || b.y + b.height + room <= a.y;
  };
  const groups = [];
  for (const shape of shapes) {
    const group = shape.alone ? undefined : groups.find((others) => others.every((other) => !other.alone && apart(shape, other)));
    if (group) group.push(shape);
    else groups.push([shape]);
  }
  return groups;
}

// Runs in a separate page with scripts, once per page of the piece. Compares each target's area with and
// without the target: `null` if nothing changed, otherwise the contrast where both differ most. Each entry of
// `pictures` shows the part of the page from x, y on without its targets.
async function compare({ before, pictures }) {
  const decode = async (data) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d", { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    return context;
  };
  const luminance = (p, i) => {
    const [r, g, b] = [0, 1, 2].map((c) => {
      const v = p[i + c] / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const full = await decode(before);
  const ratios = [];
  for (const picture of pictures) {
    const without = await decode(picture.data);
    for (const { index, x, y, width, height, outline } of picture.targets) {
      const a = full.getImageData(x, y, width, height).data;
      const b = without.getImageData(x - picture.x, y - picture.y, width, height).data;
      const changed = [];
      for (let i = 0; i < a.length; i += 4) {
        const difference = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        if (difference > 6) changed.push([difference, i]);
      }
      changed.sort((p, q) => q[0] - p[0]);
      const contrasts = changed.slice(0, Math.ceil(Math.min(changed.length / 4, outline / 2 || Infinity))).map(([, i]) => {
        const [p, q] = [luminance(a, i), luminance(b, i)];
        return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05);
      });
      ratios.push([index, contrasts.length ? contrasts.sort((p, q) => p - q)[Math.floor(contrasts.length / 2)] : null]);
    }
  }
  return ratios;
}

async function checkContrast({ browser, page, cdp, pageCount, rules }) {
  const { width, height } = rules.canvas;
  const all = await page.evaluate(collectTargets, rules);
  const shoot = async (clip) =>
    (await cdp.send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 }, captureBeyondViewport: true, optimizeForSpeed: true })).data;
  const canvasOf = (number) => ({ x: 0, y: (number - 1) * height, width, height });
  const numbers = Array.from({ length: pageCount }, (_, i) => i + 1);

  const before = [];
  const withoutText = [];
  for (const n of numbers) before.push(await shoot(canvasOf(n)));
  await page.evaluate(toggle, { hidden: true });
  for (const n of numbers) withoutText.push(await shoot(canvasOf(n)));
  await page.evaluate(toggle, { hidden: false });

  const helper = await browser.newContext({ offline: true });
  const findings = [];
  try {
    const canvas = await helper.newPage();
    for (const n of numbers) {
      const { y: offset } = canvasOf(n);
      const targets = [];
      for (const [index, target] of all.entries()) {
        if (target.page !== n) continue;
        const x = Math.max(0, target.left);
        const y = Math.max(0, target.top - offset);
        const area = { x, y, width: Math.min(width, target.right) - x, height: Math.min(height, target.bottom - offset) - y };
        if (area.width <= 0 || area.height <= 0) continue; // Outside the page: the layout check reports it.
        targets.push({ ...target, ...area, index });
      }
      const pictures = [{ x: 0, y: 0, data: withoutText[n - 1], targets: targets.filter((t) => t.kind === "text") }];
      for (const group of groupShapes(targets.filter((t) => t.kind === "shape"))) {
        const [x, y] = [Math.min(...group.map((t) => t.x)), Math.min(...group.map((t) => t.y))];
        const [right, bottom] = [Math.max(...group.map((t) => t.x + t.width)), Math.max(...group.map((t) => t.y + t.height))];
        const indexes = group.map((t) => t.index);
        await page.evaluate(toggle, { indexes, hidden: true });
        pictures.push({ x, y, data: await shoot({ x, y: y + offset, width: right - x, height: bottom - y }), targets: group });
        await page.evaluate(toggle, { indexes, hidden: false });
      }
      const ratios = new Map(await canvas.evaluate(compare, { before: before[n - 1], pictures }));
      targets.forEach(({ index, kind, slot, text, large }) => {
        const ratio = ratios.get(index);
        const add = (code, detail) => findings.push({ code, severity: "block", page: n, slot, text, detail });
        const minimum = kind === "shape" || large ? 3 : 4.5;
        if (ratio === null) {
          if (kind === "text") add("covered", "This text cannot be seen: something lies on top of it, or it has the color of its background.");
        } else if (ratio < minimum) {
          const hint = kind === "shape" ? " Mark it with data-decor if it carries no meaning." : "";
          add(`contrast-${kind}`, `Contrast ${ratio.toFixed(1)}:1, at least ${minimum}:1 is needed.${hint}`);
        }
      });
    }
  } finally {
    await helper.close();
  }
  return findings;
}

export async function checkPaint(session, kit) {
  const wayOut = (icon) => (icon ? `It is fixed in the file of the icon "${icon}". Write currentColor there instead, or choose another icon.` : session.rules.svgText ? "Use data-fill or data-stroke with a name of the kit, and opacity for lighter tones." : "Use var(--role-…), and opacity for lighter tones.");
  const styles = (await session.page.evaluate(inspectStyles, CLEAR)).map(({ page, color, text, id, icon }) => ({
    code: color ? "color-foreign" : "generated-content",
    severity: "block",
    page,
    slot: session.rules.svgText ? id : "centre",
    text,
    detail: color
      ? `${color} is not a color of ${session.rules.svgText ? "this world of the kit" : "this page's roles"}. ${wayOut(icon)}`
      : "This exists only in a style, where neither text nor position can be checked. Write it as an element.",
  }));
  return [...(await checkFonts(session, kit)), ...(session.rules.svgText ? await checkFaces(session, kit) : []), ...styles, ...(await checkContrast(session))];
}
