# Design kit format

_Last updated: 2026-12-25_

A design kit is a folder in the user's project. It holds everything that makes output look like that project. The plugin holds no look of its own: when a kit lacks a value, `validate` names the field, and nothing is filled in silently.

| File                                  | Holds                                                 |
| ------------------------------------- | ----------------------------------------------------- |
| `kit.md`                              | Rules in words and preferences; registered as context |
| `kit.json`                            | Settings, paths, color worlds, frames                 |
| `kit.tokens.json`                     | Colors, type and spacing as DTCG 2025.10 tokens       |
| `frames/<id>.html`, `frames/<id>.css` | One frame each                                        |
| `samples/`                            | Sample pieces and graphics with approved renders      |
| `import.md`                           | Where each rule of an existing design system went     |

What a skill needs: posts need `frames`, graphics in texts need `graphics`. A kit has one of them or both. Everything else is shared.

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

`validate` also returns `warnings`: role pairs with too little contrast in a world, and neighbouring palette colors that are hard to tell apart, also with a color vision deficiency. A brand color is the owner's decision, so a warning never makes a kit invalid. Every drawing is checked for its own contrast anyway.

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

Sections: **Character** (what the look should feel like), **Form rules** (corners, lines, shapes, density), **Icon style**, **Do and don't**, **Preferences**. Take over existing wording from the project's own documents.

| Preference             | For      | Default                                       |
| ---------------------- | -------- | --------------------------------------------- |
| Stop before drawing    | both     | no                                            |
| Language               | both     | the language of the conversation              |
| Address form           | both     | as in the project's voice guide, if any       |
| Color world            | both     | `defaultWorld` in `kit.json`                  |
| Output folder          | posts    | `posts/`                                      |
| Account                | posts    | asked during onboarding, no default           |
| Keep exports in Git    | posts    | yes                                           |
| Graphics folder        | graphics | `graphics/` next to the text                  |
| Graphics in the text   | graphics | image (or note, see `graphics-in-text.md`)    |
| Most graphics per text | graphics | no limit                                      |
| Keep graphic exports   | graphics | only those a text points to (or all, or none) |
