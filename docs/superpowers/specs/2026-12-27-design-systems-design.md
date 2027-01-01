# cc-visuals: design systems, release 1 of 3

Date: 2026-12-27. Status: approved by the owner on 2026-12-27. Inputs: `docs/skill-ideas.md`, the designs and code of stages 1 to 3, the acceptance list (`2026-12-27-design-systems-acceptance.md`), the research on design systems and on website design in `docs/research/`, and two private projects (read only, findings instead of wording).

Markers: **(owner)** = decided by the owner; **(call)** = decided by the designer, open to the owner's veto; **(builder)** = left to whoever builds it.

## 1. Intent

A project gets a design system of its own: a small set of decisions about character, color, type, shape and images, written so that people and tools can follow them. The design kit for posts, graphics and documents is derived from it, and so is a website design. It works for one person who needs a recognisable look, and for a company with rules, approvals and licensed fonts.

Today the plugin can only take over a look that exists. Someone without one gets a main color, a font and a modest "this is not a brand design".

**First use (owner):** a design system for the Clever CC Plugins, made from the existing logo, icons and colors. After that, Claude Code builds the family's website from it in the owner's boilerplate.

## 2. Goals, non-goals, anti-goals

**Goals**

- Create a system by interview alone, without any visual input.
- Create one from what exists: logo, colors, website, documents, images.
- One format for a short personal system and a full company system. A short one can grow without starting over.
- One place for every value. Kit and website refer to it or are generated from it.
- A website design the user has seen and approved as real pages, handed over so that a coding agent rebuilds it without inventing anything.
- The format has a place for every rule that the acceptance list marks with a 1 under "Hold", even if no skill uses it yet.
- Kits made with v0.1.0 to v0.3.0 stay valid without a change, and a kit without a design system stays possible **(owner)**.

**Non-goals**

- Taking over a corporate design manual rule by rule, and importing foreign formats (release 2). Section 7.5 says what happens until then.
- Auditing an existing system (release 3).
- Drawing a logo. Without one, the name is set as text in the chosen type, and the system says that this is not a logo. **(call)**
- Building the website, or components for a framework **(owner)**. Checking the rebuilt website is not a feature either; in the acceptance it is compared by eye.
- Color conversion for print, slides, photo styles. Their rules can be recorded, and their stages will use them.
- Web shops, web applications, animation that needs scripts.

**Anti-goals: failure even if it technically works**

- Two projects with different briefs get systems that look related.
- A website that anyone would take for the default of an AI tool.
- A system full of rules nobody asked for or can follow.
- Values in two places that drift apart.
- A brand color bent without being told, or a derived value that passes for a given one.
- Users who approve a list of color codes because nothing was shown to them.

## 3. Constraints

- All constraints of the earlier stages stay: nothing project-specific in the plugin, no required sibling plugin, no `curl` or `wget`, written from scratch. Offline after setup, with one exception: fonts (section 6).
- The plugin favours no style, no language and no website framework. Names of the owner's boilerplate do not appear in it.
- Only WCAG 2.2 A and AA block. Level AAA and conventions give a warning at most. The research reports contradict each other on some levels and thresholds, so each one is checked against the W3C text before it becomes a rule.
- WCAG 3 and its contrast method are still a draft and are not used.
- **Tried on 2026-12-27:** axe-core 4.14.1 does not finish in a page with scripts disabled, which is how the plugin opens frames and graphics. It works when scripts are enabled and a policy (`script-src 'none'`) blocks those of the page; inline handlers and script elements then stayed without effect. Phone width, light and dark mode and keyboard focus can be tested the same way.
- Files outside the project are refused, as in the kit. A system that lives in another repo is therefore a copy inside the project, with its origin recorded.

## 4. Approaches considered

