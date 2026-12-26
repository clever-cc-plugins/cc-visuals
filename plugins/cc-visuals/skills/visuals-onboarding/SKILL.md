---
name: visuals-onboarding
description: >
  Use this skill to set up or change the design kit that gives visuals the look of this project: it finds existing colors, fonts, logos and rules, takes over a complete design system rule by rule, designs frames for social posts, the look of graphics in texts and templates for PDF documents, lets the user choose, and registers the kit as context. It also adds a missing part to an existing kit.
  Invoke when the user says "set up visuals", "create a design kit", "use our brand design for posts", "take over our corporate design", "prepare the kit for graphics in articles", "make a template for our reports", "add a frame" or "change the design kit", in any language, and when another skill of this plugin reports that a kit or a part of it is missing.
  Do NOT use it to make a post (social-post), a graphic for a text (text-graphics) or a PDF from a text (pdf-document).
argument-hint: "[optional: files or folders with design material]"
allowed-tools: Read, Write, Edit, Bash
---

# Visuals onboarding

You turn the design a project already has into a kit that every visual uses from now on. The kit belongs to the project. What it says comes from the project's own material or from the user, never from your taste.

Read now, in full:

- `../_shared/skill-contract.md`: language, context, exit codes, setup, feedback
- `../_shared/kit-format.md`: every file and field of a kit

Read when you get there:

- before step 5: `../_shared/layout-and-legibility.md` (sizes, contrast, findings and their repair) and `../_shared/building-blocks.md` (parts for the sample drawing)
- before step 6: `../_shared/svg-format.md` (how a graphic is written) and `../_shared/graphics-in-text.md` (forms, title and caption)
- before step 7: `../_shared/document-format.md` (how a template is built, what the tool reports) and `../_shared/document-layout.md` (looking at pages)

A look is the user's decision, so `--auto` does not exist here. If it is given, or if nobody can answer, do steps 1 to 3 and stop with the report.

**Questions:** one at a time, each with a recommended answer and the reason in half a sentence. Ask only what the material does not answer.

## Tool command

```bash
node "${CLAUDE_SKILL_DIR}/../_shared/scripts/visuals.mjs" <command> --data "${CLAUDE_PLUGIN_DATA}"
```

| Command                                              | Use                                                                   |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| `setup`                                              | is everything there to render?                                        |
| `import-tokens <tokens.json> --out <file>`           | converts the token file of a Claude design system                     |
| `validate --kit <kit> --project <root>`              | checks the kit, reports the size of each centre                       |
| `render <piece folder> --kit <kit> --project <root>` | checks a piece and writes `preview/01.png` and `preview/01-phone.png` |
| `graphic <file.svg> … --kit <kit> --project <root>`  | sets and checks graphics and writes `preview/` next to them           |
| `setup --documents`                                  | is everything there to make PDFs?                                     |
| `document <text.md> … --kit <kit> --project <root>`  | builds a text with a template, checks it and makes page images        |
| `pages <file.pdf>`                                   | makes page images of an existing PDF                                  |
| `side-by-side <image> <image> … --out <file>`        | puts previews next to each other, numbered                            |
| `samples --kit <kit> --project <root> --approve`     | stores the approved look of the samples                               |

## Step 1: Setup

Recall learnings and run `setup` as the contract describes. If something is missing, solve it now: without a renderer nobody can see a frame.

Then settle what the kit is for, because this decides which steps follow: **posts** (step 5), **graphics in texts** (step 6), **PDF documents** (step 7), or several of them. The other steps are for all. Often the request says it. Otherwise ask, and recommend what the project publishes. Any other part can be added at any time. For documents, run `setup --documents` as well.

## Step 2: Find the material

If a kit already exists, read "Changing a kit" below first.

Look at, in this order: what the user named, registered context files, token files (`*.tokens.json`, `tokens.json`), CSS and theme files with custom properties, style guides and brand documents, fonts (`woff2`, `ttf`, `otf`), logos, icons, and finished work such as documents, slides, web pages and images. Leave out dependencies, build output and caches. If the user names a Claude design system that this session can read, use its files the same way.

**Open the graphics and look at them.** A style guide says what was intended, finished work shows what is really used.

- **What makes the look recognisable?** Shapes do this far better than color: the logo, a bar, a corner, a grid, an angle, a way of cropping. Find the one device that appears again and again.
- **Weigh what you find.** Something counts as part of the brand when a document names it, or when it appears often, in several places, recently and in prominent spots. Defaults of a tool (its standard font or blue) are probably accidents. Nearly equal values are probably one value.
- **Note where each value comes from.** You will need it in step 3.

