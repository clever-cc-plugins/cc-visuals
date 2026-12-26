# cc-visuals stage 3: designed PDF documents

Date: 2026-12-26. Status: approved by the owner on 2026-12-26. Inputs: `docs/skill-ideas.md`, the designs and code of stages 1 and 2, the rendering research, and the document tools of two private projects (read only, findings instead of wording).

Markers: **(owner)** = decided by the owner; **(call)** = decided by the designer, open to the owner's veto; **(builder)** = left to whoever builds it.

## 1. Intent

A finished text in Markdown becomes a PDF that looks as if a designer had set it, in the look of the project, without work in a layout program and without repairs in the finished PDF. The same command also runs unattended, so that other skills can hand over their texts.

**The plugin knows no document types (owner).** What people need as a PDF differs far more than blog articles or social posts do. A report, a CV or a whitepaper is therefore a template in the design kit of a project, made during onboarding. The plugin brings only what every such template needs: structure, contents, page breaks, accessibility and checks.

## 2. Goals, non-goals, anti-goals

**Goals**

- Any number of templates per project, each with its own page format, opening, headers, footers and building blocks.
- Real page layout: contents with page numbers, running headers, controlled breaks, footnotes, bookmarks, links.
- Graphics from stage 2 as vectors, photos as pictures, tables that may run over several pages.
- Accessible PDFs (PDF/UA-1), in any language the fonts of the kit cover.
- The Markdown file stays the only source. It remains readable as Markdown, and wording is never changed for the layout.
- Existing templates of a project can be rebuilt in the kit, next to the originals for comparison.
- Kits made with v0.1.0 or v0.2.0 stay valid without a change.

**Non-goals**

- Print files with bleed, CMYK and color profiles (stage 4). Reading documents can still be printed on an office printer.
- Pictures with text over photos and generated images (stage 5). A template may show a photo that already exists.
- Word files (stage 6). A document that others have to edit is not a case for this skill.
- Fillable fields, QR codes, excerpts, review rounds through Word or PDF comments. They can follow when a project needs them. **(call)**
- Writing or shortening the text. Research and wording belong to the user or to cc-content.
- Converting Word or other files to Markdown.

**Anti-goals: failure even if it technically works**

- A default look or a list of ready-made document types in the plugin.
- Text that is missing in the PDF without anybody being told.
- Page after page of the same grey text, or the opposite, a box around every paragraph.
- Nearly empty pages, headings alone at the foot of a page, torn tables.
- A project that has to repair every document by hand because its template only fits the sample text.

## 3. Constraints

- All constraints of the earlier stages stay: nothing project-specific in the plugin, no required sibling plugin, offline after setup, no `curl` or `wget`, written from scratch.
- **WeasyPrint makes the pages (owner, stage 2).** Chromium has no running headers from the content.
- WeasyPrint needs Python and the system library Pango. Both are only needed by those who make documents; posts and graphics work without them. Making a document needs no browser.
- Installing a system library can need administrator rights. The setup check names what is missing and how to get it, and never tries it by itself.
- WeasyPrint does not guarantee a valid PDF/UA file. It depends on clean structure, so the plugin builds the structure, not the template.
- Known limits of WeasyPrint 70, found in projects that use it: pictures as CSS backgrounds disappear in Acrobat at some zoom levels; transparent elements that hold text lose their accessibility tags; paragraphs inside list items break PDF/UA; a missing character, even the hyphen at a line break, silently takes a system font; graphics with right-to-left text come out in the wrong order; pictures cannot be marked as mere decoration, so every one needs an alternative text; relative links turn into full paths of the local disk. The plugin avoids or reports each of them.

## 4. Approaches considered

- **A, chosen (owner): templates in the kit.** Each template is a stylesheet plus small HTML parts with slots, as the frames for posts are. The plugin turns Markdown into a fixed, documented HTML structure that the stylesheet dresses. Every project can look entirely different, and every document of a project looks reliable. Price: onboarding has more to do.
- **B: settings only.** The kit would name margins, colors and "cover yes or no", and the plugin would write the stylesheet. Quick to set up, but all projects would look alike, and an existing design could not be rebuilt.
- **C: the model designs every document.** Most freedom, but every result differs, and nothing could be tested in advance.

## 5. Components

| Part                                 | New or changed | Purpose                                                              |
| ------------------------------------ | -------------- | -------------------------------------------------------------------- |
| `skills/pdf-document/SKILL.md`       | new            | from a text to a finished PDF **(call: name)**                       |
| `skills/visuals-onboarding/SKILL.md` | changed        | build templates, take over existing ones, extend a kit               |
| `_shared/document-format.md`         | new            | settings and instructions in the Markdown, HTML structure, templates |
| `_shared/document-layout.md`         | new            | rules for pages: line length, breaks, rhythm, restraint with blocks  |
| `_shared/kit-format.md`              | changed        | new kit fields                                                       |
| `_shared/scripts/`                   | changed        | command for documents, setup check, kit validation, samples          |
| `skills/text-graphics/SKILL.md`      | changed        | one line at the end of a run: the text can become a PDF              |

