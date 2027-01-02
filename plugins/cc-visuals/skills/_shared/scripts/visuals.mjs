#!/usr/bin/env node
import { accessSync, constants, existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { isInside, isObject, pathTools } from "./lib/assets.mjs";
import { PARTS, auditSystem } from "./lib/audit.mjs";
import { SetupError, installBrowser, installLibrary, launch, pagesSetup, setupReport } from "./lib/browser.mjs";
import { documentSetup, drawPages, installDocuments, makeDocuments } from "./lib/documents.mjs";
import { checkFacts, readVisibleText } from "./lib/check-facts.mjs";
import { checkImport } from "./lib/check-import.mjs";
import { lintCentre } from "./lib/check-paint.mjs";
import { runChecks } from "./lib/checks.mjs";
import { tokenFiles } from "./lib/deviations.mjs";
import { checkRepetition, exportFinal, exportPreviews, withdrawExport, writeManifest } from "./lib/export.mjs";
import { readExceptions } from "./lib/exceptions.mjs";
import { FontError, fetchFont, lookFont } from "./lib/fonts.mjs";
import { RECORD, conflictFinding, differenceIn, editedFinding, exportOf, leftoverFindings, writeGenerated } from "./lib/generated.mjs";
import { findUses, useFindings } from "./lib/find-uses.mjs";
import { FolderError, adoptGraphic, keepExports, processGraphic, readRecords } from "./lib/graphic-files.mjs";
import { findIcons } from "./lib/icons.mjs";
import { importClaudeTokens } from "./lib/import-tokens.mjs";
import { importValues, namesIn, sortChanges, textsOf } from "./lib/import-values.mjs";
import { joinTokens } from "./lib/join-tokens.mjs";
import { describeDocuments } from "./lib/kit-documents.mjs";
import { describeGraphics, graphicColors } from "./lib/kit-graphics.mjs";
import { loadKit } from "./lib/kit.mjs";
import { lookOf } from "./lib/look.mjs";
import { noValuesIn, readMapping, readMappingFiles } from "./lib/mapping-files.mjs";
import { measureColors } from "./lib/measure-colors.mjs";
import { approvePages, comparePages, picturesOf, readApproval, realPlace, sameNames } from "./lib/page-approval.mjs";
import { pageFiles } from "./lib/page-files.mjs";
import { checkPages } from "./lib/pages.mjs";
import { readAxe } from "./lib/check-page.mjs";
import { loadPiece, newPieceDir } from "./lib/piece.mjs";
import { kindOf, readForeign, readValues, stepsOf, typeOfFile } from "./lib/read-values.mjs";
import { approveSamples, checkDocumentSamples, checkLook, checkSamplesStale, compareSamples, needsBrowser, readApproved } from "./lib/samples.mjs";
import { centreSizes, openPiece } from "./lib/session.mjs";
import { shortErrors, shortJoin, shorten } from "./lib/short-answer.mjs";
import { sideBySide } from "./lib/side-by-side.mjs";
import { countKinds, inFull, passedInFull, sumPassedOver, sumUp } from "./lib/sum-values.mjs";
import { loadSystem } from "./lib/system.mjs";
import { mayGenerate, themeFiles, themeProblems } from "./lib/theme.mjs";
import { tokenNames } from "./lib/tokens.mjs";

// Exit codes: 0 = fine, 1 = blocking findings, 2 = wrong usage or missing setup.
class UsageError extends Error {}

const usage = `Usage: visuals.mjs <command> [options]

  setup [--install-library] [--install-browser] [--self-test] [--data <dir>]
  setup --documents [--install-documents]
  setup --pages [--install-library] [--data <dir>]
  import-tokens <tokens.json of a Claude design system> --out <file>
  values <file.json, .yaml, .css or .md> [--under <path>]
  import-values <mapping.json> --out <file.json> [--system <design-system.json>] [--project <dir>] [--try] [--replace]
  check-import <import.md> --system <design-system.json> [--project <dir>]
  join-tokens <token file> <token file>... --system <design-system.json> --out <file.json> [--project <dir>]
  validate --kit <dir> [--project <dir>] [--data <dir>]
  validate --system <design-system.json> [--project <dir>]
  audit --system <design-system.json> [--project <dir>] [--only system|exceptions|work]... [--in <file or folder>]... [--out <file.json>]
  new <output dir> --slug <slug> [--date YYYY-MM-DD]
  render <piece dir> --kit <dir> [--project <dir>] [--final] [--data <dir>]
  graphic <file.svg>... --kit <dir> [--project <dir>] [--text <file>]... [--final] [--png] [--pdf] [--double] [--strict] [--keep <export>]... [--data <dir>]
  adopt <folder of graphics> --kit <dir> [--project <dir>] [--edited <file.svg>]... [--data <dir>]
  icons <word>... --kit <dir> [--project <dir>]
  document <text.md>... --kit <dir> [--project <dir>] [--final] [--out <file.pdf>] [--replace | --replace-protected | --numbered] [--data <dir>]
  pages <file.pdf> [--text] [--data <dir>]
  samples --kit <dir> [--project <dir>] --approve | --compare [--data <dir>]
  side-by-side <image>... --out <file> [--data <dir>]
  colors <image>... [--data <dir>]
  theme --system <design-system.json> --out <dir> [--project <dir>] [--replace <file in out>]...
  page <file.html>... --system <design-system.json> [--project <dir>] [--package <dir>] [--sheet] [--approve --screens <dir> [--replace <picture>]... | --compare --screens <dir>] [--data <dir>]
  font "<family>" --out <dir> | font "<family>" --look
`;

const kitOptions = { kit: { type: "string" }, project: { type: "string", default: "." } };

const readOptional = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");

// Stops before a download if nothing could be written to `out`: its nearest part that exists must be a folder open for writing.
function writableFolder(out) {
  const isThere = (path) => {
    try {
      return lstatSync(path);
    } catch {
      return false; // Also below a file.
    }
  };
  let folder = out;
  while (!isThere(folder)) folder = dirname(folder);
  try {
    if (!statSync(folder).isDirectory()) throw new Error("not a folder");
    accessSync(folder, constants.W_OK | constants.X_OK);
  } catch {
    throw new UsageError(`${folder} is not a folder that can be written to, so ${out} cannot be used`);
  }
}

// Writes the result of an import with a record beside it, which tells an edit by hand from a new version of the original.
function writeImport(tokens, { root, out, system, isTrial, mayReplace }) {
  const [folder, name] = [dirname(out), basename(out)];
  const record = recordOf(name);
  const [data, now] = [`${JSON.stringify(tokens, null, 2)}\n`, textsOf(tokens)];
  const write = (more) => writeGenerated(folder, new Map([[name, data]]), { values: now, replace: [], record, ...more });
  const refused = ({ conflicts, edited }) => [
    ...conflicts.map(conflictFinding),
    ...edited.map((each) => editedFinding(folder, each, data, { record, option: "--replace", instead: 'move the change to the project\'s own token file first, with "deviates" and the reason if the import has the name too' })),
  ];
  const replaced = (each) => ({
    code: "generated-replaced",
    severity: "warn",
    page: 0,
    text: each,
    detail: `${each === record ? "This file is damaged or not a record of this tool" : "The file was changed after it was generated, or the tool did not write it"}. --replace ${isTrial ? "would overwrite" : "overwrites"} it.${each === record ? "" : differenceIn(folder, each, data)}`,
  });

  const trial = write({ isTrial: true });
  if (trial.conflicts.length) return { isStopped: true, output: { findings: refused(trial) } };
  let found;
  try {
    const json = JSON.parse(readForeign(out));
    if (isObject(json)) found = textsOf(json);
  } catch {
    // Missing, or edited until it is no token file any more. The comparison of the files says so.
  }
  const last = exportOf(folder, name, found ?? {}, record);
  const isCompared = last.state !== "none";
  const gone = isCompared ? trial.changes.filter(({ to }) => to === null).map((change) => change.name) : [];
  const lost = [...new Set([...namesIn(found ?? {}), ...gone])].filter((each) => !Object.hasOwn(now, each)); // A description among them is used by nobody.
  const project = { root, out, system };
  const findings = [...(mayReplace ? trial.edited.map(replaced) : refused(trial)), ...(lost.length ? useFindings(findUses(lost, namesIn(now), project), project) : [])];
  const byHand = isCompared && found && trial.edited.includes(name) ? last.changes : [];

  let isStopped = trial.edited.length > 0 && !mayReplace;
  if (!isTrial && !isStopped) {
    const late = refused(write({ replace: mayReplace ? [name, record] : [] })); // Something may have changed since the trial.
    findings.unshift(...late);
    isStopped = late.length > 0;
  }
  return { isStopped, output: { ...(findings.length && { findings }), ...(isCompared && { changes: sortChanges(trial.changes) }), ...(byHand.length && { byHand: sortChanges(byHand) }) } };
}

const recordOf = (name) => name.replace(/\.json$/, `.${RECORD}`);
const isRecord = (path) => /(^|\.)generated\.json$/i.test(basename(path));

// Why a new file could not be written. The write decides whether something is there already, and not a look before it.
function unwritten(out, error) {
  if (error.code === "EEXIST") return new UsageError(`${out} already exists`);
  return error.syscall ? new UsageError(`${out} cannot be written: ${error.message}`) : error;
}

const MOST_SHOWN = 50;
const MOST_RESOLVED = 20;

// The account of an import, short enough to be read: places of the same structure share a line, values with the same
// reason stand together, and of many reasons or problems the rest is only counted.
function accountOf({ tokens, count, taken, left, open, problems, resolved, passedOver }) {
  const typeOf = (path) => path.reduce((at, name) => at?.[name], tokens)?.$type ?? "token";
  const places = taken.map(({ from, to }) => ({ path: to.split("."), name: to, kind: typeOf(to.split(".")), value: from }));
  const reasons = [...Map.groupBy(open, ({ reason }) => reason)];
  const hidden = reasons.slice(MOST_SHOWN);
  const restOfOpen = hidden.length ? [{ reason: `${hidden.length.toLocaleString("en")} more reasons; settle these first`, count: hidden.reduce((sum, [, entries]) => sum + entries.length, 0), values: [] }] : [];
  const restOfProblems = problems.length > MOST_SHOWN ? [{ field: "mapping", message: `${(problems.length - MOST_SHOWN).toLocaleString("en")} more problems; settle these first` }] : [];
  const doubtfulFirst = resolved.toSorted((one, two) => two.isDoubtful - one.isDoubtful);
  const restOfResolved = resolved.length > MOST_RESOLVED ? [`these are ${MOST_RESOLVED} of ${resolved.length.toLocaleString("en")}`] : [];
  return {
    count,
    taken: sumUp(places),
    left,
    open: [...reasons.slice(0, MOST_SHOWN).map(([reason, entries]) => ({ reason, count: entries.length, values: sumUp(entries.map(({ from, value }) => ({ path: stepsOf(from), name: from, kind: kindOf(value), value }))) })), ...restOfOpen],
    problems: [...problems.slice(0, MOST_SHOWN), ...restOfProblems],
    ...(resolved.length && { resolved: [...doubtfulFirst.slice(0, MOST_RESOLVED).map(({ from, reference, to, isDoubtful }) => `${from}: ${reference} is ${to}${isDoubtful ? ", but other sets have this name too" : ""}`), ...restOfResolved] }),
    ...(passedOver.length && { passedOver: sumPassedOver(passedOver.map(({ from, ...entry }) => ({ name: from, ...entry }))) }),
  };
}

const commands = {
  setup: {
    options: {
      "install-library": { type: "boolean" },
      "install-browser": { type: "boolean" },
      "self-test": { type: "boolean" },
      documents: { type: "boolean" },
      "install-documents": { type: "boolean" },
      pages: { type: "boolean" },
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
      if (values.pages) {
        const pages = pagesSetup(values.data);
        return { code: pages.nextSteps.length ? 2 : 0, output: { pages } };
      }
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
      if (!tokenNames(tokens).length) return { code: 1, output: { errors: [{ field: input, message: "nothing in this file could be converted, so nothing was written. It is no token file of a Claude design system; import-values reads any JSON, YAML or CSS file" }], ignored } };
      try {
        writeFileSync(values.out, `${JSON.stringify(tokens, null, 2)}\n`, { flag: "wx" });
      } catch (error) {
        throw error.code === "EEXIST" ? new UsageError(`${values.out} already exists`) : error;
      }
      return { code: 0, output: { file: values.out, ignored } };
    },
  },
  values: {
    positionals: 1,
    options: { under: { type: "string" } },
    async run({ values: { under }, positionals: [file] }) {
      if (!statSync(file, { throwIfNoEntry: false })?.isFile()) throw new UsageError(`${file} does not exist or is no file`);
      let type;
      try {
        type = typeOfFile(file);
      } catch (error) {
        throw new UsageError(error.message);
      }
      let found;
      try {
        found = readValues(readForeign(file), type);
      } catch (error) {
        return { code: 1, output: { errors: [{ field: file, message: error.message }] } };
      }
      if (!found.values.length) {
        const message = noValuesIn(type);
        return { code: 1, output: { errors: [{ field: file, message }], ...(found.passedOver.length && { passedOver: sumPassedOver(found.passedOver) }) } };
      }
      const steps = under === undefined ? [] : stepsOf(under);
      const isUnder = ({ path }) => steps.every((step, i) => path[i] === step);
      const values = found.values.filter(isUnder);
      const passed = found.passedOver.filter(isUnder);
      if (!values.length && !passed.length) throw new UsageError(`Nothing in ${file} stands under ${under}. Run values without --under to see the groups`);
      const passedOver = under === undefined ? sumPassedOver(passed) : passedInFull(passed);
      return { code: 0, output: { file, count: values.length, kinds: countKinds(values), values: under === undefined ? sumUp(values) : inFull(values), ...(passedOver.length && { passedOver }) } };
    },
  },
  "import-values": {
    positionals: 1,
    options: { out: { type: "string" }, system: { type: "string" }, project: kitOptions.project, try: { type: "boolean" }, replace: { type: "boolean" } },
    async run({ values, positionals: [file] }) {
      if (!values.out || extname(values.out) !== ".json") throw new UsageError("import-values needs --out <file.json>");
      if (!statSync(file, { throwIfNoEntry: false })?.isFile()) throw new UsageError(`${file} does not exist or is no file`);
      const root = realpathSync(values.project);
      const folder = realPlace(dirname(resolve(values.out)));
      const out = join(folder, basename(values.out));
      if (!isInside(root, folder)) throw new UsageError(`${values.out} is outside the project ${root}`);
      if (isRecord(out)) throw new UsageError(`${values.out} is the name of a record of this tool; give the result another name`);
      const system = values.system && realPlace(resolve(values.system));
      if (system && !(isInside(root, system) && statSync(system, { throwIfNoEntry: false })?.isFile())) throw new UsageError(`${values.system} is no file in the project ${root}`);
      const checkInputs = (inputs) => {
        const taken = [out, join(folder, recordOf(basename(out)))].find((path) => existsSync(path) && inputs.some((input) => realpathSync.native(input) === realpathSync.native(path)));
        if (taken) throw new UsageError(`${taken} is a file that the import reads, so nothing can be written there; give the result another name`);
      };
      checkInputs([file]); // Before it is read: it may be damaged.
      let mapping;
      try {
        mapping = readMapping(file);
      } catch (error) {
        return { code: 1, output: { errors: [{ field: file, message: error.message }] } };
      }
      const { read, errors, inputs } = readMappingFiles(mapping, file, root);
      checkInputs(inputs);
      if (errors.length) return { code: 1, output: { errors } };
      const result = importValues(mapping, read);
      const isComplete = !result.open.length && !result.problems.length;
      if (!isComplete) return { code: 1, output: accountOf(result) };
      let written;
      try {
        written = writeImport(result.tokens, { root, out, system, isTrial: values.try, mayReplace: values.replace });
      } catch (error) {
        if (!error.syscall) throw error;
        return { code: 1, output: { errors: [{ field: values.out, message: `this file or its record ${recordOf(basename(out))} cannot be read or written (${error.message}). Allow both for the files and their folder, then run the import again` }] } };
      }
      const { isStopped, output } = written;
      return { code: isStopped ? 1 : 0, output: { ...(!isStopped && !values.try && { file: values.out }), ...output, ...accountOf(result) } };
    },
  },
  "check-import": {
    positionals: 1,
    options: { system: { type: "string" }, project: kitOptions.project },
    async run({ values, positionals: [path] }) {
      if (!values.system) throw new UsageError("check-import needs --system <design-system.json>");
      const file = pathTools(process.cwd(), realpathSync(values.project), (_, message) => {
        throw new UsageError(message);
      }).file("", path, [".md", ".markdown"]);
      const { system, errors } = await loadSystem(values.system, values.project);
      if (!system) return { code: 1, output: { errors } };
      let text;
      try {
        text = readForeign(file, "the file is larger than 5 MB, and no more is read; split the import by source");
      } catch (error) {
        return { code: 1, output: { errors: [{ field: path, message: error.message }] } };
      }
      const result = checkImport(text, system);
      return { code: result.findings.length ? 1 : 0, output: result };
    },
  },
  "join-tokens": {
    positionals: Infinity,
    options: { system: { type: "string" }, out: { type: "string" }, project: kitOptions.project },
    async run({ values, positionals }) {
      if (!values.system) throw new UsageError("join-tokens needs --system <design-system.json>");
      if (!values.out || extname(values.out) !== ".json") throw new UsageError("join-tokens needs --out <file.json>");
      const given = new Map(positionals.map((path) => [realPlace(resolve(path)), path]));
      if (given.size < 2) throw new UsageError("join-tokens needs at least two different token files");
      const root = realpathSync(values.project);
      const folder = realPlace(dirname(resolve(values.out)));
      const out = join(folder, basename(values.out));
      if (!isInside(root, folder)) throw new UsageError(`${values.out} is outside the project ${root}`);
      if (isRecord(out)) throw new UsageError(`${values.out} is the name of a record of this tool; give the new file another name`);
      const record = recordOf(basename(out));
      if (lstatSync(join(folder, record), { throwIfNoEntry: false })) throw new UsageError(`${record} lies there already, so the new file would pass for the result of an import; give it another name`);
      if (!statSync(folder, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`${values.out} cannot be written: there is no folder ${dirname(values.out)}`);
      const { system, errors } = await loadSystem(values.system, values.project);
      if (!system) return { code: 1, output: { errors } };
      const parts = tokenFiles(system);
      const unknown = [...given].find(([path]) => !parts.some((part) => part.path === path));
      if (unknown) throw new UsageError(`${unknown[1]} is no token file of the index ${values.system}`);
      const first = parts.findIndex(({ path }) => given.has(path));
      const joined = parts.slice(first, parts.findLastIndex(({ path }) => given.has(path)) + 1);
      const between = joined.filter(({ path }) => !given.has(path));
      if (between.length) throw new UsageError(`The index reads ${between.map(({ file }) => file).join(", ")} between these files; join it as well, or join only files that follow each other`);
      const { errors: refused, text, tokens, deviations, notes } = joinTokens(system, parts, first, joined.length);
      if (refused) return { code: 1, output: { errors: refused } };
      try {
        writeFileSync(out, text, { flag: "wx" });
      } catch (error) {
        throw unwritten(values.out, error);
      }
      return { code: 0, output: shortJoin({ file: values.out, tokens, replaces: joined.map(({ file }) => file), deviations, notes }) };
    },
  },
  validate: {
    options: { ...kitOptions, system: { type: "string" } },
    async run({ values }) {
      if (Boolean(values.kit) === Boolean(values.system)) throw new UsageError("validate needs either --kit <dir> or --system <design-system.json>");
      if (values.system) {
        const { system, errors } = await loadSystem(values.system, values.project);
        if (!system) return { code: 1, output: { errors } };
        const { warnings, version, worlds, roles } = system;
        return { code: 0, output: { errors, warnings, version, worlds, roles } };
      }
      const { kit, errors } = await loadKit(values.kit, values.project);
      if (!kit) return { code: 1, output: { errors } };
      const { browser } = Object.keys(kit.frames).length ? await launch({ dataDir: values.data }) : {};
      try {
        const sizes = browser ? await centreSizes(browser, kit) : {};
        const frames = Object.fromEntries(Object.entries(kit.frames).map(([id, { role, titleSteps }]) => [id, { role, titleSteps, centre: sizes[id] }]));
        const worlds = Object.keys(kit.worlds).map((name) => ({ name, use: kit.worldUse[name], ...(kit.graphics && { colors: Object.keys(graphicColors(kit, name)) }) }));
        return { code: 0, output: { errors, warnings: [...kit.warnings, ...checkLook(kit), ...(await checkDocumentSamples(kit))], version: kit.version, worlds, frames, graphics: describeGraphics(kit), documents: describeDocuments(kit) } };
      } finally {
        await browser?.close();
      }
    },
  },
  audit: {
    options: { system: { type: "string" }, project: kitOptions.project, only: { type: "string", multiple: true, default: [] }, in: { type: "string", multiple: true, default: [] }, out: { type: "string" } },
    async run({ values }) {
      if (!values.system) throw new UsageError("audit needs --system <design-system.json>");
      const wrong = values.only.find((part) => !PARTS.includes(part));
      if (wrong !== undefined) throw new UsageError(`--only takes system, exceptions or work, not "${wrong}"`);
      const parts = values.only.length ? values.only : PARTS;
      if (values.in.length && !parts.includes("work")) throw new UsageError("--in narrows the search of finished work, and --only leaves that out");
      const root = realpathSync(values.project);
      const within = values.in.map((path) => {
        const place = realPlace(resolve(path));
        if (!isInside(root, place)) throw new UsageError(`${path} is outside the project ${root}`);
        if (!existsSync(place)) throw new UsageError(`${path} does not exist`);
        return relative(root, place) || ".";
      });
      if (values.out !== undefined) {
        if (extname(values.out) !== ".json") throw new UsageError("--out needs a name that ends in .json");
        if (isRecord(values.out)) throw new UsageError(`${values.out} is the name of a record of this tool; give the answer another name`);
        if (!statSync(dirname(resolve(values.out)), { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`${values.out} cannot be written: there is no folder ${dirname(values.out)}`);
      }
      const { system, errors } = await loadSystem(values.system, values.project);
      if (!system) return { code: 1, output: shortErrors(errors) };
      const exceptions = readExceptions(system); // What they name also counts for the system and the work.
      if (exceptions.errors.length) return { code: 1, output: shortErrors(exceptions.errors) };
      const result = auditSystem(system, exceptions, { parts, within });
      if (values.out !== undefined) {
        try {
          writeFileSync(values.out, `${JSON.stringify(result, null, 2)}\n`, { flag: "wx" });
        } catch (error) {
          throw unwritten(values.out, error);
        }
      }
      const findings = [...(result.system?.findings ?? []), ...(result.exceptions?.findings ?? [])];
      return { code: findings.some((f) => f.severity === "block") ? 1 : 0, output: shorten(result, values.out) };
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
      readApproved(kit); // Stops here if it cannot be read, before anything is written. With --final the earlier export is gone already, and the next run makes it again.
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
      readApproved(kit); // The same for the approval of the kit.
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
      readApproved(kit); // Stops here if it cannot be read, before anything is written.
      const { documents, engine } = await makeDocuments(kit, files, targets, values);
      return { code: documents.some((d) => d.findings.some((f) => f.severity === "block")) ? 1 : 0, output: { documents, findings: checkSamplesStale(kit, engine) } };
    },
  },
  pages: {
    positionals: 1,
    options: { text: { type: "boolean" } },
    async run({ values, positionals: [file] }) {
      if (!statSync(file, { throwIfNoEntry: false })?.isFile()) throw new UsageError(`${file} does not exist`);
      const { problem, ...output } = await drawPages(resolve(file), values);
      if (problem) throw new UsageError(`${file} cannot be read as a PDF: ${problem}`);
      const errors = output.pages.flatMap((page, i) => {
        const message = !page ? "this page is broken and cannot be read; look at it in another program, or ask for a better copy" : output.texts?.[i] === null ? "the text of this page cannot be read; read it from its picture, each value twice" : null;
        return message ? [{ field: `page ${i + 1}`, message }] : [];
      });
      return errors.length ? { code: 1, output: { ...output, errors } } : { code: 0, output };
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
        const output = values.approve ? await approveSamples(browser, info, kit) : await compareSamples(browser, kit, values.data);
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
      const { browser } = await launch({ dataDir: values.data });
      try {
        writeFileSync(values.out, await sideBySide(browser, images), { flag: "wx" });
      } catch (error) {
        throw error.code === "EEXIST" ? new UsageError(`${values.out} already exists`) : error;
      } finally {
        await browser.close();
      }
      return { code: 0, output: { file: values.out } };
    },
  },
  colors: {
    positionals: Infinity,
    options: {},
    async run({ values, positionals: files }) {
      if (!files.length) throw new UsageError("colors needs images");
      const { browser } = await launch({ dataDir: values.data });
      try {
        const images = [];
        const errors = [];
        for (const file of files) {
          try {
            images.push({ file, colors: await measureColors(browser, file) });
          } catch (error) {
            errors.push({ field: file, message: error.message });
          }
        }
        return { code: errors.length ? 1 : 0, output: { images, errors } };
      } finally {
        await browser.close();
      }
    },
  },
  theme: {
    options: { system: { type: "string" }, project: kitOptions.project, out: { type: "string" }, replace: { type: "string", multiple: true, default: [] } },
    async run({ values }) {
      if (!values.system || !values.out) throw new UsageError("theme needs --system <design-system.json> and --out <dir>");
      const out = resolve(values.out);
      if (existsSync(out) && !statSync(out).isDirectory()) throw new UsageError(`${out} is not a folder`);
      const { system, errors } = await loadSystem(values.system, values.project);
      if (!system) return { code: 1, output: { errors } };
      const replace = values.replace.map((name) => relative(out, resolve(out, name)).split(sep).join("/"));
      const refuse = (name) => {
        throw new UsageError(`${name} is not among the generated files`);
      };
      for (const name of replace) if (name !== RECORD && !mayGenerate(system, name)) refuse(name);
      const problems = themeProblems(system);
      if (problems.errors.length) return { code: 1, output: problems };
      if (problems.findings.some((f) => f.severity === "block")) return { code: 1, output: { findings: problems.findings, written: [], edited: [], changes: [], leftover: [], leftoverChanged: [], conflicts: [] } };
      const made = await themeFiles(system);
      const findings = [...problems.findings, ...made.findings];
      if (made.errors.length) return { code: 1, output: { errors: made.errors, findings } };
      for (const name of replace) if (name !== RECORD && !made.files.has(name)) refuse(name);
      const result = writeGenerated(out, made.files, { values: lookOf(system), replace });
      findings.push(...result.conflicts.map(conflictFinding), ...result.edited.map((name) => editedFinding(out, name, made.files.get(name))), ...leftoverFindings(result));
      return { code: result.conflicts.length || result.edited.length ? 1 : 0, output: { findings, ...result } };
    },
  },
  page: {
    positionals: Infinity,
    options: { system: { type: "string" }, project: kitOptions.project, package: { type: "string" }, sheet: { type: "boolean" }, approve: { type: "boolean" }, compare: { type: "boolean" }, screens: { type: "string" }, replace: { type: "string", multiple: true, default: [] } },
    async run({ values, positionals }) {
      if (!values.system || !positionals.length) throw new UsageError("page needs HTML files and --system <design-system.json>");
      const { approve, compare, sheet } = values;
      if (approve && compare) throw new UsageError("page takes either --approve or --compare");
      if ((approve || compare) && !values.screens) throw new UsageError("--approve and --compare need --screens <dir>, the folder of the approved pictures");
      if (values.screens && !approve && !compare) throw new UsageError("--screens needs --approve or --compare");
      if (values.replace.length && !approve) throw new UsageError("--replace needs --approve");
      const files = [...new Set(positionals.map((file) => resolve(file)))];
      for (const file of files) if (!/\.html?$/i.test(file) || !statSync(file, { throwIfNoEntry: false })?.isFile()) throw new UsageError(`${file} is not an HTML file`);
      const packageDir = values.package && resolve(values.package);
      if (packageDir && !statSync(packageDir, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`${packageDir} is not a folder`);
      const { system, errors } = await loadSystem(values.system, values.project);
      if (!system) return { code: 1, output: { errors } };
      if (packageDir && !isInside(system.root, realpathSync(packageDir))) throw new UsageError(`${packageDir} is outside the project ${system.root}`);
      const screens = values.screens && realPlace(resolve(values.screens));
      if (screens && !isInside(system.root, screens)) throw new UsageError(`${values.screens} is outside the project ${system.root}`);
      if (screens && !(statSync(screens, { throwIfNoEntry: false })?.isDirectory() ?? true)) throw new UsageError(`${screens} is not a folder`);
      if (screens && relative(system.root, screens).split(sep).includes("preview")) throw new UsageError("Git ignores the folder preview/, and every check clears it. Use another folder for --screens");
      const inside = screens && files.find((file) => isInside(screens, realpathSync(dirname(file))));
      if (inside) throw new UsageError(`${screens} holds the page ${inside}. Use a folder for --screens that has only the approved pictures`);
      const replace = values.replace.map((name) => relative(screens, resolve(screens, name)));
      const pictures = replace.length ? picturesOf(system, files, sheet) : [];
      for (const name of replace) if (!pictures.includes(name)) throw new UsageError(`${name} is not among the pictures of these pages`);
      const { entries, findings: damage } = screens ? readApproval(screens) : { findings: [] };
      if (damage.length) return { code: 1, output: { pages: [], findings: damage } };
      if (compare && !entries) throw new UsageError("No page was ever approved there. Look at the pages and run page --approve first.");
      const unusable = files.flatMap((file) => {
        try {
          pageFiles({ file, packageDir: packageDir ?? system.root });
          return [];
        } catch (error) {
          return [{ field: file, message: error.message }];
        }
      });
      if (unusable.length) return { code: 1, output: { errors: unusable } };
      const problems = themeProblems(system);
      if (problems.errors.length) return { code: 1, output: problems };
      const same = screens && sameNames(screens, files, approve && entries ? entries : {});
      if (same) throw new UsageError(`The pictures of ${same.join(" and ")} would have the same names. Give one of the pages another name, or use another folder for --screens`);
      if (!compare) readAxe(values.data); // Stops here if it is not set up.
      const { browser, info } = await launch({ dataDir: values.data });
      try {
        const options = { packageDir, sheet, screens, entries: entries ?? {}, replace, dataDir: values.data };
        const output = approve ? await approvePages(browser, info, system, files, options) : compare ? await comparePages(browser, info, system, files, options) : { pages: await checkPages(browser, system, files, options) };
        const findings = [...(output.findings ?? []), ...output.pages.flatMap((page) => page.findings)];
        return { code: findings.some((f) => f.severity === "block") ? 1 : 0, output: { ...output, browser: info } };
      } finally {
        await browser.close();
      }
    },
  },
  font: {
    positionals: Infinity,
    options: { out: { type: "string" }, look: { type: "boolean" } },
    async run({ values, positionals }) {
      const [family] = positionals;
      if (positionals.length !== 1) throw new UsageError(`font needs one family name, and a name with spaces needs quotes: font "${positionals.join(" ") || "<family>"}"`);
      if (!values.look && !values.out) throw new UsageError("font needs --out <dir> or --look");
      const out = values.out && resolve(values.out);
      if (!values.look) writableFolder(out);
      try {
        return { code: 0, output: { findings: [], ...(values.look ? await lookFont(family) : await fetchFont(family, out)) } };
      } catch (error) {
        if (!(error instanceof FontError)) throw error;
        if (error.code === "font-name") throw new UsageError(error.message);
        const { code, text, message: detail } = error;
        return { code: code === "network-missing" ? 2 : 1, output: { findings: [{ code, severity: "block", page: 0, text, detail }] } };
      }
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
  const { project } = parsed.values;
  if (project !== undefined && !statSync(project, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`--project ${project} is no folder; give the folder of the project`);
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
// A browser that closed the connection by itself may still run, and would keep this process alive. Both outputs are
// written completely first.
process.stdout.write("", () => process.stderr.write("", () => process.exit()));
