import assert from "node:assert/strict";
import { chmodSync, mkdirSync, readFileSync, symlinkSync, truncateSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { MOST_BYTES, launch, libraryPath } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/browser.mjs";
import { openFile, openPage } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/page-session.mjs";
import { CSS, HTML, SVG, isOtherEncoding } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/page-source.mjs";
import { loadSystem } from "../../plugins/cc-visuals/skills/_shared/scripts/lib/system.mjs";
import { copySystem } from "./helpers.mjs";

const site = "design-system/website";
const square = (attributes = "", content = '<rect width="8" height="8"/>') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="8" height="8" ${attributes}>${content}</svg>`;
const document = (body, head = '<link rel="stylesheet" href="theme.css">') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Before</title>${head}</head><body>${body}</body></html>`;

let browser;
before(async () => ({ browser } = await launch()));
after(() => browser?.close());

// Writes files into a copy of a fixture system and opens one of them. `files` maps paths in the project to contents.
async function withPage(files, use, { name = "ferry", folder, packageDir = site, file = `${packageDir}/index.html`, prepare = () => {}, ...options } = {}) {
  const { project, file: index } = copySystem(name, {}, folder);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), content);
  }
  prepare(project);
  const { system, errors } = await loadSystem(index, project);
  if (!system) throw new Error(JSON.stringify(errors));
  const session = await openPage(browser, { file: join(project, file), packageDir: join(project, packageDir), system, width: 390, mode: "light", ...options });
  try {
    return await use(session, { project, system });
  } finally {
    await session.close();
  }
}
const page = (body, head) => ({ [`${site}/index.html`]: document(body, head) });
const codes = (findings) => findings.map((f) => [f.code, f.text]);
const none = ({ findings }) => assert.deepEqual(findings, []);
const styleOf = (session, selector, name) => session.page.evaluate(([s, n]) => getComputedStyle(globalThis.document.querySelector(s)).getPropertyValue(n).trim(), [selector, name]);

