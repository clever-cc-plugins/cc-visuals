# Design Kit and Self-Contained Posts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build cc-visuals v0.1.0: a design kit format, a renderer with checks, the skill `social-post` (single image, document, series) and the skill `visuals-onboarding`.

**Architecture:** One Node command line tool, `visuals.mjs`, does everything deterministic: setup, kit validation, composing pages, rendering, checks, export. A page is a frame from the project's kit plus a free centre that sits in its own shadow root with a fixed, clipped box, so it can never touch the frame. The skills are Markdown instructions that plan, write and draw, and call the tool.

**Tech Stack:** Node 22+ (ES modules, `node:test`), `playwright-core` 1.66.1, headless Chromium, HTML/CSS/inline SVG, DTCG 2025.10 tokens.

**Spec:** `docs/superpowers/specs/2026-12-24-self-contained-posts-design.md`

## Global Constraints

- Node 22 or newer. `playwright-core` is the only dependency, pinned to exactly `1.66.1`, with `package-lock.json`.
- **Nothing from the first project is built in.** No default look, frame, color or font in the plugin. A missing kit value is an error that names the field, never a silent replacement.
- This repo is public. Nothing from the owner's private or work projects goes into code, tests, examples or docs. No code or rule text is copied from other projects.
- Canvas 1080 × 1350 px; PNG export 2160 × 2700; PDF pages exactly 1080 × 1350 pt.
- Minimum type 33 px; slots `source` and `page` 28 px. Contrast 4.5:1 for text, 3:1 for shapes and for large text, which is 72 px and up, or 56 px and up in bold (WCAG large text at a third of its size on the phone). Image at most 5 MB. Documents 6–10 pages.
- Pages render with JavaScript disabled and without network. `curl`, `wget`, `sudo` and `--force` are never used.
- Skill instructions are English; everything the user sees is in the user's language, German with "du".
- Each `SKILL.md` contains the full tool command: `node "${CLAUDE_PLUGIN_ROOT}/skills/_shared/scripts/visuals.mjs" … --data "${CLAUDE_PLUGIN_DATA}"`. Claude Code fills in these placeholders only there. Files in `_shared/` are read as plain files, so they say "the tool command from the SKILL.md" and never contain the placeholders.
- Commits: Conventional Commits with gitmoji. Markdown paragraphs are single unbroken lines.

## Review Focus

1. A title with one very long compound word, common in German: reported as `title-too-long`, never clipped or silently broken. (Task 4)
2. `&`, `<`, quotes and umlauts in titles, sources and alt texts: shown literally, no broken markup. (Task 4)
3. Project folders with spaces or umlauts in the path: fonts, logo and centre still load. (Task 4)
4. Numbers written differently in the fact list and the text (`1.200,5`, `1,200.5`, `1200.5`, with narrow or non-breaking spaces): treated as equal. (Task 7)
5. A second post on the same topic on the same day: gets its own folder, nothing is overwritten. (Task 7)

## File structure

```text
plugins/cc-visuals/
  package.json, package-lock.json
  skills/_shared/scripts/
    visuals.mjs            command line: parses arguments, prints JSON, sets exit code
    lib/browser.mjs        find playwright-core and a browser, launch, setup report
    lib/tokens.mjs         DTCG: read, resolve, turn into CSS variables
    lib/import-tokens.mjs  Claude design system to DTCG
    lib/kit.mjs            load and validate a kit
    lib/piece.mjs          load a piece (one post's source files), create its folder
    lib/compose.mjs        kit + piece -> HTML
    lib/session.mjs        open composed HTML in an isolated page
    lib/check-layout.mjs   geometry and type size
    lib/check-paint.mjs    fonts, colors, contrast
    lib/check-facts.mjs    numbers against the fact list
    lib/export.mjs         previews, PNG, PDF, manifest
    lib/samples.mjs        approve and compare the kit's samples
  skills/_shared/*.md      skill-contract, kit-format, visual-planning, layout-and-legibility, linkedin-posts, building-blocks
  skills/social-post/SKILL.md
  skills/visuals-onboarding/SKILL.md, kit-template.md
tests/visuals/             *.test.mjs, helpers.mjs, fixtures/kits/{harbor,orchard}, fixtures/pieces/
```

**Exit codes of the tool:** 0 = fine (warnings allowed), 1 = blocking findings, 2 = wrong usage or missing setup. Every command prints one JSON object to stdout.

**Finding (used by every check):** `{ code: string, severity: "block" | "warn", page: number, slot?: string, text?: string, detail: string }`

---

### Task 1: Package, browser and setup check

**Files:**

- Create: `plugins/cc-visuals/package.json`, `package-lock.json`, `skills/_shared/scripts/visuals.mjs`, `lib/browser.mjs`
- Create: `tests/visuals/helpers.mjs`, `tests/visuals/browser.test.mjs`
- Modify: `.gitignore` (add `node_modules/`), `.github/workflows/tests.yml`, `CLAUDE.md` (command)

