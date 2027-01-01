# Design kit format

_Last updated: 2027-01-01_

A design kit is a folder in the user's project. It holds everything that makes output look like that project. The plugin holds no look of its own: when a kit lacks a value, `validate` names the field, and nothing is filled in silently.

| File                                  | Holds                                                       |
| ------------------------------------- | ----------------------------------------------------------- |
| `kit.md`                              | Rules in words and preferences; registered as context       |
| `kit.json`                            | Settings, paths, color worlds, frames                       |
| `kit.tokens.json`                     | Colors, type and spacing as DTCG 2025.10 tokens             |
| `frames/<id>.html`, `frames/<id>.css` | One frame each                                              |
| `documents/`                          | HTML parts and stylesheets of the document templates        |
| `samples/`                            | Sample pieces, graphics and documents with approved renders |
| `import.md`                           | Where each rule went that was taken over into the kit       |

What a skill needs: posts need `frames`, graphics in texts need `graphics`, PDF documents need `documents`. A kit has at least one of them. Everything else is shared.

Check a kit with the tool command from the SKILL.md: `validate --kit <dir> --project <project root>`.

## kit.json

```json
{
  "schema": 1,
  "version": "1.0.0",
  "tokens": "kit.tokens.json",
  "margin": 80,
  "minDistance": 12,
  "fonts": [
    {
      "family": "Kit Sans",
      "file": "../brand/KitSans.woff2",
      "weight": "200 800",
      "style": "normal",
      "license": "OFL-1.1"
    }
  ],
  "logos": { "main": { "file": "../brand/logo.svg", "alt": "Company name" } },
  "icons": { "dir": "../brand/icons", "license": "MIT" },
  "worlds": {
    "day": {
      "bold": {
        "surface": "{color.night}",
        "text": "{color.paper}",
        "muted": "{color.mist}",
        "accent": "{color.signal}",
        "on-accent": "{color.night}",
        "line": "{color.mist}"
      }
    }
  },
  "defaultWorld": "day",
  "frames": {
    "poster": {
      "role": "bold",
      "html": "frames/poster.html",
      "css": "frames/poster.css",
      "titleSteps": [88, 76, 66]
    }
  }
}
```

All values above are examples. Everything here is required for posts, except `logos` and `icons`. The part for graphics follows below. Without frames, `frames` and `margin` are left out.

- `version`: raise it whenever the look changes. Every finished post records it.
- `margin`: distance in px that text keeps from every edge of the canvas.
- `minDistance`: distance in px that visible letters keep from shapes and box edges. A label that sits on a connector needs a small value, around 12.
- `fonts`: one entry per file. The fonts must cover the script of every language the project posts in; a character that is missing stops the export. `weight` is one number, or a range for a variable font. `license` records what the user said about the font. Never download or copy a commercial font. A font that must not lie in the project is named by its family with `"installed": true` instead of `file`; on a machine without it the run stops, and no similar font steps in.
- `logos`: any number of named variants, for example one for dark and one for light surfaces. Leave it out when there is no logo; never make one up. The name can stand in the frame as text.
- `icons`: a folder with one SVG per icon. A page uses `<i data-icon="name"></i>`. `tags` may name a JSON file with search words per icon, `{ "anchor": ["ship", "port"] }`, which the command `icons` searches together with the names. The files draw with `currentColor`, so that an icon can take any color of the kit; a color fixed in a file is refused.
- `worlds`: named color sets. Each one assigns roles to tokens, separately for bold and quiet frames. Required roles are `surface`, `text`, `muted`, `accent`, `on-accent` and `line`; add more when a frame needs them. A value is always a reference to a color token, never a color. A world can also have `use`, one sentence about when it applies, and `logos`, which says which logo a name means in this world: `{ "main": "main-light" }`.
- `frames`: `role` is `bold` (single image, cover, statement, closing) or `quiet` (detail page). `titleSteps` are title sizes from large to small; the tool takes the first that fits.

## A kit with a design system

