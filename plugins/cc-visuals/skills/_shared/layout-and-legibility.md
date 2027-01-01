# Layout and legibility

_Last updated: 2027-01-01_

Rules for the centre of a page, how to repair what the tool reports, and how to judge the picture. The frame, title, source line, page number and logo come from the kit and are not drawn.

## Sizes

A page has 1080 × 1350 px and is mostly seen on a phone about 360 px wide, which is a third. So every size is three times what it should be on the phone.

| Element                    | In the drawing                              | On the phone |
| -------------------------- | ------------------------------------------- | ------------ |
| smallest type              | 33 px                                       | 11 px        |
| comfortable type           | 42 px                                       | 14 px        |
| lines that mean something  | 6 px or more                                | 2 px         |
| gap between text and shape | the kit's `minDistance`, better 16 to 24 px | 5 to 8 px    |

- Arabic, Chinese, Devanagari, Japanese, Korean and Thai script need a little more: start at 40 px.
- At most three type sizes and two weights in a centre. Neighbouring sizes differ clearly, by a third or more.
- Text runs in the normal direction of its script, never turned or set along a curve.
- Leave room: the same words can take twice the space in another language. If they do not fit, shorten the words, never the type.

## Arrangement

- **One way in.** One element is seen first because it is the largest, the strongest or in the accent color. Everything else follows in the reading direction of the script.
- **Right to left.** For scripts such as Arabic and Hebrew, sequences run from right to left. Maps stay as they are, numbers keep their direction, and time axes follow what readers of the language are used to.
- **Labels stand at the thing they name.** Of all layout rules this one is proven best. A legend is a last resort.
- **Nearness means belonging.** The space between groups is at least twice the space inside a group. A line that connects binds even more strongly than nearness.
- **Alignment.** Few common edges, and equal things in equal sizes. Things that are not equal should not look equal.
- **Connectors** run straight or at right angles, end at the edge of what they connect, cross as rarely as possible and never run through a label.
- **Use the space.** The drawing fills the centre with calm margins. A small drawing in a large empty field looks unfinished, and one that touches all edges looks crowded.
- **Leave things out.** Everything without a job goes: boxes around single words, second outlines, shadows, background patterns.

## Color

- Colors come from the page's roles: `--role-surface`, `--role-text`, `--role-muted`, `--role-accent`, `--role-on-accent`, `--role-line`. Lighter tones come from `opacity`.
- The accent marks one thing: what the title speaks about.
- Color is never the only sign. A difference also shows in form, position or words.
- Neighbouring areas in similar tones need a gap or a line between them.

## Defaults per page

Conventions that have proven useful, not limits of nature. Go beyond one only for a reason you can name.

|                         | Default                                          |
| ----------------------- | ------------------------------------------------ |
| messages                | 1                                                |
| things compared at once | up to 4, each marked with `data-item`            |
| steps in a sequence     | 3 to 7; with more, group them into 3 to 5 phases |
| levels in a hierarchy   | up to 3                                          |
| a label                 | up to 3 words, plus a value                      |
| words on a bold page    | 30 to 50, title included                         |
| words on a quiet page   | 20 to 60                                         |

Split into two pages when two messages compete, when the type would have to shrink, when connections become unclear, or when the reading path changes direction more than once.

## Marks for the tool

| Attribute            | Where                          | Meaning                                                                  |
| -------------------- | ------------------------------ | ------------------------------------------------------------------------ |
| `data-item`          | element that is being compared | counts towards the four things a reader can compare                      |
| `data-structural`    | the number of a step           | the number only counts steps and needs no source                         |
| `data-decor`         | shape without meaning          | its contrast is not checked; never use it on something the message needs |
| `data-near="reason"` | text that is meant to touch    | the distance is not checked; the reason is shown as a warning            |

## What the tool reports

`block` has to be repaired, `warn` has to be looked at. A measured finding is never dismissed because the picture looks fine: models see small overlaps and distances badly. Repair the cause in the drawing. Don't move the problem, and don't use an attribute only to silence a finding.

### Text and space

| Code             | Meaning                                                                     | Usual repair                                                                      |
| ---------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `title-too-long` | title does not fit in its smallest size                                     | say it in fewer words; a long compound can be replaced by two short words         |
| `text-cut`       | text leaves its box or the centre                                           | fewer words, a wider box, or move it inwards                                      |
| `text-margin`    | text stands in the outer margin of the page                                 | move it inwards                                                                   |
| `text-small`     | type below 33 px                                                            | enlarge it; if there is no room, leave something out                              |
| `text-overlap`   | two texts lie on each other                                                 | make room; check labels with position `absolute` first                            |
| `text-too-near`  | letters too close to a line or an edge                                      | move the text, shorten the line, or give the box more padding                     |
| `near-exempt`    | a touch was declared with `data-near` (warn)                                | look at the spot at full size; keep it only if it looks intended                  |
| `last-line`      | one word alone on the last line of a text with more than three words (warn) | change the width or a word; for scripts without spaces look whether it reads well |
| `many-words`     | more than 50 words on a bold page (warn)                                    | move detail to the post text or a quiet page                                      |
| `many-elements`  | more than four things to compare (warn)                                     | group them, or use two pages                                                      |

