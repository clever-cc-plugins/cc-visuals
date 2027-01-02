# cc-visuals: skill ideas (working note)

Captured during brainstorming on 2026-12-24. This is not a design. The plugin design starts once the research is in (see `research-prompts/README.md`).

Markers: **(owner)** = decided by the owner in conversation; **(proposal)** = suggested by Claude, open to veto.

## Intent

A public plugin in the clever-cc-plugins marketplace that turns a topic, an idea or a finished text into ready-to-use visual output in the look of the project it runs in. It does for visuals what cc-concept and cc-content do for strategy and text: a uniform base, maintained in one place, instead of tools rebuilt in every project.

**Name (owner):** `cc-visuals`. `cc-design` was the working title; two other projects for AI agents already use it.

**First use (owner):** LinkedIn posts that stand on their own, as single posts or as series, and do not point to external content such as a blog article.

## Decisions

- **Central plugin, slim design kit in the project (owner).** The plugin holds planning, form choice, rendering and checks. The project holds its design kit: tokens, fonts, logo, frames, card types, preferences. Rejected: scaffolding separate skills and scripts into each project (copies drift apart), and building on Claude artifacts only (results live outside the repo).
- **Fixed frame, free centre (owner).** Logo, margins, type sizes and colour world are fixed by the kit; the graphic in the centre is designed for the message of each piece. Rejected: a fixed set of templates (uniform after a few posts) and fully free design (uneven quality).
- **Image and post text are created together (owner).** In a document post the document carries the detail; the post text must not simply repeat it.
- **Decorative images are in scope too (owner),** for social posts and for og:image and share images, typically a central motif from the article plus a large headline or an attention-grabbing statement or question.
- **Fully automatic up to the finished file (owner).** The user gives a topic, idea or text and gets files that are ready to use, without prompting for each image. For longer texts the plugin finds the places for graphics itself. How automatic this is depends on the user's preferences. Publishing is always done by the user.
- **Written from scratch (owner).** Requirements and public documentation are the only sources; no code or rule text comes from other projects. Projects with their own tools can switch to the plugin later, format by format, so that further development happens centrally.
- **Research before design (owner),** as with the sibling plugins: best practices per output form, independent of any particular design system.

## Proposals to carry into the design

- **Three image roles:** content image (carries the message), supporting graphic (clarifies a passage in a longer text), decorative image (attracts attention or sets a mood). Each role has its own planning rules.
- **Plan first, then draw and write:** message, form, and what goes in the image, the document and the post text. The text itself is handed to `cc-content:linkedin-post` with a briefing file, which that skill already accepts; without cc-content the skill writes a plain text itself.
- **Card types per series:** a document post repeats a few card types (cover, content card, quiet detail page, closing card); the free design happens once per series, not once per page.
- **Onboarding** imports a design system (from code, files or a Claude design system artifact), derives one from existing material, or creates one with the user, and then designs the frames for the formats the user needs. It uses the token format of the Claude design system artifacts so that exchange works in both directions.
- **Preferences file:** which texts get graphics, how many, whether to ask first. On request, onboarding adds a rule to the project's `CLAUDE.md` so that graphics follow a finished text without a prompt.
- **Checks before delivery:** text overflow, minimum type size at phone width, contrast, overlaps, facts identical with the text, plus a look at the rendered image.
- **Sample renders** protect projects from unnoticed changes in look after a plugin update.

## Order (owner, 2026-12-25)

