import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadKit } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/kit.mjs";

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

export const kitNames = ["harbor", "orchard"];
export const projectDir = (name) => fileURLToPath(new URL(`fixtures/kits/${name}`, import.meta.url));
export const kitDir = (name) => join(projectDir(name), "kit");

// A copy of a fixture project that a test may change.
export function copyProject(name, folder = "project") {
  const project = join(tempDir(), folder);
  cpSync(projectDir(name), project, { recursive: true });
  return { project, kit: join(project, "kit") };
}

export function brokenKit(name, mutate, files = {}) {
  const { project, kit } = copyProject(name);
  const file = join(kit, "kit.json");
  const json = JSON.parse(readFileSync(file, "utf8"));
  mutate(json);
  writeFileSync(file, JSON.stringify(json));
  for (const [path, change] of Object.entries(files)) writeFileSync(join(kit, path), change(readFileSync(join(kit, path), "utf8")));
  return loadKit(kit, project);
}
