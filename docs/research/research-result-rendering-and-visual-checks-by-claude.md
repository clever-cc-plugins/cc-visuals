# Rendering, Checking and Animating AI-Written Designs: A Cross-Platform Toolchain Report (December 2026)

**Bottom line:** Use HTML/CSS with inline SVG as the source format, and drive one headless Chromium through Playwright (Apache-2.0) for PNG/JPG, short PDFs, frame-exact video capture and nearly all automated checks. Add a dependency-light SVG path (resvg + Typst) as the lighter alternative, and avoid Remotion as a default because its license is not open source.

## TL;DR

- **One engine, one source:** HTML/CSS + inline SVG rendered by Playwright-controlled Chromium (Playwright 1.66.1, 18 Dec 2026, bundling Chromium 161) gives automatic line breaking, real layout, DOM-level geometry for checks, vector PDF with optional tags/outline, and deterministic frame capture for MP4 via ffmpeg — from one file the model writes.
- **Lighter alternative:** pure SVG rendered by resvg (0.50.0, 11 Nov 2026) for images and Typst (0.15.1, 17 Jul 2026, tagged PDF by default, PDF/UA‑1) for PDFs — two single binaries, no browser — at the cost of manual line breaking and much weaker automated checks.
- **Avoid as defaults:** Remotion (proprietary "Remotion License"; companies of 4+ people pay $25/seat/month or $0.01/render with a $100 monthly minimum), Paged.js (its project blog says the 0.5 branch now receives only maintenance and contributor merge requests, with new work moved to a "pagedNG" branch), and anything that needs system Cairo/Pango on Windows (CairoSVG, WeasyPrint) unless the user opts in; prefer HyperFrames (Apache-2.0) or your own Playwright frame loop for video.

---

## Key Findings

1. **Source format.** HTML/CSS is the better primary source for model-written designs: it wraps text automatically, lays out with flex/grid, reuses a fixed frame through CSS custom properties and templates, and exposes geometry for checks. Pure SVG is better only when the design must open natively in Inkscape/Illustrator/Affinity/Figma. *(Engineering judgement, supported by the tool capabilities below.)*
2. **Rendering.** Chromium is the fidelity reference for HTML/CSS. resvg is the best non-browser SVG renderer and is actively maintained (0.48.0 moved its text stack to skrifa/harfrust;\[1\] 0.49.0 added `--query-bbox`;\[2\] 0.50.0 added a parsing depth limit).\[3\] Satori is useful only for constrained "OG-image" style layouts.
3. **PDF.** Chromium PDF is vector, embeds fonts, and can emit tagged PDF and bookmarks, but is not a PDF/UA validator. For certified accessibility, Typst (PDF/UA‑1)\[4\] or WeasyPrint (70.0, PDF/UA and PDF/A variants) are stronger;\[5\] Vivliostyle is the most capable maintained CSS‑paged‑media engine on top of Chromium.
4. **Video.** Deterministic frame-by-frame capture (pause all animations, seek to `t = frame / fps`, screenshot, pipe to ffmpeg) is the correct architecture. HyperFrames packages exactly this approach under Apache-2.0.\[6\]
5. **Checks.** Most layout defects (overflow, clipping, overlap, safe zones, small text, wrong fonts, off-palette colors, runts) are detectable deterministically from the DOM; contrast over images needs pixel sampling.\[7\] Vision models are a second layer, not a replacement: peer-reviewed tests show they are poor at precise geometry.\[8\]

---

## 1. SOURCE FORMAT

### Comparison

| Criterion | Pure SVG | HTML/CSS | HTML with inline SVG |
|---|---|---|---|
| Automatic line breaking | No in SVG 1.1; the model must break lines manually with `<tspan>` (SVG 2 `inline-size` support in non-browser renderers: **not verified**) | Yes, with hyphenation, `text-wrap: balance/pretty` in Chromium | Yes (text in HTML, graphics in SVG) |
| Layout | Absolute coordinates only | Flexbox, grid, `@page` | Both |
| Reusable fixed frame | `<use>`/`<symbol>`, copy-paste templates | CSS variables + template HTML + one shared stylesheet | Best: frame in CSS, artwork as SVG symbols |
| Editing in Inkscape / Illustrator / Affinity / Figma | Native import (text stays editable if it is real `<text>`) | Not importable as such | Export a vector PDF or SVG first (see below) |
| Version control | Text, diffs well if formatted | Text, diffs well | Text, diffs well |
| Reliability of model output | Coordinate arithmetic errors, overflowing text, no wrap | Fewer geometric errors; layout engine absorbs text-length variation | Same as HTML |
| Automated checks | Limited (bbox via `--query-bbox` in resvg 0.49+) | Full DOM geometry, computed styles, rendered fonts | Full |

### Position

- **Recommended source: HTML/CSS with inline SVG** for illustrations, icons and decorative shapes. Text belongs in HTML, not in SVG `<text>` and never in `<foreignObject>` (editors and non-browser renderers do not support `foreignObject` reliably — engineering judgement).
- **Keep a fixed frame as code:** one `frame.css` with page size, safe-zone insets, palette and type scale as custom properties; each design is a small HTML file that imports it. The model then changes content, not geometry.
- **Editability path:** for designers who want to continue in Inkscape, Illustrator or Affinity, export a vector PDF from Chromium (all three can import PDF) or produce an SVG export. Figma imports SVG natively; HTML import into Figma relies on third‑party plugins (**not verified**). Accept that the round trip is one-way: edits made in a design tool do not flow back into the HTML.
- **Version control:** keep fonts and images as separate files referenced by relative paths, not base64 data URIs (diffs become unreadable); keep one design per file; format HTML/SVG deterministically (e.g. Prettier) so the model's edits produce minimal diffs.

```html
<!-- post-01.html : one design = small file on top of a shared frame -->
<link rel="stylesheet" href="../frame/frame-4x5.css">
<main class="frame" data-safe-zone>
  <h1 class="headline">Seven ways to cut render time</h1>
  <p class="body">Short supporting sentence that wraps by itself.</p>
  <svg class="art" viewBox="0 0 100 100" aria-hidden="true"><use href="../frame/icons.svg#spark"/></svg>
</main>
```

```css
/* frame-4x5.css */
@font-face { font-family: "Brand Sans"; src: url("../fonts/BrandSans[wght].woff2") format("woff2"); font-display: block; }
:root { --w: 1080px; --h: 1350px; --safe: 64px; --ink: #111; --accent: #e4572e; --paper: #fbf7f2; }
@page { size: 1080px 1350px; margin: 0; }
html, body { margin: 0; }
.frame { width: var(--w); height: var(--h); box-sizing: border-box; padding: var(--safe);
         background: var(--paper); color: var(--ink); font-family: "Brand Sans", sans-serif; overflow: hidden; }
```

