# Text Graphics and Design System Take-over Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build cc-visuals v0.2.0: vector graphics for running text as SVG files that the tool sets, checks and exports, the skill `text-graphics`, and an onboarding that takes over an existing design system completely.

**Architecture:** A graphic is one SVG file. The existing tool opens it in the same isolated page as a post, writes line breaks, colors and icons into it, and saves it back. The layout and paint checks of stage 1 learn a second kind of canvas through a `rules` object on the session, so posts and graphics share one measuring code. New kit fields are additive; `schema` stays 1.

**Tech Stack:** Node 22+, `playwright-core` 1.66.1, SVG 1.1 subset, `node:test`. WeasyPrint 70.0 in CI only.

**Spec:** `docs/superpowers/specs/2026-12-25-text-graphics-design.md`

## Global Constraints

- All global constraints of `docs/superpowers/plans/2026-12-24-self-contained-posts.md` stay in force: `playwright-core` is the only dependency; no default look; a missing value is an error that names the field; pages render without JavaScript and network; no `curl`, `wget`, `sudo`, `--force`; `SKILL.md` files hold the full tool command, `_shared/` files never contain its placeholders.
- This repo is public. Nothing from the owner's projects goes into code, tests, examples, docs or commit messages. No code or rule text is copied from other projects.
- Kits made with v0.1.0 load and render exactly as before. Posts keep 1080 × 1350 px and the rule that text belongs in HTML.
- Calling the tool twice on a graphic changes nothing the second time. The visible text is the only copy of a text.
- Contrast 4.5:1 for text, 3:1 for shapes and large text. Large is 24 px, or 18.66 px in bold, **as shown to the reader**.
- Limits that only warn: 9 items, 12 connectors, 8 bars, 2 accents.
- Work on the branch `feat/text-graphics`. Nothing is pushed to `main` before the release, because every `feat` there creates one.
- Commits: Conventional Commits with gitmoji. Markdown paragraphs are single unbroken lines.

## Review Focus

1. A word wider than its text block, common in German: `word-too-wide` with the word and both widths, never an endless loop or a silent overflow. (Task 4)
2. `&`, `<`, quotes, umlauts and comments in a graphic: unchanged after two calls. (Task 4)
3. Values such as `1200.5` in a chart whose label reads `1.200,5`, and negative values: recognised as the same number. (Task 7)
4. A file saved by a drawing program with a doctype, own namespaces, transforms and a style block: opens, keeps the edit, exports. One with entities or `foreignObject`: refused with a message that says how to export it instead. (Task 8)
5. Project folders and file names with spaces and umlauts. (Task 5)

## What the early test settled

These notations were tried in Chromium and WeasyPrint 70.0 and look the same in both. The tool writes nothing else.

- A line with one run: `<tspan x y>`; `text-anchor` on the `text` element works.
- A line with several runs (fallback font, bold word) in a centred or right-aligned text: every run is a sibling `tspan` with its own computed `x`, `y` and `text-anchor="start"`. Otherwise WeasyPrint draws the runs over each other. In a left-aligned text only the first run needs `x` and `y`.
- Spaces between runs stand inside a run. Runs are never nested.
- Unused soft hyphens stay in the text; both engines hide them.
- Icons as a `g` with `transform="translate(…) scale(…)"`, `currentColor` replaced by the color.
- Right-to-left lines come out in the wrong order in WeasyPrint, whatever the notation.

## File structure

```text
plugins/cc-visuals/skills/
  text-graphics/SKILL.md                new
  visuals-onboarding/SKILL.md, kit-template.md   changed
  social-post/SKILL.md                  one line: no frames -> onboarding
  _shared/graphics-in-text.md           new: when, where, forms, limits, placing
  _shared/svg-format.md                 new: file format, attributes, codes, building blocks
  _shared/kit-format.md, visual-planning.md, skill-contract.md   changed
  _shared/scripts/visuals.mjs           commands graphic, adopt, icons
  _shared/scripts/lib/
    kit.mjs            loads the new fields through kit-graphics.mjs
    kit-graphics.mjs   new: graphics, palettes, fallback fonts, tags, warnings
    color.mjs          contrast ratio, distance under color vision deficiency
    graphic.mjs        new: lint, open, set, save one graphic
    set-graphic.mjs    new: the functions that run in the page (lines, runs, colors, icons)
    check-graphic.mjs  new: form rules, charts, limits, facts of a graphic
    graphic-files.mjs  new: manifest, exports, adoption of edits
    check-layout.mjs, check-paint.mjs, session.mjs, compose.mjs, samples.mjs   changed
tests/visuals/
  kit-graphics.test.mjs, graphic.test.mjs, check-graphic.test.mjs, adopt.test.mjs, weasyprint.test.mjs   new
  fixtures/graphics/*.svg, fixtures/edited/*.svg   new
```

