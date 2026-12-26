# Designed PDF Documents Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build cc-visuals v0.3.0: the skill `pdf-document`, which turns a Markdown text into a designed, accessible PDF with a template from the project's design kit, and an onboarding that makes such templates.

**Architecture:** The existing tool stays the only entry point. It loads and validates the kit in Node, then hands a job as JSON to a Python script that `uv` runs from a lock file. Python turns Markdown into a documented HTML structure, dresses it with the kit's template, lets WeasyPrint make the pages, and checks WeasyPrint's layout tree and the finished PDF. Node decides which files are written.

**Tech Stack:** Node 22+, Python 3.11+ through `uv`, `weasyprint==70.0`, `markdown-it-py`, `mdit-py-plugins`, `pypdfium2`, `PyYAML`, `node:test`; veraPDF in CI.

**Spec:** `docs/superpowers/specs/2026-12-26-documents-design.md`

## Global Constraints

- All global constraints of the two earlier plans stay in force: no default look, a missing value is an error that names the field, no `curl`, `wget`, `sudo` or `--force`, nothing from the owner's projects in code, tests, examples, docs or commit messages.
- **No document type in the plugin.** The words report, letter, CV or whitepaper appear in code nowhere, in docs only as examples. A test pins this.
- Kits made with v0.1.0 or v0.2.0 load and render exactly as before. `schema` stays 1.
- Posts and graphics work without `uv`, Python and Pango. Documents work without a browser.
- Python packages are pinned by `document.py.lock`; runs use `--offline --locked`. Only `setup --install-documents` may use the network. Licenses of new packages are permissive.
- WeasyPrint's layout tree is not a public interface. It is read in one module only (`layout.py`), and the version is pinned exactly.
- The tool never changes the Markdown file. The skill adds settings and instructions, nothing else.
- Contrast 4.5:1 for text, 3:1 for large text (18.66 px in bold, 24 px otherwise).
- Work on `feat/documents`; nothing goes to `main` before the release. Commits: Conventional Commits with gitmoji. Markdown paragraphs are single unbroken lines.

## Review Focus

1. A text with Windows line endings, a byte order mark, or a `---` line that is no front matter: same document, no error. (Task 3)
2. Instructions inside code blocks, for example in documentation about this very tool: shown as code, never executed. (Task 3)
3. Two headings with the same wording, and headings with formatting or links: unique targets, right page numbers in the contents. (Task 4)
4. A single table row, picture or code line that is larger than a page: reported, never cut silently, never an endless loop. (Task 6)
5. A project path with spaces, umlauts or `#`, and a picture whose name contains them. (Task 5)

## What the trial settled

Tried with WeasyPrint 70.0 and the fonts of the fictional kits, on 2026-12-26:

- A run takes 3 to 6 seconds, 3 of them for loading the library. A job can therefore hold several documents. `uv run --offline --script` works from the lock file.
- **Overflow in the opening** can be measured: positioned boxes are wrapped, so the check looks at `getattr(box, "_box", box)`; the lowest line is compared with the slot's height.
- **Margin notes** need no arranging code: `float` and `clear` in the margin with a negative outer margin stack them, and a wide table with `clear` starts below them. No overlap in nine notes. A note may be torn at the foot of a page, so it gets `break-inside: avoid`.
- **Missing text:** the text in the PDF contains everything that is drawn, also what is clipped by its box. A comparison of texts alone does not notice clipped text. The check needs both: text missing from the layout tree, and text boxes that leave a clipping ancestor or the page.
- **Fonts per character** can be read from the PDF. The hyphen of automatic hyphenation (U+2010) silently took a system font. The tool sets `hyphenate-character: "-"` when the main font lacks U+2010.
- Right-to-left text, Japanese and mixed lines are set correctly, and `inset-inline-start` works. All samples passed veraPDF for PDF/UA-1.
- Relative links become `file://` addresses of the local disk as soon as a base address is set.

## File structure

