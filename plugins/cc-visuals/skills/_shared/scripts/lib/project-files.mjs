// Lists the text files of a project that can hold colors and fonts. Nothing outside the project is listed, and no link is
// followed.

import { spawnSync } from "node:child_process";
import { lstatSync, readdirSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { realPlace } from "./page-approval.mjs";

const SEARCHED = new Set([".html", ".htm", ".css", ".scss", ".sass", ".less", ".svg", ".md", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".vue", ".svelte", ".astro", ".py", ".rb", ".php", ".json", ".jsonc", ".yaml", ".yml", ".toml", ".xml"]);
const PACKAGES = new Set(["node_modules", ".venv"]); // Left out even if Git does not ignore them.
const USUAL = new Set([...PACKAGES, "dist", "build", "vendor"]); // What a project without Git has to leave out.
const MOST_FILES = 20_000;
const LEFT_OUT = "this folder holds packages or what a build has made; to search it, name it";
const LOCKED = "this folder cannot be opened";

// Runs Git in `root`. Variables such as GIT_DIR, which a hook sets, would lead to another repository.
function git(root, ...args) {
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_"))), LC_ALL: "C" };
  const { status, stdout, stderr } = spawnSync("git", ["-c", "core.fsmonitor=false", ...args], { cwd: root, env, encoding: "utf8", maxBuffer: 2 ** 29 });
  return status === 0 ? { stdout, stderr, names: [...new Set(stdout.split("\0").filter(Boolean))] } : null;
}

// What Git knows or would take in, as paths from `root`, and what it leaves out as `passed`, a list of { file, why }. Nothing
// if there is no Git, or if Git knows no file here, as where a repository around the project ignores it.
export function askGit(root) {
  const listed = git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard");
  if (!listed?.names.length) return null;
  const passed = [];
  const packages = new Set();
  const files = listed.names.filter((file) => {
    const steps = file.split("/");
    const i = steps.findIndex((step) => PACKAGES.has(step));
    if (i >= 0) packages.add(steps.slice(0, i + 1).join("/"));
    return i < 0;
  });
  for (const file of packages) passed.push({ file, why: LEFT_OUT });
  const ignored = git(root, "ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--directory")?.names ?? [];
  for (const file of ignored) passed.push({ file: file.replace(/\/$/, ""), why: file.endsWith("/") ? "Git ignores this folder; to search it, name it" : "Git ignores it", isSingle: !file.endsWith("/") });
  const closed = [...listed.stderr.matchAll(/^warning: could not open directory '(.*?)\/?': /gm)].map(([, folder]) => folder);
  if (closed.length) {
    const prefix = git(root, "rev-parse", "--show-prefix")?.stdout.replace(/\n$/, "") ?? ""; // Git names these from the top of the repository.
    for (const folder of closed) passed.push({ file: folder.startsWith(prefix) ? folder.slice(prefix.length) : folder, why: LOCKED });
  }
  return { files, passed };
}

// All files from `start`, a file or folder, except for the usual folders below it.
function walk(root, start, passed) {
  const found = [];
  const open = [start];
  while (open.length) {
    const folder = open.pop();
    try {
      for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
        const file = folder ? `${folder}/${entry.name}` : entry.name;
        if (!entry.isDirectory()) found.push(file);
        else if (USUAL.has(entry.name)) passed.push({ file, why: LEFT_OUT });
        else if (entry.name !== ".git") open.push(file);
      }
    } catch (error) {
      if (error.code === "ENOTDIR") found.push(folder);
      else if (error.code !== "ENOENT" || folder.includes("\ufffd")) passed.push({ file: folder || ".", why: LOCKED });
    }
  }
  return found;
}

const isSearched = (file) => SEARCHED.has(extname(file).toLowerCase());