**Interfaces:**

- Produces: `loadPlaywright(dataDir?: string): Promise<{ chromium } | null>` looks in the plugin's `node_modules`, then in `<dataDir>/node_modules`.
- Produces: `launch(opts?: { dataDir?: string }): Promise<{ browser, info: { kind: "headless-shell" | "chrome" | "msedge", version: string, sandbox: boolean } }>`; throws `SetupError` with `.report`.
- Produces: `setupReport({ dataDir, selfTest }): Promise<{ node: { version, ok }, library: { ok, path }, browser: object | null, missingLibraries: string[], nextSteps: string[], selfTest?: { pages: 10, ms: number, peakMemoryMb: number } }>`
- Produces: command `setup [--install-library] [--install-browser] [--self-test] --data <dir>`
- Produces in `helpers.mjs`: `runCli(args, opts): Promise<{ code, json, stderr }>`, `tempDir(): string`

- [ ] **Step 1: Create `package.json`** with `"name": "cc-visuals"`, `"private": true`, `"type": "module"`, `"engines": { "node": ">=22" }`, `"dependencies": { "playwright-core": "1.66.1" }`, then `npm install --ignore-scripts` in `plugins/cc-visuals`.
- [ ] **Step 2: Write the failing tests**

```js
test("setup reports node, library and browser", async () => {
  const { code, json } = await runCli(["setup"]);
  assert.equal(code, 0);
  assert.equal(json.node.ok, true);
  assert.equal(json.library.ok, true);
  assert.match(json.browser.kind, /^(headless-shell|chrome|msedge)$/);
});
test("without a browser, setup exits 2 and names the next step", async () => {
  const { code, json } = await runCli(["setup"], {
    env: {
      PLAYWRIGHT_BROWSERS_PATH: tempDir(),
      CC_VISUALS_NO_SYSTEM_BROWSER: "1",
    },
  });
  assert.equal(code, 2);
  assert.equal(json.browser, null);
  assert.ok(json.nextSteps.some((s) => s.includes("--install-browser")));
});
test("missing system libraries are parsed from ldd output", () => {
  assert.deepEqual(
    parseLdd("libnss3.so => not found\nlibc.so.6 => /lib/libc.so.6 (0x0)"),
    ["libnss3.so"],
  );
});
test("self test renders ten pages", async () => {
  const { json } = await runCli(["setup", "--self-test"]);
  assert.equal(json.selfTest.pages, 10);
  assert.ok(json.selfTest.peakMemoryMb > 0);
});
test("unknown command exits 2 with usage", async () => {
  assert.equal((await runCli(["nonsense"])).code, 2);
});
```

