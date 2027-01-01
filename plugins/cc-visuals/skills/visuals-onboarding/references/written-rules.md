# Taking over written rules

For a design system without an index, a brand guide or a manual that is finished and written down. Every statement gets a place, so that nothing is left out unnoticed.

1. Read the rule documents from the first to the last line and split them into single statements. One sentence can hold two.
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
