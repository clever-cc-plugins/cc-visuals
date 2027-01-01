# Design Systems (Release 1 of 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build cc-visuals v0.4.0: the skill `design-system`, which creates a design system with the user by interview or from existing visuals and makes a website theme with approved sample pages from it, and a design kit that refers to that system instead of copying it.

**Architecture:** The one tool command stays the entry point. A new loader reads a design system (index, one or more token files, assets) with the same readers the kit uses; the kit loader accepts a system in place of its own tokens, fonts, logos and icons. Website pages and sheets are hand-written HTML by the skill; the tool puts the theme in, opens them in a second browser mode and checks them. Approvals record the values that make up the look, so that a changed color is noticed.

**Tech Stack:** Node 22+, `playwright-core` 1.66.1, `axe-core` 4.14.1 (new), `node:test`; Python through `uv` only for making `woff2` files.

**Spec:** `docs/superpowers/specs/2026-12-27-design-systems-design.md` (section numbers below refer to it), acceptance list `docs/superpowers/specs/2026-12-27-design-systems-acceptance.md`

## Global Constraints

- All global constraints of the three earlier plans stay in force: no default look in the plugin, a missing value is an error that names the field, no `curl`, `wget`, `sudo` or `--force`, nothing from the owner's private projects in code, tests, examples, docs or commit messages. Names of the owner's website boilerplate do not appear in the plugin.
- Kits made with v0.1.0 to v0.3.0 load, render and compare exactly as before. `schema` of the kit stays 1.
- Only `font` uses the network, after the user's yes, and only `raw.githubusercontent.com/google/fonts`.
- Only WCAG 2.2 A and AA block. Before a threshold becomes a rule, look it up at `https://www.w3.org/TR/WCAG22/`; the research reports contradict each other.
- Pages with scripts enabled exist only for website pages and sheets, always with the header `content-security-policy: script-src 'none'`. `openIsolated` stays as it is for frames and graphics.
- The plugin ships no example with a color value or font name (`no-design.test.mjs` checks this), no page template and no sheet generator.
- Commits: Conventional Commits with gitmoji, on `feat/design-systems`; nothing goes to `main` before the release. Markdown paragraphs are single unbroken lines.
- The development machine has 2 cores and 3 GB. In a task, run the test files the task names. Run the whole suite in the background and only at the end of Tasks 3, 4, 9 and 13. It takes about 27 minutes there.
- **Known failures before any change (2026-12-27):** 956 of 958 tests pass. "document exports a tagged PDF with exact pages and alt texts" fails for both kits on the development machine (Chrome 159, `pdfinfo` 24.02), because `pdfinfo -struct-text` does not print the alternative text. In a small PDF made by the same Chrome, `pypdfium2` reads it, so the test's reading is at fault and not the export. It passed in CI on 2026-12-26. Any other failure is new.

## Review Focus

1. A project folder with spaces, umlauts, `#` or `%` in its name: pages, fonts and logos load as usual. (Task 8)
2. A page that contains a script, an inline handler, an `iframe`, a refresh, or an `@import` from the network: nothing runs or loads, and the finding names it. (Task 8)
3. Generated files that Git checked out with Windows line endings: not reported as edited. (Task 5)
4. References across token files, to a name marked `$deprecated`, or in a circle: resolved, or an error that names both ends. (Task 2)
5. A color with transparency or from OKLCH outside sRGB in a role: a real contrast is calculated, never `NaN` that silently passes. (Task 2)

## What the trials settled

Tried on 2026-12-27 with Chrome 159, axe-core 4.14.1 and WeasyPrint 70.0:

- `axe.run()` never answers in a page with scripts disabled. With scripts enabled and the policy above it works, and neither script elements nor inline handlers have an effect. axe-core is loaded with `page.evaluate(source)`, not as a script element.
- `emulateMedia` by context (`colorScheme`) switches `prefers-color-scheme`, and axe-core finds contrast errors per mode.
- **Hover:** `CSS.forcePseudoState` for all links and controls at once, then a second axe-core run for `color-contrast`, finds what is only weak under the pointer.
- **Focus:** pressing Tab and comparing outline, shadow, background, border and text decoration before and after finds missing focus styles.
- **Zoom:** a page at `z` times zoom is a page with `1/z` of the width. A title in `8vw` never grows, one in `rem + vw` reaches 333% at most.
- **Text spacing:** the values of WCAG 1.4.12 injected as a style find boxes that cut off text.
- The Google Fonts repository has `ofl/<family in lowercase without spaces>/` with one complete variable file, `OFL.txt` and `METADATA.pb` (styles, weights, subsets). An unknown family answers 404. The complete file works in the browser and in WeasyPrint, regular and bold. `fontTools` from the existing lock file turns it into `woff2` (137 KB to 49 KB).
- Not tried yet: whether three directions for one brief really differ. This is Task 1, because it is a matter of the skill text and not of code.

## File structure

| File in `plugins/cc-visuals/skills/`                                                                                                     | Responsibility                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `_shared/scripts/lib/assets.mjs` (new)                                                                                                   | reads fonts, logos, icons and paths; used by kit and system |
| `_shared/scripts/lib/tokens.mjs`                                                                                                         | several files, further token types                          |
| `_shared/scripts/lib/system.mjs` (new)                                                                                                   | loads and validates a design system                         |
| `_shared/scripts/lib/roles.mjs` (new)                                                                                                    | role names, pairs and their contrast for a system           |
| `_shared/scripts/lib/kit.mjs`                                                                                                            | the field `system`                                          |
| `_shared/scripts/lib/look.mjs` (new)                                                                                                     | records the values of a look and compares two records       |
| `_shared/scripts/lib/theme.mjs` (new)                                                                                                    | CSS variables from a system; the zoom rule                  |
| `_shared/scripts/lib/generated.mjs` (new)                                                                                                | writes generated files, notices edited ones                 |
| `_shared/scripts/lib/fonts.mjs` (new)                                                                                                    | fetches an open font, makes `woff2`                         |
| `_shared/scripts/lib/measure-colors.mjs` (new)                                                                                           | colors of an image with their share                         |
| `_shared/scripts/lib/page-session.mjs` (new)                                                                                             | opens a website page or sheet                               |
| `_shared/scripts/lib/check-page.mjs` (new)                                                                                               | all checks of 8.3                                           |
| `_shared/scripts/lib/pages.mjs` (new)                                                                                                    | widths, modes, previews, approval, comparison               |
| `_shared/design-system-format.md`, `_shared/web-pages.md` (new)                                                                          | format; rules, findings and repairs for pages               |
| `design-system/SKILL.md`, `design-system/references/{interview,visual-review,from-visuals,website}.md`, `research-prompt/SKILL.md` (new) | the skill                                                   |
| `visuals-onboarding/`, `_shared/{kit-format,skill-contract}.md`, the three other skills                                                  | how they use a system                                       |

Tests are in `tests/visuals/`, one file per new module, with two fictional systems in `tests/visuals/fixtures/systems/`:

- **`ferry`**: one person. One world `main`, one mode `light`, one token file, no print values, one font, no icons, no website roles beyond the required ones.
- **`quarry`**: a company. Worlds `stone` and `water`, both with `light` and `dark`; `original.tokens.json` (a copy, untouched) plus `own.tokens.json`; CMYK and Pantone in `$extensions`; one `$deprecated` name; one deliberate deviation; an installed font (the Japanese one the existing tests already need) beside a file; logo variants per mode; one brand color too weak for text.

Names used in several tasks: a **finding** is `{ code, severity: "block" | "warn", page, text, detail }` as everywhere in the tool; an **error** is `{ field, message }`.

---

### Task 1: Three directions that differ

The riskiest assumption of the design (7.4), and the cheapest to test. No plugin code. Everything stays in the scratchpad.

- [ ] **Step 1:** Write two invented briefs of about 150 words that are far apart, one person and one company, each with purpose, audience, character with opposites, and fixed elements. Neither resembles a fixture or a project of the owner.
- [ ] **Step 2:** Make three sheets per brief as HTML and CSS by the rules of 7.4: same content in all three, a name and one sentence each, open fonts from the repository named above. Render them at 1440 px and put the three next to each other with `side-by-side`.
- [ ] **Step 3:** Judge them: cover the names; can each sheet be matched to its brief? Would it fit another brand after changing the name? Do the three differ in type, shape and use of space, not only in color? Redraw what fails, and write down which instruction led to the better result.
- [ ] **Step 4:** Show both rows to the owner and ask which sheets look alike or ordinary. **Stop here until they answer.** If the sheets do not convince, change 7.4 of the design before going on.
- [ ] **Step 5:** Keep the instructions that worked as notes for Task 11, in the scratchpad.