---

## 2. RENDERING TO IMAGES

### Tool comparison (versions as of 24 Dec 2026)

| Tool | Current version (date) | License | Input | Fidelity / features | Install effort (Linux / macOS / Windows) | Maintenance |
|---|---|---|---|---|---|---|
| **Playwright** (Chromium) | 1.66.1 (18 Dec 2026), Chromium 161.0.8219.4\[9\]\[10\] | Apache-2.0 (**license not re-verified in this research**) | HTML/CSS/SVG/JS | Reference-grade CSS and SVG; web fonts; screenshots PNG/JPEG | `npx playwright install --only-shell` downloads the headless shell;\[11\] Node 22+ required since 1.65\[12\] | Monthly minors (1.63 Sep, 1.64 Oct, 1.65 Nov, 1.66 Dec 2026)\[13\] |
| **Puppeteer** | 25.x (25.16.0 cited in Nov 2026 docs comparisons; exact latest **not verified**)\[14\] | Apache-2.0 (**not re-verified**) | Same | Same engine; tagged PDF on by default\[15\] | Downloads Chrome for Testing | Active |
| **Installed Chrome / Edge** | User's version | Proprietary binaries | Same | Same engine, but "new headless" can differ from the headless shell\[16\] | Zero download via Playwright `channel: 'chrome'` / `'msedge'`; enterprise policies may block automation\[16\] | Vendor |
| **resvg** | 0.50.0 (11 Nov 2026)\[3\] | Apache-2.0 OR MIT (**not re-verified**) | SVG only | Very high SVG 1.1 fidelity + parts of SVG 2; no CSS layout, no HTML; text via skrifa/harfrust since 0.48.0\[1\] | Single static binary or Rust crate; Python binding `resvg-py` 0.5.0 (24 Aug 2026); Node binding `resvg-js` lags (2.7.0-alpha series, Jan 2026)\[17\]\[18\] | Active (Linebender) |
| **librsvg** (`rsvg-convert`) | 2.63.x (2.63.4 reported 24 Oct 2026; **not verified against GNOME GitLab**, whose tags list 2.61.5 on 25 Sep 2026 for the stable branch)\[19\]\[20\] | LGPL-2.1-or-later (**not re-verified**) | SVG + CSS stylesheets | Good; SVG2 text stack in progress\[21\] | Easy on Linux; Homebrew on macOS; awkward on Windows | Active (GNOME) |
| **Inkscape CLI** | 1.4.4 (6 May 2026)\[22\] | GPL (exact version **not verified**) | SVG | Good, but rendering tuned for editing; slow start-up | Large GUI install on every OS | Active, slow cadence |
| **CairoSVG** | 2.9.1 (7 Sep 2026)\[23\] | LGPL-3.0-or-later\[24\] | SVG | Partial SVG support; PDF/PS/PNG output\[23\] | `pip` package but needs system Cairo — painful on Windows | Maintained (Kozea/CourtBouillon) |
| **Satori** | 0.67.1 (18 Dec 2026)\[25\] | MPL-2.0 (**not re-verified**) | JSX / HTML-like objects → SVG | CSS subset; README now lists Flexbox, Grid and block layout via Taffy, while August 2026 third-party summaries still describe it as flexbox-only — treat grid support as new\[26\]\[27\] | npm, pure JS/WASM | Very active (several releases per week in Dec 2026)\[25\] |

### Assessment

- **Fidelity:** Chromium is the only option that renders arbitrary model-written HTML/CSS correctly. resvg is the best choice when the source is pure SVG: it is deterministic, fast to start, and has no system dependencies. librsvg and CairoSVG add Cairo/Pango system dependencies for no fidelity gain over resvg; Inkscape is the wrong tool for batch rendering.
- **Fonts:** Chromium honours `@font-face` with local files; resvg and Typst take explicit font directories, so you can ignore system fonts. Satori requires every font to be passed in as data.\[27\]
- **Color:** all of these produce sRGB raster output. Wide-gamut CSS colors (`oklch()`, `color(display-p3 …)`) are gamut-mapped on capture; whether PNGs are ICC-tagged is **not verified** — treat outputs as sRGB and keep the palette in sRGB.
- **Speed:** no benchmark was run for this report (**not measured**). Engineering expectation: resvg renders a typical poster in tens of milliseconds; Chromium costs one browser launch (~1 s) and then roughly 50–300 ms per screenshot, so reuse one browser per batch.
- **Install size:** Playwright's docs give an example of about 281 MB on disk for full Chromium on macOS;\[16\] no size is documented for the headless shell (**not verified**). The resvg binary is a few MB (**not verified**).

```js
// render.mjs — PNG/JPG from HTML with Playwright (Node 22+)
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
const [input, out = 'out.png', scale = '2'] = process.argv.slice(2);
const browser = await chromium.launch(); // headless shell; or { channel: 'chrome' } to reuse installed Chrome
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: Number(scale) });
await page.goto(pathToFileURL(input).href, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png', quality: out.endsWith('.jpg') ? 92 : undefined });
await browser.close();
```

```bash
# Pure-SVG path with resvg: ignore system fonts, use the project's fonts only (CLI flag names from resvg --help; not re-verified)
resvg --skip-system-fonts --use-fonts-dir ./fonts --width 2160 design.svg design.png
resvg --query-bbox design.svg   # 0.49.0+: drawing bounding box without rasterizing
```

---

## 3. RENDERING TO PDF

### Comparison

