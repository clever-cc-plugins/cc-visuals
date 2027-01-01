# Design systems, release 2: manuals and imports. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `design-system` takes over a finished corporate design from a manual, from files with values, or from both, and accounts for every value and every statement.

**Architecture:** The tool flattens any JSON, YAML or CSS file into a list of values. A mapping written by Claude says what belongs where; the tool converts, writes a DTCG token file and accounts for everything. Manuals go into a table, one row per statement, which the tool checks for completeness. The skill texts lead through both.

**Tech stack:** Node 22 or newer, `node:test`, the existing Python job with `pypdfium2` for PDF pages. No new dependency.

**Spec:** `docs/superpowers/specs/2027-01-01-design-systems-manuals-and-imports-design.md`; the format and the earlier rules are in `2026-12-27-design-systems-design.md` beside it.

## Global constraints

- No new dependency. Files that are read are never run; nothing is loaded from the network.
- No content, name or value of a real project in the repository. All test material is invented.
- Systems and kits from release 1 and v0.3.0 stay valid without a change.
- SKILL.md below 2,000 words, each reference at most 1,500. No hard line breaks in Markdown paragraphs.
- Exit codes: 0 fine, 1 blocking findings, 2 wrong usage or missing setup. Error messages say what to do.
- Names from files may be `__proto__`, `constructor` and the like: containers without a prototype, `Object.hasOwn`.
- Files are read with `readRegular` from `lib/assets.mjs`, with a limit, and written with `writeInside` from `lib/export.mjs`.
- One test file at a time on this computer. The whole suite is run by the controller after tasks 4 and 7 and at the end.

## Review focus

1. A value that nobody mentions: it has to be open and block, never vanish.
2. Two colors of the palette with the same value under `refer`: open, with both names, never the first one.
3. A file whose values look right but have another meaning, such as `50%` for a radius or `1.5` for a letter spacing: open with the reason.
4. An original with a byte order mark, Windows line endings or a trailing comma: read as usual.
5. A table of a manual with a page number that does not exist, or a range such as `12–14`: an error for the first, all pages counted for the second.

---

### Task 1: Trial

- [x] Mappings for both real token files, applied with a throwaway script: 30 and 12 lines, every value accounted for. Results are in section 4 of the design.

### Task 2: Reading a file as a list of values

**Files:** create `lib/read-values.mjs`, `tests/visuals/read-values.test.mjs`, small invented files in `tests/visuals/fixtures/imports/`; modify `visuals.mjs`.

**Produces:** `readValues(text, type)` with `type` one of `json`, `yaml`, `md`, `css`; returns `{ values: [{ path: string[], name, value, kind, about? }] }` or throws an error that names the line. `name` is the path joined with dots, where a dot inside a step is written `\.`; `kind` is `color`, `dimension`, `number`, `duration`, `easing`, `shadow`, `font`, `reference`, `text` or `calculation`; `about` is the description that belongs to the value. `typeOfFile(path)` gives the type or an error. Command `values <file> [--under <path>]`.

- [ ] **Step 1, tests first.** JSON: nested groups; `//` and `/* */` comments and trailing commas, but not inside strings; lists whose entries all have a different `name` or `id` are addressed by it, others by number; the name itself is then no value of its own; numbers and `null`; DTCG and the older form with `value` and `type` are addressed by their path without `value`, and `type` and `description` belong to the value.
- [ ] YAML and the head of `DESIGN.md`: nested groups by indentation, lists, quoted and plain values, comments, `{ a: 1, b: 2 }` and `[a, b]` on one line. Anchors, tags, multi-line text, tabs and documents after the first are refused with the line.
- [ ] CSS: custom properties with their place: `:root`, `@theme`, `[data-theme="dark"]`, `@media (prefers-color-scheme: dark)`, nested ones too; comments, strings and brackets with `;` inside; a property that is set twice in one place keeps the last, and the first is reported.
- [ ] Limits: 5 MB, depth 50, 50,000 values; each an error with the number.
- [ ] `values` sums up: groups whose entries have the same structure become one line with `*`, the count, the kinds and two examples. A file with 2,500 values gives less than 300 lines. `--under` gives one group in full.
- [ ] **Step 2:** see them fail. **Step 3:** implement. **Step 4:** see them pass, with `building-blocks`, `skill-commands` and `no-design`. **Step 5:** commit.

### Task 3: Mapping and import

**Files:** create `lib/import-values.mjs`, `tests/visuals/import-values.test.mjs`; modify `visuals.mjs`, `lib/tokens.mjs`, `lib/theme.mjs`, `lib/import-tokens.mjs`, `_shared/design-system-format.md`.

**Consumes:** `readValues`. **Produces:** `importValues(mapping, read)`, where `read` is a map from a name in `files` to its values; returns `{ tokens, taken: [{ from, to }], left: [{ from, why, count, kinds }], open: [{ from, value, reason }], problems: [] }`. Command `import-values <mapping.json> --out <file> [--project <dir>] [--try]`. Paths in the mapping are relative to the mapping and may not leave the project.

