# Directions: deciding by looking

A direction is a whole look on one sheet. You need the summary of the interview: character with refused opposites, "Never" list, what is fixed, content of the sheets.

## 1. Think before drawing

For each direction write one sentence: an idea that follows from something particular in the basis (a situation, a tool, a place, a tension between its words) and not from a style or a fashion. The three ideas start from three different facts. Each is about what the brand does for the people it serves, not only about the thing it deals with. Reject the first idea that comes to mind if any other brand of the trade would get it too.

A stranger still has to see at first glance, without reading the paragraph, what is offered: by a picture or a shape from the trade, or by the plain line beside the name. This holds for the sheet and for every application on it.

## 2. Decide what differs

Write down five answers for each direction:

1. the kind of typeface, and why
2. the shape that carries it, and where that shape comes from
3. how space is used: dense, empty, layered, in bands, off balance
4. which colors, what in the basis they come from, and in which proportion
5. where the eye starts

Two directions may share at most one of these answers. What is fixed, such as a typeface the brand already has, does not count; the others then have to differ more.

**Typeface,** unless it is fixed: set the real headline in at least five candidates of different kinds for each direction, look at them together, and choose the one whose drawing supports the sentence. A heavy condensed sans serif and a friendly round one are the habitual answers; take them only if nothing else carries the idea.

## 3. Set up the drafts

Each direction is a small design system in `design-system/drafts/<name>/`, so that the chosen one can become the system:

- `design-system.json`, `system.tokens.json` and `design-system.md`, which here holds only the name of the direction and its sentence. Paths in the index are relative to this folder: `../fonts/<family>/<file>`.
- One world, one mode, and all ten roles that a website needs, `link`, `link-visited` and `focus` included: the tool opens no sheet without them. In a draft they may refer to the same colors as `accent`.
- `sheet.html`, the sheet.

The candidates for the typeface go into one draft of their own, `design-system/drafts/specimen/`: every family in `fonts`, one token `font.<name>` for each, the ten roles of section 3, and a sheet that sets the headline and the special characters of the project's languages in every family. "Fonts" in the SKILL.md says where fonts come from. The check reports each character that a family lacks: one that lacks characters of the script it is meant for is out before the user sees it. A further script, such as Arabic beside Latin, gets a second family that goes with the first, in `fonts` and in `fallbackFonts`; show both on every sheet, with `lang`, and `dir="rtl"` where it applies.

## 4. Draw the sheets

A sheet is a page in HTML and CSS, 1440 px wide and lower than wide, because portrait pictures become small side by side. It links `theme.css` in its own folder. That file does not exist; the tool puts the theme of the draft in its place. Show the picture, never the page.

Colors, fonts, type sizes, corners and shadows come from the variables of the draft; sizes in between are written in `em`. Shapes are CSS or inline SVG. No scripts.

**Same content.** Every sheet shows the content agreed in the interview and nothing invented: no customers, quotes or figures of your own. If an application needs one more line, such as the title of a cover, take the plainest word. What is fixed appears in all three.

**A sheet holds:**

- the name and the sentence of the direction, small
- the name of the brand, or its logo, with the plain line
- headline and paragraph
- the type in use, with the special characters
- the colors in the proportion in which the brand would use them, not as a row of equal swatches
- the shape
- the applications

The idea has to be visible in every application, also in the smallest one and in black and white. Compose each sheet in the direction's own manner: the same arrangement in other colors is a failure, and so are applications that always stand in the same place.

**Against the average look.** Every element needs a reason in the basis. These go unless the content needs them, on the sheet and in every application:

- a small label above the title
- a row of three equal cards
- a gradient
- icons in tinted squares
- a warm off-white ground with a serif title and one earthy accent
- a near-black ground with one glowing accent (a brand of the night can have a colored dark or a middle tone)
- monospaced type in navy on pale blue with one pink accent
- the same round corners on everything

**Craft.** Text has a contrast of at least 4.5:1. No pattern or line runs behind text. A fixed color that is too weak for text stays as it is and serves areas; text on it takes the color that is readable there.

## 5. Check

For each draft run `validate --system`, repair errors and weak pairs, then `page <sheet.html> --system <index of the draft> --project <root> --sheet`. Repair what blocks.

Then open the picture and read every line of text in it, also the smallest. Look for words that are covered, squeezed between shapes or lying on an edge: the tool does not find all of them. Do this again after every change. Then test it:

1. **Another name.** Could the sheet belong to another brand if the name were changed? If you can name one, draw it again.
2. **Without color.** Make a page in `design-system/drafts/grey/` that shows the three pictures next to each other with `filter: grayscale(1)` and links `theme.css` like every sheet, and render it with `--sheet` and the system of any draft. If two have the same skeleton, change one, whatever your five answers say.
3. **The sender.** Look at each picture without reading it and write down three kinds of sender it could come from. If none of them is close to the brand, draw it again. Then take every entry of the "Never" list on its own, even if your three were harmless: could it be this one, by color, type or drawing? If yes, draw it again.
4. **Three seconds.** What would somebody who does not know the basis say is offered here? If there is no answer, the trade is not visible enough. Then imagine every literal drawing of the subject gone: the rest still has to fit this brand better than others.
5. **The words.** Does every word of the character hold, and is its refused opposite absent?

## 6. Show

Put the three pictures side by side in one new file. Give its complete path and that of each single picture, because details are lost in the row, and for each the name and the sentence. Say which one you would take and why.

Ask one after the other: which one fits the brand best, which one least, and what creates that impression. Not "which do you like?". Suggest asking somebody who knows nothing what is offered.

- **A mix** ("type of A, colors of C") becomes a new draft and is shown as a whole again.
- **None fits:** find out what the basis has missed, correct it, and draw new directions from other facts.

## 7. Refine

On the full route settle type, then color, then shape, each with two or three options. On the short route there is one round, for the point the answers left most open; for the others the sheet shows your recommendation.

For every option copy the folder of the chosen draft, for example to `drafts/<name>-type-2/`, and change one thing in it.

- **Type:** the longest word, numbers and special characters of the project's languages, in title and running text.
- **Color:** proportion, and what each color is for. Show a brand color that is too weak for text beside its relative for text. If a dark mode is wanted, add it here; the tool then makes a picture of each mode. With several color worlds settle the main one first, then the others: what stays the same in all, and by what people tell them apart.
- **Shape:** where it comes from, its size in relation to title or page, how often it may appear in one piece.

Note why an option was rejected. If the reason holds beyond this sheet ("never two shapes in one piece"), it becomes a rule.