| Engine | Version (date) | License | Vector | Fonts | Tagged / PDF/UA | Page control | Notes |
|---|---|---|---|---|---|---|---|
| **Chromium `page.pdf()`** (Playwright/Puppeteer) | Chromium 161 via Playwright 1.66.1 | Apache-2.0 wrappers | Yes | Embedded, subset (**subsetting not re-verified**) | `tagged` and `outline` options; Puppeteer defaults `tagged: true` (pptr.dev PDFOptions for v26.3.0, where the option is marked experimental), Playwright defaults both to `false` (options added in Playwright 1.42). Tagged ≠ PDF/UA conformance | `@page size`, `preferCSSPageSize`, page breaks; limited margin boxes | In a ComputingForGeeks test, a 140-line invoice measured 298 KB tagged vs 69 KB untagged; the article says tagging roughly quadruples file size on table-heavy pages |
| **WeasyPrint** | 70.0 (8 Sep 2026)\[28\] | BSD-3-Clause\[5\] | Yes | Embedded; subsetting by default, full embedding optional | PDF/UA-1 and PDF/UA-2 work, PDF/A-1a/2a/3a/4e/4f, output intents (69.0)\[29\]\[30\] | Excellent CSS Paged Media (margin boxes, running headers, counters) | No JavaScript; needs Pango ≥ 1.44; security fixes CVE-2026-49452 (69.0) and CVE-2026-55073 (70.0)\[30\]\[31\]\[32\] |
| **Typst** | 0.15.1 (17 Jul 2026)\[4\] | Apache-2.0 (**not re-verified**) | Yes | Embedded; variable fonts since 0.15\[33\] | Tagged by default; PDF/UA-1; all PDF/A; several standards at once (e.g. PDF/UA-1 + PDF/A-2a); PDF/UA-2 not supported\[34\]\[35\]\[36\] | Native, programmable | Different source language; HTML export still experimental\[34\] |
| **Vivliostyle CLI** | 11.6.1 (10 Dec 2026), Vivliostyle.js 2.47.2\[37\] | AGPL-3.0 (**not re-verified**) | Yes (Chromium) | Chromium | Via Chromium | Very strong CSS Paged Media; PDF/X output documented in 11.4.0\[38\] | Active monthly releases; AGPL copyleft applies if you modify and redistribute it |
| **Paged.js** (`pagedjs-cli`) | 0.4.3 stable, 0.5.0-beta.2 | MIT (**not re-verified**) | Yes (Chromium) | Chromium | Via Chromium | Polyfill for Paged Media | The project blog says the 0.5 branch gets only maintenance and contributor merge requests, with new work on "pagedNG"; old Puppeteer pulls in tar-fs/ws advisories; removed from print-css.rocks tests in 2023 — **avoid** |
| **SVG → PDF** (resvg-based `svg2pdf`, CairoSVG, Inkscape) | CairoSVG 2.9.1; others **not verified** | various | Yes | Embedded | No tags | One SVG = one page | Fine for 4:5 single pages; no structure |

### (a) Short 4:5 social documents (carousels)

**Use Chromium.** Set `@page { size: 1080px 1350px; margin: 0 }`, one `<section>` per page with `break-after: page`, `printBackground: true`, `preferCSSPageSize: true`. The pages are vector, fonts are embedded, and the same HTML drives the PNG export of each slide. Set `tagged: false` for carousels (they are uploaded as images or PDFs to social platforms where tags have no value and add size), but `tagged: true, outline: true` for anything meant to be read as a document.

```js
await page.pdf({ path: 'carousel.pdf', printBackground: true, preferCSSPageSize: true,
                 tagged: false, outline: false });
```

### (b) Long, structured documents

- **Default:** Chromium with semantic HTML (`h1–h6`, lists, tables, `alt`, `lang`), `tagged: true, outline: true`. Tagged output is a basis for an accessibility review, not a PDF/UA certificate.\[14\]
- **When PDF/UA or PDF/A conformance is required:** WeasyPrint (`--pdf-variant pdf/ua-1` or its Python option `pdf_variant`) keeps the HTML source; Typst gives the strongest out-of-the-box accessibility, but requires a second source language. Validate with veraPDF (**version not verified**).
- **Complex books (running heads, footnotes, cross-references):** Vivliostyle CLI, keeping in mind its AGPL license and that it still depends on a browser.

---

## 4. ANIMATION AND VIDEO

### Comparison

| Approach | License (exact) | Source | Determinism | Effort | Audio / captions |
|---|---|---|---|---|---|
| **Own Playwright frame loop + ffmpeg** | Apache-2.0 (Playwright) + FFmpeg (LGPL-2.1-or-later, GPL if built with libx264)\[39\]\[40\] | Same HTML/CSS/SVG | Full, if time is virtualised | Medium (≈150 lines) | Mux with ffmpeg; captions burned in as HTML or soft subtitles |
| **HyperFrames** (HeyGen) | Apache-2.0; no per-render fees or company-size thresholds\[41\] | HTML + CSS + seekable animations (GSAP etc. via adapters)\[6\] | Designed for deterministic MP4\[42\] | Low; `npx hyperframes init`, agent skills\[41\] | Supported (captions skills) |
| **Remotion** | Proprietary "Remotion License" (Terms v5.0): free for individuals, companies of up to 3 people and non-profits; otherwise Company License — $25/seat/month (Creators) or $0.01/render with a $100/month minimum (Automators); Enterprise from $500/month\[43\]\[44\]\[45\] | React components | High | Medium–high (React + bundler) | Mature\[46\] |
| **Motion Canvas** | MIT | TypeScript generators, canvas | High | Medium | Voice-over sync is its strength\[47\]\[48\] |
| **Manim Community** | MIT | Python | High | High (LaTeX/Cairo deps) | Limited\[49\] |
| **Playwright `screencast` / video recording** | Apache-2.0 | Any page | **Not deterministic** (real time) | Low | No |

**Maintenance notes:** Motion Canvas' last stable release is 3.17.2 (14 Dec 2024) and its core is effectively dormant; development continues in MIT forks (Canvas Commons 0.4.0, 24 Sep 2026; Revideo 0.11.0, July 2026).\[47\]\[48\] Manim Community's latest is reported as 0.22.1 (27 Oct 2026; **not verified on PyPI**).\[49\] HyperFrames' newest version is **not verified** (v0.8.27 on 3 Sep 2026 is the last one confirmed by a secondary source).\[50\] Playwright 1.66 added native MP4 screencasts in Chromium,\[51\] which are useful for debugging but run in real time and are not frame-exact.

### Position

- **Remotion is unsuitable as the default** for an MIT plugin used by non-developers: any user working at a company of four or more people would need to buy a license,\[52\] and the plugin cannot check that for them. Offer it only as an opt-in adapter.
- **Use frame-by-frame capture from the same HTML source.** Write animations as Web Animations API / CSS animations (seekable), never with `setTimeout`/`requestAnimationFrame`-driven state, and control time explicitly:

```js
// frames.mjs — deterministic capture: seek every animation, screenshot, pipe PNGs to ffmpeg
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const fps = 30, seconds = 6, W = 1080, H = 1350;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.clock.install({ time: 0 });           // freezes Date/timers for any JS
await page.goto(new URL('anim.html', import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', 'out.mp4']);
for (let f = 0; f < fps * seconds; f++) {
  const t = (f * 1000) / fps;
  await page.evaluate((t) => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), t);
  ff.stdin.write(await page.screenshot({ type: 'png' }));
}
ff.stdin.end(); await browser.close();
```

