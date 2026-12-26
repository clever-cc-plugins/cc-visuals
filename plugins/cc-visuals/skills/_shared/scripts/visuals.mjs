#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { SetupError, installBrowser, installLibrary, launch, setupReport } from "./lib/browser.mjs";
import { documentSetup, drawPages, installDocuments, makeDocuments } from "./lib/documents.mjs";
import { checkFacts, readVisibleText } from "./lib/check-facts.mjs";
import { lintCentre } from "./lib/check-paint.mjs";
import { runChecks } from "./lib/checks.mjs";
import { checkRepetition, exportFinal, exportPreviews, withdrawExport, writeManifest } from "./lib/export.mjs";
import { FolderError, adoptGraphic, keepExports, processGraphic, readRecords } from "./lib/graphic-files.mjs";
import { findIcons } from "./lib/icons.mjs";
import { importClaudeTokens } from "./lib/import-tokens.mjs";
import { describeDocuments } from "./lib/kit-documents.mjs";
import { describeGraphics, graphicColors } from "./lib/kit-graphics.mjs";
import { loadKit } from "./lib/kit.mjs";
import { loadPiece, newPieceDir } from "./lib/piece.mjs";
import { approveSamples, checkDocumentSamples, checkSamplesStale, compareSamples, needsBrowser } from "./lib/samples.mjs";
import { centreSizes, openPiece } from "./lib/session.mjs";
import { sideBySide } from "./lib/side-by-side.mjs";

// Exit codes: 0 = fine, 1 = blocking findings, 2 = wrong usage or missing setup.
class UsageError extends Error {}

const usage = `Usage: visuals.mjs <command> [options]

  setup [--install-library] [--install-browser] [--self-test] [--data <dir>]
  setup --documents [--install-documents]
  import-tokens <tokens.json of a Claude design system> --out <file>
  validate --kit <dir> [--project <dir>] [--data <dir>]
  new <output dir> --slug <slug> [--date YYYY-MM-DD]
  render <piece dir> --kit <dir> [--project <dir>] [--final] [--data <dir>]
  graphic <file.svg>... --kit <dir> [--project <dir>] [--text <file>]... [--final] [--png] [--pdf] [--double] [--strict] [--keep <export>]... [--data <dir>]
  adopt <folder of graphics> --kit <dir> [--project <dir>] [--edited <file.svg>]... [--data <dir>]
  icons <word>... --kit <dir> [--project <dir>]
  document <text.md>... --kit <dir> [--project <dir>] [--final] [--out <file.pdf>] [--replace | --replace-protected | --numbered] [--data <dir>]
  pages <file.pdf> [--data <dir>]
  samples --kit <dir> [--project <dir>] --approve | --compare [--data <dir>]
  side-by-side <image>... --out <file> [--data <dir>]
`;

const kitOptions = { kit: { type: "string" }, project: { type: "string", default: "." } };

const readOptional = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");

