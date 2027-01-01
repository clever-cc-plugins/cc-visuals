// Walks through a page with the Tab key, as somebody without a mouse does, and looks whether each stop can be seen.

const MOST_STOPS = 200; // Of one way through the page. More would not fit into the time for a page.
const finding = (code, text, detail, severity = "block") => ({ code, severity, page: 1, text: text.slice(0, 160), detail });

// Runs in the page after each press. Null where nothing has the focus, { again } for a stop that this walk already had. A
// date field has several stops inside, at which the focus stays on the same element.
function readStop({ opened, compare }) {
  const { document } = globalThis.ccVisuals;
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const { settle, isShown, isVeiled, groundOf, paints, hexOf, markSeen } = globalThis.ccVisualsLooks;
  const { describe } = globalThis.ccVisuals;
  const had = globalThis.ccVisualsStops;
  if (had.has(el)) return el === globalThis.ccVisualsStop ? {} : { again: true };
  had.add(el);
  globalThis.ccVisualsStop = el;
  settle();
  if (opened && !globalThis.ccVisualsOpened.some((box) => box.contains(el))) return {};

  const labels = el.labels instanceof NodeList ? [...el.labels] : [];
  const isTiny = (box) => box.right - box.left <= 2 || box.bottom - box.top <= 2;
  const isVisible = (part) => {
    if (!isShown(part) || isVeiled(part)) return false;
    return [...part.getClientRects()].some((box) => !isTiny(box) && box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight);
  };

  if (!opened) for (const part of [el, ...labels]) if (isVisible(part)) markSeen(part);

  // Completely covered: at every point of it, something that paints lies on top.
  const isCovered = (x, y) => {
    for (const over of document.elementsFromPoint(x, y)) {
      if (over === el || el.contains(over) || over.contains(el) || labels.some((label) => label.contains(over))) return false;
      if (paints(over)) return true;
    }
    return false;
  };
  const boxes = [el, ...labels].filter(isVisible).flatMap((part) => [...part.getClientRects()]).filter((box) => !isTiny(box)).slice(0, 5);
  const points = boxes.flatMap(({ left, top, width, height }) => [0.05, 0.25, 0.5, 0.75, 0.95].flatMap((x) => [0.1, 0.5, 0.9].map((y) => [left + x * width, top + y * height])));
  const inside = points.filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
  const hidden = inside.length > 0 && inside.every((point) => isCovered(...point));
  const element = describe(el);
  // In a text field the cursor shows the focus, which WCAG 2.2, 2.4.7 accepts.
  const isField = el.localName === "textarea" || el.isContentEditable || (el.localName === "input" && !/^(checkbox|radio|range|color|file|button|submit|reset|image)$/.test(el.type));
  if (!compare || isField || hidden) return { element, hidden };

  // The rings that an outline and shadows without blur draw around an element, each { color, distance } from its edge.
  const ringsOf = ({ outlineStyle, outlineWidth, outlineOffset, outlineColor, boxShadow }) => {
    const rings = outlineStyle === "none" ? [] : [{ color: outlineColor, distance: parseFloat(outlineOffset) + parseFloat(outlineWidth) / 2 }];
    let widest = 0; // An earlier shadow lies over the later ones.
    for (const [, color, x, y, blur, spread, inset] of boxShadow.matchAll(/(\w+\([^()]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (-?[\d.]+)px( inset)?/g)) {
      if (inset || [x, y, blur].some(Number) || spread <= widest) continue;
      rings.push({ color, distance: (Number(spread) + widest) / 2 });
      widest = Number(spread);
    }
    return rings.filter(({ color, distance }) => distance > 0 && hexOf(color).endsWith("ff"));
  };
  // Whether such a ring is seen for certain at the middle of a side: in the window and in every box that cuts off, with
  // nothing foreign over it, and in another color than the ground.
  const isRingSeen = (part) =>
    ringsOf(getComputedStyle(part)).some(({ color, distance }) => {
      const { left, right, top, bottom } = part.getBoundingClientRect();
      const [middle, centre] = [(left + right) / 2, (top + bottom) / 2];
      return [[left - distance, centre], [right + distance, centre], [middle, top - distance], [middle, bottom + distance]].some(([x, y]) => {
        const over = document.elementFromPoint(x, y);
        if (!over?.contains(part) || getComputedStyle(over).backgroundImage !== "none" || hexOf(groundOf(over)) === hexOf(color)) return false;
        for (let box = part.parentElement; box; box = box.parentElement) {
          const { overflowX, overflowY, clipPath, contain } = getComputedStyle(box);
          if (overflowX === "visible" && overflowY === "visible" && clipPath === "none" && contain === "none") continue;
          const edge = box.getBoundingClientRect();
          if (box !== document.body && (clipPath !== "none" || x <= edge.left + 1 || x >= edge.right - 1 || y <= edge.top + 1 || y >= edge.bottom - 1)) return false;
        }
        return true;
      });
    });

  // Whether anything near the element looks different with the focus. Whatever is left open, such as an outline that a
  // box may cut off, the pictures decide.
  const near = new Set([el, ...labels]);
  for (let i = 0, box = el.parentElement; i < 4 && box && box !== document.body; i++, box = box.parentElement) near.add(box);
  for (let i = 0, next = el.nextElementSibling; i < 5 && next; i++, next = next.nextElementSibling) near.add(next);
  const looks = () =>
    [...near].map((part) => {
      if (!isVisible(part)) return "";
      return ["", "::before", "::after"]
        .map((pseudo) => {
          const style = getComputedStyle(part, pseudo);
          if (pseudo && style.content === "none") return "";
          return [style.backgroundColor, style.backgroundImage, style.color, style.textDecorationLine === "none" ? "" : `${style.textDecorationLine} ${style.textDecorationStyle} ${style.textDecorationColor} ${style.textDecorationThickness}`, ...["Top", "Right", "Bottom", "Left"].map((side) => (parseFloat(style[`border${side}Width`]) ? style[`border${side}Width`] + style[`border${side}Style`] + style[`border${side}Color`] : "")), style.fill, style.stroke].join("|");
        })
        .join("||");
    });
  const focused = looks();
  const parts = [...near].filter(isVisible);
  const rings = () => parts.map((part) => ["", "::before", "::after"].map((pseudo) => getComputedStyle(part, pseudo)).map(({ outline, outlineOffset, boxShadow }) => `${outline} ${outlineOffset} ${boxShadow}`));
  const ringed = rings();
  const isSeen = parts.map((part) => isRingSeen(part));
  el.blur();
  settle();
  const plain = looks();
  const isNew = rings().map((list, i) => list.map((ring, k) => ring !== ringed[i][k]));
  el.focus({ preventScroll: true });
  settle();
  const changed = isNew.some(([own], i) => own && isSeen[i]) || focused.some((look, i) => look !== plain[i]);
  if (changed) return { element };
  // The picture shows the element and every part with a new ring. That of ::before or ::after can reach around the box in which they are placed.
  const drawn = parts.flatMap((part, i) => (isNew[i].includes(true) ? [part, ...(isNew[i][1] || isNew[i][2] ? [part.offsetParent ?? part] : [])] : [])).map((part) => part.getBoundingClientRect());
  const shown = [...boxes, ...drawn];
  const all = shown.length ? { left: Math.min(...shown.map((box) => box.left)), top: Math.min(...shown.map((box) => box.top)), right: Math.max(...shown.map((box) => box.right)), bottom: Math.max(...shown.map((box) => box.bottom)) } : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const [x, y] = [Math.max(0, all.left - 16), Math.max(0, all.top - 16)];
  return { element, doubt: { x: x + scrollX, y: y + scrollY, width: Math.max(1, Math.min(innerWidth, all.right + 16) - x), height: Math.max(1, Math.min(innerHeight, all.bottom + 16) - y), scale: 1 } };
}

const shot = async (cdp, clip) => (await cdp.send("Page.captureScreenshot", { format: "png", clip })).data;

// The styles do not tell, so the pictures decide, for example about an outline or a drawing inside a label.
async function looksTheSame({ page, cdp }, clip) {
  const focused = await shot(cdp, clip);
  await page.evaluate(() => {
    globalThis.ccVisualsFocused = globalThis.ccVisuals.document.activeElement;
    globalThis.ccVisualsFocused.blur();
    globalThis.ccVisualsLooks.settle();
  });
  const plain = await shot(cdp, clip);
  await page.evaluate(() => globalThis.ccVisualsFocused.focus({ preventScroll: true }));
  return focused === plain;
}

// `backwards` adds the way back with Shift and Tab. A header that stays in place mostly hides stops on that way, because
// the browser does not scroll for an element that is in the window, although covered. With `opened`, only stops inside
// what was opened count, and whether they are covered does not: everything is open at once there.
export async function checkFocus(session, { opened = false, backwards = true } = {}) {
  const { page } = session;
  const findings = new Map();
  const add = (code, element, detail) => findings.set(`${code} ${element}`, finding(code, element, detail));
  for (const key of backwards && !opened ? ["Tab", "Shift+Tab"] : ["Tab"]) {
    await page.evaluate(() => void ([globalThis.ccVisualsStops, globalThis.ccVisualsStop] = [new Set()]));
    let outside = 0;
    for (let stops = 0; ; stops++) {
      if (stops === MOST_STOPS) {
        findings.set("stops", finding("stops-unchecked", "keyboard", `Only the first ${MOST_STOPS} stops for the Tab key were looked at. Try the others yourself with the keyboard: each one has to be seen and has to show the focus. Fewer links on one page help visitors too.`, "warn"));
        break;
      }
      await page.keyboard.press(key);
      const stop = await page.evaluate(readStop, { opened, compare: key === "Tab" });
      if (!stop && ++outside > 1) break;
      if (stop?.again) break;
      if (!stop?.element) continue;
      if (stop.hidden && !opened) add("focus-hidden", stop.element, `Whoever moves to this element with ${key === "Tab" ? "Tab" : "Shift and Tab"} does not see it, because something lies over it. For a header that stays in place, set scroll-padding-top on html to its height.`);
      if (stop.doubt && (await looksTheSame(session, stop.doubt))) add("focus-invisible", stop.element, "Nothing changes when this element gets the keyboard focus. Give :focus-visible an outline of var(--color-focus), or for a hidden field its label.");
    }
  }
  await page.evaluate(() => {
    globalThis.ccVisuals.document.activeElement?.blur?.();
    scrollTo(0, 0);
  });
  return [...findings.values()];
}
