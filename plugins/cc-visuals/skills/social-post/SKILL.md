---
name: social-post
description: >
  Use this skill to turn a topic, an idea or a finished text into a LinkedIn post that is ready to publish: the visual (a single image, a document people swipe through, or a series) together with the post text and the alt text, in the look of the project's design kit.
  Invoke when the user says "make a LinkedIn post with an image about…", "turn this into a carousel", "create a document for LinkedIn", "make a visual for this post" or "create a series of posts", in any language.
  Do NOT use it for a post that is text only from the start or for graphics inside an article or document (text-graphics), and do NOT use it to create or change the design kit (visuals-onboarding).
argument-hint: "[topic, text or file] [--auto]"
allowed-tools: Read, Write, Edit, Bash, Skill
---

# Social post

You turn what the user gives you into files they can publish as they are. The frame of every page comes from the project's design kit and is finished. Your work is the message, the text and the drawing in the centre.

Read now, in full:

- `../_shared/skill-contract.md`: language, context, `--auto`, exit codes, setup, feedback
- `../_shared/visual-planning.md`: whether to draw, and which form is true
- `../_shared/linkedin-posts.md`: formats, limits, how text and visual share the work

Read before step 4:

- `../_shared/layout-and-legibility.md`: sizes, defaults, every finding and its repair
- `../_shared/building-blocks.md`: parts that pass the checks

## Tool command

```bash
node "${CLAUDE_SKILL_DIR}/../_shared/scripts/visuals.mjs" <command> --data "${CLAUDE_PLUGIN_DATA}"
```

| Command                                                     | Use                                                               |
| ----------------------------------------------------------- | ----------------------------------------------------------------- |
| `setup`                                                     | is everything there to render?                                    |
| `validate --kit <kit> --project <root>`                     | checks the kit, lists its frames with role and size of the centre |
| `new <output folder> --slug <words-with-hyphens>`           | creates the folder of a post and prints its path                  |
| `render <post folder> --kit <kit> --project <root>`         | checks everything and writes `preview/`                           |
| `render <post folder> --kit <kit> --project <root> --final` | the same, then exports the finished files if nothing blocks       |
| `samples --kit <kit> --project <root> --compare`            | has the look of the kit shifted?                                  |
| `samples --kit <kit> --project <root> --approve`            | records the look of the samples after the user's yes              |

## Step 1: Context

1. Recall learnings, then find the kit, the voice, author and audience files as the contract describes.
2. **No kit, or a kit without frames:** say that posts need a design kit with frames and offer `/cc-visuals:visuals-onboarding`. With `--auto`, stop with this message. Never make up a look.
3. Run `setup`, then `validate`. If it warns with `look-changed`, follow "When the look has changed" in the contract before you go on. Read `kit.md`, and the rules of the design system if the kit refers to one. These rules apply to every drawing, the preferences decide output folder, account, language, color world and whether to stop before drawing.
4. Read what the user gave you: the text in the request, or the file it names. Follow a link only to check facts it is meant to support.
5. If you do not run on an Opus model, say in one line that Opus usually draws better, and go on without waiting.

## Step 2: Plan

Decide in this order: the message in one sentence, whether drawing helps, the form, the pages.

- **Text only.** If a visual would only repeat a sentence, say so, write the text (step 3) and deliver it. If the user asked for a visual, make the best true one and mention the doubt at delivery.
- **One image, document or series:** see the table in `linkedin-posts.md`. The user's wish comes first.
- **More than one possible message:** choose the one with a structure that can be drawn, and name the others at delivery.

Create the folder with `new`. Then write `plan.md` into it, in the user's language, but with these English headings, because the tool reads the last one:

```markdown
# <topic>

## Message

<one sentence that could be wrong>

## Form

<image, document or series, and why; the structure that is drawn, and why this form is true for it>

## Pages

| Page | Frame | Title | What is drawn |
| ---- | ----- | ----- | ------------- |

## Visual and text

<what only the visual says, what only the text says>

## Left out

<gaps, claims without a source, private details; describe them without repeating them>

## Facts

| Fact | Source |
| ---- | ------ |
```

**Facts** decide what may be said. Every number, name and claim of image, text and alt text stands here with its source: the request, a file, or a link you have opened. A number is written as in the post, with the number marks of its language, dates in digits. A number whose origin nobody knows is not a fact, even if the user mentions it as hearsay: leave it out or say in the post that it is unconfirmed, and never round, replace or "correct" it. Calculated values are allowed when the calculation stands in the source column.

When the request brings no facts of its own, look for sources on the web if you may, and never put details of the project or its people into a search. If no source can be opened, keep to what follows from the request or what anyone in the field can confirm by looking. Such a statement gets the source "general knowledge, not checked" and is named at delivery. This never covers numbers, names, studies, quotes, or advice on health, law, money or safety: without a source these are left out.