```text
plugins/cc-visuals/skills/
  pdf-document/SKILL.md                        new
  visuals-onboarding/SKILL.md, kit-template.md changed
  text-graphics/SKILL.md                       one line at delivery
  _shared/document-format.md                   new: settings, instructions, structure, templates, codes
  _shared/document-layout.md                   new: rules for pages
  _shared/kit-format.md                        changed
  _shared/scripts/visuals.mjs                  command document; setup, validate, samples changed
  _shared/scripts/lib/
    kit-documents.mjs   new: reads and checks the kit fields
    documents.mjs       new: job, call of Python, which files are written
    kit.mjs, samples.mjs, browser.mjs   changed
  _shared/scripts/document/
    document.py, document.py.lock   new: entry, job in, result out
    source.py           new: Markdown, settings, instructions -> tree
    template.py         new: opening, blocks, contents -> HTML
    assets.py           new: pictures, graphics, links, allowed files
    layout.py           new: the only module that reads WeasyPrint's layout tree
    checks.py           new: findings
tests/visuals/
  document-setup, kit-documents, document-source, document-template,
  document-assets, document-checks, document-command .test.mjs   new
  fixtures/documents/*.md            new
  fixtures/kits/*/kit/documents/*    new: two templates that share nothing
```

Findings have the shape of the earlier stages, `{ code, severity: "block" | "warn", page, text, detail }`, plus `line` for places in the Markdown file.

---

### Task 1: The engine starts

**Files:** Create `document/document.py`, `document.py.lock`, `document/layout.py`, `lib/documents.mjs`, `tests/visuals/document-setup.test.mjs`. Modify `lib/browser.mjs`, `visuals.mjs`, `.github/workflows/tests.yml`.

**Interfaces:**

- Produces: `runDocuments(job): Promise<Result>` in `documents.mjs`. `job = { kit, documents: [{ id, source, dir, world?, template? }], project, imagesDir, final }`, sent as JSON on stdin; the result is JSON on stdout: `{ documents: [{ id, pdf, pages: [png], findings, info: { pageCount, title, lang, template, world } }] }`. `pdf` is a file in `imagesDir`. Throws `SetupError` when `uv`, the packages or Pango are missing.
- Produces: `documentSetup(): Promise<{ uv, packages, pango, nextSteps: string[] }>`; `setup` returns it as `documents`, and it never influences the exit code. `setup --install-documents` runs `uv sync --script document.py --locked`.
- Python runs with `-I`-like isolation: `PYTHONDONTWRITEBYTECODE=1`, `PYTHONNOUSERSITE=1`, no `PYTHONPATH`.

- [ ] **Step 1: Write the failing tests**

```js
test("setup reports the document part and does not fail without it", async () => {
  const { code, json } = await runCli(["setup"], { env: { PATH: pathWithout("uv") } });
  assert.equal(code, 0);
  assert.equal(json.documents.uv, null);
  assert.match(json.documents.nextSteps[0], /uv/);
});
test("a document needs no browser", …) // CC_VISUALS_NO_SYSTEM_BROWSER=1, empty PLAYWRIGHT_BROWSERS_PATH: code 0, one page
test("missing Pango is named with the package to install", …) // a fake `uv` that prints WeasyPrint's OSError: code 2, /libpango/
test("nothing is written into the plugin folder", …) // no __pycache__ after a run
```

- [ ] **Step 2: Run them, expect failure:** `node --test tests/visuals/document-setup.test.mjs` → `json.documents` is undefined.
- [ ] **Step 3: Implement.** `document.py` renders `<h1>` plus paragraphs of a plain text for now, with `pdf_variant="pdf/ua-1"`, and writes page images with pypdfium2 (`page-01.png`, 110 dpi).
- [ ] **Step 4: Run them, expect 4 passed.**
- [ ] **Step 5: CI:** install veraPDF, `uv sync --script … --locked`; set `CC_VISUALS_REQUIRE_VERAPDF=1`. Helper `assertAccessible(pdf)` in `helpers.mjs` runs `verapdf --flavour ua1` and skips only when the variable is not set.
- [ ] **Step 6: Commit** `✨ feat(documents): run WeasyPrint from a locked environment`

### Task 2: Kit fields

**Files:** Create `lib/kit-documents.mjs`, `tests/visuals/kit-documents.test.mjs`. Modify `lib/kit.mjs`, `lib/kit-graphics.mjs` (contrast pairs for `document`), `visuals.mjs` (`validate`), fixture kits.

**Interfaces:**

