# Document format

_Last updated: 2026-12-26_

How a Markdown text becomes a designed PDF: what the text may contain, how a template of the design kit is built, and what the tool reports. The plugin brings no template and no type of document. Everything that can be seen comes from the kit.

## The settings of a text

They stand at the top of the Markdown file, most of them under `document`, so that they do not get in the way of other tools:

```yaml
---
title: Repairing a wooden hull
lang: en
author: Ada Example
document:
  template: report
  world: day
  subtitle: What five winters have taught us
  icon: anchor
---
```

- `title`, `author`, `date` and `lang` are read outside of `document` as well; inside it they win. Without `title`, the first heading of level 1 is the title. It is not repeated in the text.
- `lang` is required. The kit must have words for this language.
- `template` is required. `world` is optional: without it the world of the template applies, then the default of the kit.
- All other settings belong to the template. `validate` lists them with their kind under `documents.templates.<name>.settings`; `oneOf` names groups of which exactly one is needed.
- A date is shown as it is written. Write it the way readers of this language expect it, or as `2026-03-01`.

| Kind      | Value                                                                                                                                                                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`    | one line, may contain `**bold**`, `*italics*` and links; put it in quotation marks when it contains a colon followed by a space                                                                                                                                                                       |
| `date`    | as it should be shown                                                                                                                                                                                                                                                                                 |
| `choice`  | one of `options`                                                                                                                                                                                                                                                                                      |
| `list`    | a YAML list of texts                                                                                                                                                                                                                                                                                  |
| `icon`    | the name of an icon of the kit; `<name>-alt` says what it stands for, if the template has no default                                                                                                                                                                                                  |
| `logo`    | the name of a logo of the kit                                                                                                                                                                                                                                                                         |
| `picture` | a path relative to the text; `<name>-alt` is required. `<name>-part` names the part that stays visible when the picture is cropped, such as `"50% 20%"` or `"left top"`. `<name>-marked` is `yes` or `no` and says whether the picture gets the note of the kit, for example that it was made with AI |

## Instructions in the text

They are HTML comments, so they stay invisible wherever else the text is shown. Each one stands in a paragraph of its own, directly before what it applies to.

| Instruction                                  | Effect                                                                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `<!-- doc: skip -->` … `<!-- doc: /skip -->` | leaves a passage out of the PDF                                                                                   |
| `<!-- doc: contents -->`                     | contents with page numbers at this place, instead of where the template puts them                                 |
| `<!-- doc: opening -->`                      | moves the next paragraph, list or quotation into the opening, if the template has a place                         |
| `<!-- doc: page-break -->`                   | a new page; a last resort, because it is wrong again after the next change                                        |
| `<!-- doc: sources -->`                      | the next numbered list holds the sources: `[3]`, `[1, 4]` or `[3, p. 12]` in the text become links to its entries |
| `<!-- doc: <block> name="value" -->`         | uses a block of the template                                                                                      |

`validate` lists the blocks of each template with what they take: the next `section` (a heading with everything below it), the next `heading`, the next `element` (paragraph, list, quotation, table, image) or `nothing`. A value stands in double or single quotation marks. Blocks listed under `automatic` appear without an instruction; an instruction before the same place wins. A block for the start or the end is left out when the text sets it anywhere itself, for example with other settings.

## The text

CommonMark with tables and footnotes.

- **Images** need an alternative text. A paragraph after the image that is completely in italics, or begins with a bold label such as `**Fig. 1: …**`, becomes its caption.
- **Graphics of the project:** when the text shows the exported PNG, the document takes the SVG it was made from. If the graphic does not fit the pages, for example because its labels get too small, draw a version for the placement named in the template's `figures` and save it next to the graphic as `<graphic>-<placement>.svg`. The document then shows that version by itself, and the text stays as it is. So the same text serves a website and a PDF. A graphic with letters that join or carry marks stays a PNG.
- **Notes for the person who builds the page**, as `text-graphics` writes them, become the graphic they describe.
- **Footnotes** are written as `[^1]` with their text below, or in place as `^[text]`. They hold paragraphs only.
- **Links** to web pages, mail addresses, telephone numbers and headings of the text stay links. A link to a file becomes plain text, because it would show the folders of this computer.
- **HTML** is refused except `<br>`, `<sub>`, `<sup>` and `<kbd>`. Other comments disappear.
- Files outside the project and on the network are never loaded.

## A template

It consists of an entry in `kit.json`, stylesheets, and small HTML parts for the opening and the blocks. This is a complete one:

```json
{
  "documents": {
    "minType": "7.5pt",
    "edge": "5mm",
    "language": {
      "en": {
        "contents": "Contents",
        "labels": { "report": "Report" },
        "words": { "note": "Good to know" },
        "keepTogether": ["e.g. "]
      }
    },
    "templates": {
      "report": {
        "use": "Longer texts that are read from start to end",
        "css": ["documents/report.css"],
        "opening": "documents/opening.html",
        "settings": {
          "subtitle": { "kind": "text" },
          "kicker": { "kind": "text", "default": "{label} · {date}" },
          "icon": { "kind": "icon", "alt": "Sign of this report" }
        },
        "contents": "after-opening",
        "blocks": {
          "note": { "html": "documents/note.html", "takes": "section" },
          "hint": { "html": "documents/hint.html", "takes": "element" }
        },
        "automatic": { "quotation": "hint" },
        "maxPages": 12
      }
    }
  }
}
```

`documents/opening.html`:

```html
<div class="opening">
  <div class="sign" data-has="icon" data-slot="icon" data-color="accent"></div>
  <p class="kicker" data-slot="kicker"></p>
  <h1 data-slot="title"></h1>
  <p class="subtitle" data-slot="subtitle"></p>