- **Encoding:** H.264 in MP4 with `yuv420p` and even dimensions is the most widely accepted format for social platforms (engineering judgement). FFmpeg is LGPL-2.1-or-later, but builds that include libx264 are GPL;\[53\]\[54\] the npm package `ffmpeg-static` 5.3.0 is GPL-3.0-or-later,\[55\] and `imageio-ffmpeg` 0.8.2 (27 Nov 2026) is BSD-2-Clause for the wrapper,\[56\] with the license of its bundled binary **not verified**. Invoking a separate ffmpeg executable does not make your MIT code GPL in the usual reading, but redistributing the binary carries GPL obligations (engineering judgement, not legal advice). Simplest: detect a user-installed ffmpeg, otherwise download one on demand with a clear notice.
- **Audio:** `ffmpeg -i video.mp4 -i voice.m4a -c:v copy -c:a aac -shortest final.mp4`.
- **Captions:** burn them in as HTML text driven by the same timeline (identical fonts and checks apply), and additionally write a WebVTT/SRT sidecar or `mov_text` soft subtitle track for accessibility.

---

## 5. FONTS

**Loading without system installation**

- **Chromium:** ship WOFF2/TTF files in the project and reference them via `@font-face` with relative URLs. Use `font-display: block` (or `swap`), **never `optional`**: in a tested setup, `optional` printed the fallback font in PDFs every time, even after awaiting `document.fonts.ready`. A family list without a generic fallback (`font-family: "Inter"` only) came out in Liberation Serif in the same test, so always end the stack with a generic family. Pages opened with `page.setContent()` have origin `about:blank`, so cross-origin font requests need CORS headers — load from `file://` or a local server instead.\[57\]
- **resvg / Typst:** point them at a project font directory and disable system fonts (`--skip-system-fonts --use-fonts-dir` for resvg; `--font-path` and `--ignore-system-fonts` for Typst — flag names **not re-verified**), which makes silent fallback impossible by construction.

**Detecting silent fallback (Chromium)**

`document.fonts` only tells you whether a face loaded, not which font painted the glyphs. The reliable signal is the DevTools Protocol call `CSS.getPlatformFontsForNode`, which returns the fonts Chromium actually used and the glyph count per font.\[58\] Generic-family resolution differs by platform and binary — on Windows, Chrome maps `monospace` to Consolas while the headless shell uses Courier New — which is another reason to bundle every font you use.\[59\]

```js
// fontcheck.mjs — fail when any text node is painted with a non-allowed font
const cdp = await page.context().newCDPSession(page);
await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'body *' });
const allowed = new Set(['Brand Sans', 'Brand Serif']);
for (const nodeId of nodeIds) {
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  for (const f of fonts) if (!allowed.has(f.familyName) && f.glyphCount > 0)
    console.error(`fallback: ${f.familyName} (${f.glyphCount} glyphs) on node ${nodeId}`);
}
```

Caveat: the reported `familyName` is the font's internal name, which may differ from the CSS name (a variable font reported its copyright string as the name in one test), so match on `postScriptName` or keep a mapping.\[60\]

**Missing glyphs:** check coverage before rendering — collect all text, then test each code point against each font's `cmap` with fontTools (MIT). Combine with `CSS.getPlatformFontsForNode` to catch glyphs that fell through to a system font (diacritics, emoji, arrows).\[61\]

**Variable fonts:** supported by Chromium; resvg 0.48.0 fixed the `wght` axis being omitted at default weight; Typst supports variable fonts since 0.15.\[33\] Prefer static instances when the design must be edited in tools with weak variable-font support (engineering judgement).

**Embedding and subsetting:** Chromium and Typst embed subsets automatically; WeasyPrint subsets by default and can embed full fonts. Use `fontTools.subset` (`pyftsubset`) only when you ship fonts to the web or need to slim the plugin.

**Licensing of bundled fonts:** SIL Open Font License 1.1 fonts may be bundled and redistributed with an MIT plugin as long as the OFL text travels with the font files and the fonts are not sold on their own; modified versions must not use Reserved Font Names (whether subsetting counts as modification for RFN purposes: consult the OFL FAQ; **not verified here**). Keep a `fonts/LICENSES` folder and a manifest (family, version, license, source URL). Never bundle commercial fonts; let users point the plugin at their own licensed files.

---

## 6. AUTOMATED CHECKS

All checks below run inside the same Playwright page after rendering, so they cost milliseconds. Opt-in markers (`data-check="text"`, `data-allow-overlap`) reduce false positives considerably.

| Defect | Implementation | Reliability | False positives |
|---|---|---|---|
| **Text overflow / clipping** | For each text element: `scrollWidth > clientWidth` or `scrollHeight > clientHeight`; plus compare `Range.getClientRects()` of its text with the nearest ancestor that has `overflow: hidden/clip` and with the frame | High | Intentional ellipsis (`text-overflow`), negative letter-spacing; whitelist via attribute |
| **Overlapping elements** | Pairwise intersection of `getBoundingClientRect()` of leaf text/image/SVG elements with area > 0 | High for boxes | Intended overlays, text on images, rotated elements (boxes overestimate); require `data-allow-overlap` |
| **Outside safe zone** | Compare rects of all visible content against the inner rectangle defined by `--safe` (platform UI zones as named presets) | High | Background art that is meant to bleed; mark as `data-bleed` |
| **Text too small at phone width** | Effective size = computed `font-size` × (phone display width ÷ design width); e.g. 1080 px design shown ~390 CSS px wide → factor ≈ 0.36, so 28 px becomes ≈ 10 px. Fail below a threshold (suggested 11–12 px effective; **engineering judgement, not a standard**) | High (deterministic) | Legal footnotes; allow per-element override |
| **Contrast on flat areas** | axe-core `color-contrast` rule (WCAG 4.5:1 normal, 3:1 large text) | High | Few; but axe puts text over gradients or images into "incomplete / needs review" rather than pass/fail\[7\]\[62\]\[63\]\[64\]\[65\]\[66\] |
| **Contrast on images/gradients** | Screenshot with text hidden (`visibility:hidden`), sample pixels under each text box, compute WCAG contrast of the text color against the 5th–95th percentile luminance of the region | Medium | Text with shadows/outlines that do provide contrast; busy photos give pessimistic results\[65\] |
| **Wrong fonts** | `CSS.getPlatformFontsForNode` against an allowlist (code above) | High | Internal-name mismatches; map names |
| **Off-palette colors** | Collect computed `color`, `background-color`, `border-*-color`, SVG `fill`/`stroke` from all elements; compare with the palette using ΔE2000 ≤ 2–3 (**threshold is judgement**) | High at DOM level | Opacity/blend modes create legitimate derived colors; pixel-level palette checks are noisy due to anti-aliasing — do not use them |
| **Orphans / widows / runts** | Per paragraph, get line boxes with `Range.getClientRects()`; flag a last line with a single word or < 15% of the column width. For paged output, use CSS `orphans`/`widows` and check page assignment of lines | Medium–high | Short paragraphs by design; headlines (use `text-wrap: balance` instead) |
| **Near-empty pages** | After PDF export: extract text per page (e.g. pypdf, BSD) and/or rasterize pages and measure ink coverage; flag pages with < N characters and < X % ink | High | Intentional full-bleed image pages or section dividers |