### Material

| Code                | Meaning                                                   | Usual repair                                                                                                            |
| ------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `centre-markup`     | element not allowed in a centre, or not closed            | remove it or close it; frames, scripts, links and embedded pages are not possible                                       |
| `generated-content` | something drawn by `::before`, `::after` or a list marker | write it as an element of its own                                                                                       |
| `svg-text`          | text inside an SVG                                        | place an HTML element over the drawing                                                                                  |
| `blocked-resource`  | file that is neither in the kit nor in `assets/`          | remove it, or put the supplied image into the piece's `assets/` folder                                                  |
| `icon-missing`      | the kit has no icon of that name                          | look into the kit's icon folder; draw a simple shape if none fits                                                       |
| `font-failed`       | a font file of the kit cannot be read                     | repair the kit, not the page                                                                                            |
| `font-missing`      | an installed font of the kit is not on this machine       | install it, or draw on a machine that has it; never swap the font for a similar one                                     |
| `font-foreign`      | a letter was not set in a font of the kit                 | remove `font-family`; draw arrows and symbols as shapes; if the kit's font lacks the script, the kit needs another font |

### Color and contrast

| Code             | Meaning                                       | Usual repair                                                                                   |
| ---------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `color-foreign`  | a color outside the page's roles              | use a role; an SVG path without `fill` is black, so lines need `fill="none"`                   |
| `contrast-text`  | text below 4.5:1, or 3:1 for large type       | use `--role-text`; on an accent area use `--role-on-accent`                                    |
| `contrast-shape` | a shape with meaning below 3:1                | use `--role-line`, `--role-accent` or less transparency; `data-decor` only for real decoration |
| `covered`        | text lies behind something and cannot be seen | change the order of the elements or move one of them                                           |

### Facts

| Code                  | Meaning                                                           | Usual repair                                                                        |
| --------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `number-unsourced`    | a number that is not in the facts of `plan.md`                    | remove it, or add the fact if a source gives it; never add a fact to pass the check |
| `number-ambiguous`    | the same digits mean another number in the post's language (warn) | compare with the source, then write the fact the way the post does                  |
| `fact-without-source` | a fact without a source                                           | name the source, or leave the fact out                                              |

### Files and samples

| Code                   | Meaning                                                   | Usual repair                                                     |
| ---------------------- | --------------------------------------------------------- | ---------------------------------------------------------------- |
| `export-wrong`         | the finished file does not have the right size or pages   | render again; if it stays, report it                             |
| `file-too-large`       | an image over 5 MB                                        | use a smaller or simpler supplied picture                        |
| `composition-repeated` | same composition as in one of the last three posts (warn) | draw it differently, unless the message really asks for it again |
| `samples-stale`        | the kit was approved with another browser (warn)          | run `samples --compare`; it does not stop the post               |
| `sample-shifted`       | something moved in a sample page                          | look at the sample; approve it again or repair the kit           |
| `sample-changed`       | an element of a sample is new or gone                     | the same                                                         |
| `look-changed`         | a color, another token, a font or a logo has changed      | look at `pictures`; approve again, or take the change back       |
| `sample-unapproved`    | a sample that was never approved (warn)                   | look at it, then approve                                         |
| `approval-damaged`     | `samples/approved.json` cannot be read (warn)             | repair it, or look at the samples and approve them again         |
| `sample-invalid`       | a sample cannot be read                                   | repair the sample file                                           |

`samples --compare` lists the pictures to look at under `pictures`, one entry for each page of a sample with a finding, and all pages after `look-changed`: `approved` is the approved picture, `now` the same page as it is today. `null` means that there is no such picture, because the page is new or gone, the sample cannot be drawn, or the file is missing in `samples/`. For `look-changed`, `validate` only warns and gives the number of changed values.

## Judging the picture

The tool cannot see whether a drawing says something. Open every page as an image, at full size and at phone size, and judge what is there, not what was planned. More than a quarter of the design decisions that models claim to have made cannot be found in the result.

Answer these five questions for every page, in writing:

1. What does it say within a few seconds?
2. What is read first?
3. Does the form fit the message?
4. Is anything crowded, touching or misspelled?
5. Do visual and text agree?

Repair in this order, because later points are worthless while earlier ones are open: is it true, is it legible, does the form fit, is it accessible to everyone, does it agree with the text and the other pages, is it well made.

If an answer is "no" or "not sure", go back to drawing and choose another idea instead of adding explanations.