</div>
```

`documents/note.html`:

```html
<div class="note">
  <p class="label" data-word="note"></p>
  <div data-slot="content"></div>
</div>
```

`documents/hint.html`:

```html
<div class="hint" data-slot="content"></div>
```

`documents/report.css`:

```css
@page {
  size: A4;
  margin: 28mm 30mm 24mm;
  background: var(--role-surface);
  @top-left {
    content: string(short);
    font: 8pt var(--font-kit-sans);
    color: var(--role-muted);
  }
  @bottom-right {
    content: counter(page);
    font: 8pt var(--font-kit-sans);
    color: var(--role-muted);
  }
}
@page :first {
  @top-left {
    content: none;
  }
}
html {
  font: 10pt/1.5 var(--font-kit-sans);
  color: var(--role-text);
  hyphens: auto;
}
body,
p,
ul,
ol,
figure,
blockquote,
h1,
h2,
h3 {
  margin: 0;
}
h1,
h2,
h3 {
  line-height: 1.2;
  hyphens: manual;
  break-after: avoid;
}
h1 {
  font-size: 24pt;
}
h2 {
  font-size: 15pt;
  string-set: short content();
}
h3 {
  font-size: 11pt;
}
.opening {
  padding-bottom: 8mm;
  border-bottom: 1pt solid var(--role-line);
}
.sign svg {
  width: 14mm;
  height: 14mm;
}
.kicker,
.label,
figcaption,
.footnote {
  font-size: 8pt;
  color: var(--role-muted);
}
.subtitle {
  font-size: 12pt;
}
[data-part="contents"] {
  margin-top: 8mm;
  break-after: page;
}
[data-part="contents"] ol {
  padding: 0;
  list-style: none;
}
[data-part="contents"] a {
  color: inherit;
  text-decoration: none;
}
[data-part="contents"] a::after {
  content: " " target-counter(attr(href), page);
}
main > * + *,
section > * + *,
[data-slot="content"] > * + * {
  margin-top: 3mm;
}
main section {
  margin-top: 8mm;
}
ul,
ol {
  padding-inline-start: 5mm;
}
a {
  color: var(--role-accent);
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 9pt;
}
th,
td {
  padding: 1.5mm 2mm;
  text-align: start;
  border-bottom: 0.5pt solid var(--role-line);
}
tr,
figure {
  break-inside: avoid;
}
.note {
  padding: 4mm;
  background: var(--role-field);
  break-inside: avoid;
}
.hint {
  padding-inline-start: 4mm;
  border-inline-start: 1mm solid var(--role-accent);
}
```

And a text for it:

```markdown
---
title: Repairing a wooden hull
lang: en
date: March 2026
document:
  template: report
  subtitle: What five winters have taught us
  icon: anchor
---

A wooden boat is never finished. This report says in which order the work goes.

## Drying comes first

The hull needs about eleven weeks to dry.[^1] No trick has made it faster.

> Paint on wet wood looks good for one summer.

<!-- doc: note -->

### Before the first coat

- The meter shows less than 15 % in all three places.
- The weather stays dry for two days.

| Coat   | Thinner | Drying time |
| ------ | ------: | ----------: |
| Primer |    10 % |        24 h |
| Second |     0 % |        48 h |