```js
// checks.js — evaluated in the page; returns machine-readable findings
() => {
  const out = [], frame = document.querySelector('.frame').getBoundingClientRect();
  const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe'));
  const inner = { l: frame.left + safe, t: frame.top + safe, r: frame.right - safe, b: frame.bottom - safe };
  for (const el of document.querySelectorAll('h1,h2,h3,p,li,span,[data-check="text"]')) {
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
      out.push({ rule: 'overflow', sel: el.className });
    const r = document.createRange(); r.selectNodeContents(el);
    for (const b of r.getClientRects())
      if (!el.closest('[data-bleed]') && (b.left < inner.l || b.top < inner.t || b.right > inner.r || b.bottom > inner.b))
        out.push({ rule: 'safe-zone', sel: el.className, box: [b.left, b.top, b.right, b.bottom] });
    const px = parseFloat(getComputedStyle(el).fontSize) * (390 / frame.width);
    if (px < 11) out.push({ rule: 'small-text', sel: el.className, effectivePx: +px.toFixed(1) });
  }
  return out;
}
```

**Existing libraries:** axe-core (contrast, semantics — MPL-2.0, **license not re-verified**) and Playwright's own assertions cover part of this; no maintained open-source library covering design-specific checks (safe zones, palette, runts) was found in this research, so plan to write these ~300 lines yourself.

---

## 7. REVIEW BY VISION MODELS

### What the evidence says

- **Precise geometry is a weakness.** In the "Vision language models are blind" BlindTest benchmark (Rahmanzadehgervi et al., arXiv 2407.06581; published on 2 Dec 2026 in Communications AI & Computing, vol. 1, DOI 10.1038/s44488-026-00020-0), four state-of-the-art VLMs (including GPT-4o and Gemini 1.5 Pro) were only 58.07 % accurate on average across its seven trivially easy tasks, with Claude 3.5 Sonnet best at 77.84 % per the arXiv v6 abstract; on counting they averaged 51.35 % for overlapping circles, 30.99 % for overlapping pentagons and 73.29 % for nested squares, accuracy was largely invariant to image resolution, and it improved when shapes were spaced further apart. Implication: do not rely on a VLM to decide whether two elements touch, overlap by a few pixels, or are aligned.
- **Layout reasoning lags content understanding.** PPTBench (arXiv 2512.02624, 2025; 958 PowerPoint presentations sourced from government archives and 4,439 samples across Detection, Understanding, Modification and Generation) found that models interpret slide content but fail to produce coherent spatial arrangements, with systematic misalignment and overlap errors.
- **Design critique improves with grounding.** UICrit (UIST 2024; 3,059 critiques of 983 mobile UIs by seven designers) reported a 55 % gain in LLM-generated UI feedback quality using few-shot examples and visual prompting, while noting that LLM evaluation still does not match human evaluators.\[67\]\[68\] Transferred to slides, the UICrit pipeline reached only 0.477 macro-F1 on SlideAudit (UIST 2025, 2,400 slides, where overall F1 across the evaluated variants ranged from 0.331 to 0.655), so critique quality is domain-sensitive.

### What to delegate to a vision model (engineering judgement)

| Reliable enough | Unreliable — use code instead |
|---|---|
| Hierarchy and focal point, "what is read first" | Overlap/touching by a few pixels, alignment to a grid |
| Legibility of text over busy photos (as a second opinion to pixel sampling) | Exact font identification, exact colors / palette compliance |
| Content errors: typos, wrong language, mismatched icon meaning | Counting repeated elements, measuring margins |
| Overall balance, crowding, visual consistency across a carousel | Text overflow hidden by `overflow: hidden` (invisible in the image) |

### Image size and prompting

- Send the design at roughly the size the vendor's model actually consumes; most APIs downscale large images (vendor limits are **not verified in this research**). Practical pattern: one full view with the long edge at about 1,500 px plus 2× crops of text-heavy regions. Given BlindTest's resolution invariance, upscaling does not fix geometric blindness.\[69\]
- Use a **rubric with closed questions** (yes/no + evidence + severity), not "rate this design". Ask for JSON with `criterion`, `verdict`, `bbox` and `confidence`.
- **Set-of-marks:** overlay numbered labels on elements (from the DOM) so the model can refer to "element 7" instead of guessing coordinates — the same idea as UICrit's visual prompting.\[70\]
- **Combine with programmatic findings:** pass the check results in the prompt and ask the model to confirm, dismiss or explain them; let deterministic checks fail the build and the vision model only produce warnings.
- Run at temperature 0, and accept an issue only if it reproduces in 2 of 3 runs (judgement).

```text
You are reviewing a 1080×1350 social post. Elements are labelled [1]…[n].
Programmatic findings: {"small-text":[{"el":7,"effectivePx":9.8}], "contrast-image":[{"el":3,"ratio":2.9}]}
For each criterion answer JSON {criterion, verdict: pass|fail|unsure, elements, evidence, severity 1-3}:
C1 Is there one clear focal point? C2 Is any text hard to read on its background? (confirm/dismiss findings)
C3 Does any text contain typos or wrong language? C4 Do the slides look consistent as a series?
Do not judge pixel alignment, exact colors or fonts.
```

---

## 8. VISUAL REGRESSION TESTS

