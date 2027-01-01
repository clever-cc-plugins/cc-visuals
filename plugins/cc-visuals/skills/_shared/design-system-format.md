# Design system format

_Last updated: 2027-01-01_

A design system is a folder in the user's project. It says what a person or a company looks like, once and for everything: posts, graphics, documents and websites. A design kit can take its colors, fonts, logos and icons from it, and a website theme is generated from it. The plugin holds no look of its own: when a value is missing, `validate` names the field, and nothing is filled in silently.

| File                        | Holds                                                   |
| --------------------------- | ------------------------------------------------------- |
| `design-system.md`          | The rules in words; registered as context               |
| `design-system.json`        | The index: where everything lies, fonts, logos, worlds  |
| `system.tokens.json`        | The values as DTCG 2025.10 tokens                       |
| `import.json`               | The mapping of an import, if values come from a file    |
| `*.generated.json`          | The record of an import, beside the file that it made   |
| `import.md`                 | Where each statement of a brand manual went             |
| `fonts/`, `logo/`, `icons/` | Only what has no better place in the project            |
| `original/`                 | Files with values from outside the project, unchanged   |
| `overview/`                 | The approved overview sheet: its source and its picture |
| `website/`                  | What a coding agent needs to build the website          |

Only the index has a fixed form. Its paths are relative to its own folder and may point to files elsewhere in the project, so a token file or a document with rules that exists already stays where it is. Files outside the project are refused. A system that lives in another repository is a copy inside the project, and `sources` says where the original is.

Check a system with the tool command from the SKILL.md: `validate --system <design-system.json> --project <project root>`.

## The index

`design-system/design-system.json`:

```json
{
  "schema": 1,
  "version": "1.0.0",
  "rules": ["design-system.md"],
  "tokens": [{ "file": "system.tokens.json", "source": "own" }],
  "sources": {
    "chart": {
      "what": "Color chart of the agency",
      "from": "chart-2025.pdf",
      "asOf": "2025-03"
    },
    "own": { "what": "Decisions of this project" }
  },
  "precedence": ["chart", "own"],
  "fonts": [
    {
      "family": "Sample Sans",
      "file": "fonts/SampleSans.ttf",
      "weight": "300 700",
      "style": "normal",
      "license": "OFL-1.1",
      "use": ["website", "documents"]
    }
  ],
  "logos": {
    "main": { "file": "logo/logo.svg", "alt": "Name", "ground": "light" },
    "main-light": {
      "file": "logo/logo-light.svg",
      "alt": "Name",
      "ground": "dark"
    }
  },
  "icons": { "dir": "icons", "license": "MIT" },
  "worlds": {
    "main": {
      "use": "Everything without a topic of its own",
      "modes": ["light", "dark"],
      "logos": { "dark": { "main": "main-light" } }
    }
  },
  "defaultWorld": "main"
}
```

All values are examples. Required are `schema`, `version`, `rules`, `tokens`, `fonts`, `worlds` and `defaultWorld`.

- `version`: raise it whenever the look changes.
- `rules`: one or more Markdown files. Several are fine when a project keeps the rules for one topic in a file of their own.
- `tokens`: one or more token files, read together. `source` names an entry of `sources`. See "Several token files" below.
- `sources`: where parts of the system come from. `what` is required. `from` says where the original is, `asOf` how old this state is, and `"copy": true` marks a file whose original is kept elsewhere. Such a copy stays untouched.
- `precedence`: names from `sources`, the most reliable first. It guides people and skills when two sources differ. The tool never picks a value by it.
- `fonts`: one entry per file, as in a kit. `weight` is one number, or a range for a variable font. `license` records what the user said about the font. A font that must not lie in the project has `"installed": true` instead of `file`. `use` lists in words what the font is for.
- Licence files: put the text of the licence beside the font, or in the folder above it. The website theme takes it along. It finds the usual names in any case, `OFL`, `UFL`, `LICENSE`, `LICENCE`, `COPYING` and `FONT-LICENSE`, also with a version or a licence name behind them, such as `OFL-1.1` or `LICENSE-MIT`, and either without an extension or with `.txt`, `.md`, `.html` or `.pdf`. In the root of the project only names with `OFL`, `UFL` or `FONT` count, because a plain `LICENSE` there is that of the project. A font without a licence file is named when the theme is made.
- `fallbackFonts`: families from `fonts` that step in, in this order, for characters the main font lacks.
- `logos`: named variants, each with `alt`. `ground` is `light` or `dark` and says on which ground this variant stands. Leave `logos` out when there is no logo; never make one up.
- `icons`: a folder with one SVG per icon, its `license`, and with `tags` a JSON file of search words per icon, `{ "anchor": ["ship", "port"] }`.
- `worlds`: color sets with a meaning, such as a topic or a person. Most systems have one. `use` is one sentence about when it applies. `modes` holds `light`, `dark` or both; a look that lives on one ground needs one mode only. `logos` says for each mode which logo a name means there.
- `defaultWorld`: the world without a request.

