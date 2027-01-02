# Import format

Read this when values come from a file, or statements from a manual: the mapping of an import, its record and its end, and the table of a manual. Everything else about a system stands in `design-system-format.md`.

## Importing values

`import-values <mapping.json> --out <file.json> --system <design-system.json> --project <project root>` makes a token file from any JSON, YAML or CSS file. `values <file>` shows what such a file holds. The mapping says what belongs where, and holds no values itself. It lies in the folder of the system, so that the import can be repeated. All names here are examples:

```json
{
  "source": "chart",
  "files": { "main": "../brand/tokens.json" },
  "take": [
    { "from": "main:palette.*.*", "to": "color.$1.$2" },
    { "from": "main:steps.*", "to": "space.$1", "unit": "px" },
    {
      "from": "main:modes.night.text",
      "to": "role.main.dark.text",
      "refer": true
    }
  ],
  "leave": [{ "from": "main:syntax.**", "why": "Colors of a code editor" }]
}
```

- `source`: a name from `sources` of the index. The tool does not check it.
- `files`: a name for each file, and its path from the folder of the mapping. All files lie in the project. With one file, `main:` can be left out.
- `from`: the names that `values` shows. `*` stands for one step, or for a part of one as in `--color-*`. `{a,b}` is one of several names, and `**` at the end is everything below. Put a backslash before such a sign, or a dot, that belongs to a name.
- `to`: a path of the table under "Tokens" in `design-system-format.md`. `$1` to `$9` are what `*`, `{a,b}` and `**` stood for, in their order. The signs `.`, `{`, `}` and `$` in a name become a hyphen.
- A pattern that fits a list of simple values takes it as one value, such as a list of fonts. `.*` behind it takes the entries.
- One value can have several places. `leave` counts only what no line of `take` uses, and needs a reason. A line of `leave` without `*`, `**` or `{a,b}` goes before every line of `take` that has one, so it can take a single value out of a wide line.
- A reference in a file may leave out the first step of a name, as Tokens Studio does with the name of a set. This counts only if nothing has the full name. Then the set of the value that refers goes first, and after it the other sets, if only one value fits. The output lists such references under `resolved`, with the name each was resolved to: the first 20 and how many there are. Those whose name other sets have as well come first. Check these: a set for another mode may override that name, and would then show another value. If one reference leads to the next, and the file or set where this began has a later name itself with another value, the value stays open.
- `var(--color-ink)` is looked up where it stands, and then where a value applies to the whole page: `:root`, `:host`, `html` or `@theme` without a condition, in all files. If it is set in other places only, such as a dark mode, or with different values, it stays open. This holds for `:root` in two files as well, because nothing tells which comes last: files that are never used together, such as one for each mode, are still imported by one mapping. What stays open for this reason is left out and written into the project's own token file as a reference to the palette. If one variable leads to the next, the place where this began counts for each of them: a dark mode that sets one of them itself gets its own value, or the value stays open. All notations of dark, light or raised contrast are one mode here, whether a class, an attribute or a media query. A value written out for a missing variable, as in `var(--color-ink, black)`, counts only if no file has an `@import` of a file that `files` does not name.
- `unit` is for numbers without one, if the file or its documentation says what they mean.
- `refer` is for roles and other colors that must refer to the palette. With `true`, the tool looks for the one color under `color` with this value. If several have it, name the one that is meant: `"refer": "color.ink"`. That color must be taken and have the same value. Two notations of one color are the same value, but a color beyond sRGB is not the same as the sRGB color that comes close to it.

Values are converted only where the meaning stays the same. References stay references if their target is taken, and become the final value otherwise. The output counts the values that are `taken`, `left` and `open`, each entry of a list for itself, and names `problems` of the mapping. As long as a value is open or there is a problem, nothing is written and the exit code is 1. `--try` never writes. `passedOver` names what stands in the files but is no value. What cannot be converted is left out with a reason, and then stands in the rules in words or in the project's own token file.

## A new version of the original

Run the same import again, first with `--try`. The output shows under `changes` what is `new`, `changed` and `gone` since the last import. Each change has the value before and after it. Another notation of the same color is no change, except inside a shadow. A changed description is listed as `<name>.$description`. Of more than 100 names in a list the rest is only counted, under `count`. A change of the mapping counts like one of the original. There is no `changes` as long as a value is open or there is a problem, and none if no earlier import is recorded.

The record lies beside the result: `given.tokens.json` has `given.tokens.generated.json`. Keep both together, also in version control. Nobody edits the result, and no formatter may touch it. What the project adds or changes stands in its own token file, which an import never touches. After the import run `validate --system`: a name that is new in the original may be one that the project has added itself, and then needs `deviates` or another name.

