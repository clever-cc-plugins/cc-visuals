import { spawn } from "node:child_process";
import { mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const pluginRoot = fileURLToPath(new URL("../../plugins/cc-visuals/", import.meta.url));
const cli = join(pluginRoot, "skills/_shared/scripts/visuals.mjs");

export const tempDir = () => realpathSync(mkdtempSync(join(tmpdir(), "cc-visuals-")));

export function runCli(args, { env = {}, cwd } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { env: { ...process.env, ...env }, cwd });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) => {
      let json = null;
      try {
        json = JSON.parse(stdout);
      } catch {
        // Left as null: the assertion on json then shows the missing output.
      }
      resolve({ code, json, stderr });
    });
  });
}
