# cc-visuals stage 1: design kit and self-contained posts

Date: 2026-12-24. Status: approved by the owner on 2026-12-24. Inputs: `docs/skill-ideas.md`, the ten research reports in `docs/research/`, the brainstorming conversation of 2026-12-24 and a throwaway render test.

Markers: **(owner)** = decided by the owner; **(call)** = decided by the designer, open to the owner's veto; **(builder)** = left to whoever builds it.

## 1. Intent

The user gives a topic, an idea or a finished text and gets a LinkedIn post that is ready to publish: the visual, the post text and the accessibility text, in the look of the project the plugin runs in. The post stands on its own and does not depend on external content. Publishing is always done by the user. **(owner)**

The plugin does for visuals what cc-concept and cc-content do for strategy and text: one base, maintained centrally, instead of tools rebuilt in every project.

**First use (owner):** a private project of the owner with a mature written design system (colors, fonts, logo, icons, form rules) and no social format. It is used on a desktop and on a Linux server without a display.

## 2. Goals, non-goals, anti-goals

**Goals**

- Single-image posts, document posts (a PDF that readers swipe through) and series of separate posts.
- Fully automatic from the request to finished files, unless the user's preferences ask for a stop. **(owner)**
- A design kit in the project that holds everything project-specific. The plugin holds everything else.
- An onboarding that adopts an existing design system and derives the missing social frames from it.
- Runs on Linux, on a desktop and on a server without a display.

**Non-goals for v0.1.0**

- Decorative and share images, graphics for long texts, video, long PDFs and slides. Each gets its own design later. **(owner, order of stages)**
- Image generation, and text placed over photos. The user's own screenshots may appear in the free centre. **(call)**
- Creating a full brand design from nothing. A project without a design gets the short path in section 6.5.
- Platforms other than LinkedIn. The 4:5 image works elsewhere, but text and limits are written for LinkedIn. **(call)**

**Anti-goals: failure even if it technically works**

- Posts that all look alike, or centres that are lists with icons although the message has a structure that could be drawn.
- An image that cannot be read on a phone, or a claim in the image that the source does not support.
- Post text that only repeats the visual.
- Private information from the project's context files in a public post.
- Project-specific colors, fonts, names or layouts in the plugin or its tests.

## 3. Constraints

- Repo structure and conventions follow the marketplace guideline. Skill instructions are English; what the user sees is in their language.
- The plugin works for posts in any language, like its siblings: number formats, digits, word breaks and writing direction follow the language of the post. No rule, check or example may assume a particular one.
- Written from scratch. **(owner)** The owner pointed to existing projects as a source of experience. Findings may be used; code and rule texts are not copied, because the plugin is public under MIT.
- No required sibling plugin. cc-content is used when it is installed.
- Context enriches and is found through the `## Context files` table by matching the Summary, as in the siblings.
- Projects of this family often deny `curl` and `wget`. The plugin needs neither.
- **Nothing from the first project is built in. (owner)** Its colors, fonts, logo, bar, frames and form rules live only in that project's kit. The plugin contains no default look, no default frame and no fallback color or font: a missing value is an error that names the field, never a silent replacement.
- Rendering works offline after setup.
- macOS and Windows are supported by design, but v0.1.0 is only tested on Linux, and the README says so. **(call)**

## 4. Approaches considered

**Rendering**

- **A, chosen (owner): HTML/CSS with inline SVG, rendered through `playwright-core`.** The browser breaks lines, so text length is not guesswork. One source gives PNG and PDF, the page can be measured, and video can follow later. It costs Node 22+, one npm package and a browser.
- **B: the same source with Chrome driven from the command line.** No npm package, but weaker control of fonts and network access, and video would need Playwright anyway.
- **C: hand-placed SVG with a small renderer such as resvg.** Smallest download, but every line break and text width has to be worked out by hand, and checks are weak.

**Freedom of design**

- **Chosen (owner): fixed frame, free centre.** Fixed templates turn uniform after a few posts. Fully free design is uneven, and models often drift from written style rules. With the frame rendered from files, the model cannot get logo, margins or type wrong.