- Produces on the kit: `kit.documents: null | { templates, minType, edge, language, pictures }`, lengths in px.
- `templates[name] = { use, css: string[], opening: string, settings, oneOf: string[][], blocks, automatic, contents: "after-opening" | "none", contentsDepth, figures: string | null, maxPages, world: string | null }`
- `settings[name] = { kind: "text" | "date" | "icon" | "picture" | "logo" | "choice" | "list", required, default: string | null, options: string[] }`. A default may contain `{title}`, `{subtitle}`, `{date}`, `{author}` and `{label}`, the template's word from `language`. A date is shown as written.
- `blocks[name] = { html, takes: "section" | "heading" | "element" | "nothing", place: "flow" | "margin", settings }`
- `automatic`: keys `quotation`, `heading-1` … `heading-6`, `numbered-heading-1` … `-6`, `start`, `end`; values name blocks.
- `language[lang] = { contents, labels: Record<template, string>, keepTogether: string[], words: Record<string, string> }`; `words` fill `data-word="section"` in templates.
- `pictures = { folders: string[], catalogue: string | null, fallback: { file, alt } | null, marked: { pattern: string, required: boolean } | null }`. `catalogue` is a file of the project that describes its pictures; only the skill reads it. `marked` is how pictures that need a note, such as AI pictures, are recognised by file name.
- `worlds[w].document`: the roles of `graphic`, more allowed.
- `validate` returns `documents: { templates: Record<name, { use, settings, oneOf, blocks }>, languages: string[] }` and starts a browser only if the kit has frames.

- [ ] **Step 1: Give the fictional kits templates that share nothing.** `harbor`: `leaflet`, A4, page head, icon or picture, `box` (section), `hint` (automatic for quotations), contents `none`, worlds `day` and `dusk`. `orchard`: `almanac`, 200 × 260 mm, cover page, contents after it, `chapter` (heading, with picture), `aside` (nothing, `place: margin`), `closing` (automatic at the end), `numbered-heading-2`.
- [ ] **Step 2: Write the failing tests:** both kits load with the values above; a kit with only `documents` is valid; a table of broken fields, each `[label, change, field]`: unknown kind, `oneOf` with an unknown setting, `automatic` naming an unknown block, block HTML without the slot `content` though it takes something, slot without a setting, `figures` that is no placement, color literal in CSS, `@import`, `url()` to the network or outside the project, a raster picture as CSS background, missing `document` roles in a world, `minType` without a unit. Old kits (`stripNewFields`) load unchanged with `documents: null`.
- [ ] **Step 3: Run, expect failure. Step 4: Implement** (reuse `cssColor` and `file` from `kit.mjs`; they move into the `tools` object). **Step 5: Run `kit-documents`, `kit`, `kit-graphics`, expect all green. Step 6: Commit** `✨ feat(kit): describe document templates`

### Task 3: From Markdown to structure

**Files:** Create `document/source.py`, `tests/visuals/document-source.test.mjs`, `fixtures/documents/*.md`.

**Interfaces:**

- Produces: `read_source(text: str) -> Source` with `settings: dict`, `title`, `lang`, `author`, `date`, `body: Element` (ElementTree through `tinyhtml5`, which WeasyPrint brings), `words: list[(str, int)]` (every visible word with its line, for the check in Task 6), `findings`.
- Settings are read with PyYAML's `BaseLoader`, so that `no`, dates and version numbers stay text. A block at the top without a mapping is ordinary Markdown.
- Instructions: `doc: skip`, `/skip`, `contents`, `opening`, `page-break`, else a block name with `name="value"` pairs (`name=value` without spaces is allowed). They become `<x-doc>` elements that Task 4 resolves.
- Structure: `section[data-level]` nested by heading, unique `id` per heading, `figure > img + figcaption`, `table` with `thead`, footnotes as `span.footnote`, list items without inner paragraphs (WeasyPrint breaks PDF/UA otherwise): further blocks follow as `div` inside the item.
- Captions and notes follow `graphics-in-text.md`; the definition is shared by a fixture that both this test and `facts.test.mjs` read.

- [ ] **Step 1: Write the failing tests.** All sources of the file run in one job. Names and assertions:
  - "settings under `document` win over those outside", "a date and the word no stay text", "a rule at the top is no settings block", "Windows line endings and a byte order mark change nothing"
  - "the first heading of level 1 is the title and is not repeated"
  - "instructions in code stay code"; "an unknown instruction names its line and the known ones" → `instruction-unknown`, block; "skip without an end" → `skip-open`, block
  - "HTML outside the list is refused with its line" → `html-refused` for `<div>`, `<script>`, `<img>`; `<br>`, `<sub>`, `<sup>`, `<kbd>` pass
  - "a level that is skipped keeps its look and is corrected in the PDF" → `heading-skipped`, warn; `data-level="4"` on an `h3`
  - "images with captions become figures, notes for page builders become the graphic"
  - "loose lists, nested lists, footnotes and long tables pass veraPDF"
