<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/clever-cc-plugins/.github/main/assets/logo-dark.svg" />
    <img src="https://raw.githubusercontent.com/clever-cc-plugins/.github/main/assets/logo.svg" width="220" alt="clever [cc] plugins" />
  </picture>
</p>

# <img src="assets/icon.svg" width="40" height="40" align="top" alt="" />&nbsp;cc-visuals

A [Claude Code](https://claude.ai/code) plugin that turns an idea or a text into finished visuals and designed PDF documents in your own design. You bring the message, and the plugin works out what to draw. If you have no design yet, it works one out with you first, including pages for your website if you want them.

---

## At a Glance

`cc-visuals` is for people who publish regularly and don't want to prompt for every single image. You give it a topic, an idea, or a finished text. It decides what the image should say and which form suits that, draws it, checks the result, and saves files you can use as they are. Publishing stays with you.

The look comes from your project, and it is built in this order:

1. **The look: a design system.** This is your design written down: which colors, typefaces, and shapes are yours, what each is for, and what you never do. You get files that people and tools can follow, and an overview sheet that shows it all on one page. You can skip this step if your project already has a design.
2. **The design kit.** It prepares that look for posts, graphics, and documents, with fixed frames, form rules, and templates. It can take its colors, fonts, and logo from the design system, so each value has one place.
3. **The pieces.** Posts, graphics, and PDFs follow the kit. The look stays the same from piece to piece, while each drawing is designed anew for its message.

| Skill                             | What it does                                                                                                                                                                                                                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/cc-visuals:design-system`       | Works out a look with you, from an interview or from a logo and two colors. Or takes over the one you have, from a brand manual, design tokens, or a stylesheet. On request it also designs website pages and packs them for the coding agent that builds the site. Also changes the look later |
| `/cc-visuals:design-system-audit` | Checks a design system that has grown over the years: contradictions between files, gaps, and finished work that no longer follows the rules. Repairs what you choose, and replaces the old files or keeps them in line                                                                         |
| `/cc-visuals:visuals-onboarding`  | Sets up or changes the design kit: derives it from your design system, or from the colors, fonts, logos, and written rules your project already has, shows you the look on real content, and builds the kit from what you pick. Also makes templates for the PDF documents your project needs   |
| `/cc-visuals:social-post`         | Turns a topic, an idea, or a finished text into a LinkedIn post: a single image, a document people swipe through (PDF), or a series, together with the post text and the alt text. `--auto` runs without questions                                                                              |
| `/cc-visuals:text-graphics`       | Reads an article or document, finds the passages a drawing explains better than words, draws them (flows, charts, comparisons, plans, and more), and places them in the text. Also draws single graphics from a request. `--auto` runs without questions                                        |
| `/cc-visuals:pdf-document`        | Turns a finished Markdown text into a designed, accessible PDF with a template from your design kit: fills title and pictures, sets boxes where they help, looks at every page, and repairs what is wrong. Your wording stays as it is. `--auto` runs without questions                         |
| `/cc-visuals:research-prompt`     | Optional preparation: writes a prompt for the deep-research feature of any AI tool, about your audience and what is usual in your field. `design-system` reads the reports you bring back                                                                                                       |

Posts and graphics can be in any language. Numbers in a visual have to come from your material or a named source, and a check stops the export when one doesn't. In a graphic you edited yourself, the check only warns.

---

## Requirements

- **Claude Code** (CLI or IDE extension)
- **Node.js 22 or later**
- **A one-time download:** two small npm packages and a headless browser of about 300 MB in your home directory. The packages are `playwright-core`, which controls the browser, and `axe-core`, which checks website pages for accessibility. If Chrome or Edge is installed, the plugin can use that instead of the browser. It asks before it downloads anything. If you installed an earlier version, `design-system` asks once more, because `axe-core` is new.
- **For PDF documents, and for taking over a brand manual in PDF:** [uv](https://docs.astral.sh/uv/) and the system library Pango, which you install yourself, and about 90 MB of Python packages, which the plugin loads after asking. If [veraPDF](https://verapdf.org/) is installed, every PDF is also checked against the accessibility standard PDF/UA.
- **For design systems, optional:** a network connection, if you want to try open fonts from the Google Fonts repository. The plugin asks before it fetches any. A brand manual in PDF needs the programs of the line above. With uv and the same Python packages, but without Pango, it also makes the fonts for your website smaller. Without them the website gets the original font files.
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

**If you have no design yet,** or only a logo and a few colors, start with the look:

```
/cc-visuals:design-system We repair old bicycles and need a look of our own
```

The skill asks one question at a time, then shows you three different directions with your own name and text. You choose, refine, and approve the finished overview sheet. It doesn't draw logos: without one, your name is set in the chosen typeface. If you want to know your field better first, `/cc-visuals:research-prompt` writes a research prompt for it.

Ask for a website and it designs the home page, a content page, and a page with all parts and their states, checks them for accessibility problems, and puts them in a folder with instructions. It doesn't build the website. Your coding agent does that from the folder, in the framework you use.

**If your company has a brand manual or a file with design tokens,** let the skill take it over:

```
/cc-visuals:design-system Take over our corporate design from brand-manual.pdf and tokens.json
```

It reads a manual page by page, as text and as pictures, and keeps a table of every statement it finds: on which page it stands, and where it went. A check makes sure that no page is missing and that the color codes it can read match; the others are compared by eye. From JSON, YAML, and CSS files it takes over the values you need, and lists what it left out and why. Where your sources contradict each other, it asks you. When a new version of the file comes out, run it again: you see what is new, changed, or gone before anything changes.

**If you already have a design system and no longer trust it,** have it checked:

```
/cc-visuals:design-system-audit Our colors and rules have piled up over the years
```

It first brings your files into the plugin's format, in a draft beside them that nothing uses yet. Then it compares your files with each other, the rules with the values, and your finished work with both, and tells you the few things that matter, with a recommendation for each. You decide what is repaired. If you want to switch to the new system, it changes what uses the old files, tries it, and deletes only what Git can bring back. A file that a program still needs can stay: the plugin keeps a list of these, compares them at every audit, and changes them along with the system.

**To prepare your design for posts, graphics, and documents,** set up the design kit. After a design system, this is the next step:

```
/cc-visuals:visuals-onboarding
```

This sets up the design kit, once per project. If you have brand files, name them, otherwise the skill looks for them. Written rules of a corporate design are taken into the kit one by one.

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