---

### Task 1: New kit fields

**Files:**

- Create: `lib/kit-graphics.mjs`, `tests/visuals/kit-graphics.test.mjs`
- Modify: `lib/kit.mjs`, both `tests/visuals/fixtures/kits/*/kit/kit.json` and token files, `harbor/kit/frames/graphic-header.svg` (new), `harbor/brand/icons/tags.json` (new)

**Interfaces:**

- Produces on the kit returned by `loadKit`:
  - `kit.graphics: null | { font: string, placements: Record<string, { kind: "website" | "document", width: number, shownAt: number, minType: number }>, title: "inside" | "caption", header: null | { svg: string, height: number }, margin: number, corners: (number | "round")[], connectors: "right-angled" | "free" }`. `shownAt` and `minType` are CSS px; the file has strings with `px`, `mm` or `pt`.
  - `kit.worlds[w].graphic: Record<string, string>` like `bold` and `quiet`; `kit.worldUse[w]: string | undefined`; `kit.worldLogos[w]: Record<string, string>`
  - `kit.fallbackFonts: string[]`, `kit.iconTags: Record<string, string[]> | null`
  - `kit.fonts[i].installed?: true` (then without `file`)
- Produces: `graphicColors(kit, world: string): Record<string, string>` in `kit-graphics.mjs`: palettes flattened to `category-1`, `step-1`, `status-<name>-area|line|text`, then the world's `graphic` roles over them.

Fixture values, different on purpose:

| Field             | harbor                                                                | orchard                                                                                                                         |
| ----------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `placements`      | `web`: website, width 1600, shownAt `1100px`, minType `14px`          | `page`: document, width 1200, shownAt `160mm`, minType `7pt`; `margin-note`: document, width 600, shownAt `55mm`, minType `7pt` |
| `title`, `header` | `inside`, `frames/graphic-header.svg` with slots `kicker` and `title` | `caption`, none                                                                                                                 |
| `margin`          | 40                                                                    | 0                                                                                                                               |
| `corners`         | `[0, "round"]`                                                        | `[12]`                                                                                                                          |
| `connectors`      | `right-angled`                                                        | `free`                                                                                                                          |
| second world      | `night` with `use` and `logos: { "light": "dark" }`                   | none                                                                                                                            |
| `palettes`        | categories (3), status `good` and `bad`                               | steps (3)                                                                                                                       |

- [ ] **Step 1: Write the failing tests** in `kit-graphics.test.mjs`

```js
test("units become px as shown", async () => {
  const { kit } = await loadKit(kitDir("orchard"), projectDir("orchard"));
  assert.ok(Math.abs(kit.graphics.placements.page.shownAt - 604.72) < 0.01);
  assert.ok(Math.abs(kit.graphics.placements.page.minType - 9.333) < 0.001);
});
test("palette names and roles share one list", async () => {
  const { kit } = await loadKit(kitDir("harbor"), projectDir("harbor"));
  const colors = graphicColors(kit, "day");
  for (const name of ["surface", "field", "category-1", "status-good-area"])
    assert.match(colors[name], /^#[0-9a-f]{6}$/);
});
test("a v0.1.0 kit still loads", async () => {
  const { kit, errors } = await brokenKit("harbor", stripNewFields);
  assert.deepEqual(errors, []);
  assert.equal(kit.graphics, null);
});
test("a post made with a v0.1.0 kit looks the same", async () => {
  /* composed HTML and PNG equal those of the full kit */
});
test("a kit may have graphics without frames", async () => {
  /* delete json.frames, and bold/quiet of each world -> errors [] */
});
test("neither frames nor graphics is an error", async () => {
  /* errors include { field: "frames" } */
});
```

