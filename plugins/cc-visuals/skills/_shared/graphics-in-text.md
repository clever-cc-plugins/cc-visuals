# Graphics in texts

_Last updated: 2026-12-25_

Where a graphic belongs in an article, a page or a document, which form fits, and how it enters the text. Read `visual-planning.md` first: it decides whether something is worth drawing at all and what each basic form claims. Figures in brackets come from research. "One source" marks a claim that only one report supports. Limits in numbers are conventions unless something else is said.

## The text comes first

- **The text has to work without the graphic.** On a phone a graphic is small, some readers never see it, and some places do not show it.
- **No quota.** Nobody needs a graphic every so many words. A text with none can be right. Two graphics rarely belong in one section.
- **Same words.** The graphic uses the terms of the text, letter by letter. If the text says "net revenue", the graphic does not say "income".
- **Next to its passage.** Words and picture that belong together help most when they stand together (22 of 22 experiments in one review).
- **Nothing for atmosphere.** Pictures that are interesting but beside the point cost a little understanding, above all on screens and under time pressure. The effect is small, and studies disagree about its size.

## Finding the passages

Read the whole text once before deciding anything. Then go through it section by section and ask: what does the reader have to put together in their head here?

| In the text                                                   | Worth a graphic                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------------------ |
| a paragraph names four or more numbers that belong together   | yes, if the comparison is the point; a small table if it is about lookup |
| "first … then … unless … in this case back to"                | yes: order with branches is hard to hold in words                        |
| several people or teams hand work to each other               | yes: who does what and where it changes hands                            |
| two properties are combined ("cheap but slow, dear but fast") | yes, if cases really fall into the fields                                |
| parts inside parts, layers, things under a surface            | yes, if the arrangement is what the passage explains                     |
| a place, a room, a device, distances                          | yes, if its measures or its layout are in the text                       |
| three to seven equal points, a list of tips or features       | no: the list is already the best form                                    |
| a definition, an opinion, a story, a quotation                | no                                                                       |
| one number                                                    | rarely: a tile only with something to compare it with                    |
| a relation the author only suggests                           | no: a drawing would claim it                                             |

Write a line for each passage you considered and rejected, with the reason. They are named at delivery, because the user may see it differently. Notes such as "[graphic: …]" that a writing tool left in the text are hints about places, not orders.

For each passage that stays, write one sentence: "With the graphic the reader sees that …, which the text alone does not show." If this sentence repeats the paragraph, there is no graphic.

## Forms for longer texts

These extend the table in `visual-planning.md`. For every graphic weigh at least two other forms, and write down why they lose.

| Form                                                  | It says                                                   | Untrue when                                                           |
| ----------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------- |
| layers                                                | each one rests on the one below, or passes through it     | the order of the layers does not matter                               |
| iceberg                                               | a small visible part, a large hidden one that explains it | nothing is hidden, or the lower part does not carry the upper one     |
| lanes with a line of visibility                       | who does what, and which part the customer sees           | nobody outside is involved                                            |
| cause groups around one effect                        | many causes, sorted by kind, lead to this one effect      | causes are guesses, or they act on each other                         |
| chain of evidence, traceability                       | this claim rests on that, back to the origin              | links are missing: then show the gap                                  |
| decision table                                        | these conditions together lead to that result             | there is only one condition: a branch is easier                       |
| small multiples                                       | the same picture for several cases, on the same scale     | the scales differ                                                     |
| change between two states (two points per row)        | how far each one moved                                    | only the later value is known                                         |
| plan to scale                                         | this is where things stand, and how far apart             | measures are estimated and not marked as such                         |
| annotated drawing of an object                        | these are its parts, here                                 | the object is only a symbol for something else                        |
| notation of a field (UML, circuits, musical notation) | exactly what the notation defines, no more and no less    | a sign is used loosely; the look of the kit gives way to the notation |

- Two forms in one graphic are fine when one leads: lanes with a gate, a timeline with an amount.
- The same form twice in one text looks like a template, unless the content asks for a comparison.
- **Notation of a field:** put its shapes into a group with `data-notation`, so that their corners and lines may differ from the kit. Colors, type and distances still come from the kit.
- **Cause groups** and evidence chains carry strong claims. Every line needs its sentence in the text.
- **Plans** take every measure from the source. A missing measure is asked for, or shown as open. Use a scale bar, because the size of the picture changes from place to place.