The entry point stays the one tool command. It reads the kit with the existing code and starts the Python part through `uv`, with all Python packages pinned in a lock file. Where the line between both parts runs is **(builder)**.

## 6. The text

### 6.1 Settings

Settings stand at the top of the Markdown file, under one key, so that they do not get in the way of other tools that use the same block:

```markdown
---
title: Repairing a wooden hull
document:
  template: report
  world: day
  subtitle: What we learned in five winters
  icon: anchor
---
```

- `template` and `world` choose from the kit. Without `world` the template's world applies, then the kit's default.
- All other settings fill the slots of the template's opening. **The template says which settings exist**, which are required, and what kind they are: text, date, icon, picture (with alternative text and the part to show), logo, choice, list. It can ask for one of several (an icon or a picture) and name what applies when a setting is missing (the title as short title, or a line made of template name and date). An unknown setting is an error with the list of known ones.
- `title`, `author`, `date` and `lang` are also read outside of `document`, because many tools write them there. Without a title the first heading of level 1 is the title and is not repeated in the text.

### 6.2 Instructions

Instructions are HTML comments, invisible wherever else the text is shown:

| Instruction                                  | Effect                                                       |
| -------------------------------------------- | ------------------------------------------------------------ |
| `<!-- doc: skip -->` … `<!-- doc: /skip -->` | leaves a passage out of the PDF                              |
| `<!-- doc: contents -->`                     | contents with page numbers at this place                     |
| `<!-- doc: opening -->`                      | moves the next paragraph, list or quotation into the opening |
| `<!-- doc: page-break -->`                   | forces a new page; a last resort, because it ages badly      |
| `<!-- doc: <block> name="value" -->`         | uses a building block of the kit (6.3) for what follows      |

A misspelled instruction, an unknown block and an instruction that finds nothing to work on are errors. Nothing is ignored silently.

### 6.3 Building blocks belong to the kit

A box, a chapter band, a margin note, a back page: the plugin does not know any of them. A template defines its blocks. Each has a name, a small HTML part with slots, and a statement of what it takes:

- **the next section** (heading and everything below it), for example a box,
- **the next heading**, for example the opening of a chapter with an icon or a picture,
- **the next element** (paragraph, list, quotation, table, image), for example a hint,
- **nothing**, for example a margin note whose text stands in the instruction, or a back page.

A template can also assign blocks without an instruction: to every quotation, to headings of a level, to headings of a level, to numbered headings (number and wording arrive in separate slots), to the start and the end of the document. It also says whether contents are placed without being asked, and where. A text without a single instruction thus already gives a complete document.

Notes in the margin need more than CSS, because two of them must not overlap and must not cover a wide table. The plugin arranges blocks that a template places in the margin. **(builder: how)** This is the hardest part of the stage. If the trial in section 12 shows that it takes long, margin notes follow in a later version and hold up nothing else. **(call)**

### 6.4 Decoration and pictures for atmosphere

The user's text does not have to contain any of this:

- **Shapes, bands, lines and logos** belong to the template and appear by themselves.
- **Pictures that differ from document to document**, such as one per chapter or on the cover: the template says where such a picture stands, whether it is required, and which part of it is shown. The kit names the folders or the catalogue with the project's pictures, and a neutral fallback picture. The skill chooses fitting pictures from there and writes the choice into the Markdown as an instruction, so that the next run shows the same ones and the user can exchange them. A picture the user has set stays. **(call)**
- **If nothing fits**, the fallback picture is used and the delivery names the places. If the kit has none and the place requires a picture, the skill asks; with `--auto` the build stops. The skill never takes pictures from the network. **(call)**
- **New pictures** are generated in stage 5. They then fill the same places, and templates need no change.
- A picture can carry a note, for example that it was made with AI. The template decides how the note looks, the kit how such pictures are recognised. If a project requires the note and the origin of a picture is unknown, the skill asks; with `--auto` it sets the note. **(call)**

### 6.5 From Markdown to structure

CommonMark with tables and footnotes. The structure is documented, because every template relies on it: sections nested by heading, figures with caption, tables with header, lists, quotations, code. The root names template, color world, logo and language, so that a stylesheet can also change more than colors, for example the typeface of small headings in one world.

