import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { launch } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { exportFinal, judgeExport } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/export.mjs";
import { newPieceDir } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/piece.mjs";
import { makePiece, pluginRoot, runCli, tempDir, withPiece } from "./helpers.mjs";

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser.close());

const render = (made, ...options) => runCli(["render", made.dir, "--kit", made.kitPath, "--project", made.project, ...options]);
const text = (content) => `<p style="font-size:40px;margin:60px;color:var(--role-text)">${content}</p>`;

test("a second post on the same topic and day gets its own folder", async () => {
  const out = join(tempDir(), "posts");
  assert.equal(basename(await newPieceDir(out, "2026-12-24", "topic")), "2026-12-24-topic");
  assert.equal(basename(await newPieceDir(out, "2026-12-24", "topic")), "2026-12-24-topic-2");
  assert.equal(basename(await newPieceDir(out, "2026-12-24", "topic")), "2026-12-24-topic-3");
});

test("the new command creates the folder and refuses unsafe names", async () => {
  const out = tempDir();
  const { code, json } = await runCli(["new", out, "--slug", "my-topic", "--date", "2026-12-24"]);
  assert.equal(code, 0);
  assert.equal(json.dir, join(out, "2026-12-24-my-topic"));
  assert.ok(existsSync(join(json.dir, "pages")));
  assert.equal((await runCli(["new", out, "--slug", "../x"])).code, 2);
  assert.equal((await runCli(["new", out, "--slug", "x", "--date", "tomorrow"])).code, 2);
});

describe("render --final", { concurrency: 3 }, () => {
  test("a blocking finding prevents the export", async () => {
    const made = makePiece("harbor", { pages: [{ html: text("43 boats") }] });
    const { code, json } = await render(made, "--final");
    assert.equal(code, 1);
    assert.deepEqual(json.findings.map((f) => f.code), ["number-unsourced"]);
    assert.deepEqual(json.files, []);
    assert.equal(existsSync(join(made.dir, "image.png")), false);
    assert.equal(existsSync(join(made.dir, "manifest.json")), false);
  });

  test("a clean piece is exported with a manifest", async () => {
    const made = makePiece("orchard", { composition: "one-number", pages: [{ html: text('<span data-structural>1</span> 43 boats') }] });
    writeFileSync(join(made.dir, "plan.md"), "## Facts\n\n| Fact | Source |\n| --- | --- |\n| 43 boats | the request |\n");
    writeFileSync(join(made.dir, "post.md"), "We counted 43 boats.\n");
    const { code, json } = await render(made, "--final");
    assert.deepEqual(json.findings, []);
    assert.equal(code, 0);
    assert.deepEqual(json.files, ["image.png", "manifest.json"]);
    const manifest = JSON.parse(readFileSync(join(made.dir, "manifest.json"), "utf8"));
    const { version } = JSON.parse(readFileSync(join(pluginRoot, ".claude-plugin/plugin.json"), "utf8"));
    assert.ok(!Number.isNaN(Date.parse(manifest.createdAt)));
    assert.match(manifest.browser.version, /^\d+\./);
    assert.deepEqual({ ...manifest, createdAt: 0, browser: 0 }, { schema: 1, createdAt: 0, kitVersion: "2.1.0", pluginVersion: version, browser: 0, form: "image", composition: "one-number", files: ["image.png"] });
  });

  test("a refused export leaves no outdated one behind", async () => {
    const made = makePiece("harbor", { pages: [{ html: text("Some boats") }] });
    const exported = () => ["image.png", "document.pdf", "manifest.json"].filter((f) => existsSync(join(made.dir, f)));
    assert.equal((await render(made, "--final")).code, 0);
    writeFileSync(join(made.dir, "document.pdf"), "supplied by the user");
    writeFileSync(join(made.dir, "post.md"), "We counted 43 boats.");
    assert.equal((await render(made)).code, 1);
    assert.deepEqual(exported(), ["image.png", "document.pdf", "manifest.json"]);
    assert.equal((await render(made, "--final")).code, 1);
    assert.deepEqual(exported(), ["document.pdf"]);
  });

  test("an export is also withdrawn when the piece cannot be opened any more", async () => {
    const made = makePiece("orchard", { pages: [{ html: text("Some boats") }] });
    assert.equal((await render(made, "--final")).code, 0);
    writeFileSync(join(made.dir, "piece.json"), "{}");
    assert.equal((await render(made, "--final")).code, 1);
    assert.equal(existsSync(join(made.dir, "image.png")), false);
  });

  test("previews of removed pages disappear, other files stay", async () => {
    const made = makePiece("harbor", {});
    mkdirSync(join(made.dir, "preview"));
    for (const name of ["07.png", "07-phone.png", "notes.png"]) writeFileSync(join(made.dir, "preview", name), "old");
    await render(made);
    assert.deepEqual(readdirSync(join(made.dir, "preview")).sort(), [".gitignore", "01-phone.png", "01.png", "notes.png"]);
  });

  test("a composition used in one of the last three posts is mentioned", async () => {
    const made = makePiece("harbor", { composition: "path" });
    const earlier = (folder, createdAt, composition) => {
      mkdirSync(join(dirname(made.dir), folder), { recursive: true });
      writeFileSync(join(dirname(made.dir), folder, "manifest.json"), JSON.stringify({ createdAt, composition }));
    };
    earlier("a", "2026-01-01T00:00:00Z", "path");
    earlier("b", "2026-01-02T00:00:00Z", "bars");
    earlier("series/part-1", "2026-01-03T00:00:00Z", "circle");
    assert.deepEqual((await render(made)).json.findings.map((f) => [f.code, f.severity]), [["composition-repeated", "warn"]]);
    earlier("c", "2026-01-04T00:00:00Z", "grid");
    assert.deepEqual((await render(made)).json.findings, []);
  });
});

test("real exports pass the final check", () =>
  withPiece(browser, "harbor", {}, async (session, { piece, dir }) => assert.deepEqual((await exportFinal(session, piece, dir)).findings, [])));

test("wrong exports are refused", () => {
  const png = (width, height, size = 100) => {
    const data = Buffer.alloc(size);
    data.writeUInt32BE(width, 16);
    data.writeUInt32BE(height, 20);
    return data;
  };
  const image = { form: "image", pages: [{}] };
  const codes = (piece, data) => judgeExport(piece, data).map((f) => [f.code, f.severity]);
  assert.deepEqual(codes(image, png(2160, 2700)), []);
  assert.deepEqual(codes(image, png(2160, 2698)), [["export-wrong", "block"]]);
  assert.deepEqual(codes(image, png(2160, 2700, 5_000_001)), [["file-too-large", "block"]]);
  const pdf = (box, count) => Buffer.from(Array(count).fill(`<</Type /Page\n/MediaBox [0 0 ${box}]>>`).join("\n"));
  const document = { form: "document", pages: Array(6).fill({}) };
  assert.deepEqual(codes(document, pdf("1080 1350", 6)), []);
  assert.deepEqual(codes(document, pdf("1080 1350", 7)), [["export-wrong", "block"]]);
  assert.deepEqual(codes(document, pdf("1080 1351", 6)), [["export-wrong", "block"]]);
});
