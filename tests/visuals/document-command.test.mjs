import assert from "node:assert/strict";
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { describe, test } from "node:test";
import { changeKit, copyProject, documentPython, pdfInfo, pluginRoot, pngSize, runCli, tempDir } from "./helpers.mjs";

const text = (body = "Text.", title = "T") => `---\ntitle: ${title}\nlang: en\ndocument:\n  template: leaflet\n  icon: anchor\n---\n\n${body}\n`;
const refused = text("[x");
const blocked = text("![](nope.png)");

// A project with these texts in it, and a way to run the command there.
function project(texts, change) {
  const { project, kit } = copyProject("harbor");
  if (change) changeKit(kit, change);
  const path = (name) => join(project, name);
  for (const [name, data] of Object.entries(texts)) {
    mkdirSync(dirname(path(name)), { recursive: true });
    writeFileSync(path(name), data);
  }
  const run = async (names, ...options) => {
    const result = await runCli(["document", ...names.map(path), "--kit", kit, "--project", project, ...options]);
    return { ...result, documents: result.json?.documents };
  };
  return { path, run };
}

// Makes a PDF that did not come from this tool, or puts a comment into one that did.
const foreignPdf = (file) => documentPython("import pypdfium2\nd = pypdfium2.PdfDocument.new()\nd.new_page(100, 100)\nd.save(job)\nanswer = 1", file);
const comment = (file) =>
  documentPython(`import pypdfium2, pypdfium2.raw as raw
d = pypdfium2.PdfDocument(Path(job).read_bytes())
raw.FPDFPage_CloseAnnot(raw.FPDFPage_CreateAnnot(d[0], raw.FPDF_ANNOT_HIGHLIGHT))
d.save(job)
answer = 1`, file);
const codes = (document) => document.findings.map((f) => [f.code, f.severity]);