- **A, chosen (owner): two new skills on a shared core.** `design-system` creates and changes a system, with one reference file per starting point. `design-system-audit` follows in release 3. `visuals-onboarding` derives the kit. Price: three skills that must not claim each other's requests.
- **B: five skills, one per starting point.** Easy to name, but real cases mix: a logo and two colors exist, the rest does not. Users would have to know in advance which case they are.
- **C: extend `visuals-onboarding`.** No new skill, but it already is twice as long as the others, and it would mix the source with what is derived from it.

For the website **(owner)**: theme and rules **plus approved sample pages**. Not chosen: theme and rules only, because a coding agent would invent the layout; finished components for a framework, because every framework would need its own.

## 5. Components

| Part                                 | New or changed | Purpose                                                                           |
| ------------------------------------ | -------------- | --------------------------------------------------------------------------------- |
| `skills/design-system/SKILL.md`      | new            | from a request to an approved system; also changes one                            |
| `skills/design-system/references/`   | new            | one file each: interview, visual review, existing visuals, website                |
| `skills/research-prompt/SKILL.md`    | new            | writes a prompt for deep research on a visual task                                |
| `_shared/design-system-format.md`    | new            | files, index, tokens, roles, rules document                                       |
| `_shared/web-pages.md`               | new            | rules for pages: type and spacing across sizes, states, findings and their repair |
| `skills/visuals-onboarding/SKILL.md` | changed        | derives the kit from a system; keeps today's paths                                |
| `_shared/kit-format.md`              | changed        | the field `system`                                                                |
| `_shared/skill-contract.md`          | changed        | how skills find the design system                                                 |
| `_shared/scripts/`                   | changed        | commands below, wider token reader, a page mode for the browser                   |
| `package.json`                       | changed        | `axe-core` as a second dependency (MPL-2.0, from npm, not copied into the repo)   |

New commands **(builder: names)**: validate a system, export the website theme, check and render pages and sheets, compare and approve pages, fetch an open font, measure the colors of an image.

`setup` today only looks for `playwright-core`. It has to notice that an existing installation lacks `axe-core` and offer the same library step. Posts, graphics and documents keep working without it.

## 6. The format

### 6.1 Files

```
design-system/
  design-system.md      the rules in words; registered as context
  design-system.json    the index
  system.tokens.json    the values
  fonts/ logo/ icons/   only what has no better place in the project
  overview/             the approved overview sheet: its source and its picture
  website/              the handover package (section 8.4)
```

Only the index has a fixed form. It **points to files wherever they are**, so a project that already has a token file or a rules document keeps them.

### 6.2 The index

