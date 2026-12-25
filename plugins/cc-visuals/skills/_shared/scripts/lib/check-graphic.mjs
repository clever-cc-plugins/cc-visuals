// Rules that only graphics in texts have: form, charts, limits and where their numbers come from.

import { checkGraphicFacts } from "./check-facts.mjs";
import { direction } from "./compose.mjs";

const LIMITS = { items: 9, connectors: 12, bars: 8, accents: 2 };
const CHARTS = ["bars", "stacked", "points", "areas"];

// Runs in the page. Reads what the rules below judge.
function readDrawing() {
  const { graphic, readRuns } = globalThis.ccVisuals;
  const svg = graphic();
  const origin = svg.getBoundingClientRect();
  const nameOf = (el) => el.closest("[id]")?.id;
  const box = (el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { left: x - origin.x, top: y - origin.y, width, height };
  };
  const free = (el) => !el.closest("[data-notation]"); // There the signs of the notation count, not the look of the kit.
  const own = (selector) => [...svg.querySelectorAll(selector)].filter((el) => !el.closest("[data-header], [data-icon], defs"));

  // Whether a line has a slanted or curved part. One slanted step is a corner that lies between two samples.
  const isSlanted = (el) => {
    const matrix = el.getScreenCTM();
    const length = el.getTotalLength();
    const count = Math.max(2, Math.ceil(length));
    const points = Array.from({ length: count + 1 }, (_, i) => el.getPointAtLength((length * i) / count).matrixTransform(matrix));
    const slanted = points.slice(1).map((p, i) => Math.min(Math.abs(p.x - points[i].x), Math.abs(p.y - points[i].y)) > 0.01);
    return slanted.some((s, i) => s && slanted[i + 1]);
  };

  // Of polygons and paths the share of their box that is filled, counted on a grid.
  const filled = (el) => {
    if (!/^(polygon|polyline|path)$/.test(el.localName)) return 1;
    const { x, y, width, height } = el.getBBox();
    const steps = Array.from({ length: 200 }, (_, i) => (i + 0.5) / 200);
    return steps.flatMap((v) => steps.filter((h) => el.isPointInFill(new DOMPoint(x + h * width, y + v * height)))).length / steps.length ** 2;
  };

  const texts = [...svg.querySelectorAll("text")].filter((el) => !el.closest("defs, symbol") && el.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((el) => {
    const runs = readRuns(el);
    const words = (list) => list.map((run) => run.text).join("").replaceAll("\u00AD", "");
    return { slot: nameOf(el), text: words(runs), structural: el.closest("[data-structural]") ? words(runs) : runs.filter((run) => "data-structural" in run.attributes).map((run) => run.text).join(" ") };
  });

  // A drawing without a ground shows what lies behind it. The middles of the four edges tell.
  const { width, height } = origin;
  const isSolid = (el) => {
    let opacity = Number(getComputedStyle(el).fillOpacity);
    for (let p = el; p; p = p.parentElement) opacity *= Number(getComputedStyle(p).opacity);
    return el instanceof SVGGeometryElement && getComputedStyle(el).fill !== "none" && opacity === 1;
  };
  const hasGround = [[1, height / 2], [width - 1, height / 2], [width / 2, 1], [width / 2, height - 1]].every(([x, y]) => svg.getRootNode().elementsFromPoint(origin.x + x, origin.y + y).some(isSolid));

  return {
    texts,
    hasGround,
    corners: own("rect").filter(free).map((el) => ({ slot: nameOf(el), radii: [el.rx.baseVal.value, el.ry.baseVal.value], half: Math.min(el.width.baseVal.value, el.height.baseVal.value) / 2 })),
    slanted: own("[data-connector]").filter((el) => free(el) && el instanceof SVGGeometryElement && isSlanted(el)).map(nameOf),
    items: own("[data-item]").length,
    connectors: own("[data-connector]").length,
    accents: own('[data-fill="accent"]').filter((el) => el instanceof SVGGeometryElement && !el.closest("[data-connector], [data-chart], [data-decor]")).length,
    charts: own("[data-chart]").map((el) => ({
      slot: nameOf(el),
      kind: el.dataset.chart,
      axis: el.dataset.axis,
      reversed: el.hasAttribute("data-reversed"),
      shapes: [...el.querySelectorAll("rect, circle, ellipse, polygon, path, polyline, line")]
        .filter((shape) => !shape.closest("[data-icon], [data-decor], [data-connector]"))
        .filter((shape) => "value" in shape.dataset || /^(rect|circle|ellipse)$/.test(shape.localName) || (shape.localName !== "line" && getComputedStyle(shape).fill !== "none"))
        .map((shape) => ({ slot: nameOf(shape), value: shape.dataset.value, round: /^(circle|ellipse)$/.test(shape.localName), filled: el.dataset.chart === "areas" ? filled(shape) : 1, ...box(shape) })),
    })),
  };
}

// Compares the drawn shapes of a chart with their values.
function checkChart({ slot: chartSlot, kind, axis, reversed, shapes: all }, rtl, add) {
  if (!CHARTS.includes(kind)) return void add("graphic-invalid", "block", chartSlot, kind, `data-chart must be one of: ${CHARTS.join(", ")}.`);
  if (kind !== "areas" && !["x", "y"].includes(axis)) return void add("graphic-invalid", "block", chartSlot, axis ?? "", "data-axis must be x or y: the direction in which the values are read.");

  const isNumber = (value) => /^-?\d+(\.\d+)?$/.test(value ?? "");
  for (const s of all) if (!isNumber(s.value)) add("chart-value-missing", "block", s.slot, s.value, "Every bar, point and area of a chart needs data-value, a plain number such as 1200.5 or -12. Mark a shape without a value with data-decor.");
  const shapes = all
    .filter((s) => isNumber(s.value))
    .map((s) => {
      const [start, length, across] = axis === "x" ? [s.left, s.width, s.top] : [s.top, s.height, s.left];
      return { ...s, value: Number(s.value), start, end: start + length, length, across };
    });
  if (kind === "bars" && shapes.length > LIMITS.bars) add("many-bars", "warn", chartSlot, undefined, `${shapes.length} bars, more than ${LIMITS.bars} are hard to compare. Group the small ones, or show fewer.`);
  if (!shapes.length) return;

  const differs = (drawn, expected, largest) => Math.abs(drawn - expected) > Math.max(1, largest / 100);
  const mismatch = (s, drawn, expected, unit) => add("chart-mismatch", "block", s.slot, String(s.value), `The ${unit} is ${Math.round(drawn)}, by the other values it must be ${Math.round(expected)}.`);

  if (kind === "points") {
    const middle = (s) => (s.start + s.end) / 2;
    const sorted = shapes.toSorted((a, b) => a.value - b.value);
    const [low, high] = [sorted[0], sorted.at(-1)];
    const range = Math.abs(middle(high) - middle(low));
    for (const s of shapes) {
      const share = high.value === low.value ? 0 : (s.value - low.value) / (high.value - low.value);
      const expected = middle(low) + share * (middle(high) - middle(low));
      if (differs(middle(s), expected, range)) mismatch(s, middle(s), expected, "position");
    }
    // Readers expect more to be higher up, or further along the line. From right to left both are in use.
    const up = axis === "y" ? middle(high) < middle(low) : middle(high) > middle(low);
    if (range > 1 && up === reversed && !(axis === "x" && rtl)) add("chart-mismatch", "block", chartSlot, undefined, reversed ? "data-reversed says that more is lower or further back, but the points are drawn the usual way." : `More has to be ${axis === "y" ? "higher up" : "further to the right"}. If this scale runs the other way on purpose, as for ranks, say so in the graphic and set data-reversed on the chart.`);
    return;
  }

  const sizeOf = (s) => (kind === "areas" ? s.width * s.height * (s.round ? Math.PI / 4 : s.filled) : s.length);
  const largest = shapes.reduce((a, b) => (Math.abs(b.value) > Math.abs(a.value) ? b : a));
  for (const s of shapes) {
    const expected = largest.value ? (sizeOf(largest) * Math.abs(s.value)) / Math.abs(largest.value) : 0;
    if (differs(sizeOf(s), expected, sizeOf(largest))) mismatch(s, sizeOf(s), expected, kind === "areas" ? "area" : "length");
  }
  if (kind === "areas") return;

  const near = (a, b) => Math.abs(a - b) <= 1;
  const baseline = (slot, detail) => add("chart-baseline", "block", slot, undefined, detail);
  if (kind === "bars") {
    const bars = shapes.filter((s) => s.value !== 0);
    // Positive bars grow to one side of the base line, negative ones to the other. `forward` is right or down.
    const base = (s, forward) => (s.value > 0 === forward ? s.start : s.end);
    const fits = [true, false].some((forward) => bars.every((s) => near(base(s, forward), base(bars[0], forward))));
    if (!fits) baseline(chartSlot, "All bars must start at one base line, which stands for zero. Negative ones grow to the other side.");
    return;
  }
  const stacks = Object.values(Object.groupBy(shapes, (s) => Math.round(s.across))).map((stack) => stack.toSorted((a, b) => a.start - b.start));
  for (const stack of stacks) stack.slice(1).forEach((s, i) => near(s.start, stack[i].end) || baseline(s.slot, "The parts of a stack must touch. Separate them with an outline in the surface color, not with a gap."));
  const [starts, ends] = [stacks.map((s) => s[0].start), stacks.map((s) => s.at(-1).end)];
  if (![starts, ends].some((edges) => edges.every((e) => near(e, edges[0])))) baseline(chartSlot, "All stacks must start at one base line, which stands for zero.");
}

// `planMd` and `sourceText` may be empty. `others` are the records of the other graphics in the folder.
// The numbers of an example have no source.
export async function checkGraphic(session, kit, { planMd = "", sourceText = "", others = [], isExample = false } = {}) {
  const findings = [];
  const add = (code, severity, slot, text, detail) => findings.push({ code, severity, page: 1, ...(slot && { slot }), ...(text !== undefined && { text }), detail });
  const drawing = await session.page.evaluate(readDrawing);
  const { graphics } = kit;

  if (!session.title.trim()) add("title-missing", "block", undefined, undefined, "The svg element needs a title element as its first child.");
  if (!session.alt.trim()) add("alt-missing", "block", undefined, undefined, "The svg element needs a desc element with the alternative text: what the graphic says, not what it looks like.");

  if (!drawing.hasGround) add("ground-missing", "warn", undefined, undefined, "No shape fills the whole drawing. The PNG gets the surface color there, but the SVG and the PDF stay transparent, and the contrast on an unknown ground was not checked. Start with a rect in the surface color, unless this is intended.");
  for (const { slot, radii, half } of drawing.corners)
    for (const radius of new Set(radii)) {
      const allowed = radius === 0 || graphics.corners.some((c) => (c === "round" ? radius >= half - 0.01 : Math.abs(c - radius) < 0.01));
      if (!allowed) add("corner-foreign", "block", slot, String(radius), `The kit has these corner radii: ${graphics.corners.join(", ")}.`);
    }
  if (graphics.connectors === "right-angled") for (const slot of drawing.slanted) add("connector-slanted", "block", slot, undefined, "The kit asks for connectors that only run horizontally and vertically.");
  for (const chart of drawing.charts) checkChart(chart, direction(session.language) === "rtl", add);

  const { items, connectors, accents } = drawing;
  if (items > LIMITS.items) add("many-items", "warn", undefined, undefined, `${items} elements, more than ${LIMITS.items} are hard to take in. Split into overview and detail, or leave something out.`);
  if (connectors > LIMITS.connectors) add("many-connectors", "warn", undefined, undefined, `${connectors} connectors, more than ${LIMITS.connectors} are hard to follow.`);
  if (accents > LIMITS.accents) add("many-accents", "warn", undefined, undefined, `${accents} shapes in the accent color. It points at something only when it is rare: ${LIMITS.accents} at most.`);

  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const repeated = session.form && others.find((o) => o.language === session.language && !same(o.title, session.title) && same(o.form, session.form));
  if (repeated) add("form-repeated", "warn", undefined, session.form, `${repeated.file} has the same form. Vary it, unless the content asks for it twice.`);
  const { width } = graphics.placements[session.placements[0]];
  if (Math.abs(session.size.width - width) > 0.5) add("width-unusual", "warn", undefined, String(session.size.width), `Drawings for ${session.placements[0]} are ${width} units wide in this kit. With another width, type and lines look different from the other graphics.`);

  const visibleText = [{ slot: "title", text: session.title, isMetadata: true }, { slot: "kicker", text: session.kicker, isMetadata: true }, { slot: "alt", text: session.alt, isMetadata: true, structural: drawing.texts.map((t) => t.structural).join(" ") }, ...drawing.texts];
  const values = drawing.charts.filter(({ kind }) => !isExample || kind !== "points").flatMap(({ kind, shapes }) => shapes.filter((s) => Number.isFinite(Number(s.value ?? NaN))).map((s) => ({ value: Number(s.value), chart: kind, slot: s.slot })));
  const facts = checkGraphicFacts({ visibleText, values, sourceText, planMd, language: session.language });
  return [...findings, ...(isExample ? facts.filter((f) => f.code === "chart-label") : facts)];
}
