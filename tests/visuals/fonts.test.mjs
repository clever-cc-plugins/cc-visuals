import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { fetchFont, lookFont } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/fonts.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { themeFiles } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/theme.mjs";
import { copySystem, documentPython, runCli, tempDir } from "./helpers.mjs";

// The suite never uses the network: a test that forgets its stand-in fails here.
globalThis.fetch = async (url) => {
  throw new Error(`the suite asked the network for ${url}`);
};

const BASE = "https://raw.githubusercontent.com/google/fonts/main/";
// The smallest font the command reads: a table directory with `head` alone, then that table up to its revision, then `text` to tell fonts apart.
function sfnt(signature, text, revision) {
  const data = Buffer.alloc(36);
  data.write(signature, 0, "latin1");
  data.writeUInt16BE(1, 4); // Number of tables.
  data.write("head", 12, "latin1");
  data.writeUInt32BE(28, 20); // Offset of the table.
  data.writeUInt32BE(8, 24); // Its length.
  data.writeInt32BE(Math.round(revision * 65536), 32);
  return Buffer.concat([data, Buffer.from(text)]);
}
const ttf = (text, revision = 1) => sfnt("\x00\x01\x00\x00", text, revision);
const otf = (text, revision = 1) => sfnt("OTTO", text, revision);
const sha = (data) => createHash("sha256").update(data).digest("hex");

const block = (filename, style = "normal", weight = 400) => `fonts {\n  name: "X"\n  style: "${style}"\n  weight: ${weight}\n  filename: "${filename}"\n  copyright: "with \\"quotes\\" and } braces"\n}\n`;
const metadata = (name, blocks, rest = "") => `name: "${name}"\nlicense: "OFL"\n${blocks.join("")}subsets: "japanese"\nsubsets: "latin"\nsubsets: "menu"\n${rest}source {\n  files {\n    source_file: "a.ttf"\n  }\n}\n`;
const axis = (tag, min, max) => `axes {\n  tag: "${tag}"\n  min_value: ${min}.0\n  max_value: ${max}.0\n}\n`;

const variable = () => ({
  "ofl/swaytwo/METADATA.pb": metadata("Sway Two", [block("SwayTwo[wdth,wght].ttf"), block("SwayTwo-Italic[wdth,wght].ttf", "italic")], axis("wdth", 62, 100) + axis("wght", 300, 700)),
  "ofl/swaytwo/SwayTwo%5Bwdth%2Cwght%5D.ttf": ttf("upright", 2),
  "ofl/swaytwo/SwayTwo-Italic%5Bwdth%2Cwght%5D.ttf": ttf("italic", 2.001),
  "ofl/swaytwo/OFL.txt": "open font licence",
});
const fixed = (folder = "apache", licence = "LICENSE.txt") => ({
  [`${folder}/stillone/METADATA.pb`]: metadata("Still One", [block("StillOne-Regular.ttf"), block("StillOne-Bold.otf", "normal", 700)]),
  [`${folder}/stillone/StillOne-Regular.ttf`]: ttf("regular"),
  [`${folder}/stillone/StillOne-Bold.otf`]: otf("bold"),
  [`${folder}/stillone/${licence}`]: "another licence",
});

// Every address outside the repository. Noted, because the code under test turns a failing stand-in into a missing network.
const foreign = [];
afterEach(() => assert.deepEqual(foreign.splice(0), []));

// Stands in for the repository: `files` maps paths below BASE to contents or to a function that answers.
function repository(files) {
  const asked = [];
  const get = async (url, init) => {
    asked.push(`${init.method} ${url}`);
    assert.equal(init.redirect, "error");
    assert.ok(init.signal instanceof AbortSignal);
    assert.equal(init.headers?.["accept-encoding"], init.method === "HEAD" ? "identity" : undefined); // Else the size is that of the compressed stream.
    if (!url.startsWith(BASE)) foreign.push(url);
    const file = files[url.slice(BASE.length)];
    if (file === undefined) return new Response("404: Not Found", { status: 404 });
    if (typeof file === "function") return file(url, init);
    return new Response(init.method === "HEAD" ? null : file, { headers: { "content-length": String(Buffer.byteLength(file)) } });
  };
  return { get, asked };
}