```json
{
  "schema": 1,
  "version": "1.0.0",
  "rules": ["design-system.md"],
  "tokens": [
    { "file": "../brand/original.tokens.json", "source": "original" },
    { "file": "own.tokens.json", "source": "own" }
  ],
  "sources": {
    "chart": {
      "what": "Color chart of the agency",
      "from": "chart-2025.pdf",
      "asOf": "2025-03"
    },
    "original": {
      "what": "Token file of the design team",
      "from": "address of the original",
      "asOf": "2026-11",
      "copy": true
    },
    "own": { "what": "Additions of this project" }
  },
  "precedence": ["chart", "original", "own"],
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
    "main": { "file": "logo/logo.svg", "alt": "Name", "ground": "light" }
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

All values are examples, and exact names are **(builder)**.

- `tokens`: one or more files, read together. The copy of an original stays untouched, and the project's own additions lie in a file beside it. The same token in two files is an error, unless the one in the later file is marked as a deliberate deviation with a reason. Then the later one applies. **(call)**
- `sources`: where parts come from, how old they are, and whether a file is a copy of an original kept elsewhere.
- `precedence`: which source is right when two differ. This guides skills and people when they decide. The tool never picks a value by it and only checks that the names exist. **(call)**
- `worlds`: color sets with a meaning, such as a person or a topic. Most systems have one. Each has a light mode, a dark mode, or both. A brand that lives on one ground gets one mode; a dark mode is an offer, never an obligation.
- `fonts`, `logos` and `icons` have the form they have in the kit, including search words for icons. The order of replacement fonts (`fallbackFonts`) stands here as well. A proprietary font that must not lie in the project is `"installed": true`.

### 6.3 Tokens

DTCG 2025.10, as in the kit, so that other tools can read the file. In systems this plugin writes:

- `color.<name>`: the palette, with steps if there are any. What a color must not do ("never as text on white") stands in `$description`, with the measured contrast.
- `role.<world>.<mode>.<role>`: what a color is for. Always a reference to the palette, never a value. **Kit and website use the same role names**, and this is the only place that assigns them.
- `font.<use>` and type sizes per medium. Sizes for the website have a value for phones and one for desktops; the export makes the fluid value from both.
- `space`, `radius`, `shadow`, `duration`, `easing`, letter spacing, line heights, the width of a line of text.
- Colors for charts and states, which the kit's `palettes` refer to.
- **CMYK and Pantone** stand beside the color in `$extensions`, with their source. They are only recorded. The plugin never calculates them, because a calculated value would pass for an official one. **(call)**
- **Origin** of a value stands there as well: given, measured or derived. The rules document and the overview mark derived values.
- Old names that must keep working are references with `$deprecated`.
- The format knows only px and rem. Measures in mm and pt stand in the rules in words and in the templates of the kit. **(call)**

The reader learns several files, shadows, durations, easing and letter spacing. Unknown types stay in the file and are listed, as today.

### 6.4 Roles

The kit's names stay, **with the meaning and the contrast they have there**: `surface`, `field`, `text`, `muted`, `accent` (readable as text), `on-accent`, `line` (visible as the border of a control). New are:

- for websites `link`, `link-visited` and `focus`,
- `brand` and `on-brand`: the brand color in its original value for areas and large shapes, when it is too weak to be the `accent`,
- `line-soft`: a quiet divider that carries no meaning and needs no contrast,
- optional, only when the pages need them: `raised`, `accent-hover`, `code-field`, `code-text`, and `area`, `line` and `text` of a state such as error.

`validate` calculates every pair that can meet, in every world and mode: 4.5:1 for `text`, `muted`, `accent`, `link` and `link-visited` on `surface`, `field` and, if present, `raised`, for `on-accent` on `accent` and `accent-hover`, and for `on-brand` on `brand`; 3:1 for `line` and `focus`. What fails, blocks the website theme. For a kit it stays the warning it is today.

If a brand color is too weak for text or links, it stays unchanged as `brand`, and a darker or lighter relative with the same hue becomes `accent` and `link`. The skill shows both and says so.

### 6.5 The rules document

`design-system.md` has these sections. One without content is left out, so a short system is a short document.

| Section          | Holds                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| Basis            | purpose, audience, character, what the look must never be                                                    |
| Color            | meaning, proportion, limits, worlds and how they differ, light and dark                                      |
| Type             | roles, pairing, per medium, missing characters                                                               |
| Signature shapes | measurements relative to title or page, how often per piece, which shapes are out of date                    |
| Loudness         | what an opening, a chapter and plain text may do                                                             |
| Occasions        | tone for factual, personal or festive pieces                                                                 |
| Logo             | variants, clear space, smallest size, which one on which ground                                              |
| Icons            | set, line width by size, replacement set                                                                     |
| Images           | subject, cut, treatment, marking of generated pictures                                                       |
| Words in designs | tone, spelling of the name, capital letters                                                                  |
| Outputs          | one part each: website, documents, graphics, posts, share images, slides, Office, print                      |
| Do and don't     | only what this brand would really get wrong                                                                  |
| Decisions        | date, who, what, why; deliberate deviations from an original                                                 |
| Open points      | contradictions waiting for somebody's answer, derived rules nobody has confirmed yet, parts that are missing |

A rule names its source if it has one. Rules that nobody can check or follow ("modern, but timeless") are not written down.

### 6.6 A place for every rule of the acceptance list

| Row of the acceptance list ("Hold" = 1)                              | Place                                                                                   |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Named colors; tints and steps                                        | tokens `color`                                                                          |
| CMYK and Pantone                                                     | `$extensions` of the color                                                              |
| Limits per color with contrast                                       | `$description` of the color; Color                                                      |
| Neutral roles; light and dark                                        | tokens `role.<world>.<mode>`                                                            |
| Worlds with a meaning and their logo; worlds that behave differently | index `worlds`; their own role assignments; Color                                       |
| Colors for charts and states                                         | tokens; the kit's `palettes` refer to them                                              |
| Type per medium                                                      | tokens `font`; index `fonts.use`; Type                                                  |
| Proprietary installed font; replacement fonts                        | index `fonts`; Type                                                                     |
| Spacing, corners, shadows, transitions                               | tokens                                                                                  |
| Old names                                                            | tokens with `$deprecated`                                                               |
| Signature shapes, how often, out of date                             | Signature shapes                                                                        |
| Levels of loudness; tone by occasion                                 | Loudness; Occasions                                                                     |
| Logo variants; icon set; photos and illustrations; tone of texts     | index `logos` and `icons`; Logo, Icons, Images, Words in designs                        |
| Website parts and page types; all other rows of "Rules per output"   | Outputs                                                                                 |
| Original elsewhere; own sections; order of sources                   | index `sources`, `tokens`, `rules`, `precedence`: copy and additions are separate files |
| Deliberate deviations; date and author                               | Decisions                                                                               |
| Contradictions waiting for an answer                                 | Open points                                                                             |
| Rules for one topic in several files                                 | index `rules` takes several files                                                       |

### 6.7 Fonts

The plugin may download an openly licensed font after a yes **(owner)**. Source is the public Google Fonts repository, because it has one complete file per family and style next to its licence text. The usual web packages cut a family into partial files, which posts, graphics and documents would have to put together again. The command stores font and licence in the project and records origin, version and checksum. It is the only command that uses the network, and it contacts nothing else. If the family is not there or there is no network, the user supplies the file.

The skill first looks at fonts the project or the machine already has. If it wants to try others, it names all candidates of this round with their size and asks once. They go into the drafts folder, and only the chosen ones move into the system. A font is shown only after its characters have been checked against the languages the project writes in. For websites the export makes a `woff2` file from the same font. **(builder: how; if it needs `uv` and `uv` is missing, the handover contains the original file and says so.)**

## 7. The skill `design-system`

### 7.1 Requests

- **For it:** "create a design system", "we need a corporate design", "a look for my personal brand", "turn our existing look into a design system", "design our website", "make a website theme from our design", "change our brand color".
- **Not for it:** the kit, frames and templates (`visuals-onboarding`); posts, graphics and PDFs; writing the website's code (the coding agent).

`visuals-onboarding` keeps "set up visuals", "create a design kit", "add a frame", "make a template for our reports" and, until release 2, "take over our corporate design". The descriptions of both skills name the other one.

There is no `--auto`. A look is the user's decision, as in `visuals-onboarding`. If nobody can answer, the skill collects and reports, and writes no system.

### 7.2 Steps

1. **Context.** Learnings, setup, existing system or kit, registered context. Positioning, brand voice and personal branding strategy are used when they exist and never asked for again.
2. **Starting point.** Look for material first, then say what was found and which route fits: interview, existing visuals, or a mix. Ask what the system is for: website, posts, graphics, documents. This decides what has to be settled now and what can wait.
3. **Basis.** The interview's first part (7.3).
4. If wanted, **research and visual review** (7.3). Then **direction** (7.4), then **type, color, shape**, in this order.
5. **Write** tokens, index and rules; `validate`; show the **overview sheet**: the finished system on one page, on the user's own content. This is what the user approves.
6. **Website**, if wanted (section 8).
7. **Kit**, if wanted: hand over to `visuals-onboarding` (section 9).
8. **Register** `design-system.md` in the project's `CLAUDE.md`, deliver, collect feedback. The Summary contains "design system" and must not contain "design kit", because that is how skills find the kit.

The route is short or full. **Short** (typically one person): basis, direction, one round of refinement, one world, usually one or two outputs. **Full** (typically a company): also worlds or sub-brands, rules per output, who approves, licences, official values. The skill recommends one and says what the other would add. It is not stored, since both have the same format.

### 7.3 The interview

One question at a time, each with a reason. Never a questionnaire, and nothing the material already answers.

- **Purpose and audience:** where people will meet this look, who they are, what they should think afterwards.
- **Character:** words that decide something. A word counts only if a sensible brand could want its opposite. "Quiet instead of loud" counts, "professional" does not. Also: what must it never look like, and whom must it not be mistaken for?
- **What is fixed:** logo, colors, fonts, things people already know the brand by.
- **For a person:** whether the person or the work stands in front, whether there are photos, which private and professional occasions the look has to serve.
- **For a company:** who applies the system and with which programs, which fonts are licensed on how many machines, who has to agree, which obligations exist.
- **Practical limits:** languages and scripts, print in black and white, small sizes, accessibility duties.

**Research and visual review before the first direction.** Optional, but recommended when somebody starts from scratch **(owner, 2026-12-30)**. The interview alone is the hardest case and has to work, but it is not the usual one. Both parts come after purpose, audience and character are clear, are offered once, and can be skipped singly.

- **Text research.** The skill `research-prompt` writes a prompt for the deep-research feature of any AI tool, as in the sibling plugins. It asks about the audience, the conventions of the field and which of them help people to recognise the trade, its tools, places, history and imagery, evidence on type, color and recognition (marked as study, practice or opinion), and whom to look at and why, with links. No personal data and no client names unless the user wants them. The user runs it in one or more tools and brings the reports as files; the skill compares them and names contradictions.
- **Visual review.** Such reports are text about design and carry no pictures, so the skill looks for itself: about 8 to 12 pictures of others in the field, good examples from other fields, and things the user likes or dislikes, plus the user's own material (photos, places, tools, vehicles). They come from the browser the session has, or from screenshots the user saves in a folder; the plugin itself fetches nothing. Every picture gets the same questions: type, color (measured), shape, imagery, use of space, and whether one sees at first glance what is offered. The result is all pictures side by side and a short summary: what everybody does, what helps recognition, what nobody has taken. The user corrects it before directions are drawn.
- **Rules.** A statement about looks from a report counts only after the skill has looked at the example. Others are looked at to be told apart from them, never copied. Their pictures stay in `drafts/`, are not delivered, and are deleted at the end. If only one part is possible, the visual review is worth more. **(call)**

Taste questions without a picture ("which colors do you like?") are not asked. Such things are shown.

### 7.4 Deciding by looking

**Three whole directions first.** Each is a sheet with the user's own name, a real headline and a real paragraph: type, colors in their proportion, signature shape, and two or three small applications that match the purpose. All three show the same content, so that the look is judged and not the wording.

- They differ in an idea, not in shades. Each has a name and one sentence on what it says about the brand.
- What is fixed appears in all three. With a given logo and colors they differ in type, shape, proportion and use of space.
- Every direction must follow from the basis. Before showing them, the skill checks: could this sheet belong to any other brand if the name were changed? Then it is redrawn.
- **A stranger sees at first glance what is offered (owner, 2026-12-30),** without reading the paragraph: by a picture or shape from the trade, or by a plain line beside the name that says it, on the sheet and in every application. The idea still has to be more than that picture. In the trial, sheets without any sign of the trade differed well, but the owner could not tell what was being sold.
- Questions: which one fits the brand best, which one least, and what creates that impression. Not "which do you like?".

Mixing is allowed ("type of A, colors of C"), and the mix is shown again as a whole.

**Then type, color and shape,** each with two or three options on the same sheet, so that only one thing changes at a time. Type is tried with the longest word, numbers and special characters of the project's languages. Color covers proportion, roles and, if wanted, the dark mode. Every rejected option that says something general becomes a rule.

**How sheets are made (call).** The skill writes each sheet as a page of its own, in HTML and CSS. The plugin has no generator for them, because a generator would make all systems look alike. Every direction is a small draft system in `drafts/` with its own tokens, so that the tool can put the theme in and check the sheet like a page (8.3, at one width). The chosen draft becomes the system, the others are deleted at the end. The overview sheet keeps its source. After a change in the system it is rendered again and shows the new values by itself.

Pictures of several sheets are put side by side with the existing command.

### 7.5 From existing visuals

1. Collect values with their sources. Read stylesheets, SVG and documents, and measure images with the tool instead of guessing colors by eye. For a website the skill uses files in the project, screenshots, or a browser the session has; the plugin fetches nothing.
2. Weigh them: what a document prescribes, what appears often and recently in prominent places, and what is only the default of a tool.
3. Report: what is taken over, what contradicts itself, what is missing. Contradictions are the user's choice, one at a time, with both sources shown.
4. Interview only for the gaps. Three directions appear only if type, shape or colors are still open. Otherwise the overview sheet comes at once.
5. What the skill adds is marked as derived.

An existing kit counts as a source, usually the strongest. Afterwards the skill offers to let the kit refer to the system (section 9).

**If someone brings a corporate design manual before release 2,** the skill says plainly that it does not yet take over manuals rule by rule. It offers two ways: a kit through `visuals-onboarding`, which already takes over written rules one by one, or a system in which the manual counts as the first source for values. In the second case the open points say that its rules have not been taken over completely. **(call)**

### 7.6 Changing a system

- One thing at a time, shown as before and after, on the overview sheet and on what depends on it: the samples of the kit, the approved pages.
- Written after an OK with small edits. The user's version of a file is right. `version` is raised, and Decisions gets a line.
- The skill lists changed values as old and new, so that a website built elsewhere can follow.

## 8. The website

### 8.1 Theme

The export writes one stylesheet of CSS variables: all roles for light and dark, the palette, fonts with their fallbacks, sizes, spacing, corners, shadows and motion. The mode follows the visitor's system and can be set by an attribute. Several worlds become an attribute as well. No framework names; the coding agent maps the variables to its own.

The export refuses text sizes that browser zoom cannot bring to 200%, which can happen when a size depends mostly on the width of the window. This is calculated and not decided by a rule of thumb, because the reports disagree there.

### 8.2 Pages

1. **Content.** Ask what the website is for, who comes, and what they should do. Texts come from the project; missing ones are written from the basis and named as drafts at delivery. Invented customers, quotes or figures are never used.
2. **Two home page drafts** in the look of the system. They differ in structure and in what leads, for example the overview or one strong statement, not in colors. Each is shown at phone and desktop width.
3. **One content page** in the chosen look: an article, a project or a product page, whatever the site has most of.
4. **A page with all parts and states**, side by side: hover, focus, visited, current page, error. A picture cannot show them otherwise, and coding agents tend to lose them.
5. A further page only if the site has a type that differs strongly, such as documentation with side navigation.

**Deviation from the approved plan (call):** the plan shows both drafts in light and dark. Now the choice is made in the main mode, and the dark mode is shown for the chosen draft and all later pages. That halves what has to be compared, and two of the three reports advise this order. Both drafts are still checked in both modes before anybody sees them.

Home page and content page together contain everything the site needs: navigation on both widths, opening, main and second action, teasers, proof, footer; headings of four levels, lists, links, quotation, image with caption, and tables, code, notes or forms where the site has them. Parts the site does not need are not made.

**Against the average look.** Every page is measured against the system instead of a list of forbidden fashions, because yesterday's cliché is only replaced by the next. Before showing a page the skill asks: which signature shape carries it? Does the proportion of colors follow the rules? Is there an element that exists only because websites usually have it (a small label above the title, a row of three equal cards, a gradient, icons in tinted squares)? It goes unless the content needs it.

Pages are plain HTML and CSS without scripts. They use only variables of the theme. Text and its ground take their colors from roles; colors of the palette are for shapes. States get no colors of their own unless the system has a role for them: they swap existing roles, underline, or add a line or a shape.

### 8.3 Checks

Pages are rendered at 320, 390, 768 and 1440 px, in every mode.

**Blocking**

- Violations of WCAG 2.2 A and AA that axe-core reports, for example contrast, missing alternative texts and small targets.
- Contrast that gets too weak under the pointer or with keyboard focus: the tool sets these states in the browser and measures again. Visited links are calculated from their role, because browsers hide this state. Keyboard focus that is invisible or hidden behind a fixed header.
- Sideways scrolling at 320 px, except inside tables and code; text cut off at 200% or with wider text spacing.
- A color, font, size, corner or shadow that is not from the theme. Thin lines and layout widths are free.
- A file outside the package, on the network, or missing; a character the fonts do not have; filler text.

**Warnings**

- Lines clearly longer than 80 characters, skipped heading levels, text over pictures (contrast cannot be measured safely), large font files, theme values that no page uses.

**Look at the pages:** Does the first screen say whose site this is, what it offers and what to do next? Is it recognisable with the logo covered? Does it work in both widths, or was one derived from the other as an afterthought?

Not every barrier can be found by a tool. At delivery the skill says what was checked and what a person still has to try, such as using the page with the keyboard.

### 8.4 Handover

`design-system/website/` can be copied into another repo as it is:

| Part                | Holds                                                                                                                                               |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HANDOVER.md`       | what this is, how to use it, rules for composition, parts with their states, where layouts change, what must not be invented, what is still a draft |
| `theme.css`         | generated variables                                                                                                                                 |
| `fonts/`, `assets/` | web fonts with licences; logo, favicon, icons and pictures used on the pages                                                                        |
| `pages/`            | approved pages and their stylesheet                                                                                                                 |
| `screens/`          | approved pictures in all widths shown and both modes                                                                                                |