**Frames for the first project (owner, chosen from three rendered variants; they belong to that project's kit, not to the plugin)**

- Full color surface with a large title for single images, covers and closing pages.
- White head with a pale surface for quiet detail pages.
- Not chosen: a color stage with an overlapping circle. The circle takes room from the title.

**What the render test showed:** the engine works with an installed Chrome, and a drawn centre can carry the message without a list. The first version had a title touching a shape and single words alone on the last line. The simple checks missed both and a look at the image found them. Both layers are therefore mandatory (section 8).

## 5. Components

```text
plugins/cc-visuals/
  package.json, package-lock.json      playwright-core, exact version
  skills/
    visuals-onboarding/SKILL.md
    social-post/SKILL.md
    _shared/
      skill-contract.md                step sequence, context lookup, language, feedback
      kit-format.md                    the design kit, field by field
      visual-planning.md               when to draw, form choice, honest numbers
      layout-and-legibility.md         budgets, sizes, contrast, reading order
      linkedin-posts.md                formats, platform facts with check date, text roles
      learnings-protocol.md            exists, unchanged
      scripts/                         setup check, render, checks, kit validation
```

Two skills are enough for this stage. Later stages add skills and reuse `_shared/`. The split of the reference files is a **(call)**; script names and count are **(builder)**.

## 6. Design kit and onboarding

### 6.1 Contents

The kit is a folder in the project. The default is `design-kit/`; onboarding proposes a folder next to existing design files if there is one.

| File                   | Holds                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `kit.md`               | Rules in words: character, form rules, icon style, do and don't, preferences. This file is registered as context |
| `kit.tokens.json`      | Colors, type, spacing as DTCG design tokens                                                                      |
| `kit.json`             | Kit version, paths to fonts, logos and icons, color worlds, frames, output settings                              |
| `frames/<id>.html/css` | One frame each: fixed layer and slots                                                                            |
| `samples/`             | A few fixed sample pieces with approved renders                                                                  |

- **Assets are referenced, not copied.** `kit.json` points to files that already exist in the project. **(call)**
- **Token format: DTCG 2025.10**, the stable format of the Design Tokens Community Group. The owner asked for the choice that lasts beyond the first project. Both research tools recommend it, Figma and Style Dictionary support it, and it belongs to no single product. The Claude design system format serves one product that can change it at any time. A small adapter reads a Claude design system into DTCG during onboarding; writing back to one can be added later without touching any kit. This replaces the proposal in `skill-ideas.md`. The kit works without any connection to claude.ai.
- **Supported part of DTCG:** the types the plugin needs (color, dimension, font family, font weight, number, typography) and references between tokens. Other types are kept in the file and ignored with a note. No token build tool is required. **(call)**
- **Color worlds:** a kit can hold several named sets that map roles (surface, text, accent, line, bar and so on) to tokens. They are defined in `kit.json`, because support for the DTCG module for themes is still patchy. Frames and centres use roles, never color values. One world is the default.
- **Schema check:** a script validates `kit.json`, tokens and frames and names the broken field.

### 6.2 Frames

- Canvas 1080 × 1350 px, exported at double resolution.
- The fixed layer holds the logo, surfaces, bars, margins, title style and page number. Slots: `kicker`, `title`, `centre`, `source`, `page`. The centre has a fixed size per frame.
- Two frame roles exist in this stage: **bold** (single image, cover, statement, closing) and **quiet** (detail page).
- Title size steps down in fixed steps when the text is long. Below the last step the text is shortened, never the type.

### 6.3 Preferences (in `kit.md`)

Output folder; stop before drawing (default: no); personal profile or company page; language and form of address; whether exports are kept in Git (default: yes); default color world. The defaults are **(call)**.

### 6.4 Onboarding flow

1. Run the setup check (section 9).
2. Look for design material: registered context, token files, CSS variables, style documents, fonts, logos, icons, existing graphics. If a Claude design system is named and reachable, read it.
3. Report what was found and what is missing. Conflicts are shown as a choice, never resolved silently.
4. Take over colors, type, logo and form rules with their existing wording as the source.
5. Render 2–3 bold frames and one quiet frame with the same real topic of the user, show them side by side, and let the user choose. A frame for a new format is recomposed from the brand's elements, not scaled from A4 or an interface.
6. Ask for the preferences, one question at a time, each with a default.
7. Write the kit, render the samples, register `kit.md` in the context table.

Running it again changes single answers or adds a frame. It never rewrites a kit the user has edited without showing the change.

### 6.5 Projects without a design

Onboarding asks for a logo (optional), one main color and a font file or installed font, then continues with step 5. It says plainly that this is a starting point and not a brand design. **(call)**

Font licences: onboarding records what the user states about each font and never downloads or bundles commercial fonts.

## 7. `social-post`

### 7.1 Flow

Called with `--auto`, the skill runs unattended: it never asks anything, skips the feedback question, uses defaults for open preferences and names every assumption at delivery. Without the flag it may ask, but only where a step below says so. **(call)**

1. **Context.** Kit, preferences, learnings, and registered voice and audience files. Without a kit, offer onboarding; with `--auto`, stop with a message that says so.
2. **Plan**, written to `plan.md`: the one message, form, structure to draw, page plan, what goes into the visual and what into the text, and a fact list with a source per entry.
3. **Post text.** With cc-content, call `linkedin-post` with a briefing file that includes topic, account type, output language, what the visual already says, what the text has to add, and the fact list with the instruction to use only these facts. Compare every number, name and claim in the returned text with the list before drawing. Without cc-content, write a plain text by the rules in `linkedin-posts.md`.
4. **Draw** the centre of each page.
5. **Check and repair** (section 8), at most three rounds. If a blocking problem remains, deliver nothing as finished: show the state and name the problem. **(call)**
6. **Deliver:** file paths, the post text, alt text or document title, and one line on anything the user should verify before publishing.
7. **Feedback and learnings** by the shared protocol, asked once, not with `--auto`.

`linkedin-post` has its own feedback question. When it runs inside this flow, its answers come from the briefing and the only feedback question is the one in step 7. It also stops when no brand voice or organization context is registered. `social-post` checks this beforehand, states in the briefing that the gap is known, and names it at delivery. All of this is written into `social-post`; cc-content does not have to change. If a test shows that the other skill still stops, a small change there is proposed to the owner. **(call)**

### 7.2 Choosing the form

- **Single image:** one message with one structure.
- **Document post:** a sequence, a set of points or layers that need more than one image. Six to ten pages, starting with a cover that works alone and ending with a summary or closing page. At most about a third are quiet detail pages.
- **Series:** several separate posts whose parts are useful on their own. Each part is a single image or a document with its own text. The parts share a name, a numbering and one color world, and are planned together. **(call: series are part of v0.1.0, because the owner's first use names them)**
- **Text only:** when a visual would only repeat a sentence. The skill says so and delivers the text, unless the user asked for a visual.

In a document, the free design happens once: the plan sets one visual idea and a few page types, and the pages vary within it. **(call)**

### 7.3 The centre

- The structure of the message decides the form. A form that implies something untrue is not used: no cycle without a return, no funnel without a loss, no pyramid without rank.
- Draw before listing. A list is used only when the content has no other structure.
- About four things to compare at once, labels instead of sentences, one accent on the element that carries the message.
- Bars start at zero, numbers carry a unit and a reference, icons carry a label.
- Text is HTML, shapes are inline SVG, colors are roles from the kit. No scripts and nothing from the network. The only files allowed are the kit's assets and images the user supplied, such as screenshots; the color check does not apply to the content of those images.
- The manifest records which kind of composition was used. The next post avoids repeating the last ones when the message allows it.
- `_shared/` offers small building blocks such as connectors, nodes and large numbers, not finished layouts. They help weaker models without making posts uniform. **(call)**

### 7.4 Text and visual

The visual holds structure and detail. The text holds why it matters, the author's view and the consequence. It also gives the core of the visual in two to four lines, so the post works for people who cannot see it. It does not walk through the visual again.

### 7.5 Truth and privacy

- Every number, name and claim in visual and text is in the fact list with its source: the request, a file or a checked link. Without a source it is left out, not guessed. One exception (owner, 2026-12-25): a statement anyone in the field can confirm by looking may stay as "general knowledge, not checked" and is named at delivery. It never covers numbers, names, studies, quotes, or advice on health, law, money or safety. Experiences and opinions are never invented.
- A visible source line appears whenever outside data is used.
- Context files shape tone and audience. A private fact from them goes into the post only if the user named it in the request. Anything borderline is named at delivery. Supplied screenshots are looked at for names, addresses and other private data before use. **(call)**

### 7.6 Output

One folder per post in the output folder, named by date and topic: `plan.md`, `post.md` (text, alt text or document title), `pages/`, the exported `image.png` or `document.pdf`, and `manifest.json` (kit version, plugin version, browser version, composition). A series has a parent folder with a short overview.

## 8. Checks

**Blocking, measured in the rendered page**

- Text cut off, outside its box or outside the margins.
- Unintended overlap, and text closer to a shape or edge than the kit's minimum distance.
- Type below 33 px on the 1080 px canvas, which is 11 px on a phone 360 px wide. Source line and page number may go down to 28 px. **(call)**
- Contrast below 4.5:1 for text (3:1 for large text) or 3:1 for meaningful shapes.
- A font other than the kit's was used, including for single characters.
- A color that is not in the kit.
- The centre changed or covered the fixed layer.
- A number in visual or text that is not in the fact list.
- Export problems: wrong size, wrong page count, image above 5 MB.

**Warnings:** a single word on the last line, more than about 50 words on a bold page, more than about four compared elements, a composition used in one of the last three posts.

**Look at the image.** The model views every page at full size and at 360 px width and answers fixed questions: What does it say within a few seconds? What is read first? Does the form fit the message? Is anything crowded, touching or misspelled? Do visual and text agree? A "no" goes back to step 4 of the flow. Measured problems cannot be dismissed by this look.

**Model hint:** if the session does not run on an Opus model, the skill says in one line, before drawing, that Opus usually gives better visual results, and continues without waiting. **(call)**

**Sample renders:** when the plugin or browser version has changed since the last run, the kit's samples are rendered again and their measured layout is compared with the approved one. A visible shift is reported before new posts are made.

## 9. Setup and rendering

- `playwright-core` is pinned to an exact version with a lockfile. According to the Claude Code documentation, dependencies with a `package.json` and lockfile in the plugin root are installed together with the plugin. If they are missing, the setup script installs them into the plugin's data directory.
- **Browser:** first the small headless Chromium that belongs to the pinned version, then an installed Chrome or Edge. The setup check names which one is used. A download happens only after the user agrees.
- **Server without a display:** the browser goes into the user's home directory. Its system libraries may need an administrator once. The setup check detects this and prints the command; it never uses `sudo` itself. This path is not yet tested on a server and is an early build task.
- **Isolation:** pages render without network access and may only load files from the project and the plugin.
- **PDF:** one page size, real text, embedded fonts, tagged with language and alternative text, because LinkedIn lets readers download the file. The research disagrees on tags; accessibility decides it. **(call)**

## 10. Answers to the open questions in `skill-ideas.md`

- **4:5 frame from an interface or A4 system:** onboarding recomposes it from the brand's own elements, renders variants and lets the user choose (6.4).
- **Rendering path:** HTML in a headless browser (section 4).
- **Models that are weak at visual work:** the frame is not theirs to draw, building blocks help with the centre, measured checks block faults, and the skill gives a hint (sections 7.3 and 8).

## 11. Testing and acceptance

- Scripts are built test-first. Tests use two fictional kits with openly licensed fonts that differ on purpose in every respect: color, type, logo position, frame geometry and corner style. Everything runs against both, and neither resembles the owner's project. Each blocking check has one page that must fail and one that must pass, including the two faults from the render test.
- A test scans the plugin's scripts and reference files for color values and font names, so that no design slips in.
- CI renders on Linux.
- **Acceptance (call):** in the owner's project, onboarding produces the kit with the two chosen frames. Then one single image, one document post and a series of two are made, on the desktop and at least one of them on the server. The release waits until the owner would publish them with at most small text changes.

## 12. Order of work

1. Setup check and rendering, tried early on the server: Node version, system libraries, browser download without administrator rights, and a ten-page document within the memory limit of the service that runs Claude there.
2. Condense all ten research reports into the reference files. The designer has only skimmed the Copilot reports and the one on decorative images, so the builder reads them in full and marks claims with a single source.
3. Kit format, validation and checks, with the two hand-written fictional kits.
4. `social-post`: single image, then document, then series.
5. `visuals-onboarding`.
6. Acceptance, then release by `docs/family-docs.md`.

## 13. Left to the builder

Field names in `kit.json`, script split, how the centre is kept from affecting the frame, exact distances and title steps, the set of building blocks, wording of the skills, and the look of the two test kits.
