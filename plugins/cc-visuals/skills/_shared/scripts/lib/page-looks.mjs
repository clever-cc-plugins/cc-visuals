// Runs once in a website page that is checked, beside the page tools, and offers what the checks measure there. Nothing
// of the page itself has run, and `ccVisuals.freeNames` comes first, so the functions of the browser are what they seem.
export function installPageLooks() {
  const { describe, document } = globalThis.ccVisuals;

  // Elements that never stop moving, such as a line of news. A movement that ends leaves its element where it is seen.
  const running = (globalThis.ccVisualsRunning ??= new WeakSet()); // Kept, because this function can run twice in a page.
  const noteRunning = () => {
    for (const { effect } of document.getAnimations())
      if (effect?.getTiming().iterations === Infinity && !effect.pseudoElement && effect.getKeyframes().some((frame) => Object.keys(frame).some((name) => /^(transform|translate|offsetDistance|left|right|top|bottom|margin|inset)/.test(name)))) running.add(effect.target);
  };

  // The end of every change that is under way, because a color halfway is nobody's choice. What never ends is stopped.
  const settle = () => {
    for (let round = 0; round < 3; round++) {
      noteRunning();
      const changes = document.getAnimations().filter((animation) => animation.playState === "running" || animation.pending);
      if (!changes.length) return;
      for (const animation of changes) {
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
      }
    }
  };

  const sheetOf = (css) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return sheet;
  };
  const withSheet = (sheet, use) => {
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    settle();
    try {
      return use();
    } finally {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((other) => other !== sheet);
      settle();
    }
  };

  const isShown = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const isClear = (color) => /^transparent$|^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(color);

  const canvas = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const hexOf = (color) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    return `#${[...canvas.getImageData(0, 0, 1, 1).data].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  };
  const groundOf = (el) => {
    for (let box = el; box; box = box.parentElement) if (!isClear(getComputedStyle(box).backgroundColor)) return getComputedStyle(box).backgroundColor;
    return "white";
  };

  // Whether an element hides what is below it.
  const paints = (part) =>
    /^(img|video|canvas|picture|svg)$/.test(part.localName) ||
    ["", "::before", "::after"].some((pseudo) => {
      const { backgroundColor, backgroundImage, content, opacity } = getComputedStyle(part, pseudo);
      return (!pseudo || content !== "none") && Number(opacity) > 0.5 && (backgroundImage !== "none" || !(isClear(backgroundColor) || /(,|\/) ?0?\.[0-4]\d*\)$/.test(backgroundColor)));
    });

  // The color of a text with all the grounds it may have: what lies below it at several points, and plain ::before and
  // ::after of the boxes around it, wherever they are. Null if something covers it or a ground is no plain color.
  const groundsOf = (el) => {
    const boxes = [];
    for (let box = el; box; box = box.parentElement) boxes.push([box, box.scrollLeft, box.scrollTop]);
    try {
      return readGrounds(el);
    } finally {
      for (const [box, left, top] of boxes) box.scrollTo({ left, top, behavior: "instant" }); // Also boxes with overflow: hidden were moved.
    }
  };
  // Whether a ::before or ::after can lie below a text, by its size and, if it is placed, by its place. A thin line or a
  // mark beside the text does not. In doubt it can.
  const mayLieBelow = (box, style, rects) => {
    const size = (axis, ends) => parseFloat(style[axis]) + (style.boxSizing === "border-box" ? 0 : ends.reduce((sum, end) => sum + parseFloat(style[`padding${end}`]) + parseFloat(style[`border${end}Width`]), 0));
    const [width, height] = [size("width", ["Left", "Right"]), size("height", ["Top", "Bottom"])];
    if (style.transform !== "none" || Number.isNaN(width + height)) return true;
    let holder = box;
    while (holder && getComputedStyle(holder).position === "static" && getComputedStyle(holder).transform === "none") holder = holder.parentElement;
    const isPlaced = style.position === "absolute" && holder?.getClientRects().length === 1;
    const { left, top } = holder?.getBoundingClientRect() ?? {};
    const x = isPlaced ? left + holder.clientLeft - holder.scrollLeft + parseFloat(style.left) + parseFloat(style.marginLeft) : NaN;
    const y = isPlaced ? top + holder.clientTop - holder.scrollTop + parseFloat(style.top) + parseFloat(style.marginTop) : NaN;
    return rects.some((line) => {
      const least = (line.bottom - line.top) / 4;
      const [across, down] = [Number.isNaN(x) ? width : Math.min(x + width, line.right) - Math.max(x, line.left), Number.isNaN(y) ? height : Math.min(y + height, line.bottom) - Math.max(y, line.top)];
      return across > Math.min(least, (line.right - line.left) / 4) && down > least;
    });
  };
  const readGrounds = (el) => {
    el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
    const grounds = new Set();
    const range = document.createRange();
    range.selectNodeContents(el);
    let isFound = false;
    const rects = [...range.getClientRects()].slice(0, 10);
    for (const { left, top, width, height } of rects)
      for (const x of [0.02, 0.5, 0.98])
        for (const y of [0.2, 0.5, 0.8]) {
          const stack = document.elementsFromPoint(left + x * width, top + y * height);
          const place = stack.findIndex((part) => el.contains(part));
          if (place < 0) continue; // Its box cuts it off there.
          isFound = true;
          if (stack.slice(0, place).some((part) => !part.contains(el) && paints(part))) return null;
          for (const part of stack.slice(place)) {
            const { backgroundColor, backgroundImage } = getComputedStyle(part);
            if (backgroundImage !== "none" || /^(img|video|canvas|svg)$/.test(part.localName)) return null;
            const color = hexOf(backgroundColor);
            if (!color.endsWith("00")) grounds.add(color);
            if (color.endsWith("ff")) break;
          }
        }
    if (!isFound) return null;
    for (let box = el; box; box = box.parentElement)
      for (const pseudo of ["::before", "::after"]) {
        const style = getComputedStyle(box, pseudo);
        const { content, backgroundColor, backgroundImage } = style;
        if (content === "none" || (backgroundImage === "none" && isClear(backgroundColor)) || !mayLieBelow(box, style, rects)) continue;
        if (backgroundImage !== "none") return null;
        grounds.add(hexOf(backgroundColor));
      }
    return { fill: hexOf(getComputedStyle(el).color), ground: hexOf(groundOf(el)).slice(0, 7), grounds: [...grounds], isLarge: isLarge(getComputedStyle(el)) };
  };
  const isLarge = ({ fontSize, fontWeight }, scale = 1) => parseFloat(fontSize) * scale >= 24 || (parseFloat(fontSize) * scale >= 18.66 && Number(fontWeight) >= 700); // As WCAG 2.2, 1.4.3.

  // Whether an element shows nothing and is there for screen readers alone, by one of the usual ways to write that.
  const isVeil = (el) => {
    const { clip, clipPath, position, display, overflowX } = getComputedStyle(el);
    if (/^inset\((50|100)%/.test(clipPath)) return true;
    if (/absolute|fixed/.test(position) && clip !== "auto") {
      const [top, right, bottom, left] = clip.match(/-?[\d.]+(?=px)|auto/g)?.map(Number) ?? [];
      if (right - left <= 2 && bottom - top <= 2) return true;
    }
    const [width, height] = [el.clientWidth, el.clientHeight];
    return display !== "inline" && overflowX !== "visible" && width > 0 && width <= 2 && height > 0 && height <= 2;
  };
  // Whether a box shows a picture instead of its text, which it pushes out of sight with an indent.
  const isIcon = (el) => {
    const { textIndent, overflowX, whiteSpace } = getComputedStyle(el);
    if (overflowX === "visible" || !/nowrap|^pre$/.test(whiteSpace)) return false;
    if ((textIndent.endsWith("%") ? (parseFloat(textIndent) / 100) * el.clientWidth : parseFloat(textIndent)) < el.clientWidth || !el.clientWidth) return false;
    return ["", "::before", "::after"].some((pseudo) => {
      const { backgroundImage, maskImage, content } = getComputedStyle(el, pseudo);
      return (!pseudo || content !== "none") && (backgroundImage !== "none" || maskImage !== "none" || (pseudo && content !== '""'));
    }) || Boolean(el.querySelector("img, svg"));
  };
  const isVeiled = (el) => {
    for (let box = el; box; box = box.parentElement) if (isVeil(box)) return true;
    return false;
  };

  const SHAPES = "path, rect, circle, ellipse, line, polyline, polygon, image, use, foreignObject";
  const MOST_COMPARED = 20_000; // Of a text with the outline of a shape, which is slow. Beyond that nothing is claimed.
  // Reads the colors of a text in a drawing and of the page below it. Null if a shape, a picture or something translucent
  // lies there too. The boxes of all shapes are read once for as long as the returned function is used.
  const drawingReader = () => {
    const drawings = new Map();
    let compared = 0;
    const shapesOf = (drawing) => {
      if (!drawings.has(drawing)) {
        const shapes = [...drawing.querySelectorAll(SHAPES)].filter(isShown).map((shape) => {
          const { fill, stroke, strokeWidth } = getComputedStyle(shape);
          const { left, top, right, bottom } = shape.getBoundingClientRect();
          const matrix = shape instanceof SVGGeometryElement ? shape.getScreenCTM() : null;
          const line = matrix && stroke !== "none" ? 2 * parseFloat(strokeWidth) * Math.hypot(matrix.c, matrix.d) : 0; // More than its half, for the tips of corners.
          return { shape, fill, stroke, matrix, left: left - line, top: top - line, right: right + line, bottom: bottom + line };
        });
        drawings.set(drawing, shapes);
      }
      return drawings.get(drawing);
    };
    return (el) => plainDrawingText(el, shapesOf, () => ++compared > MOST_COMPARED);
  };
  const plainDrawingText = (el, shapesOf, isTooMuch) => {
    const text = el.closest("text");
    if (!text) return null;
    const box = text.getBoundingClientRect();
    const drawing = text.ownerSVGElement;
    const touches = ({ shape, fill, stroke, matrix, left, top, right, bottom }) => {
      if (left >= box.right || right <= box.left || top >= box.bottom || bottom <= box.top) return false;
      if (!matrix || isTooMuch()) return true;
      const toShape = matrix.inverse();
      return [0.02, 0.25, 0.5, 0.75, 0.98].some((x) => [0.1, 0.5, 0.9].some((y) => {
        const point = new DOMPoint(box.left + x * box.width, box.top + y * box.height).matrixTransform(toShape);
        return (fill !== "none" && shape.isPointInFill(point)) || (stroke !== "none" && shape.isPointInStroke(point));
      }));
    };
    if (shapesOf(drawing).some(touches)) return null;
    for (let box = el; box; box = box.parentElement) if (Number(getComputedStyle(box).opacity) < 1 || getComputedStyle(box).backgroundImage !== "none") return null;
    const { fill, fillOpacity } = getComputedStyle(el);
    if (!CSS.supports("color", fill) || fillOpacity !== "1") return null;
    const { c, d } = text.getScreenCTM();
    const ground = hexOf(groundOf(drawing));
    return ground.endsWith("ff") ? { fill: hexOf(fill), ground: ground.slice(0, 7), isLarge: isLarge(getComputedStyle(el), Math.hypot(c, d)) } : null;
  };

  // Opens what a visitor can open without scripts, all at once except for modal dialogs. Returns whether there was
  // anything, and how many times `openModal` has something to open.
  const openAll = () => {
    const closed = [...document.querySelectorAll("details:not([open])")];
    for (const details of closed) {
      details.removeAttribute("name"); // Of a group only one could be open.
      details.setAttribute("open", "");
    }
    const popovers = [...document.querySelectorAll("[popover]")].filter((el) => !el.matches(":popover-open"));
    for (const el of popovers) {
      el.setAttribute("popover", "manual");
      el.showPopover();
    }
    const isPlain = new Set([...document.querySelectorAll('[command="show" i]')].map((button) => button.getAttribute("commandfor")));
    const waiting = [...document.querySelectorAll("dialog:not([open], [popover])")];
    const dialogs = waiting.filter((el) => isPlain.has(el.id));
    for (const el of dialogs) el.setAttribute("open", "");
    modals = waiting.filter((el) => !dialogs.includes(el)).flatMap((el) => (el.querySelector("[popover]") ? [{ el }, { el, withPopovers: true }] : [{ el }]));
    globalThis.ccVisualsOpened = [...closed, ...popovers, ...dialogs];
    settle();
    return { isOpened: globalThis.ccVisualsOpened.length > 0, modals: modals.length };
  };

  // Modal dialogs open one at a time, because each one locks the rest of the page, and the browser keeps only these in
  // the window. The popovers inside cover them, so they have a turn of their own.
  let modals = [];
  let shown = [];
  let scope = null; // While a modal dialog is open, only its texts are read.
  const openModal = (i) => {
    const { el, withPopovers } = modals[i];
    for (let box = el; box; box = box.parentElement?.closest("dialog")) if (!box.matches("[open], :popover-open")) shown.unshift(box);
    for (const box of shown) HTMLDialogElement.prototype.showModal.call(box);
    const popovers = [...el.querySelectorAll("[popover]")];
    for (const popover of popovers) {
      popover.hidePopover();
      if (withPopovers) popover.showPopover(); // Again, to lie above the dialog.
    }
    scope = el;
    globalThis.ccVisualsOpened = withPopovers ? popovers : [el];
    settle();
  };
  const closeModal = () => {
    for (const box of shown.reverse()) HTMLDialogElement.prototype.close.call(box);
    [shown, scope] = [[], null];
  };
  const root = () => scope ?? document.documentElement;

  // ---- Texts and what cuts them off ----

  // Which boxes can hide a part of an element: the inner ones first. Those that scroll only move it.
  const clips = new Map();
  const styles = new Map();
  const styleOf = (el) => {
    if (!styles.has(el)) styles.set(el, getComputedStyle(el));
    return styles.get(el);
  };
  const viewportSource = () => (getComputedStyle(document.documentElement).overflowX === "visible" && document.body ? document.body : document.documentElement);
  const clipOf = (el, source) => {
    if (clips.has(el)) return clips.get(el);
    const { overflowX, overflowY, borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth } = styleOf(el);
    let clip = null;
    if (isVeil(el) || isIcon(el)) clip = { isVeil: true };
    else if (el === source) clip = /hidden|clip/.test(overflowX) ? { x: "hidden", y: "visible", left: 0, right: document.documentElement.clientWidth, top: -Infinity, bottom: Infinity, el } : null;
    else if (el !== document.documentElement && (overflowX !== "visible" || overflowY !== "visible")) {
      const r = el.getBoundingClientRect();
      clip = { x: overflowX, y: overflowY, left: r.left + parseFloat(borderLeftWidth), right: r.right - parseFloat(borderRightWidth), top: r.top + parseFloat(borderTopWidth), bottom: r.bottom - parseFloat(borderBottomWidth), el };
    }
    clips.set(el, clip);
    return clip;
  };
  const outerOf = (el) => {
    const { position } = styleOf(el);
    if (position === "fixed") return null;
    return position === "absolute" ? el.offsetParent : el.parentElement;
  };

  const blockOf = (el) => {
    let block = el;
    while (/^(inline|contents|ruby.*)$/.test(styleOf(block).display) && block.parentElement) block = block.parentElement;
    return block;
  };

  // The visible texts as blocks { el, text, rects }, one rectangle for every piece of a line.
  const readTexts = () => {
    clips.clear();
    styles.clear();
    const blocks = new Map();
    const texts = document.createTreeWalker(scope ?? document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const shown = new Map();
    while (texts.nextNode()) {
      const node = texts.currentNode;
      if (!/\S/.test(node.data)) continue;
      const parent = node.parentElement;
      if (!shown.has(parent)) shown.set(parent, !/^(style|script|title|desc|option|textarea)$/.test(parent.localName) && isShown(parent));
      if (!shown.get(parent)) continue;
      const block = blockOf(parent);
      if (!blocks.has(block)) blocks.set(block, { el: block, text: "", rects: [] });
      const entry = blocks.get(block);
      entry.text += node.data;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 0) entry.rects.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, parent });
    }
    return [...blocks.values()];
  };

  // Parts that wait outside of a box until something moves them in, such as the pages of a slider or a menu.
  const isMoved = (el, clip) => {
    for (let box = el; box && box !== clip; box = box.parentElement) {
      const { position, transform, translate, marginLeft, marginTop, transitionProperty, transitionDuration } = styleOf(box);
      if (/absolute|fixed/.test(position) || transform !== "none" || translate !== "none" || parseFloat(marginLeft) < 0 || parseFloat(marginTop) < 0) return true;
      if (/transform|translate|left|right|top|margin|inset/.test(transitionProperty) && /[1-9]/.test(transitionDuration)) return true;
    }
    const { transitionProperty, transitionDuration } = styleOf(clip);
    return /height|rows/.test(transitionProperty) && /[1-9]/.test(transitionDuration);
  };
  const isRunning = (el, clip) => {
    for (let box = el; box && box !== clip; box = box.parentElement) if (running.has(box)) return true;
    return false;
  };
  // Beyond the end of a box, where nobody puts anything on purpose. What waits before its start was moved there.
  const isBehind = (line, clip, axis) => (axis === "y" ? line.top >= clip.bottom - 1 : styleOf(clip.el).direction === "rtl" ? line.right <= clip.left + 1 : line.left >= clip.right - 1);

  const ROUNDING = 1.5;
  // How much of a line is hidden: { part } in px, or { all }, with `lost` if that is no purpose. Null for texts that only
  // screen readers get.
  const hiddenPart = ({ parent, ...rect }, source) => {
    const line = { ...rect };
    let part = 0;
    const height = parseFloat(styleOf(parent).lineHeight) || line.bottom - line.top;
    const spare = Math.max(0, line.bottom - line.top - height) / 2; // The font reserves more height than a tight line has. Nothing is drawn there.
    for (let el = parent; el; el = outerOf(el)) {
      const clip = clipOf(el, source);
      if (!clip) continue;
      if (clip.isVeil) return null;
      const isClosed = clip.right - clip.left <= 2 || clip.bottom - clip.top <= 2;
      if (isClosed) return { all: true };
      if (isRunning(parent, clip.el)) continue; // All of it comes by.
      for (const [axis, from, to, room] of [["x", "left", "right", 0], ["y", "top", "bottom", spare]]) {
        if (clip[axis] === "visible") continue;
        if (/auto|scroll/.test(clip[axis])) {
          const size = Math.min(line[to] - line[from], clip[to] - clip[from]);
          line[from] = Math.max(clip[from], Math.min(line[from], clip[to] - size));
          line[to] = line[from] + size;
        } else if (line[to] <= clip[from] + 1 || line[from] >= clip[to] - 1) return { all: true, lost: isBehind(line, clip, axis) && !isMoved(parent, clip.el) };
        else {
          const cut = Math.max(clip[from] - line[from], line[to] - clip[to]) - room;
          if (cut > ROUNDING && cut > part) part = cut;
        }
      }
    }
    return { part };
  };

  // Whether a text is shortened on purpose, and if so, whether the whole of it is behind a link.
  const shortenedBy = (el) => {
    for (let box = el; box && box !== document.body; box = box.parentElement) {
      const { textOverflow, webkitLineClamp } = styleOf(box);
      if (textOverflow !== "clip" || webkitLineClamp !== "none") return { isLinked: Boolean(box.closest("a[href]") ?? box.closest("article, li, td, a, section, div")?.querySelector("a[href]")) };
    }
    return null;
  };

  // Blocks of text of which a part is hidden. A block that is hidden altogether stays out, unless it is lost or was not in
  // `before`. `short` ones are cut on purpose, with an ellipsis.
  const plainOf = ({ el, ...entry }) => entry; // Elements cannot leave the page.
  const cutTexts = (before) => {
    const source = viewportSource();
    const [gone, whole] = [new Set(), new Set()];
    const cut = [];
    for (const { el, rects } of readTexts()) {
      const parts = rects.map((rect) => hiddenPart(rect, source)).filter(Boolean);
      const away = parts.filter(({ all }) => all).length;
      if (parts.length && away === parts.length) gone.add(el);
      const most = Math.max(0, ...parts.map(({ part = 0 }) => part));
      if (parts.length && !most && !away) whole.add(el);
      if (!most && (!away || (away === parts.length && !parts.some(({ lost }) => lost) && (!before || before.has(el))))) continue;
      const shortened = shortenedBy(el);
      if (shortened?.isLinked || el.closest('[aria-hidden="true"]')) continue;
      cut.push({ el, element: describe(el), px: Math.ceil(most), short: Boolean(shortened) });
    }
    return { cut, gone, whole };
  };

  // The spacing of WCAG 2.2, 1.4.12. Joined scripts have no space between letters, and drawings are pictures.
  const SPACING = sheetOf(`:not(#\\_#\\_, svg *) { line-height: 1.5 !important; word-spacing: 0.16em !important }
    :not(#\\_#\\_, svg *) { letter-spacing: 0.12em !important }
    :is(:lang(ar), :lang(fa), :lang(ur), :lang(ps), :lang(sd), :lang(ug), :lang(ckb), :lang(syr)):not(#\\_#\\_#\\_, svg *) { letter-spacing: normal !important }
    p:not(#\\_#\\_) { margin-bottom: 2em !important }`);
  // Texts that a checkbox opens are cut on purpose: with every box ticked, all of them can be seen.
  const cutUnlessTicked = (before) => {
    const plain = cutTexts(before);
    const boxes = [...document.querySelectorAll("input[type=checkbox]")].filter((box) => !box.checked);
    if (!plain.cut.length || !boxes.length) return plain;
    const tick = (state) => {
      for (const box of boxes) box.checked = state;
      settle();
    };
    tick(true);
    const { whole } = cutTexts();
    tick(false);
    return { ...plain, cut: plain.cut.map((entry) => ({ ...entry, opens: whole.has(entry.el) })) };
  };
  const cutByState = () => {
    const plain = cutUnlessTicked();
    const spaced = withSheet(SPACING, () => cutUnlessTicked(plain.gone));
    return { plain: plain.cut.map(plainOf), spaced: spaced.cut.map(plainOf) };
  };
  const cutWhenEnlarged = () => {
    const { style } = document.documentElement;
    const inAll = (read) =>
      [-1, ...modals.keys()].map((i) => {
        if (i >= 0) openModal(i);
        const found = read(i + 1);
        if (i >= 0) closeModal();
        return found;
      });
    const before = inAll(() => cutTexts().gone);
    style.setProperty("font-size", `${2 * parseFloat(getComputedStyle(document.documentElement).fontSize)}px`, "important");
    settle();
    return inAll((i) => cutUnlessTicked(before[i]).cut.map(plainOf)).flat();
  };

  // Pictures and fields that the window cuts off because html or body hides what sticks out.
  const cutParts = () => {
    clips.clear();
    styles.clear();
    const source = viewportSource();
    const window = clipOf(source, source);
    if (!window || window.isVeil) return [];
    const isInner = (el) => {
      for (let box = outerOf(el); box && box !== source; box = outerOf(box)) if (clipOf(box, source)) return true;
      return styleOf(el).position === "fixed";
    };
    return [...document.querySelectorAll("img, video, canvas, svg, input, select, textarea, button")].flatMap((el) => {
      const { left, right, width } = el.getBoundingClientRect();
      const out = styleOf(source).direction === "rtl" ? window.left - left : right - window.right;
      if (out <= ROUNDING || !isShown(el) || el.parentElement.closest("svg") || el.closest('[aria-hidden="true"]') || (el.localName === "img" && !el.getAttribute("alt")) || isInner(el) || isMoved(el, source) || isVeiled(el)) return [];
      return [{ element: describe(el), width: Math.round(width) }];
    });
  };

  // ---- What nobody has seen ----

  const CONTROLS = "input:not([type=hidden]), select, textarea, button";
  const seen = new Set();
  const markSeen = (el) => [el, ...el.querySelectorAll("*")].forEach((part) => seen.add(part));
  // Remembers which texts and controls are shown now, wherever one can scroll to.
  const look = () => {
    const isReached = ({ left, right, top, bottom }, el) => {
      const isFixed = styleOf(el).position === "fixed";
      return isFixed ? right > 0 && bottom > 0 && left < innerWidth && top < innerHeight : right + scrollX > 0 && bottom + scrollY > 0;
    };
    const blocks = readTexts();
    const source = viewportSource();
    for (const { rects } of blocks)
      for (const rect of rects) {
        if (seen.has(rect.parent) || !isReached(rect, fixedOf(rect.parent))) continue;
        const hidden = hiddenPart(rect, source);
        if (hidden && !hidden.all) seen.add(rect.parent);
      }
    for (const el of document.querySelectorAll(CONTROLS)) if (isShown(el) && isReached(el.getBoundingClientRect(), fixedOf(el))) seen.add(el);
  };
  const fixedOf = (el) => {
    for (let box = el; box; box = box.parentElement) if (styleOf(box).position === "fixed") return box;
    return el;
  };
  const NO_CONTENT = '[hidden], [aria-hidden="true"], script, style, template, title, desc, defs, symbol, metadata, option, datalist, textarea, video, audio, canvas, object, iframe, progress, meter, rp, noscript, annotation, annotation-xml';
  const isInIcon = (el) => {
    for (let box = el; box; box = box.parentElement) if (isIcon(box)) return true;
    return false;
  };
  // Those of the `places` that are shown now, on paper, and lead nowhere, so they are meant for it.
  const printed = (places) => {
    const all = document.getElementsByTagName("*");
    return places.filter((place) => isShown(all[place]) && !all[place].closest(`a[href], ${CONTROLS}`));
  };
  const FAR = -1500; // Whoever moves a text that far to the left means it for screen readers.
  // The texts and controls that no look has found, as [place in the document, name].
  const unseen = () => {
    const found = new Set();
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) if (/\S/.test(texts.currentNode.data)) found.add(texts.currentNode.parentElement);
    for (const el of document.querySelectorAll(CONTROLS)) if (![...el.labels].some((label) => [label, ...label.querySelectorAll("*")].some((part) => seen.has(part)))) found.add(el);
    const places = new Map([...document.getElementsByTagName("*")].map((el, i) => [el, i]));
    return [...found].filter((el) => !seen.has(el) && !el.closest(NO_CONTENT) && !isVeiled(el) && !isInIcon(el) && !(isShown(el) && el.getBoundingClientRect().right < FAR)).map((el) => [places.get(el), describe(el)]);
  };

  // ---- Lines and sideways scrolling ----

  const CJK = /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Hang}]/gu;
  // Running text whose lines are too long on average. A single line needs no way back to the next one.
  const longLines = () =>
    readTexts().flatMap(({ el, text, rects }) => {
      if (el.closest("pre, h1, h2, h3, h4, h5, h6, svg")) return [];
      const lines = [];
      for (const { left, right, top, bottom } of rects) {
        const last = lines.at(-1);
        if (last && Math.abs((top + bottom) / 2 - last.middle) < Math.max(bottom - top, last.height) / 2) last.width += right - left;
        else lines.push({ middle: (top + bottom) / 2, height: bottom - top, width: right - left });
      }
      if (lines.length < 2) return [];
      const signs = [...text.replace(/\s+/g, " ").trim()].length;
      const most = (text.match(CJK)?.length ?? 0) > signs / 2 ? 40 : 80;
      const full = lines.slice(0, -1).reduce((sum, { width }) => sum + width, 0) / (lines.length - 1);
      const average = Math.round((signs * full) / lines.reduce((sum, { width }) => sum + width, 0));
      return average > most ? [{ element: describe(el), average, most }] : [];
    });

  // What makes the page scroll sideways: the innermost elements that stick out, and lines and forms that scroll in a box
  // although they are no table or code.
  const sideways = () => {
    const blocks = readTexts();
    const wide = [];
    for (const { el, rects } of blocks) {
      if (el.closest("table, pre, code, svg, math")) continue;
      for (let box = el; box && box !== document.body; box = outerOf(box)) {
        if (!/auto|scroll/.test(styleOf(box).overflowX) || box.scrollWidth <= box.clientWidth + 1) continue;
        if (rects.some(({ left, right }) => right - left > box.clientWidth + 1)) wide.push(describe(el));
        break;
      }
    }
    const forms = [];
    for (const el of document.querySelectorAll("form, fieldset, input, select, textarea, button")) {
      if (el.closest("table, pre, code, svg, math") || forms.some((form) => form.contains(el)) || !isShown(el)) continue;
      for (let box = outerOf(el); box && box !== document.body; box = outerOf(box)) {
        if (!/auto|scroll/.test(styleOf(box).overflowX) || box.scrollWidth <= box.clientWidth + 1) continue;
        if (el.getBoundingClientRect().width > box.clientWidth + 1) forms.push(el);
        break;
      }
    }
    wide.push(...forms.map(describe));
    const { scrollWidth, clientWidth } = document.scrollingElement;
    if (scrollWidth <= clientWidth + 1 || /hidden|clip/.test(getComputedStyle(viewportSource()).overflowX)) return { wide };
    const out = [...document.body.querySelectorAll("*")].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width && (r.right > clientWidth + 1 || r.left < -1) && isShown(el);
    });
    const outer = new Set(out.map((el) => el.parentElement));
    const isReached = (el) => {
      for (let box = outerOf(el); box && box !== document.body; box = outerOf(box)) if (styleOf(box).overflowX !== "visible") return true;
      return false;
    };
    const culprit = out.find((el) => !outer.has(el) && !isReached(el)) ?? out[0];
    return { wide, page: scrollWidth, culprit: culprit ? describe(culprit) : "the page" };
  };

  // What is too wide in the parts that do not scroll with the page: dialogs, popovers, notices and menus that stay in
  // place. Such a part must not leave the window, and what is in it must fit into it, or into the window if it does not
  // scroll. Parts without content and those that wait beside the window are left alone.
  const wideInPlace = () => {
    const lines = new Map(readTexts().map(({ el, rects }) => [el, rects]));
    const { clientWidth } = document.documentElement;
    const isQuiet = (el) => !isShown(el) || isVeiled(el) || el.closest('[aria-hidden="true"]');
    const hasContent = (el) => /\S/.test(el.textContent) || el.matches(CONTENT) || el.querySelector(CONTENT);
    const parts = [root(), ...root().querySelectorAll("*")].filter((el) => (el === scope || styleOf(el).position === "fixed") && !isQuiet(el) && hasContent(el) && !running.has(el));
    return parts.flatMap((part) => {
      const { left, right, width } = part.getBoundingClientRect();
      if (left < -1 || right > clientWidth + 1) {
        const isBeside = left >= clientWidth - 1 || right <= 1;
        const isPushed = width <= clientWidth + 1 && ((styleOf(part).direction === "rtl" ? right > clientWidth + 1 : left < -1) || styleOf(part).transform !== "none" || styleOf(part).translate !== "none"); // Such as a drawer of which only the edge is seen.
        return part !== scope && (isBeside || isPushed) ? [] : [{ element: describe(part), width: Math.round(width), room: clientWidth }];
      }
      const isScrolling = /auto|scroll/.test(styleOf(part).overflowX);
      const isFitting = isScrolling ? part.scrollWidth <= part.clientWidth + 1 : styleOf(part).overflowX !== "visible";
      const start = isScrolling ? left + part.clientLeft : 0;
      const end = start + (isScrolling ? part.clientWidth : clientWidth);
      // The room that something has, if it is too wide for it, or else 0.
      const roomOf = (el, from, to) => {
        const isPicture = /^(img|video|canvas)$/.test(el.localName);
        if (to - from <= 0 || !(isPicture || from < start - 1 || to > end + 1) || isQuiet(el) || !hasContent(el) || isRunning(el, part)) return 0;
        for (let box = el === part ? part : outerOf(el); box !== part; box = outerOf(box)) {
          if (!box) return 0;
          if (styleOf(box).overflowX !== "visible") return isPicture && /auto|scroll/.test(styleOf(box).overflowX) && to - from > box.clientWidth + 1 && !el.closest("table, pre, code") ? box.clientWidth : 0; // Texts and forms are found by sideways().
        }
        const isAway = from >= end - 1 || to <= start + 1;
        return isFitting || (from >= start - 1 && to <= end + 1) || (isAway && isMoved(el, part)) ? 0 : end - start;
      };
      const out = [part, ...part.querySelectorAll("*")].flatMap((el) => {
        const boxes = [...(el === part ? [] : [el.getBoundingClientRect()]), ...(styleOf(el).overflowX === "visible" || el === part ? (lines.get(el) ?? []) : [])]; // A line can be longer than its element.
        const [from, to] = [boxes.reduce((least, box) => Math.min(least, box.left), Infinity), boxes.reduce((most, box) => Math.max(most, box.right), -Infinity)];
        const room = roomOf(el, from, to);
        return room ? [{ el, size: to - from, room }] : [];
      });
      const innermost = (list) => list.find(({ el }, i) => !el.contains(list[i + 1]?.el ?? null)); // What is inside of an element comes right after it.
      const found = innermost(out.filter(({ size, room }) => size > room + 1)) ?? innermost(out);
      if (!found) return [];
      const table = found.el.closest("table");
      return [{ element: describe(table ?? found.el), width: Math.round(table?.getBoundingClientRect().width ?? found.size), room: Math.round(found.room) }];
    });
  };
  const CONTENT = 'a[href], input:not([type=hidden]), select, textarea, button, img[alt]:not([alt=""]), video';

  globalThis.ccVisualsLooks = { settle, isShown, isClear, isVeiled, groundOf, groundsOf, paints, hexOf, drawingReader, openAll, openModal, closeModal, root, cutByState, cutWhenEnlarged, cutParts, look, markSeen, unseen, printed, longLines, sideways, wideInPlace };
}