### Task 2: Reading a design system

**Files:** Create `lib/assets.mjs`, `lib/system.mjs`, `lib/roles.mjs`, `_shared/design-system-format.md`, both fixtures. Modify `lib/tokens.mjs`, `lib/kit.mjs` (only to use `assets.mjs`), `visuals.mjs` (`validate`). Test: `tokens.test.mjs`, `system.test.mjs`, `roles.test.mjs`.

**Interfaces:**

- Produces `mergeTokens(parts: { file: string, json: object }[]): { json, errors: string[] }`. The same path in two files is an error that names path and both files, unless the token in the later file has `$extensions["cc-visuals"].deviates` with a reason as text.
- Produces `readTokens(json, { wide = false } = {})`. With `wide` it also reads `shadow`, `duration` (`ms`, `s`) and `cubicBezier`. **Without it nothing changes**, so that a v0.3.0 kit with an odd shadow token stays valid.
- Produces from `assets.mjs`: `pathTools(dir, root, fail): { file, folder }`, `readFonts(json, tools)`, `readLogos(json, tools)`, `readIcons(json, tools): { iconsDir, iconTags }`, moved out of `kit.mjs` and `kit-graphics.mjs` with the same messages.
- Produces `loadSystem(path: string, projectDir: string): Promise<{ system, errors }>`. `path` is `design-system.json`. `system` has `file, dir, root, version, tokens (Map), tokensCss, fonts, fallbackFonts, logos, iconsDir, iconTags, worlds, defaultWorld, roles, sources, precedence, warnings`; `worlds[name] = { use, modes, logos: { [mode]: { [from]: to } } }`; `roles[world][mode][role]` is a CSS color.
- Produces from `roles.mjs`: `REQUIRED = [surface, field, text, muted, accent, on-accent, line]`, `WEBSITE = [link, link-visited, focus]`, `OPTIONAL = [raised, brand, on-brand, line-soft, accent-hover, code-field, code-text]` plus `<state>-area|-line|-text`; `weakPairs(roles): { front, back, ratio, needed }[]` with the pairs of 6.4.
- CLI: `validate --system <design-system.json> [--project <dir>]` answers `{ errors, warnings, version, worlds, roles }`; exactly one of `--kit` and `--system`.

Token paths a system uses: `color.<name>`, `role.<world>.<mode>.<role>` (always a reference, a value is an error), `font.<use>`, `size.web.<level>.phone|desktop`, `weight`, `leading`, `tracking`, `measure` (a number, meaning `ch`), `space`, `radius`, `shadow`, `duration`, `easing`, `chart`, `status`. Print values and origin stand in `$extensions["cc-visuals"]` as `print: { cmyk, pantone, source }` and `origin: "given" | "measured" | "derived"`.

- [ ] **Step 1: Failing tests for tokens:** references across two files resolve; a duplicate names both files; a marked deviation wins; a circle across files names the path; a `$deprecated` alias resolves; with `wide` a shadow becomes `0px 2px 6px 0px #…`, a duration `150ms`, an easing `cubic-bezier(0.2, 0, 0, 1)`; without `wide` the existing expectations hold unchanged.
- [ ] **Step 2: Failing tests for systems:** both fixtures load without errors; every wrong value in `design-system.json` is named (same method as `tryWrongValues`); a role with a color value instead of a reference, a missing required role, a mode without roles, a `precedence` name that is not in `sources`, and a file outside the project are errors.
- [ ] **Step 3: Failing tests for pairs:** `quarry` with `brand` as `accent` gives a warning with a ratio of about the calculated value; a role with 50% transparency is flattened on its ground first; an OKLCH color outside sRGB gives a number; `line-soft` is never checked.
- [ ] **Step 4:** Implement until `node --test tests/visuals/{tokens,system,roles,kit,kit-graphics}.test.mjs` passes.
- [ ] **Step 5:** Write `design-system-format.md` with files, index, token paths, roles, sections of the rules document (6.5) and the origin marks. A test loads the example from the document, as `document-format.test.mjs` does. Table 6.6 of the design is walked through row by row; a rule without a place is a bug of the format.
- [ ] **Step 6: Commit** `✨ feat(design-systems): read and validate a design system`

