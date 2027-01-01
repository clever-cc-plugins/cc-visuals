# Design systems, release 3: auditing. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A skill `design-system-audit` converts a grown design system into the plugin's format, says what is wrong and what matters, repairs what the user chooses, and keeps watch over the exceptions that stay.

**Architecture:** One new command `audit` with three parts: the system, the exceptions in `exceptions.json`, and the finished work. A second one, `join-tokens`, ends an import whose original is replaced. The new skill leads through finding, converting, report, repair and switch, and uses the references of `design-system` for taking over.

**Tech stack:** Node 22 or newer, `node:test`. No new dependency.

**Spec:** `docs/superpowers/specs/2027-01-02-design-system-audit-design.md`. Paths below without a folder start at `plugins/cc-visuals/skills/_shared/scripts/`.

## Global constraints

- No new dependency. Files that are read are never run; nothing is loaded from the network. `git` is called only to list files, with `execFileSync`, no shell, and `-c core.fsmonitor=false`, so that the settings of a repository cannot start a program.
- No content, name or value of a real project in the repository. All test material is invented.
- Systems and kits made with v0.4.0 and v0.5.0 stay valid without a change.
- A SKILL.md has at most 2,000 words, a reference at most 1,500. No hard line breaks in Markdown paragraphs.
- Exit codes: 0 fine, 1 blocking findings or errors, 2 wrong usage or missing setup. Findings have the form `{ code, severity: "block" | "warn", page: 0, text, detail }`, and `detail` says what to do.
- Names from files may be `__proto__`, `constructor` and the like: `Map`, containers without a prototype, `Object.hasOwn`.
- Files are read with `readRegular` or `readForeign`, with a limit, and written with the flag `wx` or `writeInside`. Nothing outside the project is read, also not through a link.
- One test file at a time on this computer. The whole suite is run by the controller, on GitHub and once locally at the end.

## Review focus

1. `#123` in Markdown or in a comment is the number of a ticket, and `#facade` a link: neither may be reported as a color. (Task 2)
2. `#FBFAF7`, `rgb(251 250 247)`, `rgba(251,250,247,.5)` and `#fbfaf7cc` are the same known color. (Task 2)
3. The project is a folder inside a Git repository, or has no Git at all. Both are searched, with paths from the project. (Task 2)
4. A damaged `exceptions.json`, an unknown field, or a pattern that fits nothing is named with its place, and nothing crashes or is silently accepted. (Task 3)
5. A system with two token files and `deviates`, also in a chain of references: after `join-tokens` every token has the same value. (Task 5)

---

### Task 1: Split the format document

**Files:** create `plugins/cc-visuals/skills/_shared/import-format.md`; modify `_shared/design-system-format.md` and every text that refers to the moved sections (`grep -rn "Importing values\|The table of a manual\|A new version of the original\|design-system-format" plugins`).

- [ ] Move the sections "Importing values", "A new version of the original" and "The table of a manual" unchanged into `import-format.md`, with one sentence at the top that says when to read it. In their old place stands one sentence with a link.
- [ ] `design-system/SKILL.md` lists the new file under "Read when you get there", with the two references that need it, and stays at or below 2,000 words.
- [ ] Check: joined together, both files have the same paragraphs as before (compare sorted paragraphs with `git show HEAD:…`; only the two linking sentences differ). `node --test tests/visuals/skill-commands.test.mjs` passes. Commit `📝 docs: give the import its own format document`.

### Task 2: Search the finished work

**Files:** create `lib/project-files.mjs`, `lib/find-colors.mjs`, `lib/check-work.mjs`, `tests/visuals/check-work.test.mjs`.

**Produces:**