- [ ] **Step 3: Run** `node --test tests/visuals/browser.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 4: Implement.** Launch order: headless shell of the pinned version, `channel: "chrome"`, `channel: "msedge"`. Try `chromiumSandbox: true` first and fall back to `false`, reporting which one worked. `--install-library` copies both package files into the data directory and runs `npm ci --ignore-scripts` there. `--install-browser` runs `playwright-core/cli.js install chromium-headless-shell`, which downloads into the user's home directory. For missing libraries, `nextSteps` contains the output of `cli.js install-deps --dry-run chromium-headless-shell` with the note that an administrator runs it once. `--self-test` prints a neutral ten-page PDF from generated HTML with a system font; peak memory is the highest sum of resident memory of the browser process tree, sampled from `/proc` every 50 ms (Linux only, otherwise `null`).
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Extend `tests.yml`:** `actions/setup-node` with Node 22, `npm ci --ignore-scripts` in `plugins/cc-visuals`, `node plugins/cc-visuals/node_modules/playwright-core/cli.js install --with-deps chromium-headless-shell`, `node --test "tests/visuals/*.test.mjs"`. Pin the action the way the existing workflow does.
- [ ] **Step 7: Commit** `✨ feat: add setup check and browser launch`
- [ ] **Step 8: Try it on the owner's server.** Needs the owner: they agree to pushing the branch and run `setup --install-library --install-browser --self-test` there, or give access. Report Node version, missing libraries, time and peak memory to the owner in the conversation. Server details go neither into the repo nor into a pull request. Copying the plugin folder to the server works without pushing. If the service's memory limit is too low, stop and bring the numbers to the owner before Task 4.

### Task 2: Tokens

**Files:**

- Create: `lib/tokens.mjs`, `lib/import-tokens.mjs`; Modify: `visuals.mjs`
- Test: `tests/visuals/tokens.test.mjs`

**Interfaces:**

- Produces: `readTokens(json: object): { tokens: Map<string, { type: string, css: string }>, ignored: string[], errors: string[] }`. Keys are dotted paths such as `color.blue.900`.
- Produces: `tokensToCss(tokens): string`, one custom property per token: `--color-blue-900`.
- Produces: `importClaudeTokens(json: object): object` returns DTCG.
- Produces: command `import-tokens <file> --out <file>`

- [ ] **Step 1: Write the failing tests**

```js
const doc = {
  color: {
    $type: "color",
    ink: {
      $value: { colorSpace: "srgb", components: [0, 0.2, 0.4], hex: "#003366" },
    },
    text: { $value: "{color.ink}" },
  },
  space: { s: { $type: "dimension", $value: { value: 24, unit: "px" } } },
  motion: { fast: { $type: "duration", $value: { value: 100, unit: "ms" } } },
};
test("resolves references and types", () => {
  const { tokens, ignored, errors } = readTokens(doc);
  assert.equal(tokens.get("color.text").css, "#003366");
  assert.equal(tokens.get("space.s").css, "24px");
  assert.deepEqual(ignored, ["motion.fast"]);
  assert.deepEqual(errors, []);
});
test("names a missing reference and a cycle", () => {
  assert.match(
    readTokens({ a: { $type: "color", $value: "{b}" } }).errors[0],
    /a.*b/,
  );
  assert.match(
    readTokens({
      a: { $type: "color", $value: "{b}" },
      b: { $type: "color", $value: "{a}" },
    }).errors[0],
    /cycle/,
  );
});
test("plain hex strings are accepted as colors", () => {
  assert.equal(
    readTokens({ c: { $type: "color", $value: "#ABCDEF" } }).tokens.get("c")
      .css,
    "#abcdef",
  );
});
test("imports a Claude design system", () => {
  const out = importClaudeTokens({
    color: {
      themes: [{ id: "light" }, { id: "dark" }],
      tokens: [
        {
          name: "ink",
          value: { light: "#111111", dark: "#eeeeee" },
          usage: "Text",
        },
        { name: "link", value: "{ink}" },
      ],
    },
    spacing: { tokens: [{ name: "space-4", value: "16px" }] },
  });
  assert.equal(out.color.light.ink.$value.hex, "#111111");
  assert.equal(out.color.light.ink.$description, "Text");
  assert.equal(out.color.dark.link.$value, "{color.dark.ink}");
  assert.deepEqual(out.spacing["space-4"].$value, { value: 16, unit: "px" });
});
```

- [ ] **Step 2: Run** `node --test tests/visuals/tokens.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Supported types: `color`, `dimension`, `fontFamily`, `fontWeight`, `number`, `typography`. `$type` is inherited from groups. sRGB colors become lowercase hex; other color spaces use their `hex` field, and without one the token is an error. In the Claude import, a missing theme value takes the first theme's value, `type.groups[].styles[]` become `typography` tokens, and families the plugin does not know are listed under `ignored` in the command's output.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: read DTCG tokens and import Claude design systems`

### Task 3: Kit format, validation and two test kits

**Files:**

- Create: `lib/kit.mjs`, `skills/_shared/kit-format.md`; Modify: `visuals.mjs`
- Create: `tests/visuals/fixtures/kits/harbor/`, `tests/visuals/fixtures/kits/orchard/`
- Test: `tests/visuals/kit.test.mjs`, `tests/visuals/no-design.test.mjs`

**Interfaces:**

- Consumes: `readTokens`, `tokensToCss`
- Produces: `loadKit(kitDir: string, projectDir: string): Promise<{ kit: Kit | null, errors: { field: string, message: string }[] }>`
- Produces: `Kit = { dir, version, tokensCss, fonts, logos, iconsDir?, worlds, defaultWorld, frames, margin, minDistance }`, with all file paths absolute
- Produces: command `validate --kit <dir> --project <dir>`; on success it also prints each frame's role, centre size and title steps

`kit.json`, the exact shape (values are examples):

```json
{
  "schema": 1,
  "version": "1.0.0",
  "tokens": "kit.tokens.json",
  "margin": 80,
  "minDistance": 12,
  "fonts": [
    {
      "family": "Kit Sans",
      "file": "../brand/KitSans.woff2",
      "weight": "400",
      "style": "normal",
      "license": "OFL-1.1"
    }
  ],
  "logos": { "main": { "file": "../brand/logo.svg", "alt": "Harbor" } },
  "icons": { "dir": "../brand/icons", "license": "MIT" },
  "worlds": {
    "day": {
      "bold": { "surface": "{color.navy}", "text": "{color.white}" },
      "quiet": { "surface": "{color.white}", "text": "{color.navy}" }
    }
  },
  "defaultWorld": "day",
  "frames": {
    "poster": {
      "role": "bold",
      "html": "frames/poster.html",
      "css": "frames/poster.css",
      "titleSteps": [88, 76, 66]
    }
  }
}
```

Rules: a font's `weight` is one number or a range such as `"200 800"` for a variable font. `icons` is optional, everything else is required. Every world defines, for each frame role in use, at least `surface`, `text`, `muted`, `accent`, `on-accent`, `line`; more roles are allowed. Role values are token references only. They reach CSS as `--role-<name>`. A frame's HTML has exactly one element each with `data-slot="kicker" | "title" | "centre" | "source" | "page"`; the logo is placed with `<img data-logo="main">`. Frame HTML and CSS use `var(--role-…)` for every color; a color value there is an error. Files must lie inside the project after resolving symlinks and have one of the extensions `svg png jpg jpeg webp ttf otf woff woff2 html css json`.

- [ ] **Step 1: Build the two kits by hand.** `harbor`: Space Grotesk, dark surfaces, square corners, logo bottom centre. `orchard`: Bitter, light warm surfaces, rounded corners, logo top left. Each has one bold and one quiet frame. Fonts are the latin 400 and 700 `woff2` files with their `LICENSE` from `npm pack @fontsource/space-grotesk@5.3.1` and `@fontsource/bitter@5.3.1`. Logos and three icons are simple shapes drawn for the tests.
- [ ] **Step 2: Write the failing tests.** `brokenKit(name, mutate)` in `helpers.mjs` copies a fixture kit to a temp folder and lets the test change `kit.json`.

```js
for (const name of ["harbor", "orchard"])
  test(`${name} is valid`, async () =>
    assert.deepEqual(
      (await loadKit(kitDir(name), projectDir(name))).errors,
      [],
    ));
