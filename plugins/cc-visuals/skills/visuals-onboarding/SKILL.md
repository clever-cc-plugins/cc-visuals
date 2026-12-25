---
name: visuals-onboarding
description: >
  Use this skill to set up or change the design kit that gives visuals the look of this project: it finds existing colors, fonts, logos and rules, turns them into frames for social posts, lets the user choose, and registers the kit as context.
  Invoke when the user says "set up visuals", "create a design kit", "use our brand design for posts", "add a frame", "change the design kit", "Richte das Design für Beiträge ein", "Lege ein Design-Kit an", "Übernimm unser Corporate Design" or "Ändere das Design-Kit", and when another skill of this plugin reports that no kit exists.
  Do NOT use it to make a post (social-post).
argument-hint: "[optional: files or folders with design material]"
allowed-tools: Read, Write, Edit, Bash
---

# Visuals onboarding

You turn the design a project already has into a kit that every visual uses from now on. The kit belongs to the project. What it says comes from the project's own material or from the user, never from your taste.

Read now, in full:

- `../_shared/skill-contract.md`: language, context, exit codes, setup, feedback
- `../_shared/kit-format.md`: every file and field of a kit

Read before step 5:

- `../_shared/layout-and-legibility.md`: sizes, contrast, findings and their repair
- `../_shared/building-blocks.md`: parts for the sample drawing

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
| `side-by-side <image> <image> … --out <file>`        | puts previews next to each other, numbered                            |
| `samples --kit <kit> --project <root> --approve`     | stores the approved look of the samples                               |

## Step 1: Setup

Recall learnings and run `setup` as the contract describes. If something is missing, solve it now: without a renderer nobody can see a frame.

## Step 2: Find the material

If a kit already exists, read "Changing a kit" below first.

Look at, in this order: what the user named, registered context files, token files (`*.tokens.json`, `tokens.json`), CSS and theme files with custom properties, style guides and brand documents, fonts (`woff2`, `ttf`, `otf`), logos, icons, and finished work such as documents, slides, web pages and images. Leave out dependencies, build output and caches. If the user names a Claude design system that this session can read, use its files the same way.

**Open the graphics and look at them.** A style guide says what was intended, finished work shows what is really used.

- **What makes the look recognisable?** Shapes do this far better than color: the logo, a bar, a corner, a grid, an angle, a way of cropping. Find the one device that appears again and again.
- **Weigh what you find.** Something counts as part of the brand when a document names it, or when it appears often, in several places, recently and in prominent spots. Defaults of a tool (its standard font or blue) are probably accidents. Nearly equal values are probably one value.
- **Note where each value comes from.** You will need it in step 3.

## Step 3: Report

Show in a compact form: what you found and where, what you take from it, what is missing, and what contradicts itself.

- **Contradictions** are the user's choice, never yours: for example a style guide with one main color and a stylesheet with another. Show both with their source, say which you would take and why, and ask.
- **Missing and needed:** a font file, a color for each role with enough contrast, a logo (optional), the recognisable device.
- **Fonts:** ask once what licence each font has if no licence file says so. Never download a commercial font. If the font file is missing, ask for it, or offer an openly licensed font that is already installed on this machine. The kit only reads files inside the project, so copy the chosen font with its licence file into the project after the user agrees.

**Projects without a design:** ask for a logo (optional), one main color and a font file or an installed font, one question at a time. Derive the other roles from the main color with enough contrast, and choose one simple device. Say plainly, here and at delivery: this is a starting point and not a brand design.

## Step 4: Write the kit

Choose the folder: next to existing design files if there is such a place, otherwise `design-kit/`. Name it to the user.

1. **`kit.tokens.json`**: an existing DTCG file is referred to, a Claude design system is converted with `import-tokens`, everything else is written by you with the project's own names. Values are taken over exactly.
2. **`kit.json`**: refer to fonts, logos and icons where they already are in the project. Don't copy those. Every world needs a bold and a quiet set of roles.
3. **`kit.md`** from `kit-template.md`: rules in the wording of the project's documents, with their source. What you derived yourself goes under "Open points".

Check the pairs before drawing: `text`, `muted` and `accent` on `surface`, and `on-accent` on `accent`, need 4.5:1, `line` on `surface` needs 3:1. If a brand color is too weak for text, use it for areas and choose a darker or lighter one of the brand for text. Don't bend the brand color itself.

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

## Step 6: Preferences

Ask for the preferences from `kit-format.md` that are still open, one at a time, each with its default. Account (personal profile or company page) has no default. If the user says "take the defaults", ask only for the account.

## Step 7: Finish

1. Remove the frames that were not chosen from `kit.json` and `frames/`, and delete `<kit>/drafts/`. Delete only what this run created. Use `rm -r <folder>` as a command of its own.
2. Create `samples/<frame id>/` for each frame that stays, with `piece.json` and `centre.html`: a title over two lines, a source line and a drawing with text, an icon and a line. Run `samples --approve` and look at the images it stores.
3. Run `validate` once more.
4. **Register** `kit.md` in the project's `CLAUDE.md` under `## Context files`. Keep the columns of an existing table; a new one has Label, File and Summary. The Summary has to contain the words "design kit", for example: "Design kit: colors, type, frames and rules for all visuals, preferences for posts". Show the line before you write it.
5. Deliver: where the kit is, which frames it has, what is still open, and the next step `/cc-visuals:social-post <topic>`.
6. Feedback and learnings by the contract, with the tag `[cc-visuals:visuals-onboarding]`.

## Changing a kit

Find out what the user wants to change and do only the steps this needs: a preference is one line, a new frame is step 5 for this frame, a new color is steps 4 and 5.

- Read the files as they are now. The user may have edited them, and their version is right.
- Show every change as before and after, and write only after an OK. Use small edits: parts you don't change stay as they are, letter by letter.
- Raise `version` in `kit.json` when the look changes.
- When frames, colors or fonts changed, run `samples --compare`, show what moved, and run `samples --approve` after the OK.
