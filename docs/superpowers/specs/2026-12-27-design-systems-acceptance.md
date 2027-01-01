# Design systems: what two real projects can do today

This list is the yardstick for the stage "design systems". It says what two existing projects hold in their design systems, and which release has to be able to hold or make it. Both projects are private, so they are described without names or content.

- **Project A, a company:** corporate design with an official color chart, a design system kept in Claude Design with a local copy, rules per kind of output, Office templates.
- **Project B, a person:** a personal look built on a published theme from another repo, with color worlds per topic, document templates and print jobs.

**Release** means: 1 = format, creation, website, kit. 2 = corporate manuals and imports. 3 = audit. "Later" names the stage in `docs/skill-ideas.md`. A rule that only a later stage can use must still have its place in the format from release 1 on, so "hold" and "use" are separate columns.

## Foundation

| What the projects have                                                     | A   | B   | Hold | Use                    |
| -------------------------------------------------------------------------- | --- | --- | ---- | ---------------------- |
| Primary, secondary and signal colors with names                            | yes | yes | 1    | 1                      |
| Tints or steps per color, more than eighty color values in all             | yes | yes | 1    | 1                      |
| CMYK and Pantone values per color                                          | yes | no  | 1    | later: print           |
| Limits per color, such as "never as text on white", with measured contrast | yes | yes | 1    | 1                      |
| Neutral roles for surface, text, borders                                   | yes | yes | 1    | 1                      |
| Light and dark variants                                                    | no  | yes | 1    | 1                      |
| Color worlds with a meaning (topic) and their own logo variant             | no  | yes | 1    | 1                      |
| Worlds that behave differently because their color is too light for text   | no  | yes | 1    | 1                      |
| Checked colors for charts: categories, ordered steps, status               | yes | yes | 1    | today, through the kit |
| Type per medium: one font for documents, another for the web, one for code | yes | yes | 1    | 1                      |
| A proprietary font that is installed and must not lie in the repo          | yes | no  | 1    | 1                      |
| Replacement fonts for missing characters                                   | no  | yes | 1    | today, through the kit |
| Spacing, corners, shadows, transitions                                     | yes | yes | 1    | 1                      |
| Old names of values that keep working                                      | yes | no  | 1    | 2                      |

## Visual language

| What the projects have                                                    | A   | B   | Hold | Use           |
| ------------------------------------------------------------------------- | --- | --- | ---- | ------------- |
| Signature shapes with measurements relative to the title or the page      | yes | yes | 1    | 1             |
| A limit on how often a shape appears in one piece                         | yes | yes | 1    | 1             |
| Shapes that are out of date and must not be used any more                 | yes | no  | 1    | 3             |
| Levels of loudness: opening, chapter, plain text                          | no  | yes | 1    | 1             |
| Tone by occasion: factual, personal, festive                              | no  | yes | 1    | later: images |
| Logo variants, clear space, which one on which ground                     | yes | yes | 1    | 1             |
| Icon set with licence, line width by size, replacement set                | yes | yes | 1    | 1             |
| Rules for photos and illustrations, cut and marking of generated pictures | yes | yes | 1    | later: images |
| Tone of texts inside designs, such as capital letters in headlines        | yes | yes | 1    | 1             |

## Rules per output

| What the projects have                                           | A   | B       | Hold | Use                    |
| ---------------------------------------------------------------- | --- | ------- | ---- | ---------------------- |
| Website: buttons, cards, badges, links, sections, hover          | yes | planned | 1    | 1                      |
| Website: page types with an order of sections                    | yes | no      | 1    | 1, for sample pages    |
| PDF documents: page, type, blocks, tables, breaks, accessibility | yes | yes     | 1    | today, through the kit |
| Graphics in texts: forms, limits, connectors, smallest type      | yes | yes     | 1    | today, through the kit |
| Social images 4:5                                                | yes | no      | 1    | today, through the kit |
| Share images, mail headers, banners                              | yes | no      | 1    | later: images          |
| Slides on an official PowerPoint template                        | yes | no      | 1    | later: presentations   |
| Letters and other Word templates                                 | yes | yes     | 1    | later: Office          |
| Print files with bleed, color profile and ink limits             | no  | yes     | 1    | later: print           |
| Rules for tools, such as workarounds for a renderer              | yes | yes     | no   | stay in the project    |

## Order in the sources

| What the projects have                                                                 | A   | B   | Hold | Use |
| -------------------------------------------------------------------------------------- | --- | --- | ---- | --- |
| The original lies elsewhere (Claude Design, another repo) and the project holds a copy | yes | yes | 1    | 1   |
| Sections of its own that an update of the original must not overwrite                  | yes | yes | 1    | 2   |
| A stated order of sources when two values differ                                       | yes | yes | 1    | 1   |
| A deliberate deviation from the original, with its reason                              | yes | yes | 1    | 1   |
| Contradictions that wait for an answer from somebody else                              | yes | no  | 1    | 3   |
| Date and author of a decision                                                          | yes | yes | 1    | 1   |
| Rules for one topic spread over several files                                          | yes | yes | 1    | 3   |

## How the list is used

- **Release 1** is accepted with the plugin family's own design system, a kit with one post, and sample pages that are rebuilt in the owner's website boilerplate. In addition, the format is tried on paper: every row with a 1 under "Hold" gets a named place.
- **Release 2** takes project A over from its written rules and its token file, without leaving out a statement.
- **Release 3** audits copies of both projects. The projects themselves stay untouched, and neither gets a second place for the same colors.
