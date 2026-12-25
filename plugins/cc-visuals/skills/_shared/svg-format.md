# Format of a graphic

_Last updated: 2026-12-25_

## What the tool reports

| Code              | Meaning                                                           | What to do                                                                                                  |
| ----------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `graphic-active`  | the file could run or load something                              | remove it; a file from a drawing program is exported again as plain SVG; the tool does not touch the file   |
| `graphic-format`  | something drawing programs or document tools handle badly         | draw it with plain shapes; put colors, fonts and sizes into attributes                                      |
| `graphic-invalid` | the file is no SVG, or a value the tool needs is missing or wrong | the detail names the attribute and the allowed values                                                       |
| `color-unknown`   | the color name is not in this world of the kit                    | choose one of the names in the detail; never write the color value instead                                  |
| `word-too-wide`   | one word is wider than `data-width`                               | a wider block, a shorter word, or a soft hyphen where the word may break; never a smaller font for one word |
