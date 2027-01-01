# Taking over written rules

For a design system without an index, a brand guide or a manual, when the user wants only a kit from it. Every statement gets a place, so that nothing is left out unnoticed. If `design-system` has taken the document over already, this is not needed: the kit follows `from-system.md`.

This table belongs to the kit and has places of its own. The command `check-import` is for the table of a design system and refuses this one.

1. Read the rule documents from the first to the last line and split them into single statements. One sentence can hold two. For a PDF run `setup --documents`, then `pages <file.pdf> --text`, and open the picture of every page as well as its text: values in drawings, crossed-out examples and what a photo shows are missing in the text. If pages are broken, the exit code is 1 and `errors` names them; the others are there.
2. Choose the kit folder as step 4 of the SKILL.md describes. Write `import.md` into it, with one row per statement in the order of the sources:

   ```markdown
   # Taken over from <documents, with date or version>

   | #   | Statement | Source | Place |
   | --- | --------- | ------ | ----- |
   ```

   **Place** is one of these: `kit: <field or section>` when the kit holds the rule, `design system: <section or token>` when the kit refers to a design system that holds it, `waiting: <topic>` when a kind of output needs it that this plugin does not make yet (professional printing, slides, new pictures, tones for certain occasions) or that this kit does not have yet (posts, graphics, documents), `not taken over: <reason>`, or `question` as long as the user has to decide.

3. Read the documents a second time, section by section, with the table next to them. Add what is missing, and correct what you shortened until it said something else. Values in token files that no rule mentions get a row as well if somebody would miss them.
4. When the kit is written (step 4 of the SKILL.md), check every row with `kit:` again: does the rule really stand there?

Waiting rules stay in `import.md` in full wording. A later part of the kit starts from them.