### Task 3: A kit that refers to a system

**Files:** Modify `lib/kit.mjs`, `lib/kit-graphics.mjs`, `lib/compose.mjs:82`, `lib/documents.mjs` (`kitForDocuments`), `lib/export.mjs`, `lib/graphic-files.mjs`, `_shared/kit-format.md`. Test: `kit-system.test.mjs`, a helper `twinOf(name)` in `helpers.mjs`.

**Interfaces:**

- Consumes `loadSystem`, `readTokens`, `mergeTokens`.
- `kit.json`: `"system": "<path to design-system.json>"`. With it, `fonts`, `fallbackFonts`, `logos` and `icons` in the kit are errors ("comes from the design system"); `tokens` is optional and must hold neither a color nor a path the system has.
- A part of a world is `{ "mode": "dark", …single roles as references }`. The world has to exist in the system, and the mode in that world. `use` falls back to the system's.
- **Changed shape for all kits:** `kit.worldLogos[world][part]` with `part` = `bold | quiet | graphic | document`. Kits without a system get the same map in every part. `kitForDocuments` passes on `worldLogos[world].document`, so `template.py` stays as it is.
- Produces `kit.system: { file, version } | null`. Manifests and graphic records get `systemVersion` beside `kitVersion` when there is a system.

- [ ] **Step 1: Failing test, the twin:** `twinOf("harbor")` builds a project whose system holds harbor's tokens, assets and roles, and whose kit refers to it. The post samples, one graphic and one document give the same pictures, byte for byte, as the original kit.
- [ ] **Step 2: Failing tests for errors:** each doubled field, a color in the kit's own tokens, an unknown world, an unknown mode, a system outside the project, a broken system (its errors appear with the prefix `system: `).
- [ ] **Step 3: Failing test for logos:** in a world with a `dark` replacement the bold frame shows the light logo and the quiet one the normal one.
- [ ] **Step 4:** Implement. All existing tests pass without a change to them, except where a test reads `worldLogos` directly.
- [ ] **Step 5:** Document the field in `kit-format.md`. Run the whole suite in the background.
- [ ] **Step 6: Commit** `✨ feat(kit): take colors, fonts, logos and icons from a design system`

### Task 4: Noticing a changed look

**Files:** Create `lib/look.mjs`. Modify `lib/samples.mjs`, `visuals.mjs` (`validate`, `samples`), `_shared/layout-and-legibility.md` (new code). Test: `look.test.mjs`, `samples.test.mjs`.

**Interfaces:**

- Produces `lookOf(source: kit | system): Record<string, string>`: for a kit `worlds.<w>.<part>.<role>` and `palettes.…` with their color; for a system `roles.<w>.<mode>.<role>` and every other token; for both `fonts.<family> <weight> <style>` and `logos.<name>` with a SHA-256 of the file.
- Produces `compareLook(before, now): finding[]` with the code `look-changed`, severity `block` like `sample-shifted`, `text` = name, `detail` = "Approved: … Now: …"; new and vanished names as well.
- `approved.json` gets `look`. Without it, nothing is reported.
- `samples --compare` answers additionally `pictures: { sample, approved, now }[]` for every sample with a finding, and for all of them after `look-changed`. `now` lies in the tool's image folder for this run, never in the project.
- `validate` gives the warning `look-changed` with the number of changed values, for kits with an approval that has a `look`.

- [ ] **Step 1: Failing tests:** approve, change one color token: `--compare` answers 1, names role, old and new value, and `pictures` holds two existing PNG files that differ; approve again: nothing. A changed logo file is noticed. An `approved.json` of v0.3.0 gives neither finding nor warning. `validate` warns after a hand edit.
- [ ] **Step 2:** Implement; run `look`, `samples` and `document-samples`. Then the whole suite in the background.
- [ ] **Step 3: Commit** `✨ feat(samples): notice changed colors, fonts and logos`