const contents = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).sort() : []);

async function refuses(promise, code, detail) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.code, code, error.message);
    if (detail) assert.match(error.message, detail);
    return true;
  });
}

describe("fetching a font", () => {
  test("a variable family: files, weight ranges, licence and origin", async () => {
    const files = variable();
    const { get, asked } = repository(files);
    const out = join(tempDir(), "fonts");
    const result = await fetchFont("  Sway Two ", out, { get });
    const upright = files["ofl/swaytwo/SwayTwo%5Bwdth%2Cwght%5D.ttf"];
    const italic = files["ofl/swaytwo/SwayTwo-Italic%5Bwdth%2Cwght%5D.ttf"];
    assert.deepEqual(result, {
      family: "Sway Two",
      files: [
        { file: "swaytwo/SwayTwo[wdth,wght].ttf", weight: "300 700", style: "normal", version: "2.000", sha256: sha(upright) },
        { file: "swaytwo/SwayTwo-Italic[wdth,wght].ttf", weight: "300 700", style: "italic", version: "2.001", sha256: sha(italic) },
      ],
      license: "OFL-1.1",
      licenseFile: "swaytwo/OFL.txt",
      subsets: ["japanese", "latin"],
      source: `${BASE}ofl/swaytwo/`,
      bytes: upright.length + italic.length,
    });
    assert.ok(readFileSync(join(out, result.files[0].file)).equals(upright));
    assert.equal(readFileSync(join(out, result.licenseFile), "utf8"), "open font licence");
    assert.deepEqual(contents(out), ["swaytwo", "swaytwo/OFL.txt", "swaytwo/SwayTwo-Italic[wdth,wght].ttf", "swaytwo/SwayTwo[wdth,wght].ttf"]);
    assert.deepEqual(asked, [
      `GET ${BASE}ofl/swaytwo/METADATA.pb`,
      `GET ${BASE}ofl/swaytwo/SwayTwo%5Bwdth%2Cwght%5D.ttf`,
      `GET ${BASE}ofl/swaytwo/SwayTwo-Italic%5Bwdth%2Cwght%5D.ttf`,
      `GET ${BASE}ofl/swaytwo/OFL.txt`,
    ]);
  });

  for (const [folder, licence, id] of [
    ["apache", "LICENSE.txt", "Apache-2.0"],
    ["ufl", "UFL.txt", "Ubuntu-font-1.0"],
  ])
    test(`a static family under ${folder}/`, async () => {
      const { get, asked } = repository(fixed(folder, licence));
      const out = tempDir();
      const result = await fetchFont("Still One", out, { get });
      assert.deepEqual(
        result.files.map(({ file, weight, style }) => [file, weight, style]),
        [
          ["stillone/StillOne-Regular.ttf", "400", "normal"],
          ["stillone/StillOne-Bold.otf", "700", "normal"],
        ],
      );
      assert.equal(result.license, id);
      assert.equal(result.licenseFile, `stillone/${licence}`);
      assert.equal(result.source, `${BASE}${folder}/stillone/`);
      const before = ["ofl", "apache", "ufl"].slice(0, ["ofl", "apache", "ufl"].indexOf(folder) + 1);
      assert.deepEqual(asked.slice(0, before.length), before.map((f) => `GET ${BASE}${f}/stillone/METADATA.pb`));
    });

  test("only a name of letters, digits and spaces is asked for", async () => {
    for (const name of ["", "  ", "../other", "a/b", "a.b", "name?x=1", "name#", "%2e%2e", "Ünlaut", "a\nb", "@evil.example"]) {
      const { get, asked } = repository({});
      await refuses(fetchFont(name, tempDir(), { get }), "font-name");
      await refuses(lookFont(name, { get }), "font-name");
      assert.deepEqual(asked, [], JSON.stringify(name));
    }
  });

  test("404 in all three folders is an unknown family", async () => {
    const { get, asked } = repository({});
    await refuses(fetchFont("No Such", tempDir(), { get }), "font-unknown");
    assert.deepEqual(asked, ["ofl", "apache", "ufl"].map((f) => `GET ${BASE}${f}/nosuch/METADATA.pb`));
  });

  const failures = {
    "no network": [() => Promise.reject(new TypeError("fetch failed", { cause: new Error("getaddrinfo ENOTFOUND host") })), /ENOTFOUND/],
    "a refused connection": [() => Promise.reject(new TypeError("fetch failed", { cause: Object.assign(new AggregateError([]), { code: "ECONNREFUSED" }) })), /ECONNREFUSED/],
    "status 403": [() => new Response("no", { status: 403 }), /403/],
    "status 204": [() => new Response(null, { status: 204 }), /answered 204\./],
    "status 500": [() => new Response("no", { status: 500 }), /500/],
    "a redirect": [() => Promise.reject(new TypeError("fetch failed", { cause: new Error("unexpected redirect") })), /redirect/],
    "no answer in time": [() => Promise.reject(new DOMException("aborted", "TimeoutError")), /120 seconds/],
    "a body that breaks off": [() => new Response(new ReadableStream({ pull: (c) => c.error(new Error("socket closed")) })), /socket closed/],
  };
  for (const [label, [answer, detail]] of Object.entries(failures))
    test(`${label} is a missing network, not an unknown family`, async () => {
      const { get, asked } = repository({ "ofl/swaytwo/METADATA.pb": answer });
      await refuses(fetchFont("Sway Two", tempDir(), { get }), "network-missing", detail);
      assert.equal(asked.length, 1);
    });

  test("a font over the size limit is not stored", async () => {
    const endless = () => new Response(new ReadableStream({ pull: (c) => c.enqueue(new Uint8Array(8 * 1024 * 1024)) }));
    const { get } = repository({ ...variable(), "ofl/swaytwo/SwayTwo%5Bwdth%2Cwght%5D.ttf": endless });
    const out = join(tempDir(), "fonts");
    await refuses(fetchFont("Sway Two", out, { get }), "network-missing", /limit of 100 MB/);
    assert.equal(existsSync(out), false);
  });

  test("a failure on the last file leaves nothing behind", async () => {
    for (const answer of [() => new Response("no", { status: 500 }), undefined]) {
      const { get } = repository({ ...variable(), "ofl/swaytwo/OFL.txt": answer });
      const out = join(tempDir(), "fonts");
      await refuses(fetchFont("Sway Two", out, { get }), "network-missing", answer ? /OFL\.txt/ : /OFL\.txt could not be fetched: the repository answered 404 for a file of this family\. Try again later, or put/);
      assert.equal(existsSync(out), false);
    }
  });

  test("what is not a TrueType or OpenType font is refused", async () => {
    const { get } = repository({ ...variable(), "ofl/swaytwo/SwayTwo-Italic%5Bwdth%2Cwght%5D.ttf": "<html>not a font</html>" });
    const out = join(tempDir(), "fonts");
    await refuses(fetchFont("Sway Two", out, { get }), "font-damaged", /SwayTwo-Italic/);
    assert.equal(existsSync(out), false);
  });

  test("a font without a readable head table is refused and nothing is stored", async () => {
    const changed = (change) => {
      const data = ttf("italic");
      change(data);
      return data;
    };
    const bad = {
      "nothing behind the signature": ttf("").subarray(0, 4),
      "a directory that breaks off": ttf("").subarray(0, 20),
      "more tables than there is room for": changed((data) => data.writeUInt16BE(500, 4)).fill("x", 12, 16),
      "no head table": changed((data) => data.write("name", 12, "latin1")),
      "another table behind the end": Buffer.concat([ttf("italic").subarray(0, 4), Buffer.from([0, 2]), ttf("italic").subarray(6, 28), Buffer.from("glyf\0\0\0\0\0\0\x10\0\0\0\0\x10", "latin1"), Buffer.alloc(8)]),
      "a head table behind the end": changed((data) => data.writeUInt32BE(100000, 20)),
      "a head table that breaks off": ttf("").subarray(0, 32),
    };
    for (const [label, data] of Object.entries(bad)) {
      const { get } = repository({ ...variable(), "ofl/swaytwo/SwayTwo-Italic%5Bwdth%2Cwght%5D.ttf": data });
      const out = join(tempDir(), "fonts");
      await refuses(fetchFont("Sway Two", out, { get }), "font-damaged", /SwayTwo-Italic/);
      assert.equal(existsSync(out), false, label);
    }
  });

  test("metadata that cannot be trusted is refused before any further request", async () => {
    const bad = ["../x.ttf", "a/b.ttf", "..\\\\x.ttf", "..ttf", "OFL.txt", "x.woff2", "a?b.ttf"].map((name) => metadata("Sway Two", [block("Fine.ttf"), block(name)]));
    for (const axes of [axis("wght", 300, 700).replace(/ *max_value.*\n/, ""), axis("wght", 300, 700).replace("300.0", "thin")]) bad.push(metadata("Sway Two", [block("X[wght].ttf")], axes));
    bad.push(metadata("Sway Two", []), metadata("Sway Two", [block("Fine.ttf", "oblique")]), "nonsense");
    const two = [block("Fine.ttf"), block("Other.ttf")];
    bad.push(
      metadata("Sway Two", two).replace(/\}\nsubsets/, "subsets"), // A block that is not closed.
      `${metadata("Sway Two", two)}}`,
      metadata("Sway Two", two, 'name: "Twice"\n'),
      metadata("Sway Two", [two[0].replace("weight: 400", "weight: 400\n  weight: 700")]),
      metadata("Sway Two", two, "subsets {}\n"),
      metadata("Sway Two", [block("X[wght].ttf")], axis("wght", 300, 700).replace('tag: "wght"', "tag: wght wght")),
      metadata("Sway Two", [block("Fine.ttf"), block("fine.ttf")]),
    );
    // Only complete numbers, in order, from 1 to 1000.
    const range = (min, max) => metadata("Sway Two", [block("X[wght].ttf")], `axes {\n  tag: "wght"\n  min_value: ${min}\n  max_value: ${max}\n}\n`);
    bad.push(range("300abc", 700), range(300, "7e"), range('""', 700), range("0x12c", 700), range(700, 300), range(0, 700), range(300, 1001), range(-100, 700));
    bad.push(metadata("Sway Two", [block(`${"[".repeat(97)}.ttf`), block(`${"a".repeat(101)}.ttf`)]));
    bad.push(metadata("Sway Two", Array.from({ length: 41 }, (_, i) => block(`F${i}.ttf`))));
    for (const text of bad) {
      const { get, asked } = repository({ "ofl/swaytwo/METADATA.pb": text });
      await refuses(fetchFont("Sway Two", tempDir(), { get }), "font-damaged");
      assert.equal(asked.length, 1, text);
    }
  });

  // Two fonts, A at 400 and B at 700, written in ways that are all valid. Each must give the same.
  const A = 'filename: "A.ttf"\n  style: "normal"\n  weight: 400';
  const B = 'filename: "B.ttf"\n  style: "normal"\n  weight: 700';
  const head = 'name: "Sway Two"\n';
  const usual = [["A.ttf", "400"], ["B.ttf", "700"]];
  const variableWeight = [["A[wght].ttf", "300 700"]];
  const one = 'fonts {\n  filename: "A[wght].ttf"\n  style: "normal"\n  weight: 400\n}\n';
  const wght = 'tag: "wght"\n  min_value: 300.0\n  max_value: 700.0';
  const ways = {
    "an indented block": [`${head}fonts {\n  ${A}\n}\n  fonts {\n  ${B}\n  }\n`, usual],
    "a block behind the closing brace": [`${head}fonts {\n  ${A}\n} fonts {\n  ${B}\n}\n`, usual],
    "a comma between blocks": [`${head}fonts {\n  ${A}\n}, fonts {\n  ${B}\n}\n`, usual],
    "a block behind a field": [`${head}fonts {\n  ${A}\n}\nsubsets: "latin" fonts {\n  ${B}\n}\n`, usual],
    "braces without a space": [`${head}fonts{ ${A} }\nfonts { \n  ${B}\n}\n`, usual],
    "comments and tabs": [`${head}fonts # one\n{ # two\n  ${A}  # three\n}\nfonts\t{\n  ${B}\n}\n`, usual],
    "a colon or angle brackets": [`${head}fonts: {\n  ${A}\n}\nfonts <\n  ${B}\n>\n`, usual],
    "fields without indentation": [`fonts {\nname: "Wrong"\n${A}\n}\nfonts {\n${B}\n}\n${head}`, usual],
    "a name in another block first": [`source {\nname: "Wrong"\n}\n${head}fonts {\n  ${A}\n}\nfonts {\n  ${B}\n}\n`, usual],
    "a block inside a font": [`${head}fonts {\nextra {\nfilename: "C.ttf"\nweight: 900\n}\n  ${A}\n}\nfonts {\n  ${B}\n}\n`, usual],
    "single quotes": [`name: 'Sway Two'\nfonts {\n  filename: 'A.ttf'\n  style: 'normal'\n  weight: 400\n}\nfonts {\n  ${B}\n}\n`, usual],
    "an indented axes block": [`${head}${one}  axes {\n  ${wght}\n  }\n`, variableWeight],
    "axes behind a closing brace": [`${head}${one.trimEnd()} axes {\n  ${wght}\n}\n`, variableWeight],
    "a tag in single quotes": [`${head}${one}axes: {\n  ${wght.replace('"wght"', "'wght'")}\n}\n`, variableWeight],
    "axes of another block": [`${head}${one}other { axes { tag: "wght" min_value: 1 max_value: 2 } }\naxes { ${wght} }\n`, variableWeight],
    "escapes in the name": [`${head.replace("Sway Two", String.raw`Z\303\274rich \"Two\"\n`)}fonts {\n  ${A}\n}\nfonts {\n  ${B}\n}\n`, usual, 'Zürich "Two"\n'],
  };
  for (const [label, [text, expected, family = "Sway Two"]] of Object.entries(ways))
    test(`metadata with ${label}`, async () => {
      const fonts = Object.fromEntries(expected.map(([name]) => [`ofl/swaytwo/${encodeURIComponent(name)}`, ttf(name)]));
      const { get } = repository({ ...fonts, "ofl/swaytwo/METADATA.pb": text, "ofl/swaytwo/OFL.txt": "licence" });
      const result = await fetchFont("Sway Two", tempDir(), { get });
      assert.equal(result.family, family);
      assert.deepEqual(result.files.map(({ file, weight }) => [file.slice("swaytwo/".length), weight]), expected);
    });

  test("metadata that cannot be read is named with its line", async () => {
    const { get } = repository({ "ofl/swaytwo/METADATA.pb": 'name: "Sway Two"\nfonts {\n  weight 400\n}\n' });
    await refuses(fetchFont("Sway Two", tempDir(), { get }), "font-damaged", /METADATA\.pb cannot be read, line 3: /);
  });

  test("metadata has a size limit of its own", async () => {
    const files = variable();
    files["ofl/swaytwo/METADATA.pb"] += "#".repeat(1024 * 1024);
    const { get, asked } = repository(files);
    await refuses(fetchFont("Sway Two", tempDir(), { get }), "network-missing", /METADATA\.pb.*limit of 1 MB/);
    assert.equal(asked.length, 1);
  });

  test("an empty licence file is refused", async () => {
    const { get } = repository({ ...variable(), "ofl/swaytwo/OFL.txt": "" });
    const out = join(tempDir(), "fonts");
    await refuses(fetchFont("Sway Two", out, { get }), "font-damaged", /OFL\.txt is empty/);
    assert.equal(existsSync(out), false);
  });

  test("a second run is fine, another content in the way writes nothing", async () => {
    const out = tempDir();
    const { get } = repository(variable());
    const first = await fetchFont("Sway Two", out, { get });
    assert.deepEqual(await fetchFont("Sway Two", out, { get }), first);
    for (const name of [first.licenseFile, first.files[1].file]) {
      const target = tempDir();
      mkdirSync(join(target, "swaytwo"));
      writeFileSync(join(target, name), "mine");
      await refuses(fetchFont("Sway Two", target, { get }), "font-exists", /already/);
      assert.deepEqual(contents(target), ["swaytwo", name]);
      assert.equal(readFileSync(join(target, name), "utf8"), "mine");
    }
  });

  test("a link in the place of a file or of the folder is neither followed nor replaced", async () => {
    const { get } = repository(variable());
    const elsewhere = tempDir();
    writeFileSync(join(elsewhere, "same"), "open font licence");
    for (const destination of [join(elsewhere, "same"), join(elsewhere, "missing")]) {
      const out = tempDir();
      mkdirSync(join(out, "swaytwo"));
      symlinkSync(destination, join(out, "swaytwo/OFL.txt"));
      await refuses(fetchFont("Sway Two", out, { get }), "font-exists");
      assert.equal(readlinkSync(join(out, "swaytwo/OFL.txt")), destination);
      assert.deepEqual(contents(out), ["swaytwo", "swaytwo/OFL.txt"]);
    }
    const out = tempDir();
    symlinkSync(elsewhere, join(out, "swaytwo"));
    await refuses(fetchFont("Sway Two", out, { get }), "font-exists");
    assert.ok(lstatSync(join(out, "swaytwo")).isSymbolicLink());
    assert.deepEqual(contents(elsewhere), ["same"]);
  });

  test("looking names sizes and weights and stores nothing", async () => {
    const files = variable();
    const { get, asked } = repository(files);
    const result = await lookFont("Sway Two", { get });
    const sizes = [files["ofl/swaytwo/SwayTwo%5Bwdth%2Cwght%5D.ttf"].length, files["ofl/swaytwo/SwayTwo-Italic%5Bwdth%2Cwght%5D.ttf"].length];
    assert.deepEqual(result, {
      family: "Sway Two",
      files: [
        { file: "swaytwo/SwayTwo[wdth,wght].ttf", weight: "300 700", style: "normal", bytes: sizes[0] },
        { file: "swaytwo/SwayTwo-Italic[wdth,wght].ttf", weight: "300 700", style: "italic", bytes: sizes[1] },
      ],
      license: "OFL-1.1",
      subsets: ["japanese", "latin"],
      source: `${BASE}ofl/swaytwo/`,
      bytes: sizes[0] + sizes[1],
    });
    assert.deepEqual(asked.map((line) => line.split(" ")[0]), ["GET", "HEAD", "HEAD"]);
  });

  test("two families in one folder each keep their licence in the theme", async () => {
    const source = copySystem("ferry");
    const dir = join(source.project, "design-system");
    const real = join(tempDir(), "real.ttf");
    const revision = await documentPython("from fontTools.ttLib import TTFont\nfont = TTFont(job[0], recalcTimestamp=False)\nfont.flavor = None\nfont.save(job[1])\nanswer = '%.3f' % font['head'].fontRevision", [join(dir, "fonts/bitter-latin-400-normal.woff2"), real]);
    const font = readFileSync(real);
    const out = join(dir, "open");
    const first = repository({ ...variable(), "ofl/swaytwo/SwayTwo%5Bwdth%2Cwght%5D.ttf": font, "ofl/swaytwo/SwayTwo-Italic%5Bwdth%2Cwght%5D.ttf": font });
    const second = repository({ ...fixed("ofl", "OFL.txt"), "ofl/stillone/StillOne-Regular.ttf": font, "ofl/stillone/StillOne-Bold.otf": Buffer.concat([Buffer.from("OTTO"), font.subarray(4)]) });
    const fetched = [await fetchFont("Sway Two", out, { get: first.get }), await fetchFont("Still One", out, { get: second.get })];
    assert.deepEqual(fetched[0].files.map((file) => file.version), [revision, revision]);
    const json = JSON.parse(readFileSync(source.file, "utf8"));
    for (const { family, license, files } of fetched) json.fonts.push({ family, license, file: `open/${files[0].file}`, weight: files[0].weight, style: files[0].style });
    writeFileSync(source.file, JSON.stringify(json));
    const { system, errors } = await loadSystem(source.file, source.project);
    assert.ok(system, JSON.stringify(errors));
    const made = await themeFiles(system);
    assert.deepEqual(made.errors, []);
    assert.deepEqual(made.findings.filter((f) => f.code === "font-without-licence"), []);
    const licences = [...made.files].filter(([name]) => /OFL/.test(name)).map(([, data]) => data.toString()).sort();
    assert.deepEqual(licences, ["another licence", "open font licence"]);
  });
});