When the project has a design system (`design-system-format.md`), the kit refers to it and takes the shared values from there. Nothing is copied, so a change in the system reaches the kit at once. This is an excerpt with the fields that differ; `schema`, `version`, `minDistance` and the parts for frames, graphics and documents stand in the kit as without a system.

```json
{
  "system": "../design-system/design-system.json",
  "worlds": {
    "main": {
      "bold": { "mode": "dark" },
      "quiet": { "mode": "light", "surface": "{color.mist}" },
      "graphic": { "mode": "light" },
      "document": { "mode": "light", "band": "{role.main.dark.surface}" }
    }
  },
  "defaultWorld": "main"
}
```

- `system`: the path to the index of the system, inside the project. Errors of the system appear with the prefix `system: `, and the kit is only checked further when there are none.
- `fonts`, `fallbackFonts`, `logos` and `icons` come from the system. Naming them in the kit as well is an error, and so is `logos` in a world.
- `worlds`: every world of the kit has to exist in the system; the kit need not use all of them. Each part names a `mode` that this world has there, and gets all its roles and the logos for that mode. Beside `mode`, single roles can be added or replaced for this part, as references to tokens of the system. `use` comes from the system unless the kit has a sentence of its own.
- `palettes` stay in the kit and refer to tokens of the system, such as `{chart.1}` or `{status.error.light.area}`. A palette holds for all worlds, so take states in the mode of the graphics.
- `graphics.font` stays in the kit too and names a family from the `fonts` of the system.
- `kit.md` names the rules of the system and holds only what is special to this kit.
- `defaultWorld` stays a choice of the kit and is required, as without a system.
- `tokens` may be left out. A file of the kit's own holds only measures that its frames alone need. They may refer to tokens of the system. A color, a shadow or a name that the system already has is an error there, also when it is marked as a deviation. What the file holds in a form nobody reads is listed in a warning.
- Weak contrast stays a warning. A pair that comes from the system alone is named once, as `role.<world>.<mode>.<role>`; a pair with a role that the kit replaced is named where it stands in the kit.
- Finished posts and graphics record `systemVersion` beside `kitVersion`.

Everything else in this document is the same with and without a system.

## The part for graphics

```json
{
  "graphics": {
    "font": "Kit Sans",
    "placements": {
      "website": {
        "kind": "website",
        "width": 1200,
        "shownAt": "760px",
        "minType": "13px"
      },
      "whitepaper": {
        "kind": "document",
        "width": 1200,
        "shownAt": "165mm",
        "minType": "7pt"
      }
    },
    "title": "caption",
    "margin": 24,
    "corners": [0, 8, "round"],
    "connectors": "right-angled"
  },
  "palettes": {
    "categories": ["{color.night}", "{color.signal}"],
    "steps": ["{color.mist}", "{color.night}"],
    "status": {
      "warning": {
        "area": "{color.paper}",
        "line": "{color.signal}",
        "text": "{color.night}"
      }
    }
  },
  "fallbackFonts": ["Kit Symbols"]
}
```

- `font`: the family from `fonts` that graphics use.
- `placements`: where graphics appear. `kind` is `website` (the result is a PNG) or `document` (an SVG). `width` is the width of every drawing in its own units, `shownAt` the width at which readers see it, `minType` the smallest type as they see it, all with `px`, `mm` or `pt`. From these the tool calculates the smallest type in a drawing.
- `title`: `inside` puts title and kicker into the graphic and needs `header`, an SVG file as wide as the drawings. In it, `<text data-slot="title">` is required and `<text data-slot="kicker">` possible; shapes and texts take their colors from `data-fill` and `data-stroke`. `caption` leaves the title to the text around the graphic.
- `margin`: distance of texts from the edge of the drawing. It may be 0, because a graphic in a column has white space around it.
- `corners`: all radii that boxes may have; `"round"` is half of the shorter side. Sharp corners are always allowed.
- `connectors`: `right-angled` or `free`.
- `worlds.<name>.graphic`: the roles for graphics, beside `bold` and `quiet`. It needs `field` as well, a soft area on the surface. Graphics mostly stand on the color of the page around them.
- `palettes`: colors for things of equal rank (`categories`), for more and less (`steps`, in order) and for states (`status`, each with area, line and text). All of it is optional. Drawings use them as `category-1`, `step-1`, `status-warning-area`.
- `fallbackFonts`: families from `fonts` that step in, in this order, for characters the main font lacks, such as arrows, formulas or another script.