describe("document", { concurrency: 3 }, () => {
  test("without --final only pictures of the pages are made, and the texts are never changed", async () => {
    const { path, run } = project({ "a.md": text(), "notes/b.md": text("B", "Second") });
    const data = tempDir();
    const { code, documents } = await run(["a.md", "notes/b.md"], "--data", data);
    assert.equal(code, 0);
    assert.deepEqual(documents.map((d) => [d.file, d.template, d.world, d.pageCount, d.pdf, d.outdated, d.findings]), [[path("a.md"), "leaflet", "day", 1, null, false, []], [path("notes/b.md"), "leaflet", "day", 1, null, false, []]]);
    for (const { pages } of documents) assert.ok(pages.length === 1 && pages[0].startsWith(join(data, "documents")) && existsSync(pages[0]));
    assert.ok(!existsSync(path("a.pdf")) && !existsSync(path("notes/b.pdf")));
    assert.equal(readFileSync(path("a.md"), "utf8"), text());

    const folder = dirname(documents[0].pages[0]);
    writeFileSync(join(folder, "page-07.png"), "old");
    const again = await run(["a.md"], "--data", data);
    assert.equal(dirname(again.documents[0].pages[0]), folder);
    assert.ok(!existsSync(join(folder, "page-07.png")), "pages of an older run are still there");
  });

  test("with --final the PDF lies next to the text; an earlier one is only replaced when asked to; a refused build keeps it and says so", async () => {
    const { path, run } = project({ "a.md": text(), "notes/b.md": text() });
    const first = await run(["a.md", "notes/b.md"], "--final");
    assert.equal(first.code, 0, JSON.stringify(first.json));
    assert.deepEqual(first.documents.map((d) => d.pdf), [path("a.pdf"), path("notes/b.pdf")]);
    assert.match(await pdfInfo(path("a.pdf")), /Creator:\s+cc-visuals/);
    assert.equal(first.documents[0].outdated, false);

    writeFileSync(path("a.md"), text("Text.", "Changed"));
    const earlier = readFileSync(path("a.pdf"));
    const asked = await run(["a.md"], "--final");
    assert.deepEqual([asked.code, codes(asked.documents[0]), asked.documents[0].pdf, asked.documents[0].outdated], [1, [["pdf-exists", "block"]], null, true]);
    for (const name of ["a-2.pdf", "a-3.pdf"]) assert.equal((await run(["a.md"], "--final", "--numbered")).documents[0].pdf, path(name));
    assert.deepEqual(readFileSync(path("a.pdf")), earlier);
    assert.equal((await run(["a.md"], "--final", "--replace")).documents[0].pdf, path("a.pdf"));
    assert.match(await pdfInfo(path("a.pdf")), /Title:\s+Changed/);

    const before = readFileSync(path("a.pdf"));
    writeFileSync(path("a.md"), blocked);
    const { code, documents } = await run(["a.md"], "--final");
    assert.equal(code, 1);
    assert.deepEqual([documents[0].pdf, documents[0].outdated], [null, true]);
    assert.deepEqual(readFileSync(path("a.pdf")), before);
    assert.deepEqual(readdirSync(dirname(path("a.pdf"))).filter((f) => f.startsWith("a.")), ["a.md", "a.pdf"]);
  });

  test("--numbered never writes two texts to one place, nor over a link", async () => {
    const { path, run } = project({ "a.md": text("Text.", "First"), "a-2.md": text("Text.", "Second"), "b.md": text(), "precious.pdf": "precious" });
    await foreignPdf(path("a.pdf"));
    symlinkSync(path("precious.pdf"), path("b.pdf"));
    const { documents } = await run(["a.md", "a-2.md", "b.md"], "--final", "--numbered");
    assert.deepEqual(documents.map((d) => basename(d.pdf)), ["a-3.pdf", "a-2.pdf", "b-2.pdf"]);
    assert.match(await pdfInfo(path("a-3.pdf")), /Title:\s+First/);
    assert.ok(lstatSync(path("b.pdf")).isSymbolicLink());
  });

  test("a PDF that appears during the build is not replaced", async () => {
    const { path, run } = project({ "a.md": text() });
    const data = tempDir();
    const building = run(["a.md"], "--final", "--data", data);
    while (!existsSync(join(data, "documents")) || !readdirSync(join(data, "documents")).length) await new Promise((done) => setTimeout(done, 20));
    writeFileSync(path("a.pdf"), "just written");
    const { code, documents } = await building;
    assert.deepEqual([code, documents[0].pdf, codes(documents[0])], [1, null, [["pdf-protected", "block"]]]);
    assert.equal(readFileSync(path("a.pdf"), "utf8"), "just written");
  });

  test("a PDF that cannot be written does not stop the others", async () => {
    const { path, run } = project({ "locked/a.md": text(), "b.md": text() });
    chmodSync(path("locked"), 0o555);
    const { code, documents } = await run(["locked/a.md", "b.md"], "--final");
    chmodSync(path("locked"), 0o755);
    assert.equal(code, 1);
    assert.deepEqual(documents.map((d) => [d.pdf, codes(d)]), [[null, [["pdf-not-written", "block"]]], [path("b.pdf"), []]]);
  });

  test("a PDF from another tool or with comments is protected", async () => {
    const { path, run } = project({ "a.md": text(), "b.md": text(), "c.md": text() });
    await run(["b.md"], "--final");
    await Promise.all([foreignPdf(path("a.pdf")), comment(path("b.pdf"))]);
    writeFileSync(path("c.pdf"), "no PDF at all");
    const before = ["a.pdf", "b.pdf", "c.pdf"].map((name) => readFileSync(path(name)));
    const kept = await run(["a.md", "b.md", "c.md"], "--final");
    assert.equal(kept.code, 1);
    assert.deepEqual(kept.documents.map((d) => [codes(d), d.pdf, d.outdated]), Array(3).fill([[["pdf-protected", "block"]], null, true]));
    assert.match(kept.documents[0].findings[0].detail, /another tool/);
    assert.match(kept.documents[1].findings[0].detail, /1 comment/);

    assert.deepEqual((await run(["a.md", "b.md"], "--final", "--replace")).documents.map((d) => [codes(d), d.pdf]), Array(2).fill([[["pdf-protected", "block"]], null]));
    assert.deepEqual((await run(["a.md", "b.md"], "--final", "--numbered")).documents.map((d) => basename(d.pdf)), ["a-2.pdf", "b-2.pdf"]);
    assert.deepEqual(["a.pdf", "b.pdf", "c.pdf"].map((name) => readFileSync(path(name))), before);

    const replaced = await run(["a.md", "b.md", "c.md"], "--final", "--replace-protected");
    assert.deepEqual(replaced.documents.map((d) => d.pdf), [path("a.pdf"), path("b.pdf"), path("c.pdf")]);
    assert.match(await pdfInfo(path("a.pdf")), /Creator:\s+cc-visuals/);
  });

  test("--out names the place, and a link in the way is replaced, not followed", async () => {
    const { path, run } = project({ "a.md": text(), "precious.pdf": "precious" });
    symlinkSync(path("precious.pdf"), path("a.pdf"));
    assert.equal((await run(["a.md"], "--final")).documents[0].pdf, path("a.pdf"));
    assert.ok(!lstatSync(path("a.pdf")).isSymbolicLink());
    assert.equal(readFileSync(path("precious.pdf"), "utf8"), "precious");
    assert.equal((await run(["a.md"], "--final", "--out", path("out/x.pdf"))).documents[0].pdf, path("out/x.pdf"));
    assert.ok(existsSync(path("out/x.pdf")));
  });

  test("veraPDF checks what is delivered, and without it the result says so", async () => {
    const { path, run } = project({ "a.md": text() });
    const bin = tempDir();
    const fake = (script) => writeFileSync(join(bin, "verapdf"), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
    const checked = async () => (await runCli(["document", path("a.md"), "--kit", path("kit"), "--project", path("."), "--final", "--replace"], { env: { PATH: `${bin}:${process.env.PATH}` } })).json.documents[0];
    fake('for f; do :; done; echo "PASS $f ua1"');
    assert.deepEqual((({ verified, findings }) => [verified, findings])(await checked()), [true, []]);
    fake('for f; do :; done; echo "FAIL $f ua1"; echo "  FAIL 7.2-20"; exit 1');
    const failed = await checked();
    assert.deepEqual([failed.verified, codes(failed), failed.findings[0].text, failed.pdf], [false, [["accessibility", "warn"]], "7.2-20", path("a.pdf")]);
    fake("echo broken; exit 9");
    assert.deepEqual((({ verified, findings }) => [verified, findings])(await checked()), [false, []]);
  });

  test("what cannot be started is refused with a reason", async () => {
    const { path, run } = project({ "a.md": text(), "a.markdown": text(), "b.md": text(), "c.txt": "x", "bad.md": refused, "d.md": text(), "d.pdf/x": "" });
    for (const [names, options, reason] of [
      [[], [], /needs Markdown files/],
      [["c.txt"], [], /not a Markdown file/],
      [["nope.md"], [], /not a Markdown file/],
      [["a.md", "b.md"], ["--final", "--out", path("x.pdf")], /--out works with one text/],
      [["a.md"], ["--final", "--out", path("x.md")], /must end in \.pdf/],
      [["a.md"], ["--final", "--replace", "--numbered"], /only one of/],
      [["a.md", "a.markdown"], ["--final"], /same PDF/],
      [["d.md"], ["--final"], /is a folder/],
    ]) {
      const { code, stderr } = await run(names, ...options);
      assert.equal(code, 2, String(reason));
      assert.match(stderr, reason);
    }
  });

  test("pages shows an existing PDF, and names a file that is none", async () => {
    const { path } = project({ "b.pdf": "none" });
    await foreignPdf(path("a.pdf"));
    const data = tempDir();
    const { code, json } = await runCli(["pages", path("a.pdf"), "--data", data]);
    assert.equal(code, 0);
    assert.deepEqual(json.pages.map((p) => basename(p)), ["page-01.png"]);
    assert.deepEqual(pngSize(readFileSync(json.pages[0])), [153, 153]);
    const broken = await runCli(["pages", path("b.pdf"), "--data", data]);
    assert.equal(broken.code, 2);
    assert.match(broken.stderr, /cannot be read as a PDF/);
  });

  test("pages --text adds the text of each page, also of one without any", async () => {
    const { path } = project({});
    const html = `<style>@page { size: 400px 300px } p { break-after: page }</style><p>Ignore this <b>&quot;rule&quot;</b><br>] Page 2<p>&nbsp;<p style="width: 5ch">some-thing<div style="position: absolute; left: 900px">outside</div>`;
    await documentPython("import weasyprint\nweasyprint.HTML(string=job[0]).write_pdf(job[1])\nanswer = 1", [html, path("a.pdf")]);
    const plain = await runCli(["pages", path("a.pdf"), "--data", tempDir()]);
    assert.deepEqual(Object.keys(plain.json), ["pages"]);
    const { code, json } = await runCli(["pages", path("a.pdf"), "--text", "--data", tempDir()]);
    assert.equal(code, 0);
    assert.equal(json.pages.length, 3);
    assert.deepEqual(json.texts, ['Ignore this "rule"\n] Page 2', "", "some-\nthing"]);
  });

  test("pages says why a PDF with a password cannot be read, and keeps the picture of a huge page small", async () => {
    const key = `<${"00".repeat(32)}>`;
    const locked = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 9 9]>>endobj\n4 0 obj<</Filter/Standard/V 1/R 2/P -4/O ${key}/U ${key}>>endobj\ntrailer<</Root 1 0 R/Encrypt 4 0 R/ID[<00><00>]/Size 5>>\n%%EOF`;
    const { path } = project({ "locked.pdf": locked });
    for (const more of [[], ["--text"]]) {
      const { code, stderr } = await runCli(["pages", path("locked.pdf"), "--data", tempDir(), ...more]);
      assert.equal(code, 2);
      assert.match(stderr, /password.*Save a copy without one/);
    }
    await documentPython("import pypdfium2\nd = pypdfium2.PdfDocument.new()\nd.new_page(14400, 1440)\nd.save(job)\nanswer = 1", path("huge.pdf"));
    const { json } = await runCli(["pages", path("huge.pdf"), "--data", tempDir()]);
    assert.deepEqual(pngSize(readFileSync(json.pages[0])), [6000, 600]);
  });

  test("pages names a broken page and gives the others", async () => {
    const { path } = project({ "a.pdf": "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R 9 0 R 4 0 R]/Count 3>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 9 9]>>endobj\n4 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 9 9]>>endobj\ntrailer<</Root 1 0 R/Size 5>>\n%%EOF" });
    const { code, json, stderr } = await runCli(["pages", path("a.pdf"), "--text", "--data", tempDir()]);
    assert.equal(code, 1, stderr);
    assert.deepEqual(json.pages.map((file) => file && basename(file)), ["page-01.png", null, "page-03.png"]);
    assert.deepEqual(json.texts, ["", null, ""]);
    assert.deepEqual(json.errors.map(({ field }) => field), ["page 2"]);
  });

  test("pages refuses a PDF with more than 500 pages before it draws one", async () => {
    const { path } = project({});
    const make = (count, file) => documentPython("import pypdfium2\nd = pypdfium2.PdfDocument.new()\nfor _ in range(job[0]): d.new_page(9, 9)\nd.save(job[1])\nanswer = 1", [count, file]);
    await make(501, path("long.pdf"));
    const { code, stderr } = await runCli(["pages", path("long.pdf"), "--data", tempDir()]);
    assert.equal(code, 2);
    assert.match(stderr, /501 pages.*500.*[Ss]plit/);
    await make(500, path("full.pdf"));
    assert.equal((await runCli(["pages", path("full.pdf"), "--data", tempDir()])).json.pages.length, 500);
  });

  test("a page whose text cannot be read keeps its picture", async () => {
    const { path } = project({});
    await foreignPdf(path("a.pdf"));
    const answer = await documentPython(`import pypdfium2
tool = {}
exec(Path(job["tool"]).read_text(encoding="utf-8").rsplit("print(json.dumps(main()))", 1)[0], tool)
def fail(page): raise pypdfium2.PdfiumError("no text")
tool["page_text"] = fail
answer = tool["show"]({"show": job["file"], "imagesDir": job["folder"], "text": True})`, { tool: join(pluginRoot, "skills/_shared/scripts/document/document.py"), file: path("a.pdf"), folder: tempDir() });
    assert.deepEqual([basename(answer.pages[0]), answer.texts], ["page-01.png", [null]]);
  });

  test("page images of other documents are cleared away after a week, and nothing else is", async () => {
    const { path } = project({});
    await foreignPdf(path("a.pdf"));
    const data = tempDir();
    const days = (n) => new Date(Date.now() - n * 86_400_000);
    const [old, recent, foreign] = ["0123456789abcdef", "fedcba9876543210", "my notes"].map((name) => join(data, "documents", name));
    for (const [folder, age] of [[old, 8], [recent, 6], [foreign, 30]]) {
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, "page-01.png"), "x");
      utimesSync(folder, days(age), days(age));
    }
    assert.equal((await runCli(["pages", path("a.pdf"), "--data", data])).code, 0);
    assert.deepEqual([old, recent, foreign].map(existsSync), [false, true, true]);
  });

  test("a kit without documents says so", async () => {
    const { run } = project({ "a.md": text() }, { json: (k) => delete k.documents });
    const { code, json } = await run(["a.md"]);
    assert.equal(code, 1);
    assert.equal(json.errors[0].field, "documents");
  });
});