## Tokens

`design-system/system.tokens.json`:

```json
{
  "color": {
    "$type": "color",
    "ink": {
      "$value": { "colorSpace": "srgb", "components": [0.1, 0.1, 0.15] }
    },
    "stone": {
      "$value": { "colorSpace": "srgb", "components": [0.35, 0.36, 0.4] }
    },
    "mist": {
      "$value": { "colorSpace": "srgb", "components": [0.78, 0.8, 0.84] }
    },
    "paper": {
      "$value": { "colorSpace": "srgb", "components": [0.98, 0.98, 0.97] }
    },
    "signal": {
      "$value": { "colorSpace": "srgb", "components": [0.95, 0.6, 0.2] },
      "$description": "The brand color. Never as text on paper: 2.1:1.",
      "$extensions": {
        "cc-visuals": {
          "origin": "given",
          "print": {
            "cmyk": [0, 45, 85, 0],
            "pantone": "Sample 100 C",
            "source": "chart"
          }
        }
      }
    },
    "signal-deep": {
      "$value": { "colorSpace": "srgb", "components": [0.5, 0.26, 0.02] },
      "$extensions": { "cc-visuals": { "origin": "derived" } }
    },
    "orange": { "$value": "{color.signal}", "$deprecated": "Use color.signal" }
  },
  "role": {
    "$type": "color",
    "main": {
      "light": {
        "surface": { "$value": "{color.paper}" },
        "field": { "$value": "{color.paper}" },
        "text": { "$value": "{color.ink}" },
        "muted": { "$value": "{color.stone}" },
        "accent": { "$value": "{color.signal-deep}" },
        "on-accent": { "$value": "{color.paper}" },
        "line": { "$value": "{color.stone}" },
        "brand": { "$value": "{color.signal}" },
        "on-brand": { "$value": "{color.ink}" }
      },
      "dark": {
        "surface": { "$value": "{color.ink}" },
        "field": { "$value": "{color.ink}" },
        "text": { "$value": "{color.paper}" },
        "muted": { "$value": "{color.mist}" },
        "accent": { "$value": "{color.signal}" },
        "on-accent": { "$value": "{color.ink}" },
        "line": { "$value": "{color.mist}" }
      }
    }
  },
  "font": {
    "$type": "fontFamily",
    "body": { "$value": ["Sample Sans", "sans-serif"] }
  },
  "size": {
    "$type": "dimension",
    "web": {
      "title": {
        "phone": { "$value": { "value": 32, "unit": "px" } },
        "desktop": { "$value": { "value": 48, "unit": "px" } }
      }
    }
  },
  "measure": { "$type": "number", "body": { "$value": 66 } },
  "shadow": {
    "$type": "shadow",
    "box": {
      "$value": {
        "color": {
          "colorSpace": "srgb",
          "components": [0, 0, 0],
          "alpha": 0.2
        },
        "offsetX": { "value": 0, "unit": "px" },
        "offsetY": { "value": 2, "unit": "px" },
        "blur": { "value": 6, "unit": "px" },
        "spread": { "value": 0, "unit": "px" }
      }
    }
  },
  "duration": {
    "$type": "duration",
    "quick": { "$value": { "value": 150, "unit": "ms" } }
  },
  "easing": {
    "$type": "cubicBezier",
    "out": { "$value": [0.2, 0, 0, 1] }
  }
}
```