const commands = {
  setup: {
    options: {
      "install-library": { type: "boolean" },
      "install-browser": { type: "boolean" },
      "self-test": { type: "boolean" },
      documents: { type: "boolean" },
      "install-documents": { type: "boolean" },
    },
    async run({ values }) {
      if (values.documents) {
        if (values["install-documents"]) await installDocuments();
        const documents = await documentSetup();
        return { code: documents.nextSteps.length ? 2 : 0, output: { documents } };
      }
      if (values["install-library"]) {
        if (!values.data) throw new UsageError("--install-library needs --data <dir>");
        await installLibrary(values.data);
      }
      if (values["install-browser"]) await installBrowser(values.data);
      const report = await setupReport({ dataDir: values.data, selfTest: values["self-test"] });
      return { code: report.browser && report.node.ok ? 0 : 2, output: report };
    },
  },
  "import-tokens": {
    positionals: 1,
    options: { out: { type: "string" } },
    async run({ values, positionals: [input] }) {
      if (!values.out) throw new UsageError("import-tokens needs --out <file>");
      const { tokens, ignored } = importClaudeTokens(JSON.parse(readFileSync(input, "utf8")));
      try {
        writeFileSync(values.out, `${JSON.stringify(tokens, null, 2)}\n`, { flag: "wx" });
      } catch (error) {
        throw error.code === "EEXIST" ? new UsageError(`${values.out} already exists`) : error;
      }
      return { code: 0, output: { file: values.out, ignored } };
    },
  },
  validate: {
    options: kitOptions,
    async run({ values }) {
      if (!values.kit) throw new UsageError("validate needs --kit <dir>");
      const { kit, errors } = await loadKit(values.kit, values.project);
      if (!kit) return { code: 1, output: { errors } };
      const { browser } = Object.keys(kit.frames).length ? await launch({ dataDir: values.data }) : {};
      try {
        const sizes = browser ? await centreSizes(browser, kit) : {};
        const frames = Object.fromEntries(Object.entries(kit.frames).map(([id, { role, titleSteps }]) => [id, { role, titleSteps, centre: sizes[id] }]));
        const worlds = Object.keys(kit.worlds).map((name) => ({ name, use: kit.worldUse[name], ...(kit.graphics && { colors: Object.keys(graphicColors(kit, name)) }) }));
        return { code: 0, output: { errors, warnings: [...kit.warnings, ...(await checkDocumentSamples(kit))], version: kit.version, worlds, frames, graphics: describeGraphics(kit), documents: describeDocuments(kit) } };
      } finally {
        await browser?.close();
      }
    },
  },
  new: {
    positionals: 1,
    options: { slug: { type: "string" }, date: { type: "string" } },
    async run({ values, positionals: [outDir] }) {
      const date = values.date ?? new Date().toLocaleDateString("sv"); // The Swedish format is YYYY-MM-DD, in local time.
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new UsageError("--date must look like 2026-01-31");
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.slug ?? "")) throw new UsageError("--slug needs lowercase letters, digits and hyphens");
      return { code: 0, output: { dir: await newPieceDir(resolve(outDir), date, values.slug) } };
    },
  },
  render: {
    positionals: 1,
    options: { ...kitOptions, final: { type: "boolean" } },
    async run({ values, positionals: [dir] }) {
      if (!values.kit) throw new UsageError("render needs --kit <dir>");
      if (values.final) withdrawExport(dir);
      const { kit, errors: kitErrors } = await loadKit(values.kit, values.project);
      if (!kit) return { code: 1, output: { errors: kitErrors } };
      const { piece, errors } = await loadPiece(dir, kit);
      if (!piece) return { code: 1, output: { errors } };
      const refused = piece.pages.flatMap((page, i) => lintCentre(page.centreHtml, i + 1));
      if (refused.length) return { code: 1, output: { findings: refused, previews: [], files: [] } };
      const { browser, info } = await launch({ dataDir: values.data });
      try {
        const session = await openPiece(browser, kit, piece);
        if (session.broken) return { code: 1, output: { findings: session.findings, previews: [], files: [] } };
        const previews = await exportPreviews(session, piece.dir);
        const facts = checkFacts({
          ...piece,
          planMd: readOptional(join(piece.dir, "plan.md")),
          postMd: readOptional(join(piece.dir, "post.md")),
          visibleText: await readVisibleText(session.page, piece),
        });
        const findings = [...session.findings, ...(await runChecks(session, kit, piece)), ...facts, ...checkRepetition(piece), ...checkSamplesStale(kit, info)];
        const blocked = () => findings.some((f) => f.severity === "block");
        const files = [];
        if (values.final && !blocked()) {
          const result = await exportFinal(session, piece, piece.dir);
          findings.push(...result.findings);
          if (!blocked()) {
            writeManifest(piece.dir, { kit, piece, browser: info, files: result.files });
            files.push(...result.files, "manifest.json");
          }
        }
        return { code: blocked() ? 1 : 0, output: { findings, previews, files, browser: info } };
      } finally {
        await browser.close();
      }
    },
  },
  graphic: {
    positionals: Infinity,
    options: { ...kitOptions, text: { type: "string", multiple: true, default: [] }, final: { type: "boolean" }, png: { type: "boolean" }, pdf: { type: "boolean" }, double: { type: "boolean" }, strict: { type: "boolean" }, keep: { type: "string", multiple: true, default: [] } },
    async run({ values, positionals }) {
      if (!values.kit || !positionals.length) throw new UsageError("graphic needs SVG files and --kit <dir>");
      const files = positionals.map((file) => resolve(file));
      for (const file of files) if (extname(file).toLowerCase() !== ".svg" || !statSync(file, { throwIfNoEntry: false })?.isFile()) throw new UsageError(`${file} is not an SVG file`);
      for (const file of values.text) if (!existsSync(file)) throw new UsageError(`${file} does not exist`);
      const sourceText = values.text.map((file) => readFileSync(file, "utf8")).join("\n\n");
      const folders = [...new Set(files.map((file) => dirname(file)))];
      const keep = values.keep.map((file) => resolve(file));
      for (const file of keep) if (!folders.some((dir) => dirname(file) === join(dir, "export"))) throw new UsageError(`${file} is not an export of these graphics`);
      folders.forEach(readRecords); // Stops here if one cannot be read, before anything is written.
      const { kit, errors } = await loadKit(values.kit, values.project);
      if (!kit) return { code: 1, output: { errors } };
      if (!kit.graphics) return { code: 1, output: { errors: [{ field: "graphics", message: "this kit has no part for graphics yet" }] } };
      const { browser, info } = await launch({ dataDir: values.data });
      try {
        const graphics = [];
        for (const file of files) graphics.push(await processGraphic(browser, kit, file, { ...values, sourceText }));
        for (const dir of folders) keepExports(dir, keep);
        return { code: graphics.some((g) => g.findings.some((f) => f.severity === "block")) ? 1 : 0, output: { graphics, findings: checkSamplesStale(kit, info), browser: info } };
      } finally {
        await browser.close();
      }
    },
  },
  adopt: {
    positionals: 1,
    options: { ...kitOptions, edited: { type: "string", multiple: true, default: [] } },
    async run({ values, positionals: [folder] }) {
      if (!values.kit || !folder) throw new UsageError("adopt needs a folder of graphics and --kit <dir>");
      const dir = resolve(folder);
      if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`${dir} is not a folder`);
      const edited = values.edited.map((file) => resolve(file));
      for (const file of edited) if (dirname(file) !== dir || !existsSync(file)) throw new UsageError(`${file} is not a graphic in ${dir}`);
      readRecords(dir);
      const { kit, errors } = await loadKit(values.kit, values.project);
      if (!kit) return { code: 1, output: { errors } };
      if (!kit.graphics) return { code: 1, output: { errors: [{ field: "graphics", message: "this kit has no part for graphics yet" }] } };
      const names = readdirSync(dir).filter((name) => extname(name).toLowerCase() === ".svg").sort();
      const { browser } = await launch({ dataDir: values.data });
      try {
        const files = [];
        for (const name of names) files.push(await adoptGraphic(browser, kit, join(dir, name), { isEdited: edited.includes(join(dir, name)) }));
        return { code: files.some((f) => f.findings.some((x) => x.severity === "block")) ? 1 : 0, output: { files } };
      } finally {
        await browser.close();
      }
    },
  },
  icons: {
    positionals: Infinity,
    options: kitOptions,
    async run({ values, positionals: words }) {
      if (!values.kit || !words.length) throw new UsageError("icons needs words and --kit <dir>");
      const { kit, errors } = await loadKit(values.kit, values.project);
      return kit ? { code: 0, output: { icons: findIcons(kit, words) } } : { code: 1, output: { errors } };
    },
  },
  document: {
    positionals: Infinity,
    options: { ...kitOptions, final: { type: "boolean" }, out: { type: "string" }, replace: { type: "boolean" }, "replace-protected": { type: "boolean" }, numbered: { type: "boolean" } },
    async run({ values, positionals }) {
      if (!values.kit || !positionals.length) throw new UsageError("document needs Markdown files and --kit <dir>");
      const files = [...new Set(positionals.map((file) => resolve(file)))];
      for (const file of files) if (!/\.(md|markdown)$/i.test(file) || !statSync(file, { throwIfNoEntry: false })?.isFile()) throw new UsageError(`${file} is not a Markdown file`);
      if ([values.replace, values["replace-protected"], values.numbered].filter(Boolean).length > 1) throw new UsageError("Use only one of --replace, --replace-protected and --numbered");
      if (values.out && files.length > 1) throw new UsageError("--out works with one text only");
      if (values.out && extname(values.out).toLowerCase() !== ".pdf") throw new UsageError("--out must end in .pdf");
      const targets = new Map(files.map((file) => [file, values.out ? resolve(values.out) : `${file.slice(0, -extname(file).length)}.pdf`]));
      if (new Set(targets.values()).size < files.length) throw new UsageError("Two of these texts would get the same PDF");
      for (const target of targets.values()) if (statSync(target, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`${target} is a folder`);
      const { kit, errors } = await loadKit(values.kit, values.project);
      if (!kit) return { code: 1, output: { errors } };
      if (!kit.documents) return { code: 1, output: { errors: [{ field: "documents", message: "this kit has no part for documents yet" }] } };
      const { documents, engine } = await makeDocuments(kit, files, targets, values);
      return { code: documents.some((d) => d.findings.some((f) => f.severity === "block")) ? 1 : 0, output: { documents, findings: checkSamplesStale(kit, engine) } };
    },
  },
  pages: {
    positionals: 1,
    options: {},
    async run({ values, positionals: [file] }) {
      if (!statSync(file, { throwIfNoEntry: false })?.isFile()) throw new UsageError(`${file} does not exist`);
      const pages = await drawPages(resolve(file), values.data);
      if (!pages) throw new UsageError(`${file} cannot be read as a PDF`);
      return { code: 0, output: { pages } };
    },
  },
  samples: {
    options: { ...kitOptions, approve: { type: "boolean" }, compare: { type: "boolean" } },
    async run({ values }) {
      if (!values.kit) throw new UsageError("samples needs --kit <dir>");
      if (Boolean(values.approve) === Boolean(values.compare)) throw new UsageError("samples needs either --approve or --compare");
      const { kit, errors } = await loadKit(values.kit, values.project);
      if (!kit) return { code: 1, output: { errors } };
      const { browser, info } = needsBrowser(kit) ? await launch({ dataDir: values.data }) : {};
      try {
        const output = values.approve ? await approveSamples(browser, info, kit) : await compareSamples(browser, kit);
        if (!output) throw new UsageError("The samples were never approved. Look at them and run samples --approve first.");
        return { code: output.findings.some((f) => f.severity === "block") ? 1 : 0, output };
      } finally {
        await browser?.close();
      }
    },
  },
  "side-by-side": {
    positionals: Infinity,
    options: { out: { type: "string" } },
    async run({ values, positionals: images }) {
      if (!images.length || !values.out) throw new UsageError("side-by-side needs images and --out <file>");
      for (const image of images) if (!existsSync(image)) throw new UsageError(`${image} does not exist`);
      if (existsSync(values.out)) throw new UsageError(`${values.out} already exists`);
      const { browser } = await launch({ dataDir: values.data });
      try {
        writeFileSync(values.out, await sideBySide(browser, images), { flag: "wx" });
      } finally {
        await browser.close();
      }
      return { code: 0, output: { file: values.out } };
    },
  },
};

async function main([name, ...args]) {
  const command = Object.hasOwn(commands, name ?? "") ? commands[name] : null;
  if (!command) throw new UsageError(name ? `Unknown command: ${name}` : "No command given");
  let parsed;
  try {
    parsed = parseArgs({ args, options: { data: { type: "string" }, ...command.options }, allowPositionals: Boolean(command.positionals) });
  } catch (error) {
    throw new UsageError(error.message);
  }
  if (command.positionals !== Infinity && parsed.positionals.length !== (command.positionals ?? 0)) throw new UsageError(`${name} needs ${command.positionals} path(s)`);
  return command.run(parsed);
}

try {
  const { code, output } = await main(process.argv.slice(2));
  console.log(JSON.stringify(output, null, 2));
  process.exitCode = code;
} catch (error) {
  if (error instanceof SetupError) console.log(JSON.stringify(error.report, null, 2));
  console.error(error instanceof UsageError ? `${error.message}\n\n${usage}` : error instanceof SetupError || error instanceof FolderError ? error.message : error.stack);
  process.exitCode = 2;
}
