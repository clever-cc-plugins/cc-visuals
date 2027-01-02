# Design system format

_Last updated: 2027-01-02_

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
- A token cannot be a group at the same time: for a base color with steps, give the base a name of its own, such as `color.slate.base`. Names that become the same CSS variable, such as `color.slate.500` and `color.slate-500`, are an error too. If the file is an original that must stay untouched, make a corrected copy of it with `import-values`, see "Imports". The index names the copy, without `"copy": true`, and its entry in `sources` names the original under `from` and the correction under `what`.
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

**Mapping them to the names of a project:** where both use the same name, such as `--color-text`, delete the line of the project, because a variable that refers to itself has no value. If parts of a page set `data-theme` or `data-world`, write the mapping for `:root, [data-theme], [data-world]`, or these parts keep the colors of the page.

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

### Imports

How values are taken over from a JSON, YAML or CSS file, and statements from a manual, stands in `import-format.md`.

## Exceptions

Some files that hold values of the system have to stay beside it, because a tool needs exactly this file. Some colors and fonts in the project are right although the system does not have them. `exceptions.json` beside the index records both, each with its reason. Kits and the website theme never read it, and a system without exceptions has no such file. All names here are examples, and where a color stands by its name, the files of a project mostly have a hex code, which is written here in the same way:

`design-system/exceptions.json`:

```json
{
  "files": [
    {
      "file": "../templates/pdf/base.css",
      "kind": "copy",
      "compare": "compare-pdf.json",
      "why": "The PDF tool reads only this file",
      "asOf": "2026-04-02"
    },
    {
      "file": "../scripts/chart.py",
      "kind": "copy",
      "colors": { "midnightblue": "color.ink", "orange": "color.signal" },
      "why": "The script draws without a style sheet"
    },
    {
      "file": "../templates/letter.dotx",
      "kind": "unread",
      "why": "Letters are written in Word",
      "asOf": "2026-04-02"
    }
  ],
  "values": [
    {
      "value": "crimson",
      "in": ["../icons/partner/**"],
      "why": "Logo colors of a partner"
    }
  ]
}
```

- All paths start at the folder of the index and stay in the project. An absolute path is an error. `why` is required. `asOf` is the day on which somebody last looked at the entry. Other fields are errors, and so is a file with two entries.
- **`copy`:** the values in the file have to be those of the system. Exactly one of two fields says which value belongs to which token.
- **`compare`** names a mapping as in `import-format.md`, for JSON, YAML, the head of a Markdown file and custom properties in CSS. It is only read, nothing is made with it, so several values may have the same token under `to`, and `refer` has no effect. As in an import, every value needs a line under `take` or, with a reason, under `leave`. The mapping has to name the file of the entry under `files`, and can serve several entries. `values <file>` shows the names for `from`. In CSS and Markdown, colors where no mapping reaches, such as the value of `color` in a rule, have to be colors of the system or accepted under `values`. Sizes in rules are not compared.
- **`leave`** covers only the value that it names, not the same color elsewhere in the file. Write it also for what stands beside the values: another mode under `$extensions` (`a.$extensions`), or a style sheet behind `@import` that the mapping does not name (`@import`). `**` covers these too. In other modes, numbers without a unit and fonts are not noticed, and with `colors` no `@import` is.
- **`colors`** gives each color code and its token, for ordinary style sheets and scripts. Every color in the file has to stand here or be accepted under `values`, also one that the system has: otherwise nobody would notice when its token changes. Transparency is not compared. Colors are found as in finished work: a code of three digits in a script is not noticed unless it is listed here, and sizes are not compared. In scripts, these are not noticed either: colors as three numbers such as `(255, 0, 0)`, numbers such as `0xff0000`, digits without `#`, and color names.
- **In both ways**, white and black by name count as colors. A font family has to be in the system or accepted under `values`. A mere change of transparency, such as `rgba($ink, .5)`, and a look-up, such as `color("ink")`, need nothing: the color is checked where it is written.
- **Calculated colors**, such as `darken($ink, 10%)`, `mix()`, `color-mix()` or `rgb(from …)`, and `lab()`, `lch()`, `hwb()` and `color()` cannot be compared. All of them in one file are one finding with their number and up to three examples. Look at them, then give each an entry under `values`, with the call as the finding shows it as `value` and the file under `in`; the next run names the next ones. Case and spaces make no difference. If there are too many, make the file `unread`. Calculations in scripts, with functions of the project, or with signs such as `@ink * 2` are not noticed, and neither is a variable with three numbers such as `26, 26, 38`.
- **Imports:** a mapping counts as the mapping of an import if it is called `import.json`, or if its `source` names an entry of `sources` in the index. An import with another name needs `source`; otherwise its files are not known as sources, and a value that the system replaces on purpose blocks.
- Another notation is no difference: a hex code in capital letters or the same color as `rgb()`, `0.2s` and `200ms`. The numbers of `hsl()`, `oklab()` and `oklch()` may be rounded, but only as far as nobody can see it: the two colors may be 1 apart in OKLab, on a scale of 100. So a strong green in `oklch()` whose red channel is painted with 40 instead of 0 can still count as its token. Other units and other lists of fonts are a difference: `8px` is not `0.5rem`. If the file needs them, name the value under `leave` with the reason.
- **`unread`:** a file that the tool cannot compare, such as an Office template. It is only named.
- **`values`:** a color in any notation, or one font family, that is accepted at the places under `in`, and nowhere else. Its transparency is not compared. `*` stands for a part of one step, and `**` for any number of steps. A folder needs `/**` behind it.

