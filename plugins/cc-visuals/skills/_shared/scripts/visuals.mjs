#!/usr/bin/env node
import { parseArgs } from "node:util";
import { SetupError, installBrowser, installLibrary, setupReport } from "./lib/browser.mjs";

// Exit codes: 0 = fine, 1 = blocking findings, 2 = wrong usage or missing setup.
class UsageError extends Error {}

const usage = `Usage: visuals.mjs <command> [options]

  setup [--install-library] [--install-browser] [--self-test] [--data <dir>]
`;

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
