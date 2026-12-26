import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SetupError } from "./browser.mjs";
import { lintCentre } from "./check-paint.mjs";
import { checkGraphic } from "./check-graphic.mjs";
import { runChecks } from "./checks.mjs";
import { engineOf, runDocuments } from "./documents.mjs";
import { pluginVersion, shoot, writeInside } from "./export.mjs";
import { openGraphic, setGraphic } from "./graphic.mjs";
import { loadPiece } from "./piece.mjs";
import { openPiece } from "./session.mjs";

const TOLERANCE = 2;
const FIGURE_TOLERANCE = 0.02;
const inMm = (px) => Math.round((px / 96) * 254) / 10;
const SIDES = ["x", "y", "width", "height"];
const UNCHECKED = { code: "samples-unchecked", detail: "The samples were not checked, because PDF documents cannot be made on this system yet. Run setup --documents." };

const folder = (kit) => join(kit.dir, "samples");

function readApproved(kit) {
  const file = join(folder(kit), "approved.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

const sampleNames = (kit) =>
  existsSync(folder(kit)) ? readdirSync(folder(kit)).filter((name) => ["piece.json", "graphic.svg", "document.md"].some((file) => existsSync(join(folder(kit), name, file)))).sort() : [];
const documentFile = (kit, name) => join(folder(kit), name, "document.md");
const isDocument = (kit) => (name) => existsSync(documentFile(kit, name));

export const needsBrowser = (kit) => !sampleNames(kit).every(isDocument(kit));

// Runs in the page. Position and size of every element, named by its place in the tree and its text.
function measureLayout() {
  const entries = [];
  const visit = (parent, path) => {
    [...parent.children].forEach((el, i) => {
      const own = `${path}/${el.tagName.toLowerCase()}[${i}]`;
      if (el.tagName !== "STYLE" && el.checkVisibility()) {
        const r = el.getBoundingClientRect();
        const text = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.data).join("").trim();
        const round = (n) => Math.round(n * 10) / 10;
        entries.push({ key: `${own} ${text.slice(0, 30)}`.trim(), x: round(r.x), y: round(r.y), width: round(r.width), height: round(r.height) });
      }
      visit(el, own);
      if (el.shadowRoot) visit(el.shadowRoot, own);
    });
  };
  visit(document.body, "");
  return entries;
}

// Opens a sample and hands the session to `use`. Resolves to blocking findings, if there are any.
async function withSample(browser, kit, sample, use) {
  const graphic = join(folder(kit), sample, "graphic.svg");
  if (existsSync(graphic)) return withGraphicSample(browser, kit, graphic, use);
  const { piece, errors } = await loadPiece(join(folder(kit), sample), kit);
  if (!piece) return errors.map((e) => ({ code: "sample-invalid", severity: "block", page: 0, text: e.field, detail: e.message }));
  const refused = piece.pages.flatMap((page, i) => lintCentre(page.centreHtml, i + 1));
  if (refused.length) return refused;
  const session = await openPiece(browser, kit, piece);
  try {
    return session.broken ? session.findings : await use(session, piece);
  } finally {
    await session.close();
  }
}

// A graphic is set again with the kit of today. The file stays as it is.
async function withGraphicSample(browser, kit, file, use) {
  if (!kit.graphics) return [{ code: "sample-invalid", severity: "block", page: 0, text: "graphics", detail: "This sample is a graphic, but the kit has no part for graphics." }];
  const session = await openGraphic(browser, kit, readFileSync(file, "utf8"));
  try {
    if (session.broken) return session.findings;
    const { findings } = await setGraphic(session, kit);
    return await use({ ...session, findings: [...session.findings, ...findings] }, null);
  } finally {
    await session.close();
  }
}

// Builds the samples that are documents, all in one run. `pages` are the images themselves. Resolves to null if there are none.
async function buildDocuments(kit) {
  const names = sampleNames(kit).filter(isDocument(kit));
  if (!names.length) return null;
  if (!kit.documents) return { engine: null, results: names.map((sample) => ({ sample, findings: [{ code: "sample-invalid", severity: "block", page: 0, text: "documents", detail: "This sample is a document, but the kit has no part for documents." }] })) };
  const documents = names.map((name, i) => ({ id: String(i), source: readFileSync(documentFile(kit, name), "utf8"), dir: join(folder(kit), name), measure: true }));
  const imagesDir = mkdtempSync(join(tmpdir(), "cc-visuals-samples-"));
  try {
    const built = await runDocuments({ kit, imagesDir, documents });
    return { engine: engineOf(built), results: names.map((sample, i) => ({ sample, ...built.documents[i], pages: built.documents[i].pages.map((page) => readFileSync(page)) })) };
  } finally {
    rmSync(imagesDir, { recursive: true, force: true });
  }
}

export async function approveSamples(browser, info, kit) {
  const samples = sampleNames(kit);
  const [layouts, images, findings] = [{}, [], []];
  const documents = await buildDocuments(kit);
  for (const { sample, layout, pages = [], findings: found } of documents?.results ?? []) {
    layouts[sample] = layout;
    pages.forEach((page, i) => images.push([`${sample}/approved-${String(i + 1).padStart(2, "0")}.png`, page]));
    findings.push(...found.filter((f) => f.severity === "block").map((f) => ({ ...f, sample })));
  }
  for (const sample of samples.filter((name) => !isDocument(kit)(name))) {
    const blocking = await withSample(browser, kit, sample, async (session, piece) => {
      layouts[sample] = await session.page.evaluate(measureLayout);
      for (let i = 1; i <= session.pageCount; i++) images.push([`${sample}/approved-${String(i).padStart(2, "0")}.png`, await shoot(session, i, 1, session.rules.canvas)]);
      const rules = piece ? [] : await checkGraphic(session, kit, { isExample: true });
      return [...session.findings, ...(await runChecks(session, kit, piece)), ...rules].filter((f) => f.severity === "block");
    });
    findings.push(...blocking.map((f) => ({ ...f, sample })));
  }
  if (samples.length && !findings.length) {
    for (const [file, data] of images) writeInside(folder(kit), file, data);
    const written = new Set(images.map(([file]) => file));
    for (const sample of samples)
      for (const name of readdirSync(join(folder(kit), sample)))
        if (/^approved-\d+\.png$/.test(name) && !written.has(`${sample}/${name}`)) rmSync(join(folder(kit), sample, name)); // Pages the sample no longer has.
    const approved = { pluginVersion: pluginVersion(), browser: info ? { kind: info.kind, version: info.version } : null, ...(documents && { documents: documents.engine }), layouts };
    writeInside(folder(kit), "approved.json", `${JSON.stringify(approved, null, 2)}\n`);
  }
  return { samples, findings };
}

function compareLayout(before, after) {
  const now = new Map(after.map((e) => [e.key, e]));
  const known = new Set(before.map((e) => e.key));
  const position = (e) => SIDES.map((s) => `${s} ${e[s]}`).join(", ");
  const finding = (code, text, detail) => ({ code, severity: "block", page: 0, text, detail });
  return [
    ...before.flatMap((old) => {
      const current = now.get(old.key);
      if (!current) return [finding("sample-changed", old.key, "This element is gone.")];
      if (SIDES.every((s) => Math.abs(old[s] - current[s]) <= TOLERANCE)) return [];
      return [finding("sample-shifted", old.key, `Approved: ${position(old)}. Now: ${position(current)}.`)];
    }),
    ...after.filter((e) => !known.has(e.key)).map((e) => finding("sample-changed", e.key, "This element is new.")),
  ];
}

// Resolves to null if there are samples that nobody has approved yet.
export async function compareSamples(browser, kit) {
  const samples = sampleNames(kit);
  if (!samples.length) return { samples, findings: [] };
  const approved = readApproved(kit);
  if (!approved) return null;
  const findings = [];
  const built = await buildDocuments(kit).catch((error) => {
    if (!(error instanceof SetupError)) throw error;
    return { results: samples.filter(isDocument(kit)).map((sample) => ({ sample, findings: [{ ...UNCHECKED, severity: "warn", page: 0 }] })) };
  });
  const documents = new Map(built?.results.map((result) => [result.sample, result]));
  for (const sample of samples) {
    const before = approved.layouts[sample];
    if (!before) {
      findings.push({ code: "sample-unapproved", severity: "warn", page: 0, sample, detail: "This sample is newer than the last approval and was not compared. Look at it and run samples --approve." });
      continue;
    }
    if (documents.has(sample)) {
      const { layout, findings: found } = documents.get(sample);
      findings.push(...(layout ? [...found.filter((f) => f.severity === "block"), ...compareLayout(before, layout)] : found).map((f) => ({ ...f, sample })));
      continue;
    }
    const shifts = await withSample(browser, kit, sample, async (session) => [...session.findings, ...compareLayout(before, await session.page.evaluate(measureLayout))]);
    findings.push(...shifts.map((f) => ({ ...f, sample })));
  }
  return { samples, findings };
}

// `info` says what draws now: a browser, or WeasyPrint for documents.
export function checkSamplesStale(kit, info) {
  const approved = readApproved(kit);
  const engine = info.kind === "WeasyPrint" ? approved?.documents : approved?.browser;
  if (!engine) return [];
  const [then, now] = [
    `plugin ${approved.pluginVersion}, ${engine.kind} ${engine.version}`,
    `plugin ${pluginVersion()}, ${info.kind} ${info.version}`,
  ];
  if (then === now) return [];
  return [{ code: "samples-stale", severity: "warn", page: 0, detail: `The kit's samples were approved with ${then}, this is ${now}. Run samples --compare to see whether anything shifted.` }];
}

// What `validate` says about the samples of document templates. Without uv or Pango it only says that.
export async function checkDocumentSamples(kit) {
  if (!kit.documents) return [];
  let results;
  try {
    results = (await buildDocuments(kit))?.results ?? [];
  } catch (error) {
    if (!(error instanceof SetupError)) throw error;
    return [{ ...UNCHECKED, field: "documents.templates" }];
  }
  const missing = Object.keys(kit.documents.templates).filter((name) => !results.some((r) => r.info.template === name));
  return [
    ...missing.map((name) => ({ code: "sample-missing", field: `documents.templates.${name}`, detail: "This template has no sample, so nobody notices when an update shifts its look." })),
    ...results.flatMap(({ sample, info, figureWidths, findings }) => {
      const blocking = [...new Set(findings.filter((f) => f.severity === "block").map((f) => f.code))];
      if (blocking.length) return [{ code: "sample-blocked", field: `samples.${sample}`, detail: `This sample could not be delivered as a PDF: ${blocking.join(", ")}. Run document for its document.md to see the reasons.` }];
      const placement = kit.documents.templates[info.template]?.figures;
      if (!placement || !figureWidths) return [];
      if (!figureWidths.length) return [{ code: "figures-missing", field: `samples.${sample}`, detail: `The sample shows no figure, so the width of the placement ${placement} cannot be checked.` }];
      const [real, stated] = [Math.max(...figureWidths), kit.graphics.placements[placement].shownAt];
      if (Math.abs(real / stated - 1) <= FIGURE_TOLERANCE) return [];
      return [{ code: "figures-differ", field: `graphics.placements.${placement}.shownAt`, detail: `Figures are ${inMm(real)} mm wide in the sample ${sample}, but the placement says ${inMm(stated)} mm. Labels in graphics would get another size than planned.` }];
    }),
  ];
}