What is wrong in `exceptions.json` or in a mapping is an error with its place. The comparison gives these findings; the first three block. A copy counts as equal only if it has none of them.

| Code                 | Meaning                                                                                                                                                                                                                                                  | What to do                                                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `copy-differs`       | a value of a copy is not the one of its token; `detail` has both                                                                                                                                                                                         | correct the file. With `colors`, write the new code there as well. If the file is right, the system changes, after a yes                     |
| `copy-unknown-token` | the mapping or `colors` names a token that the system does not have, or under `colors` one that is no color                                                                                                                                              | correct the name; if the token was renamed, take the new one                                                                                 |
| `copy-unchecked`     | a copy, its mapping or another file of the mapping cannot be read                                                                                                                                                                                        | repair the file or the path. If that is not possible, compare by eye and make the copy `unread`                                              |
| `copy-uncovered`     | something in a copy is not compared: a value without a line or in a notation that cannot be read, another mode, an `@import`, a color or font that is not listed, a line or a code of `colors` that fits nothing any more, or the file as a whole        | add a line, or `leave` with the reason; add the color to `colors` or `values`; take out what is gone. What cannot be read is compared by eye |
| `copy-deviates`      | the file is also the source of this very value: a token file of the index that holds the token, or a file from which an import takes the value to the token or to one that it refers to. It still has the value that the system replaces with `deviates` | leave the file as it is. Find out who still reads the old value there, and tell the user, or let them read the system                        |
| `exception-gone`     | the file of an entry is gone, a place under `in` fits no file, or an accepted value stands nowhere at its places                                                                                                                                         | take out the entry or the place, or correct the path. If `detail` names files that could not be searched, look there first                   |
| `exception-unread`   | all files of the kind `unread`, with their dates                                                                                                                                                                                                         | look at each, or at a picture of it, and write the date into `asOf`                                                                          |

## Auditing

`audit --system <design-system.json> --project <project root>` checks a system that loads, and compares the project with it. It changes nothing. The answer has up to three parts besides `version` and the `warnings` of `validate`:

- **`exceptions`:** the findings of the table under "Exceptions", those that block first, and for each copy whether it is `equal` and how many of its values are `known`, that is, were compared.
- **`system`:** the findings of the table below. `rules` and `kits` are the documents and design kits that were looked at. `skipped` names kits and systems that were not looked at, such as one that Git ignores or that is a repository of its own, and places where nobody could look for one, such as a closed folder; each has the reason in `why`. Look there yourself before you take a name out of the system. `notSearched` says what is not seen in the rules: codes of three or four digits in a sentence without a word for a color before them, such codes in a table or in code if they can also be a number or a word and nothing there says that they are colors, white and black by name, colors as plain numbers such as CMYK or Pantone, pictures, and font families.
- **`work`:** colors and font families in the text files of the project that the system does not have, the most frequent first. Each has the number of places (`count`) and `files`, and the first `places`; a color also has the `folders` with most places, the `nearest` color of the system with the distance, and `written` if it stands there in another form than `hex`. These are no findings: what they mean has to be judged. Transparent forms of a color of the system count as known. `skipped` names what could not be searched, or is ignored by Git, and why. `notSearched` says what the search cannot read.

