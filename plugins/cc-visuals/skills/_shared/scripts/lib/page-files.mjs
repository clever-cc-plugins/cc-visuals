// Finds the files of a website page. The session that opens the page and the check of its source both ask here, so
// they agree on what belongs to the package and say it in the same words.

import { realpathSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isInside, readRegular } from "./assets.mjs";
import { MOST_BYTES, TOO_LARGE } from "./browser.mjs";
import { CSS, HTML, SVG, isOtherEncoding } from "./page-source.mjs";
import { ORIGIN, TYPES, blockedResource } from "./session.mjs";

const SERVED = { ...TYPES, ".svg": SVG, ".html": HTML, ".htm": HTML, ".css": CSS, ".gif": "image/gif", ".avif": "image/avif", ".ico": "image/x-icon" };
const typeOf = (file) => SERVED[extname(file).toLowerCase()];
const isText = (type) => [HTML, SVG, CSS].includes(type);
// Text is sent a second time to be read, with some signs written as up to six.
function read(file) {
  const found = readRegular(file, MOST_BYTES);
  const isLongText = found.data && isText(typeOf(file)) && Buffer.byteLength(JSON.stringify(found.data.toString("utf8"))) > MOST_BYTES;
  return isLongText ? { isTooLarge: true } : found;
}

const refuse = (code, text, detail) => ({ code, severity: "block", page: 1, text, detail });
export const onNetwork = (url) => blockedResource(url, 1, "Nothing is loaded from the network. Put the file into the package.");
export const outsidePackage = (text) => refuse("outside-package", text, "This file is not in the package, so it is missing wherever the package goes. Put it into the package and use an address relative to the page.");

// Only files of `packageDir` are found, and those of `theme`: its `css` for every file named theme.css, and `fonts`,
// which maps addresses to files. The answer has the `address` of the page itself, `nameOf` for the path of a file in
// the package, and `find`. A page that cannot be used is an error.
export function pageFiles({ file, packageDir, theme }) {
  const root = realpathSync(packageDir);
  const given = [resolve(packageDir), resolve(file)];
  if (!typeOf(file)) throw new Error(`${file} is neither a page nor a picture`);
  let start, isIn;
  try {
    start = isInside(...given) ? join(root, relative(...given)) : join(realpathSync(dirname(file)), basename(file));
    isIn = isInside(root, start) && isInside(root, realpathSync(start));
    const { data, isTooLarge } = isIn ? read(start) : {}; // Or the browser would only say that the network failed.
    if (isTooLarge) throw new Error(`it has ${TOO_LARGE}`);
    if (isIn && !data) throw new Error("it is not a file");
  } catch (error) {
    throw new Error(`${file} cannot be read: ${error.message}`);
  }
  if (!isIn) throw new Error(`${file} is outside the package ${packageDir}`);
  // The address holds the whole path: a browser stops at the root of an address, so a way out of the package would not be noticed with a shorter one.
  const address = new URL(pathToFileURL(start).pathname, ORIGIN).href;
  const nameOf = (path) => (isInside(root, path) ? relative(root, path).split(sep).join("/") : path);
  const isTheme = (path) => Boolean(theme) && basename(path) === "theme.css";

  // What belongs to an address: `problems` are findings, and `body` is missing if nothing can be served. Whatever cannot
  // be found or read ends in a finding, because an error here would end the process or let the page wait forever.
  const find = (url) => {
    const font = theme?.fonts.get(url.pathname);
    let name = font ?? url.pathname;
    const problems = [];
    const problem = (...finding) => ({ name, problems: [...problems, refuse(...finding)] });
    try {
      if (font) {
        const { data, isTooLarge } = read(font);
        if (isTooLarge) return problem("file-too-large", font, `This font has ${TOO_LARGE}. Use one with fewer characters in the design system.`);
        return data ? { name, problems, contentType: typeOf(font), body: data } : problem("file-missing", name, "There is no such file.");
      }
      const path = fileURLToPath(`file://${url.pathname}`);
      name = nameOf(path);
      const isIn = isInside(root, path);
      if (!isIn) problems.push(outsidePackage(path));
      if (isTheme(path)) return { name, problems, isTheme: true, contentType: CSS, body: theme.css }; // Also outside, so that the other checks see the page with its colors.
      if (!isIn) return { name, problems };
      let isInPackage;
      try {
        isInPackage = isInside(root, realpathSync(path));
      } catch (error) {
        if (!["ENOENT", "ENOTDIR"].includes(error.code)) throw error;
        return problem("file-missing", name, "There is no such file.");
      }
      if (!isInPackage) return { name, problems: [outsidePackage(name)] };
      const contentType = typeOf(path);
      const { data: body, isTooLarge } = contentType ? read(path) : readRegular(path, 0);
      if (!body && !isTooLarge) return problem("file-missing", name, "There is no such file.");
      if (!contentType) return problem("blocked-resource", name, "Pages can only use HTML, CSS, images and fonts.");
      if (isTooLarge) return problem("file-too-large", name, `This file has ${TOO_LARGE}. Visitors would wait for minutes. Make it much smaller.`);
      if (isText(contentType) && isOtherEncoding(body, contentType)) problems.push(refuse("page-encoding", name, "This file is not UTF-8, declares another encoding, or holds signs that switch to one. Save it as UTF-8 and declare utf-8 or nothing."));
      return { name, problems, contentType, body };
    } catch (error) {
      return problem("file-missing", name, `This file cannot be read: ${error.code ?? error.message}. A percent sign in a file name is written %25.`);
    }
  };
  return { address, nameOf, find };
}
