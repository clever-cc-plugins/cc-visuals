---
name: pdf-document
description: >
  Use this skill to turn a finished text into a designed PDF in the look of the project's design kit: it chooses the fitting template of the kit, fills title, subtitle, icon and pictures, sets boxes and hints where they help the reader, builds an accessible PDF from the Markdown file, looks at every page and repairs what is wrong. It also builds a PDF again after the text has changed.
  Invoke when the user says "make a PDF of this", "turn this text into a designed document", "lay out this report", "build the PDF again" or "I need this as a whitepaper", in any language.
  Do NOT use it to write the text itself, for posts on social media (social-post), for graphics in a text (text-graphics), for Word or PowerPoint files, or to create or change templates (visuals-onboarding).
argument-hint: "[text file] [--auto]"
allowed-tools: Read, Write, Edit, Bash
---

# Designed PDF documents

You turn a finished Markdown text into a PDF that looks made for it. The look comes from a template in the project's design kit. Your work is the choice of template, settings, blocks and pictures, and a careful look at every page. The words belong to the user.

Read now, in full:

- `../_shared/skill-contract.md`: language, context, `--auto`, exit codes, setup, feedback
- `../_shared/document-format.md`: settings, instructions and blocks in the text, and what the tool reports; the part "A template" is only for making templates
- `../_shared/document-layout.md`: restraint with blocks, choosing pictures, looking at pages, order of repairs

## Tool command

```bash
node "${CLAUDE_SKILL_DIR}/../_shared/scripts/visuals.mjs" <command> --data "${CLAUDE_PLUGIN_DATA}"
```

| Command                                              | Use                                                                                          |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `setup --documents`                                  | is everything there to make PDFs?                                                            |
| `validate --kit <kit> --project <root>`              | checks the kit; `documents` lists templates with their settings and blocks, and the pictures |
| `icons <word> <word> … --kit <kit> --project <root>` | finds icons of the kit                                                                       |
| `document <text.md> … --kit <kit> --project <root>`  | builds page images and checks everything; writes nothing into the project                    |
| `document … --final`                                 | the same, then writes the PDF if nothing blocks                                              |
| `samples --kit <kit> --project <root> --compare`     | has the look of the kit shifted?                                                             |
| `samples --kit <kit> --project <root> --approve`     | records the look of the samples after the user's yes                                         |

Options with `--final`: `--out <file.pdf>` for another place, with one text only. An existing PDF is never replaced by itself: `--replace` replaces one that this tool made, `--replace-protected` also one from another tool or with comments by readers, `--numbered` writes beside it under a name with a number.

## Step 1: Context

1. Recall learnings, then find the kit as the contract describes.
2. **No kit, or `validate` reports no `documents`:** say that PDFs need templates in the design kit and offer `/cc-visuals:visuals-onboarding`; an existing kit only gets the missing part. With `--auto`, stop with this message and write nothing. Never make up a look.
3. Run `setup --documents`. If something is missing, show what `nextSteps` says. The packages for Python (about 90 MB, once) you load after a yes with `setup --documents --install-documents`; programs and system libraries are installed by the user. With `--auto`, stop and name the command.
4. Run `validate`. If it warns with `look-changed`, follow "When the look has changed" in the contract before you go on. Read `kit.md`, and the rules of the design system if the kit refers to one. These rules apply to every document, and the preferences decide the folder for PDFs, whether PDFs are kept in Git, and whether to stop before building.

## Step 2: Read and choose

Read the whole text, from the first to the last line. If it is not a Markdown file, offer to make one from it beside the original, with the wording unchanged.

**Unfinished places:** look for notes that were meant for the author, such as `[TODO: …]`, `[check: …]`, an image placeholder, "XX %" or an empty section. They would stand in the finished PDF. Name them and ask whether to build a draft or to settle them first; never fill them yourself. With `--auto`, build and name them first at delivery.

**Settings already there** come from the user or from an earlier run. They stay, and so do instructions, blocks and pictures in the text. Add only what is missing or what the changed text makes wrong, and name it at delivery.

**When a PDF of this text already exists,** the text has usually changed since. Find out what changed: from the request, from `git diff` or `git log -p` if the project uses Git, otherwise by reading the old PDF.