These places are no finished work, and nobody searches them for wrong colors. `leftOut` names the folder of the system, its token files and rules documents, files with an entry in `exceptions.json`, the folder of each design kit, and other design systems. `sources` names the files that the mapping of an import reads. If the system or a kit lies in the root of the project, only its index or `kit.json` is left out there, with the register, the token files and the rules of the system, and `audit.md`, `import.md` and `drafts/` beside the index. A `kit.json` without `schema`, `system`, `tokens` and `frames` belongs to another tool and does not count. Kits and systems in folders that the search leaves out, such as `dist` or what Git ignores, do not count either, but `skipped` of the part `system` names them. If the index of another system cannot be read, its files do count as finished work, and `skipped` of the part `work` says so.

The answer stays below 20 kB, so that nobody gets only its beginning. What blocks has room first, then warnings, then the work. If something is missing, `cut` says so at the beginning. Of a list that ends early, `more`, `moreFonts`, `moreSkipped` and so on, or a finding with an empty `text`, have the number of the rest. Long texts are shortened only if there is no room, always in the middle, with the number of signs that are missing; the advice at the end stays.

Options:

- `--only system`, `--only exceptions` or `--only work` gives one part, and can be used more than once. With much drift, more of each part is shown in this way.
- `--in <file or folder>` narrows the work, and only that. It can be used more than once. The path starts where the command runs, as all paths do. A folder that Git ignores is searched if it is named here.
- `--out <file.json>` writes everything into a new file, with every place. The file is full of color codes, so put it outside the project or into the folder of the system; anywhere else the next audit takes it for finished work.

The command ends with 1 if the system does not load, if something is wrong in `exceptions.json`, or if a finding blocks, and otherwise with 0. Of the findings, only those about exceptions can block. Colors and fonts in the work never do.

Distances are measured in OKLab, on a scale of 100.

| Code              | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                       | What to do                                                                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rule-color`      | a color code in a rules document is the color of no token; `detail` has the document, the line, the section and the nearest token. Codes under Decisions and Open points count as well. Codes of three or four digits count behind a word for a color or HEX, and in tables and code, unless they look like a ticket or the name of an element. Also: a color in a notation that cannot be compared, such as `lab()`, or a rules document that cannot be read | name the token instead, or add one. A code that stands there on purpose, such as a rejected value, is accepted for this document under `values`                        |
| `colors-alike`    | tokens under `color` with different values are less than 1 apart; a group of them is one finding. References, deprecated names and colors with different transparency are not compared                                                                                                                                                                                                                                                                        | keep one and let the others refer to it, or move them apart                                                                                                            |
| `token-unused`    | a remark, one for all: tokens under `color` that are named nowhere that was looked at. That is the other tokens, the rules documents, the design kits with their samples, and the exceptions; `detail` says which. In the rules, the plain name in any spelling counts too, such as "Slate 300", and the name of a group or a range counts for all its steps. Websites and finished work are not asked                                                        | nothing, if the color belongs to the brand. Otherwise search the websites and the work for it, and ask what it is for. An old name can go when nobody uses it any more |
| `font-file`       | a font without a file that is not marked with `"installed": true`, or without `license`                                                                                                                                                                                                                                                                                                                                                                       | add what is missing to its entry under `fonts`                                                                                                                         |
| `deprecated-used` | a token that is not deprecated itself, or a kit, still refers to a deprecated name; `detail` says who                                                                                                                                                                                                                                                                                                                                                         | let them use the new name                                                                                                                                              |
| `kit-unread`      | a file of a design kit cannot be read, so nobody knows what it uses                                                                                                                                                                                                                                                                                                                                                                                           | repair the file and run the audit again                                                                                                                                |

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
