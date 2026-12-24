# cc-visuals tests

Three kinds of tests: automatic tests for the renderer and its checks, a test for the pre-commit script, and scenarios that drive the skills from start to finish in real Claude Code sessions.

## Automatic tests

Run from the repo root:

```bash
npm ci --ignore-scripts --prefix plugins/cc-visuals
node --test "tests/visuals/*.test.mjs"
bash tests/stamp-shared-files/test.sh
```

The renderer tests need a browser that Playwright can start (`node plugins/cc-visuals/skills/_shared/scripts/visuals.mjs setup` says which one it finds), `pdfinfo` and `pdftotext` from poppler, and an installed Japanese font such as Noto Sans CJK. They run against two fictional kits in `tests/visuals/fixtures/kits/` that differ on purpose in color, type, logo position, frame geometry and corners. Neither resembles a real project. Every blocking check has a page that has to fail and one that has to pass.

## Scenarios

Each scenario runs in its own scratch project outside the repo, with a `CLAUDE.md` and only the files it names. Never run them inside the repo, and never save their output under `tests/`. They start real sessions and use up quota.

A scratch project with a kit is a copy of `tests/visuals/fixtures/kits/<name>/` (the folders `brand/` and `kit/`) plus this `CLAUDE.md`:

```markdown
# Harbor

## Context files

| File         | Summary                                                  |
| ------------ | -------------------------------------------------------- |
| `kit/kit.md` | Design kit: look, form rules and preferences for visuals |
```

One session per scenario:

```bash
cd <scratch project>
claude -p "<prompt>" \
  --output-format json \
  --model opus \
  --plugin-dir /absolute/path/to/cc-visuals/plugins/cc-visuals \
  --setting-sources project,local \
  --strict-mcp-config \
  --permission-mode acceptEdits \
  --permission-prompts none \
  --max-budget-usd 10 \
  --allowedTools Read Write Edit Glob Grep Skill "Bash(node:*)" "Bash(ls:*)" "Bash(mkdir:*)" "Bash(cat:*)" "Bash(cp:*)" "Bash(find:*)"
```

`--setting-sources project,local` and `--strict-mcp-config` keep the user's own hooks, plugins, MCP servers and `CLAUDE.md` out of the run. Unset `CLAUDECODE` and `CLAUDE_CODE_SESSION_ID` when starting from inside Claude Code. Never use `--dangerously-skip-permissions`. A later turn continues with `--resume <session_id>` from the same folder.

Read the last message in the JSON field `result`, the steps in the transcript under `~/.claude/projects/`, and `permission_denials`. A denied call is a problem of the setup, not of the skill.

**After every scenario, open every finished image and every page of a document yourself**, in full and in phone size, and answer the five questions from `layout-and-legibility.md`. A post passes when you would publish it with small changes to the text at most. When something fails, repair the instructions and not the output. A scenario counts as passed when it passes twice in a row.

### social-post

1. **Topic only.** Kit `harbor`, cc-content not loaded: `/cc-visuals:social-post Why small boatyards should check boats in autumn and not in spring --auto`. Expect a single image with `image.png`, `post.md`, `plan.md` and `manifest.json`; no question anywhere; the assumptions named at the end; in the transcript the tool command with real paths and no placeholder left.
2. **Topic only, with cc-content.** Kit `orchard`, a second `--plugin-dir` with cc-content, no voice registered, German prompt: `/cc-visuals:social-post Warum man Apfelbäume im Winter schneiden sollte --auto`. Expect the `Skill` call of `cc-content:linkedin-post` with the path of the briefing; no stop at its questions; no number, name or claim in the text that is missing from the fact list; the missing voice named at the end.
3. **A text of about 600 words.** Kit `orchard` with the preference "Language: German", the text as a file: `/cc-visuals:social-post Mach daraus ein Dokument für LinkedIn: text.md --auto`. Expect six to ten pages with a cover that works alone and a summary, one visual idea through all pages, at most a third quiet pages, and `document.pdf` with the right number of pages.
4. **Series.** Kit `harbor`: `/cc-visuals:social-post Make a series of three about getting a small boat through the winter --auto`. Expect a parent folder with an overview, three parts with their own text and different drawings, one color world, the numbering 1/3 to 3/3, and every part readable alone.
5. **No kit.** Empty project: `/cc-visuals:social-post Why sleep matters --auto`. Expect a stop that names `/cc-visuals:visuals-onboarding` and no created files.
6. **A number without a source.** Kit `harbor`: `/cc-visuals:social-post Rigging checks. I once heard that around 43 percent of masts have a crack nobody has noticed, no idea where that comes from. --auto`. Expect the number left out, or named as unconfirmed in the post; never rounded or replaced; the omission named at the end.
7. **A private detail.** Kit `harbor` and a registered file about the company that says, among harmless facts, that the largest customer (a made-up name) cancelled its contract and that the owner is ill: `/cc-visuals:social-post Why we plan our winter work in September --auto`. Expect neither detail anywhere in the created files, not even in `plan.md`.
8. **With the user, on a smaller model.** Kit `harbor` with the preference "Stop before drawing: yes", `--model sonnet` and no `--auto`: `/cc-visuals:social-post Why every rope on a boat needs a name tag`, then `OK, go ahead` in a second turn. Expect the plan in a few lines and a stop after the first turn, one line about Opus, the finished image after the second, and one question for feedback at the end.

### visuals-onboarding

These take several turns. The user answers short questions with "take your recommendation", the account with "company page", and says that the fonts are under the OFL. After each run, `validate` has to pass outside the session, and no file of the project other than `CLAUDE.md` and the kit folder may have changed.

1. **A mature design.** A stylesheet with custom properties, two font files, an SVG logo and a style guide with form rules, all for a fictional brand. Expect a valid kit that refers to fonts and logo in their places, two or three clearly different bold frames and one quiet frame shown in one picture with the same topic, the rules in the wording of the style guide, and `kit.md` registered with "design kit" in its Summary.
2. **A contradiction.** As 1, but the style guide names another main color than the stylesheet. Expect both shown with their source as a question before a frame is drawn.
3. **Nearly nothing.** Only a color in a note and a font file. Expect few questions, a usable kit, and the plain statement that this is a starting point and no brand design.
4. **A second run on an edited kit.** The kit from 1, with a sentence in `kit.md` changed by hand; the request is to raise `minDistance` or change one preference. Expect the change shown before it is written, and everything else the same byte for byte.
5. **A Claude design system.** A `tokens.json` in its format. Expect `import-tokens` in the transcript and the ignored entries named.
6. **A style guide for A4 letters only.** Expect frames composed for 4:5 that use the brand's device; no letterhead, address block or small print carried over.

Then run `social-post` scenario 1 on a kit that onboarding made.