## How much fits

About nine elements, twelve connections, five lanes, six levels, eight bars, one or two accents. What makes a graphic hard is less the number of elements than the number of relations between them: crossings, kinds of arrows, changes of direction. Compared at the same time are about four things.

If it does not fit, make an overview and a detail, group into three to five named clusters, or leave out. Never make the type smaller. Plans and notations may need more when the subject demands it.

Leave out what is only correct: a step that never matters, the fourth decimal, the second arrow back. The caption can name it.

## Proportions and places

- The placement gives the width, the height is free. The form decides: a timeline is flat, a funnel or a stack is tall, a flow with more than five steps runs in two rows or downwards.
- On a phone a wide graphic shrinks to about a third. Its topic should still be recognisable there; its smallest labels need not be readable, because the text carries them.
- One graphic can serve several placements. The tool then checks the strictest one. If type gets too small in one place, that place gets its own file with a new arrangement, never a stretched copy. Name it `<graphic>-<placement>.svg`: documents then find it by themselves.
- Each language is a file of its own. Words grow and shrink in translation: short labels can double in length, so give boxes room. In languages written from right to left a flow runs from right to left as well; time axes follow the custom of the publication.

## Title, caption, alternative text

The core statement is written once, in `plan.md`, and all three follow from it.

- **Title** states the conclusion, as `visual-planning.md` says. When the data allow several readings or the topic is disputed, name the topic neutrally instead: readers take away what the title says, even against the picture (one source).
- **Title inside the graphic** (the kit decides): then the caption below is short and adds what is missing: period, source, how to read it. It does not repeat the title.
- **Title in the caption:** the caption starts with the statement, then period and source.
- **Alternative text** is one or two sentences: kind of graphic, statement, essential values. When a chart has more values than that, the text or a table next to it names them.
- Whoever changes a number changes it in the text, the graphic, the caption and the alternative text.

## Placing it

A graphic stands after the paragraph that introduces it, not before, and not between a heading and its first sentence. Only insert; never rewrite the user's sentences. If a passage contradicts the graphic, report it.

The preference in `kit.md` decides between two ways for Markdown texts.

**Image:** the PNG for a website, the SVG for a document, both relative to the text. In both ways a blank line stands before and after.

```markdown
![Flow with a gate: the hull dries, is measured, and is painted only below 15 per cent moisture.](graphics/export/hull-gate.png)

_Only a dry hull gets new paint. Limit from the boatyard's own instructions._
```

**Note** for the person who builds the page:

```markdown
> **Graphic:** `graphics/export/hull-gate.png`
> **Purpose:** shows where a wet hull goes back, which the text only mentions
> **Form:** flow with a gate, 1200 × 420
> **Alternative text:** Flow with a gate: the hull dries, is measured, and is painted only below 15 per cent moisture.
> **Caption:** Only a dry hull gets new paint. Limit from the boatyard's own instructions.
```

Captions, notes and alternative texts are no source for the numbers in a graphic, because they were written from it. The tool recognises a caption when it follows the image directly and is set in italics or begins with a numbered label in bold (**Fig. 2: …**), and a note when it is a quotation that names the file in backticks. Follow the way the text already labels its pictures within these forms.

A text in another format stays as it is: deliver a list of places, each with the last words before the graphic.

## A second run on the same text

- Graphics already placed are found by their file names in the text. Update the file; the place in the text stays.
- Compare every number, term and claim of the text with the graphics. Where something changed, correct the graphic, its `desc`, the caption and `plan.md`.
- A passage that is gone takes its graphic with it only after the user agrees. Until then name it.
- A new graphic is added only for a new passage or when the request asks for it. What was rejected last time stays rejected, unless the text there changed.

## Look at the picture

After the five questions in `layout-and-legibility.md`, answer three more, with what you see:

1. Does every arrow end where it should, and does its direction fit the sentence in the text?
2. Does a line run through a box or a label it does not belong to?
3. Does the graphic show more than the paragraph above it says?

Then look at all graphics of a text together: same size of type, same meaning of every color, same way of drawing the same thing.
