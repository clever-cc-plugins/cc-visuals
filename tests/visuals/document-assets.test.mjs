import assert from "node:assert/strict";
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { before, describe, test } from "node:test";
import { copyProject, documentPython, dressed, madeDocuments, pdfAttachments } from "./helpers.mjs";

const codes = ({ findings }) => findings.map((f) => [f.code, f.severity, f.text, f.line]);
const almanac = (text, more = "") => `---\ntitle: T\nlang: en\ndocument:\n  template: almanac\n  picture: brand/pictures/rows.jpg\n  picture-alt: Rows\n  picture-marked: no${more}\n---\n\n${text}`;
const drawing = (label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><desc>Drawn</desc><text x="5" y="20" font-size="9" font-family="Bitter">${label}</text></svg>`;

const sources = {};
let results;
const read = (label, text, check, more) => {
  sources[label] = almanac(text, more);
  test(label, () => check(results[label]));
};
const image = (r) => r.html.match(/<main>.*?<img [^>]*src="file:\/\/([^"]*)"/s)?.[1].split("/project/")[1];

describe("documents: pictures, graphics and links", () => {
  const { project, kit } = copyProject("orchard");
  before(async () => {
    const write = (file, data) => (mkdirSync(join(project, file, ".."), { recursive: true }), writeFileSync(join(project, file), data));
    for (const [name, label] of [["gate", "Gate"], ["sahn", "\u0635\u062d\u0646"], ["marks", "a\u0303\u0332"], ["loose", "Gate"]]) {
      write(`graphics/${name}.svg`, drawing(label));
      write(`graphics/export/${name}.png`, "png");
    }
    const exported = (name) => ({ exports: [`export/${name}.png`] });
    writeFileSync(join(project, "../secret.svg"), drawing("Secret"));
    symlinkSync(join(project, "../secret.svg"), join(project, "graphics/away.svg"));
    write("graphics/export/away.png", "png");
    for (const name of ["slip", "slip-page", "yard", "yard-page", "wall", "wall-page"]) write(`graphics/${name}.svg`, drawing("Slip"));
    write("graphics/export/slip.png", "png");
    const at = (...placements) => ({ exports: ["export/slip.png"], placements });
    const placed = { slip: at("blog"), "slip-page": at("page"), yard: at("page", "blog"), "yard-page": at("page"), wall: at("blog") };
    write("graphics/manifest.json", JSON.stringify({ graphics: { ...placed, gate: exported("gate"), away: exported("away"), sahn: exported("sahn"), marks: { exports: [] } } }));
    write("pictures/Boot & Käse #1.jpg", "jpg");
    write("pictures/tree-generated.jpg", "jpg");
    for (const name of ["\\\\server\\a.png", "C:\\a.png"]) write(name, "png"); // Plain names here, other places on Windows.
    symlinkSync("/etc/hostname", join(project, "pictures/link.jpg"));
    results = await dressed(null, sources, { project, kit });
  });

  for (const [label, address] of [["on the network", "https://example.com/a.png"], ["without a scheme", "//example.com/a.png"], ["as a file address", "file:///etc/hostname"], ["outside the project", "../../etc/hostname"], ["behind a link that leads outside", "pictures/link.jpg"], ["that does not exist", "nope.png"], ["on another computer in the way of Windows", "%5C%5Cserver%5Ca.png"], ["with an encoded absolute path", "%2Fetc%2Fhostname"], ["with an encoded drive", "C%3A%5Ca.png"]])
    read(`refused: a picture ${label}`, `Text.\n\n![A](${address})`, (r) => {
      assert.deepEqual(codes(r), [["file-refused", "block", address, 13]]);
      assert.doesNotMatch(r.html, /<img [^>]*src="(?!file:[^"]*project)/);
    });
  read("names with spaces, umlauts and # work", "![A](<pictures/Boot & Käse #1.jpg>)\n\n![A](pictures/Boot%20&%20K%C3%A4se%20%231.jpg)", (r) => {
    assert.deepEqual(r.findings, []);
    assert.equal(r.html.match(/Boot%20%26%20K%C3%A4se%20%231\.jpg/g).length, 2);
  });
  read("the exported picture of a graphic becomes its SVG", "![Gate](graphics/export/gate.png)", (r) => assert.equal(image(r), "graphics/gate.svg"));
  read("a graphic with a version for the pages of the template is shown in that version", "![Slip](graphics/export/slip.png)\n\n![Slip](graphics/slip.svg)", (r) => {
    assert.deepEqual(r.findings, []);
    assert.equal(r.html.match(/graphics\/slip-page\.svg/g).length, 2);
  });
  read("a version for these pages wins also over a graphic that was drawn for them itself", "![Yard](graphics/yard.svg)", (r) => assert.equal(image(r), "graphics/yard-page.svg"));
  read("a file that only has the name of such a version is not taken", "![Wall](graphics/wall.svg)", (r) => assert.equal(image(r), "graphics/wall.svg"));
  read("a picture without a record stays", "![Gate](graphics/export/loose.png)", (r) => assert.equal(image(r), "graphics/export/loose.png"));
  read("a graphic with Arabic labels stays a picture", "![Gate](graphics/export/sahn.png)", (r) => assert.equal(image(r), "graphics/export/sahn.png"));
  read("an SVG with Arabic labels becomes a picture", "![Gate](graphics/sahn.svg)", (r) => assert.equal(image(r), "graphics/export/sahn.png"));
  read("an SVG that needs a picture and has none", "![Gate](graphics/marks.svg)", (r) => assert.deepEqual(codes(r), [["graphic-needs-picture", "block", "graphics/marks.svg", 11]]));
  test("the text of a graphic outside the project is not read", async () => {
    const code = `import assets
answer = [assets.description(a, job["project"] + "/graphics", job["project"]) for a in ("gate.svg", "../../secret.svg", "away.svg", "export/away.png")]`;
    assert.deepEqual(await documentPython(code, { project }), ["Drawn", null, null, null]);
  });
  test("addresses of files that name another computer are none", async () => {
    const code = `import assets
answer = [str(assets.file_of(u)) for u in ("file:///a%20b/c%23.png", "file://server/a.png", "file:////server/a.png", "file:///%5C%5Cserver/a.png", "file:///%2Fserver/a.png", "https://example.com/a.png")]`;
    assert.deepEqual(await documentPython(code, {}), ["/a b/c#.png", "None", "None", "None", "None", "None"]);
  });
  read("a graphic whose SVG leads outside the project stays a picture", "![Gate](graphics/export/away.png)", (r) => assert.equal(image(r), "graphics/export/away.png"));
  read("an image without an alternative text", "![](pictures/tree-generated.jpg)", (r) => assert.deepEqual(codes(r), [["alt-missing", "block", "pictures/tree-generated.jpg", 11]]));

  for (const address of ["notes/a.md", "file:///home/me/a.pdf", "/etc/hostname", "C:\\a.pdf", "javascript:alert(1)"])
    read(`a link that leads nowhere outside this computer: ${address}`, `See [the *file*](<${address}>).`, (r) => {
      assert.match(r.html, /<p[^>]*>See <span>the <em>file<\/em><\/span>\.<\/p>/);
      assert.deepEqual(codes(r).map((c) => c.slice(0, 2)), [["link-local", "warn"]]);
    });
  read("links to the web, to mail and inside the text stay", "[a](https://example.com/?a=1&b=2) [b](mailto:a@example.com) [c](tel:+491) <https://example.com> [d](#e)\n\n## E", (r) => {
    assert.deepEqual(r.findings, []);
    assert.equal(r.html.match(/<main>.*<\/main>/s)[0].match(/<a /g).length, 5);
  });
  read("a link in a setting is checked too", "Text.", (r) => assert.deepEqual(codes(r).map((c) => c[0]), ["link-local"]), "\n  season: '[a](b.md)'");

  read("a picture whose name marks it gets its note", "![Tree](pictures/tree-generated.jpg)\n\n_Fig._", (r) => assert.match(r.html, /<figure[^>]*><img [^>]*><span class="picture-note">Picture made with AI<\/span><figcaption>Fig\.</));
});

test("an icon that leads outside the project is not read", async () => {
  const { project, kit } = copyProject("harbor");
  const { icons } = JSON.parse(readFileSync(join(kit, "kit.json"), "utf8"));
  writeFileSync(join(project, "../secret.svg"), drawing("Secret"));
  symlinkSync(join(project, "../secret.svg"), join(kit, icons.dir, "linked.svg"));
  const { one } = await dressed(null, { one: "---\ntitle: T\nlang: en\ndocument:\n  template: leaflet\n  icon: linked\n---\n\nText." }, { project, kit });
  assert.deepEqual(one.findings.map((f) => [f.code, f.text]), [["icon-missing", "linked"]]);
  assert.doesNotMatch(one.html, /Secret/);
});

test("on the cover: the name marks a picture, the text can say otherwise, and an unknown origin is named", async () => {
  const cover = (lines) => `---\ntitle: T\nlang: en\ndocument:\n  template: almanac\n  picture-alt: A\n  ${lines.join("\n  ")}\n---\n\nText.`;
  const { named, not, yes, unknown, wrong } = await dressed("orchard", {
    named: cover(["picture: brand/pictures/fruit-generated.jpg"]),
    not: cover(["picture: brand/pictures/fruit-generated.jpg", "picture-marked: no"]),
    yes: cover(["picture: brand/pictures/rows.jpg", "picture-marked: yes"]),
    unknown: cover(["picture: brand/pictures/rows.jpg"]),
    wrong: cover(["picture: brand/pictures/rows.jpg", "picture-marked: maybe"]),
  });
  const note = /<p class="credit" data-note="picture">Picture made with AI<\/p>/;
  for (const r of [named, yes, unknown]) assert.match(r.html, note);
  assert.doesNotMatch(not.html, note);
  assert.deepEqual([named, not, yes].flatMap((r) => r.findings), []);
  assert.deepEqual(codes(unknown), [["picture-origin", "warn", "picture", 7]]);
  assert.deepEqual(codes(wrong), [["setting-invalid", "block", "picture-marked: maybe", 7]]);
});

test("a required picture falls back and says so, and stops without a fallback", async () => {
  const sources = { one: "---\ntitle: T\nlang: en\ndocument:\n  template: almanac\n---\n\nText." };
  const { one } = await dressed("orchard", sources);
  assert.deepEqual(codes(one), [["picture-fallback", "warn", "picture", 5]]);
  assert.match(one.html, /pattern\.jpg" alt="A pattern of hexagons"/);
  const without = await dressed("orchard", sources, { change: { json: (k) => delete k.documents.pictures.fallback } });
  assert.deepEqual(codes(without.one), [["setting-missing", "block", "picture", 5]]);
});

test("the pages show the graphic, and the PDF names no folder of this computer", async () => {
  const { one } = await madeDocuments("orchard", { one: almanac("![Gate](graphics/export/gate.png)\n\nSee [the plan](plan.md).") }, {
    files: { "graphics/gate.svg": drawing("Gate"), "graphics/export/gate.png": "png", "graphics/manifest.json": '{"graphics":{"gate":{"exports":["export/gate.png"]}}}', "plan.md": "x" },
  });
  assert.deepEqual(codes(one).map((c) => c[0]), ["link-local"]);
  assert.doesNotMatch(readFileSync(one.pdf, "latin1"), /file:\/\//);
  assert.match(await pdfAttachments(one.pdf), /^0 embedded files/);
});