[^1]: Mean of 14 boats.
```

### HTML parts

| Attribute                | Effect                                                                                                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-slot="<name>"`     | is filled with a setting, or with `title`, `author` or `date`. `content` takes what the block works on, in the opening what `doc: opening` moves there. An element whose slot stays empty disappears |
| `data-has="<name>"`      | the element disappears when this setting is empty; for frames and lines around a slot                                                                                                                |
| `data-word="<name>"`     | shows a word from `language.<lang>.words`                                                                                                                                                            |
| `data-logo="<name>"`     | on an `img`: shows a logo; the logo that the color world assigns to this name                                                                                                                        |
| `data-color="<role>"`    | on the slot of an icon: the role that colors it. An icon does not take the color of the text around it                                                                                               |
| `data-stroke="<number>"` | on the slot of an icon drawn with lines: their width in the units of the icon, for example `1.5` where an icon is shown large                                                                        |
| `data-note="<name>"`     | shows the note for marked pictures, if this picture is marked                                                                                                                                        |

- The opening needs the slot `title`, a block that takes something needs `content`. A block for a heading can also have `number` and `wording`, which receive the parts of "2 Grafting".
- Attributes are written in lower case and with double quotes.
- Slots for pictures and logos are `img`, slots for lists `ul` or `ol`.
- Fixed pictures of the template are `img` with `src` and `alt`. There are no pictures without an alternative text, not even decorative ones.
- A default can contain `{title}`, `{author}`, `{date}`, `{label}` (the name of the template from `language.<lang>.labels`) and the name of another setting beside it, in a block one of the same block. Where one is empty, the text before it goes as well.

### Structure of the page

A stylesheet can rely on this:

| Selector                                                | What it is                                                                                                                          |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `html[data-template][data-world][data-logo][lang][dir]` | the root; a color world can change more than colors                                                                                 |
| `[data-part="opening"]`                                 | the opening                                                                                                                         |
| `[data-part="contents"]`                                | `nav` with a heading and nested `ol`, `li[data-level]`, `a`; in the entry of a numbered heading `.number` and `.wording`            |
| `main`                                                  | the text                                                                                                                            |
| `section[data-level="2"]` …                             | a heading with everything below it. A heading that skips a level has its written level as `data-level` and the right one as its tag |
| `[data-block="<name>"]`, `[data-place="margin"]`        | a block, and a block in the margin                                                                                                  |
| `figure`, `figcaption`, `.picture-note`                 | an image, its caption, the note for marked pictures                                                                                 |
| `[data-columns="4"]`, `[data-align]`                    | a table with its number of columns, cells aligned in the Markdown                                                                   |
| `ul[data-loose]`, `ol[data-loose]`                      | a list with space between its entries                                                                                               |
| `a.reference`                                           | the link from a reference such as `[3]` to its source                                                                               |
| `.footnote`                                             | a footnote at the foot of the page                                                                                                  |
| `[data-set-<name>="…"]`                                 | on the opening and on blocks: the value of a text, date or choice, for selectors and for `string-set`                               |

Colors are always `var(--role-<name>)`, fonts `var(--font-<family in lower case with hyphens>)`, and every token is there as a variable. Page size, margins, running headers and page numbers are plain CSS for print: `@page`, margin boxes, `string-set`, `counter(page)`, `target-counter`.

### What the print engine does differently

- Pictures as a CSS background are refused, because some readers lose them. Use an `img` with `position: absolute` and `object-fit: cover`.
- `opacity` on an element with text takes the text away from screen readers, so it is refused. Mix the color in the tokens instead. Pictures may have it.
- Use `inset-inline-start`, `margin-inline` and `text-align: start`, and the page turns around by itself for languages written from right to left.
- A block with `"place": "margin"` floats beside the text and moves down when another one is there. The text needs a margin or a padding on that side, and the block a width and a negative `margin-inline-end`.
- A first letter that floats does not push the first line aside. Make it larger without `float`, or leave it out.
- Elements with a fixed height do not grow. Give a title room for a long one; the tool reports what does not fit.
- `break-inside: avoid` on a whole table moves a long one to a new page and leaves the old page half empty. Put it on `tr`.
- Paragraphs in list entries are `div`, and an entry with several parts has a `dd` around its content. Write `li div`, not `li > p`.

## What the tool reports

Findings with the severity `block` stop the PDF. Each names a page or a line of the text.

