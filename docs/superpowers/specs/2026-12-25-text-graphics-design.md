# cc-visuals stage 2: vector graphics for running text, and taking over a design system

Date: 2026-12-25. Status: approved by the owner on 2026-12-25. Inputs: `docs/skill-ideas.md`, the design and code of stage 1, a private inventory of two existing visual setups, and a throwaway test of two ways to make a standalone SVG.

Markers: **(owner)** = decided by the owner; **(call)** = decided by the designer, open to the owner's veto; **(builder)** = left to whoever builds it.

## 1. Intent

Longer texts such as reports, articles, whitepapers and study material turn into walls of text. The user points to such a text, and gets the graphics that make it easier to understand, drawn in the look of the project, placed in the text and ready to use in a PDF or on a website. A graphic is a real vector file that stays editable.

The second half of the stage is the ground this stands on: a project that already has a mature design system must be able to bring it into the kit without losing rules on the way. Later stages (documents, print, images) build on both halves.

## 2. Goals, non-goals, anti-goals

**Goals**

- Every visual that needs no pixels, not only diagrams **(owner)**: flows, timelines, comparisons, charts, number tiles, step cards, schematic drawings, plans to scale, notations such as UML, sketches of interfaces.
- One SVG file per graphic, which is source and result at once **(owner)**. If the user edits it in Affinity, Illustrator or Inkscape, their version counts.
- Automatic from the text to finished graphics in the text, unless the preferences ask for a stop.
- PNG for websites **(owner)**, the SVG itself for PDFs, a vector PDF for passing on. The place where a graphic appears decides which file the user is handed.
- An onboarding that takes over an existing design system and accounts for every rule it found.
- Kits made with v0.1.0 stay valid without a change.

**Non-goals**

- Setting whole documents, print values, page formats (stages 3 and 4). Their rules are listed during the take-over, but get no place in the kit yet, because nothing would use or check them. **(owner)**
- Photos, generated images and text over images (stage 5), slides (stage 6), animation (stage 7).
- Creating a design system from nothing (stage 2b).
- An SVG whose letters are turned into paths. The vector PDF carries its fonts and serves the same purpose. **(call)**
- Interactive or responsive charts for websites.

**Anti-goals: failure even if it technically works**

- Graphics that repeat the text, or that exist only because a text "needs pictures". "No graphic" is a full result.
- Boxes with arrows for everything.
- A manual edit by the user that is lost in the next run.
- A label or bar that says something the text does not say.
- A take-over that silently drops rules.

## 3. Constraints

- All constraints of stage 1 stay: nothing project-specific in the plugin, no default look, no required sibling plugin, any language and writing direction, rendering offline, no `curl` or `wget`, written from scratch.
- No new dependency for the user. Python and WeasyPrint arrive with stage 3.
- Posts keep their canvas, their frames and their rule that text belongs in HTML.
- An SVG used as an image on a website cannot use the project's font unless the visitor has it installed. In the test, the browser fell back to another typeface. This is why the website gets a PNG.
- Known limits of WeasyPrint 70 with SVG, found in a project that uses it: it drops text after a nested `tspan`, picks a system font instead of the next one in the list for a missing character, and often paints no gradient unless it uses absolute coordinates. Graphics avoid all three. Two more were found while planning: it draws the parts of a centred or right-aligned line over each other when the line mixes fonts or weights, which is solved by giving each part its own start position; and it puts right-to-left lines in the wrong order, for which none of the notations tried helped. Texts in such languages therefore get a PNG in documents too.

## 4. Approaches considered

- **A: SVG placed by hand, the tool only checks.** Least technology, but every line break is a guess and costs repair rounds.
- **B: draw in HTML as for posts, convert to SVG.** Line breaks and building blocks come for free, and the test result matched the original. But there are two files, and an edit in Affinity is lost with the next conversion.
- **C, chosen (owner): SVG with help from the tool.** The drawing is an SVG from the start. A text only names its width, a shape only names its color role. The tool writes line breaks and colors into the same file. In the test, a second run changed nothing, and browser and WeasyPrint showed the same picture with real text and no pixels.

**Is SVG needed when a graphic only goes to a website?** The owner pointed out that it is not: readers there get a PNG, which could come from HTML as in stage 1. That path would draw a little more easily, because boxes grow with their text. It is still not offered as a second path **(call)**: it would need its own source format, checks and samples, someone would have to know before drawing that the graphic will never go into a PDF, and a wrong guess means drawing it again. The SVG is therefore not an extra step on the way to the PNG but simply the format of the drawing. For a website the user is handed the PNG and need not care about the SVG. Graphics with photos or screenshots are the exception; they belong to the browser path of stage 5.

Not yet tested: opening and saving the result in Affinity, Illustrator and Inkscape. This is part of the acceptance.

## 5. Components