- `listFiles(root, { only = [], skip = [] }) → { files: string[], skipped: [{ file, why }] }`. Paths from `root` with `/`, sorted. `only` are files or folders from the user, `skip` are real paths of files and folders. With Git: tracked and untracked files without the ignored ones. Without: all but `node_modules`, `.git`, `dist`, `build`, `vendor`, `.venv`. Links are not followed.
- `colorsIn(text, extension) → [{ text, hex, line }]` with `hex` as 6 lower-case digits without transparency; `familiesIn(text, extension) → [{ family, line }]`.
- `checkWork(system, { files, accepted = [] }) → { colors: [{ hex, written: string[], count, files, folders: [{ folder, count }], places: string[], nearest: { token, hex, distance } }], fonts: [{ family, count, files, places }], searched, skipped }`. `accepted` are `{ value, fits(path) }` from task 3. Sorted by `count`. `places` are the first 5 as `path:line`, `folders` the 5 most frequent.

**Decisions:** searched are `.html .htm .css .scss .sass .less .svg .md .js .mjs .cjs .ts .tsx .jsx .vue .svelte .astro .py .rb .php .json .jsonc .yaml .yml .toml .xml`. Files above 5 MB, binary ones (a zero byte) and more than 20,000 files are named under `skipped`. A hex code of 3 or 4 digits counts only in CSS and its relatives, in `.html` and `.svg`; one of 6 or 8 digits everywhere, but not directly behind a letter, a digit, `&`, `/` or as the fragment of a link such as `](#facade)`, `href="#facade"` and `url(#facade)`. `rgb()`, `hsl()`, `oklab()` and `oklch()` are read with `parseColor`. Named colors are left out, except in `fill`, `stroke` and color properties of CSS, where all but `black`, `white`, `none`, `transparent` and `currentColor` count. Font families are read from `font-family`, `font` and the attribute `font-family`; generic families and `var()` are not reported. A color is known if its six digits are those of any token, whatever the transparency; the colors inside shadow tokens count as well.

- [ ] **Tests first,** one per line of Review focus 1 to 3, and: a near miss `#fbfaf6` gives its nearest token with a distance below 1; one cause with 40 places in one folder gives one entry; an accepted color is not reported in its folder and is reported outside of it; ignored, binary and linked files; a path with a space and an umlaut; a file named `__proto__.css`; 2,000 files of 20 kB are searched in less than 20 seconds (the time limit is generous, because GitHub is slower).
- [ ] See them fail, implement, see them pass. Commit `✨ feat(design-systems): find colors and fonts in finished work that the system does not have`.

### Task 3: Exceptions

**Files:** create `lib/exceptions.mjs`, `tests/visuals/exceptions.test.mjs`; modify `lib/import-values.mjs`, `_shared/design-system-format.md`.

**Consumes:** `colorsIn`, `listFiles`; the mapping form of release 2. **Produces:**

- `readExceptions(system) → { files, values, errors: [{ field, message }] }`; without `exceptions.json` beside the index everything is empty. The form is that of section 6.2 of the design, and `colors: { "<code>": "<token>" }` beside `compare`. `kind` is `copy` or `unread`. `why` is required, `asOf` optional. `copy` needs exactly one of `compare` and `colors`; `unread` has neither. Every `in` and `file` starts at the folder of the index and stays in the project.
- `values[].in` are paths with `*` for a part of one step and `**` for any number of steps. They are matched step by step, never with a regular expression made from the file.
- `valuesFor(mapping, read) → { values: [{ from, to, css }], open, problems }` in `lib/import-values.mjs`: as `importValues`, but several sources may have one target, and nothing is made.
- `checkExceptions(system, exceptions) → { findings, copies: [{ file, equal, known }] }`.

| Code                 | Severity | When                                                                                                                                                             |
| -------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `copy-differs`       | block    | a value of a copy is not the one of its token; `detail` has both                                                                                                 |
| `copy-unknown-token` | block    | the mapping or `colors` names a token that the system does not have                                                                                              |
| `copy-uncovered`     | warn     | the copy holds a value that no line covers, or a color that is neither in `colors` nor accepted, or a code of `colors` that the file no longer holds             |
| `exception-gone`     | warn     | the file is gone, or an accepted value stands nowhere at its places                                                                                              |
| `exception-unread`   | warn     | one finding that lists all files of the kind `unread` with their dates: they have to be looked at                                                                |
| `copy-deviates`      | warn     | the file is also a source of the system (it stands under `files` of an import mapping, or is a token file of the index) and the difference comes from `deviates` |