| Code                    | Severity   | Remedy                                                                                                                                             |
| ----------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `settings-invalid`      | block      | the settings at the top cannot be read: a colon without quotation marks, a setting twice, wrong indentation                                        |
| `template-missing`      | block      | name a template of the kit under `document`                                                                                                        |
| `world-missing`         | block      | name a color world of the kit                                                                                                                      |
| `language-missing`      | block      | write `lang` at the top, or add the words of this language to the kit, after the user has agreed to them                                           |
| `setting-unknown`       | block      | a typing error, or a setting of another template                                                                                                   |
| `setting-missing`       | block      | the template needs this setting                                                                                                                    |
| `setting-choice`        | block      | exactly one of these settings is needed                                                                                                            |
| `setting-invalid`       | block      | the value does not fit the kind of the setting                                                                                                     |
| `icon-missing`          | block      | look the icon up with `icons`                                                                                                                      |
| `alt-missing`           | block      | write what the picture shows and why it is there                                                                                                   |
| `file-refused`          | block      | the file does not exist or lies outside the project; correct the path, never copy files into the project unasked                                   |
| `picture-broken`        | block      | the file is damaged or of a kind that cannot be shown                                                                                              |
| `picture-too-high`      | block      | the picture is higher than a page: crop it or limit its height in the template                                                                     |
| `picture-fallback`      | warn       | choose a picture for this place, or accept the neutral one and name the place at delivery                                                          |
| `picture-origin`        | warn       | find out where the picture comes from and write `<name>-marked`                                                                                    |
| `picture-coarse`        | warn       | use a larger original, or show the picture smaller                                                                                                 |
| `graphic-too-small`     | block/warn | arrange the graphic anew for this placement, as `<graphic>-<placement>.svg`; a warning for graphics from elsewhere                                 |
| `graphic-needs-picture` | block      | run `graphic --final --png` for this file                                                                                                          |
| `instruction-unknown`   | block      | a typing error, a block of another template, or a comment that only looks like an instruction                                                      |
| `instruction-misplaced` | block      | put the instruction into a paragraph of its own; for `sources`: two lists have the same numbers                                                    |
| `instruction-empty`     | block      | what the instruction needs does not follow; move it                                                                                                |
| `skip-open`             | block      | the beginning or the end of a skipped passage is missing                                                                                           |
| `note-unclear`          | block      | the note for a graphic does not fit its file: compare the alternative text with the one in the SVG, and take other paragraphs out of the quotation |
| `html-refused`          | block      | write it as Markdown, or leave the passage out with `skip`                                                                                         |
| `heading-skipped`       | warn       | only change the level if the user agrees; the PDF has the right one anyway                                                                         |
| `footnote-refused`      | block      | a footnote holds paragraphs only, and the text of a setting holds no footnote                                                                      |
| `footnote-unused`       | block      | nothing in the text refers to this footnote                                                                                                        |
| `link-unknown`          | warn       | the text has no such heading, so the link became plain text; correct it                                                                            |
| `reference-unknown`     | warn       | the list of sources has no such number: a typing error, or brackets that are no reference                                                          |
| `link-local`            | warn       | the link became plain text; replace it by a web address if there is one                                                                            |
| `text-lost`             | block      | a stylesheet hides this text; repair the template                                                                                                  |
| `text-faded`            | block      | opacity lies on this text: mix the color in the tokens instead                                                                                     |
| `text-clipped`          | block      | a box cuts text off: let it grow, or shorten the setting                                                                                           |
| `text-outside`          | block      | text leaves the page: repair the template                                                                                                          |
| `near-edge`             | block      | text stands closer to the edge of the paper than printers allow                                                                                    |
| `slot-overflow`         | block      | the text is too long for its place in the opening or block: shorten the setting, or repair the template for long titles                            |
| `text-overlap`          | block      | two texts stand on each other                                                                                                                      |
| `word-too-wide`         | block      | a word does not fit its column: fewer columns, a shorter word, another width                                                                       |
| `type-too-small`        | block      | raise the type size in the template                                                                                                                |
| `contrast-low`          | block      | use a role that is made for this ground                                                                                                            |
| `font-missing`          | block/warn | a character no font of the kit has: replace it, or add a font to `fallbackFonts`; a warning in graphics from elsewhere                             |
| `css-ignored`           | warn       | the print engine does not know this rule of the template                                                                                           |
| `page-nearly-empty`     | warn       | see "Order of repairs" in `document-layout.md`                                                                                                     |
| `line-too-long`         | warn       | a matter of the template: larger type or a narrower column                                                                                         |
| `heading-alone`         | warn       | a heading, an introducing sentence or a hint is separated from what belongs to it                                                                  |
| `too-many-pages`        | warn       | the text may belong into another template                                                                                                          |
| `file-large`            | warn       | use smaller originals of the pictures                                                                                                              |
| `pdf-exists`            | block      | an earlier PDF lies in this place; replace it or keep it, as the user decides                                                                      |
| `pdf-not-written`       | block      | the place cannot be written to: missing rights, a file that is open, or a full disk                                                                |
| `pdf-protected`         | block      | the same, but the PDF is not from this tool or holds comments; a general "replace" does not cover it, ask                                          |
| `accessibility`         | warn       | veraPDF names rules of PDF/UA-1 that are broken; most of the time an HTML part of the template is the cause                                        |
| `samples-stale`         | warn       | run `samples --compare`                                                                                                                            |
| `build-failed`          | block      | a fault of the tool: keep the message, tell the user, and try without the last thing you added                                                     |