| Part                                          | New or changed | Purpose                                                               |
| --------------------------------------------- | -------------- | --------------------------------------------------------------------- |
| `skills/text-graphics/SKILL.md`               | new            | from a text or a request to finished graphics **(call: name)**        |
| `skills/visuals-onboarding/SKILL.md`          | changed        | complete take-over, look of graphics, extending an existing kit       |
| `_shared/graphics-in-text.md`                 | new            | when and where a graphic helps, forms, limits, how it enters the text |
| `_shared/svg-format.md`                       | new            | what a graphic file may contain, attributes the tool understands      |
| `_shared/kit-format.md`, `visual-planning.md` | changed        | new kit fields; forms that posts did not need                         |
| `_shared/scripts/`                            | changed        | command for graphics, icon search, checks for SVG, kit validation     |

## 6. The graphic file

### 6.1 What the tool does in the file

The model writes shapes and texts with coordinates. These attributes ask the tool for help:

| Attribute                             | On                    | The tool writes                                                        |
| ------------------------------------- | --------------------- | ---------------------------------------------------------------------- |
| `data-width`                          | `text`                | one `tspan` per line, broken at this width                             |
| `data-valign`                         | `text`                | the first line's position, so that the block is centred or ends at `y` |
| `data-fill`, `data-stroke`            | shapes, texts, groups | the color of this role or palette entry in `fill` or `stroke`          |
| `data-icon`, with a position and size | `g`                   | the shapes of the kit's icon                                           |

Exact names are **(builder)**. Rules that follow from "one file":

- **Calling the tool twice changes nothing.** What the tool needs for the next run stays in the attributes, for example the anchor position of a text and the kind of a break that was not a space.
- **The visible text is the truth.** There is no second copy of a text in an attribute, because it would overwrite an edit made in another program.
- **Without its attribute an element is left alone.** If a drawing program drops them, the tool still checks the element but no longer moves or colors it.
- A word that is wider than its text block is an error with a clear message. Soft hyphens in the text are used as break points. Scripts without spaces break by the rules of the language.
- A character the main font lacks is set in a fallback font of the kit, as a separate run beside the others, never nested. If no font of the kit has it, the check blocks.
- The file is only replaced when the new version is complete.

### 6.2 What a file may contain

Shapes, paths, text, groups with readable names, gradients with absolute coordinates, a background in the surface role, `title` and `desc` (the alternative text). Colors, fonts and sizes stand in attributes.

Two groups are kept out:

- **Always refused**, because the file could do something or load something: scripts, event handlers, `foreignObject`, entities, linked files and anything from the network.
- **Not used in our own drawings**, because drawing programs or WeasyPrint handle it badly: style blocks and classes, markers, filters, masks, embedded images. Arrowheads are drawn as shapes. Drawing programs may write such things when they save, so a file edited by the user may contain them.

### 6.3 Edits by the user

Their version wins **(owner)**. Two situations have to be kept apart: the model changes a file while it draws, and the user changes a finished file between two uses of the skill.

- **At delivery** the tool records the state of every finished file in `manifest.json` in the graphics folder: a checksum, and per element what the tool wrote.
- **At the start of the next use**, before the model touches anything, a separate step compares the files with that record. Where an element differs in color, wording, line break or position, it was edited: the tool removes its help attribute from this element and keeps it as it is. The comparison is with what the tool wrote then, not with what it would write today, so a changed kit is not mistaken for an edit. The other elements follow the kit as before.
- **While drawing** the attributes always apply, and the model may change them freely.

The skill changes only what the request names in an edited file. Deviations from the kit or from the file format are reported there, not repaired and not blocking, and the export still works. Only active or outside content blocks in every file (6.2). **(call)**

## 7. `text-graphics`

### 7.1 Flow

`--auto` works as in stage 1: no questions, assumptions named at delivery.

1. **Context.** Kit, preferences, learnings, audience. A kit without the part for graphics leads to the short onboarding path in 8.4; with `--auto` the skill stops and says so.
2. **Read the whole text** and find the passages where a drawing explains more than words do. Placement notes that a writing skill left in the text are hints, not orders. For each passage: what the graphic adds, form, place. Passages that were considered and rejected are named in one line each at delivery.
3. **Plan**, in `plan.md` of the graphics folder: message, form, two other forms that were weighed, place, facts that do not come from the text with their source.
4. **Draw** each graphic, run the tool, look at it, repair, at most three rounds.
5. **Look at all graphics of the text together:** same size of type, same meaning of colors, no form twice unless the content asks for it.
6. **Place** them in the text (7.3) and export what the preferences ask for.
7. **Deliver:** files, places, alternative texts, what to verify. Then feedback, as in stage 1.

**A second run on the same text** finds the graphics that are already placed by their file names. It updates them in place instead of inserting them again. When a number, a term or a statement in the text has changed, the graphics concerned are checked and corrected. A new graphic is only added where the request or a new passage asks for it.