describe("page session: files", () => {
  test("a page in a folder with special signs loads its style, picture and font", async () => {
    const files = {
      [`${site}/Seiten 50%/über #2?.html`]: document('<p>Text</p><img src="../bilder/M%C3%B6we%20%231%20100%25.svg" alt="">', '<link rel="stylesheet" href="../theme.css"><link rel="stylesheet" href="../site.css?v=2">'),
      [`${site}/bilder/Möwe #1 100%.svg`]: square(),
      [`${site}/site.css`]: "p { font: 700 20px Bitter; margin-left: 33px }",
    };
    await withPage(
      files,
      async (session, { system }) => {
        none(session);
        assert.equal(await styleOf(session, "p", "margin-left"), "33px");
        assert.equal(await styleOf(session, "p", "--color-text"), system.roles.main.light.text);
        assert.equal(await session.page.evaluate(() => globalThis.document.images[0].naturalWidth), 8);
        assert.deepEqual(await session.page.evaluate(() => [...globalThis.document.fonts].map((font) => font.status)), ["loaded", "loaded"]);
        assert.equal(await session.page.evaluate(() => innerWidth), 390);
      },
      { folder: "Über uns #1 100%", file: `${site}/Seiten 50%/über #2?.html` },
    );
  });

  test("the fonts of the system may lie outside the package, also for a system beside it", () => withPage(page("<p>Text</p>"), (session) => none(session), { name: "quarry" }));

  test("theme.css is always that of the system", () =>
    withPage({ ...page("<p>Text</p>"), [`${site}/theme.css`]: "p { margin-left: 77px }" }, async (session) => {
      none(session);
      assert.equal(await styleOf(session, "p", "margin-left"), "0px");
      assert.notEqual(await styleOf(session, "p", "--color-text"), "");
    }));

  test("a theme.css outside the package works here, but is named", () =>
    withPage(page("<p>Text</p>", '<link rel="stylesheet" href="../../theme.css">'), async (session, { project }) => {
      assert.deepEqual(codes(session.findings), [["outside-package", join(project, "theme.css")]]);
      assert.notEqual(await styleOf(session, "p", "--color-text"), "");
    }));

  test("missing files are named, also those that load late and those with a broken address", () =>
    withPage(page('<img src="gone.png" alt=""><img src="folder" alt=""><img src="100%.png" alt=""><div style="height: 30000px"></div><img loading="lazy" src="late.png" alt="">'), ({ findings }) => {
      const broken = findings.find((f) => f.text.endsWith("/100%.png"));
      assert.match(broken.detail, /%25/);
      assert.deepEqual(codes(findings.filter((f) => f !== broken)).sort(), ["folder", "gone.png", "late.png"].map((text) => ["file-missing", text]));
      assert.ok(findings.every((f) => f.severity === "block" && f.page === 1 && f.detail));
    }, { prepare: (project) => mkdirSync(join(project, site, "folder")) }));

  test("a file that is too large for the browser is named, and a page like that is an error", async () => {
    const sparse = (path) => (project) => truncateSync(join(project, site, path), MOST_BYTES + 1);
    const files = { ...page('<img src="large.png" alt=""><link rel="stylesheet" href="escaped.css">'), [`${site}/large.png`]: "", [`${site}/escaped.css`]: "\x01".repeat(MOST_BYTES / 5) }; // Each sign of the second takes six when it is sent.
    await withPage(files, ({ findings }) => {
      assert.deepEqual(codes(findings).sort(), ["escaped.css", "large.png"].map((name) => ["file-too-large", name]));
      assert.ok(findings.every((f) => f.severity === "block" && /50 MB/.test(f.detail)));
    }, { prepare: sparse("large.png") });
    await assert.rejects(withPage(page("<p>Text</p>"), () => {}, { prepare: sparse("index.html") }), /index\.html.*50 MB/);
  });

  test("a file that cannot be read is named", { skip: process.platform === "win32" || process.getuid() === 0 }, () =>
    withPage({ ...page('<img src="locked.svg" alt="">'), [`${site}/locked.svg`]: square() }, ({ findings }) => {
      assert.deepEqual(codes(findings), [["file-missing", "locked.svg"]]);
      assert.match(findings[0].detail, /cannot be read/);
    }, { prepare: (project) => chmodSync(join(project, site, "locked.svg"), 0) }));

  test("no address ends the process or lets the page hang", { skip: process.platform === "win32" || process.getuid() === 0 }, () => {
    const addresses = ["a%00b.png", `${"x".repeat(300)}.png`, "loop.png", "locked/a.png", "%2F.png"];
    const prepare = (project) => {
      symlinkSync("loop.png", join(project, site, "loop.png"));
      mkdirSync(join(project, site, "locked"));
      chmodSync(join(project, site, "locked"), 0);
    };
    return withPage(page(addresses.map((address) => `<img src="${address}" alt="">`).join("")), ({ findings }) => {
      assert.deepEqual(findings.map((f) => [f.code, f.severity]), addresses.map(() => ["file-missing", "block"]));
    }, { prepare });
  });

  test("a font of the theme that cannot be read is named", { skip: process.platform === "win32" || process.getuid() === 0 }, () =>
    withPage(page("<p>Text</p>"), ({ findings }) => {
      assert.deepEqual(findings.map((f) => f.code).sort(), ["file-missing", "font-failed"]);
      assert.match(findings.find((f) => f.code === "file-missing").text, /bitter-latin-700-normal\.woff2$/);
    }, { prepare: (project) => chmodSync(join(project, "design-system/fonts/bitter-latin-700-normal.woff2"), 0) }));

  test("files outside the package are named, however the page reaches them", async () => {
    const outside = '<img src="../../secret.png" alt=""><img src="/etc/nothing.png" alt=""><img src="link.svg" alt=""><img src="folder/a.svg" alt=""><img src="file:///etc/nothing.png" alt="">';
    const prepare = (project) => {
      mkdirSync(join(project, "other"));
      writeFileSync(join(project, "other/a.svg"), square());
      symlinkSync(join(project, "other/a.svg"), join(project, site, "link.svg"));
      symlinkSync(join(project, "other"), join(project, site, "folder"));
    };
    await withPage(
      { ...page(outside), "secret.png": "x" },
      ({ findings }, { project }) => assert.deepEqual(codes(findings).sort(), ["/etc/nothing.png", "file:///etc/nothing.png", "folder/a.svg", "link.svg", join(project, "secret.png")].sort().map((text) => ["outside-package", text])),
      { prepare },
    );
  });

  test("a link inside the package that stays there is fine", () =>
    withPage({ ...page('<img src="link.svg" alt="">'), [`${site}/a.svg`]: square() }, (session) => none(session), { prepare: (project) => symlinkSync("a.svg", join(project, site, "link.svg")) }));

  test("only HTML, CSS, images and fonts are served", () =>
    withPage({ ...page('<video src="a.mp4"></video><link rel="stylesheet" href="notes.md">'), [`${site}/a.mp4`]: "x", [`${site}/notes.md`]: "x" }, ({ findings }) => assert.deepEqual(codes(findings).sort(), [["blocked-resource", "a.mp4"], ["blocked-resource", "notes.md"]])));

  test("a damaged font of the system is named", () =>
    withPage(page("<p>Text</p>"), ({ findings }) => assert.deepEqual(codes(findings), [["font-failed", "Bitter 700"]]), { prepare: (project) => writeFileSync(join(project, "design-system/fonts/bitter-latin-700-normal.woff2"), "wOF2 but no font") }));
});

