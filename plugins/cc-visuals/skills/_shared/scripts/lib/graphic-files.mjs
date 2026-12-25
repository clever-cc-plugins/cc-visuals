// The files around a graphic: previews, exports, the record in manifest.json and what Git ignores.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { pluginVersion, printPdf, readManifest, removeInside, shoot, writeInside } from "./export.mjs";
import { checkGraphic } from "./check-graphic.mjs";
import { runChecks } from "./checks.mjs";
import { adoptEdits } from "./adopt.mjs";
import { describeElements, needsPicture, openGraphic, setGraphic } from "./graphic.mjs";

const PHONE = 360;

export const readRecords = (dir) => readManifest(dir)?.graphics ?? {};

export function recordGraphic(dir, name, record) {
  const graphics = { ...readRecords(dir), [name]: record };
  writeInside(dir, "manifest.json", `${JSON.stringify({ schema: 1, graphics }, null, 2)}\n`);
}

const readOptional = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");

const otherGraphics = (dir, name) =>
  Object.entries(readRecords(dir))
    .filter(([other]) => other !== name && existsSync(join(dir, `${other}.svg`)))
    .map(([other, { form, language, title }]) => ({ file: `${other}.svg`, form, language, title }));

const checksum = (source) => createHash("sha256").update(source).digest("hex");

// Whoever edited a file has decided. Only what could do something, or cannot be drawn, still blocks.
const forEdited = (findings) => [
  { code: "edited-outside", severity: "warn", page: 1, detail: "This file was edited by hand. The elements changed there stay as they are, and nothing below blocks the export." },
  ...findings.map((f) => (f.severity === "block" && !["graphic-active", "graphic-invalid"].includes(f.code) ? { ...f, severity: "warn", wouldBlock: true } : f)),
];

const blocks = (findings) => findings.some((f) => f.severity === "block");

// Sets one graphic, writes it back with its previews and, with `final`, its exports.
export async function processGraphic(browser, kit, file, { final, png, pdf, double, sourceText }) {
  const dir = dirname(file);
  const name = basename(file).replace(/\.svg$/i, "");
  const before = readFileSync(file, "utf8");
  const record = readRecords(dir)[name];
  // Removed first, so that a refused export leaves no outdated file that looks finished.
  if (final) for (const ending of ["png", "pdf"]) if (record?.exports.includes(`export/${name}.${ending}`)) removeInside(dir, `export/${name}.${ending}`);
  const kept = final ? [] : (record?.exports ?? []);
  const refuse = (findings) => {
    if (record) recordGraphic(dir, name, { ...record, exports: kept });
    return { file, findings, previews: [], exports: [] };
  };

  const session = await openGraphic(browser, kit, before, record?.edited ? record : undefined);
  try {
    if (session.broken) return refuse(session.findings);
    const { size } = session;
    const set = await setGraphic(session, kit);
    const all = [...session.findings, ...set.findings, ...(await runChecks(session, kit)), ...(await checkGraphic(session, kit, { planMd: readOptional(join(dir, "plan.md")), sourceText, others: otherGraphics(dir, name) }))];
    const findings = record?.edited ? forEdited(all) : all;
    if (set.source !== before) writeInside(dir, basename(file), set.source);

    const previews = [];
    for (const [suffix, factor] of [["", 1], ["-phone", PHONE / size.width]]) {
      previews.push(`preview/${name}${suffix}.png`);
      writeInside(dir, previews.at(-1), await shoot(session, 1, factor, size));
    }

    const exports = [];
    const write = (ending, data) => {
      exports.push(`export/${name}.${ending}`);
      writeInside(dir, exports.at(-1), data);
    };
    if (final && !blocks(findings)) {
      const onWebsite = session.placements.some((p) => kit.graphics.placements[p].kind === "website");
      if (png || onWebsite || (await needsPicture(session))) write("png", await shoot(session, 1, double ? 2 : 1, size));
      if (pdf) write("pdf", await printPdf(session, size, { pageRanges: "1" }));
    }

    const { language, world, form, placements, title, alt, kicker } = session;
    recordGraphic(dir, name, {
      sha256: checksum(set.source),
      kitVersion: kit.version,
      pluginVersion: pluginVersion(),
      language,
      world,
      form,
      placements,
      title,
      alt,
      kicker,
      size: [size.width, size.height],
      edited: record?.edited ?? false,
      elements: await describeElements(session),
      exports: final ? exports : kept,
    });
    return { file, size, findings, previews, exports };
  } finally {
    await session.close();
  }
}

// Finds out what somebody changed in a file since the tool last wrote it, and lets go of exactly these elements.
export async function adoptGraphic(browser, kit, file) {
  const dir = dirname(file);
  const name = basename(file).replace(/\.svg$/i, "");
  const source = readFileSync(file, "utf8");
  const record = readRecords(dir)[name];
  if (!record) return { file, status: "new", freed: [], findings: [] };
  if (checksum(source) === record.sha256) return { file, status: "unchanged", freed: [], findings: [] };
  const session = await openGraphic(browser, kit, source, record);
  try {
    if (session.broken) return { file, status: "edited", freed: [], findings: session.findings };
    const { source: adopted, freed } = await adoptEdits(session, kit, record);
    writeInside(dir, basename(file), adopted);
    recordGraphic(dir, name, { ...record, sha256: checksum(adopted), edited: true });
    return { file, status: "edited", freed, findings: [] };
  } finally {
    await session.close();
  }
}

const MARK = "# Written by cc-visuals. Exceptions are the exports a text points to.";

// Git keeps the drawings and their record. Exports can be made again, so only those in `keep` stay.
export function keepExports(dir, keep) {
  const file = join(dir, ".gitignore");
  const old = existsSync(file) ? readFileSync(file, "utf8").split("\n") : [MARK];
  if (old[0] !== MARK) return; // Somebody else's rules.
  const escaped = (name) => name.replace(/[\\*?[\]]/g, "\\$&").replace(/ $/, "\\ ");
  const known = old.filter((line) => line.startsWith("!export/")).map((line) => line.slice("!export/".length).replace(/\\(.)/g, "$1"));
  const names = [...new Set([...known, ...keep.filter((path) => dirname(path) === join(dir, "export")).map((path) => basename(path))])];
  const lines = names.filter((name) => existsSync(join(dir, "export", name))).sort().map((name) => `!export/${escaped(name)}`);
  writeInside(dir, ".gitignore", [MARK, "preview/", "export/*", ...lines, ""].join("\n"));
}