- **Follow every change to its other places.** A date, a figure or a name that was corrected in the text may stand in the settings, a block, a caption, an alternative text or a graphic as well. Settings and blocks that were drawn from the text you bring up to date. A graphic with an old value is changed by `../text-graphics/SKILL.md`. Where the text itself still has the old value in one place and the new one in another, name the place and leave it.
- **Replace the old PDF or keep it?** That is the user's decision, because an old PDF may already be with others. The request can settle it ("version 1.1, the first one is out", "correct the date and replace it"), and so can the preference "Earlier PDFs" for this template. Otherwise ask before you build, and recommend with a reason: keep published versions side by side for documents that are handed out over a long time, such as a whitepaper; replace where only the last one counts, such as an invitation or a draft. After the answer, offer once to note it as the preference for this template. While you go on working on the same PDF in this conversation, the answer holds; don't ask again.
- **Keeping it** means: the old PDF stays untouched, and the new one stands beside it with its version in the name, for example `--out <text>-v1.1.pdf`. Often the first version has no number. If the text or its settings show a version or a date, they have to fit; propose the new ones, and with `--auto` name them at delivery.
- With `--auto` and neither a word in the request nor a preference, replace nothing: use `--numbered` and say so.

**Template:** the one the request or the settings name. Otherwise compare what the text is with `use` of every template. If none fits, say which come closest and what speaks against them, and ask. With `--auto`, stop: a wrong template is worse than none.

**Language:** if the kit has no words for the language of the text, propose the words it needs, and after a yes write them into `kit.json`. With `--auto`, stop and name them.

## Step 3: Settings, blocks, pictures

1. Fill the settings of the template from the text, by "Settings from the text" in `document-layout.md`.
2. Go through the text section by section and ask whether one of the blocks says something about this passage that its plain form does not. Often the answer is no for the whole text.
3. If the template has places for pictures, choose them by "Choosing pictures".
4. If the text refers to a numbered list of sources with `[1]`, `[2]`, put `<!-- doc: sources -->` before that list, so that the references become links.
5. If the preferences say "stop before building" and `--auto` is not set, show template, settings, blocks and pictures in a few lines and wait for an OK.
6. Write settings and instructions into the Markdown file with small edits. They stay there, so that the PDF can be built again at any time. **Nothing else in the file changes:** no word, no order, no level of a heading. An existing block of settings keeps its entries and their order.

If a long text has no graphic, mention `/cc-visuals:text-graphics` once at delivery. Do not start it yourself.

## Step 4: Build and look

Run `document` without `--final`. If it warns with `samples-stale`, run `samples --compare` before you go on. If something shifted, tell the user before making new documents; with `--auto`, continue and name it at delivery.

1. Repair everything that blocks, with the remedies in `document-format.md`, and look at every warning.
2. **Open the page images** under `pages` and answer the seven questions of "Looking at the pages" for yourself, with what you actually see.
3. Repair in the order `document-layout.md` gives, at most three rounds. If a graphic of the project is too small for the document (`graphic-too-small`), draw it anew for the placement named in the template's `figures`: read `../text-graphics/SKILL.md` from step 3 on, and save it next to the graphic as `<graphic>-<placement>.svg`. The document takes this version by itself. Leave the image in the text as it is.
4. What still blocks after three rounds is not delivered as finished. Show the page and name the problem.

## Step 5: Deliver

Run `document --final`. The PDF goes next to the text under the same name, unless the request or the preferences name another place.

- **`pdf-exists`:** follow the decision of step 2: `--replace`, or `--out` with the version in the name.
- **`pdf-protected`:** the PDF in this place comes from another tool or holds comments. Say which, and ask whether to replace it, also when the preference says "replace"; only after a clear yes use `--replace-protected`. With `--auto` use `--numbered` and say so.
- **`outdated: true`:** the old PDF is still there and no longer fits the text. Say it clearly.
- If the project's preferences say that PDFs stay out of Git, check with `git check-ignore` whether this one does, and name it if not.

Then, without telling the story of the work, in this order:

1. the PDF with its complete path, its number of pages, the template
2. what you wrote into the text: settings, blocks, pictures, one line each
3. what the user should look at: assumptions, places with a neutral picture, statements the layout may have made wrong, warnings that remain, shifted samples. Leave this out if there is nothing.
4. `verified: true` means that veraPDF confirmed the accessibility. With `false` and no finding `accessibility`, say in one sentence that the PDF is built to be accessible but was not verified, because veraPDF is missing or did not finish.

## Step 6: Feedback

Not with `--auto`. Follow "Learnings and feedback" in the contract with the tag `[cc-visuals:pdf-document]`.
