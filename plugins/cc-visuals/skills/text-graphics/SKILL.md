---
name: text-graphics
description: >
  Use this skill to make graphics for articles, pages and documents in the look of the project's design kit: it reads a text, finds the passages where a drawing explains more than words, draws them as SVG (flows, charts, comparisons, plans and more), exports PNG for websites, and places them in the text. It also draws a single graphic from a request, and updates graphics when their text has changed.
  Invoke when the user says "add graphics to this article", "illustrate this text", "make a diagram of…", "draw a chart for this page", "make an infographic for the whitepaper" or "update the graphics in this text", in any language.
  Do NOT use it for posts on social media (social-post), to turn a text into a PDF (pdf-document), for photos or mood pictures, or to create or change the design kit (visuals-onboarding).
argument-hint: "[text file or request] [--auto]"
allowed-tools: Read, Write, Edit, Bash
---

# Graphics for texts

You find the places in a text where a drawing explains more than words do, and draw it. The look comes from the project's design kit. Your work is the choice, the statement and the drawing. A text that needs no graphic gets none.

Read now, in full:

- `../_shared/skill-contract.md`: language, context, `--auto`, exit codes, setup, feedback
- `../_shared/visual-planning.md`: whether to draw, and which form is true
- `../_shared/graphics-in-text.md`: which passages, forms for longer texts, limits, title and caption, placing

Read before step 4:

- `../_shared/svg-format.md`: how a graphic file is written, building blocks, what the tool reports

## Tool command

```bash
node "${CLAUDE_SKILL_DIR}/../_shared/scripts/visuals.mjs" <command> --data "${CLAUDE_PLUGIN_DATA}"
```

| Command                                                           | Use                                                                                                                                    |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `setup`                                                           | is everything there to render?                                                                                                         |
| `validate --kit <kit> --project <root>`                           | checks the kit; `graphics` lists placements, width, smallest type, margin, corners                                                     |
| `adopt <folder> --kit <kit> --project <root>`                     | finds what the user edited in finished graphics, and keeps it; `--edited <file>` confirms that changes in an unfinished one are theirs |
| `icons <word> <word> … --kit <kit> --project <root>`              | finds icons of the kit                                                                                                                 |
| `graphic <file.svg> … --kit <kit> --project <root> --text <text>` | sets lines, colors and icons in the files, checks everything, writes `preview/`                                                        |
| `graphic … --final`                                               | the same, then writes the results to `export/` if nothing blocks                                                                       |
| `samples --kit <kit> --project <root> --compare`                  | has the look of the kit shifted?                                                                                                       |
| `samples --kit <kit> --project <root> --approve`                  | records the look of the samples after the user's yes                                                                                   |

Options of `graphic`: `--text` names the text whose numbers may be used, once per file. `--strict` lets findings block again in a file that counts as edited; use it when the user wants that. With `--final`: `--pdf` for a vector PDF, `--png` for a PNG where a document would only get the SVG, `--double` for a PNG in double size, `--keep <export file>` for each export that Git keeps.

## Step 1: Context

1. Recall learnings, then find the kit, the voice and the audience files as the contract describes.
2. **No kit, or `validate` reports no `graphics`:** say that graphics need this part of the design kit and offer `/cc-visuals:visuals-onboarding`; an existing kit only gets the missing part. With `--auto`, stop with this message and write nothing. Never make up a look.
3. Run `setup`, then `validate`. If it warns with `look-changed`, follow "When the look has changed" in the contract before you go on. Read `kit.md`, and the rules of the design system if the kit refers to one. These rules apply to every drawing, and the preferences decide the graphics folder, image or note, the most graphics per text, exports in Git, color world and whether to stop before drawing.
4. Read the text the user named, from the first to the last line. Without a text, the request and the files it names are the source, and nothing is placed.
5. Decide where the graphics appear: the placement of the kit that fits what the user said or what the text is. If nothing tells, take the first placement and name it at delivery.
6. **When the graphics folder already exists,** run `adopt` on it before you touch anything in it, and follow "A second run on the same text" in `graphics-in-text.md`. In a file it calls `edited`, change only what the request or a changed text demands. What the user changed stays, even where it breaks a rule of the kit; name such places at delivery. A file it calls `unfinished` was changed while a drawing was still in progress, by an interrupted session or by the user, and nothing has been written yet. Ask who made the changes listed under `changed`. If the user did, or with `--auto`, run `adopt` again with `--edited <file>`; otherwise go on drawing. Then run `graphic` once on every file you are going to change, before your first edit, so that an interruption is noticed next time. If a command says that `manifest.json` cannot be read, stop and tell the user: without this record edits would be lost. A file that a drawing program wrote under a new name is reported as `new` and may lack its language and placement; ask which graphic it replaces, and then save it under that name before running `adopt` again.
7. If you do not run on an Opus model, say in one line that Opus usually draws better, and go on without waiting.

The graphics folder is `graphics/` next to the text, unless the preferences say otherwise. If it already serves another text, use a folder in it with the name of your text.

Many website generators read every Markdown file below their content folder. They would publish `plan.md` as a page or stop with an error. If the text lies in such a folder, look whether the project leaves `plan.md` or the graphics folder out of its pages. If it does not, offer to add that exception, for pages only: the images the text links to must still be published. Or use a folder outside the content from which the website publishes images, usually the one the project already has for them, and link to them the way the project does. With `--auto`, use such a folder and name it at delivery. A graphics folder that already exists stays where it is; if the exception is missing there, name that at delivery.