- **Captions** are recognised exactly as `graphics-in-text.md` defines them. There is one definition for both skills.
- **Notes for the person who builds the page** (the second way of placing a graphic) become the graphic itself, because this skill is the one building the page. **(call)**
- **Graphics:** if the text shows the PNG export of a graphic of the project, the document takes the SVG it was made from. The same text then serves a website and a PDF. In languages for which `graphics-in-text.md` demands a PNG, it stays the PNG. The SVG is checked against the placement in the template's `figures`. If it was drawn only for a website and its labels get too small in the document, the build stops and the skill arranges the graphic anew for this placement in a file of its own, as stage 2 does; with `--auto` as well. **(call)**
- **HTML in the Markdown:** a short list of harmless elements is allowed, such as `br`, `sub`, `sup` and `kbd`. Anything else is an error that names the line, because it would bypass structure and checks.
- **Heading levels that skip a step** keep their look, but get a correct level in the PDF, and a warning is given.

## 7. The kit

### 7.1 New fields

All are optional, `schema` stays 1. A kit needs at least one of `frames`, `graphics` and `documents`.

```json
{
  "documents": {
    "templates": {
      "report": {
        "use": "Longer texts that are read from start to end",
        "css": ["documents/base.css", "documents/report.css"],
        "opening": "documents/report-opening.html",
        "settings": {
          "subtitle": { "kind": "text" },
          "icon": { "kind": "icon" },
          "picture": { "kind": "picture" }
        },
        "oneOf": [["icon", "picture"]],
        "contents": "after-opening",
        "blocks": {
          "box": { "html": "documents/box.html", "takes": "section" },
          "hint": { "html": "documents/hint.html", "takes": "element" }
        },
        "automatic": { "quotation": "hint" },
        "figures": "whitepaper",
        "contentsDepth": 2,
        "maxPages": 0
      }
    },
    "pictures": {
      "folders": ["../brand/photos"],
      "fallback": "../brand/pattern.jpg"
    },
    "minType": "7.5pt",
    "edge": "5mm",
    "language": {
      "en": {
        "contents": "Contents",
        "section": "Section",
        "keepTogether": ["e.g. "]
      }
    }
  }
}
```

All values are examples, and exact names are **(builder)**.

- `use`: one sentence that lets the skill choose the template, as `worlds.<name>.use` does for colors.
- `css`: page size, margins, headers, footers and everything visible. Several files, so that templates can share a base.
- `figures`: the placement from `graphics.placements` that describes figures in this template. `validate` compares it with the width that figures really have in the template's sample, so that both numbers cannot drift apart.
- `pictures`: where the project's pictures lie, and the one that steps in when none fits (6.4).
- `minType`: smallest type on the page. `edge`: how far everything readable stays away from the paper's edge, because office printers leave a border.
- `oneOf`: groups of settings of which exactly one is needed. `contents`: where contents stand without an instruction, or `none`.
- `maxPages`: a warning if a document gets longer, 0 for none.
- `language`: the words a template needs, and word groups that must not be torn apart. The plugin ships no words of its own. If the language of a text is missing here, the run stops and names it, and the skill proposes the words. **(call)**
- `worlds.<name>.document`: roles for documents, as for frames and graphics. Required are the roles of `graphic`; a template may ask for more.

Stylesheets use roles, never color values, as in frames. They may load nothing except the kit's own fonts and files, and the tool adds the fonts by itself.

### 7.2 Making templates

Onboarding asks which documents the project really makes, and looks for them. It offers no list of types.

- **Templates exist** (stylesheets, Word or layout files, finished PDFs): for each type, one real text is built with the new template and shown page by page next to the original. Rules that the earlier take-over marked as waiting for documents in `import.md` come first, and each gets its place.
- **Nothing exists:** the opening and one inner page are designed in two variants with a real text of the user, and the user chooses.
- A template is tried with a short and a long title, a text without graphics, a wide table and a figure in portrait format before it counts as finished. One that only fits its sample is not finished.
- Each template gets a sample with approved page images, so that an update of the plugin that shifts the look is noticed.

If existing texts use another tool's settings and instructions, onboarding offers to rewrite them once. It shows the changes first, touches nothing but settings and instructions, and never does this unasked. **(call)**

## 8. `pdf-document`

`--auto` works as in the other skills: no questions, assumptions named at delivery. Another skill calls it the same way.

1. **Context.** Kit, preferences, learnings. A kit without documents leads to onboarding. If `uv` or Pango is missing, the skill names the command that installs it on this system. With `--auto` it stops in both cases and says why.
2. **Read the whole text** and choose the template by `use`, unless the request or the settings name one. If none fits, the skill says so and asks; with `--auto` it stops, because a wrong template is worse than none. **(call)**
3. **Settings and blocks.** Fill the settings from the text. Add blocks only where they help the reader, and choose the pictures the template asks for (6.4). What the user has set stays. Both are written into the user's Markdown file, so that the next run gives the same document; nothing else in the file changes. **(call)**
4. **Build and check.** Then **look at every page**; in long documents first as an overview, then every page with an opening, figure, table or warning at reading size.
5. **Repair**, at most three rounds, in this order: move or drop a block, change the proportions of a graphic, change a setting. Shortening or rewriting the text only after asking. With `--auto`, what remains is reported.
6. **Deliver:** the PDF, page count, assumptions, remaining warnings, and statements in the text that the layout may have made wrong, such as "on one page" or "see page 5". Then feedback, as in stage 1.