### Task 5: The website theme

**Files:** Create `lib/theme.mjs`, `lib/generated.mjs`; in `lib/fonts.mjs` `toWebFont`. Modify `document/document.py` (a `--web-font` branch before WeasyPrint is imported, so that it works without Pango), `lib/documents.mjs` (export `python`), `visuals.mjs`. Test: `theme.test.mjs`, `generated.test.mjs`.

**Interfaces:**

- Produces `themeCss(system, { fontUrl: (font, i) => string }): string`. Variables: `--color-<role>`, `--palette-<name>`, `--font-<use>` (family, replacement fonts, generic family), `--size-<level>`, `--weight-…`, `--leading-…`, `--tracking-…`, `--measure-…` (in `ch`), `--space-…`, `--radius-…`, `--shadow-…`, `--duration-…`, `--easing-…`. Selectors: `:root` with the default world and `color-scheme`; dark under `@media (prefers-color-scheme: dark)` and `[data-theme="dark"]`, light also under `[data-theme="light"]`; other worlds under `[data-world="<name>"]`, combined with the modes. One mode only: no media query. Names marked `$deprecated` are left out.
- Sizes: `clamp(<phone>rem, <a>rem + <b>vw, <desktop>rem)`, linear between 390 and 1440 px, 1 rem = 16 px; equal values give one `rem` value.
- Produces `zoomProblems(system): finding[]` with the code `size-ignores-zoom`: for widths 1440 and 1920, blocks when `max(z · size(width / z) / size(width))` over z = 2, 3, 4, 5 is below 2.
- Produces `writeGenerated(dir, files: Map<string, string | Buffer>, { values, replace: string[] }): { written, edited, changes }`. `generated.json` in `dir` holds SHA-256 per file and the values. Text is compared with `\r\n` read as `\n`. A file that differs from its record, or has none, is not touched and appears in `edited`; then nothing at all is written. `changes` lists `{ name, from, to }` against the recorded values.
- CLI: `theme --system <file> --out <dir> [--replace <file>]...` writes `theme.css`, `fonts/`, `assets/logo/` and `generated.json`. Weak pairs and zoom problems block. A missing website role is an error with its name. An installed font gets no file, only its name, and a `warn` finding `font-not-included`. Without `uv` the original font file is copied, with the finding `font-not-converted`.

- [ ] **Step 1: Failing tests for the CSS:** parsed in the browser, `getComputedStyle` gives the roles of both fixtures in light, in dark, and with each attribute; `ferry` has no media query; a size at 390, 915 and 1440 px has the expected value within 0.1 px.
- [ ] **Step 2: Failing tests for zoom:** 32 to 48 px passes, 16 to 160 px blocks.
- [ ] **Step 3: Failing tests for files:** second run writes the same; an edited `theme.css` stops everything and is named; `--replace theme.css` replaces it; CRLF is no edit; a changed color appears in `changes`.
- [ ] **Step 4:** Implement; the theme of `quarry` contains a `woff2` that the browser loads.
- [ ] **Step 5: Commit** `✨ feat(design-systems): export a website theme`

### Task 6: Fetching an open font

**Files:** `lib/fonts.mjs`, `visuals.mjs`. Test: `fonts.test.mjs`.

**Interfaces:** `fetchFont(family, outDir, { get = fetch }): Promise<{ family, files: { file, weight, style, sha256 }[], license, licenseFile, subsets, source, bytes }>`. Looks in `ofl/`, `apache/`, `ufl/` in this order. CLI: `font <family> --out <dir> [--look]`; with `--look` it only answers with sizes, weights and subsets and stores nothing, so that the skill can name them before the user says yes.

- [ ] **Step 1: Failing tests** with a stand-in for `get`: a variable and a static family; weights come from `METADATA.pb` as `"300 700"` or `"400"`; the licence text is stored next to the font; an unknown family is a finding `font-unknown`; no network is `network-missing`, exit code 2; an existing file is not overwritten; a file name in the metadata with `/` or `..` is refused; no other host is ever asked.
- [ ] **Step 2:** Implement. Try it once for real with a family of the owner's choice of script; the suite itself never uses the network.
- [ ] **Step 3: Commit** `✨ feat(design-systems): fetch openly licensed fonts`