## Step 2: Choose and plan

Go through the text as "Finding the passages" describes. If no passage passes, say so with the reason, change nothing and stop: that is a full result. When the user asked for a certain graphic, make the best true one and mention doubts at delivery.

Write `plan.md` into the graphics folder, in the user's language, but with this English heading, because the tool reads the last table:

```markdown
# Graphics for <text>

<table of the passages you considered: passage, what the reader would see, yes or no with the reason>

<then for each graphic:>

## <file name without ending>

- Message: <one sentence that could be wrong>
- Form: <form, and why it is true for this content>
- Weighed: <two other forms, each with the reason against it>
- Place: after "<last words of the paragraph>"
- Caption:
- Alternative text:

## Facts

| Fact | Source |
| ---- | ------ |
```

**Facts** hold only what does not stand in the text itself: values you calculated, with the calculation as their source, and what the user said in the request. Numbers of the text need no line here, the tool finds them with `--text`. Everything a graphic claims must stand in the text or in this table: numbers, names, order, causes, who does what. What the text leaves open stays open. Never put details of the project or its people into a web search.

File names are lower case with hyphens and say what the graphic shows, such as `way-into-the-shed.svg`, because they are uploaded as they are.

If the preferences say "stop before drawing" and `--auto` is not set, show the plan in a few lines and wait for an OK.

## Step 3: Compose

Before writing coordinates, answer for each graphic: what would one see if the statement were a situation? Which one element carries it, and what is only there for orientation?

- **Structure first.** Place, size and distance say what belongs together; color only confirms it. The accent marks what the title claims, nothing else.
- **Draw to the width of the placement** and choose the height by the content. Lay out columns and rows with round numbers first, then the texts.
- **Give the statement weight.** Equal boxes in a row say "these are equal". If one of them matters more, it is larger, darker or apart.
- **Room for words.** Estimate the width of a text (about half its type size per letter) and give its box a quarter more.
- **Calculate charts.** Choose the scale, write it into a comment in the file, and work out every length and position from it.
- Look at the other graphics of the text, so that the same thing is drawn the same way and the form does not repeat.

The rules in the kit's `kit.md` come before your own taste.

## Step 4: Draw

Write each graphic as an SVG file in the graphics folder by `svg-format.md`, with `title` and `desc`. Look up icons with `icons` before you name one; an icon always has its label. Then run `graphic` on all files at once with `--text`.

If it warns with `samples-stale`, run `samples --compare` before you go on. If something shifted, tell the user before making new graphics; with `--auto`, continue and name it at delivery.

## Step 5: Check and repair

1. Repair everything that blocks and look at every warning. In an edited file nothing blocks; there, repair findings with `wouldBlock` that come from your own change or from a number, and leave what the user chose.
2. **Open every image** in `preview/`, and the small version in `preview/phone/`. Read it as somebody who has not read the text. You drew it, so you will tend to see what you meant.
3. Write the answers to the five questions from `../_shared/layout-and-legibility.md` and the three from `graphics-in-text.md` into `plan.md` under `## Review`, one short block per graphic, with what you actually see in the image. For the question about the phone it is enough that the topic is recognisable.
4. For "no" or "not sure", draw again. Moving things by a few pixels does not repair a weak idea.
5. With more than one graphic, look at them one after the other once more: type, colors, manner, no form twice without a reason.

At most three rounds for each graphic. If something still blocks, or an answer is still "no", leave this graphic out of the text, show the preview and name the problem.

## Step 6: Place

1. Run `graphic --final` with `--text`, and with `--keep` for each export the text will point to (or by the preference for exports). Exports made before are made again in the same size; delete a file that is no longer wanted. If the result lists files under `removed`, repair any link in the text that points to them.
2. Insert the graphics into the text as "Placing it" in `graphics-in-text.md` describes: image or note by the preference, the PNG for a website, the SVG for a document, unless the tool also made a PNG there because of the script of the text. Small insertions with Edit, never a rewrite of the file. Notes for a graphic that a writing tool left in the text are replaced by the graphic they asked for.
3. A text that is not Markdown stays as it is. Deliver the list of places.

## Step 7: Deliver

Without telling the story of the work, in this order:

1. per graphic: the file to use with its complete path, what it shows in one sentence, and where it stands in the text; the PNG first for a website
2. title or caption, and the alternative text, ready to copy, if they are not in the text already
3. passages you considered and left as text, one line each with the reason
4. what the user should look at: assumptions, calculated values, contradictions between text and graphic, edits of theirs that break a rule, shifted samples. Leave this out if there is nothing.

For a document, add once that the SVG needs the project's font wherever it is opened. For a language written from right to left, say that the direction of flow was turned and ask for a look by somebody who reads it.

If the text is one that people pass on or print, and the kit has templates for documents, add one sentence: `pdf-document` can turn it into a designed PDF.

The source stays editable: the SVG files in the graphics folder can be changed in any drawing program, and the changes will be kept.

## Step 8: Feedback

Not with `--auto`. Follow "Learnings and feedback" in the contract with the tag `[cc-visuals:text-graphics]`.