describe("page session: network", () => {
  test("every address on the network is blocked and named once", () => {
    const head = '<style>@import "https://example.com/import.css"; body { background: url(https://example.com/ground.png) }</style><link rel="stylesheet" href="https://example.com/theme.css"><link rel="canonical" href="https://example.com/">';
    return withPage(page('<a href="https://example.com/next">Next</a><img src="https://example.com/a.png" alt=""><img src="https://example.com/a.png" alt="">', head), ({ findings }) => {
      assert.deepEqual(codes(findings).sort(), ["a.png", "ground.png", "import.css", "theme.css"].map((name) => ["blocked-resource", `https://example.com/${name}`]));
    });
  });

  test("hints open no connection and are named", async () => {
    let connections = 0;
    const server = createServer((socket) => {
      connections++;
      socket.on("error", () => {});
      socket.destroy();
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const hints = ["preconnect", "dns-prefetch", "prerender", "prefetch", "modulepreload", "manifest"];
    try {
      await withPage(page("<p>Text</p>", hints.map((rel) => `<link rel="${rel}" href="http://localhost:${port}/${rel}">`).join("")), async ({ page: opened, findings }) => {
        await opened.waitForTimeout(500);
        assert.deepEqual(codes(findings).sort(), hints.map((rel) => ["blocked-resource", `http://localhost:${port}/${rel}`]).sort());
      });
      assert.equal(connections, 0);
    } finally {
      server.close();
    }
  });
});

describe("page session: active content", () => {
  const act = "document.title = 'After'";
  const active = {
    "a script": [`<script>${act}</script>`, /^<script>document\.title/],
    "a script file": ['<script src="menu.js"></script>', /^<script src="menu\.js">/],
    "a block of data": ['<script type="application/ld+json">{}</script>', /ld\+json/],
    "an inline handler": [`<img src="" alt="" onerror="${act}">`, /^onerror="document\.title.* on <img>$/],
    "an iframe": [`<iframe srcdoc="<script>parent.${act}</script>"></iframe>`, /^<iframe/],
    "an iframe from the network": ['<iframe src="https://example.com/"></iframe>', /^<iframe src="https:\/\/example\.com\/"/],
    "an object": ['<object data="a.svg"></object>', /^<object/],
    "an embed": ['<embed src="https://example.com/">', /^<embed/],
    "a refresh": ['<meta http-equiv="Refresh" content="0;url=next.html">', /^<meta http-equiv="Refresh"/],
    "a refresh to an empty page": ['<meta http-equiv="refresh" content="0;url=about:blank">', /about:blank/],
    "a refresh of itself": ['<meta http-equiv="refresh" content="0">', /^<meta/],
    "a policy of its own": ['<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; require-trusted-types-for \'script\'">', /Content-Security-Policy/],
    "a javascript address": [`<a href=" java&#10;script:${act}">Go</a>`, /^href=.* on <a>$/],
    "a script in a drawing": [square("", `<script>${act}</script>`), /^<script/],
    "an animated address": [square("", `<a><animate attributeName="href" values="#a;javascript:${act}"/></a>`), /^values=.* on <animate>$/],
  };
  for (const [label, [html, text]] of Object.entries(active))
    test(`${label} does nothing and is named`, () =>
      withPage({ ...page(`<h1>Here</h1>${html}`), [`${site}/a.svg`]: square() }, async ({ page: opened, findings }) => {
        await opened.waitForTimeout(150);
        assert.deepEqual(findings.map((f) => f.code), ["page-active"]);
        assert.match(findings[0].text, text);
        assert.equal(await opened.title(), "Before");
        assert.equal(await opened.textContent("h1"), "Here");
      }));

  // Ways to hide something from the check that were possible or tried once. Each has to block, whatever it is called.
  const handler = '<img alt="" onerror="1">';
  const behind = (html) => `<noscript><!--</noscript>${html}--></noscript>`; // A browser with scripts reads <noscript> as text, one without reads elements.
  const escaped = (html) => html.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  const names = ["attributes", "localName", "outerHTML", "getAttribute", "hasAttribute", "content", "querySelectorAll", "shadowRoot", "action", "submit"];
  const elsewhere = '<base href="http://kit.invalid/">';
  const hint = '<link rel="preconnect" href="//example.com/">';
  const shift = "\x1b$B"; // Begins two-byte characters in ISO-2022-JP, which can swallow markup.
  const drawing = (content, before = "") => ({ [`${site}/index.html`]: document('<img src="a.svg" alt="">'), [`${site}/a.svg`]: Buffer.concat([Buffer.from(before), Buffer.from(square("", content))]) });
  const tricks = {
    "a handler behind <noscript>": [page(behind(handler)), "page-markup"],
    "a handler on the body, behind <noscript>": [page(behind('<body onload="1">')), "page-markup"],
    "a handler on the root element, behind <noscript>": [page(behind('<html onclick="1">')), "page-markup"],
    "a handler in nested templates": [page(`<template><template>${handler}</template></template>`), "page-markup"],
    "a handler in a closed shadow root": [page(`<div><TEMPLATE shadowrootmode="closed">${handler}</TEMPLATE></div>`), "page-markup"],
    "a template behind a comment that ends early": [page(`<!--><template>${handler}</template>-->`), "page-markup"],
    "a template from an entity": [drawing("&t;", '<!DOCTYPE svg [<!ENTITY t "&#60;template xmlns=\'http://www.w3.org/1999/xhtml\'>&#60;script/>&#60;/template>">]>'), "page-markup"],
    "a script from an entity": [drawing("&t;", '<!DOCTYPE svg [<!ENTITY t "&#60;script/>">]>'), "page-active"],
    "a handler in an embedded page": [page(`<iframe srcdoc="${escaped(behind(handler))}"></iframe>`), "page-active"],
    "a form whose fields have the names of properties": [page(`<form onsubmit="1">${names.map((name) => `<input name="${name}">`).join("")}</form>`), "page-active"],
    "pictures with the names of properties": [page(`${["fonts", "images", "documentElement", "querySelectorAll", "createTreeWalker"].map((name) => `<img name="${name}" alt="">`).join("")}${handler}`), "page-active"],
    "a base in a template": [page("", `<template>${elsewhere}</template>${hint}`), "page-markup"],
    "a base in a drawing": [page(`<svg>${elsewhere}</svg>`, hint), "page-markup"],
    "a base in an embedded page": [page(`<iframe srcdoc="${escaped(elsewhere)}"></iframe>`, hint), "page-active"],
    "another encoding": [page("", '<meta charset="iso-2022-jp">'), "page-encoding"],
    "another encoding without quotes": [page("", "<meta a=b\" c=\">\" CharSet = shift_jis>"), "page-encoding"],
    "another encoding in http-equiv": [page("", '<meta http-equiv="Content-Type" content="text/html; charset=iso-2022-jp">'), "page-encoding"],
    "another encoding with character references": [page("", '<title><meta http-equiv="Content-Type" content="text/html; ch&#97;rset&equals;iso-2022-jp"></title>'), "page-encoding"],
    "another encoding for a style sheet": [page("", '<link rel="stylesheet" href="theme.css" charset="iso-2022-jp">'), "page-encoding"],
    "signs that change the encoding": [page(`${shift}<p>Text</p>`), "page-encoding"],
    "a page in UTF-16": [{ [`${site}/index.html`]: Buffer.from(`\ufeff${document(handler)}`, "utf16le") }, "page-encoding"],
    "a page in UTF-16 without a mark": [{ [`${site}/index.html`]: Buffer.from(document(handler), "utf16le") }, "page-encoding"],
    "a page in Latin-1": [{ [`${site}/index.html`]: Buffer.from(document("Möwe"), "latin1") }, "page-encoding"],
    "a drawing in another encoding": [drawing("", '<?xml version="1.0" encoding="ISO-2022-JP"?>'), "page-encoding"],
    "a style sheet in another encoding": [{ ...page("", '<link rel="stylesheet" href="a.css">'), [`${site}/a.css`]: '@charset "iso-2022-jp";' }, "page-encoding"],
  };
  for (const [label, [files, code]] of Object.entries(tricks))
    test(`blocked: ${label}`, () => withPage(files, ({ findings }) => assert.ok(findings.some((f) => f.code === code && f.severity === "block"), JSON.stringify(findings))));

  const svg = `data:image/svg+xml,${encodeURIComponent(square("", "<script>1</script>"))}`;
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const styled = (css) => page('<p style="font-family: x">Text</p>', `<style>${css}</style>`);
  const inData = {
    "a drawing": page(`<img src="${svg}" alt="">`),
    "a picture": page(`<img src="${png}" alt="">`),
    "a picture far down": page(`<div style="height: 30000px"></div><img loading="lazy" src="${png}" alt="">`),
    "a set of pictures": page(`<img srcset="${svg} 1x" alt="">`),
    "<use>": page(`<svg><use href="${svg}#a"/></svg>`),
    "a style": styled(`p { background: url(${png}) }`),
    "a style with escapes": styled(`p { background: url("\\64 ata\\3a image/svg+xml,\\25 3Csvg/%3E") }`),
    "a style attribute": page(`<p style="background: url(${svg})">Text</p>`),
    "a style sheet with a picture": { ...page("<p>Text</p>", '<link rel="stylesheet" href="a.css">'), [`${site}/a.css`]: `p { background: url("${svg}") }` },
    "an imported style sheet": styled('@import "data:text/css,p{}";'),
    "a linked style sheet": page("", '<link rel="stylesheet" href="data:text/css,p{}">'),
    "a font": styled("@font-face { font-family: x; src: url(data:font/woff2;base64,AAAA) }"),
  };
  for (const [label, files] of Object.entries(inData))
    test(`a data address is refused: ${label}`, () =>
      withPage(files, async ({ page: opened, findings }) => {
        const [refused, ...others] = findings.filter((f) => f.code !== "font-failed"); // A font that was refused has failed too.
        assert.deepEqual([refused.code, refused.severity, others], ["data-address", "block", []]);
        assert.match(refused.text, /^data: \((img|style|font)-src/);
        assert.ok(await opened.evaluate(() => [...globalThis.document.images].every((image) => image.naturalWidth === 0)));
      }));

  test("the file is named if the browser knows it", () => withPage(page(`<img src="${png}" alt="">`), ({ findings }) => assert.match(findings[0].detail, /index\.html, line 1/)));

  for (const [label, content] of [
    ["an animation that sets a handler", '<set attributeName="onclick" to="1"/>'],
    ["an animation of a handler", '<animate attributeName=" onload" values="1;2"/>'],
  ])
    test(`${label} is active`, () => withPage(page(square("", content)), ({ findings }) => assert.deepEqual(findings.map((f) => f.code), ["page-active"])));

  test("a drawing with a style sheet of its own is active", () =>
    withPage(drawing("", '<?xml-stylesheet type="text/xsl" href="a.xsl"?>'), ({ findings }) => {
      assert.deepEqual(findings.map((f) => f.code), ["page-active"]);
      assert.match(findings[0].text, /^<\?xml-stylesheet/);
    }));

  test("no input takes long to read", async () => {
    const million = (part, end = "") => part.repeat(Math.ceil(1e6 / part.length)) + end;
    const parts = ["<?xml ", "charset=", "charset ", "encoding=", "encoding ", "@charset ", '@charset"', " ", '"', "&#", "&#1", "&#x", "<", "<a", "a."];
    const inputs = [...parts.flatMap((part) => [million(part), `<?xml ${million(part)}`, `charset=${million(part, '"')}`]), `charset${" ".repeat(1e6)}`, `<?xml encoding${" ".repeat(1e6)}`];
    for (const input of inputs) {
      const started = performance.now();
      for (const type of [HTML, SVG, CSS]) isOtherEncoding(Buffer.from(input), type);
      assert.ok(performance.now() - started < 2000, JSON.stringify(input.slice(0, 40)));
    }
    const started = performance.now();
    await withPage({ ...page(million("<a onclick=1><ns:"), "<style>/*"), [`${site}/x.css`]: "" }, () => {});
    const handlers = Array.from({ length: 40000 }, (_, i) => `<a onclick="${i}">`).join("");
    await withPage(page(handlers), ({ findings }) => assert.equal(findings.length, 40000));
    assert.ok(performance.now() - started < 60000, `${performance.now() - started} ms`);
  });

  test("nested objects take no longer than others, and each is named by its start", async () => {
    const started = performance.now();
    await withPage(page('<object>'.repeat(9000)), ({ findings }) => assert.deepEqual(codes(findings.filter((f) => f.code === "page-active")), [["page-active", '<object>']]));
    assert.ok(performance.now() - started < 6000, `${performance.now() - started} ms`);
  });

  test("what a page cannot have is named by its element", () =>
    withPage(page("<template></template><p>Text</p><noscript>Text</noscript>", "<base target=_blank>"), ({ findings }) => assert.deepEqual(codes(findings).sort(), ["<base>", "<noscript>", "<template>"].map((text) => ["page-markup", text]))));

  test("UTF-8 is fine, with and without a mark or a declaration", () => {
    const files = {
      [`${site}/index.html`]: `\ufeff${document('<p>Möwe 約 🚢 &lt;template&gt;</p><img src="a.svg" alt="">', '<meta http-equiv="content-type" content="text/html;charset=UTF-8"><link rel="stylesheet" href="a.css">')}`,
      [`${site}/a.svg`]: `<?xml version="1.0" encoding="UTF-8"?>\n${square("", "<text>約</text>")}`,
      [`${site}/a.css`]: '@charset "utf-8";\np::after { content: "約" }',
    };
    return withPage(files, async (session) => {
      none(session);
      assert.equal(await session.page.evaluate(() => getComputedStyle(globalThis.document.querySelector("p"), "::after").content), '"約"');
      assert.match(await session.page.textContent("p"), /^Möwe 約 🚢/);
    });
  });

  test("an ordinary form gives no finding", () =>
    withPage(page('<form action="send.html" method="post"><label>Name <input name="name"></label><input type="hidden" name="action" value="send"><button name="submit">Send</button></form>'), async (session) => {
      const address = session.page.url();
      await session.page.click("button", { timeout: 5000 });
      assert.equal(session.page.url(), address);
      none(session);
    }));

  test("a script in a file with a drawing is named with the file", () =>
    withPage({ ...page('<img src="a.svg" alt="">'), [`${site}/a.svg`]: square('onload="1"') }, ({ findings }) => {
      assert.deepEqual(codes(findings), [["page-active", 'onload="1" on <svg>']]);
      assert.match(findings[0].detail, /a\.svg/);
    }));

  test("words that only look active are fine", () =>
    withPage(page('<!-- <script> --><p title="javascript: an introduction">onclick="x" &lt;script&gt;</p>', '<meta http-equiv="Content-Type" content="text/html; charset=utf-8">'), (session) => none(session)));

  test("the file is served with the policy", () =>
    withPage(page("<p>Text</p>"), async ({ page: opened }) => assert.match(await opened.evaluate(async () => (await fetch(location.href)).headers.get("content-security-policy")), /(^|; )script-src 'none'(;|$)/)));
});

test("clicks and forms lead nowhere", () => {
  const targets = ['href="next.html"', 'href="index.html"', 'href="about:blank"', 'href="https://example.com/"', 'href="next.html" target="_blank"', 'href="about:blank" target="_blank"', 'href="next.html" download'];
  const forms = ['action="next.html"', 'action="https://example.com/" method="post"', 'action="about:blank"', 'action="next.html" target="_blank"'];
  const body = [...targets.map((a) => `<p><a ${a}>Go</a></p>`), ...forms.map((f) => `<form ${f}><button>Go</button></form>`), '<a href="#end">Down</a><h1 id="end">Here</h1>'].join("");
  return withPage({ ...page(body), [`${site}/next.html`]: document("Next") }, async (session) => {
    const address = session.page.url();
    for (const target of await session.page.locator("p a, button").all()) {
      await target.click({ timeout: 5000 });
      await session.page.waitForTimeout(100);
      assert.equal(session.page.url(), address);
      assert.equal(await session.page.textContent("h1"), "Here");
    }
    assert.equal(session.page.context().pages().length, 1);
    await session.page.click('[href="#end"]');
    assert.equal(session.page.url(), `${address}#end`);
    none(session);
  });
});

describe("page session: modes and worlds", () => {
  const ground = "<style>body { background: var(--color-surface); transition: background 5s }</style>";
  const shown = (session) => styleOf(session, "body", "background-color");

  test("light and dark differ, and worlds too", async () => {
    const files = page("<p>Text</p>", `<link rel="stylesheet" href="theme.css">${ground}`);
    const seen = {};
    for (const world of ["stone", "water"])
      for (const mode of ["light", "dark"])
        await withPage(files, async (session, { system }) => {
          none(session);
          assert.equal(await styleOf(session, "body", "--color-text"), system.roles[world][mode].text);
          seen[`${world} ${mode}`] = await shown(session);
        }, { name: "quarry", mode, world });
    assert.notEqual(seen["stone light"], seen["stone dark"]);
    assert.notEqual(seen["water light"], seen["water dark"]);
  });

  test("without a world the page keeps its own", () =>
    withPage({ [`${site}/index.html`]: document("<p>Text</p>").replace("<html", '<html data-world="water"') }, async (session, { system }) => assert.equal(await styleOf(session, "p", "--color-accent"), system.roles.water.light.accent), { name: "quarry" }));

  test("a mode or world the system does not have is an error of the call", async () => {
    await assert.rejects(withPage(page(""), () => {}, { mode: "dark" }), /main.*dark/);
    await assert.rejects(withPage(page(""), () => {}, { world: "stone" }), /stone/);
  });
});

test("a file that is no page of the package is an error of the call", async () => {
  await assert.rejects(withPage({ "index.html": document(""), [`${site}/x.css`]: "" }, () => {}, { file: "index.html" }), /outside/);
  await assert.rejects(withPage({ [`${site}/a.md`]: "x" }, () => {}, { file: `${site}/a.md` }), /a\.md/);
  const prepare = (project) => symlinkSync(join(project, "index.html"), join(project, site, "index.html"));
  await assert.rejects(withPage({ "index.html": document(""), [`${site}/x.css`]: "" }, () => {}, { prepare }), /outside/);
  await assert.rejects(withPage({ [`${site}/x.css`]: "" }, () => {}), /index\.html cannot be read.*ENOENT/);
  if (process.platform !== "win32" && process.getuid() !== 0) await assert.rejects(withPage(page(""), () => {}, { prepare: (project) => chmodSync(join(project, site, "index.html"), 0) }), /index\.html cannot be read.*EACCES/);
  assert.equal(browser.contexts().length, 0);
});

test("axe-core answers, also in a page with a policy of its own", () =>
  withPage(page('<img src="a.svg">', '<meta http-equiv="Content-Security-Policy" content="script-src \'none\'; require-trusted-types-for \'script\'">'), async ({ page: opened }) => {
    await opened.evaluate(readFileSync(join(libraryPath(undefined, "axe-core"), "axe.min.js"), "utf8"));
    const { violations } = await opened.evaluate(() => globalThis.axe.run());
    assert.ok(violations.some(({ id }) => id === "image-alt"));
  }, { width: 320 }));

test("a picture opens without a system, and its colors can be read", async () => {
  const { project } = copySystem("quarry");
  const file = join(project, "a.svg");
  writeFileSync(file, square("", '<rect width="8" height="8" fill="rgb(1,2,3)"/><image href="https://example.com/a.png"/><script>1</script>'));
  const session = await openFile(browser, { file, packageDir: project, width: 100 });
  try {
    assert.deepEqual(session.findings.map((f) => f.code).sort(), ["blocked-resource", "page-active"]);
    const pixel = await session.page.evaluate(async () => {
      const image = new Image();
      image.src = location.href;
      await image.decode();
      const context = new OffscreenCanvas(8, 8).getContext("2d");
      context.drawImage(image, 0, 0);
      return [...context.getImageData(4, 4, 1, 1).data];
    });
    assert.deepEqual(pixel, [1, 2, 3, 255]);
  } finally {
    await session.close();
  }
});
