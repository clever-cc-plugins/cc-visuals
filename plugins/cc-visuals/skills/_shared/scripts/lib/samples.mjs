import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isObject } from "./assets.mjs";
import { SetupError } from "./browser.mjs";
import { lintCentre } from "./check-paint.mjs";
import { checkGraphic } from "./check-graphic.mjs";
import { runChecks } from "./checks.mjs";
import { engineOf, freshImagesFolder, runDocuments } from "./documents.mjs";
import { pluginVersion, shoot, writeInside } from "./export.mjs";
import { FolderError } from "./graphic-files.mjs";
import { openGraphic, setGraphic } from "./graphic.mjs";
import { compareLayout, measureLayout } from "./layout.mjs";
import { compareLook, isLook, lookOf } from "./look.mjs";
import { loadPiece } from "./piece.mjs";
import { openPiece } from "./session.mjs";

const FIGURE_TOLERANCE = 0.02;
const inMm = (px) => Math.round((px / 96) * 254) / 10;
const UNCHECKED = { code: "samples-unchecked", detail: "The samples were not checked, because PDF documents cannot be made on this system yet. Run setup --documents." };

const folder = (kit) => join(kit.dir, "samples");

// Null if nothing was approved yet. A damaged file is an error that names it.
export function readApproved(kit) {
  const file = join(folder(kit), "approved.json");
  if (!existsSync(file)) return null;
  try {
    const approved = JSON.parse(readFileSync(file, "utf8"));
    if (isObject(approved) && isObject(approved.layouts) && (!isObject(approved.look) || isLook(approved.look))) return approved;
  } catch {
    // Reported below, like a file that holds something else.
  }
  throw new FolderError(`${file} cannot be read, perhaps after a merge conflict. Repair it, or look at the samples and run samples --approve again.`);
}

const sampleNames = (kit) =>
  existsSync(folder(kit)) ? readdirSync(folder(kit)).filter((name) => ["piece.json", "graphic.svg", "document.md"].some((file) => existsSync(join(folder(kit), name, file)))).sort() : [];
const documentFile = (kit, name) => join(folder(kit), name, "document.md");
const pictureName = (i) => `approved-${String(i + 1).padStart(2, "0")}.png`;
const isDocument = (kit) => (name) => existsSync(documentFile(kit, name));

export const needsBrowser = (kit) => !sampleNames(kit).every(isDocument(kit));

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

async function shootPages(session) {
  const pages = [];
  for (let i = 1; i <= session.pageCount; i++) pages.push(await shoot(session, i, 1, session.rules.canvas));
  return pages;
}