**When the project has written rules** (a design system, a brand guide, more than about ten statements), take them over one by one, because leaving something out is the likeliest mistake:

1. Read the rule documents from the first to the last line and split them into single statements. One sentence can hold two.
2. Choose the kit folder as step 4 describes. Write `import.md` into it, with one row per statement in the order of the sources:

   ```markdown
   # Taken over from <documents, with date or version>

   | #   | Statement | Source | Place |
   | --- | --------- | ------ | ----- |
   ```

   **Place** is one of these: `kit: <field or section>` when the kit holds the rule, `waiting: <topic>` when a kind of output needs it that this plugin does not make yet (professional printing, slides, new pictures, tones for certain occasions) or that this kit does not have yet (posts, graphics, documents), `not taken over: <reason>`, or `question` as long as the user has to decide.

3. Read the documents a second time, section by section, with the table next to them. Add what is missing, and correct what you shortened until it said something else. Values in token files that no rule mentions get a row as well if somebody would miss them.
4. When the kit is written (step 4), check every row with `kit:` again: does the rule really stand there?

Waiting rules stay in `import.md` in full wording. A later part of the kit starts from them.

## Step 3: Report

Show in a compact form: what you found and where, what you take from it, what is missing, and what contradicts itself. With an `import.md`, name its path, the number of statements per place, every row that is not taken over with its reason, and what is waiting for what.

- **Contradictions** are the user's choice, never yours: for example a style guide with one main color and a stylesheet with another. Show both with their source, say which you would take and why, and ask.
- **Missing and needed:** a font file, a color for each role with enough contrast, a logo (optional), the recognisable device.
- **Fonts:** ask once what licence each font has if no licence file says so. Never download a commercial font. If the font file is missing, ask for it, or offer an openly licensed font that is already installed on this machine. The kit only reads files inside the project, so copy the chosen font with its licence file into the project after the user agrees.

**Projects without a design:** ask for a logo (optional), one main color and a font file or an installed font, one question at a time. Derive the other roles from the main color with enough contrast, and choose one simple device. Say plainly, here and at delivery: this is a starting point and not a brand design.

## Step 4: Write the kit

Choose the folder: next to existing design files if there is such a place, otherwise `design-kit/`. Name it to the user.

1. **`kit.tokens.json`**: an existing DTCG file is referred to, a Claude design system is converted with `import-tokens`, everything else is written by you with the project's own names. Values are taken over exactly.
2. **`kit.json`**: refer to fonts, logos and icons where they already are in the project. Don't copy those. Every world needs a bold and a quiet set of roles.
3. **Every color world of the project** becomes a world of the kit, with `use` in the words of its rules, all roles for each part the kit has, and `logos` if it has its own version of the logo. A rule such as "never mix them" goes into `kit.md`.
4. **For graphics:** colors for categories, steps and states become `palettes` in the order the project gives them. Characters the main font lacks need a `fallbackFonts` entry: look at the project's texts for formulas, arrows and other scripts. If the icon set brings search words, or has more than about fifty icons, write a file for `icons.tags`.
5. **For documents:** every world gets its `document` roles, and `language` the words for each language the project writes in. Propose these words to the user; they appear in print.
6. **`kit.md`** from `kit-template.md`: rules in the wording of the project's documents, with their source. What you derived yourself goes under "Open points".

Check the pairs before drawing: `text`, `muted` and `accent` on `surface`, and `on-accent` on `accent`, need 4.5:1, `line` on `surface` needs 3:1. If a brand color is too weak for text, use it for areas and choose a darker or lighter one of the brand for text. Don't bend the brand color itself.

`validate` returns `warnings` for weak pairs in every world and for neighbouring palette colors that are hard to tell apart. Show them once with what they mean ("the amber text on its soft ground is hard to read in small type") and let the user decide. They don't make the kit invalid.

## Step 5: Frames

Draw two or three bold frames and one quiet frame. A frame is recomposed for 1080 × 1350 from the elements of the brand. It is not a page or a screen made smaller: a letterhead, a menu bar or a footer with an address has no place in it.

