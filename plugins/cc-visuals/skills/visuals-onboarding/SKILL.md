---
name: visuals-onboarding
description: >
  Use this skill to set up or change the design kit, which gives posts, graphics in texts and PDF documents the look of this project. It takes the look from the project's design system or from existing rules, colors, fonts and logos, and adds missing parts to a kit.
  Invoke when the user says "set up visuals", "create a design kit", "derive the kit from our design system", "use our brand design for posts", "prepare the kit for graphics in articles", "make a template for our reports", "add a frame", "change the design kit" or, where there is a kit but no design system, "change our brand color", in any language, and when another skill of this plugin misses a kit or a part of it.
  Do NOT use it to create or change a design system, a new corporate design, a personal look or a website design, or to take over a brand manual or design tokens completely (design-system), or to make a post (social-post), a graphic for a text (text-graphics) or a PDF from a text (pdf-document).
argument-hint: "[optional: files or folders with design material, or the design-system.json of a design system]"
allowed-tools: Read, Write, Edit, Bash, Skill
---

# Visuals onboarding

You turn the design a project already has into a kit that every visual uses from now on. The kit belongs to the project. What it says comes from the project's design system, its other material or the user, never from your taste.

Read now, in full:

- `../_shared/skill-contract.md`: language, context, exit codes, setup, feedback
- `../_shared/kit-format.md`: every file and field of a kit

Read when you get there:

- when step 2 finds a kit: `references/changing.md`
- when step 2 finds a design system: `references/from-system.md`, and `../_shared/design-system-format.md`
- when step 2 finds written rules: `references/written-rules.md`
- before step 5: `../_shared/layout-and-legibility.md` (sizes, contrast, findings and their repair) and `../_shared/building-blocks.md` (parts for the sample drawing)
- before step 6: `references/graphics.md`, `../_shared/svg-format.md` (how a graphic is written) and `../_shared/graphics-in-text.md` (forms, title and caption)
- before step 7: `references/templates.md`, `../_shared/document-format.md` (how a template is built, what the tool reports) and `../_shared/document-layout.md` (looking at pages)

A look is the user's decision, so `--auto` does not exist here. If it is given, or if nobody can answer, do steps 1 to 3 and stop with the report. With a design system the report is the proposal of `references/from-system.md`.

**If the skill `design-system` called this one,** remember from where:

- from its step 7, with the path of the system: when the kit is made or switched over, go back to its step 8. Leave out the feedback here, because it asks once for everything.
- because the user wants only a kit from a manual, or a change in a project with only a kit: there is no design system to go back to, so don't offer one again. The run ends here, with step 9 as usual.

**Questions:** one at a time, each with a recommended answer and the reason in half a sentence. Ask only what the material does not answer.

## Tool command

```bash
node "${CLAUDE_SKILL_DIR}/../_shared/scripts/visuals.mjs" <command> --data "${CLAUDE_PLUGIN_DATA}"
```

| Command                                                    | Use                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `setup`                                                    | is everything there to render?                                           |
| `import-tokens <tokens.json> --out <file>`                 | converts the token file of a Claude design system                        |
| `validate --kit <kit> --project <root>`                    | checks the kit, reports the size of each centre                          |
| `validate --system <index> --project <root>`               | checks a design system                                                   |
| `render <piece folder> --kit <kit> --project <root>`       | checks a piece and writes `preview/01.png` and `preview/01-phone.png`    |
| `graphic <file.svg> … --kit <kit> --project <root>`        | sets and checks graphics and writes `preview/` next to them              |
| `setup --documents`                                        | is everything there to make PDFs?                                        |
| `document <text.md> … --kit <kit> --project <root>`        | builds a text with a template, checks it and makes page images           |
| `pages <file.pdf> [--text]`                                | makes page images of an existing PDF, with the text of each page         |
| `font "<family>" --look`, `font "<family>" --out <folder>` | looks up an open font, fetches it; uses the network, so only after a yes |
| `side-by-side <image> <image> … --out <file>`              | puts previews next to each other, numbered                               |
| `samples --kit <kit> --project <root> --approve`           | stores the approved look of the samples                                  |
| `samples --kit <kit> --project <root> --compare`           | shows what has changed since                                             |

## Step 1: Setup

Recall learnings and run `setup` as the contract describes. If something is missing, solve it now: without a renderer nobody can see a frame.

Then settle what the kit is for, because this decides which steps follow: **posts** (step 5), **graphics in texts** (step 6), **PDF documents** (step 7), or several of them. The other steps are for all. Often the request says it. Otherwise ask, and recommend what the project publishes. Any other part can be added at any time. For documents, run `setup --documents` as well.

## Step 2: Find the material

**Look for three things before you decide anything:**

- **a kit:** a registered `kit.md`, or a `kit.json` in the project
- **a finished design system:** the path of a `design-system.json` in the arguments; otherwise a registered file whose Summary says "design system" with a `design-system.json` in its folder; otherwise a `design-system.json` elsewhere, outside `drafts/`, dependencies and build output
- **an unfinished design system:** a `drafts/basis.md`, usually in `design-system/`, with or without a `design-system.json` beside `drafts/`, but without a `drafts/change.md`: that is a change to a finished system. If the skill `design-system` passed the path, the system counts as finished. A `drafts/audit.md` that begins with **draft** marks an unfinished one too, whatever its folder is called.

**Then take the first that fits:**