describe("the font command", () => {
  // The command runs in a process of its own, so the stand-in is loaded into that one.
  function standIn(files, offline = false) {
    const file = join(tempDir(), "stand-in.mjs");
    const table = Object.fromEntries(Object.entries(files).map(([path, data]) => [BASE + path, Buffer.from(data).toString("base64")]));
    writeFileSync(file, `const files = ${JSON.stringify(table)};
globalThis.fetch = async (url, init) => {
  if (${offline}) throw new TypeError("fetch failed", { cause: new Error("offline") });
  if (!Object.hasOwn(files, url)) return new Response(null, { status: 404 });
  const data = Buffer.from(files[url], "base64");
  return new Response(init.method === "HEAD" ? null : data, { headers: { "content-length": String(data.length) } });
};`);
    return { env: { NODE_OPTIONS: `--import ${pathToFileURL(file)}` } };
  }

  test("fetches, looks and names what went wrong", async () => {
    const stand = standIn(variable());
    const out = join(tempDir(), "fonts");

    const looked = await runCli(["font", "Sway Two", "--look"], stand);
    assert.equal(looked.code, 0, looked.stderr);
    assert.deepEqual(looked.json.findings, []);
    assert.equal(looked.json.bytes, ttf("upright").length + ttf("italic").length);
    assert.equal((await runCli(["font", "Sway Two", "--look", "--out", out], stand)).code, 0);
    assert.equal(existsSync(out), false);

    const fetched = await runCli(["font", "Sway Two", "--out", out], stand);
    assert.equal(fetched.code, 0, fetched.stderr);
    assert.equal(fetched.json.licenseFile, "swaytwo/OFL.txt");
    assert.ok(existsSync(join(out, fetched.json.files[0].file)));

    writeFileSync(join(out, fetched.json.licenseFile), "mine");
    const taken = await runCli(["font", "Sway Two", "--out", out], stand);
    assert.equal(taken.code, 1);
    assert.deepEqual(taken.json.findings.map(({ code, severity, text }) => [code, severity, text]), [["font-exists", "block", join(out, "swaytwo/OFL.txt")]]);

    const unknown = await runCli(["font", "No Such", "--out", out], stand);
    assert.equal(unknown.code, 1);
    assert.deepEqual(unknown.json.findings.map(({ code, text }) => [code, text]), [["font-unknown", "No Such"]]);

    const offline = await runCli(["font", "Sway Two", "--out", out], standIn({}, true));
    assert.equal(offline.code, 2);
    assert.equal(offline.json.findings[0].code, "network-missing");
    assert.match(offline.json.findings[0].detail, /offline/);
  });

  test("an --out that cannot be written to is refused before anything is asked", async (t) => {
    const stand = standIn({}, true); // Any request would end as network-missing.
    const dir = tempDir();
    writeFileSync(join(dir, "file"), "x");
    symlinkSync(join(dir, "nowhere"), join(dir, "dangling"));
    mkdirSync(join(dir, "closed"), { mode: 0o500 });
    const cases = [["file", "file"], ["file/below", "file"], ["dangling", "dangling"], ["dangling/below", "dangling"]];
    if (process.getuid?.() === 0 || process.platform === "win32") t.diagnostic("read-only folders are not checked here");
    else cases.push(["closed", "closed"], ["closed/below", "closed"]);
    for (const [out, named] of cases) {
      const { code, stderr, json } = await runCli(["font", "Sway Two", "--out", join(dir, out)], stand);
      assert.equal(code, 2, out);
      assert.equal(json, null, out);
      assert.ok(stderr.startsWith(`${join(dir, named)} `), stderr);
    }
  });

  test("an unquoted name is named as the mistake", async () => {
    const { code, stderr } = await runCli(["font", "Sway", "Two", "--look"], standIn({}));
    assert.equal(code, 2);
    assert.match(stderr, /quotes: font "Sway Two"/);
    assert.match(stderr, /font "<family>" --out <dir>/);
  });

  test("wrong usage", async () => {
    const stand = standIn({});
    const file = join(tempDir(), "file");
    copyFileSync(import.meta.filename, file);
    for (const args of [["font"], ["font", "Sway Two"], ["font", "../x", "--look"], ["font", "../x", "--out", tempDir()], ["font", "Sway Two", "--out", file]]) {
      const { code, stderr } = await runCli(args, stand);
      assert.equal(code, 2, args.join(" "));
      assert.match(stderr, /Usage:/);
    }
  });
});