- [ ] **Step 2: Run, expect failure. Step 3: Implement. Step 4: Run, expect green. Step 5: Commit** `✨ feat(documents): read settings and instructions from Markdown`

If footnotes at the foot of the page fail veraPDF, they become endnotes before the closing block; record it as a ruling.

### Task 4: Templates, blocks, contents

**Files:** Create `document/template.py`, `tests/visuals/document-template.test.mjs`, `fixtures/kits/*/kit/documents/*`.

**Interfaces:**

- Consumes: `Source`, the kit part of the job.
- Produces: `build_html(source, kit, world, template) -> (html: str, findings)`. Order: opening, contents, start block, text, end block. `html` carries `data-template`, `data-world`, `data-logo`, `lang` and `dir`.
- Slots: `data-slot="<setting>"` in the opening and blocks, `data-slot="content"`, `data-slot="number"` and `data-slot="wording"` in numbered headings, `data-word`, `data-logo`. An empty slot is removed, with `data-has="<setting>"` elements around it.
- Every block root gets `data-block="<name>"`.
- CSS from the tool, before the template's: font faces, `--role-*`, `--font-<family>` with the fallback fonts behind it, tokens, `hyphenate-character`, and for `place: margin` the float rules from the trial. `keepTogether` groups and number plus unit get no-break spaces.
- Contents: `nav[data-contents] > ol` with links; page numbers through `target-counter` in the template's CSS.

- [ ] **Step 1: Write the failing tests**
  - "a text without instructions gives a complete document" (both kits: opening, automatic blocks, contents only in `orchard`)
  - "a block takes the section, the heading, the element or nothing"; "an instruction without anything to take" → `instruction-empty`, block
  - "settings": unknown → `setting-unknown` with the known names; required and missing → `setting-missing`; both or none of `oneOf` → `setting-choice`; default `{label} · {date}` is filled, and without a date it leaves no separator behind
  - "without a template the build stops and names all of them with their use" → `template-missing`
  - "a language without words stops the build" → `language-missing`, with the missing fields
  - "headings of the same wording get their own targets and page numbers"
  - "world and logo stand on the root"; "a world changes the colors of the same document"
  - "nine margin notes do not overlap and are not torn"
  - "right-to-left text mirrors the page"
- [ ] **Step 2: Run, expect failure. Step 3: Implement. Step 4: Run, expect green.**
- [ ] **Step 5: Look at all pages of both fixtures.** Repair the fixtures' templates until they look deliberate; they serve as examples in the docs.
- [ ] **Step 6: Commit** `✨ feat(documents): dress a text with the templates of the kit`

### Task 5: Pictures, graphics, links

**Files:** Create `document/assets.py`, `tests/visuals/document-assets.test.mjs`.

**Interfaces:**

- Produces: `Fetcher(allowed_roots)` for WeasyPrint: only files whose real path lies in the project or belongs to the kit; everything else raises `FatalURLFetchingError`. Attachments (`rel=attachment`) never reach WeasyPrint.
- `resolve_image(src, dir) -> path | finding`. For `export/<name>.png` with `../<name>.svg` listed in the `manifest.json` of the graphics folder, the SVG is taken, unless it contains right-to-left letters or combining marks after NFC.
- Raster pictures are reduced to 200 dpi at their shown size.

- [ ] **Step 1: Write the failing tests**
  - "network addresses, files outside the project and links that lead outside are refused" → `file-refused`, block; nothing is fetched
  - "the exported PNG of a graphic becomes its SVG"; "with Arabic labels it stays the PNG"; "a PNG without a record stays the PNG"
  - "labels that get too small for the template's placement" → own graphic `graphic-too-small`, block; foreign SVG the same code, warn
  - "an image without alternative text" → `alt-missing`, block, with line
  - "a link to a local file becomes text" → `link-local`, warn; the PDF contains no `file://`. "Web, mail and inner links stay"
  - "names with spaces, umlauts and # work"
  - "a picture that needs a note gets it" (`marked.pattern`); unknown origin with `required` → `picture-origin`, warn, and the note is set
  - "a required picture falls back and says so" → `picture-fallback`, warn; without a fallback → `setting-missing`
