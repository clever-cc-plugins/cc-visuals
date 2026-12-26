import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { runDocuments } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/documents.mjs";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";
import { assertAccessible, changeKit, copyProject, pluginRoot, tempDir } from "./helpers.mjs";

const shared = join(pluginRoot, "skills/_shared");
const read = (file) => readFileSync(join(shared, file), "utf8");
const format = read("document-format.md");
const example = (language, start = "") => [...format.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)].find(([, kind, text]) => kind === language && text.startsWith(start))[2];

test("the example of a template is valid, and its text becomes a PDF without a finding", async () => {
  const { project, kit: path } = copyProject("harbor");
  const own = (text) => text.replaceAll("--font-kit-sans", "--font-space-grotesk");
  const files = [...format.matchAll(/^`(documents\/[\w.]+)`:\n\n```\w+\n([\s\S]*?)^```$/gm)];
  assert.ok(files.length >= 4);
  mkdirSync(join(path, "documents"), { recursive: true });
  for (const [, name, text] of files) writeFileSync(join(path, name), own(text));
  changeKit(path, { json: (k) => (k.documents = JSON.parse(example("json")).documents) });
  const { kit, errors } = await loadKit(path, project);
  assert.deepEqual(errors, []);
  const { documents } = await runDocuments({ kit, imagesDir: process.env.CC_VISUALS_KEEP ?? tempDir(), documents: [{ id: "format", dir: project, source: example("markdown") }] });
  assert.deepEqual(documents[0].findings, []);
  await assertAccessible(documents[0].pdf);
});

test("every code the tool reports is explained with its severity, and no other", () => {
  const scripts = [...readdirSync(join(shared, "scripts/document")).filter((f) => f.endsWith(".py")).map((f) => `document/${f}`), "lib/documents.mjs"].map((f) => read(`scripts/${f}`)).join("\n");
  const known = new Map([...format.matchAll(/^\| `([a-z-]+)` +\| (block|warn|block\/warn) +\|/gm)].map(([, code, severity]) => [code, severity]));
  const used = [...scripts.matchAll(/\b(report|block|warn|make)\(\s*"([a-z]+-[a-z-]+)"/g), ...[...scripts.matchAll(/code: "([a-z-]+)", severity: "(\w+)"/g)].map(([all, code, severity]) => [all, severity, code])];
  const codes = new Set([...used.map(([, , code]) => code), "graphic-needs-picture", "samples-stale"]); // One is chosen by assets.py, one comes with every command.
  assert.deepEqual([...known.keys()].sort(), [...codes].sort());
  for (const [, how, code] of used) {
    const severity = { report: "block", block: "block", warn: "warn" }[how];
    if (severity) assert.ok(known.get(code).split("/").includes(severity), `${code} is ${severity}`);
  }
});

test("every attribute, setting and instruction is explained", () => {
  for (const name of ["slot", "has", "word", "logo", "color", "stroke", "note", "part", "block", "place", "level", "columns", "align", "loose", "template", "world"]) assert.match(format, new RegExp(`data-${name}\\b`), `data-${name}`);
  for (const kind of ["text", "date", "icon", "picture", "logo", "choice", "list"]) assert.match(format, new RegExp(`^\\| \`${kind}\``, "m"), kind);
  for (const name of ["skip", "contents", "opening", "page-break", "sources"]) assert.ok(format.includes(`<!-- doc: ${name} -->`), name);
});