- [ ] **Tests first:** each code once; a copy that agrees in another notation has no finding; `--a` and `--b` for one token; a light and a dark value in one style sheet; `colors` after a token has changed; all of Review focus 4; a path that leaves the project, also by a link.
- [ ] See them fail, implement, see them pass with `import-values.test.mjs`. The format document gets the section "Exceptions" with the form, the codes and what to do. Commit `✨ feat(design-systems): watch over the files and values that stay as exceptions`.

### Task 4: The system itself, and the command

**Files:** create `lib/check-system.mjs`, `tests/visuals/audit.test.mjs`; modify `visuals.mjs`, `_shared/design-system-format.md`.

**Produces:** `checkSystem(system) → findings`, and the command `audit --system <index> [--project <dir>] [--only system|exceptions|work]... [--in <path>]... [--out <file.json>]`.

| Code              | Severity | When                                                                                                                                                                            |
| ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rule-color`      | warn     | a color code in a rules document is the color of no token; `text` is the code, `detail` names document, line, section and the nearest token                                     |
| `colors-alike`    | warn     | two tokens under `color` with different values lie closer than 2 in `distance`. References and deprecated names do not count                                                    |
| `token-unused`    | warn     | one finding that lists the tokens under `color` that no other token, rules document, kit of the project or `colors`/`compare` of an exception names. The text calls it a remark |
| `font-file`       | warn     | a font without a file that is not `"installed": true`, or without `license`                                                                                                     |
| `deprecated-used` | warn     | another token, or a kit, still refers to a deprecated name                                                                                                                      |

- Output: `{ version, warnings, system: { findings }, exceptions: { findings, copies }, work }`. `warnings` are those of `validate`. Parts that `--only` leaves out are missing. `--in` narrows the work only. The folder of the system, its token files, files with an entry in `exceptions.json` and every folder with a `kit.json` are left out of the work.
- Exit 1 if the system does not load (`errors` as in `validate`), if `exceptions.json` is wrong (`errors`), or with a finding that blocks. Otherwise 0, also with warnings.
- More than 50 colors: the answer has the first 50 and `more`; `--out` writes everything into a file, which must not exist yet, and the answer then names it.

- [ ] **Tests first:** each code once; the two invented systems `ferry` and `quarry` give no finding that blocks and none but `token-unused` that would mislead; `--only`, `--in` with a path outside (exit 2), `--out` that exists (exit 2); a broken system (exit 1 with `errors`).
- [ ] See them fail, implement, see them pass with `skill-commands`. The codes stand in `design-system-format.md`. Commit `✨ feat(design-systems): audit a system with one command`.

### Task 5: End an import

**Files:** create `lib/join-tokens.mjs`, `tests/visuals/join-tokens.test.mjs`; modify `visuals.mjs`, `_shared/import-format.md`.

**Produces:** `join-tokens <token file> <token file>… --system <index> --out <file.json> [--project <dir>]`: joins token files of the index that follow each other into one new file.

**Decisions:** uses `mergeTokens`. Each token gets its own `$type`; `$description`, `$deprecated` and `$extensions` stay. `deviates` goes if the token it replaces is among the joined files, otherwise it stays. Before it writes, the tool puts the result in the place of the joined files and compares every token with the system as it is: value, type, reference. It refuses files that are not in the index or do not follow each other, a file with entries nobody can read (named), and an `--out` that exists. The answer is `{ file, tokens, replaces: string[], deviations: string[] }`. It changes neither index nor old files; the skill does that.

- [ ] **Tests first:** Review focus 5; a token file before and one after the joined ones; `print` values and `origin` kept; the index with the new file loads and gives the same variables in the theme.
- [ ] See them fail, implement, see them pass. `import-format.md` gets the section "Ending an import". Commit `✨ feat(design-systems): join token files when an original is replaced`.

### Task 6: Skill texts

**Files:** create `plugins/cc-visuals/skills/design-system-audit/SKILL.md` and in its `references/` `judging.md` (sections 5.4, 6.1 and 7 of the design), `finished-work.md` (6.3 and 8) and `switching.md` (5.6 and 6.2); modify `design-system/SKILL.md`, `design-system/references/changing.md`, `_shared/design-system-format.md` (`audit.md`, `exceptions.json` in the table of files), `tests/visuals/skill-commands.test.mjs` (`audit.md` is a file of the user's project).

- [ ] Steps of the SKILL.md: context and an interrupted audit (`drafts/audit.md`, searched in the whole project); find; convert into a draft; audit; report; repair; switch; finish with registration, clean-up as in step 8 of `design-system`, feedback and the tag `[cc-visuals:design-system-audit]`. Everything that `design-system` already says is linked, not repeated.
- [ ] The rules that decide whether this works stand in the text as rules: a verdict in two sentences and at most five points, each a cause with place, effect and recommendation; a healthy system gets a short answer, and no point is made up to fill the list; taste only as a remark; nothing but the draft folder and the report is written before the user has decided; only committed files without open changes are deleted, after the list was shown; in doubt a file stays; commands of the project only after a yes; every judgement with evidence.
- [ ] `judging.md` has the form of `audit.md` as an example with invented content, and says how the next audit keeps the numbers.
- [ ] `design-system`: hands over when `drafts/audit.md` is found, and for "check our design system"; after a takeover it names in one sentence the switch, if old files are still in use. `changing.md`: `exceptions.json` is read in section 1, its copies are changed in section 4, and `audit --only exceptions` runs in point 5 there. Both stay within their limits.
- [ ] Descriptions: "check our design system", "audit our brand design", "clean up our design tokens", "our colors have drifted apart", "get rid of our old design files" belong to the new skill.
- [ ] `skill-commands` and `building-blocks` pass. Commit `✨ feat(design-systems): audit a grown design system and switch to it`.

### Task 7: Scenarios

Run by the controller in scratch projects; `tests/README.md` gets them, with a brief for the user's role each.

- [ ] **A, grown system up to the switch:** an invented firm with a token file, a style sheet, rules in two files, a build script that reads the style sheet, a script with one wrong code and 30 drawings made by it, a partner's logo, an archive and a Word template. A list of the planted faults lies outside the project. Measured: found, missed, reported wrongly.
- [ ] **B, healthy system** in the format: a short answer, no invented fault.
- [ ] **C, stop after the report,** then a second session that goes on.
- [ ] **D, second audit** of A after one repair and one new fault; **E, a color change** in A by `design-system`, which has to repair the copy.
- [ ] **F, routing:** `Check our design system`, `Take over our corporate design from manual.pdf`, `Check whether this post fits our brand`, and a project with nothing but a logo.
- [ ] Faults in the texts are repaired in the texts, and the scenario that showed them runs again.

### Task 8: Real material and finish

- [ ] On local copies: audits of projects A and B, measured against `.superpowers/sdd/2027-01-02-design-system-audit/known-faults-private.md`. Originals unchanged, compared by checksum. The owner gets both reports.
- [ ] `docs/family-docs.md`: README, `CLAUDE.md`, `plugin.json`, `docs/skill-ideas.md`, the skill table of the marketplace and the org profile on branches of their own; drift check.
- [ ] Whole suite, review of the branch, one round of fixes. Push and pull request.

## Order

1, then 2 → 3 → 4, and 5 after 1. 6 needs 2 to 5. Then 7 and 8.