- **Tooling:** Playwright Test's `expect(page).toHaveScreenshot()` uses pixelmatch; `threshold` (per-pixel YIQ color distance, 0–1) defaults to 0.2; `maxDiffPixels` and `maxDiffPixelRatio` are unset by default, which means a zero-pixel budget; animations are disabled and the caret hidden by default.\[71\]\[72\]\[73\] For non-test scripts, call pixelmatch directly (or odiff for speed; **version not verified**).
- **Thresholds that work in practice (judgement):** keep `threshold: 0.2`, set `maxDiffPixelRatio: 0.001–0.01` for whole designs, compare at the export resolution, and mask volatile regions (`mask`) such as dates.\[74\]\[75\]
- **Across operating systems:** pixel-exact equality is not achievable — font rasterization, hinting and GPU/Skia paths differ by OS, and even Chrome vs the headless shell differ in generic-font mapping. Therefore: (1) keep baselines per OS (Playwright stores snapshots per platform by default; **naming template not re-verified**); (2) bundle all fonts so the only differences are rasterization; (3) for cross-OS comparisons use a perceptual measure (SSIM or a downscaled comparison) plus the DOM geometry diff, which is OS-independent to within about a pixel.
- **Better than pixels for this use case:** store a JSON "layout snapshot" (element boxes, rendered fonts, colors, line counts per paragraph) next to each render and diff that; it pinpoints *what* moved and is stable across OSes. Use pixel diffs only as a final guard.

---

## 9. PACKAGING

**Minimal-setup runners**

- **Node (recommended core):** pin exact versions in the plugin's `package.json` with a lockfile, and run scripts with `npx --yes <tool>@<exact-version>` only for occasional tools. Playwright needs Node 22+ since 1.65.\[12\]
- **Browsers:** `npx playwright install --only-shell` installs only `chromium-headless-shell` (no full Chromium).\[11\] Alternatively, reuse an installed browser with `channel: 'chrome'` or `'msedge'` — zero download, but enterprise policies can block automation and "new headless" can render slightly differently from the shell. Browsers go to `%USERPROFILE%\AppData\Local\ms-playwright` (Windows), `~/Library/Caches/ms-playwright` (macOS) or `~/.cache/ms-playwright` (Linux); `PLAYWRIGHT_BROWSERS_PATH` relocates them (but not branded Chrome/Edge), `PLAYWRIGHT_BROWSERS_PATH=0` installs inside `node_modules`, and `PLAYWRIGHT_DOWNLOAD_HOST` points at a mirror.\[16\]
- **Python (optional tools such as WeasyPrint, fontTools, pypdf):** use uv — `uvx tool@1.2.3` runs an exact version (`uvx --from 'tool==1.2.3'` for ranges and extras),\[76\] and PEP 723 inline metadata plus `uv run script.py` gives self-contained scripts; `uv lock --script` and `exclude-newer` pin them reproducibly.\[77\]\[78\] uv 0.14.0 is the latest release\[79\] (exact release date **not verified**; between 16 and 24 Dec 2026).

```python
# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.*", "pypdf>=5"]
# [tool.uv]
# exclude-newer = "2026-12-01T00:00:00Z"
# ///
# run with:  uv run check_pdf.py out.pdf
```

**Offline use:** after a first online `setup` step, everything (Node modules, headless shell, fonts, ffmpeg) is local. Provide `setup --offline-bundle` that copies the browser folder and the npm cache to a zip for air-gapped machines.

**Checking for missing tools ("doctor" command):**

```js
// doctor.mjs — explain, don't crash
import { execFileSync } from 'node:child_process';
const need = [
  ['node', ['--version'], v => parseInt(v.slice(1)) >= 22, 'Install Node.js 22 LTS or newer from nodejs.org'],
  ['ffmpeg', ['-version'], () => true, 'Only needed for video. Windows: winget install Gyan.FFmpeg · macOS: brew install ffmpeg · Linux: apt install ffmpeg'],
];
for (const [cmd, args, ok, hint] of need) {
  try { const v = execFileSync(cmd, args, { encoding: 'utf8' }).split('\n')[0];
        console.log(ok(v) ? `✔ ${cmd}: ${v}` : `✖ ${cmd} too old: ${v}\n  → ${hint}`); }
  catch { console.log(`✖ ${cmd} not found\n  → ${hint}`); }
}
// then: try chromium.launch(); on failure offer `npx playwright install --only-shell` or channel 'chrome'/'msedge'
```

(The `winget` and package IDs are **not verified**.)

**Security of rendering untrusted HTML/SVG**

- Treat model output as untrusted: it can execute JavaScript, read local files via `file://` relative paths, and exfiltrate data over the network.
- In Playwright: create the context with `offline: true` or route all requests and allow only files under the project directory (`page.route('**/*', r => allowed(r.request().url()) ? r.continue() : r.abort())`); set `javaScriptEnabled: false` for static designs (enable only for animations); never pass `--no-sandbox` or `--disable-web-security`; use a fresh context per render.
- Prefer serving the project folder from a local HTTP server bound to 127.0.0.1 over `file://`, so the allowlist is a single origin.
- Non-browser renderers are not automatically safe: WeasyPrint shipped security fixes in 69.0 (CVE-2026-49452) and 70.0 (CVE-2026-55073), and resvg 0.50.0 added a configurable maximum nesting depth when parsing.\[3\]\[31\] Keep renderers updated, cap input size and render time, and run them in a subprocess with a timeout.
- Avoid unmaintained chains: `pagedjs-cli` 0.4.3 pins an old Puppeteer that pulls in vulnerable `tar-fs`/`ws` versions.\[80\]

---

## 10. RECOMMENDATION

### Recommended stack (images + short PDFs, extends to video and long documents)

| Layer | Choice |
|---|---|
| Source | HTML/CSS + inline SVG, shared frame CSS, bundled OFL fonts |
| Engine | Playwright 1.66.x (Node 22+) + `chromium-headless-shell`; fallback `channel: 'chrome'`/`'msedge'` |
| Images | `page.screenshot` PNG/JPEG at 2× |
| Short PDFs | `page.pdf` with `@page` 1080×1350 px, `tagged:false` |
| Long PDFs | `page.pdf` with `tagged:true, outline:true`; optional WeasyPrint 70 via `uvx` for PDF/UA; Vivliostyle for book layouts |
| Video | Own deterministic frame loop (or HyperFrames, Apache-2.0) + user-installed or on-demand ffmpeg |
| Checks | In-page JS checks + CDP font check + axe-core + pixel-sampled contrast; vision model as warning-level reviewer |
| Regression | JSON layout snapshots + pixelmatch per OS |

**Why:** one dependency (Node + one browser) covers every output, all checks use the same DOM, and the license chain is permissive (Apache-2.0/MIT/BSD), with ffmpeg the only GPL-sensitive part, kept as a separate executable.

### Lighter alternative

**Pure SVG + resvg (images) + Typst (PDFs) + ffmpeg (video from resvg frames).** Both are single native binaries with no browser download, fast and deterministic, and Typst gives tagged, PDF/UA‑1 output.

### Trade-offs