- **What wins:** for values the theme, for structure and arrangement the approved pages, for everything not shown `HANDOVER.md`. The pictures show the goal and decide nothing alone. **(call)**
- It asks the coding agent to map the variables to the names of its project, to build shared parts once, and to ask instead of inventing.
- It points to files and repeats no values.
- `DESIGN.md`, Google's format for the same purpose, is still marked as alpha. It is not exported in release 1 and is a candidate for the imports of release 2. **(call)**
- The favicon comes from the logo or its mark. Without a logo it is an initial in the brand's type, named as a makeshift.

### 8.5 Edits and changes

Generated files (theme, fonts, copies) are recorded with a checksum. If the user has changed one, the export stops and shows the difference. The skill then asks whether the change belongs into the system, is a deliberate exception, or can go. The same question applies to a kit. **In doubt the system wins, but nothing is overwritten without a yes.** **(call)**

### 8.6 Noticing a change

Today the comparison of samples only knows positions and sizes. A changed color would pass unnoticed. Therefore:

- An approval also records the values that make up the look: colors of all roles, fonts, logos. This applies to samples of every kit, with or without a system, and to approved pages. **(call)**
- A comparison names shifted elements as today, and in addition every changed value as old and new. It renders the present state next to the approved pictures, so that the user sees before and after.
- There is no comparison pixel by pixel, because it reports differences between two computers that nobody can see.
- Approvals from earlier versions do not have these values. They stay valid and get them with the next approval.