1. **There is a kit:** follow `references/changing.md` and do only the steps it names.
2. **The design system is unfinished:** say so, and recommend finishing it with `/cc-visuals:design-system`, or with `/cc-visuals:design-system-audit` if there is a `drafts/audit.md`, before a kit is made from it. After a no go on with point 4.
3. **There is a finished design system:** follow `references/from-system.md` instead of steps 2 to 4, and go on with step 5.
4. **Otherwise** collect what is there, as the rest of this step says. A registered design system without a `design-system.json` is a document and counts as material.

Look at, in this order: what the user named, registered context files, token files (`*.tokens.json`, `tokens.json`), CSS and theme files with custom properties, style guides and brand documents, fonts (`woff2`, `ttf`, `otf`), logos, icons, and finished work such as documents, slides, web pages and images. Leave out dependencies, build output and caches. If the user names a Claude design system that this session can read, use its files the same way.

**When the project has written rules** (a design system without an index, a brand guide, a corporate design manual, more than about ten statements), offer once to take them over completely with `/cc-visuals:design-system`, and recommend it if the look is also for websites or other people: the kit is then derived from the result. After a yes call that skill and stop here. If the user wants only the kit, take the rules over one by one by `references/written-rules.md`, because leaving something out is the likeliest mistake.

**Open the graphics and look at them.** A style guide says what was intended, finished work shows what is really used.

- **What makes the look recognisable?** Shapes do this far better than color: the logo, a bar, a corner, a grid, an angle, a way of cropping. Find the one device that appears again and again.
- **Weigh what you find.** Something counts as part of the brand when a document names it, or when it appears often, in several places, recently and in prominent spots. Defaults of a tool (its standard font or blue) are probably accidents. Nearly equal values are probably one value.
- **Note where each value comes from.** You will need it in step 3.

## Step 3: Report

Show in a compact form: what you found and where, what you take from it, what is missing, and what contradicts itself. With an `import.md`, name its path, the number of statements per place, every row that is not taken over with its reason, and what is waiting for what.

- **Contradictions** are the user's choice, never yours: for example a style guide with one main color and a stylesheet with another. Show both with their source, say which you would take and why, and ask.
- **Missing and needed:** a font file, a color for each role with enough contrast, a logo (optional), the recognisable device.
- **Fonts:** ask once what licence each font has if no licence file says so. Never download a commercial font. If the font file is missing, ask for it, or offer an openly licensed font: one that is already installed on this machine, or one from the public Google Fonts repository. The kit only reads files inside the project. After the user agrees, copy an installed font with its licence file into the project. Fetch the other with the tool: after a yes to looking it up and fetching it, run `font "<family>" --look`, tell licence and size, then `font "<family>" --out <folder in the project>`, which brings the licence along. Never fetch a font another way; "Fetching a font" in `../_shared/web-pages.md` says what to do if it fails.

**Projects without a design:** if the kit is for more than posts (graphics, documents, or a website beside them), or if there is no color, font or logo at all to start from, offer once to work out a look of their own first, with `/cc-visuals:design-system`: it asks who they are, shows whole directions to choose from, and the kit is then derived from the result. After a yes call that skill and stop here; it comes back to this one when the look is approved. After a no, or if neither holds, ask for a logo (optional), one main color and a font file or an installed font, one question at a time. Derive the other roles from the main color with enough contrast, and choose one simple device. Say plainly, here and at delivery: this is a starting point and not a brand design.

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

Only when the kit is for graphics. Follow `references/graphics.md`.

## Step 7: Templates for documents

Only when the kit is for documents. Follow `references/templates.md`, one template at a time.

## Step 8: Preferences

Ask for the preferences from `kit-format.md` that are still open, one at a time, each with its default, and only those for the parts the kit has. Account (personal profile or company page) has no default and is needed for posts only. If the user says "take the defaults", ask only for the account.

## Step 9: Finish

1. Remove the frames that were not chosen from `kit.json` and `frames/`. Move what stays as a sample first (point 2), then delete `<kit>/drafts/`. Delete only what this run created. Use `rm -r <folder>` as a command of its own.
2. Create the samples, which later show whether an update shifted the look: for each frame that stays `samples/<frame id>/` with `piece.json` and `centre.html`, a title over two lines, a source line and a drawing with text, an icon and a line; for graphics `samples/graphic-<name>/graphic.svg`, the chosen draft of step 6, one per color world; for each template `samples/<template>/document.md`, a short invented text with every setting (of a group in `oneOf` only one; try the others in drafts), every block, a table and a figure, whose pictures are named relative to this folder. Run `samples --approve` and look at the images it stores.
3. Run `validate` once more, and check `import.md` against the finished kit. No row may still say `question`.
4. **Register** `kit.md` in the project's `CLAUDE.md` under `## Context files`. Keep the columns of an existing table; a new one has Label, File and Summary. The Summary has to contain the words "design kit", for example: "Design kit: colors, type, form rules and preferences for all visuals, posts, graphics in texts and PDF documents". It must not contain "design system", because skills find the system by those words. Show the line before you write it.
5. **Offer** one more line for `CLAUDE.md`, and write it only after a yes: "After finishing a long text (article, whitepaper, guide), run `/cc-visuals:text-graphics` on it." Without it, graphics are made on request only.
6. Deliver: where the kit is, what it holds, what is still open, what is waiting in `import.md`, and the next step: `/cc-visuals:social-post <topic>`, `/cc-visuals:text-graphics <text>` or `/cc-visuals:pdf-document <text>`. With a design system add that a change there reaches this kit at once, and that the next piece then shows what has changed and asks.
7. Feedback and learnings by the contract, with the tag `[cc-visuals:visuals-onboarding]`. Not if you go back to step 8 of `design-system`.
