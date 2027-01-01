# Templates for documents

**Ask which documents the project really makes**, and look for them: stylesheets for print, Word and layout files, finished PDFs. Offer no list of types. Each kind that stays the same from one text to the next becomes a template with a name the user would use. Begin with the one they need most, and finish it before the next.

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
