# Design kit format

_Last updated: 2026-12-24_

A design kit is a folder in the user's project. It holds everything that makes output look like that project. The plugin holds no look of its own: when a kit lacks a value, `validate` names the field, and nothing is filled in silently.

| File                                  | Holds                                                 |
| ------------------------------------- | ----------------------------------------------------- |
| `kit.md`                              | Rules in words and preferences; registered as context |
| `kit.json`                            | Settings, paths, color worlds, frames                 |
| `kit.tokens.json`                     | Colors, type and spacing as DTCG 2025.10 tokens       |
| `frames/<id>.html`, `frames/<id>.css` | One frame each                                        |
| `samples/`                            | Sample pieces with approved renders                   |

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

All values above are examples. Everything is required except `logos` and `icons`.

- `version`: raise it whenever the look changes. Every finished post records it.
- `margin`: distance in px that text keeps from every edge of the canvas.
- `minDistance`: distance in px that visible letters keep from shapes and box edges. A label that sits on a connector needs a small value, around 12.
- `fonts`: one entry per file. The fonts must cover the script of every language the project posts in; a character that is missing stops the export. `weight` is one number, or a range for a variable font. `license` records what the user said about the font. Never download or copy a commercial font.
- `logos`: any number of named variants, for example one for dark and one for light surfaces. Leave it out when there is no logo; never make one up. The name can stand in the frame as text.
- `icons`: a folder with one SVG per icon. A page uses `<i data-icon="name"></i>`.
- `worlds`: named color sets. Each one assigns roles to tokens, separately for bold and quiet frames. Required roles are `surface`, `text`, `muted`, `accent`, `on-accent` and `line`; add more when a frame needs them. A value is always a reference to a color token, never a color.
- `frames`: `role` is `bold` (single image, cover, statement, closing) or `quiet` (detail page). `titleSteps` are title sizes from large to small; the tool takes the first that fits.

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

| Preference          | Default                                 |
| ------------------- | --------------------------------------- |
| Output folder       | `posts/`                                |
| Stop before drawing | no                                      |
| Account             | asked during onboarding, no default     |
| Language            | the language of the conversation        |
| Address form        | as in the project's voice guide, if any |
| Keep exports in Git | yes                                     |
| Color world         | `defaultWorld` in `kit.json`            |