Plus one table test `[mutation, expected field]`: unknown unit → `graphics.placements.web.shownAt`; `kind: "tv"` → `graphics.placements.web.kind`; `font` not in `fonts` → `graphics.font`; `title: "inside"` without header → `graphics.header`; header without the slot `title` → `graphics.header`; header with a color value → `graphics.header`; `corners: ["big"]` → `graphics.corners`; world without `graphic` → `worlds.day.graphic`; missing role `field` → `worlds.day.graphic.field`; palette entry that is no color token → `palettes.categories[0]`; `fallbackFonts` naming an unknown family → `fallbackFonts[0]`; world logo that is not in `logos` → `worlds.night.logos.light`; `icons.tags` missing file → `icons.tags`; a font with both `file` and `installed` → `fonts[0]`.

- [ ] **Step 2: Run** `node --test tests/visuals/kit-graphics.test.mjs`. Expected: FAIL, `graphicColors` is not exported.
- [ ] **Step 3: Implement.** `kit-graphics.mjs` exports `readGraphics(json, { fail, file, color, fontFamilies, logos }): { graphics, palettes, fallbackFonts, iconTags }` and `graphicColors`. Role list for `graphic`: the six roles of posts plus `field`. The header's height is its root `viewBox` height; its slots are `text` elements with `data-slot`, colors only as `data-fill`/`data-stroke`.
- [ ] **Step 4: Run** the new file and `kit.test.mjs`. Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: add kit fields for graphics, palettes and color worlds`

### Task 2: Warnings about colors in the kit

**Files:** Modify `lib/color.mjs`, `lib/kit-graphics.mjs`, `lib/kit.mjs`, `visuals.mjs` (`validate`); Test `color.test.mjs`, `kit-graphics.test.mjs`

**Interfaces:**

- Produces: `contrast(hexA: string, hexB: string): number`, `cvdDistance(hexA, hexB, kind: "protan" | "deutan"): number` (100 × distance in OKLab after simulation) in `color.mjs`.
- Produces: `kit.warnings: { field: string, detail: string }[]`; `validate` prints them as `warnings`, exit code stays 0. `validate` also prints `graphics: { placements, title, headerHeight }`.

- [ ] **Step 1: Write the failing tests**: `contrast("#000000", "#ffffff")` is 21; `cvdDistance` of a red and a green with equal lightness is below half of the same pair's distance without simulation; a world whose `muted` is too weak on `surface` gives a warning with the field `worlds.day.graphic.muted`; the same for the frame roles `bold` and `quiet`; two neighbouring categories below 10 give `palettes.categories[1]`; both fixture kits have no warnings.
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement.** Pairs: `text`, `muted`, `accent` on `surface`, `text` on `field`, `on-accent` on `accent`, each status `text` on its `area` need 4.5; `line` on `surface` needs 3. Simulation: published matrices for dichromacy in linear sRGB, with their source in a comment. Adjust a fixture color if it warns.
- [ ] **Step 4: Run** both files. Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: warn about weak color pairs in every color world`

### Task 3: Logos per world, installed fonts, posts without frames

**Files:** Modify `lib/compose.mjs`, `lib/session.mjs`, `lib/check-paint.mjs`, `lib/piece.mjs`, `visuals.mjs`; Test `render-suite.mjs`, `check-paint.test.mjs`, `piece.test.mjs`

**Interfaces:**

- Produces: `fontFaces(kit): string` in `compose.mjs`, the `@font-face` rules of all fonts with a file; reused by graphics.
- Produces: `missingInstalledFonts(session, kit): Promise<string[]>` in `check-paint.mjs`.

- [ ] **Step 1: Write the failing tests**: a harbor post in the world `night` shows `logo-dark.svg` where the frame says `light`; a kit whose only font is `{ family: "Liberation Sans", installed: true }` renders without `font-foreign`; with `family: "No Such Font"` the result is one finding `font-missing` (block) that names the font, and no other font finding; `render` with a kit without frames ends with code 1 and the error field `frames`; `validate` works for such a kit.
- [ ] **Step 2: Run** the three files. Expected: FAIL.
- [ ] **Step 3: Implement.** A used font is fine when it is a custom font, or its reported family equals an installed family of the kit.
- [ ] **Step 4: Run** `node --test "tests/visuals/*.test.mjs"`. Expected: PASS, including all tests of stage 1 unchanged.
- [ ] **Step 5: Commit** `✨ feat: support logos per color world and installed fonts`

### Task 4: Open and set a graphic

**Files:** Create `lib/graphic.mjs`, `lib/set-graphic.mjs`, `tests/visuals/graphic.test.mjs`, `tests/visuals/weasyprint.test.mjs`, `tests/visuals/fixtures/graphics/{steps,bars,formula}.svg`; Modify `.github/workflows/tests.yml`