1. Foundation, onboarding, self-contained posts: single image and document post, each with post text. Released as v0.1.0.
2. Vector graphics for running text, together with bringing an existing design system into the kit completely. Documents and print build on both. Built as `text-graphics` and as a part of `visuals-onboarding`, accepted by the owner on 2026-12-25.
   - 2b. Creating a new design system with the user, with positioning (cc-concept), brand voice (cc-content) and personal branding strategy (cc-career) as inputs when they exist. It holds up no other stage. Split into three releases on 2026-12-27:
     - Release 1: the format, creating and changing a system, website pages with a handover, and a kit that refers to the system. Built as `design-system`, `research-prompt` and a part of `visuals-onboarding`.
     - Release 2: taking over a corporate design manual statement by statement, and importing the values of any JSON, YAML or CSS file. Built as a part of `design-system`. A manual that is only meant for a kit still goes through `visuals-onboarding`.
     - Release 3: auditing an existing system, as a skill of its own. Built as `design-system-audit`.
     - Release 2 came before stage 4 (owner, 2027-01-01). Release 3 comes before stage 4, and stage 4 follows it directly (owner, 2027-01-02). A system in a form of its own is converted into the plugin's format before it is audited; what has to stay different is recorded as an exception and watched (owner, 2027-01-02).
     - The acceptance of release 1 with the plugin family's own design system is postponed until the plugin is finished (owner, 2027-01-01).
3. Designed PDF documents, with templates that live in the kit of the project. Built as `pdf-document` and as a part of `visuals-onboarding`, accepted by the owner on 2026-12-26.
4. Print-ready PDFs with color management
5. Images with a photo or a generated motif: share images, headers, banners, decorative images. After this stage a project with its own visual setup can switch.
6. Presentations and Office templates
7. Animation and short explainer videos

Each stage gets its own design, approved by the owner before anything is built.

## Requirements for later stages

- **Vector output on purpose (owner, 2026-12-24).** Some uses need a real vector graphic and not a picture of one, above all visuals that are placed in PDFs such as whitepapers made with WeasyPrint: small files, sharp at every size. Blog graphics can stay PNG, and anything that contains photos or generated images is rendered in the browser anyway. Stage 1 exports images only as PNG. Its centres mix HTML text with inline SVG, so they are not SVG files; documents already leave the browser as PDF with real text and vector shapes. Stage 2 has to decide how a visual becomes a standalone vector file, and "vector or pixels" becomes a property of the output, not of the project.
- **Graphics for running text are not only diagrams (owner, 2026-12-25).** The term covers every visual that needs no pixels and loosens up a longer text: charts and flows as well as number tiles, step cards, comparisons, schematic drawings, plans and sketches of interfaces.
- **Two engines, chosen by output (owner, 2026-12-25).** The browser renders posts, images and later video. WeasyPrint makes designed documents and print files, because Chromium supports neither running headers from the content nor bleed nor CMYK. Python and Pango are needed only by those who make such documents.
- **Drawings are reused, not redrawn (owner, 2026-12-25).** An SVG made for a text can also be placed in a social image (stage 5) or on a slide (stage 6). Each output still checks the drawing at its own size, because type that is legible in a document can be too small on a phone.
- **Document types belong to the project (owner, 2026-12-26).** What people need as a designed PDF differs too much for ready-made types in the plugin. A report, a CV or a whitepaper is a template in the design kit; the plugin brings structure, page breaks, accessibility and checks.
- **Presentations are shared with cc-coach (owner, 2026-12-25).** `presentation-coach` keeps message, structure, objections, notes and the editing of the file. cc-visuals chooses the form per slide, makes the graphics and, on request, a PowerPoint template from the kit. Each works without the other.
- **Replace a project's own visual setup only as a whole (owner, 2026-12-25).** Some projects already have a working design system with their own tools: diagrams as SVG, designed PDFs with templates and print files, all built on the same rules. The plugin takes over there only when it can do everything that works today, and when it can bring the existing design system into the kit format. Until then such a project keeps its own setup, and no kit is added next to it, because two places for the same colors and rules drift apart. Before planning a later stage, list what such a project can do today and use the list as its acceptance test.

## Open questions for the design

- How does onboarding arrive at a 4:5 frame when a design system only covers interfaces or A4 documents?
- Which rendering path covers image, document and later video with the fewest dependencies?
- How does the plugin behave with a model that is weak at visual work?