export async function approveSamples(browser, info, kit) {
  const samples = sampleNames(kit);
  const [layouts, images, findings] = [{}, [], []];
  const documents = await buildDocuments(kit);
  for (const { sample, layout, pages = [], findings: found } of documents?.results ?? []) {
    layouts[sample] = layout;
    pages.forEach((page, i) => images.push([`${sample}/${pictureName(i)}`, page]));
    findings.push(...found.filter((f) => f.severity === "block").map((f) => ({ ...f, sample })));
  }
  for (const sample of samples.filter((name) => !isDocument(kit)(name))) {
    const blocking = await withSample(browser, kit, sample, async (session, piece) => {
      layouts[sample] = await session.page.evaluate(measureLayout);
      (await shootPages(session)).forEach((page, i) => images.push([`${sample}/${pictureName(i)}`, page]));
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
    const approved = { pluginVersion: pluginVersion(), browser: info ? { kind: info.kind, version: info.version } : null, ...(documents && { documents: documents.engine }), look: lookOf(kit), layouts };
    writeInside(folder(kit), "approved.json", `${JSON.stringify(approved, null, 2)}\n`);
  }
  return { samples, findings };
}

// Approvals from before the look was recorded have nothing to compare.
const lookChanges = (kit, approved) => (isObject(approved?.look) ? compareLook(approved.look, lookOf(kit)) : []);

// Each page of a sample as it was approved and as it is now. What does not exist is null.
function picturesOf(kit, sample, isApproved, pages, imagesDir) {
  const dir = join(folder(kit), sample);
  const indexes = isApproved ? readdirSync(dir).map((name) => Number(name.match(/^approved-(\d+)\.png$/)?.[1]) - 1).filter((i) => existsSync(join(dir, pictureName(i)))) : [];
  return [...new Set([...pages.keys(), ...indexes])].sort((a, b) => a - b).map((i) => {
    const now = pages[i] ? join(imagesDir, `${sample}-${String(i + 1).padStart(2, "0")}.png`) : null;
    if (now) writeFileSync(now, pages[i]);
    return { sample, approved: indexes.includes(i) ? join(dir, pictureName(i)) : null, now };
  });
}

// Resolves to null if there are samples that nobody has approved yet. The pictures of today go to the tool's
// folder for images, never into the project.
export async function compareSamples(browser, kit, data) {
  const samples = sampleNames(kit);
  if (!samples.length) return { samples, findings: [] };
  const approved = readApproved(kit);
  if (!approved) return null;
  const changes = lookChanges(kit, approved);
  const findings = [...changes];
  const pagesNow = new Map(); // Of the samples to show.
  const built = await buildDocuments(kit).catch((error) => {
    if (!(error instanceof SetupError)) throw error;
    return { results: samples.filter(isDocument(kit)).map((sample) => ({ sample, findings: [{ ...UNCHECKED, severity: "warn", page: 0 }] })) };
  });
  const documents = new Map(built?.results.map((result) => [result.sample, result]));
  for (const sample of samples) {
    const before = approved.layouts[sample];
    let found;
    if (documents.has(sample)) {
      const { layout, pages = [], findings: all } = documents.get(sample);
      pagesNow.set(sample, pages);
      found = before && layout ? [...all.filter((f) => f.severity === "block"), ...compareLayout(before, layout)] : all;
    } else
      found = await withSample(browser, kit, sample, async (session) => {
        const shifts = before ? [...session.findings, ...compareLayout(before, await session.page.evaluate(measureLayout))] : [];
        if (!before || shifts.length || changes.length) pagesNow.set(sample, await shootPages(session));
        return shifts;
      });
    if (before) findings.push(...found.map((f) => ({ ...f, sample })));
    else {
      const reasons = found.map(({ code, text, detail }) => [code, text, detail].filter(Boolean).join(": ")).join(" ");
      const next = pagesNow.get(sample)?.length ? "Look at it and run samples --approve." : `It cannot be drawn: ${reasons}`;
      findings.push({ code: "sample-unapproved", severity: "warn", page: 0, sample, detail: `This sample is newer than the last approval and was not compared. ${next}` });
    }
  }
  const shown = samples.filter((sample) => changes.length || findings.some((f) => f.sample === sample));
  const imagesDir = shown.some((sample) => pagesNow.get(sample)?.length) ? freshImagesFolder(kit.dir, data) : null;
  return { samples, findings, pictures: shown.flatMap((sample) => picturesOf(kit, sample, Boolean(approved.layouts[sample]), pagesNow.get(sample) ?? [], imagesDir)) };
}

// What `validate` says about the approval. Without samples there is nothing to compare or approve.
export function checkLook(kit) {
  let approved;
  try {
    approved = readApproved(kit);
  } catch (error) {
    if (!(error instanceof FolderError)) throw error;
    return [{ code: "approval-damaged", field: "samples/approved.json", detail: error.message }];
  }
  const { length } = sampleNames(kit).length ? lookChanges(kit, approved) : [];
  if (!length) return [];
  return [{ code: "look-changed", field: "samples", detail: `${length} ${length === 1 ? "value" : "values"} of the look changed since the samples were approved. Run samples --compare to see them.` }];
}

// Says with what something was approved if that is not what draws now, or null. `engine` is that of the approval.
export function otherTools(version, engine, info) {
  if (!engine) return null;
  const [then, now] = [`plugin ${version}, ${engine.kind} ${engine.version}`, `plugin ${pluginVersion()}, ${info.kind} ${info.version}`];
  return then === now ? null : `${then}, this is ${now}`;
}

// `info` says what draws now: a browser, or WeasyPrint for documents.
export function checkSamplesStale(kit, info) {
  const approved = readApproved(kit);
  const engine = info.kind === "WeasyPrint" ? approved?.documents : approved?.browser;
  const other = otherTools(approved?.pluginVersion, engine, info);
  if (!other) return [];
  return [{ code: "samples-stale", severity: "warn", page: 0, detail: `The kit's samples were approved with ${other}. Run samples --compare to see whether anything shifted.` }];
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