**Interfaces:**

- The header is a group with `data-header`. A call replaces its content from `title`, `data-kicker` and the kit's header file. Without `data-header` nothing is touched, so a freed header stays as the user left it.
- Consumes: `graphicColors`, `fontFaces`, `launch`, the isolation of `openPiece` (factor its context and routing out as `openIsolated(browser, { html, files, viewport })` in `session.mjs`).
- Produces: `lintGraphic(source: string): Finding[]` with the codes `graphic-active` and `graphic-format`.
- Produces: `openGraphic(browser, kit, source: string): Promise<GraphicSession>`; a session as from `openPiece` plus `size: { width, height }`, `world`, `placements: string[]`, `form`, `language`, `rules` (Task 6). The page holds one `.frame` with one `.centre` whose shadow root holds the parsed `svg`.
- Produces: `setGraphic(session, kit): Promise<{ source: string, findings: Finding[] }>`.

Attributes, the contract for all later tasks and for `svg-format.md`:

| Where               | Attribute                                                              | Meaning                                                                                    |
| ------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| root                | `lang`, `data-placements`, `data-form`, `data-world` (optional)        | language, one or more placement names, form in a few words, color world                    |
| root                | `data-kicker` (optional)                                               | kicker of the header; the title of the header is the `title` element                       |
| `text`              | `data-width`, `data-line-height` (default 1.25)                        | break at this width                                                                        |
| `text`              | `data-valign="top \| middle \| bottom"`                                | `y` is the first baseline, the middle of the block of capitals, or the last baseline       |
| any                 | `data-fill`, `data-stroke`                                             | name from `graphicColors`                                                                  |
| `g`                 | `data-icon`, `data-box="x y size"`, `data-color`                       | the kit's icon, its place and its color                                                    |
| written by the tool | `data-line`, `data-break="none \| hyphen"`, `data-fallback` on `tspan` | first run of a line; how the line before ended when not at a space; run in a fallback font |

- [ ] **Step 1: Write the failing tests**, for both kits where the kit matters:

```js
test("a second call changes nothing", async () => {
  for (const file of fixtures) {
    const first = await set(file);
    assert.equal((await setSource(first.source)).source, first.source);
  }
});
test("a text without data-width keeps its lines", …);
test("words around & < > \" ü and a comment survive two calls", …);
test("a centred line with a fallback run gets one start per run", async () => {
  // orchard with fallbackFonts, "Menge ∈ Gruppe": three sibling tspans, each with x, y and text-anchor="start"
});
test("a bold word stays bold after breaking again at another width", …);
test("a soft hyphen breaks, and joins again when the width grows", …);
test("Japanese breaks without adding spaces", …);
test("a word wider than its block", …); // [{ code: "word-too-wide", severity: "block", text: "Donaudampfschifffahrt" }]
test("the middle of a block stays when it gets more lines", …); // difference of the centres <= 1
test("a role changes when the world changes", …);
test("an unknown role or icon is named", …); // color-unknown, icon-missing
test("an icon has no currentColor left and is not doubled by a second call", …);
test("the header holds kicker and title", …); // harbor only
test("a character that no font has", …); // font-foreign from the later check, no crash here
```

The fallback tests use the installed Japanese font that a layout test of stage 1 already needs, entered as an installed font in a copy of the kit.

Lint table `[markup, code]`: `<script>`, `onclick=`, `<foreignObject>`, `<!ENTITY`, `href="https://…"`, `url(https://…)`, `@import` → `graphic-active`; `<style>`, `class=`, `<marker>`, `<filter>`, `<mask>`, `<image href="data:…">`, `<!DOCTYPE svg …>` without entities, gradient without `gradientUnits="userSpaceOnUse"` → `graphic-format`; not well-formed, no `viewBox` at `0 0`, unknown placement, missing `lang` → `graphic-invalid`. `href="#id"` and `url(#id)` pass.