Without a text the skill draws a single graphic from a request. The request and named files are then the source, and nothing is placed.

### 7.2 Planning rules

- **The text must work without the graphic.** On a phone a graphic is small, and some readers do not see it at all.
- **No quota.** The preferences can set an upper limit per text. The default is none, with the hint that two graphics rarely belong in one section. **(call)**
- **Limits per graphic (call):** about nine elements and twelve connections, five lanes, six levels, eight bars, one or two accents. More means splitting into overview and detail or leaving out, never smaller type. Plans and notations from a field of study may exceed this when the subject demands it.
- **Same words as the text**, labels instead of sentences.
- **The form decides the proportions.** The placement gives the width, the height is free: a funnel may be tall, a timeline flat.
- **One graphic, several places.** A graphic can be made for more than one placement and is then checked against the strictest. If the type gets too small in one of them, for example across a PDF page, that place gets its own file with a new arrangement, never a stretched copy.
- **Notations** such as UML follow their own rules. The look of the kit gives way where both disagree.
- **Plans to scale** name their scale and take every measure from the source. A missing measure is asked for or shown as open.

### 7.3 In the text

A preference decides how a graphic enters a Markdown text **(call: default is the image)**:

- **image**: a Markdown image with the alternative text, below it the caption. It points to the file for the placement: the PNG for a website, the SVG for a document.
- **note**: a marked block for the person who builds the page, with file, purpose, form and alternative text.

The skill only inserts. It never rewrites the user's sentences; a passage that contradicts a graphic is reported. For texts in other formats it delivers a list of places instead of changing the file.

Title and core statement come from one place, so that graphic, caption and alternative text cannot drift apart. Whether the title stands in the graphic or only in the caption is set in the kit.

### 7.4 Files

A folder next to the text, by default `graphics/`: the SVG files, `plan.md`, `manifest.json`, `preview/` (not in Git). Exports go to `export/`; a preference decides whether they are kept in Git (default: only those a text points to, because the others can be made again at any time). **(call)** File names are lower case with hyphens and come from topic and content, so that they can be uploaded as they are. Each language version is a file of its own.

## 8. Kit and take-over

### 8.1 New fields

All are optional, `schema` stays 1, and a kit without them works for posts as before.

| Field                                     | Holds                                                                                                                       | Why                                                        |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `graphics.placements`                     | where graphics appear: website or document, drawing width, width as shown (for example in px or mm), smallest type as shown | legibility depends on the place, not on the drawing        |
| `graphics.title`                          | `inside` or `caption`; with `inside` a small SVG header with slots for kicker and title                                     | both habits exist                                          |
| `graphics.margin`                         | distance to the edge; may be 0                                                                                              | posts need more than graphics in a column                  |
| `graphics.corners`, `graphics.connectors` | allowed corner radii; connectors right-angled or free                                                                       | form rules that can be measured                            |
| `worlds.<name>.graphic`                   | roles for graphics, as for bold and quiet, plus `field` for soft areas                                                      | graphics mostly stand on white                             |
| `worlds.<name>.use`                       | one sentence: when this world applies                                                                                       | the skill picks the world by topic                         |
| `worlds.<name>.logos`                     | which logo a logo name means in this world                                                                                  | each world can have its own logo, also in frames for posts |
| `palettes`                                | colors for categories, for ordered steps, and for status (each with area, line and text)                                    | charts need more than one accent                           |
| `fonts[].installed`                       | a font named by family instead of a file                                                                                    | licensed fonts must not lie in the project                 |
| `fallbackFonts`                           | families for characters the main font lacks, in order                                                                       | formulas, arrows, other scripts                            |
| `icons.tags`                              | a file with search words per icon                                                                                           | finding icons among hundreds                               |

- **Frames become optional.** A project that only wants graphics in texts should not have to design frames for posts first. A kit needs `frames`, `graphics` or both; `social-post` leads to onboarding when there are no frames.
- **Installed fonts:** if the font is missing on a machine, the run stops and names it. No similar font steps in. The font check compares the name of the font that was really used, so that a silent substitute is found.
- **World by world:** `validate` checks the contrast of the role pairs in every world, because a bright world needs other pairs than a dark one. For palettes it also warns when two neighbouring colors are hard to tell apart with a color vision deficiency. Both are warnings: a brand color is the owner's decision, and the drawing itself is still checked.

### 8.2 Taking over an existing design system

1. Collect all sources: rule documents, token files, styles, logos, icons, finished graphics.
2. Split the rules into single statements and give each one a place: **in the kit** (field or section), **waiting** (for documents, print, images or slides, with the topic it waits for; this includes tones for different occasions, such as personal or festive, because graphics in texts are always factual), or **not taken over** (with the reason).
3. Write this list to `import.md` in the kit folder. Then read the sources a second time, section by section, against the list, because leaving something out is the likeliest mistake.
4. Show the user the summary, all contradictions and everything that is not taken over. The user decides.