| Code                   | Meaning                                                                                                     | What to do                                                                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `generated-edited`     | the result was changed by hand, or has no good record; nothing was written                                  | show the user the difference; `byHand` lists the values that differ from the recorded import, if the record is good; `detail` shows the lines. Move what should stay to the project's own file, then replace the result with `--replace` after a yes |
| `generated-replaced`   | with `--replace`: a file with edits by hand, or a damaged record, is overwritten; with `--try`, it would be | tell the user what is lost; `byHand` and `detail` as above                                                                                                                                                                                           |
| `generated-conflict`   | a link or a folder is in the way                                                                            | do what `detail` says after asking what it is; `--replace` does not help here                                                                                                                                                                        |
| `import-gone-used`     | a name is gone, but a role, another token file or a kit in the project still uses it                        | let it use another name, or add the token to the project's own file, before the import is written                                                                                                                                                    |
| `import-unchecked`     | a file could not be searched for names that are gone                                                        | repair it, or search it yourself                                                                                                                                                                                                                     |
| `import-users-unknown` | names are gone, but no system or kit was found that takes values from the file                              | name the index with `--system`, or ask the user who uses the file                                                                                                                                                                                    |

`--system` names the index, and is needed only if it is not called `design-system.json`: systems with this name and kits with a `kit.json` are found in the whole project. A role counts as used as well if the system or a part of a kit cannot do without it. Texts, graphics and websites that use a name themselves are not searched.

## Ending an import

An import ends when its original no longer counts: it goes, or stays only as a copy because a tool reads it. From now on the system itself is changed, and no new version comes in. As long as somebody else keeps the original up to date, the import stays. `join-tokens` makes one token file of the imported file and the project's own:

`join-tokens <imported file> <own file> --system <design-system.json> --out <new file.json> --project <project root>`

It takes two or more token files that follow each other in the index, and reads them in the order of the index. A token with `deviates` takes the place of the old one and loses this mark. The mark stays if a token file before the joined ones has the name too. Before the tool writes, it puts the new file in the place of the old ones and compares every token: value, type and reference have to be the same. The output has:

- the number of `tokens`, and the files that the new one `replaces`
- `deviations`: each token that lost the mark, with its reason. `moreDeviations` counts those that have no room here
- `notes`: what an old file says and the new one does not, each with `file`, `name` of the token or group, `what` and the beginning of its `text`. This is what a replaced token said (`$description`, `print`, `origin`, other `$extensions`), the reason of a `deviates` that was itself replaced, the text of a group where a later file has another one, and what stands where nobody reads it. `moreNotes` counts those that have no room here. What is missing, also in a text that is shortened, stands in the old files

The tool changes neither the index nor an old file. Do this by hand, in this order:

1. **Notes and decisions:** go through `notes`, and keep what still counts: in the new file, or as a rule. A print value or a description of the old value is often wrong for the new one, so ask. Write the reasons from `deviations` into the rules, if they are not there yet.
2. **Index:** one entry with the new file takes the place of those under `replaces`. Its `source` names the project's own source, or is left out.
3. **`sources`:** the entry of the original stays and says where the values once came from. Only `"copy": true` goes.
4. **Validate:** run `validate --system`. If there is an error, repair it, or put the index back, before anything is deleted.
5. **If the original stays as a copy,** it needs an entry in `exceptions.json`, and the mapping stays as its `compare`. A value that differs on purpose was a warning, `copy-deviates`, and is now `copy-differs`, which blocks. Do not correct it: give it a line under `leave` with the reason, and take away a line of `take` that names exactly this value. If the entry has `colors`, move the code from there to `values`, with this file under `in`. If nothing is left that has to agree, neither in `take` nor in `colors`, the file is no copy any more: take its entry out, delete the mapping, and accept its codes under `values`, with this file under `in` and the reason.
6. **Who reads the old token files?** Search the project for their names. A kit with such a file under `tokens` gets the new one, by `/cc-visuals:visuals-onboarding`. Its values can change, because those with `deviates` count now: show the user which, and run `validate --kit`. A kit without `system` reads this one file alone. If the new file refers to tokens of a file that was not joined, such a kit needs the system instead. As long as anybody reads an old file, it stays.
7. **Mapping, record and old files:** delete the mapping, unless a `compare` names it, then `*.generated.json`, then the old token files. Delete only what the user has agreed to, and what Git has without open changes, or what you have made yourself in this run; the user deletes the rest.
8. Run `validate --system` once more, and `audit --only exceptions` if there is an `exceptions.json`. Nothing may block.

The tool refuses, and writes nothing, if:

- a file is not in the index, or the index reads another one between the files
- a file has entries that nobody can read, such as `$ref`, and no later file writes them out. They would be lost, so the output names them
- the system has an error, or a token would change
- the new file exists already, lies outside the project, has the name of a record, or a record with its name lies beside it

## The table of a manual

`import.md` lies in the folder of the system. It says for each statement of a manual, or of another document with rules, where it went. Names and sections are examples:

```markdown
# Taken over from the brand manual

| Source | Document                           | Pages |
| ------ | ---------------------------------- | ----- |
| book   | Brand manual, 3rd edition, 2026-03 | 12    |
| chart  | Color chart, 2025-11               | 2     |
| notes  | Rules of the web team              | none  |

Pages without a statement: book 1, 12; chart 1

| #   | Statement                            | Source             | Place                                 |
| --- | ------------------------------------ | ------------------ | ------------------------------------- |
| 1   | The main color is slate blue         | book 3; chart 2    | `token: color.slate`                  |
| 2   | Never turn the logo                  | book 5–6 (drawing) | `rules: Logo`                         |
| 3   | The chart counts before the manual   | book 2             | `index: precedence`                   |
| 4   | Order signs from the purchasing team | book 11            | not taken over: an address for orders |
| 5   | The blue of page 4 has another code  | book 4             | question: which of the two counts     |
| 6   | Letters use the letter template      | book 7–10          | elsewhere: the template for letters   |
| 7   | Links are underlined                 | notes, section 2   | `rules: Website`                      |
```

- **Sources:** a name in one word without brackets, and the number of pages in the PDF. Pages are counted from the first page of the file, whatever number is printed on them. A document without pages has `none`, and one row at least must name it. The line below the sources names the pages without a statement; it says `none`, or is left out, if there are no such pages.
- **Source of a statement:** the name and the pages, such as `book 3, 5–7; chart 2`, with a `;` before another source. What stands in brackets is a remark. A page is either the source of a row or named as one without a statement, never both.
- **Place:** one for each row, so a statement that needs two places is two rows. `token:` needs the whole path of one token, `rules:` the heading of a section in any of the rules documents, `index:` a field that holds a value or a group with something in it, such as `precedence`, `logos.main` or `fonts[0]`, `not taken over:` the reason, and `elsewhere:` what fulfils the statement. `question` stays as long as the user has to decide; words can follow after a colon.
- **Color codes:** if the place is the token of a color, each code in the statement has to be the color of this token. Compared are `#…`, six digits behind the word HEX, three whole numbers behind the word RGB or sRGB or each behind its letter, as in `R … G … B …`, and `rgb()`, `hsl()`, `oklab()` and `oklch()`, also through references. Hex codes and whole numbers have to fit exactly; percentages and the numbers of the other notations can be rounded. CMYK, Pantone and other spellings are not compared. A code of another color, such as the paper that a color stands on, goes into a row of its own, with the token of that color or with `rules:`. If a code does not count because the user has decided so, its row names another place, such as `not taken over: page 3 counts, decided on 2026-04-02`; so a row that holds both codes becomes two.
- No cell may be empty. More columns are possible, such as the original wording of a translated rule. A `|` inside a text needs a backslash before it. The table may have several parts if each has its own head.
- **Form:** each row begins and ends with `|`, at the left edge, with an empty line below the last one. Beside the tables there is only plain text, without code blocks, HTML or comments of several lines, because these could hide a row. The check refuses them, other tables, and any line with a `|` outside of a table.

`check-import <import.md> --system <design-system.json> --project <project root>` checks all this. The exit code is 1 if there is a finding. Otherwise it is 0, also with questions: `places` counts the rows for each kind of place, `question` among them, and `uncompared` counts the rows with the token of a color in which no code could be compared, or which speak of HEX or RGB, also as `R/G/B` or `Red … Green … Blue …`, without a code of that kind that could be read, and names the first 50: compare these by eye. Whether a row says the same as the page is for a second reading to find out.

| Code             | Meaning                                                                                                                                                       | What to do                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page-missing`   | a page of a source occurs in no row, a row names a page that does not exist, a page has a row and is named as one without a statement, or no source is listed | read the page again and add its statements, or name it in the line of pages without a statement                                                                         |
| `place-unknown`  | the token, the section or the field does not exist, or the place has none of the forms above                                                                  | correct the name, or write what is missing into the system first                                                                                                        |
| `color-differs`  | a statement gives a color code, and the token that its row names has another color, or the code has a digit too few or too many                               | read the page again and correct the token or the row; give the code of another color its own row; if both codes are meant for this color, ask the user which one counts |
| `row-incomplete` | a cell is empty or missing, a source cannot be read, a table has other columns than the two above, or a line could be a lost row or hide one                  | do what `detail` says                                                                                                                                                   |