| Path                                                 | Type          | Holds                                                                                                                                                       |
| ---------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color.<name>`                                       | `color`       | The palette, with steps if there are any: `color.slate.300`                                                                                                 |
| `role.<world>.<mode>.<role>`                         | `color`       | What a color is for. Always a reference, never a value                                                                                                      |
| `font.<use>`                                         | `fontFamily`  | The family for body text, titles, code and so on                                                                                                            |
| `size.web.<level>.phone`, `size.web.<level>.desktop` | `dimension`   | Type sizes on the smallest and the largest screen; the theme makes the fluid value from both                                                                |
| `weight.<use>`                                       | `fontWeight`  | Weights                                                                                                                                                     |
| `leading.<use>`                                      | `number`      | Line heights as a multiple of the type size                                                                                                                 |
| `tracking.<use>`                                     | `number`      | Letter spacing as a multiple of the type size: -0.02 is `-0.02em`. A fixed length, with the type `dimension`, is possible as well                           |
| `measure.<use>`                                      | `number`      | Longest line of text, in characters (the CSS unit `ch`)                                                                                                     |
| `space.<name>`                                       | `dimension`   | Spacing                                                                                                                                                     |
| `radius.<name>`                                      | `dimension`   | Corners                                                                                                                                                     |
| `shadow.<name>`                                      | `shadow`      | Shadows, one or a list                                                                                                                                      |
| `duration.<name>`                                    | `duration`    | Lengths of transitions, in `ms` or `s`                                                                                                                      |
| `easing.<name>`                                      | `cubicBezier` | Their course: four numbers, the first and the third from 0 to 1                                                                                             |
| `chart.<name>`                                       | `color`       | Colors for charts. The `palettes` of a kit refer to them                                                                                                    |
| `status.<state>.<mode>.<part>`                       | `color`       | Colors for states such as an error: `area`, `line` and `text`, for each mode the system has. The `palettes` of a kit and the roles of a state refer to them |
| `print.<name>`                                       | `color`       | Only for a color from an untouched original: refers to the color and holds its print values, see below                                                      |

- Dimensions know only `px` and `rem`. Measures in mm or pt stand in the rules in words, and in the templates of the kit.
- Colors in sRGB, HSL, OKLab and OKLCH are converted; any other color space needs a `hex` value. A color that sRGB cannot show is cut off to the nearest value per channel, as browsers do.
- `typography` tokens are read as well, except for their `letterSpacing`, which belongs under `tracking`. Other types and entries without a `$value` stay in the file, and `validate` lists them under `warnings`.
- A token cannot be a group at the same time: for a base color with steps, give the base a name of its own, such as `color.slate.base`. Names that become the same CSS variable, such as `color.slate.500` and `color.slate-500`, are an error too. If the file is an original that must stay untouched, make a corrected copy of it with `import-values`, see below. The index names the copy, without `"copy": true`, and its entry in `sources` names the original under `from` and the correction under `what`.
- `hex` in a color has six digits. Transparency stands in `alpha`.
- References have the form `{color.ink}`, also from one file to another. The forms `$ref` and `$extends` of the standard are not read, and `validate` names each place under `warnings`. Write a token with `$ref` out in a later file of the project; it needs no `deviates`, and the warning goes away.
- `$description` of a color says what it must not do, with the measured contrast.
- An old name that must keep working is a reference with `$deprecated`: `true`, or the new name in words. It can stand on a group as well.

### Variables of the website theme

The theme gives each token one CSS variable. Everything that CSS does not allow in a name becomes a hyphen, also the dots: `color.slate.300` is `--palette-slate-300`.

| Token path                                                                                                            | Variable                                                            |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `role.<world>.<mode>.<role>`                                                                                          | `--color-<role>`, following world and mode                          |
| `status.<state>.<mode>.<part>`                                                                                        | `--status-<state>-<part>`, following the mode                       |
| `color.<name>`                                                                                                        | `--palette-<name>`                                                  |
| `chart.<name>`                                                                                                        | `--chart-<name>`                                                    |
| `font.<use>`                                                                                                          | `--font-<use>`: the family, the `fallbackFonts`, the generic family |
| `size.web.<level>.phone` and `size.web.<level>.desktop`                                                               | `--size-<level>`: one fluid value from both                         |
| `measure.<use>`                                                                                                       | `--measure-<use>`, in `ch`                                          |
| `tracking.<use>`                                                                                                      | `--tracking-<use>`, a number in `em`                                |
| `weight.<use>`, `leading.<use>`, `space.<name>`, `radius.<name>`, `shadow.<name>`, `duration.<name>`, `easing.<name>` | the same path: `--weight-<use>`, `--space-<name>` and so on         |

`print.<name>` and names marked `$deprecated` have no variable. Any other token is named when the theme is made. Two tokens that would get the same variable are an error, and so is a missing role for websites. A family in `font.<use>` must be in `fonts` or be a generic family of CSS.

In a kit, a letter spacing as a number has no unit: `letter-spacing: calc(var(--tracking-title) * 1em)`.

### What stands in `$extensions`

Under `"cc-visuals"`, all of it optional:

| Field      | Meaning                                                                                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `origin`   | `given` (from the user or an official source), `measured` (read from a picture or a page) or `derived` (worked out by the plugin). The rules mark derived values until somebody confirms them |
| `print`    | `cmyk`, `pantone` and `source`, a name from `sources`. Only recorded, never calculated: a calculated value would pass for an official one                                                     |
| `deviates` | The reason why this token replaces one of the same name in an earlier file                                                                                                                    |

If the color itself stands in a copy that must stay untouched, its print values stand in the project's own file, on a token that refers to it: `print.<name>` with the value `{color.<name>}`.

### Several token files

The files are read together, in the order of `tokens`. A copy of an original stays untouched, and what the project adds lies in a file beside it. The same token in two files is an error, unless the one in the later file has `deviates` with a reason; then the later one applies. A token in one file cannot be a group in another. What a group says, such as its `$type`, holds for its own file only.

### Importing values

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
- `to`: a path of the table above. `$1` to `$9` are what `*`, `{a,b}` and `**` stood for, in their order. The signs `.`, `{`, `}` and `$` in a name become a hyphen.
- A pattern that fits a list of simple values takes it as one value, such as a list of fonts. `.*` behind it takes the entries.
- One value can have several places. `leave` counts only what no line of `take` uses, and needs a reason. A line of `leave` without `*`, `**` or `{a,b}` goes before every line of `take` that has one, so it can take a single value out of a wide line.
- A reference in a file may leave out the first step of a name, as Tokens Studio does with the name of a set. This counts only if nothing has the full name. Then the set of the value that refers goes first, and after it the other sets, if only one value fits. The output lists such references under `resolved`, with the name each was resolved to: the first 20 and how many there are. Those whose name other sets have as well come first. Check these: a set for another mode may override that name, and would then show another value. If one reference leads to the next, and the file or set where this began has a later name itself with another value, the value stays open.
- `var(--color-ink)` is looked up where it stands, and then where a value applies to the whole page: `:root`, `:host`, `html` or `@theme` without a condition, in all files. If it is set in other places only, such as a dark mode, or with different values, it stays open. This holds for `:root` in two files as well, because nothing tells which comes last: files that are never used together, such as one for each mode, are still imported by one mapping. What stays open for this reason is left out and written into the project's own token file as a reference to the palette. If one variable leads to the next, the place where this began counts for each of them: a dark mode that sets one of them itself gets its own value, or the value stays open. All notations of dark, light or raised contrast are one mode here, whether a class, an attribute or a media query. A value written out for a missing variable, as in `var(--color-ink, black)`, counts only if no file has an `@import` of a file that `files` does not name.
- `unit` is for numbers without one, if the file or its documentation says what they mean.
- `refer` is for roles and other colors that must refer to the palette. With `true`, the tool looks for the one color under `color` with this value. If several have it, name the one that is meant: `"refer": "color.ink"`. That color must be taken and have the same value. Two notations of one color are the same value, but a color beyond sRGB is not the same as the sRGB color that comes close to it.

Values are converted only where the meaning stays the same. References stay references if their target is taken, and become the final value otherwise. The output counts the values that are `taken`, `left` and `open`, each entry of a list for itself, and names `problems` of the mapping. As long as a value is open or there is a problem, nothing is written and the exit code is 1. `--try` never writes. `passedOver` names what stands in the files but is no value. What cannot be converted is left out with a reason, and then stands in the rules in words or in the project's own token file.

### A new version of the original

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

### The table of a manual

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

## Roles

Kit and website use the same names, and the tokens under `role` are the only place that assigns them. Every mode of every world needs the first seven.

| Role           | Needed for   | Meaning                                                                                            |
| -------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| `surface`      | everything   | The ground. It must not be transparent                                                             |
| `field`        | everything   | A soft area on the surface                                                                         |
| `text`         | everything   | Text                                                                                               |
| `muted`        | everything   | Less important text, still readable                                                                |
| `accent`       | everything   | The color that leads the eye, readable as text                                                     |
| `on-accent`    | everything   | Text on the accent                                                                                 |
| `line`         | everything   | Lines that carry a meaning, such as the border of a control                                        |
| `link`         | websites     | Links                                                                                              |
| `link-visited` | websites     | Links the reader has followed                                                                      |
| `focus`        | websites     | The mark of what the keyboard would use                                                            |
| `raised`       | only if used | An area that lies above the surface, such as a menu                                                |
| `brand`        | only if used | The brand color in its original value, for areas and large shapes, when it is too weak as `accent` |
| `on-brand`     | only if used | Text on the brand color                                                                            |
| `line-soft`    | only if used | A quiet divider without a meaning. Its contrast is never checked                                   |
| `accent-hover` | only if used | The accent under the pointer                                                                       |
| `code-field`   | only if used | The ground of code                                                                                 |
| `code-text`    | only if used | Code                                                                                               |
| `<state>-area` | only if used | The ground of a message about a state: `error-area`                                                |
| `<state>-line` | only if used | Its border or sign                                                                                 |
| `<state>-text` | only if used | Its text                                                                                           |

A system may have further roles that its kit needs.

`validate` calculates the contrast in every world and mode and names each weak pair under `warnings`:

| Pair                                                                                 | Needed |
| ------------------------------------------------------------------------------------ | ------ |
| `text`, `muted`, `accent`, `link`, `link-visited` on `surface`, `field` and `raised` | 4.5:1  |
| `on-accent` on `accent` and `accent-hover`, `on-brand` on `brand`                    | 4.5:1  |
| `code-text` on `code-field`, `<state>-text` on `<state>-area`                        | 4.5:1  |
| `text` on `area` of a state under `status`, in the same mode                         | 4.5:1  |
| `line` and `focus` on `surface`, `field` and `raised`                                | 3:1    |

A translucent color counts as it is seen on its ground. For a kit a weak pair stays a warning, but a website theme is not made with it. If a brand color is too weak for text, keep it unchanged as `brand` and take a darker or lighter relative with the same hue as `accent` and `link`, with the origin `derived`.

## The rules document

`design-system.md` has these sections. Leave out a section without content, so that a small system is a short document.

| Section          | Holds                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| Basis            | Purpose, audience, character, what the look must never be                                                             |
| Color            | Meaning, proportion, limits, worlds and how they differ or behave differently, light and dark                         |
| Type             | Roles, pairing, sizes and rules per medium, what steps in for missing characters or a font that is not there          |
| Signature shapes | Measurements relative to the title or the page, how often per piece, which shapes are out of date                     |
| Loudness         | What an opening, a chapter and plain text may do                                                                      |
| Occasions        | Tone for factual, personal or festive pieces                                                                          |
| Logo             | Variants, clear space, smallest size, which one on which ground                                                       |
| Icons            | Set, line width by size, replacement set                                                                              |
| Images           | Photos and illustrations: subject, cut, treatment, marking of generated pictures                                      |
| Words in designs | Tone, spelling of the name, capital letters                                                                           |
| Outputs          | One part each: website with its parts and page types, documents, graphics, posts, share images, slides, Office, print |
| Do and don't     | Only what this look would really get wrong                                                                            |
| Decisions        | Date, who, what, why; deliberate deviations from an original                                                          |
| Open points      | Contradictions waiting for somebody's answer, derived rules nobody has confirmed yet, parts that are missing          |

A rule names its source if it has one. Rules that nobody can check or follow ("modern, but timeless") are not written down. Values stand in the tokens; the rules name them instead of repeating them.