| Aspect | Recommended (Chromium) | Lighter (resvg + Typst) |
|---|---|---|
| Download | Headless shell (size not documented; full Chromium ≈ 281 MB on disk) | A few tens of MB (**not measured**) |
| Line breaking / layout | Automatic | Manual in SVG; Typst lays out text but is a second language |
| Model reliability | Higher (layout engine absorbs text variation) | Lower (coordinate math, overflow) |
| Automated checks | Full DOM + fonts + styles | Bounding boxes only (`--query-bbox`), font control by construction |
| Editing in design tools | Via PDF/SVG export | Native SVG |
| Accessible PDF | Tagged; PDF/UA needs WeasyPrint/Typst | Typst PDF/UA‑1 built in |
| Video | Rich CSS/WAAPI animation | Frame generation must be scripted |

**Decision:** ship the Chromium stack as the default, and implement the resvg path only for users who cannot or will not download a browser. Revisit Satori if its grid and CSS coverage keep growing, since it would allow an HTML-like source without a browser.

---

## Caveats

- Several versions come from secondary trackers rather than the primary release page, and are marked **not verified** where that is the case (librsvg 2.63.4, Manim 0.22.1, HyperFrames latest, Puppeteer latest, uv 0.14.0 date). Licenses marked "not re-verified" reflect long-standing project licenses that were not re-checked against the repositories during this research.
- No performance benchmarks were run; speed and size statements marked as engineering judgement are expectations, not measurements.
- Vision-model findings come from benchmarks with 2024–2025 models; newer models may do better on geometry, so re-test with your own rubric before trusting them.
- License remarks on ffmpeg/GPL and font redistribution are engineering guidance, not legal advice.

## Quellen