`validate` also returns `warnings`: role pairs with too little contrast in a world, and neighbouring palette colors that are hard to tell apart, also with a color vision deficiency. `look-changed` says that values differ from those the samples were approved with, where a token that is only new does not count; `samples --compare` names them and shows the pictures. `variable-missing` names a file and a variable that it uses although nobody supplies it: a frame, a part of a document or the header of graphics asks in `var()` for a role or token that the kit lacks, at least in the worlds named, and that the file does not define. Nothing else reports it, and what the variable should paint or place is simply not there. Correct the name, add the role to the part of the world, or give `var()` a fallback. A brand color is the owner's decision, so a warning never makes a kit invalid. Every drawing is checked for its own contrast anyway.

## The part for documents

`document-format.md` contains a complete small example with its HTML and CSS. These are all fields of `documents`:

| Field                             | Meaning                                                                                                                                                                                                              |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minType`                         | the smallest type on a page, such as `"7.5pt"`                                                                                                                                                                       |
| `edge`                            | how far everything readable stays away from the edge of the paper, such as `"5mm"`                                                                                                                                   |
| `templates.<name>`                | one entry for each kind of document this project makes                                                                                                                                                               |
| `….use`                           | one sentence that says what the template is for; skills choose by it                                                                                                                                                 |
| `….css`                           | stylesheets in their order; several templates can share one. No `@import` and no `@font-face`: the fonts of the kit are always there                                                                                 |
| `….opening`                       | the HTML part at the beginning, a cover or the head of the first page                                                                                                                                                |
| `….world`                         | the color world without a request; without it `defaultWorld` applies                                                                                                                                                 |
| `….settings.<name>`               | what a text can set: `kind` (`text`, `date`, `choice`, `list`, `icon`, `logo`, `picture`), `required`, `default`, `options` for a choice, `alt` as the alternative text of an icon or picture without one of its own |
| `….oneOf`                         | groups of settings of which exactly one is needed, such as `[["icon", "picture"]]`                                                                                                                                   |
| `….blocks.<name>`                 | `html`, `takes` (`section`, `heading`, `element`, `nothing`), `place` (`flow` or `margin`), and `settings` of its own                                                                                                |
| `….automatic`                     | blocks without an instruction: `quotation`, `heading-2`, `numbered-heading-2` (for "2 Grafting"), `start`, `end`                                                                                                     |
| `….contents`, `….contentsDepth`   | `after-opening` or `none`; how many levels of headings the contents show                                                                                                                                             |
| `….figures`                       | the placement from `graphics.placements` that describes figures in this template. `validate` compares its `shownAt` with the width that figures have in the sample                                                   |
| `….maxPages`                      | a longer document gives a warning; 0 for no limit                                                                                                                                                                    |
| `pictures.folders`, `….catalogue` | where pictures for covers and chapters lie, and a file that describes them, if there is one                                                                                                                          |
| `pictures.fallback`               | `{ "file", "alt" }`: the neutral picture for a required place that has none                                                                                                                                          |
| `pictures.marked`                 | `{ "nameContains", "word", "required" }`: pictures whose file name contains this carry the note `word`, for example that they were made with AI. With `required`, a picture of unknown origin carries it as well     |
| `language.<code>`                 | `contents` (heading of the contents), `labels.<template>`, `words.<name>` for what HTML parts and choices show, `keepTogether` for word groups that no line break may divide. The plugin ships no words of its own   |
| `worlds.<name>.document`          | the roles for documents, beside `bold`, `quiet` and `graphic`. Every world needs the roles of `graphic` and all roles that a stylesheet or a `data-color` names                                                      |

`validate` lists all of this under `documents`. It also warns about the samples:

- `sample-missing`: no sample shows this template. Make one, otherwise nobody notices when an update shifts its look.
- `sample-blocked`: this sample has findings that stop a PDF. Build its `document.md` with `document` and repair what it names.
- `figures-missing`: the sample shows no figure although the template names a placement. Add one, so that the width can be checked.
- `figures-differ`: figures have another width in the sample than the placement says. Correct `shownAt`, because graphics are drawn for it.
- `samples-unchecked`: PDF documents cannot be made on this system, so the samples were not looked at.

A sample is a folder in `samples/` with a `document.md`, a short text that shows everything the template can do. Its pictures are named relative to this folder.

## Paths

Paths are relative to the kit folder and may point to files elsewhere in the project. Refer to existing files instead of copying them. Files outside the project are refused.

## Tokens

Supported types are `color`, `dimension`, `fontFamily`, `fontWeight`, `number` and `typography`, with references such as `{color.night}`. Other types stay in the file and are ignored. Colors in sRGB, HSL, OKLab and OKLCH are converted; any other color space needs a `hex` value. Every token reaches the CSS as a custom property: `color.night` becomes `--color-night`.

```json
{
  "color": {
    "$type": "color",
    "night": {
      "$value": { "colorSpace": "srgb", "components": [0.1, 0.1, 0.2] }
    },
    "text": { "$value": "{color.night}" }
  },
  "space": {
    "edge": { "$type": "dimension", "$value": { "value": 80, "unit": "px" } }
  }
}
```

If the project already has a DTCG file, `tokens` in `kit.json` points to it.

`import-tokens <tokens.json> --out <file>` converts the token file of a Claude design system. It lists what it could not convert under `ignored`; settle those with the user.

## Frames

The canvas is 1080 × 1350 px. The HTML contains each slot exactly once, plus shapes and logos:

```html
<div class="band"></div>
<div data-slot="kicker"></div>
<h1 data-slot="title"></h1>
<div data-slot="centre"></div>
<div data-slot="source"></div>
<div data-slot="page"></div>
<img data-logo="main" />
```

- `:scope` is the page itself. Set its background, text color and font family there. This rule is required.
- Every slot gets a fixed position and size. Empty slots stay invisible.
- Colors are always `var(--role-name)`. A color value in a frame is an error.
- The CSS of a frame applies only to that frame.
- For languages written from right to left, the page gets `dir="rtl"`: text and flex rows turn around, positions set with `left` and `right` do not. Use `inset-inline-start` and similar where the frame should mirror.
- The centre is clipped at its box. Whatever is drawn there cannot touch the rest of the frame.
- Leave room for long words in `title`, and for two lines in `source`.

## kit.md

Sections: **Character** (what the look should feel like), **Form rules** (corners, lines, shapes, density), **Documents** (what each template and block is for), **Icon style**, **Do and don't**, **Preferences**. With a design system, Character, Icon style and everything else that its rules say is left out. Take over existing wording from the project's own documents.

| Preference             | For             | Default                                        |
| ---------------------- | --------------- | ---------------------------------------------- |
| Stop before drawing    | posts, graphics | no                                             |
| Language               | all             | the language of the conversation               |
| Address form           | all             | as in the project's voice guide, if any        |
| Color world            | all             | `defaultWorld` in `kit.json`                   |
| Output folder          | posts           | `posts/`                                       |
| Account                | posts           | asked during onboarding, no default            |
| Keep exports in Git    | posts           | yes                                            |
| Folder for PDFs        | documents       | next to the text                               |
| Keep PDFs in Git       | documents       | yes                                            |
| Earlier PDFs           | documents       | ask; per template "replace" or "keep versions" |
| Stop before building   | documents       | no                                             |
| Graphics folder        | graphics        | `graphics/` next to the text                   |
| Graphics in the text   | graphics        | image (or note, see `graphics-in-text.md`)     |
| Most graphics per text | graphics        | no limit                                       |
| Keep graphic exports   | graphics        | only those a text points to (or all, or none)  |