If a long text has no graphics, the skill mentions `text-graphics` once and does not start it by itself.

**Files.** The PDF is written next to the text under the same name, unless a preference or the request names another place. Page images go to the tool's cache folder, never into the project. An existing PDF that this tool did not write, or that contains comments by readers, is not replaced. The skill asks; with `--auto` it writes next to it under a name with a number and says so. When a project switches over from another tool, its old PDFs are replaced after one common confirmation. **(call)**

New preferences: folder for PDFs, PDFs in Git (default: yes), stop before building.

## 9. Checks

They work on the layout that WeasyPrint made and on the finished PDF. The checks for posts and graphics measure in the browser and do not transfer.

**Blocking**

- Text from the source that is missing in the PDF, except what was skipped on purpose. The tool compares both.
- Unknown settings, instructions or blocks, a missing required setting, a missing file.
- Text outside the page or closer to the edge than `edge`; text in the opening that leaves its slot or runs into another one.
- A character that no font of the kit has, or any font in the PDF that is not in the kit. In graphics from elsewhere a foreign font is only a warning.
- Type smaller than `minType`; labels in the project's own graphics that get smaller than their placement allows.
- Text with a contrast below 4.5:1 (3:1 for large text) on the color it stands on.
- An image without alternative text. For logos it comes from the kit, for icons and pictures in an opening or block from the setting or from a default of the template.
- A file outside the project or on the network.

**Warnings**

- A page filled less than a quarter, except the last one, openings and contents.
- Lines that are clearly too long to read (about 85 characters), measured on running text.
- A heading or an introducing sentence alone at the foot of a page; a hint alone at its head.
- More pages than `maxPages`; labels too small in graphics from elsewhere; pictures with too few pixels; a very large file.
- Findings of veraPDF, if it is installed. Without it the skill says that the PDF is built for accessibility but was not verified.

**Look at the pages:** Does the opening look composed with this title? Is there a rhythm, or is every page the same? Do figures stand near their passage? Does every page look deliberate?

## 10. Safety

A text can come from anywhere. WeasyPrint would load files and addresses named in it, and can attach files to a PDF. The tool therefore gives it only files inside the project and the kit, nothing from the network, and no attachments. Links to web and mail addresses and within the document stay links. A link to a local file would write the path of the user's disk into a PDF that is passed on. It becomes plain text, with a warning.

## 11. Testing and acceptance

- Scripts are built test-first against the two fictional kits. **They get deliberately different templates**, to prove that nothing is built in: one a compact form with a page head in A4, the other a long form in another paper size with cover, chapter bands, margin notes and a back page.
- Each blocking check gets a document that must fail and one that must pass. Further tests: text without any instruction, second run without change, footnotes, long tables, nested lists, a very long title, right-to-left text, a script without spaces, old kits, no Pango, no `uv`, no network.
- CI installs veraPDF and requires PDF/UA-1 for all test documents.
- **Acceptance (call)**, on a private copy of the test project:
  1. Every template the project has today is rebuilt, and one existing document of each type is compared page by page with its original, in a dark and in a bright color world.
  2. The longest existing document runs through without help, and so does one with photos.
  3. One text goes from start to end with `--auto`, called by another skill.
  4. All results pass veraPDF.
  5. The blocks are enough to rebuild pages of the second private setup: one chapter opening, one page with margin notes, one back page. Local only, nothing of it is kept in this repository.
  6. The command runs on the owner's server, once the owner allows the check there.

## 12. Order of work

1. A trial of the uncertain parts with one compact fictional template: measuring overflow in the opening, comparing source and PDF text, fonts and fallback fonts, right-to-left pages, `uv` offline. If one of them fails, this design changes before the rest is built. Margin notes that do not overlap get a trial of their own.
2. Markdown, settings, instructions, structure.
3. Kit fields, templates, blocks, validation, samples.
4. Checks.
5. `pdf-document` with its reference files.
6. Templates in `visuals-onboarding`.
7. Acceptance, then release by `docs/family-docs.md`. As in stage 2, everything is developed on a branch and merged at once.

## 13. Left to the builder

Names of fields, commands and instructions; the libraries for Markdown and for reading PDFs (permissive licenses only; pypdfium2 fits, and saves users the installation of poppler); how margin notes are arranged; how sharply photos are reduced; tolerances of the checks; the wording of the skills.
