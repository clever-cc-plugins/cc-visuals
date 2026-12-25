// The files around a graphic: previews, exports, the record in manifest.json and what Git ignores.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { pluginVersion, printPdf, readManifest, removeInside, shoot, writeInside } from "./export.mjs";
import { checkGraphic } from "./check-graphic.mjs";
import { runChecks } from "./checks.mjs";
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

  const session = await openGraphic(browser, kit, before);
  try {
    if (session.broken) return refuse(session.findings);
    const { size } = session;
    const set = await setGraphic(session, kit);
    const findings = [...session.findings, ...set.findings, ...(await runChecks(session, kit)), ...(await checkGraphic(session, kit, { planMd: readOptional(join(dir, "plan.md")), sourceText, others: otherGraphics(dir, name) }))];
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

    const { language, world, form, placements, title, kicker } = session;
    recordGraphic(dir, name, {
      sha256: createHash("sha256").update(set.source).digest("hex"),
      kitVersion: kit.version,
      pluginVersion: pluginVersion(),
      language,
      world,
      form,
      placements,
      title,
      kicker,
      edited: record?.edited ?? false,
      elements: await describeElements(session),
      exports: final ? exports : kept,
    });
    return { file, size, findings, previews, exports };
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