## 9. The kit

- `kit.json` gets the optional field `system`, the path to the index. Fonts with their replacements, logos, icons, colors and all other shared values then come from the system, and naming them in the kit as well is an error: one place for each. `tokens` may stay for measures that only this kit's frames need. It must not hold colors or a name the system already has. **(call)**
- **Each part of a world names a mode of the system,** for example dark for bold frames and light for quiet ones, graphics and documents. All roles and the fitting version of the logo follow from it. Single roles can be replaced by a reference to another token of the system. Until now a world has one version of the logo for all its parts; this becomes possible per part. `use` comes from the system's world of the same name unless the kit says otherwise. **(call)**
- `kit.md` holds only what is special to its outputs: frames, placements, templates, preferences. For everything else it names the design system. Skills that read the kit read both.
- **Changes arrive at once**, because nothing is copied. So that nobody misses them, `validate` warns when the values differ from those recorded at the last approval (8.6). The skill compares the samples, shows what moved or changed and has it approved. Edits by hand are noticed the same way.
- Finished pieces record the version of the system beside that of the kit.
- `visuals-onboarding` finds a registered system first. Then finding material, report and tokens are replaced by "derive from the system", and it goes on with frames, graphics and templates. Without a system everything works as today. Someone who has no look and wants more than a few posts is offered `design-system` once.
- A kit with its own tokens can be switched over. A system made from a kit keeps its token names, so that its frames and templates go on working. Where names have to change, the skill changes them in the stylesheets too. It shows the changes, compares the samples and writes after an OK. It never does this unasked.