1. [resvg/CHANGELOG.md at main · linebender/resvg · GitHub](https://github.com/linebender/resvg/blob/main/CHANGELOG.md)
2. [chore(deps): bump resvg from 0.48.1 to 0.49.0 in the cargo group by dependabot\[bot\] · Pull Request #120 · jolars/tomat · GitHub](https://github.com/jolars/tomat/pull/120)
3. [Bump resvg from 0.44.0 to 0.50.0 by dependabot\[bot\] · Pull Request #13 · tpt-solutions/tpt-helix · GitHub](https://github.com/tpt-solutions/tpt-helix/pull/13)
4. [Typst](https://en.wikipedia.org/wiki/Typst)
5. [WeasyPrint review - HTML/CSS to PDF](https://dialegein.com/products/weasyprint/)
6. [GitHub - heygen-com/hyperframes: Open-source AI video editor: edit your footage, create and remake any video with Claude Code, Codex or HyperFrames Studio app. Write HTML, render MP4. By HeyGen. · GitHub](https://github.com/heygen-com/hyperframes)
7. [How to Fix Color Contrast Errors: WCAG AA Ratios Explained](https://bugviso.com/blog/how-to-fix-color-contrast-errors)
8. [Reproduce “Vision language models are blind: Failing to translate detailed visual features into words” with AI agents](https://openresearch.sh/abs/2407.06581?paper=Vision+language+models+are+blind%3A+Failing+to+translate+detailed+visual++features+into+words)
9. [playwright changelog and release notes](https://packagetrack.dev/pypi/playwright)
10. [Playwright 1.66.1 · Playwright release notes · latest.md](https://latest.md/playwright/30463)
11. [Command line](https://playwright.dev/docs/test-cli)
12. [Playwright Release Notes 2026: Best Guide to 5 Versions](https://www.skakarh.com/blog/playwright-release-notes)
13. [Playwright 1.66 Release: Retries & Upgrade Guide](https://testdino.com/blog/playwright-1-66-release)
14. [Playwright vs Puppeteer for PDF generation](https://lite.ego.app/article/playwright-mcp-vs-puppeteer-pdf)
15. [Tagged PDFs from HTML: Chrome, Puppeteer, Prince · DocAccessible](https://docaccessible.com/guides/tagged-pdf-from-html-chrome-puppeteer-prince)
16. [Browsers | Playwright](https://playwright.dev/docs/browsers)
17. [Releases · thx/resvg-js · GitHub](https://github.com/thx/resvg-js/releases)
18. [resvg-py changelog and release notes](https://packagetrack.dev/pypi/resvg-py)
19. [Librsvg](https://en.wikipedia.org/wiki/Librsvg)
20. [Tags · GNOME / librsvg · GitLab](https://gitlab.gnome.org/GNOME/librsvg/-/tags)
21. [Tags · GNOME/librsvg · GitHub](https://github.com/GNOME/librsvg/tags)
22. [Inkscape 1.4.4 is out! - Inkscape Announcements - Inkscape Mailman](https://lists.inkscape.org/hyperkitty/list/inkscape-announce@lists.inkscape.org/thread/OCEYDBJCKK2ZF65O3FNKZOSTL7JBTZND/)
23. [CairoSVG · PyPI](https://pypi.org/project/CairoSVG/)
24. [CairoSVG · PyPI](https://pypi.org/project/CairoSVG/2.8.2/)
25. [satori Releases by vercel](https://starstruk.ai/repository/vercel/satori/releases)
26. [GitHub - vercel/satori: Enlightened library to convert HTML and CSS to SVG · GitHub](https://github.com/vercel/satori)
27. [Satori CSS Limitations: What's Supported and What's Not](https://html2img.com/articles/satori-css-limits/)
28. [WeasyPrint: Python Document Automation Library (2026) — Zaira Labs](https://zairalabs.ai/guide/libraries/weasyprint/)
29. [Releases · Kozea/WeasyPrint · GitHub](https://github.com/Kozea/WeasyPrint/releases)
30. [Kozea/WeasyPrint v69.0 on GitHub](https://newreleases.io/project/github/Kozea/WeasyPrint/release/v69.0)
31. [weasyprint changelog and release notes](https://packagetrack.dev/pypi/weasyprint)
32. [WeasyPrint for HTML to PDF in 2026: the complete guide](https://transformy.io/guides/weasyprint-html-to-pdf/)
33. [Release Version 0.15.0 (June 15, 2026) · typst/typst · GitHub](https://github.com/typst/typst/releases/tag/v0.15.0)
34. [Releases · typst/typst · GitHub](https://github.com/typst/typst/releases/)
35. [typst/docs/content/reference/export/pdf.typ at main · typst/typst · GitHub](https://github.com/typst/typst/blob/main/docs/content/reference/export/pdf.typ)
36. [0.15.0 - Typst Documentation](https://typst.app/docs/changelog/0.15.0/)
37. [Release v11.6.1 · vivliostyle/vivliostyle-cli · GitHub](https://github.com/vivliostyle/vivliostyle-cli/releases/tag/v11.6.1)
38. [Changelog](https://docs.vivliostyle.org/en/changelog/)
39. [FFmpeg License and Legal Considerations](https://www.instax.com/pal2/assets/license/11_FFMPEG/readme.pdf)
40. [FFmpeg: LICENSE](https://ffmpeg.org/doxygen/2.4/md_LICENSE.html)
41. [HyperFrames: The Open-Source AI Video Editor](https://hyperframes.heygen.com/)
42. [GitHub - wwwprod/hyperframes: Write HTML. Render video. Built for agents. · GitHub](https://github.com/wwwprod/hyperframes)
43. [Terms and Conditions of Remotion (v5.0)](https://www.remotion.dev/docs/terms)
44. [Remotion MCP: Current Status, Pricing & Timeline Comparison](https://chatcut.io/blog/remotion-mcp)
45. [Remotion Pricing and License: Who Pays and How Much — AdAnt](https://adant.ai/guides/remotion-pricing)
46. [Motion Canvas vs Remotion (2026): What Each One Is, Which Is Free, Which to Use](https://www.fluos.io/blog/motion-canvas-vs-remotion)
47. [Remotion vs Motion Canvas](https://metavert.io/compare/remotion-vs-motion-canvas)
48. [Motion Canvas](https://metavert.io/motion-canvas)
49. [Remotion vs Motion Canvas vs Manim: Best Code-to-Video Tool 2026 - Beginners in AI](https://beginnersinai.org/remotion-vs-motion-canvas-vs-manim/)
50. [HyperFrames: Make Real Videos by Writing HTML (2026 Guide, Updated)](https://www.onewave-ai.com/blog/hyperframes-video-as-code)
51. [Playwright v1.66.0 Release Notes & Breaking Changes](https://changelogs.us/playwright/updates/v1.66.0/)
52. [Is Remotion Free? Remotion License and Pricing Explained (2026)](https://www.fluos.io/blog/is-remotion-free)
53. [FFmpeg License](https://www.rbvi.ucsf.edu/chimerax/docs/licenses/ffmpeg-LICENSE.html)
54. [FFmpeg License and Legal Considerations](https://www.ffmpeg.org/legal.html)
55. [ffmpeg-static - npm](https://www.npmjs.com/package/ffmpeg-static?adobe_mc=MCMID%3D85100840783268588079212876860616526618%7CMCORGID%3DA8833BC75245AF9E0A490D4D%40AdobeOrg%7CTS%3D1784764801)
56. [imageio-ffmpeg](https://pypi.org/project/imageio-ffmpeg/)
57. [Fonts missing in Puppeteer PDFs: every cause and fix](https://mintpdf.dev/guides/headless-chrome-pdf-fonts)
58. [Your CSS Says Vazirmatn. What Did the Browser Render? - DEV Community](https://dev.to/nima000006/your-css-says-vazirmatn-what-did-the-browser-render-263c)
59. [On Windows CSS's generic families are Chrome's, a named family's fallback starting at Arial by wingleeio · Pull Request #3423 · zeronsh/zgx · GitHub](https://github.com/zeronsh/zgx/pull/3423)
60. [feat: detect font fallbacks via Chrome's rendered fonts by devv-sam · Pull Request #19 · devv-sam/kolophon · GitHub](https://github.com/devv-sam/kolophon/pull/19)
61. [Catching Diacritic Font Fallback Before Launch: Headless Chromium CDP + WOFF2 cmap + HarfBuzz Diagnostics - DEV Community](https://dev.to/structmint/catching-diacritic-font-fallback-before-launch-headless-chromium-cdp-woff2-cmap-harfbuzz-4me1)
62. [axe-core with Playwright: Your First Scan](https://testingbot.com/resources/courses/accessibility-testing/axe-core-with-playwright)
63. [color-contrast: do not return bgGradient when a gradient provably does not paint behind any of the element's text · Issue #5524 · dequelabs/axe-core · GitHub](https://github.com/dequelabs/axe-core/issues/5524)
64. [a11y: triage 88 needs-review (axe 'incomplete') findings on student pages · Issue #910 · pawtograder/platform · GitHub](https://github.com/pawtograder/platform/issues/910)
65. [Resolving color contrast over CSS gradients - DEV Community](https://dev.to/chris_morris/resolving-color-contrast-over-css-gradients-3ke9)
66. [Upgrade Your Accessibility Testing with the New aXe Extension 3.0](https://www.deque.com/blog/upgrade-accessibility-testing-axe-extension-3-0/)
67. [UICrit: Enhancing Automated Design Evaluation with a UICritique Dataset](https://arxiv.org/pdf/2407.08850)
68. [\[2407.08850\] UICrit: Enhancing Automated Design Evaluation with a UICritique Dataset](https://arxiv.org/abs/2407.08850)
69. [Vision language models are blind](https://arxiv.org/html/2407.06581v2)
70. [UICrit: Enhancing Automated Design Evaluation with a UI Critique Dataset](https://arxiv.org/html/2407.08850v2)
71. [skills-library/skills/computing-software/qa-testing-engineering/playwright/screenshot-masking-and-thresholds.md at main · Wavefront-Labs/skills-library · GitHub](https://github.com/Wavefront-Labs/skills-library/blob/main/skills/computing-software/qa-testing-engineering/playwright/screenshot-masking-and-thresholds.md)
72. [Playwright Visual Regression Testing: toHaveScreenshot() Guide](https://diffy.website/blog/playwright-visual-regression-testing/)
73. [Screenshot Options - Dev Guides](https://camoa.github.io/dev-guides/testing/visual-regression/playwright/pw-vr-screenshot-options/)
74. [Playwright Visual Testing: toHaveScreenshot, CI Diffs & Baseline Setup](https://testdino.com/blog/playwright-visual-testing)
75. [Playwright Visual Regression Testing: The Complete 2026 Guide](https://qaskills.sh/blog/playwright-visual-regression-testing-guide)
76. [uv/docs/guides/tools.md at main · astral-sh/uv · GitHub](https://github.com/astral-sh/uv/blob/main/docs/guides/tools.md)
77. [Running scripts](https://docs.astral.sh/uv/guides/scripts/)
78. [Commands](https://docs.astral.sh/uv/reference/cli/)
79. [Releases · astral-sh/uv · GitHub](https://github.com/astral-sh/uv/releases)
80. [Drop tar-fs / ws npm overrides once pagedjs-cli ships on modern puppeteer · Issue #95 · CatholicOS/foundation-docs](https://github.com/CatholicOS/foundation-docs/issues/95)