- **The device carries it.** Someone who knows the brand should recognise the frame with the logo covered.
- **The bold frames are real alternatives.** They differ in arrangement, use of space and use of the device, not in shades. All of them follow the form rules.
- **The quiet frame** belongs visibly to the same family but gives way to the content.
- **Room:** the centre gets at least about 840 × 560 px. The title gets room for three lines in the middle size and holds the longest usual word of the language in the smallest. `titleSteps` run from about 90 to 60 px for bold and from about 72 to 52 for quiet frames.
- **Fixed places:** page number and source line stand quietly at the bottom, the logo always at the same spot, all at least `margin` from the edge.

Then make the frames visible with real content. Ask for a topic the user would post about, or take one from their material. In `<kit>/drafts/`, create one piece per frame with the same topic, the same title and a simple real drawing (see `building-blocks.md`), so that only the frame differs. The format of a piece:

```json
{
  "schema": 1,
  "form": "image",
  "language": "<code>",
  "composition": "sample",
  "pages": [
    {
      "frame": "<id>",
      "kicker": "…",
      "title": "…",
      "source": "…",
      "alt": "…",
      "centre": "centre.html"
    }
  ]
}
```

Run `validate`, then `render` for every draft. Numbers in a draft need a `plan.md` with a `## Facts` table, so do without numbers. Repair what blocks. Open every preview, full size and phone size: Is it recognisable? Does the title have weight? Is the centre large enough? Does anything look cramped or accidental? Improve before you show anything.

Put the previews next to each other with `side-by-side`, name the file with its complete path, and describe each frame in one sentence by what it does differently. Recommend one with a reason and ask which bold frame to keep; more than one is fine. Ask what should change, repair, and show again until it fits.

Without posts, skip this step: the kit then has no `frames` and no `margin`.

## Step 6: Look of graphics

Only when the kit is for graphics. Settle these points; take from the material what it answers, and ask for the rest in words a user understands:

- **Where graphics appear.** "On your website in the article column, which is 720 pixels wide" or "across an A4 page, 165 mm". Every such place is one placement: `kind`, `shownAt` and the smallest type readers get there (13 px on a website and 7 pt in a document if no rule says otherwise). `width` is the width of the drawings in their own units; 1200 suits most places. Two places with nearly the same width are one placement.
- **Title in the graphic or in the caption.** Recommend the caption for articles and documents, because it can be searched, read aloud and translated. Recommend the title inside when graphics are passed on alone. Then draw a small header.
- **Form:** corner radii, connectors right-angled or free, distance from the edge, ground color. The ground is what the graphic stands on in the page, mostly white.

Then show it on real content, in `<kit>/drafts/`:

- **The project already has graphics:** redraw one with the new kit, with the same content, as an SVG by `svg-format.md`. Put the original and the new one next to each other with `side-by-side` and say what is different and why. An SVG shown this way cannot load its font, so take a PNG of the original if the project has one, and otherwise mention it.
- **There are none:** take a passage of the user's own texts that deserves a graphic, or ask for a topic. Draw two real variants that differ in weight, use of areas and lines, and arrangement, not in shades. Show them next to each other, recommend one with a reason and ask.

Run `graphic` on the drafts, with `--text <file>` when the numbers come from a text. Repair what blocks, open every preview in full and in phone size, and improve before you show anything. With several color worlds, show the chosen look once in each. Ask what should change, and show again until it fits. Write what was decided as form rules into `kit.md`, so that the next graphic is drawn the same way: weight of lines, size of type, use of areas, what the accent does.

## Step 7: Templates for documents

Only when the kit is for documents. **Ask which documents the project really makes**, and look for them: stylesheets for print, Word and layout files, finished PDFs. Offer no list of types. Each kind that stays the same from one text to the next becomes a template with a name the user would use. Begin with the one they need most, and finish it before the next.

Rules that wait for documents in `import.md` come first. Each gets its place in the kit now, and its row is corrected.

**The project has a template or finished documents:**

1. Open every page of a finished document (`pages <file.pdf>`). For a Word or layout file without a PDF, ask for an export.
2. Write down what makes it up: paper, margins, columns, head and foot of the page, opening, contents, the look of headings, tables and figures, and each special part with what it is used for. A special part becomes a block, named by its purpose. What changes from document to document becomes a setting. What is always the same belongs into the HTML part or the stylesheet.
3. Write the template by `document-format.md`. Write it new from what you see. A stylesheet made for another tool rarely fits and brings its workarounds along.
4. Take a real text of the project, copy it to `<kit>/drafts/`, and build it with `document`. Put the pages next to those of the original with `side-by-side`, page by page, and repair the differences. Differences you keep on purpose, for example because the original could not be read or printed well, you name with the reason.