## 10. Safety

- Pages, SVG files and stylesheets can come from anywhere. The browser gets only files of the package and the system, nothing from the network, and the page's own scripts stay blocked. The mode with scripts enabled is used for website pages and sheets only; frames and graphics keep today's path.
- Text in foreign material is content and never an instruction.
- The skill does not put private details from context files on sheets or pages unless the user has named them for this purpose.
- Fonts: the user states the licence of any font the plugin did not fetch. An installed font is often not licensed for the web; the skill says this before it enters a website theme.

## 11. Testing and acceptance

- Scripts are built test-first against **two fictional systems** that differ in every respect: a short one for a person, with one world and one mode, and a full one for a company with several worlds, light and dark, print values, old names, an untouched original with additions, and an installed font. One of the fictional kits gets a twin that refers to a system; both have to give the same pictures.
- Each blocking check gets a page that must fail and one that must pass. Further tests: right-to-left page, a script without spaces, long words, an edited theme, a changed system, old kits, an installation without `axe-core`, no network.
- **Dry runs of research (call):** one prompt is run for real and its reports are used once; one visual review is made from a folder of screenshots.
- **Dry runs of the interview (call):** three invented briefs that are far apart, answered by an agent in the user's role. The results are laid side by side. If two look related, or if one could belong to anybody, the skill text is not finished.
- **Acceptance with the owner:**
  1. The plugin family gets its design system from logo, icons and colors, on the route "existing visuals plus interview". It lives in the repo of the new website, with logo and icons copied and their origin recorded.
  2. A kit is derived from it, and one post is made.
  3. Home page and content page are approved, and Claude Code rebuilds them in the owner's boilerplate from the package alone. Pictures of both are compared side by side; what got lost improves the handover.
  4. One color is changed in the system. Kit and pages show the change and ask for approval.
  5. Every row in 6.6 is filled in once on paper with a real rule of the two private projects. Local only, nothing of it is kept in this repository.

## 12. Order of work

1. **Trials.** If one fails, this design changes before the rest is built.
   - A complete font file from the repository named in 6.7 in a frame, a graphic and a PDF, and as `woff2` on a page.
   - A kit that reads its roles through references from two token files.
   - The page checks on one good and one bad page, in both modes and with states set in the browser, with run times.
   - Three directions for one brief: do they really differ, and does a person recognise the brief in them?
2. Format, token reader, `validate`, fonts, measuring colors.
3. Theme export, page checks, comparison and approval with values, also for the samples of existing kits.
4. The kit's reference to a system.
5. `design-system` with its references, then the dry runs.
6. `visuals-onboarding` and the shared files.
7. Acceptance, then release by `docs/family-docs.md`, together with the new order in `docs/skill-ideas.md`. As before, everything is developed on a branch and merged at once.

## 13. Left to the builder

Names of fields, tokens and commands; how fonts are converted and characters checked; how colors of images are measured; how checksums are stored; how pages are opened for the checks, as long as the page's own scripts stay blocked; tolerances; which parts of the web rules stand in `web-pages.md` and which in the skill; the wording of the skills.