- [ ] **Step 2: Run, expect failure. Step 3: Implement. Step 4: Run, expect green. Step 5: Commit** `✨ feat(documents): place pictures and graphics safely`

### Task 6: Checks

**Files:** Create `document/checks.py`, `tests/visuals/document-checks.test.mjs`. Modify `document/layout.py`.

**Interfaces:**

- Consumes: `layout.py`: `text_boxes(document) -> [TextLine(page, text, x, y, width, height, size, color, weight, clip, slot, element)]`, `fill(page) -> float`.
- Produces: `check(document, source, kit, template) -> findings`. Codes: `text-lost`, `text-clipped`, `text-outside`, `near-edge`, `slot-overflow`, `slot-overlap`, `font-missing`, `type-too-small`, `contrast-low` (block); `page-nearly-empty`, `line-too-long`, `heading-alone` (also an introducing sentence at the foot or a hint at the head of a page), `too-many-pages`, `picture-coarse`, `file-large`, `accessibility` (warn).
- `text-lost` compares the words of `Source` with those of the layout tree, without hyphens and spaces, so that broken words count.
- `contrast-low`: the pages are drawn a second time with transparent text, and each line is compared with the least favourable color of its ground.
- Limits: page filled below 0.25, not for the last page, openings, contents; lines above 85 characters as median of a page with at least ten lines, not for scripts without spaces; pictures below 120 dpi; files above 10 MB.

- [ ] **Step 1: Write the failing tests** as in `graphic-rules.test.mjs`, one row `[label, code, severity, fires, passes]` per code, each with a change to template or text. All cases run in two jobs, one per kit. Further tests: "a table row larger than a page is reported and the build ends", "both fixture documents have no finding", "a hidden paragraph counts as lost, a skipped one does not", "the hyphen of a font without U+2010 is no foreign font".
- [ ] **Step 2: Run, expect failure. Step 3: Implement. Step 4: Run, expect green.**
- [ ] **Step 5: Prove each check:** switch it off one after the other; exactly its own row fails.
- [ ] **Step 6: Commit** `✨ feat(documents): check pages before they are delivered`

### Task 7: The command

**Files:** Modify `visuals.mjs`, `lib/documents.mjs`. Create `tests/visuals/document-command.test.mjs`.

**Interfaces:**

- Produces: `document <text.md>... --kit <dir> [--project <dir>] [--final] [--out <file.pdf>] [--replace] [--numbered] [--data <dir>]`. Output `{ documents: [{ file, template, world, pageCount, pages, pdf, findings, outdated }] }`. `--out` only with one text.
- Page images go to `<data>/documents/<hash of the path>/`, without `--data` to a folder in the system's temporary folder. Older images of the same text are removed first.
- `--final` writes the PDF when nothing blocks. If it is refused, an existing PDF stays, and `outdated: true` says so.
- `inspectPdf(path): { ours: boolean, comments: number }` through Python. Ours are files whose creator entry begins with `cc-visuals`. Foreign PDFs, or those with comments, stop with `pdf-protected`, block; `--replace` allows it, `--numbered` writes `<name>-2.pdf` instead.
- If veraPDF is found, `--final` runs it; findings become `accessibility`. Without it the result says `verified: false`.

- [ ] **Step 1: Write the failing tests**
  - "without --final only pictures of the pages are made"; "with --final the PDF lies next to the text"; "the Markdown file is never changed"
  - "a refused build keeps the old PDF and calls it outdated"
  - "a PDF from another tool or with comments is protected"; `--replace`, `--numbered`; "our own one is replaced"
  - "a kit without documents" → code 1, field `documents`; "several texts in one call"; "a link in the way of the PDF is replaced, not followed"
  - "no document type is built in": `no-design.test.mjs` searches the scripts for a list of type words
- [ ] **Step 2: Run, expect failure. Step 3: Implement** with `writeInside`. **Step 4: Run, expect green. Step 5: Commit** `✨ feat(documents): add the document command`

### Task 8: Samples

**Files:** Modify `lib/samples.mjs`, `visuals.mjs`, `tests/visuals/samples.test.mjs`; create `fixtures/kits/*/kit/samples/*/document.md`.