### Task 7: Measuring colors

**Files:** `lib/measure-colors.mjs`, `visuals.mjs`. Test: `measure-colors.test.mjs`.

**Interfaces:** `measureColors(browser, file): Promise<{ color, share }[]>` for PNG, JPEG, WebP and SVG, largest first, at most 12, none below 0.5%. Nearly equal colors (`distance` from `color.mjs` below 3) count as one with the most frequent value. Transparent pixels do not count. CLI: `colors <image>...`.

- [ ] **Step 1: Failing tests:** an SVG with three areas of 50, 30 and 20% gives exactly these colors and shares within 1; the same as JPEG gives colors with a distance below 3; a transparent logo does not report its ground; an SVG with a script or an external address runs and loads nothing.
- [ ] **Step 2:** Implement with a canvas in the page mode of Task 8 if that exists already, otherwise do Task 8 first.
- [ ] **Step 3: Commit** `✨ feat(design-systems): measure the colors of an image`

### Task 8: Opening pages

**Files:** Create `lib/page-session.mjs`. Modify `package.json` and its lock file (`axe-core` 4.14.1), `lib/browser.mjs` (`findLibrary(dirs, name = "playwright-core")`, `setupReport`), `visuals.mjs`. Test: `page-session.test.mjs`, `browser.test.mjs`.

**Interfaces:**

- Produces `openPage(browser, { file, packageDir, system, width, mode, world }): Promise<{ page, cdp, findings, close }>`. The page is served from its place in the project; every request for a file named `theme.css` gets `themeCss(system)`, whether such a file exists or not. Files outside `packageDir` give `outside-package`, missing ones `file-missing`, network addresses `blocked-resource`. Served are only HTML, CSS, images and fonts.
- Script elements, inline handlers, `iframe`, `object`, `embed` and `<meta http-equiv>` other than the character set are findings `page-active`.
- `setup --pages` reports `{ pages: { axe, nextSteps } }`, exit code 2 when axe-core is missing, with `--install-library` as the next step. Plain `setup` answers exactly as today.

- [ ] **Step 1: Failing tests:** a page in a folder `Über uns #1 100%` loads its style, picture and font; a page with each active element changes nothing in itself and gives the finding; an `@import` from the network is blocked and named; light and dark differ; `ferry` in `dark` is an error of the call; a data folder with `playwright-core` only: `setup` answers 0, `setup --pages` answers 2.
- [ ] **Step 2:** Implement and commit `✨ feat(design-systems): open website pages in isolation`

### Task 9: Checking pages

**Files:** Create `lib/check-page.mjs`, `lib/pages.mjs`, `_shared/web-pages.md`. Modify `visuals.mjs`. Test: `check-page.test.mjs`, `page-command.test.mjs`, fixtures in `tests/visuals/fixtures/pages/`.

**Interfaces:**

- Produces `checkPage(session, { system, width, mode }): Promise<finding[]>` and `lintPage(html, css, system): finding[]`.
- Produces `checkPages(browser, system, files, { packageDir, sheet }): Promise<{ file, findings, previews: { file, width, mode }[] }[]>`. Widths 320, 390, 768 and 1440 in every mode of the default world; with `sheet` only 1440. Previews at 390 and 1440 (sheets: 1440). Equal findings of several widths are merged, with the widths in `detail`.
- CLI: `page <file.html>... --system <file> [--project <dir>] [--package <dir>] [--sheet]`. Without `--package` the project is the limit. Previews lie in `preview/` next to the page.