// `only` are files or folders, named from `root`, and without them everything is listed. A folder that is left out otherwise
// is searched if `only` names it. `skip` are real paths, and `most` is the highest number of files. The answer
// has `files`, sorted paths from `root` with "/", and `skipped`, a list of { file, why }. `known` is the answer of askGit for
// the real path of `root`, for whoever lists more than once.
export function listFiles(root, { only = [], skip = [], most = MOST_FILES, known = askGit(realpathSync(root)) } = {}) {
  const top = realpathSync(root);
  const shown = (path) => relative(top, path).split(sep).join("/") || ".";
  const left = new Set(skip.map(shown));
  const wanted = new Map(only.map((path) => [shown(realPlace(resolve(top, path))), { path, isEmpty: true }]));
  // A file and all folders that it lies in.
  const placesOf = (file) => {
    const steps = file.split("/");
    return [".", ...steps.map((_, i) => steps.slice(0, i + 1).join("/"))];
  };
  // Whether the user wants to know about a place. What was asked for then has an answer.
  const isMeant = (file) => {
    const places = placesOf(file);
    const asked = places.flatMap((place) => wanted.get(place) ?? []);
    if (places.some((place) => left.has(place)) || (only.length && !asked.length)) return false;
    for (const entry of asked) entry.isEmpty = false;
    return true;
  };

  const passed = [];
  const all = new Set(known?.files ?? (only.length ? [] : walk(top, "", passed)));
  const reached = new Set([...all].flatMap((file) => placesOf(file.replace(/\/$/, ""))));
  const walked = [...wanted.keys()].filter((place) => !reached.has(place) && place !== ".." && !place.startsWith("../") && !isAbsolute(place));
  for (const place of walked) for (const file of walk(top, place === "." ? "" : place, passed)) all.add(file);

  // Git also names the folders in an ignored one, and those that were searched now because the user named them.
  const ignored = known?.passed ?? [];
  const covered = new Set([...walked, ...ignored.filter(({ isSingle }) => !isSingle).map(({ file }) => file)]);
  passed.push(...ignored.filter(({ file }) => !walked.includes(file) && !placesOf(file).slice(0, -1).some((place) => covered.has(place))));

  const skipped = [];
  const real = new Map(); // Folder -> its real path, which is another one if a link leads to it.
  const realOf = (folder) => {
    if (!real.has(folder)) real.set(folder, realpathSync(folder));
    return real.get(folder);
  };
  const leadsToFile = (link) => {
    try {
      return statSync(link).isFile();
    } catch {
      return false; // Nobody knows what it is, so it is named.
    }
  };
  // A submodule or another repository inside ends with "/" or is a folder. Git may also name files that are gone.
  const isFile = (file) => {
    const path = join(top, file);
    let [info, folder] = [];
    try {
      info = lstatSync(path);
      folder = realOf(dirname(path)); // It can be gone by now.
    } catch (error) {
      const why = !["ENOENT", "ENOTDIR"].includes(error.code) ? `it cannot be opened: ${error.message}` : file.includes("\ufffd") && isSearched(file) ? "its name is not in UTF-8; rename it" : undefined;
      if (why) skipped.push({ file, why });
      return false;
    }
    const isLink = info.isSymbolicLink() || folder !== dirname(path);
    if (isLink && !isSearched(file) && leadsToFile(path)) return false; // A picture would not be searched either.
    const why = isLink ? "links are not followed" : info.isDirectory() ? "this is a repository of its own; search it as a project" : undefined;
    if (why) skipped.push({ file, why });
    return !why && info.isFile() && isSearched(file);
  };
  const files = [...all].map((file) => file.replace(/\/$/, "")).sort().filter((file) => {
    const before = [...wanted.values()].filter(({ isEmpty }) => isEmpty);
    const count = skipped.length;
    if (!isMeant(file)) return false;
    const isListed = isFile(file);
    if (!isListed && skipped.length === count) for (const entry of before) entry.isEmpty = true; // A picture is no answer.
    return isListed;
  });

  const singles = [];
  for (const { file, why, isSingle } of passed) {
    if (!isMeant(file)) continue;
    if (!isSingle) skipped.push({ file, why });
    else if (isSearched(file)) singles.push(file);
  }
  if (singles.length) skipped.push({ file: `${singles[0]}${singles.length > 1 ? ` and ${singles.length - 1} more file${singles.length > 2 ? "s" : ""}` : ""}`, why: "Git ignores this" });
  skipped.sort((a, b) => (a.file < b.file ? -1 : 1));
  for (const { path, isEmpty } of wanted.values()) if (isEmpty) skipped.push({ file: path, why: "nothing to search was found here: it is missing, left out, outside the project, or holds no text files of the kinds that are searched" });
  if (files.length > most) skipped.push({ file: `${files.length - most} more files, from ${files[most]}`, why: `no more than ${most.toLocaleString("en")} files are searched; narrow the search to folders` });
  return { files: files.slice(0, most), skipped };
}