Later stages start with the "waiting" part of this list. The take-over is therefore complete only when documents and print have their place too.

### 8.3 Look of graphics

If the project already has graphics, onboarding redraws one of them with the kit and shows both side by side. If not, it draws two variants of one real passage of the user and lets them choose. The result becomes a sample, so that a plugin update that shifts the look is noticed, as with posts.

### 8.4 Extending a kit

An existing kit only gets the missing part: placements, title position, roles for graphics, palettes. Everything the user has changed stays, and every change is shown first, as in stage 1.

New preferences: folder for graphics, image or note, upper limit per text, exports in Git, stop before drawing. On request onboarding adds one line to the project's `CLAUDE.md`, so that graphics follow a finished long text without being asked for.

## 9. Checks

**Blocking**

- Something in the file that 6.2 keeps out, or a file that is not well-formed. For files edited by the user, 6.3 applies to this and to all kit rules below.
- Text closer to a line, an edge or another text than the kit allows, or outside the canvas. A label that has outgrown its box is caught this way too.
- Type smaller than the placement allows, measured as shown to the reader.
- Contrast below 4.5:1 for text (3:1 for large text) and 3:1 for meaningful shapes.
- A font, a color or a corner radius that is not in the kit; a slanted connector where the kit asks for right angles.
- A number that stands neither in the text nor in the fact list.
- **A chart that does not match its numbers.** Bars and points carry their value in an attribute. The tool compares lengths and positions with the values, and bars must start at zero. The value has to match the visible label and is checked against text and fact list like every number. A bar or point in a chart without a value is an error.
- A missing `title` or alternative text.

**Warnings:** limits from 7.2 exceeded, a single word on the last line, the same form twice in one text, a file that was edited outside.

**Look at the image**, as in stage 1: at the size the reader sees, and at phone width for the question whether the topic is still recognisable. Additional questions: Does every arrow end where it should? Does a line run through a box it does not belong to? Does the graphic say more than the paragraph above it?

The hint about the model from stage 1 applies here as well.

## 10. Exports

The placement (8.1) says whether it is a website or a document. That decides what is made without being asked:

- **PNG** for a website, in the placement's width, on request at double size. This file is the result the skill names first.
- **Vector PDF** on request, in the size of the drawing, with embedded fonts and real text.
- **SVG** for a document, for WeasyPrint and other programs. In this case the skill says once that the SVG needs the project's font wherever it is opened.

## 11. Working with cc-content

`text-graphics` works on any text. If cc-content is installed, its articles already contain placement notes, which the skill uses. A proposed small change in cc-content: `blog-article` and `gated-long-form-content` mention at the end that cc-visuals can draw the graphics, if it is installed. It is made in that repository only after the owner agrees. **(call)**

## 12. Testing and acceptance

- Scripts are built test-first against the two fictional kits, which get different values for every new field. One of them stays in its v0.1.0 form in a separate test, to prove that old kits still work.
- Each blocking check gets a file that must fail and one that must pass. Further tests: second call without change, edits kept after a change of the kit, attributes removed and foreign markup added by another program, repairs during drawing not mistaken for edits, right-to-left text, a script without spaces, fallback characters.
- CI also renders the test graphics with WeasyPrint and compares them with the browser. Users don't need WeasyPrint.
- **Acceptance (call)**, on a private copy of the test project and not in the project itself:
  1. The owner's existing design system is taken over completely, with all color worlds, and the owner has seen `import.md`.
  2. Five existing graphics are redrawn from their texts and compared with the originals: a flow or decision, a chart, a plan to scale, a UML drawing, a set of cards or number tiles.
  3. One longer text goes through the skill from start to end without help.
  4. The owner opens two files in the drawing programs they use, changes a word and a color, and saves or exports as SVG. The next run keeps both, and PNG and PDF can still be made.

## 13. Order of work

1. The command for graphics with line breaks, colors, icons and exports, tried early in browser and WeasyPrint, including centred and right-aligned text, lines with a fallback font, and icons that inherit their color. The owner also tries point 4 of the acceptance here for the first time, because the chosen approach rests on it.
2. New kit fields and their validation.
3. Checks for SVG and charts.
4. `text-graphics` with its reference files.
5. Take-over and extension in `visuals-onboarding`.
6. Acceptance, then release by `docs/family-docs.md`. Everything is developed on a branch and merged at once, because every `feat` on `main` creates a release.

## 14. Left to the builder

Names of attributes and commands, how canvas size becomes a property of the output in the existing scripts, how missing characters are detected, tolerances of the chart check, building blocks for SVG, the wording of the skills.