- [ ] **Step 1, tests first.** Patterns: `*`, `**`, `{a,b}`, `$1` to `$9`, a literal `.` in a name; `main:` may be left out if there is one file. They are matched step by step, not with a regular expression built from the file, so that no pattern can run endlessly.
- [ ] One value with several targets; `leave` counts only what no line of `take` used; a line without any match, two values for one target, a target outside the groups of the format, a target that is also a group, and an empty result are problems.
- [ ] Conversions by target group: colors in every notation `parseColor` knows, with alpha; lengths in px and rem, `0` without a unit; `unit`; numbers; percentages for `leading` and `tracking`; `em` for `tracking`; shadows as text, as an object and as a list; `cubic-bezier()` and the CSS words for it; durations; font lists; weights as words. References `{a.b}` and `var(--a)` become references if their target is taken, otherwise the final value. Everything else is open with a reason a person understands.
- [ ] `refer`: exactly one color under `color` with the same value, otherwise open with the names.
- [ ] Every value is in exactly one of taken, left and open: tested over all fixtures at once.
- [ ] `import-values` writes nothing and ends with 1 while `open` or `problems` is not empty; `--try` never writes. The result passes `validate` in an invented system.
- [ ] `tracking.<use>` as `number`: `validate` takes it, the theme writes `em`; the dimension stays possible. Kits are not affected.
- [ ] `import-tokens` ends with 1 and writes nothing if it converts nothing.
- [ ] **Steps 2 to 5** as in task 2; affected files `tokens`, `system`, `theme`, `kit-system`.

### Task 4: A new version of the original

**Files:** modify `lib/import-values.mjs`, `visuals.mjs`, `_shared/design-system-format.md`; use `lib/generated.mjs`; extend `tests/visuals/import-values.test.mjs`.

**Produces:** `changes: { new, changed: [{ name, from, to }], gone }` in the answer of `import-values`. The record of the last import stands beside the result, in a form that does not disturb the record of a website package.

- [ ] Tests first: unchanged original gives no change and the same bytes; each kind of change; a result edited by hand is refused and named, `--replace` overwrites it; Windows line endings are no edit; a link in the place of the file is refused; additions in a second file, also with `deviates`, stay valid.
- [ ] A name that vanished but is still used by a role, by the second file or by a kit in the project is named as such.

### Task 5: Manuals in the tool

**Files:** modify `document/document.py`, `lib/documents.mjs`, `visuals.mjs`; create `lib/check-import.mjs`, `tests/visuals/check-import.test.mjs`, a generator for the invented manual in `tests/visuals/fixtures/manual/`.

**Produces:** `pages <file.pdf> --text` adds `texts: string[]`. `checkImport(markdown, system)` returns findings with the codes `page-missing`, `place-unknown`, `row-incomplete`, and the number of rows per kind of place. Command `check-import <import.md> --system <index> --project <root>`. Exit 1 for findings, 0 with open questions, which are counted.

- [ ] Tests first for the table: places `token:`, `rules:`, `index:`, `not taken over:`, `question`, `elsewhere:`; single pages, ranges, lists of pages, several sources; the line that names pages without a statement; a `|` inside a statement; a section that exists in the second rules file only; table rows wrapped by a formatter.
- [ ] The manual has twelve pages and these traps: two codes for one color on different pages, a value only in a picture, CMYK and Pantone, a cover without a statement, a rule in a caption, a crossed-out use, a rule for a Word template, a clear space in a drawing, measures in mm, an own order of validity, a color too weak for text, and an order address.

### Task 6: Skill texts

**Files:** create `design-system/references/from-manual.md` and `import-values.md`; modify `design-system/SKILL.md`, `references/changing.md`, `references/from-visuals.md`, `visuals-onboarding/SKILL.md`, `references/written-rules.md`, `_shared/design-system-format.md`, `_shared/kit-format.md`; tests `skill-commands`, `building-blocks`.

- [ ] Sections 5 and 6 of the design, with exact commands. The mapping is never shown to the user as JSON; they see the counts, what is left out and why, and the questions.
- [ ] Descriptions: "take over our corporate design", "import our design tokens", "here is our brand manual" belong to `design-system`; "set up visuals", "create a design kit" stay where they are.

### Task 7: Scenarios

Run by the controller in scratch projects, as in `tests/README.md`, which gets them.

- [ ] Manual alone; manual with a token file that departs from it; token file alone; brand sheet of two pages; new version with additions of the project; stopping in the middle and going on.
- [ ] Two independent readers list the statements of the invented manual; the table is measured against the union of both lists. Each missing statement leads to a better text, not to a better table.
- [ ] The onboarding scenarios with written rules once more.

### Task 8: Real material and finish

- [ ] On local copies: project A from its rules and its token file, without a lost statement; the token file of project B's basis, every value accounted for. The owner sees the overview sheet of project A and the open questions.
- [ ] `docs/family-docs.md`, README, `CLAUDE.md`, `plugin.json`, `docs/skill-ideas.md`.
- [ ] Whole suite, review of the branch, one round of fixes. Push and pull request after the owner's yes.

## Order

2 → 3 → 4, and 5 after 2. 6 needs 2 to 5. Then 7 and 8.