| Code                                                               | Severity | Rule                                                                                                                                             |
| ------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `axe-<rule>`                                                       | block    | violations with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`                                                                  |
| `contrast-hover`                                                   | block    | `color-contrast` again, with hover forced on all links and controls                                                                              |
| `focus-invisible`, `focus-hidden`                                  | block    | Tab through the page; no visible change, or completely covered                                                                                   |
| `scrolls-sideways`                                                 | block    | the document at 320 px; tables and `pre` in a scrolling box of their own are fine                                                                |
| `text-cut`                                                         | block    | with the text spacing of WCAG 1.4.12, and at 720 px with doubled root size                                                                       |
| `value-foreign`                                                    | block    | color, font family, type size, corner or shadow without `var(--…)`; allowed are `inherit`, `currentColor`, `transparent`, `0`, `50%`, `em` sizes |
| `role-missing`                                                     | block    | a variable the theme does not have                                                                                                               |
| `font-foreign`                                                     | block    | a character drawn with a font that is not in the system (`usedFonts`)                                                                            |
| `filler-text`                                                      | block    | "lorem ipsum" and its usual words                                                                                                                |
| `line-long`                                                        | warn     | running text with more than 80 characters per line, at 1440 px; 40 for Chinese, Japanese and Korean                                              |
| `heading-skipped`, `text-on-picture`, `font-large`, `theme-unused` | warn     | axe-core's `heading-order` and incomplete `color-contrast`; font files above 300 KB; variables of a website package no page uses                 |

- [ ] **Step 1: Failing tests:** one good page with every part of 8.2 for each fixture passes in all widths and modes without a finding, among them one page from right to left and one in Japanese. For each blocking code one page fails with exactly this code. For a sheet, navigation is not required and only one width is used.
- [ ] **Step 2:** Implement. One page in all widths and two modes takes less than 30 seconds on the development machine; use one browser and one context per width and mode.
- [ ] **Step 3:** Write `web-pages.md`: what each finding means and its usual repair, type and spacing across sizes, parts with their states, questions for looking at a page (8.3). A test compares the codes in the document with those in the code.
- [ ] **Step 4:** Whole suite in the background. **Commit** `✨ feat(design-systems): check website pages`

### Task 10: Approving pages

**Files:** `lib/pages.mjs`, `visuals.mjs`. Test: `page-approval.test.mjs`.

**Interfaces:** `page … --approve --screens <dir>` writes `<page>-<width>-<mode>.png` and `approved.json` with layouts (`measureLayout`, exported from `samples.mjs`), `look` and versions; refused with blocking findings. `page … --compare --screens <dir>` answers with `sample-shifted`, `sample-changed`, `look-changed` and `pictures`, like the samples in Task 4.

- [ ] **Step 1: Failing tests:** approve and compare without a change gives nothing; one changed color in the system gives `look-changed` with both values and two pictures per width and mode; a moved element is named; pictures of pages that no longer exist are removed at the next approval, other files in the folder stay.
- [ ] **Step 2:** Implement and commit `✨ feat(design-systems): approve and compare website pages`

### Task 11: The skill `design-system`

**Files:** Create `design-system/SKILL.md` (at most 2,000 words), `references/interview.md`, `references/visual-review.md`, `references/from-visuals.md`, `references/website.md` (at most 1,500 words each). Test: `skill-commands.test.mjs`: every command and option named in a SKILL.md or reference exists in the tool.

Use `superpowers:writing-skills` before writing. The content is fixed by sections 7, 8 and 10 of the design; the table says where each part goes.

| File               | Holds                                                                                                                                                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SKILL.md`         | requests for it and not for it (7.1), no `--auto`, tool commands, the eight steps of 7.2, short and full route, sheets and directions (7.4), writing the system, changing one (7.6), registering, what to do with a manual (7.5)                                |
| `interview.md`     | the questions of 7.3 with the reason for each, the offer of research and visual review (once, after character is clear), how reports are read and compared, how a word earns its place, what differs for a person and a company, what is shown instead of asked |
| `visual-review.md` | 7.3: where pictures come from, the same questions for each, colors measured with `colors`, board with `side-by-side`, the summary, the rules for other brands' pictures                                                                                         |
| `from-visuals.md`  | 7.5: collecting, measuring, weighing, contradictions, origin marks, an existing kit as a source                                                                                                                                                                 |
| `website.md`       | 8.2, 8.4 and 8.5: content, two drafts, content page, page of parts and states, dark mode for the chosen draft, questions against the average look, the parts of `HANDOVER.md`, favicon                                                                          |

