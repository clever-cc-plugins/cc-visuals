# Layout of documents

_Last updated: 2026-12-26_

How a text gets its blocks and pictures, how to look at finished pages, and in which order to repair them. The template decides how everything looks. Here you decide what the reader needs where.

## Restraint with blocks

A block takes a passage out of the flow. It says: this is different, look here. That only works while most of the page is plain text.

- **A page rarely carries more than two blocks.** A document in which everything is emphasised emphasises nothing.
- **Use a block for what it means, not for its look.** Read its name and what the kit's `kit.md` says about it. A box for a checklist does not become a box for a paragraph that seemed bare.
- **Good reasons:** the reader comes back to this passage (checklist, summary, definition); it interrupts the thought on purpose (warning, exception); it is beside the thought (source, aside).
- **No reasons:** the page looks empty, the last page had one too, the paragraph is important. If it is important, its place in the text has to say so.
- What the template sets by itself, such as quotations or the openings of chapters, counts too.
- `page-break` hardly ever helps for long: after the next change of the text it leaves a hole. A template that needs one in every document is not finished.

## Settings from the text

- Take settings from the text and from what the user said. **Never invent a value**: no date, no version, no name, no department. An optional setting that nothing supports stays empty.
- A subtitle says what the title leaves open. It does not repeat it. If no sentence of the text can carry it, leave it out.
- An icon stands for the subject of the whole document. Look it up with `icons` by several words.
- A list in the opening, such as topics, uses the words of the headings.

## Choosing pictures

Some templates have places for pictures of atmosphere, on the cover or at the beginning of chapters. `validate` names the folders and the catalogue of the project under `documents.pictures`.

1. Read the catalogue if there is one. Otherwise list the folders and open the candidates; a file name alone is not enough.
2. **A picture fits when it belongs to the statement of the chapter,** not only to a word in its heading. Between two that fit, take the calmer one.
3. No picture twice in one document. Pictures of one document should look as if they belong together.
4. Check the part that will be visible: a wide strip shows a third of a photo. Write `<name>-part`, so that the subject stays in it.
5. The alternative text says what can be seen, in the language of the text.
6. Say with `<name>-marked` whether it carries the note of the kit, if its origin is known. If the kit demands the note and nobody knows, ask; with `--auto` leave the setting out, and the note appears.
7. If nothing fits, leave a required place to the neutral picture of the kit and an optional one empty, and name the place at delivery.

Only pictures of the project count. Never take one from the network, and never one that the user has not released for documents, such as private photos in another folder.

## Looking at the pages

Findings do not see whether a page is good. Open the page images. With more than twelve pages look at all of them in a small overview first, then at each page with an opening, a figure, a table, a block or a warning in reading size.

1. **Opening:** does it look composed with this title, or does the title sit in a place made for a shorter one? Is anything there twice?
2. **Rhythm:** do pages differ because the content differs? Is there a page that is mostly empty although the text goes on?
3. **Belonging:** does every figure stand near its passage, every caption at its figure, every heading at its text? Does an introducing sentence with a colon stand on the same page as its list?
4. **Tables:** can each row be read without turning the head? Do numbers stand below each other? Does a table that runs over several pages repeat its header?
5. **Blocks:** is each one still needed when you see it on the page?
6. **Breaks:** is a word divided in a heading, or a single short line left alone at the top of a page?
7. **Last page:** does it hold more than three lines?

Write down what you actually see, not what the template intends.

## Order of repairs

Take the first one that helps, and build again:

1. **Move or drop a block.** Most holes come from blocks that must not be torn apart.
2. **Change the proportions of a graphic** of the project, flatter or taller, as `text-graphics` does it.
3. **Change a setting,** such as a shorter short title or another part of the picture.
4. **Ask the user** before shortening or rewriting anything in the text. Name the passage and what would be gained.

A fault that would come back with every text, such as a title that has no room for two lines, belongs into the template and not into this text. Say so, and offer to repair the kit through onboarding. Never change the kit silently while making a document.

At most three rounds. What remains is named at delivery.

## What the layout can make wrong

Statements about the document itself become false when it changes: "on one page", "see page 5", "the table on the right", "as shown below". Look for them after the last build. Name them at delivery; the text belongs to the user.