- [ ] **Step 2: Run** `node --test tests/visuals/graphic.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Parse with `DOMParser` as `image/svg+xml` inside the page and import the node; save with `XMLSerializer`. Order in the page: read runs from the existing `tspan`s and join them (space, nothing for `none`, soft hyphen for `hyphen`), split runs by font coverage, break with `getComputedTextLength`, write lines as in "What the early test settled". Coverage per distinct character through `CSS.getPlatformFontsForNode`, main font first, then `fallbackFonts` in order. Scripts without spaces split with `Intl.Segmenter`, as `splitWords` in `check-layout.mjs` does; move that function to a shared place instead of writing it twice.
- [ ] **Step 4: WeasyPrint test.** Every fixture, after `setGraphic` with both kits, is placed in a page as `img` and turned into a PDF with WeasyPrint 70.0, then rasterised with `pdftoppm` and compared with the browser picture: at most 1 % of the pixels differ by more than 60 in a channel, and `pdfimages -list` shows no image. A negative control has to fail: a centred line with three runs in the notation that WeasyPrint draws over each other. The test is skipped where WeasyPrint is missing, unless `CC_VISUALS_REQUIRE_WEASYPRINT=1`; CI sets it and installs Pango and WeasyPrint.
- [ ] **Step 5: Run** both files. Expected: PASS, WeasyPrint test not skipped here (`uv` is available).
- [ ] **Step 6: Commit** `✨ feat: set lines, colors and icons in SVG graphics`

### Task 5: Command, previews, exports and manifest

**Files:** Create `lib/graphic-files.mjs`; Modify `visuals.mjs`, `lib/export.mjs`; Test `graphic.test.mjs`, `write.test.mjs`

**Interfaces:**

- Produces: command `graphic <file.svg>... --kit <dir> [--project <dir>] [--text <file>] [--final] [--png] [--pdf] [--double]`. It writes the set graphic back, `preview/<name>.png` and `preview/<name>-phone.png` (360 px wide). Output `{ graphics: [{ file, findings, previews, exports, size }], browser }`; exit code 1 if any finding blocks.
- `--final` without blocking findings writes `export/<name>.png` for a website placement, for a document in a right-to-left language as well, `export/<name>.pdf` with `--pdf`, and the record in `manifest.json`.
- Produces: `recordGraphic(dir, name, record)` and `readRecords(dir)`; record `{ sha256, kitVersion, pluginVersion, language, world, form, placements, title, kicker, edited: boolean, elements: Record<string, { text, fill, stroke, box: [x, y, w, h] }>, exports: string[] }`. `edited` is only ever set to `true` by `adopt` and stays so through every later `--final`. Every element with a help attribute gets an `id` when the graphic is set, so that `elements` can name it; `box` is in drawing units.
- The command writes `.gitignore` in the graphics folder: always `preview/`, and `export/*` with one exception line per file named with `--keep <file>`. The skill passes the files a text points to, or none or all, as the preference says.
- `writeInside`, `shoot` and `printPdf` take the canvas size as a parameter; posts pass theirs.

- [ ] **Step 1: Write the failing tests**: exit code and output shape; the file on disk is complete or untouched (a finding `graphic-active` leaves it byte for byte); PNG is `width` px wide and with `--double` twice that; PDF has one page of the drawing's proportions, embedded fonts and no image (`pdffonts`, `pdfimages`); a document placement makes no PNG, the same graphic with `lang="ar"` does; blocked `--final` writes no export and removes an older one; `git status` in a temporary repository shows only a kept export; a folder `Grafiken für Übersicht` with a file `ablauf prüfung.svg` works; two files in one call share one browser.
- [ ] **Step 2: Run.** Expected: FAIL, unknown command.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the whole suite. Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: add the graphic command with previews and exports`
- [ ] **Step 6: Files for the owner.** Make two graphics with the owner's kit from the workspace of stage 1 (a flow with icons and a centred text, a bar chart), and send both with a short German guide: open in the drawing program, change one word and one color, save or export as SVG under a new name, send back. Go on with Task 6 without waiting. The answer feeds Task 8.

### Task 6: Layout and paint checks for graphics

**Files:** Modify `lib/check-layout.mjs`, `lib/check-paint.mjs`, `lib/session.mjs`, `lib/graphic.mjs`, `lib/checks.mjs`; Test `check-graphic.test.mjs`, existing check tests

**Interfaces:**

- Produces: `session.rules: { canvas: { width, height }, margin, minDistance, minType, minTypeSmall, largeType, largeBoldType, svgText: boolean }`, filled by `openPiece` (1080 × 1350, 33, 28, 72, 56, `false`) and `openGraphic`. For graphics, `minType = max over placements of minType / shownAt × width of the drawing`, and the large sizes are 24 and 18.66 px converted the same way.
- `checkLayout` and `checkPaint` read sizes only from `session.rules`; the constants `WIDTH`, `HEIGHT`, `MIN_TYPE` are used by posts alone.
- With `svgText`, `text` elements are measured as text blocks, one block per `text` element, and take part in every text and contrast check.

- [ ] **Step 1: Write the failing tests** as a table `[label, code, svg that fires, svg that passes]` for both kits: text on a line, text over the edge of its box, two labels over each other, text in the margin (harbor 40, orchard 0), type at 0.9 and 1.0 of `minType` in the strictest of two placements, weak text, large text at 3.2:1 (passes) and small text at 3.2:1 (fires), weak shape, a color set by hand outside the kit, a foreign font, a label hidden behind a shape. Passing cases that must stay silent: a label on a patch in the surface color that lies over its connector; the same patch on an accent area counts as an edge.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** An outline point counts only where the shape is really visible: nothing opaque lies above it, and its color differs from what lies directly below. Use hit testing in the shadow root with the viewport as large as the drawing.
- [ ] **Step 4: Run** the whole suite. Expected: PASS; no test of stage 1 changed except where it names a constant.
- [ ] **Step 5: Commit** `✨ feat: check layout and contrast of SVG graphics`

### Task 7: Form rules, charts, limits and facts

**Files:** Create `lib/check-graphic.mjs`; Modify `lib/check-facts.mjs`, `visuals.mjs`; Test `check-graphic.test.mjs`, `facts.test.mjs`

**Interfaces:**

- Produces: `checkGraphic(session, kit, { others: { file, form }[] }): Promise<Finding[]>` and `checkGraphicFacts({ visibleText, values, sourceText, planMd, language }): Finding[]`.
- Attributes: `data-connector` on lines, `data-item` on elements that are compared, `data-structural` on step numbers, `data-decor` as in posts. `data-chart="bars | stacked | points | areas"` with `data-axis="x | y"` on a group, `data-value` (plain number with a point) on each `rect` or `circle` in it.

| Code                                                         | Severity    | Fires when                                                                                                        |
| ------------------------------------------------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `title-missing`, `alt-missing`                               | block       | no `title`, no `desc`                                                                                             |
| `corner-foreign`                                             | block       | `rx` or `ry` not in `corners`; `round` allows half of the shorter side                                            |
| `connector-slanted`                                          | block       | kit asks for right angles and a `data-connector` has a slanted or curved part                                     |
| `chart-value-missing`                                        | block       | shape in a chart without `data-value` and without `data-decor`                                                    |
| `chart-mismatch`                                             | block       | length, position or area is more than 1 % of the largest, and more than 1 unit, off                               |
| `chart-baseline`                                             | block       | bars do not share one base line, or stacked parts leave gaps                                                      |
| `chart-label`                                                | block       | bars and areas: a value is not among the visible numbers; points: a value is neither visible nor in text or facts |
| `number-unsourced`, `number-ambiguous`                       | as in posts | number neither in the text nor in the facts                                                                       |
| `many-items`, `many-connectors`, `many-bars`, `many-accents` | warn        | limits from the global constraints                                                                                |
| `form-repeated`                                              | warn        | another graphic in the folder has the same `data-form`                                                            |
| `width-unusual`                                              | warn        | drawing width differs from the first placement's `width`                                                          |

- [ ] **Step 1: Write the failing tests**: one firing and one passing SVG per code; bars `42` and `21` with lengths 400 and 200 pass, 400 and 220 fire; points on one line within the scale pass; areas compare `width × height` or `r²`; value `1200.5` with the label `1.200,5` in `lang="de"` passes; `-12` with the label `−12` passes; a number from `--text` passes without a fact list; one in neither place blocks.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Points: fit the scale through the smallest and the largest value and measure the others against it; with two points there is nothing to compare. Reuse `extractNumbers`.
- [ ] **Step 4: Run** both files. Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: check charts, form rules and numbers in graphics`

### Task 8: Keep edits made by the user

**Files:** Modify `lib/graphic-files.mjs`, `lib/graphic.mjs`, `visuals.mjs`; Create `tests/visuals/adopt.test.mjs`, `fixtures/edited/*.svg`

**Interfaces:**

- Produces: command `adopt <graphics folder> --kit <dir> [--project <dir>]`, output `{ files: [{ file, status: "unchanged" | "edited" | "new", freed: string[], findings }] }`.
- `graphic` on a file whose record says `edited: true` turns every blocking finding except `graphic-active` and `graphic-invalid` into a warning, and adds one warning `edited-outside`. A finding that was turned into a warning carries `wouldBlock: true`, so that the skill still repairs what it changed itself, above all wrong numbers and chart values.
- What a program dropped from the root (`lang`, `data-world`, `data-placements`, `data-form`) comes from the record. In an edited file any `viewBox` is accepted, and coordinates are compared relative to it. Only a file that cannot be parsed stays `graphic-invalid`.
- An edited title or kicker inside the header is written back to `title` and `data-kicker`; any other change in the header frees it.

- [ ] **Step 1: Write the failing tests**
  - An untouched file is `unchanged`, and after a kit change `graphic` gives it the new colors.
  - A changed word, a changed color and a moved label free exactly these elements; the others still follow a changed kit, in the same test run.
  - A line break moved by hand stays.
  - Repairs by the model between two calls of `graphic` free nothing (`adopt` was not called).
  - A file with doctype, a foreign namespace, a wrapping `transform`, a style block and without any `data-*` attribute: status `edited`, exports work, findings only warn.
  - A file with `<!ENTITY` or `foreignObject`: `graphic-active`, and the detail says to export as plain SVG without editing data for the program.
  - Renamed ids with the help attributes still there: all of them are freed and nothing is overwritten.
  - An edited title in the header is kept by the next call, and `title` has the same words.
  - `edited` survives `--final`: a color the user chose does not block two runs later.
  - A font name such as `Family-Bold`, written by a program, is mapped to the family and weight of the kit. Without that, PNG and PDF would show a substitute with only a warning.
  - The files the owner sent back, reduced to neutral content, become fixtures. **Task 8 is not complete without them.** If they are missing, do Tasks 9 to 11 first.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Compare what is rendered with the record, not the markup: text joined over lines plus its line breaks, computed fill and stroke, box within 1 unit. In an edited file every element that still has a help attribute but no matching record is freed too, because a program may have renamed its `id`.
- [ ] **Step 4: Run** the whole suite. Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: keep edits made in drawing programs`

### Task 9: Samples of graphics and icon search

**Files:** Modify `lib/samples.mjs`, `visuals.mjs`, `lib/side-by-side.mjs`; Test `samples.test.mjs`, `side-by-side.test.mjs`

**Interfaces:**

- A sample is a folder with `piece.json` or with `graphic.svg`. `samples --approve` and `--compare` treat both.
- Produces: command `icons <word>... --kit <dir>`, output `{ icons: [{ name, matches: string[] }] }`, at most 20, best match first, searching names and tags; without tags only names.
- `side-by-side` keeps the proportions of the pictures instead of a fixed 4:5 box.

- [ ] **Step 1: Write the failing tests**: approve, then shift one label by 5 units → `sample-shifted`; a kit with only graphic samples works; `icons ship` finds `anchor` through the tag in harbor and nothing in orchard, which has no tags; two landscape pictures are shown with 16:9 boxes.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** both files. Expected: PASS.
- [ ] **Step 5: Commit** `✨ feat: approve samples of graphics and search icons`

### Task 10: Knowledge files

**Files:** Create `_shared/graphics-in-text.md`, `_shared/svg-format.md`; Modify `_shared/kit-format.md`, `_shared/visual-planning.md`, `_shared/skill-contract.md`; Test: extend `building-blocks.test.mjs` and the test that every finding code is explained

- [ ] **Step 1: Read** both research reports on visual explanation, and the two on rendering for what concerns SVG and charts. Condense findings, mark claims with a single source.
- [ ] **Step 2: Extend the tests, watch them fail**: every code from Tasks 3 to 9 is explained in `svg-format.md` or `layout-and-legibility.md`; every SVG example in `svg-format.md` runs through `graphic` with both kits without a blocking finding, apart from facts.
- [ ] **Step 3: Write `svg-format.md`**: skeleton of a file, the attribute table of Tasks 4 and 7, what is kept out and why, order of layers (lines, patches, boxes, texts), named groups, codes with usual repair, building blocks (box with label, right-angled connector with arrowhead, label on a connector, bars, points, number tile, step card, lane, dimension line for plans).
- [ ] **Step 4: Write `graphics-in-text.md`**: spec 7.2 and 7.3; which passages deserve a graphic and which do not; form by the structure of the statement, extending the table in `visual-planning.md` by layers, iceberg, swimlanes with a line of visibility, cause groups, traceability, plan to scale, notation; how a graphic and its caption share the work; placing as image or note, with one example each in neutral words; second run on a text.
- [ ] **Step 5: Update `kit-format.md`** (all fields of Task 1, new preferences, which part is needed for which skill) and `skill-contract.md` (file rules for graphics).
- [ ] **Step 6: Run** the whole suite, including `no-design.test.mjs`. Expected: PASS.
- [ ] **Step 7: Commit** `📝 docs: add knowledge files for graphics in texts`

### Task 11: Skill `text-graphics`

**Files:** Create `skills/text-graphics/SKILL.md`; Modify `skills/social-post/SKILL.md` (kit without frames → onboarding; not for graphics inside texts)

**Interfaces:** Consumes the commands `setup`, `adopt`, `graphic`, `icons`, `validate`, `samples --compare`.

- [ ] **Step 1: Write the scenarios** in the workspace, with fictional texts and a fixture kit, before the skill: (a) a 1,200-word article with one passage worth a chart, one worth a flow, one list that looks tempting but is not worth it; (b) an opinion piece that needs no graphic; (c) a single graphic from a request without a text; (d) a second run after a number in the text changed and the user changed a color in one file; (e) `--auto` with a kit that lacks `graphics`. Write down for each what must and must not happen.
- [ ] **Step 2: Run scenario (a) without the skill** through the harness of stage 1 and note what goes wrong. This is the failing test.
- [ ] **Step 3: Write the skill** along spec 7.1: recall and `setup`; `adopt` before anything else when the graphics folder exists; plan with passages, rejected passages, two other forms per graphic; draw; `graphic --text`; look at every preview at full and phone size with the five questions and the three additional ones of the spec; all graphics together; place; `graphic --final`; deliver with the PNG first for websites, the note about fonts for documents, right-to-left note where it applies. Same structure, tool command block and feedback step as `social-post`. Model hint in one line before drawing.
- [ ] **Step 4: Run all five scenarios** and repair the skill until each expectation holds. Look at every graphic.
- [ ] **Step 5: Commit** `✨ feat: add the skill text-graphics`

### Task 12: Take-over and extension in `visuals-onboarding`

**Files:** Modify `skills/visuals-onboarding/SKILL.md`, `kit-template.md`

- [ ] **Step 1: Write the scenarios**: (a) a fictional project with a rule document of about 60 statements, two color worlds, status colors, a print section and one contradiction; (b) a v0.1.0 kit that the user has edited and that gets the part for graphics; (c) a project that only wants graphics, no posts. Expectation for (a): each statement appears in `import.md` exactly once with a place, the print section under "waiting", the contradiction as a question.
- [ ] **Step 2: Run (a) with the current skill** and note which statements get lost. This is the failing test.
- [ ] **Step 3: Extend the skill**: purpose of the kit first (posts, graphics, both); `import.md` and the second reading (spec 8.2); every world with `use`, `logos` and all roles; palettes; placements, asked with examples in words a user understands; title inside or as caption; redraw of an existing graphic or two variants (8.3); graphic samples; extension of a kit (8.4); new preferences; optional line in `CLAUDE.md`. `validate` warnings are shown to the user as a decision.
- [ ] **Step 4: Run all three scenarios**, repair, look at the pictures.
- [ ] **Step 5: Commit** `✨ feat: take over complete design systems in the onboarding`

### Task 13: Acceptance and release preparation

- [ ] **Step 1: Take-over.** On a private copy of the owner's design files, run the onboarding for the whole existing design system with all color worlds. Give `import.md` to the owner. Every row marked for stage 2 in the private inventory is ticked or explained.
- [ ] **Step 2: Five graphics** redrawn from their texts, next to the originals: flow or decision, chart, plan to scale, UML drawing, cards or number tiles. One longer text through the whole skill.
- [ ] **Step 3: Owner's verdict** on pictures, `import.md`, and the edit in a drawing program with the final version. Repair until it holds.
- [ ] **Step 4: Docs** by the table "Every later change" in `docs/family-docs.md`: README, `plugin.json`, `CLAUDE.md`; local commits in the marketplace and org profile repos; the proposed line in cc-content only with the owner's OK for that repo; drift check.
- [ ] **Step 5: Final review** of the branch, one repair pass, whole suite.
- [ ] **Step 6: Ask the owner** before pushing, merging and releasing. The merge creates v0.2.0 by itself.