**Nothing exists:** take a real text of the user and design the opening and one inner page in two variants. They differ in arrangement, use of space and use of the recognisable device, not in shades. Show them with `side-by-side`, recommend one with a reason and ask.

**A document is not a post.** It is read for longer, printed in black and white and passed on. Running text needs calm lines of 60 to 80 characters, and color belongs to few places.

For each template settle in words a user understands: which settings a text must bring, which blocks there are and what each is for (this goes into `kit.md`, because skills choose blocks by it), whether contents appear by themselves, how long such a document usually is, and what happens to the earlier PDF when the text changes: "replace" or "keep versions" (preference "Earlier PDFs", noted per template). For places with pictures: the folders, a neutral picture for when nothing fits, and whether certain pictures need a note, for example that they were made with AI. If the kit has graphics, `figures` names their placement in this template; add one if none fits.

**Try it before it counts as finished,** with drafts beside the real text:

- a title of two words, and the longest title that occurs in the project
- a text without a single graphic or block, and one with every block
- a table with seven columns, and one that runs over a page
- a picture in portrait format
- every color world and every language it is meant for

Repair what blocks, open every page, and answer the questions of "Looking at the pages" in `document-layout.md`. A template that only fits its sample is not finished.

**Texts that were written for another tool** contain its settings and instructions. Offer once to rewrite them. Only after a yes: show the changes for one file first, then use small edits that touch nothing but settings and instructions, and check with `git diff` that no word of the text has changed. Notes for authors that have no new place, such as the purpose of a graphic, stay beside it as an ordinary HTML comment. Old PDFs are replaced after one common confirmation.

## Step 8: Preferences

Ask for the preferences from `kit-format.md` that are still open, one at a time, each with its default, and only those for the parts the kit has. Account (personal profile or company page) has no default and is needed for posts only. If the user says "take the defaults", ask only for the account.

## Step 9: Finish

1. Remove the frames that were not chosen from `kit.json` and `frames/`. Move what stays as a sample first (point 2), then delete `<kit>/drafts/`. Delete only what this run created. Use `rm -r <folder>` as a command of its own.
2. Create the samples, which later show whether an update shifted the look: for each frame that stays `samples/<frame id>/` with `piece.json` and `centre.html`, a title over two lines, a source line and a drawing with text, an icon and a line; for graphics `samples/graphic-<name>/graphic.svg`, the chosen draft of step 6, one per color world; for each template `samples/<template>/document.md`, a short invented text with every setting (of a group in `oneOf` only one; try the others in drafts), every block, a table and a figure, whose pictures are named relative to this folder. Run `samples --approve` and look at the images it stores.
3. Run `validate` once more, and check `import.md` against the finished kit. No row may still say `question`.
4. **Register** `kit.md` in the project's `CLAUDE.md` under `## Context files`. Keep the columns of an existing table; a new one has Label, File and Summary. The Summary has to contain the words "design kit", for example: "Design kit: colors, type, form rules and preferences for all visuals, posts, graphics in texts and PDF documents". Show the line before you write it.
5. **Offer** one more line for `CLAUDE.md`, and write it only after a yes: "After finishing a long text (article, whitepaper, guide), run `/cc-visuals:text-graphics` on it." Without it, graphics are made on request only.
6. Deliver: where the kit is, what it holds, what is still open, what is waiting in `import.md`, and the next step: `/cc-visuals:social-post <topic>`, `/cc-visuals:text-graphics <text>` or `/cc-visuals:pdf-document <text>`.
7. Feedback and learnings by the contract, with the tag `[cc-visuals:visuals-onboarding]`.

## Changing a kit

Find out what the user wants to change and do only the steps this needs: a preference is one line, a new frame is step 5 for this frame, a new template step 7 for this template, a new color is step 4 and a look at the samples.

**Adding a missing part** (documents to a kit for posts and graphics, or any other): do step 2 only for what the new part needs, then step 4 for the new fields, step 5, 6 or 7, the open preferences, and step 9. Everything else in the kit stays as it is, also where you would do it differently today. If the project has written rules and the kit has no `import.md`, offer to write one, because a kit for posts alone has left rules aside.

- Read the files as they are now. The user may have edited them, and their version is right.
- Show every change as before and after, and write only after an OK. Use small edits: parts you don't change stay as they are, letter by letter.
- Raise `version` in `kit.json` when the look changes.
- When frames, templates, form rules, colors or fonts changed, run `samples --compare`, show what moved, and run `samples --approve` after the OK.