- [ ] **Step 1:** Write the skill and its references, with the notes from Task 1. Drafts lie in `design-system/drafts/<name>/`, each a small system of its own; only the chosen one is moved, the rest is deleted at the end.
- [ ] **Step 1b:** Write `research-prompt/SKILL.md` (at most 700 words) by 7.3 of the design: one vendor-neutral prompt in the user's language, for a design system or another visual task, no research, no saving, no personal data. From scratch; the sibling plugins show the pattern, not the text. Its description says that it is for looks and visuals, so that the skills of the same name in the sibling plugins keep their requests.
- [ ] **Step 2: Scenarios** in `tests/README.md`, run as described there, each in a scratch project: (1) interview for a person, (2) interview for a company with two worlds, (3) a third brief far from both, (4) logo, two colors and a few images exist, (5) someone brings a manual, (6) change one color in a finished system, (7) a request for a frame, which has to go to `visuals-onboarding`, (8) start from scratch with two research reports and a folder of screenshots. In 1 to 4 and 8, somebody who has not seen the brief looks at each direction for a moment and says what is offered. In 1 to 4 a second session answers in the role of the user from a written brief.
- [ ] **Step 3:** Put the overview sheets and home pages of 1 to 4 side by side. If two look related, or one could belong to anybody, repair the instructions and repeat. Read each `design-system.md`: no rule that nobody can check, derived values marked.
- [ ] **Step 4: Commit** `✨ feat(design-systems): add the skill design-system`

### Task 12: Onboarding and the other skills

**Files:** `visuals-onboarding/SKILL.md`, `kit-template.md`, `_shared/skill-contract.md`, `social-post/SKILL.md`, `text-graphics/SKILL.md`, `pdf-document/SKILL.md`.

- [ ] **Step 1:** Contract: a row "Design system | "design system"; the file is `design-system.md`", the rule that its Summary never contains "design kit", and that a skill reading a kit with `system` also reads the system's rules.
- [ ] **Step 2:** Onboarding: a registered system comes first and replaces steps 2 to 4 by "derive from the system" (9), with a proposal which part uses which mode; switching over an existing kit; `design-system` is offered once to someone without a look who wants more than a few posts. Taking over written rules one by one stays until release 2. Move details into reference files until SKILL.md has at most 2,800 words; nothing gets lost, checked section by section against the old file.
- [ ] **Step 3:** Descriptions: `visuals-onboarding` and `design-system` name each other under "Do NOT use". Try the seven requests of 7.1 and five of onboarding in fresh sessions; each reaches the right skill.
- [ ] **Step 4:** Repeat the existing onboarding scenarios, plus one that derives a kit from the system of scenario 1 and makes a post with it.
- [ ] **Step 5: Commit** `✨ feat(visuals-onboarding): derive the design kit from a design system`

### Task 13: Acceptance and release

- [ ] **Step 1:** Whole suite, in CI as well (a draft pull request, after the owner's yes to pushing). `tests/README.md` and `tests.yml` name what is new.
- [ ] **Step 2: With the owner,** by section 11: the plugin family's system in the repo of the new website; a kit and one post; home page and content page approved and rebuilt from the package alone in the owner's boilerplate, compared side by side; one changed color that shows up in kit and pages. What got lost in the rebuild improves `HANDOVER.md`.
- [ ] **Step 3:** Fill in table 6.6 with one real rule per row from both private projects. Local only; report to the owner which rows were hard.
- [ ] **Step 4:** `docs/family-docs.md`, "Every later change", rows "Skill added" and "Plugin does something new"; `README.md`, `CLAUDE.md`, `plugin.json`; the new order in `docs/skill-ideas.md` with releases 2 and 3. The texts say that `axe-core` is part of the one-time download.
- [ ] **Step 5:** Whole-branch review, then the owner merges; the release workflow makes v0.4.0. Afterwards the drift check, and one run of the skill from the marketplace in a fresh project.

## Order

Task 1 first, because it can change the design. Then 2 → 3 → 4, and 2 → 5 → 8 → 7 → 9 → 10. Task 6 fits anywhere after 2. Task 11 needs 5 to 10, Task 12 needs 3, 4 and 11.

## Left open on purpose

Wording of messages and skills; how sheets are structured inside; tolerances where no number is given; the size of the tool's image folder; how the drafts of a run are named.