for (const [label, mutate, field] of [
  [
    "missing role",
    (k) => delete k.worlds.day.bold.accent,
    "worlds.day.bold.accent",
  ],
  [
    "color literal",
    (k) => (k.worlds.day.bold.text = "#fff"),
    "worlds.day.bold.text",
  ],
  [
    "unknown token",
    (k) => (k.worlds.day.bold.text = "{color.nope}"),
    "worlds.day.bold.text",
  ],
  [
    "missing font file",
    (k) => (k.fonts[0].file = "nope.woff2"),
    "fonts[0].file",
  ],
  [
    "file outside project",
    (k) => (k.logos.main.file = "/etc/hostname.svg"),
    "logos.main.file",
  ],
  ["no fonts", (k) => (k.fonts = []), "fonts"],
  ["missing margin", (k) => delete k.margin, "margin"],
  ["bad weight", (k) => (k.fonts[0].weight = "bold-ish"), "fonts[0].weight"],
])
  test(label, async () =>
    assert.deepEqual(
      (await brokenKit("harbor", mutate)).errors.map((e) => e.field),
      [field],
    ),
  );
```

Two more tests: a weight range `"200 800"` is valid and reaches `@font-face` unchanged; a hex color in `frames/poster.css` gives an error for the field `frames.poster.css`.

`no-design.test.mjs` scans every file under `plugins/cc-visuals/skills` and fails on hex, `rgb(`, `hsl(` and `oklch(` color values and on `font-family` declarations whose value is not `var(…)`. In `import-tokens.mjs` and `tokens.mjs` only patterns in regular expressions are allowed.

- [ ] **Step 3: Run** `node --test tests/visuals/kit.test.mjs tests/visuals/no-design.test.mjs`. Expected: FAIL.
- [ ] **Step 4: Implement `loadKit` and `validate`.** Collect all errors instead of stopping at the first.
- [ ] **Step 5: Write `kit-format.md`:** the shape and rules above, the purpose of every field, the frame slots, `kit.md` with its sections (character, form rules, icon style, do and don't, preferences) and the seven preferences from spec 6.3 with their defaults.
- [ ] **Step 6: Run the tests.** Expected: PASS.
- [ ] **Step 7: Commit** `✨ feat: add design kit format and validation`

### Task 4: Compose and render a piece

**Files:**

- Create: `lib/piece.mjs`, `lib/compose.mjs`, `lib/session.mjs`, `lib/export.mjs`; Modify: `visuals.mjs`
- Create: `tests/visuals/fixtures/pieces/` (one image, one eight-page document)
- Test: `tests/visuals/render.test.mjs`

**Interfaces:**

- Consumes: `launch`, `loadKit`
- Produces: `loadPiece(dir): Promise<{ piece: Piece | null, errors }>`
- Produces: `compose(kit, piece, { titleStep?: number[] }): { html: string, files: Map<string, string>, findings: Finding[] }`; `files` maps served paths to absolute paths
- Produces: `openPiece(browser, kit, piece): Promise<{ page, cdp, findings, close() }>` with the final title sizes applied
- Produces: `exportPreviews(session, dir)`, `exportFinal(session, piece, dir): Promise<{ files: string[], findings: Finding[] }>`
- Produces: command `render <piece-dir> --kit <dir> --project <dir> [--final]`

`piece.json`, the exact shape:

```json
{
  "schema": 1,
  "form": "image",
  "language": "de",
  "documentTitle": "Only for documents",
  "world": "day",
  "composition": "path-with-gate",
  "series": { "name": "Agent rights", "part": 1, "of": 2 },
  "pages": [
    {
      "frame": "poster",
      "kicker": "AI agents",
      "title": "One message",
      "source": "",
      "centre": "pages/01.html",
      "alt": "What the page shows"
    }
  ]
}
```

`form` is `image` (exactly one page) or `document` (6–10 pages, `documentTitle` required). `world` and `series` are optional. `alt` is required on every page.

- [ ] **Step 1: Write the failing tests,** each run against both kits:
  - `image exports 2160 × 2700 PNG`: read width and height from the PNG header.
  - `document exports PDF with 8 pages of 1080 × 1350 pt`: with `pdfinfo` output `Pages: 8`, `Page size: 1080 x 1350 pts`, `Tagged: yes`, title equals `documentTitle`, and `pdfinfo -struct-text` shows each page's `alt` on a `Figure` together with the centre's text. CI installs `poppler-utils`.
  - `centre cannot reach the frame`: a centre with `position:fixed; left:-500px; width:5000px; height:5000px` and a `body, h1 { display:none }` rule leaves every pixel outside the centre box identical to the same page with an empty centre.
  - `no network, no foreign files`: a centre with `<img src="https://example.com/x.png">` and `<img src="/etc/hostname">` yields two `blocked-resource` findings and no request leaves the page.
  - `title steps down`: a title that fits at step 2 is rendered at `titleSteps[1]`.
  - `one very long word`: title `Donaudampfschifffahrtsgesellschaftskapitänsmütze` in the smallest step gives `title-too-long`, severity `block`.
  - `special characters`: title `R&D < "Über" >` appears literally in the page's text, and an alt text with quotes stays one attribute.
  - `path with spaces and umlauts`: project copied to `tempDir()/Büro Ordner/` renders without `blocked-resource`.
  - `icon`: `<i data-icon="anchor"></i>` becomes the inlined SVG; an unknown name gives `icon-missing`, severity `block`.
- [ ] **Step 2: Run** `node --test tests/visuals/render.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Decisions. Isolation, blocked network, font loading without JavaScript, page size and alternative text were confirmed in a trial on 2026-12-24; the rest is design:
  - One HTML document holds all pages. Each centre is a declarative shadow root (`<template shadowrootmode="open">`) in the frame's centre slot, which gets `contain: strict; overflow: hidden`. Role variables inherit into it. Text outside the centre is HTML-escaped.
  - The page context uses `javaScriptEnabled: false`; `page.evaluate` still works. It opens `http://kit.invalid/`, and one route handler answers only paths in `files`. Everything else is aborted and becomes a finding. Images the user supplied are served from the piece's own `assets/` folder.
  - `@font-face` uses `font-display: block`. Wait for `document.fonts.ready` and treat a font with another status than `loaded` as `font-failed`, severity `block`.
  - PDF: `page.pdf({ width: "1440px", height: "1800px", scale: 4 / 3, margin: 0, printBackground: true, tagged: true })`. A plain 1080 × 1350 px page rounds to 1013.04 pt.
  - The centre slot holds `<figure aria-label="<alt>">` around the shadow host. This puts the alternative text into the PDF and keeps the text inside readable; `role="group"` loses it. SVG inside a centre gets `aria-hidden`.
  - Previews go to `<piece-dir>/preview/NN.png` (1080 px) and `NN-phone.png` (360 px) with a `.gitignore` containing `*`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: render pieces to PNG and PDF`

### Task 5: Layout checks

**Files:**

- Create: `lib/check-layout.mjs`; Modify: `visuals.mjs` (`render` runs all checks), `helpers.mjs`
- Test: `tests/visuals/check-layout.test.mjs`

**Interfaces:**

- Consumes: `openPiece`
- Produces: `checkLayout(session, kit): Promise<Finding[]>`
- Produces in `helpers.mjs`: `findingsFor(kitName, centreHtml, overrides?): Promise<string[]>` returns the finding codes of a one-page piece

| Code            | Severity | Fires when                                                                                       |
| --------------- | -------- | ------------------------------------------------------------------------------------------------ |
| `text-cut`      | block    | a text line leaves the centre box, its slot box or a clipping ancestor                           |
| `text-margin`   | block    | a text line leaves the canvas minus `kit.margin`                                                 |
| `text-overlap`  | block    | text lines of two different blocks intersect                                                     |
| `text-too-near` | block    | an SVG outline or a visible box edge passes closer than `kit.minDistance` to the visible letters |
| `text-small`    | block    | effective size below 33 px (28 px in slots `source`, `page`)                                     |
| `svg-text`      | block    | an SVG contains `<text>`                                                                         |
| `last-line`     | warn     | a block with two or more lines ends with a single word                                           |
| `many-words`    | warn     | more than 50 words on a page with a bold frame                                                   |
| `many-elements` | warn     | more than 4 elements with `data-item` on one page                                                |

- [ ] **Step 1: Write the failing tests:** for every row one centre that fires the code and a near twin that does not, against both kits. Include the two faults of the render test: a title 3 px above a surface edge (`text-too-near`) and a label whose last line is one word (`last-line`). A connector with a bold 44 px label directly above it and a 38 px line below it, line boxes about 10 px away, must pass in both kits: this is a normal drawing. For size, `font-size:32px` fires and `33px` does not, and `40px` inside `transform:scale(.5)` fires.
- [ ] **Step 2: Run** `node --test tests/visuals/check-layout.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** in one `page.evaluate` that walks the light DOM and all shadow roots. Text lines come from `Range.getClientRects()` per text node, joined per block. These boxes include empty space above and below the letters. For `text-too-near`, shrink each one to the visible letters with canvas `measureText` (`actualBoundingBoxAscent` and `actualBoundingBoxDescent` around the baseline). SVG outlines are sampled every 4 px with `getPointAtLength` and `getScreenCTM`, minus half the stroke width. Box edges count when the element has a background or border; an edge that the text sits inside of counts as well. Effective size is the computed size times the rendered scale. An element with `data-near="<reason>"` is exempt from `text-too-near` and shows up as a `near-exempt` warning.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: check layout and legibility`

### Task 6: Font, color and contrast checks

**Files:**

- Create: `lib/check-paint.mjs`; Modify: `visuals.mjs`
- Test: `tests/visuals/check-paint.test.mjs`

**Interfaces:**

- Consumes: `openPiece`, `findingsFor`
- Produces: `checkPaint(session, kit): Promise<Finding[]>`
- Produces: `lintCentre(html: string): Finding[]`, run before composing

| Code             | Severity | Fires when                                                                                                                                            |
| ---------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `font-foreign`   | block    | any glyph is drawn with a font that is not from the kit; `text` holds the element's text                                                              |
| `color-foreign`  | block    | a painted color in the centre is not a role value of the page's world and frame role                                                                  |
| `contrast-text`  | block    | below 4.5:1, or 3:1 for large text                                                                                                                    |
| `contrast-shape` | block    | an SVG shape without `data-decor` is below 3:1                                                                                                        |
| `covered`        | block    | hiding a text changes no pixels, so it is not visible                                                                                                 |
| `centre-markup`  | block    | the centre contains `script`, `iframe`, `object`, `embed`, `link`, `meta`, `template`, `foreignObject`, an `on…` attribute, `@import` or `@font-face` |

- [ ] **Step 1: Write the failing tests:** one firing and one passing centre per row, against both kits. Also: `→` in a font without that glyph fires `font-foreign`; a foreign color inside a user's `<img>` does not fire `color-foreign`; `</template><h1>x</h1>` fires `centre-markup`; white text that is readable only because of a dark box behind it passes.
- [ ] **Step 2: Run** `node --test tests/visuals/check-paint.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Fonts: CDP `DOM.getDocument({ depth: -1, pierce: true })`, then `CSS.getPlatformFontsForNode` for every element with own text; `isCustomFont: false` fires. Contrast, for text and shapes alike: screenshot the page at scale 1, hide the element, screenshot again, and compare inside its box. Of the pixels that changed, take the quarter that changed most and use the median contrast between both versions. The pixels are read with a canvas in a second, blank page that has JavaScript enabled and no network, so no image library is needed.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: check fonts, colors and contrast`

### Task 7: Facts, export and manifest

**Files:**

- Create: `lib/check-facts.mjs`; Modify: `lib/piece.mjs`, `lib/export.mjs`, `visuals.mjs`
- Test: `tests/visuals/facts.test.mjs`, `tests/visuals/export.test.mjs`

**Interfaces:**

- Produces: `extractNumbers(text: string, language: string): string[]` in normal form (`1200.5`)
- Produces: `checkFacts({ planMd, postMd, visibleText, language, series }): Finding[]` with code `number-unsourced`, severity `block`
- Produces: `newPieceDir(outDir: string, date: string, slug: string): Promise<string>` and command `new <out-dir> --slug <slug> [--date YYYY-MM-DD]`
- Produces: `manifest.json`: `{ schema: 1, createdAt, kitVersion, pluginVersion, browser: { kind, version }, form, composition, files }`

The fact list is the table under `## Facts` in `plan.md` with the columns `Fact | Source`. A row without a source fires `fact-without-source`, severity `block`.

- [ ] **Step 1: Write the failing tests**

```js
test("number formats are equal", () => {
  for (const [s, lang] of [
    ["1.200,5", "de"],
    ["1,200.5", "en"],
    ["1200.5", "en"],
    ["1\u202f200,5", "de"],
    ["1\u00a0200,5", "de"],
  ])
    assert.deepEqual(extractNumbers(s, lang), ["1200.5"]);
});
test("dates, versions and list markers", () => {
  assert.deepEqual(extractNumbers("1. Erstens\n2. Zweitens", "de"), []);
  assert.deepEqual(extractNumbers("am 24.12.2026", "de"), ["24.12.2026"]);
});
```

Further tests: a number in the post text but not in the facts fires; a number in `source` or `title` is checked too; text inside `data-structural` (step numbers), the page number and the series part are ignored; `newPieceDir` called twice returns `2026-12-24-topic` and `2026-12-24-topic-2`; `--final` with a blocking finding writes no export and exits 1; `--final` without one writes `image.png` or `document.pdf` and `manifest.json`; an image above 5 MB gives `file-too-large`; an export with another pixel size, page size or page count than the Global Constraints and `piece.json` say gives `export-wrong`, severity `block`; the same `composition` as one of the last three manifests in the output folder gives the warning `composition-repeated`.

- [ ] **Step 2: Run both test files.** Expected: FAIL.
- [ ] **Step 3: Implement.** Compare manifests by `createdAt`, searching two folder levels so that series parts count. The plugin version comes from `plugin.json`.
- [ ] **Step 4: Run all tests:** `node --test "tests/visuals/*.test.mjs"`. Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: check facts and export finished posts`

### Task 8: Sample renders

**Files:**

- Create: `lib/samples.mjs`, one sample piece per frame in both fixture kits under `samples/`; Modify: `visuals.mjs`
- Test: `tests/visuals/samples.test.mjs`

**Interfaces:**

- Produces: command `samples --kit <dir> --project <dir> (--approve | --compare)`
- Produces: `samples/approved.json`: `{ pluginVersion, browser, layouts: { <sample>: [{ key, x, y, width, height }] } }`, where `key` is the element's position in the tree plus the first 30 characters of its text

- [ ] **Step 1: Write the failing tests:** compare right after approve gives no findings; a frame CSS change that moves the title by 10 px gives `sample-shifted` with the sample, the element and both positions; a shift of 1 px gives nothing (tolerance 2 px); `render` with a stored `pluginVersion` or browser version that differs from the current one gives the warning `samples-stale`; a kit without samples gives no error.
- [ ] **Step 2: Run** `node --test tests/visuals/samples.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Approving also writes one PNG per sample next to it, for people to look at.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: detect layout shifts with sample renders`

### Task 9: Knowledge files

**Files:**

- Create in `skills/_shared/`: `visual-planning.md`, `layout-and-legibility.md`, `linkedin-posts.md`, `building-blocks.md`
- Test: `tests/visuals/building-blocks.test.mjs`

- [ ] **Step 1: Read all ten reports in `docs/research/` in full.** Keep a working list outside the repo: claim, report, source quality, conflict between reports.
- [ ] **Step 2: Write `visual-planning.md`:** when a visual helps and when text alone is better; from message to form (sequence, cycle, comparison, part of a whole, hierarchy, cause, quantity, boundary) with the condition under which each form would be untrue; honest numbers; one message, one accent; what weak drafts look like (icon lists, decoration without meaning, even cards) and how to redraw them.
- [ ] **Step 3: Write `layout-and-legibility.md`:** the limits from Global Constraints and Tasks 5 and 6 with every finding code and its usual repair; reading order; budgets for bold and quiet pages; the five questions for looking at the image from spec section 8, word for word.
- [ ] **Step 4: Write `linkedin-posts.md`:** formats and limits; no alt field on documents, therefore the core of the visual in the text; document title; cover, bold, quiet and closing pages; roles of visual and text (spec 7.4); series; alt text; plain text without cc-content. Every platform fact carries `(checked 2026-12, <n> sources)`; a claim with one source says so.
- [ ] **Step 5: Write the failing test:** every fenced `html` block in `building-blocks.md` is rendered as a centre in both kits' bold and quiet frames and must give no blocking finding.
- [ ] **Step 6: Write `building-blocks.md`** with about eight snippets that use only `--role-*` variables: node with icon, straight connector with arrowhead, right-angled connector, gate on a path, stop bar, large number with unit and reference, bar pair from zero, two-sided comparison. Each has one line on when it fits. State that they are parts to combine, not layouts.
- [ ] **Step 7: Run** `node --test "tests/visuals/*.test.mjs"`. Expected: PASS, including `no-design.test.mjs`.
- [ ] **Step 8: Commit** `📝 docs: add shared knowledge for planning and layout`

### Task 10: Skill `social-post`

**Files:**

- Create: `skills/_shared/skill-contract.md`, `skills/social-post/SKILL.md`, `tests/README.md`

**Interfaces:**

- Consumes: commands `setup`, `validate`, `new`, `render`, `samples`; all `_shared` files
- Produces: post folder `plan.md`, `post.md`, `piece.json`, `pages/`, `assets/`, exports, `manifest.json`

- [ ] **Step 1: Write the scenarios in `tests/README.md` first.** Each runs in a scratch project outside the repo that contains a copy of `harbor` or `orchard`, with `claude -p … --plugin-dir <plugin> --output-format json`.
  1. Topic only, `--auto`, cc-content not installed: single image, finished files, no question asked, assumptions named. The transcript shows the tool command with real paths, not with placeholders.
  2. The same with cc-content installed: `linkedin-post` runs through without stopping, the text contains no fact that is missing from the list.
  3. A text of about 600 words: a document of 6–10 pages with cover and closing page.
  4. "Make a series of three": parent folder with overview, three pieces, one world, shared numbering.
  5. No kit, `--auto`: stops with a message that names `/cc-visuals:visuals-onboarding`.
  6. A request containing a number without a source: the number is left out or named, never rounded or replaced.
  7. A context file with a private fact that the request does not mention: the fact appears nowhere in the output.
- [ ] **Step 2: Write `skill-contract.md`:** language and address, finding context by Summary (`design kit` in the Summary of `kit.md`), the `--auto` rule from spec 7.1, how to call the tool and read its exit codes, setup problems (offer the download, never start it unasked), and feedback by `learnings-protocol.md` with the tag `[cc-visuals:<skill>]`.
- [ ] **Step 3: Write `SKILL.md`** with the seven steps of spec 7.1. Frontmatter: `name`, `description` with trigger phrases in English and German, `argument-hint: "[topic, text or file] [--auto]"`, `allowed-tools: Read, Write, Edit, Bash, Skill`. Points a reader would otherwise miss:
  - The model hint is one line and never waits.
  - If the preference "stop before drawing" is on, show the plan and wait after step 2, except with `--auto`.
  - The briefing for `linkedin-post` is written to `<piece-dir>/briefing.md` with the fields topic, account type, output language, what the visual says, what the text adds, facts ("use only these"), known context gaps. State in the skill that its questions on account type, missing context and feedback are answered by this file.
  - After the text comes back, compare names and claims with the fact list by reading; the tool only checks numbers.
  - After every `render`, read the preview images, full size and phone size, and answer the five questions in writing in `plan.md` before `--final`.
  - On the warning `samples-stale`, run `samples --compare` before drawing and report shifts. With `--auto`, continue and name them at delivery.
  - If the preference "keep exports in Git" is off, write a `.gitignore` for `image.png`, `document.pdf` and `preview/` into the post folder.
  - At most three repair rounds, then show the state and name the problem.
- [ ] **Step 4: Run scenarios 1–7.** Read every output image. Fix the instructions, not the outputs, and rerun until all pass twice in a row.
- [ ] **Step 5: Commit** `✨ feat: add social-post skill`

### Task 11: Skill `visuals-onboarding`

**Files:**

- Create: `skills/visuals-onboarding/SKILL.md`, `skills/visuals-onboarding/kit-template.md`
- Modify: `tests/README.md`

- [ ] **Step 1: Add the scenarios.**
  1. Project with a CSS variable file, two fonts, an SVG logo and a written style guide: kit is valid, assets are referenced and not copied, three bold frames and one quiet frame shown with the same topic.
  2. The style guide and the CSS name different main colors: the conflict is shown as a choice.
  3. Empty project with only a color and a font file: the short path from spec 6.5, with the note that this is a starting point.
  4. Second run on an edited `kit.md`: the change is shown before writing, untouched parts stay byte for byte.
  5. A `tokens.json` in the Claude format: imported to DTCG.
  6. A style guide for A4 documents only: frames are recomposed for 4:5; no element is merely scaled down.
- [ ] **Step 2: Write `SKILL.md`** with the seven steps of spec 6.4. Show the frame variants as one side-by-side image through `render` previews and name the files. Questions one at a time, each with a default. Register `kit.md` in the `## Context files` table with a Summary that contains "design kit".
- [ ] **Step 3: Write `kit-template.md`:** headings and hints only, no values.
- [ ] **Step 4: Run scenarios 1–6,** then run `social-post` scenario 1 on a kit that onboarding made. Rerun until all pass twice in a row.
- [ ] **Step 5: Commit** `✨ feat: add visuals-onboarding skill`

### Task 12: Acceptance and release preparation

- [ ] **Step 1: Run onboarding in the owner's project** with the plugin loaded through `--plugin-dir`. The owner has chosen the full color surface for bold and the white head with a pale surface for quiet pages. The kit is committed there only when the owner says so.
- [ ] **Step 2: Make one single image, one document and a series of two** on topics the owner names, at least one of them on the server. The owner judges whether they would publish them with small text changes at most.
- [ ] **Step 3: Feed problems back** into skills, checks or kit, each with a test or scenario, and repeat Step 2 for the affected form.
- [ ] **Step 4: Prepare the release** by `docs/family-docs.md`, section "First release", items 1–5. The README states: tested on Linux; macOS and Windows supported by design but untested; Node 22+.
- [ ] **Step 5: Ask the owner** before merging, tagging and publishing.