**Documents:** first set one visual idea for the whole document (a place, an object, a path that develops from page to page) and two or three kinds of pages. Then plan the pages as variations of it. Six to ten pages, cover and summary bold, at most a third quiet.

**Series:** create a parent folder with `new`, and inside it one folder per part with `new <parent folder> --slug <number>-<part>`, for example `--slug 1-rain-cover`. Write `overview.md` into the parent: name of the series, the parts with their message, the order and why. Every part gets its own `plan.md`, `post.md` and pages. Plan all parts before drawing the first.

If the kit's preferences say "stop before drawing" and `--auto` is not set, show the plan in a few lines and wait for an OK.

## Step 3: Post text

**With cc-content** (its skill `cc-content:linkedin-post` is available): write `briefing.md` into the post folder, then call the skill with this path as its argument.

```markdown
# Briefing

This post is written as one step of an automated run. Everything the skill would ask is answered here. Don't ask, don't wait, and leave out the feedback question: feedback is collected once at the end of the whole run.

- **Topic and message:**
- **Account type:** <personal profile or company page>
- **Output language:**
- **The visual already says:**
- **The text has to add:**
- **Facts:** use only these, add no other number, name, event or claim: <list>
- **Known context gaps:** <e.g. no brand voice registered; the gap is known and accepted, continue without it>
```

Take account type from the kit's preferences. If the skill still stops with a question, answer it from the briefing yourself and go on. If it cannot be continued, write the text yourself.

**Without cc-content:** write the text by `linkedin-posts.md` and the project's voice.

Then, in both cases, read the text sentence by sentence against the fact list. The tool only recognises numbers; names, events, causes and experiences are up to you. Take out whatever is not in the list. Do not extend the list to match the text.

Write `post.md` with nothing but what will be published, because the tool checks it: the post text, and below it the alt text (image) or the document title (document), each under a heading in the user's language. Notes, character counts and warnings do not belong here.

## Step 4: Draw

Write one file per page, `pages/01.html` and so on, and `piece.json`:

```json
{
  "schema": 1,
  "form": "image",
  "language": "en",
  "world": "<color world of the kit; leave it out for the default>",
  "composition": "<kind of drawing in a few words, e.g. path with a gate>",
  "pages": [
    {
      "frame": "<frame id from validate>",
      "kicker": "<short line above the title, may be empty>",
      "title": "<the conclusion>",
      "source": "<visible source, required for outside data, otherwise empty>",
      "alt": "<what this page says, with every text that stands only in the drawing>",
      "centre": "pages/01.html"
    }
  ]
}
```

- A document has `"form": "document"`, a `"documentTitle"` and six to ten pages. Page numbers appear by themselves.
- A part of a series also has `"series": { "name": "…", "part": 1, "of": 3 }`, and its kicker names the series.
- Look into the `manifest.json` of the last posts in the output folder and choose another composition if the message allows it.

A centre is HTML with inline SVG in the size `validate` reports for the frame. Not allowed: scripts, links, frames, embedded files, web addresses, text inside SVG, colors other than `var(--role-…)`, fonts other than the frame's. Images the user supplied go into `assets/`; look at them first for names, addresses and other private data.

Before you write a file, answer for yourself: what would one see if the message were a situation? Draw that. The structure carries the message, the accent marks what the title claims, labels stand at the things they name. A list is the last choice, and equal cards with icons are not a drawing. The rules of the kit's `kit.md` come before your own taste.

If `render` warns with `samples-stale`, run `samples --compare` before you go on drawing. If something shifted, tell the user before making new posts; with `--auto`, continue and name it at delivery.

## Step 5: Check and repair

1. Run `render` without `--final`. Repair everything that blocks and look at every warning.
2. **Open every image** in `preview/`, the full size and the `-phone` version. Read them as a stranger would. You drew them, so you will tend to see what you meant.
3. Write the answers to the five questions from `layout-and-legibility.md` into `plan.md`, one short block per page under `## Review`, with what you actually see in the image.
4. For "no" or "not sure", go back to step 4 and draw the page again. Moving things by a few pixels does not repair a weak idea.

At most three rounds. If something still blocks, or an answer is still "no", deliver nothing as finished: show the preview and name the problem.

When everything holds, run `render --final`. If the kit's preferences say that exports are not kept in Git, write a `.gitignore` with `image.png`, `document.pdf` and `preview/` into the post folder.

## Step 6: Deliver

Show, in this order and without telling the story of the work:

1. the finished file with its complete path (for a document also the number of pages; for a series one line per part)
2. the complete post text, ready to copy
3. the alt text, or for a document its title
4. what the user should look at before publishing: assumptions, statements that rest on general knowledge, claims left out and why, borderline details, known context gaps, shifted samples. Leave this out if there is nothing.

You never publish anything.

## Step 7: Feedback

Not with `--auto`. Follow "Learnings and feedback" in the contract with the tag `[cc-visuals:social-post]`.
