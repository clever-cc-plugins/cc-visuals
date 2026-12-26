<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/clever-cc-plugins/.github/main/assets/logo-dark.svg" />
    <img src="https://raw.githubusercontent.com/clever-cc-plugins/.github/main/assets/logo.svg" width="220" alt="clever [cc] plugins" />
  </picture>
</p>

# <img src="assets/icon.svg" width="40" height="40" align="top" alt="" />&nbsp;cc-visuals

A [Claude Code](https://claude.ai/code) plugin that turns an idea or a text into finished visuals and designed PDF documents in your own design. You bring the message, and the plugin works out what to draw.

---

## At a Glance

`cc-visuals` is for people who publish regularly and don't want to prompt for every single image. You give it a topic, an idea, or a finished text. It decides what the image should say and which form suits that, draws it, checks the result, and saves files you can use as they are. Publishing stays with you.

The look comes from your project. A small design kit in your repo holds the colors, fonts, logo, form rules, fixed frames, and templates for your documents. The look stays the same from piece to piece, while each drawing is designed anew for its message.

| Skill                            | What it does                                                                                                                                                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/cc-visuals:visuals-onboarding` | Sets up or changes the design kit: finds the colors, fonts, logos, and rules your project already has, takes over a written design system rule by rule, shows you the look on real content, and builds the kit from what you pick. Also makes templates for the PDF documents your project needs |
| `/cc-visuals:social-post`        | Turns a topic, an idea, or a finished text into a LinkedIn post: a single image, a document people swipe through (PDF), or a series, together with the post text and the alt text. `--auto` runs without questions                                                                               |
| `/cc-visuals:text-graphics`      | Reads an article or document, finds the passages a drawing explains better than words, draws them (flows, charts, comparisons, plans, and more), and places them in the text. Also draws single graphics from a request. `--auto` runs without questions                                         |
| `/cc-visuals:pdf-document`       | Turns a finished Markdown text into a designed, accessible PDF with a template from your design kit: fills title and pictures, sets boxes where they help, looks at every page, and repairs what is wrong. Your wording stays as it is. `--auto` runs without questions                          |

Posts and graphics can be in any language. Numbers in a visual have to come from your material or a named source, and a check stops the export when one doesn't. In a graphic you edited yourself, the check only warns.

---

## Requirements

- **Claude Code** (CLI or IDE extension)
- **Node.js 22 or later**
- **A one-time download:** a small npm package and a headless browser of about 300 MB in your home directory. If Chrome or Edge is installed, the plugin can use that instead of the browser. It asks before it downloads anything.
- **For PDF documents only:** [uv](https://docs.astral.sh/uv/) and the system library Pango, which you install yourself, and about 90 MB of Python packages, which the plugin loads after asking. If [veraPDF](https://verapdf.org/) is installed, every PDF is also checked against the accessibility standard PDF/UA.
- **Operating system:** tested on Linux. Rendering also ran on a server without a screen and without administrator rights. macOS and Windows should work, but nobody has tested them yet.

---

## Installation

Open Claude Code in any project and run:

```
/plugin marketplace add clever-cc-plugins/marketplace
/plugin install cc-visuals@clever-cc-plugins
```

All skills are available immediately.

### Keeping Skills Current

Auto-update is off by default for third-party marketplaces. To switch it on:

1. Run `/plugin` in Claude Code
2. Open the **Marketplaces** tab
3. Toggle auto-update for `clever-cc-plugins/marketplace`

Once it's on, Claude Code updates the skills on startup whenever a new version is available.

### Uninstalling

```
/plugin uninstall cc-visuals@clever-cc-plugins
```

To remove the marketplace as well (this uninstalls every plugin you installed from it):

```
/plugin marketplace remove clever-cc-plugins
```

---

## Getting Started

Set up the design kit once per project. If you have brand files, name them, otherwise the skill looks for them:

```
/cc-visuals:visuals-onboarding
```

Then make a post:

```
/cc-visuals:social-post Why we test our backups every month
```

The skill saves the image or PDF, the post text, and the alt text in a folder of its own and lists what to check before you publish. It never publishes anything itself.

Or add graphics to a text:

```
/cc-visuals:text-graphics articles/winter-storage.md
```

Websites get PNG files, documents get SVG or, on request, a vector PDF. Scripts whose letters join or carry marks, such as Arabic, get a PNG in documents too, because document tools take their letters apart. Every graphic is an SVG file you can open in Inkscape, Illustrator, Affinity, or Figma. What you change there is kept when the skill updates the graphic later. After editing in Inkscape, the rest still follows your design kit; programs that drop the attributes the skill relies on leave the drawing as they saved it. If a text needs no graphic, the skill says so.

Or turn a text into a designed PDF:

```
/cc-visuals:pdf-document reports/winter-storage.md
```

The plugin brings no document types of its own. The onboarding makes a template for each kind of document your project needs, from an existing one if you have it. Title, template, boxes, and pictures are noted in the Markdown file, invisible on a website, so you can change a sentence and build the same PDF again.

---

## Working with cc-content

Installing [`cc-content`](https://github.com/clever-cc-plugins/cc-content) is optional. When it's installed, `social-post` lets it write the post text, in your brand voice if your project has one registered. Without it, `social-post` writes the text itself. `text-graphics` works on any text, no matter who or what wrote it, and so does `pdf-document`.

---

## What Comes Next

Print files with color management, decorative and link-preview images, presentations, and short videos are planned. The ideas are collected in [docs/skill-ideas.md](docs/skill-ideas.md).

---

## Contributing

Issues and pull requests are welcome. If you've spotted a gap or a rough edge, please open an issue first so we can agree on the approach.

---

## License

[MIT](LICENSE), Copyright (c) 2026 Michael van Laar

---

<p align="center">
  Part of the <a href="https://github.com/clever-cc-plugins">clever-cc-plugins</a> family · <a href="https://github.com/clever-cc-plugins/marketplace">marketplace</a> · <a href="https://github.com/clever-cc-plugins/cc-config">cc-config</a> · <a href="https://github.com/clever-cc-plugins/cc-concept">cc-concept</a> · <a href="https://github.com/clever-cc-plugins/cc-content">cc-content</a> · <a href="https://github.com/clever-cc-plugins/cc-career">cc-career</a> · <a href="https://github.com/clever-cc-plugins/cc-coach">cc-coach</a> · <a href="https://github.com/clever-cc-plugins/cc-handoff">cc-handoff</a> · <a href="https://github.com/clever-cc-plugins/cc-chime">cc-chime</a> · <a href="https://github.com/clever-cc-plugins/cc-chef">cc-chef</a>
</p>
