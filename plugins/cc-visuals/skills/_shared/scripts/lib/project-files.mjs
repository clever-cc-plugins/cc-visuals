// Lists the text files of a project that can hold colors and fonts. Nothing outside the project is listed, and no link is
// followed.

import { execFileSync } from "node:child_process";
import { lstatSync, readdirSync, realpathSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { realPlace } from "./page-approval.mjs";

const SEARCHED = new Set([".html", ".htm", ".css", ".scss", ".sass", ".less", ".svg", ".md", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".vue", ".svelte", ".astro", ".py", ".rb", ".php", ".json", ".jsonc", ".yaml", ".yml", ".toml", ".xml"]);
const PACKAGES = new Set(["node_modules", ".git", ".venv"]); // Left out even if Git does not ignore them.
const USUAL = new Set([...PACKAGES, "dist", "build", "vendor"]); // What a project without Git has to leave out.
const MOST_FILES = 20_000;

// What Git knows or would take in, as paths from `root`. Nothing if there is no Git. Variables such as GIT_DIR, which a
// hook sets, would lead to another repository.
function askGit(root) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
  try {
    const answer = execFileSync("git", ["-c", "core.fsmonitor=false", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, env, encoding: "utf8", maxBuffer: 2 ** 29, stdio: ["ignore", "pipe", "ignore"] });
    return [...new Set(answer.split("\0").filter(Boolean))].filter((file) => !file.split("/").some((step) => PACKAGES.has(step)));
  } catch {
    return [];
  }
}

function walk(root, skipped) {
  const found = [];
  const open = [""];
  while (open.length) {
    const folder = open.pop();
    try {
      for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
        const file = folder ? `${folder}/${entry.name}` : entry.name;
        if (!entry.isDirectory()) found.push(file);
        else if (!USUAL.has(entry.name)) open.push(file);
      }
    } catch {
      skipped.push({ file: folder || ".", why: "this folder cannot be opened" });
    }
  }
  return found;
}

// `only` are files or folders, named from `root`, and without them everything is listed. `skip` are real paths. The answer
// has `files`, sorted paths from `root` with "/", and `skipped`, a list of { file, why }.
export function listFiles(root, { only = [], skip = [] } = {}) {
  const top = realpathSync(root);
  const skipped = [];
  const known = askGit(top);
  const all = known.length ? known : walk(top, skipped); // Git also knows nothing where a repository around the project ignores it.

  const shown = (path) => relative(top, path).split(sep).join("/") || ".";
  const left = new Set(skip.map(shown));
  const wanted = new Map(only.map((path) => [shown(realPlace(resolve(top, path))), { path, isEmpty: true }]));
  // A file and all folders that it lies in.
  const placesOf = (file) => {
    const steps = file.split("/");
    return [".", ...steps.map((_, i) => steps.slice(0, i + 1).join("/"))];
  };
  const straight = new Map(); // Folder -> whether no link leads to it.
  const isStraight = (folder) => {
    if (!straight.has(folder)) straight.set(folder, realpathSync(folder) === folder);
    return straight.get(folder);
  };
  // A submodule or another repository inside ends with "/" or is a folder. Git may also name files that are gone.
  const isFile = (file) => {
    const path = join(top, file);
    let info;
    try {
      info = lstatSync(path);
    } catch (error) {
      if (!["ENOENT", "ENOTDIR"].includes(error.code)) skipped.push({ file, why: `it cannot be opened: ${error.message}` });
      return false;
    }
    const why = info.isSymbolicLink() || !isStraight(dirname(path)) ? "links are not followed" : info.isDirectory() ? "this is a repository of its own; search it as a project" : undefined;
    if (why) skipped.push({ file: file.replace(/\/$/, ""), why });
    return !why && info.isFile() && SEARCHED.has(extname(file).toLowerCase());
  };

  const files = [];
  for (const file of all.sort()) {
    const places = placesOf(file.replace(/\/$/, ""));
    if (places.some((place) => left.has(place))) continue;
    const asked = places.flatMap((place) => wanted.get(place) ?? []);
    if ((only.length && !asked.length) || !isFile(file)) continue;
    for (const entry of asked) entry.isEmpty = false;
    files.push(file);
  }
  for (const { path, isEmpty } of wanted.values()) if (isEmpty) skipped.push({ file: path, why: "nothing to search was found here: it is missing, ignored by Git, left out, outside the project, or holds no text files of the kinds that are searched" });
  if (files.length > MOST_FILES) skipped.push({ file: `${files.length - MOST_FILES} more files, from ${files[MOST_FILES]}`, why: `no more than ${MOST_FILES.toLocaleString("en")} files are searched; narrow the search to folders` });
  return { files: files.slice(0, MOST_FILES), skipped };
}
