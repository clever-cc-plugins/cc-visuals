#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { SetupError, installBrowser, installLibrary, setupReport } from "./lib/browser.mjs";
import { importClaudeTokens } from "./lib/import-tokens.mjs";
import { loadKit } from "./lib/kit.mjs";

// Exit codes: 0 = fine, 1 = blocking findings, 2 = wrong usage or missing setup.
class UsageError extends Error {}

const usage = `Usage: visuals.mjs <command> [options]

  setup [--install-library] [--install-browser] [--self-test] [--data <dir>]
  import-tokens <tokens.json of a Claude design system> --out <file>
  validate --kit <dir> [--project <dir>]
`;

const kitOptions = { kit: { type: "string" }, project: { type: "string", default: "." } };

const commands = {
  setup: {
    options: {
      "install-library": { type: "boolean" },
      "install-browser": { type: "boolean" },
      "self-test": { type: "boolean" },
    },
    async run({ values }) {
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
      const frames = Object.fromEntries(Object.entries(kit.frames).map(([id, { role, titleSteps }]) => [id, { role, titleSteps }]));
      return { code: 0, output: { errors, version: kit.version, worlds: Object.keys(kit.worlds), frames } };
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
  if (parsed.positionals.length !== (command.positionals ?? 0)) throw new UsageError(`${name} needs ${command.positionals} path(s)`);
  return command.run(parsed);
}

try {
  const { code, output } = await main(process.argv.slice(2));
  console.log(JSON.stringify(output, null, 2));
  process.exitCode = code;
} catch (error) {
  if (error instanceof SetupError) console.log(JSON.stringify(error.report, null, 2));
  console.error(error instanceof UsageError ? `${error.message}\n\n${usage}` : error instanceof SetupError ? error.message : error.stack);
  process.exitCode = 2;
}