**Interfaces:** a sample folder with `document.md` is a document sample. The layout from `text_boxes` is stored in `approved.json` beside the others, tolerance 2 px; the approved pages as pictures. A kit with document samples only starts no browser. `validate` builds the samples of templates with `figures` and warns with `figures-differ` when the real width differs by more than 2 % from `shownAt`; for templates without a sample `sample-missing`, warn.

- [ ] **Step 1: Failing tests:** "document samples are approved and compared"; "a shifted heading is found"; "a changed plugin does not count while the layout is the same"; "figures-differ"; "a kit with documents only needs no browser". **Step 2–4: fail, implement, green. Step 5: Commit** `✨ feat(samples): cover documents`

### Task 9: The skill and its references

**Files:** Create `skills/pdf-document/SKILL.md`, `_shared/document-format.md`, `_shared/document-layout.md`. Modify `_shared/kit-format.md`, `_shared/skill-contract.md` where it lists skills, `skills/text-graphics/SKILL.md`, `tests/visuals/` (test like `svg-format.test.mjs`: every example in `document-format.md` builds, every code in the code list exists in the scripts and the other way round).

- [ ] **Step 1:** `document-format.md`: settings, instructions, structure, slots, a complete small template as an example, list of codes with the remedy for each.
- [ ] **Step 2:** `document-layout.md`: line length, breaks, rhythm, restraint with blocks (a page rarely carries more than two), order of repairs from the spec, questions for looking at pages, choice of pictures (fits the statement of the chapter, no picture twice, folders and catalogue first, never the network).
- [ ] **Step 3:** `SKILL.md` with the flow of spec section 8, `--auto`, and the points where it stops: no kit part, no `uv` or Pango, no fitting template, missing language, protected PDF. Description with triggers in English and German, and what it is not for (posts, graphics, Word files, writing the text).
- [ ] **Step 4: Scenarios** with the harness of stage 2 in fresh sessions, fictional kits only: a text without any settings; the same text a second time after a changed sentence, where settings, blocks and pictures must stay; `--auto` with a protected PDF; `--auto` without a fitting template; a text with a graphic drawn for a website only. Look at every result; correct the skill, not the result.
- [ ] **Step 5: Commit** `✨ feat(pdf-document): turn a text into a designed PDF`

### Task 10: Onboarding

**Files:** Modify `skills/visuals-onboarding/SKILL.md`, `kit-template.md`, `_shared/kit-format.md` (preferences: folder for PDFs, PDFs in Git, stop before building).

- [ ] **Step 1:** Add the path for documents by spec 7.2: ask which documents the project really makes, without offering a list; rules waiting in `import.md` first; rebuild existing types from a real text next to the original; two variants when nothing exists; trial with short and long title, no graphics, wide table, portrait figure; sample and approval. Existing kits only get the missing part.
- [ ] **Step 2:** Rewriting the settings and instructions of another tool: only on request, changes shown first, wording compared before and after with the word list of `read_source`.
- [ ] **Step 3: Scenarios:** extend an old kit; take over a fictional stylesheet with its own instructions; start with nothing. **Step 4: Commit** `✨ feat(visuals-onboarding): make templates for documents`

### Task 11: Acceptance and release

- [ ] **Step 1:** Check how cc-content's `content-refresh`, `humanize` and `blog-article` treat instructions and settings that already stand in a file. If they drop them, propose one line for those skills; change that repository only as part of the release.
- [ ] **Step 2:** Acceptance on a private copy, points 1 to 5 of spec section 11, comparisons side by side for the owner.
- [ ] **Step 3:** Point 6 on the server. Pango, HarfBuzz-Subset, `uv` and veraPDF were found there on 2026-12-26 by looking only. **Ask the owner before anything is copied or run there.**
- [ ] **Step 4:** Whole suite, privacy search, one review of the whole branch, fixes test-first.
- [ ] **Step 5:** The owner accepts. Then `docs/family-docs.md`: README, `CLAUDE.md` status, `skill-ideas.md`, marketplace, org profile; pull request; merge after the owner's word.

## Left open on purpose

- Fields, QR codes, excerpts and comment rounds (spec section 2).
- Windows: WeasyPrint needs Pango from MSYS2 there. The setup names it, nobody has tried it.
