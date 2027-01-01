# From Brand to Approved Pages: A Style-Neutral Method for an AI Website Design Assistant (status December 2026)

The approach that holds up best is to treat the brand as a small set of fixed decisions (a few colours in a fixed proportion, one or two typefaces, one signature shape, an image rule) expressed through a role-based theme of roughly 25–35 CSS custom properties, verified by measurable rules, and handed to the coding agent as reference HTML plus tokens plus screenshots rather than as screenshots alone.

**TL;DR**

- Build the theme from roles, not swatches: surface, text, border, link, accent/on-accent, focus, status and code colours, plus type, space, radius, shadow and motion tokens. Nearly every major system (Material 3, Radix, Carbon, USWDS, Tailwind v4) converges on this structure; a small content site needs about 30 values per theme.
- The binding standard is still WCAG 2.2 (W3C Recommendation, October 2023). WCAG 3 is a Working Draft (latest 10 September 2026) whose contrast method is "to be determined"; APCA is not in it. Use APCA, if at all, as a secondary design aid, never as the pass/fail test.
- AI-made sites look alike because unguided models sample the most common patterns (Anthropic's November 2025 post "Improving frontend design through Skills" calls this distributional convergence); the countermeasures that demonstrably work are explicit brand decisions in a machine-readable file, real content, reference HTML, and screenshot-based self-checking. Benchmarks show that screenshot-only handover loses spacing, font sizes and layout, so the approved HTML should be the source of truth.

Labels used below: **evidence** (specification, official documentation, peer-reviewed study, documented measurement), **practitioner opinion** (blogs, vendor analyses, convention) and **unverified** (not confirmed in a primary source). Each section ends with checkable rules.

---

## 1. From brand to website

### What carries a brand on the web

Websites become generic when the brand is reduced to a logo and an accent colour on top of a stock layout. The systems below show that recognition on screen comes from a few elements that are applied consistently:

- **Signature shape.** One geometric decision applied everywhere: IBM's square corners and 2x Grid, the GOV.UK "dot", a particular corner radius, a rule line, a cut corner.\[1\]\[2\] On the web this becomes a radius token, a border or divider style, and a recurring layout motif.
- **Type.** A brand face for headings (sometimes for body), with a defined scale. IBM uses Plex at specific weights;\[2\] Mozilla's Protocol defines a type scale per brand theme.\[3\]
- **Colour proportion.** Brands are recognised by how much of each colour appears, not only by the hex values. GOV.UK names primary blue and accent teal as its core colours,\[4\] and Mozilla describes its palette as mostly black and white.\[3\] A website should keep the proportion: large neutral surfaces, a brand colour used for a limited set of jobs, and an accent used sparingly.
- **Imagery.** Rules on subject, cropping, colour treatment and illustration style (IBM's Design Language has separate sections for photography, illustration styles and pictograms).\[5\]
- **Icons.** One icon style (stroke width, corner treatment, grid) used consistently; IBM separates UI icons, app icons and pictograms.\[5\]

### What stays constant and what changes between print, social and web

| Stays constant | Changes on the web |
|---|---|
| Logo and its clear space | Logo gets a reversed/dark-theme version and a small-size version for headers |
| Hue identity of brand colours and their proportion | Exact values: text-safe darker variants, dark-theme variants, focus and status colours that print never needed |
| Typeface families | Sizes become fluid or stepped per screen; weights and line heights are tuned for screens; web font subsets and fallbacks are added |
| Signature shape and image style | Grid becomes responsive; images get crops for narrow and wide screens |
| Tone of voice | Copy length shrinks for scanning; headings become navigational |

### Five public systems that cover both brand and website

**GOV.UK brand guidelines and GOV.UK Design System (UK Government)**
- Links: https://design-system.service.gov.uk/ and https://frontend.design-system.service.gov.uk/brand-refresh-changes
- The brand refresh launched on 25 June 2025; the guidelines name primary blue and accent teal as core colours, plus a refreshed logo, the turquoise dot and the GDS Transport typeface.\[4\]\[6\]\[7\]\[8\]
- The refresh was implemented as code: GOV.UK Frontend 5.10.0 (May 2025) introduced it behind a flag, and from v6.0.0 (February 2026) it became the only option.\[9\]\[10\] The header became blue and 60 px tall.\[7\]\[9\]\[11\]
- Cross-channel scope is explicit: one identity covers the website, GOV.UK Notify, Pay, Forms, the app and social media.\[6\] Even print was handled (v5.14.0 fixed the blue header background appearing in print).\[6\]\[11\]
- Lesson: brand changes reach hundreds of sites fastest when they live in shared components and tokens.

**IBM Design Language and Carbon (IBM)**
- Links: https://www.ibm.com/design/language/ and https://carbondesignsystem.com/elements/2x-grid/overview/
- Layered: Brand Center defines the brand, the Design Language is its visual expression (colour, type, 2x Grid, icons, illustration, photography, motion), and Carbon translates it into tokens and components.\[12\]\[13\]\[14\]\[15\]\[16\]
- The 2x Grid is concrete: breakpoints at 320, 672, 1056, 1312 and 1584 px with 4, 8 and 16 columns.\[17\]
- Lesson: separate brand definition from implementation, and let tokens be the bridge.

**Mozilla brand and Protocol (Mozilla)**
- Link: https://protocol.mozilla.org/docs/fundamentals/brand-themes (version 22.0.0)
- Protocol is the marketing-website system. It holds two brand themes, Mozilla (Mozilla Headline and Mozilla Text, mostly black and white) and Firefox (more colourful, Metropolis paired with Inter), switched by a single theme setting and exposed as CSS custom properties.\[3\]\[18\]
- The Firefox product UI uses a separate system (Acorn, https://acorn.firefox.com/). \[19\]
- Lesson: one component library can carry several brands when brand differences are confined to theme values and type scales.

**NL Design System and the City of Utrecht theme (Netherlands)**
- Links: https://github.com/nl-design-system and https://github.com/nl-design-system/utrecht
- White-label components shared by many public bodies; each organisation's house style is translated into design tokens (brand tokens, then common/semantic tokens, then component tokens), output as CSS custom properties. Licence EUPL-1.2.\[20\]\[21\]\[22\]
- Lesson: this is the closest public model to your assistant. Components and rules stay constant; the brand lives entirely in the theme.

**US Web Design System, USWDS (US General Services Administration)**
- Link: https://designsystem.digital.gov/
- Agencies map their brand onto theme tokens (primary, secondary, base, accent) that point to a fixed system palette, with token sets for colour, spacing units, type, measure (line length), shadow and opacity.\[23\]\[24\]
- Version 3.14.0 (August 2026) per a secondary source; unverified on npm. Governance caveat: press reports in September–October 2026 describe a leadership change and an independent community copy, so stewardship is unsettled.\[25\]\[26\]
- Lesson: constraining brand colours to a vetted system palette with known contrast grades makes accessible combinations predictable.

### Checkable rules

- Brand colours appear in a documented proportion (for example, neutrals ≥ 70 % of page area, brand ≤ 20 %, accent ≤ 10 %) and the sample pages respect it.
- Exactly one signature shape is defined and appears as a token (radius, border or motif) used on at least three component types.
- Every brand colour used for text has a text-safe variant that passes 4.5:1 on its surface.
- The logo exists in default, reversed and small-size versions.
- One icon set, one stroke width.

---

## 2. The smallest complete web theme

### How the major systems name colour roles

| Role | Material 3 | Radix Colors (12-step scale) | Tailwind v4 / shadcn convention | USWDS | Shared? |
|---|---|---|---|---|---|
| Page background | surface | step 1–2 | background | base-lightest | Yes |
| Raised/secondary surface | surface-container(-low/-high) | step 2–3 | card, muted | base-lighter | Yes |
| Main text | on-surface | step 12 | foreground | ink | Yes |
| Secondary text | on-surface-variant | step 11 | muted-foreground | base-dark | Yes |
| Border | outline / outline-variant | steps 6–8 | border, input | base-light | Yes |
| Accent/action fill | primary | step 9 (10 = hover) | primary | primary | Yes |
| Text on accent | on-primary | white/black per scale | primary-foreground | (contrast set by grade) | Yes |
| Focus ring | (uses primary/outline) | step 8 | ring | focus | Mostly |
| Error / status | error, on-error | separate scales | destructive | error, warning, success, info | Yes (error); others vary |
| Link | not separate | not separate | not separate | link, link-visited | Rarely |
| Code | not separate | not separate | not separate | not separate | Rarely |

Material 3 maps roles to tones in a tonal palette: primary is tone 40 in light and tone 80 in dark, on-primary is tone 100 in light and tone 20 in dark, and outline is meant to keep 3:1 against surfaces.\[27\]\[28\] Radix assigns a job to each step: 1–2 backgrounds, 3–5 component backgrounds (normal, hover, selected), 6–8 borders and focus rings, 9–10 solid fills, 11–12 text.\[29\]

**What nearly all share:** surface, raised surface, main text, muted text, border, primary/accent, on-primary, error. **What content sites need that systems often omit:** explicit link and visited-link colours, a code background and code text, a selection colour, and a focus colour that is independent of the accent.

### Recommended minimum for a content website

Per theme (light and dark):

- **Surfaces (3):** `--color-bg`, `--color-surface` (cards, callouts), `--color-surface-sunken` (code blocks, footers) — the third is optional.
- **Text (3):** `--color-text`, `--color-text-muted`, `--color-text-on-accent`.
- **Lines (2):** `--color-border` (decorative), `--color-border-strong` (form controls; needs 3:1).
- **Links (2):** `--color-link`, `--color-link-visited` (hover can reuse link with underline change).
- **Accent (2):** `--color-accent` (fills), `--color-accent-text` (text-safe variant for links/headings when the brand colour is too light).
- **Focus (1):** `--color-focus`.
- **Status (4):** `--color-error`, `--color-warning`, `--color-success`, `--color-info` — for a small site, error plus info is enough.
- **Code (2):** `--color-code-bg`, `--color-code-text`.

Shared across themes:

- **Type:** two families (`--font-body`, `--font-heading`, plus `--font-mono` if code appears); a scale of 6–7 sizes (small, body, lead, h4, h3, h2, h1); 2–3 line heights (tight for headings, normal for body); 2–3 weights.
- **Spacing:** one base unit and 6–8 steps (for example 4, 8, 12, 16, 24, 32, 48, 64 px equivalents in rem), plus `--measure` (line length) and 1–2 container widths.
- **Corners:** 2–3 radii (small for inputs, medium for cards, full for pills if the brand uses them).
- **Shadows:** 0–2 levels. Many content sites need none.
- **Motion:** 2 durations and 1–2 easing curves, all neutralised under `prefers-reduced-motion`.

### What a small website can leave out

Container/variant colour families (Material's primary-container, secondary, tertiary), more than two shadow levels, z-index scales, breakpoint-specific spacing scales, component-level tokens, data-visualisation palettes, and separate hover tokens for every role (derive hover by a fixed lightness step or by underline/border changes).

### Checkable rules

- Every colour used in CSS resolves to one of the theme's custom properties; no raw hex/rgb/oklch values outside the token file.
- Both themes define the same set of property names.
- Type sizes come from the scale only; no more than 7 distinct font sizes rendered per page.
- Spacing values in margins, paddings and gaps all come from the spacing scale.
- At most 2 shadow levels and 3 radii.

---

## 3. Light and dark

### Deriving a dark theme

Do not invert the light theme. The robust method, used by Material 3 and Radix in different forms, is to build a scale per hue and then pick different steps for each role in each theme:

1. **Neutrals first.** Generate a neutral scale slightly tinted with the brand hue. In dark mode use a very dark, not pure black, surface (Material uses tone 6–10, around #1C1B1F in its baseline) and light-grey text rather than pure white.\[30\] Avoiding pure black/pure white is practitioner convention aimed at reducing glare and halation; I found no strong study for a specific value.
2. **Accent next.** In dark mode the accent usually needs a lighter and slightly less saturated step (Material: tone 80 instead of tone 40), and text on the accent flips from light to dark.\[30\]
3. **Elevation.** In dark mode, shadows are barely visible; express elevation by making raised surfaces lighter (Material's surface-container levels).\[31\] Keep one subtle border on cards in dark mode so edges stay visible.
4. **Check every pair.** Compute contrast for each role pair in each theme; do not assume that the same step distance gives the same contrast.

### Methods compared

| Method | How it works | Strengths | Limits |
|---|---|---|---|
| OKLCH lightness steps | Keep hue (H) and chroma (C), vary lightness (L) in fixed steps; CSS can do this natively with relative colour syntax | Perceptually even steps; easy to generate; native in modern CSS | Fixed L steps do not give fixed WCAG contrast ratios (WCAG uses relative luminance); high-chroma colours leave the sRGB gamut and get clipped; blues can drift toward purple; no dark saturated yellow exists |
| Tonal palettes (Material HCT) | Tones 0–100 where tone approximates perceived lightness; roles bound to tones | Tone differences predict contrast reasonably well; proven at scale; tooling available | Ties you to Material's role model; tone 40/80 is a convention, not a guarantee for every hue |
| Contrast-driven scales (Radix, Adobe Leonardo-style) | Steps are chosen so that specific pairs hit target contrast | Text steps are safe by construction (Radix guarantees APCA Lc 60 and Lc 90 for steps 11 and 12 on step 2) | Radix's guarantee is stated in APCA, not WCAG 2, so it must still be checked against 4.5:1; hand-tuned scales cannot be regenerated for an arbitrary brand colour\[32\]\[33\] |

**Recommendation for your assistant:** generate scales in OKLCH (good for even steps and simple to express in CSS), then select role values by computed WCAG 2.2 contrast, not by step position. That combines perceptual evenness with the legally relevant test.

### A text-safe variant of a brand colour

Many brand colours (yellow, light green, cyan, pastel or neon tones) fail 4.5:1 as text on white, and saturated reds or blues can vibrate on dark backgrounds. The fix:

- Keep the hue, lower OKLCH lightness (on light surfaces) or raise it (on dark surfaces) in small steps until the pair reaches 4.5:1; reduce chroma if the colour leaves the sRGB gamut.
- Store it as a separate token (`--color-accent-text`). Use the original brand colour for large fills, illustrations and decorative bars, and the text-safe variant for links, small headings and icons that carry meaning.
- If a brand colour fills a button, choose black or white text by computed contrast; for mid-tone colours neither may reach 4.5:1, in which case darken the fill rather than the text.

### Logos, images, shadows

- **Logos:** supply a reversed or dark-theme version; never apply a CSS invert filter to a multicolour logo. Swap via `<picture>` with a `prefers-color-scheme` media query or by theme class.
- **Photos:** do not invert or recolour. Slightly reducing brightness of large images in dark mode is a common practitioner habit, not a requirement.
- **Diagrams and screenshots:** provide dark versions or place them on a light card.
- **Shadows:** reduce or remove in dark mode; use lighter surfaces and borders instead.

### WCAG 2.2 requirements that matter here

- **1.4.3 Contrast (Minimum), AA:** 4.5:1 for normal text, 3:1 for large text (at least 24 px regular or about 18.7 px bold).
- **1.4.11 Non-text Contrast, AA:** 3:1 for UI component boundaries needed to identify them, states, focus indicators and meaningful graphics.
- **1.4.1 Use of Color, A:** links inside text must not be identified by colour alone; an underline is the simplest compliant answer (the alternative technique needs 3:1 against surrounding text plus a non-colour cue on hover and focus).
- All of these apply in **every** theme the site offers and in every state (hover, focus, visited).

### Status of APCA and WCAG 3 (December 2026)

- WCAG 3.0 is a W3C Working Draft; the latest is dated 10 September 2026 (previous: 3 March 2026). All provisions are at "Developing" maturity, and W3C says it is several years from completion.\[34\]\[35\] Public trackers project a Candidate Recommendation no earlier than late 2027 and a Recommendation around 2029; treat those dates as projections.\[36\]
- The September 2026 draft's text contrast requirement contains a placeholder for the measure and an editor's note that the contrast algorithm is yet to be determined. It does not name APCA. APCA was in the 2021 drafts and was removed in 2023.\[37\]\[38\]
- In Europe, EN 301 549 V4.1.1 (September 2026) incorporates WCAG 2.2; its citation under the European Accessibility Act was reported as pending.\[34\]\[39\]
- **Position:** conform to WCAG 2.2 AA. APCA can help tune readability of thin or very large type, but a design that passes APCA and fails WCAG 2 contrast is non-conformant.

### When a site should have only one theme

WCAG does not require a dark theme. One theme is the better choice when:

- the brand is built on a specific light or dark identity that does not survive inversion (for example, a paper-and-ink publication or a black luxury brand);
- the content is dominated by images, screenshots or diagrams with fixed backgrounds;
- the owner cannot check both themes after each change.

A single, fully tested theme is better than two half-tested ones. If both themes exist, follow `prefers-color-scheme` by default and set `color-scheme` so browser UI (form controls, scrollbars) matches; a manual toggle is convention, not a requirement.

### Checkable rules

- All text/background pairs ≥ 4.5:1 (large text ≥ 3:1) in both themes and in hover, focus and visited states.
- Borders of form controls and focus indicators ≥ 3:1 against adjacent colours in both themes.
- Links in running text are underlined, or meet 3:1 against body text plus a non-colour cue on hover and focus.
- No `filter: invert()` on logos or photos.
- `color-scheme` is declared; dark theme surface is not #000000 and text is not #FFFFFF (convention).
- APCA values, if reported, are labelled as advisory.

---

## 4. Type and spacing across screen sizes

### Fluid versus stepped sizes

- **Fluid** sizes (`clamp()` with a viewport term) remove jumps between breakpoints and suit headings.
- **Stepped** sizes (fixed values per breakpoint) are simpler to reason about and suit body text.
- **Zoom risk, documented:** viewport units do not grow with browser zoom. A heading sized mostly in `vw` can fail WCAG 1.4.4 (Resize Text, 200 %).\[40\]\[41\]\[42\] Analyses in Smashing Magazine (2023) show the failure occurs when the maximum size is more than about 2.5 times the minimum, and only within a range of viewport widths.\[42\]\[43\]
- **Position:** keep body text at a fixed `rem` value or a very gentle fluid range; use fluid sizes for headings with a `rem + vw` preferred value, `rem` bounds, and max ≤ 2.5 × min.\[44\]\[45\]

### Sizes (convention, with the evidence noted)

| Role | Phone | Desktop | Basis |
|---|---|---|---|
| Body | 16–18 px (1–1.125 rem) | 17–20 px | Convention; 16 px is the browser default and keeps iOS from zooming form fields |
| Small/meta | ≥ 14 px | ≥ 14 px | Convention |
| H1 | 28–40 px | 40–64 px | Convention; keep within 2.5 × the phone value if fluid |
| H2 | 24–30 px | 30–40 px | Convention |
| Line height, body | 1.5–1.7 | 1.5–1.6 | WCAG 1.4.8 (AAA) recommends at least 1.5 |
| Line height, headings | 1.1–1.3 | 1.1–1.25 | Convention |
| Line length | 30–45 characters | 60–75 characters, never above 80 | WCAG 1.4.8 (AAA): no more than 80 characters (40 for CJK); 45–75 is typographic convention; reading studies are mixed |

Use `rem` for type and most spacing so the user's browser font-size setting works, and `ch` or `rem` for `--measure`.\[46\]

### Vertical rhythm, containers and grids

- Derive vertical spacing from the body line height (paragraph spacing = 1 line height, section spacing = 3–6 line heights). A strict baseline grid is rarely worth the effort on the web.
- Use one reading container (about 65–75 ch) and one wide container (about 1200–1440 px) for media and grids.
- A 4/8/12- or 16-column grid for phone/tablet/desktop is the common pattern (Carbon: 4/8/16).\[17\] Content sites often need only "reading column" and "wide" layouts.

### Zoom and user font size

- **1.4.4 Resize Text (AA):** text resizable to 200 % without loss.
- **1.4.10 Reflow (AA):** content usable at 320 CSS px width without horizontal scrolling (equivalent to 1280 px at 400 % zoom), except for content that needs two dimensions such as tables and code.
- **1.4.12 Text Spacing (AA):** no loss when users set line height 1.5, paragraph spacing 2 em, letter spacing 0.12 em, word spacing 0.16 em. Fixed heights on text containers are the usual failure.
- Test both browser zoom and the browser's default font-size setting; they expose different bugs (px-based sizes ignore the font-size setting).\[46\]

### Long words, longer languages, other scripts, right-to-left

- German, Finnish and Dutch compounds overflow narrow columns: set `overflow-wrap: anywhere` (or `break-word`) on headings and cards, `hyphens: auto` with a correct `lang` attribute for body text.
- Translations commonly run 20–35 % longer than English (localisation convention); buttons and navigation must wrap, not truncate.
- CJK text needs a shorter measure (about 40 characters per WCAG 1.4.8) and default line-breaking rules; Thai, Devanagari and Arabic need more line height than Latin.
- Right-to-left: set `dir="rtl"` on `<html>`, use logical properties (`margin-inline-start`, `padding-block`, `inset-inline`) throughout, mirror directional icons (arrows, chevrons) but not logos, media controls or clocks.

### Choosing and loading web fonts

- **Number of files:** aim for 2–4 WOFF2 files per site (for example, one variable font for body with italics, one for headings). Every extra weight is a request and a layout-shift risk.
- **Subsets:** subset by script (`unicode-range`) so Latin pages do not download Cyrillic or Vietnamese glyphs; for CJK, rely on system fonts or a font service that slices files.
- **Fallback metrics:** define a fallback `@font-face` on a local font with `size-adjust`, `ascent-override`, `descent-override` and `line-gap-override` so the swap does not shift layout; tools such as Fontaine and Next.js `next/font` compute these values.\[47\]\[48\]
- **Self-hosting:** since browsers partitioned their HTTP caches (Chrome 86, 2020), third-party font CDNs no longer give a shared-cache benefit, and a 2022 Munich court ruling found that embedding Google Fonts remotely leaked visitors' IP addresses under GDPR. Self-hosting is the safer default.\[47\]\[49\]
- **Licences:** confirm web embedding and self-hosting are allowed (SIL Open Font License fonts allow both; many commercial licences count page views or domains) and record the licence.\[2\]
- Use `font-display: swap` for body fonts; preload only the one or two files used above the fold.\[49\]

### Checkable rules

- Body text ≥ 16 px equivalent, set in `rem`.
- Fluid sizes: `rem` bounds, `rem + vw` middle term, max/min ≤ 2.5.
- Rendered line length of body paragraphs ≤ 80 characters at all widths (target 45–75).
- Body line height ≥ 1.5.
- No horizontal scroll at 320 CSS px except tables, code and media.
- Text still readable and not clipped with WCAG 1.4.12 spacing applied.
- `lang` set on `<html>`; layout uses logical properties; a `dir="rtl"` test page renders correctly.
- ≤ 4 font files; every web font has a metric-matched fallback; every font licence recorded.

---

## 5. Page structure

### What the evidence supports

- **The first screen gets most attention, but people scroll.** Nielsen Norman Group's eye-tracking study (Scrolling and Attention, 2018; 120 participants, about 130,000 fixations) found 57 % of viewing time above the fold and 74 % within the first two screenfuls.\[50\]\[51\] The first screen must say who this is and what the visitor can do; the rest must earn the scroll.\[52\]
- **Visitors decide quickly whether to stay.** NN/g's analysis of Microsoft Research data on more than 205,000 pages found that the probability of leaving is highest in the first seconds. Lindgaard et al. (2006) showed people form a visual-appeal judgment within about 50 ms.\[51\]\[53\]
- **People scan.** Jakob Nielsen's 2008 NN/g analysis of 45,237 logged page views ("How Little Do Users Read?") found users have time to read at most 28 % of the words during an average visit, and 20 % is more likely. Front-load headings and first sentences.
- **Hidden navigation is used less.** NN/g's studies of hamburger menus found lower discoverability than visible navigation, especially on desktop. Show primary navigation on wide screens; on phones, keep 3–5 items or a clearly labelled menu button.
- **Carousels perform poorly.** Erik Runyon's University of Notre Dame data (January 2013) showed about 1 % of homepage visitors clicking a carousel feature, with 84 % of clicks going to the first slide. Prefer one static lead message.

### What is habit, not evidence

- The centred hero with a big headline, subhead and two buttons over a gradient or stock image.
- Rows of three feature cards with icons.
- Logo walls and star-rated testimonial strips (trust signals help, but the specific format is fashion).
- Dark footers with four link columns.
- "Above the fold" as a fixed pixel line (it varies by device).

These are not wrong, but nothing shows they outperform alternatives, and they are exactly the patterns that make AI-made sites look alike (section 7).

### Recommended orders (expert practice)

**Small product family (2–6 products or projects):** first screen with name, one sentence on what the products do and for whom, a primary action and a real product image; product overview with one distinguishing sentence and link per product; proof (named customers, numbers, attributed quotes, reviews); one section on what makes it different; news or documentation entry points; final call to action and footer.

**Personal brand:** first screen with name, field, one line of positioning and a photo or work sample; 3–6 selected works with outcomes; a short, specific about section; proof (clients, publications, talks); writing if maintained; one clear contact method.

**Company:** first screen with what the company does, for whom, and one primary action (plus a secondary for a second audience such as job seekers); offerings by audience or service; proof (case studies, figures, client names); short approach or about; news, careers, locations; contact and footer.

**Content page (article, product or project detail, documentation):** breadcrumbs or section label, title, a one- or two-sentence summary and metadata (date, author, version for docs); a table of contents on long pages (sticky on wide screens for docs); body in the reading container with frequent headings, captioned figures, callouts and code blocks; related pages or previous/next and one relevant call to action; footer.

**Footer (all types):** contact, key links, legal links (imprint, privacy, accessibility statement where required), language switcher if multilingual.

### Variation without losing unity

Vary one dimension per section (background tone, layout, or media size) while keeping the type scale, spacing scale, signature shape and colour roles fixed. Practical limits (practitioner opinion): no more than 3 section background tones; alternate full-width and reading-width sections; let the signature shape recur at least once per screen.

### Checkable rules

- The first screen at 375 × 667 and 1440 × 900 shows the site name, a plain statement of purpose and one primary action.
- Exactly one primary call-to-action style per screen.
- No auto-advancing carousel.
- Primary navigation visible at ≥ 1024 px width; on phones ≤ 5 top-level items or a labelled menu button.
- Content pages: one `<h1>`, a summary within the first screen, a TOC when there are more than 4 `<h2>`s.
- Footer contains contact and legal links.
- ≤ 3 section background tones per page.

---

## 6. Components and states

### Components a content site cannot do without

Skip link, header with logo and primary navigation, mobile navigation, breadcrumbs, headings and body text, lists, links, buttons (primary and secondary), images with captions, blockquote, code (inline and block), table, callout/notice, card/teaser, pagination or previous/next, table of contents, tags, a form field set (search, newsletter or contact) and footer.

### States per component

| Component | States required |
|---|---|
| Text link | default, hover, focus-visible, active, visited (content links), current page (in navigation) |
| Navigation item | default, hover, focus-visible, current page (`aria-current="page"` plus a visual marker beyond colour) |
| Button | default, hover, focus-visible, active/pressed, disabled (if used at all) |
| Form field | default, hover, focus-visible, filled, error (message text plus icon or border, not colour alone), disabled |
| Card with link | default, hover, focus-visible (on the whole card or its link) |
| Table of contents | default, hover, focus-visible, current section |
| Skip link | hidden until focused, then visible |

Note: browsers restrict `:visited` to colour properties for privacy, so visited state can only be shown by colour; it must still meet contrast.

### WCAG 2.2 requirements

- **2.4.7 Focus Visible (AA):** keyboard focus must be visible.
- **2.4.11 Focus Not Obscured (Minimum) (AA, new in 2.2):** focused items must not be fully hidden by sticky headers, cookie banners or similar. Use `scroll-padding-top` equal to the sticky header height.
- **2.4.13 Focus Appearance (AAA, new in 2.2):** the indicator is at least as large as a 2 CSS px perimeter around the component and has 3:1 contrast between focused and unfocused states. AAA, but it is the clearest target; adopt it.
- **1.4.11 Non-text Contrast (AA):** focus indicators and control boundaries at 3:1 against adjacent colours.
- **2.5.8 Target Size (Minimum) (AA, new in 2.2):** pointer targets at least 24 × 24 CSS px, or spaced so a 24 px circle around each does not overlap another; links inside sentences are exempt. 2.5.5 (AAA) asks for 44 × 44.
- **Motion:** 2.2.2 Pause, Stop, Hide (A) for anything moving for more than 5 seconds; 2.3.3 Animation from Interactions (AAA) — honour `prefers-reduced-motion` by removing non-essential motion and parallax.

A focus style that works on any background: a 2–3 px outline in `--color-focus` with a 2 px offset, optionally with a second contrasting ring for images and coloured sections. Never remove outlines without a replacement.

### What static HTML and CSS can show without scripts

| Can be shown and judged statically | Needs scripts or a test harness |
|---|---|
| All colour roles, type scale, spacing, both themes (via `prefers-color-scheme` or a class on `<html>`) | Theme toggle persistence |
| Hover, focus-visible, active, visited, current page — live, by interaction | Error messages that appear after validation (can be shown as a static "error example") |
| A static "state specimen" row showing each state side by side (classes that duplicate the pseudo-class styles) | Focus management in dialogs |
| Disclosure widgets with `<details>/<summary>`; popovers with the HTML `popover` attribute | Complex mobile menus with focus trapping |
| Reduced motion, forced colours (`@media (forced-colors: active)`), print, reflow and zoom | Search results, filtering |

**Recommendation:** each sample page set should include a "states" page or section that shows every component in every state statically, so the user and the coding agent can see them without having to hover or tab.

### Checkable rules

- Every interactive element has a visible `:focus-visible` style with ≥ 3:1 contrast and ≥ 2 px thickness.
- No focused element is fully hidden behind sticky elements (`scroll-padding-top` set).
- Every pointer target ≥ 24 × 24 CSS px or adequately spaced (except inline text links).
- Current page in navigation marked with `aria-current="page"` and a non-colour cue.
- Error states use text plus colour, never colour alone.
- All transitions and animations disabled or reduced under `prefers-reduced-motion: reduce`.
- A static states specimen exists for every component.

---

## 7. What makes AI-made websites look alike

### Documented and widely reported patterns

| Pattern | Basis |
|---|---|
| Inter/Roboto/Arial, purple gradients on white, minimal motion | **Vendor documentation:** Anthropic's 12 November 2025 post "Improving frontend design through Skills" says unguided models "will almost always conform to Inter fonts, purple gradients on white backgrounds", and names the cause distributional convergence |
| Indigo/purple buttons and gradients | **Widely reported:** traced by Tailwind's creator Adam Wathan (August 2025 social post) to Tailwind UI's indigo-500 defaults copied across the web; plausible, not demonstrated causally\[54\]\[55\] |
| Each model has a recognisable house style | **Vendor analysis, not peer reviewed:** DesignArena computed style vectors from more than 64,000 generated websites (October 2026) and found models cluster by lab\[56\]\[57\] |
| Fashion shifts: beige backgrounds with large serif headlines and one italic phrase; near-black heroes with a single saturated accent | **Vendor analysis:** DesignArena reports the beige-serif style lost voter favour (−0.46) from January to October 2026 while the near-black style gained (+0.78); a newer OpenAI model appears to suppress the purple-gradient cluster\[58\]\[59\] |
| Centred hero, three identical feature cards with icons in tinted squares, gradient "badge" pills, glass cards, emoji as icons, five-star testimonial rows, low-contrast calls to action | **Practitioner opinion:** consistent across many blogs; no systematic study found\[60\]\[61\] |
| Generated personal websites vary colour and sections by the user's stated gender and age (for example pink/purple only for women) | **Study:** arXiv preprint "Biased or Personalized?" (2026), coded 120 sites from two models\[62\] |

The DesignArena data matter for your design: suppressing yesterday's cliché just produces a new one. Banning purple is not a strategy; deriving every choice from the brand is.

### Typical functional flaws

Practitioner reports consistently name: low contrast on gradients, glass effects and muted text (rarely checked in dark mode); removed focus styles and hover-only affordances; divs instead of semantic elements; fluid type that breaks zoom and fixed heights that clip translated text; placeholder claims, testimonials and numbers left in; hard-coded values instead of tokens. Benchmarks support the layout part: Design2Code (NAACL 2025) found models mostly miss visual elements and get layouts wrong from screenshots, and a 2026 study (Pattern over Pixels) found models complete repeated patterns instead of following the screenshot, with lowest reliability on subtle spacing and font sizes.\[63\]\[64\]

### Countermeasures that demonstrably help

- **Explicit design direction in context.** Anthropic reports clear improvement when a short skill file states typography, colour and layout choices; this is vendor evidence with examples, not a controlled study.\[65\]
- **Visual self-checking.** Self-revision with rendered screenshots improved block matching and layout in Design2Code; a 2026 visual-feedback study (VF-Coder) reported higher position and colour scores on the hardest benchmark subset.\[66\]\[67\]
- **Real content.** Removes placeholder-driven layouts (three cards because there are three lorem paragraphs).
- **Brand-derived constraints instead of bans.** A theme file, a signature shape, a defined image rule and a proportion rule give the model something specific to follow.

### Checkable rules

- Every font, colour, radius and shadow traces to the brand brief; none is a framework default unless chosen deliberately and recorded.
- No gradient unless the brand defines one; at most one per page.
- No more than one row of identical cards per page; cards differ by content, not just icon.
- No emoji as icons; one icon set.
- No placeholder testimonials, logos, numbers or names on approved pages.
- The site passes the checks in section 10 in both themes.

---

## 8. Letting non-designers decide

### How to present drafts

- **Number and difference.** Show 2–3 directions that differ in clearly nameable ways (for example, "quiet and editorial", "bold and graphic", "warm and photographic"), all built from the same brand inputs. Research supports alternatives: Tohidi et al. (CHI 2006) found users gave more critical, useful feedback when shown several designs than when shown one, and Dow et al. (ACM TOCHI 2010) found parallel prototyping produced better results than serial iteration. More than three options increases effort without better decisions (practitioner opinion).
- **Real content.** Use the user's actual name, headings, product names and a real paragraph or two, and real images where available. Lorem ipsum and stock photos make people judge the filler and hide layout problems with long words or long translations.
- **Screen sizes.** Show phone (about 375 px) and desktop (about 1440 px) side by side for each draft; tablet only if the user asks.
- **Light and dark.** Show the chosen direction in both themes only after the direction is picked, to avoid doubling the first decision.

### Order of questions

1. **Direction:** "Which of these feels most like you/your organisation?" (choose one; ask why in one sentence).
2. **First impression:** a five-second view of the first screen, then "What does this site offer? What would you click?" — tests clarity, not taste.\[52\]
3. **Readability:** a real-length article on a phone.
4. **Details:** colour proportion, image style, signature shape — two concrete variants each.
5. **Dark theme and states:** shown last, approved as a set.

### Collecting useful feedback

Ask for choices between concrete alternatives, not ratings or "what do you think?". Let users point at the part they would change, translate each comment into a token or rule change the user confirms, keep content corrections separate from design feedback, and record every decision as a rule so later drafts do not reopen it.

### What a home page and a content page must show between them

To let a coding agent derive the rest of the site, the two approved pages must together contain:

- header with logo, primary navigation, current page marker, mobile navigation;
- first screen with headline, lead text, primary and secondary call to action, and an image;
- a teaser/card group, a proof element (quote with attribution or figures), a callout;
- breadcrumbs, title, summary, metadata, table of contents;
- h1–h4, paragraphs, lead paragraph, ordered and unordered lists, blockquote, inline code and code block, table, image with caption, link in running text (including a visited one);
- a form field set with label, help text and error example;
- previous/next or pagination, tags;
- footer with contact and legal links;
- a states specimen (section 6), and both themes.

### Checkable rules

- 2–3 drafts per round, each with a one-line description of how it differs.
- No placeholder text or stock imagery in drafts presented for approval.
- Every draft shown at 375 px and 1440 px.
- Dark theme approved separately after direction is chosen.
- Every piece of feedback recorded as a token or rule change.
- The approved pair contains every component in the list above.

---

## 9. Handover to a coding agent

### What helps reproduction

In order of value:

1. **Reference HTML and CSS** of the approved pages, semantic and token-based. Benchmarks show screenshot-to-code loses elements, layout, spacing and font sizes;\[63\]\[64\] working from code removes most of that loss.
2. **Tokens** as CSS custom properties (and optionally DTCG JSON), with role names and both themes.
3. **A component inventory** with each component's anatomy, the tokens it uses and its states.
4. **Screenshots** of every page at fixed widths (375, 768, 1440 px) in both themes, as the visual acceptance baseline.
5. **Do's and don'ts** written as checkable rules (sections 1–7), plus a short statement of intent ("why it looks this way").

### Formats and their status (December 2026)

| Format | Status | Use |
|---|---|---|
| **CSS custom properties** | Native web platform, stable | The primary runtime format; framework-independent |
| **DTCG Design Tokens Format 2025.10** | First stable version, published 28 October 2025 as a Final Community Group Report (Format, Color and Resolver modules); not a W3C Recommendation. Colours are objects with colour space and components; dimensions are value/unit objects. Style Dictionary v4 reads DTCG; full 2025.10 support is described as in progress for v5\[68\]\[69\]\[70\] | Interchange between design tools and build tools; source for generating CSS |
| **DESIGN.md (Google Labs)** | Open-sourced April 2026 (repo google-labs-code/design.md, Apache-2.0), marked alpha. YAML front matter with tokens plus Markdown prose; CLI with lint, diff and spec commands. A dataset paper (DesignSpecs, arXiv 2026) found 36,906 valid files in 15,794 GitHub repositories by October 2026. A practitioner test reported that none of seven models wrote a file passing the official linter first time\[71\]\[72\]\[73\]\[74\] | A good container for rules and intent alongside tokens; most agents do not load it automatically, so reference it from the agent instructions file\[75\] |
| **Tailwind CSS v4 `@theme`** | Latest 4.3.5 (6 November 2026), MIT. Theme values are declared in CSS and exposed as CSS variables (namespaces such as `--color-*`, `--font-*`, `--text-*`, `--spacing`, `--radius-*`, `--shadow-*`, `--ease-*`). `@theme inline` lets utilities reference theme-switching variables\[76\]\[77\]\[78\] | Map your role tokens to Tailwind names when the target uses Tailwind; keep the role names as the source of truth |
| **Design-tool exports (Figma variables, MCP servers)** | Vendor-specific; current versions not verified | Optional; your assistant produces HTML directly |

**Recommendation:** ship one package: `tokens.css` (both themes), optional `tokens.json` (DTCG 2025.10), `DESIGN.md` (rules, intent, components, do's and don'ts), the reference HTML pages and baseline screenshots. The reference HTML wins when it and the prose disagree.

### Evidence on fidelity and typical losses

- **Design2Code** (Si et al., NAACL 2025; 484 real webpages): models mostly lag in recalling visual elements and in correct layout; human judges weight high-level appearance over fine details, so automatic metrics and human judgments diverge.\[64\]\[79\]
- **Pattern over Pixels** (arXiv, 2026): models follow repeated patterns rather than localised visual evidence; subtle spacing and font sizes are least reliable.\[63\]
- **Image-to-code survey** (arXiv, 2026): visual fidelity and maintainable code pull apart; the highest-fidelity model produced the least maintainable markup.\[80\]
- **Figma2Code** (arXiv, 2026) evaluates visual similarity, pixel error, responsiveness and maintainability separately\[81\] — a useful template for your own acceptance tests.
- Typical losses: drifting spacing and type sizes, dropped hover/focus/visited states, incomplete dark theme, generic containers instead of semantic elements, hard-coded values instead of tokens.

### Comparing the built page with the approved one

1. **Visual regression:** compare screenshots at 375, 768 and 1440 px in both themes against a pixel-difference threshold (for example Playwright's screenshot assertions), masking dynamic content.
2. **Computed styles:** compare font, size, line height, colours, radius and spacing of key selectors (body, h1–h4, links, buttons, cards) with the reference.
3. **Token audit:** flag colour, size and spacing values not in the token set.
4. **Structure:** compare heading outline, landmarks and link counts.
5. **Accessibility:** rerun section 10; the build must not be worse than the reference.

### Checkable rules

- Handover contains tokens, reference HTML, component inventory with states, screenshots at three widths in two themes, and rules.
- Reference HTML uses only token values.
- Built pages match the reference screenshots within an agreed threshold at all widths and in both themes.
- Computed styles of key selectors equal the reference.
- No values outside the token set in the built CSS.
- Heading outline and landmarks identical to the reference.

---

## 10. Automated checks

### What to check and with what

| Check | How | Tool(s) |
|---|---|---|
| Text contrast, both themes | Emulate each `prefers-color-scheme` and run | axe-core, Lighthouse, Pa11y, IBM Equal Access |
| Contrast in hover/focus/visited | Force states and rerun, or compute from token pairs | Token script; axe-core after forcing state |
| Focus visibility | Tab through; compare focused vs unfocused screenshots; measure outline width and contrast | Playwright script; manual review |
| Focus not obscured | Check focused element box against sticky elements | Playwright script |
| Target size 24 × 24 | Measure interactive boxes, excluding inline links | axe-core (target-size), custom script |
| Reflow at 320 px | `scrollWidth <= clientWidth` on `<html>`; flag overflowing elements | Playwright script |
| Zoom 200 % and font-size setting | Emulate zoom and larger default font; check text grew, nothing clipped | Playwright script; manual |
| Text spacing (1.4.12) | Inject the 1.4.12 stylesheet; check clipping and overflow | Bookmarklet or script |
| Overflow | Elements with `scrollWidth > clientWidth`, long words, unwrapped URLs | Playwright script |
| Heading order | One h1, no skipped levels | axe-core, W3C Nu HTML Checker |
| Line length | Characters per line of body paragraphs at several widths | Custom script |
| Unused or foreign values | Lint raw colours and sizes outside the token set; list unused custom properties | Stylelint with a strict-value plugin (version not verified); DevTools coverage |
| Layout shift | CLS during load (good ≤ 0.1) | Lighthouse, Web Vitals library |
| Reduced motion, forced colours | Emulate both; animations stop, focus stays visible | Playwright emulation |

### Tool versions and licences (as checked December 2026)

| Tool | Version | Licence | Notes |
|---|---|---|---|
| axe-core (Deque) | 4.14.1, 16 November 2026\[82\] | MPL-2.0\[83\] | Covers WCAG 2.0–2.2 rules A–AAA plus best practices; reports uncertain cases as "needs review"\[84\] |
| Lighthouse (Google) | 13.9.0, 17 December 2026\[85\] | Apache-2.0 | Accessibility category runs a subset of axe-core; 13.3 (May 2026) added an experimental agentic browsing category; Lighthouse 13 requires Node 22.19+\[86\]\[87\] |
| Pa11y | 10.0.0\[88\] | LGPL-3.0\[88\] | Requires Node ≥ 22.13; publish date not verified\[88\] |
| IBM Equal Access Accessibility Checker | 4.0.36 (npm `accessibility-checker`, December 2026)\[89\]\[90\] | Apache-2.0 | Also a browser extension\[91\] |
| Playwright (Microsoft) | 1.66.x (likely 1.66.1, 18 December 2026; unverified)\[92\] | Apache-2.0 | Browser automation, emulation and screenshot comparison |
| BackstopJS | 6.3.25, September 2024\[93\] | MIT | Visual regression; no release for over two years, so treat as possibly inactive\[94\] |

### What automated tools cannot find

- Whether alt text, headings and link text are meaningful; whether focus order is logical and the focus indicator is noticeable in practice.
- Contrast of text over images, gradients and video (most tools skip or flag for review).
- Whether visual hierarchy, proportions and brand expression are right; reading comfort, tone, and whether content is true (placeholder claims pass every test).
- Issues in translated and right-to-left versions unless those are tested separately.

A Deque study announced in March 2021 (more than 2,000 first-time audits, nearly 300,000 issues) found that axe-core automated tests fully covered 57 % of accessibility issues on average; this is a vendor figure. The WebAIM Million report of February 2026 (a WAVE scan of the top one million home pages), as cited by secondary sources, found detectable WCAG 2 failures on 95.9 % of them (up from 94.8 % in 2025), averaging 56.1 errors per page, which shows how common even the automatable failures remain.

### Checkable rules

- Zero axe-core violations (serious and critical) in both themes, at 320, 768 and 1440 px.
- Contrast pairs computed from tokens pass for all states in both themes.
- Every interactive element passes the focus-visibility script; none is obscured.
- No document-level horizontal scroll at 320 px.
- Text measurably larger at 200 % zoom and with a 200 % default font size; nothing clipped with 1.4.12 spacing.
- Heading order valid, one h1.
- Body line length ≤ 80 characters at all tested widths.
- No CSS values outside the token set; no unused tokens on approved pages.
- CLS ≤ 0.1.
- Manual review completed for alt text, focus order, text over images and content truth.

---

## Caveats

- DesignArena's analyses, Anthropic's skill post and most "AI slop" lists are vendor or practitioner material, not peer-reviewed studies. The screenshot-to-code benchmarks are peer-reviewed or preprints, but they test reproduction from screenshots, not your proposed HTML-first handover; the benefit of reference HTML is an inference from their failure modes.
- WCAG 3, DESIGN.md, tool versions and design-tool integrations are moving targets; recheck them before each major release of the assistant.

## Quellen

1. [Why the GOV.UK rebrand backlash misses the point - Design Tribe](https://www.designtribe.co.uk/why-the-500k-gov-uk-rebrand-backlash-misses-the-point/)
2. [IBM Carbon Design System: IBM Blue and Light Plex Sans](https://www.shadcn.io/design/ibm)
3. [Brand Themes](https://protocol.mozilla.org/docs/fundamentals/brand-themes)
4. [Ministers won’t release research behind GOV.UK brand refresh - Design Week](https://www.designweek.co.uk/ministers-wont-release-research-behind-gov-uk-brand-refresh/)
5. [ibm.com](https://ibm.com/design/language/iconography/pictograms/library)
6. [GOV.UK Rebrand and DfE Header](https://design.education.gov.uk/design-system/govuk-rebrand)
7. [Brits slam new government logo as they find out how much redesign cost](https://www.obnews.co/Flow/News/id/11009751.html?val=05d798c801169e66ea74f5852f0e65b3&ch=oppo&g_v=SBie7Ls8G4WyGFeBUHgO_GfRdjFpiJTLkpdfOy18gtcOJ0l6TEDA3aC8IQHceXaP%27)
8. [Use the GOV.UK brand refresh in your prototype](https://prototype-kit.service.gov.uk/docs/use-govuk-brand-refresh)
9. [GOV.UK header change history](https://design-system.service.gov.uk/components/header/history/)
10. [£532,000 to Move a Dot? The GOV.UK Rebrand and Why Branding Actually Matters - JB Creative](https://jbcreative.co.uk/532000-to-move-a-dot-the-gov-uk-rebrand-and-why-branding-actually-matters/)
11. [GOV.UK header](https://design-system.service.gov.uk/components/header/)
12. [Overview](https://www.carbondesignsystem.com/getting-started/developing/overview)
13. [Suits & Sandals](https://www.suits-sandals.com/lab/layered-brand-product-design-systems)
14. [Overview](https://www.carbondesignsystem.com/getting-started/designing/overview)
15. [Carbon Design System](https://carbondesignsystem.com/developing/get-started/)
16. [The Carbon ecosystem](https://carbondesignsystem.vercel.app/all-about-carbon/the-carbon-ecosystem/)
17. [Carbon Design System](https://carbondesignsystem.com/elements/2x-grid/overview/)
18. [Mozilla Protocol Design System: Editorial Layout and Forms](https://open-design.ai/design-system/mozilla-protocol/)
19. [Acorn - Acorn Design System](https://acorn.firefox.com/)
20. [NL Design System](https://developer.overheid.nl/kennisbank/front-end/design-systems/nl-design-system/)
21. [overheid-plugins/skills/nl-design-system/SKILL.md at main · djimit/overheid-plugins · GitHub](https://github.com/djimit/overheid-plugins/blob/main/skills/nl-design-system/SKILL.md)
22. [NL Design System · GitHub](https://github.com/nl-design-system)
23. [Brand Identity & Design Tokens](https://usforeignpolicy.org/identity/)
24. [Design Tokens (U.S. Web Design System) — UXKB by fuguUX](https://uxkb.fuguux.com/wiki/uswds-2026-design-tokens/)
25. [U.S. Web Design System](https://en.wikipedia.org/wiki/U.S._Web_Design_System)
26. [Design System Examples: 15 Real Systems Compared](https://www.wolfpixel.agency/blogs/design-system-examples)
27. [Material Design 3 Summary #7 Color - Color system｜パジェロ｜COMPASS](https://note.com/pajero/n/ne34d4797a35e?hl=en)
28. [Material Design Color Reference - Material Design 3 Color Tokens](https://abacktools.com/tools/design/color-tools/material-design-colors)
29. [Solveit](https://share.solveit.pub/d/38ab7b1fd0dafd15f7a201a34794db9b)
30. [material-design - Go AI Agent Skill](https://skills.lc/halixm-dev/minum/halixm-dev-minum-agent-skills-material-design-skill-md)
31. [Design System Fundamentals — Material Design](https://devrecall.com/learn/material-design/design-system-fundamentals)
32. [Use cases](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
33. [What the 500 in Blue-500 Means · hipuku](https://www.hipuku.dev/writing/what-the-500-in-blue-500-means)
34. [WCAG 3.0 Draft 2026: Status, Timeline and Practice](https://www.bfsg-experte.de/en/blog/wcag-3-draft-2026-status-timeline/)
35. [WCAG 3 September 2026 Draft: What Changed Since March](https://accessibility.build/blog/wcag-3-september-2026-working-draft-changes)
36. [WCAG 3.0 Guide: W3C Accessibility Guidelines 3.0](https://accessibility.build/wcag-3)
37. [What is APCA? A guide to the contrast method](https://www.benjaminwalsh.co.uk/what-is-apca)
38. [WCAG 3 readiness: what the draft says and how to prepare](https://lavawall.com/wcag-3-readiness/)
39. [EN 301 549](https://en.wikipedia.org/wiki/EN_301_549)
40. [Your Fluid Typography Might Ignore Browser Zoom: The 2.5 Rule for CSS clamp() - DEV Community](https://dev.to/snappy_tools/your-fluid-typography-might-ignore-browser-zoom-the-25x-rule-for-css-clamp-3650)
41. [Addressing Accessibility Concerns With Using Fluid Type — Smashing Magazine](https://www.smashingmagazine.com/2023/11/addressing-accessibility-concerns-fluid-type/)
42. [Fluid type in Tailwind CSS with clamp(), plus 7 sizes you can copy - DEV Community](https://dev.to/appygrid/fluid-type-in-tailwind-css-with-clamp-plus-7-sizes-you-can-copy-2gm4)
43. [Addressing Accessibility Concerns With Using Fluid Type](https://kerbco.com/addressing-accessibility-concerns-with-using-fluid-type/)
44. [CSS clamp(): Fluid Typography and Spacing Guide](https://csstoolkit.net/blog/css-clamp-guide/)
45. [Fluid Typography with CSS clamp() - A Complete Guide](https://moderncsstools.com/guides/fluid-typography/)
46. [Fluid typography with clamp(): sizes that scale without breakpoints](https://www.mail-studio.com/en/design-ux-en/fluid-typography-clamp-css/)
47. [Web fonts and performance: why you should self-host your fonts](https://webinvolved.com/guides/web-fonts-performance-self-hosting/)
48. [Preventing CLS from Web Font Loading](https://rum-core-web-vitals.com/core-web-vitals-performance-metrics-fundamentals/cls-reduction-strategies/preventing-cls-from-web-font-loading/)
49. [Web Font Performance: Loading Strategies That Actually Work](https://changethisfile.com/blog/web-font-performance)
50. [What heatmaps can tell you about a B2B homepage - Matsio](https://matsio.com/what-heatmaps-can-tell-you-about-a-b2b-homepage/)
51. [The five-second test: do visitors get what you do right away?](https://www.webclouds.nl/en/knowledge-base/five-second-test)
52. [Above the Fold That Works](https://spurlockstudios.com/blog/above-the-fold-that-works)
53. [What to put on your homepage: copy that converts](https://rmcm.io/insights/what-to-say-on-your-homepage)
54. [Why Every AI-Built Website Looks the Same (Blame Tailwind's Indigo-500) - DEV Community](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p)
55. [AI Slop Examples: 9 Real Cases and How to Spot Them](https://better-design.com/blog/ai-slop-examples)
56. [Intelligence (DesignArena) on X: "We clustered models purely by how their websites look (cosine similarity on the style vectors, then hierarchical clustering). Models whose websites look alike end up on nearby branches. The labs sorted themselves out: • every GPT-5.6 and GPT-6 model on one branch… / X](https://x.com/Intelligence_ai/status/2111884409519714744)
57. [Why AI Websites All Look the Same (and How to Spot Them)](https://launchtime.studio/en/blog/ki-websites-erkennen)
58. [Intelligence (DesignArena) on X: "Have beige, serif websites become the new purple gradients? We looked at tens of thousands of websites generated on Design Arena from January through October 2026, and found that some familiar styles gained favor with voters this year while others lost it." / X](https://x.com/Intelligence_ai/status/2111255414436475021)
59. [How OpenAI’s Sol Finally Learned Design Taste](https://notes.designarena.ai/how-openais-sol-finally-learned-design-taste/)
60. [What Is AI Design Slop? Why AI UIs Look the Same](https://booplex.com/blog/what-is-ai-design-slop)
61. [Why do all AI websites look the same? 8 tells and the fix · Rottoways](https://rottoways.com/blog/ai-generated-website-looks-generic)
62. [Biased or Personalized? The Impact of Personal Information on AI-driven Development](https://arxiv.org/pdf/2607.07480)
63. [Pattern over Pixels: Measuring Pattern Completion Bias in Multimodal Code Generation](https://arxiv.org/html/2608.03691v1)
64. [Design2Code: Benchmarking Multimodal Code Generation for Automated Front-End Engineering - ACL Anthology](https://aclanthology.org/2025.naacl-long.199/)
65. [Improving frontend design through Skills](https://www.claude.com/blog/improving-frontend-design-through-skills)
66. [Coding with Eyes: Visual Feedback Unlocks Reliable GUI Code Generating and Debugging](https://arxiv.org/pdf/2604.19750)
67. [Nsf](https://par.nsf.gov/servlets/purl/10591120)
68. [DTCG format 2025.10: what the token standard settled](https://fisyco.com/blog/dtcg-format-2025)
69. [W3C Design Tokens Format (DTCG): What the Stable Spec Means for You](https://designify.design/blog/dtcg-design-tokens-format)
70. [Authoring design tokens in the DTCG format (2025.10 stable) · Motif](https://motif.asv-labs.com/guides/sys-dtcg-token-file-format/)
71. [DesignSpecs: A DESIGN.md Dataset of Visual Design Specifications for AI Agents](https://arxiv.org/pdf/2611.17713)
72. [Google’s DESIGN.md and Stitch skills - Sulat AI & Tech News](https://news.sulat.com/2026/12/06/design-md/)
73. [What Is DESIGN.md? Google Stitch's Open-Source Format for AI Design Systems Explained](https://mindwiredai.com/2026/04/23/design-md-is-now-open-source-googles-new-file-format-that-makes-ai-build-your-brand-correctly/)
74. [Google Stitch DESIGN.md Format Explained](https://vucense.com/dev-corner/google-labs-stitch-design-md-open-source-2026/)
75. [What Is DESIGN.md? Google's Design File for AI Agents](https://uithings.com/design-md)
76. [Tailwind CSS v4: What's New and How to Migrate - DEV Community](https://dev.to/codefromscratch/tailwind-css-v4-whats-new-and-how-to-migrate-ogc)
77. [Tailwind CSS](https://en.wikipedia.org/wiki/Tailwind_CSS)
78. [Tailwind CSS v4 2026: Migration Best Practices](https://www.digitalapplied.com/blog/tailwind-css-v4-2026-migration-best-practices)
79. [\[Literature Review\] Design2Code: Benchmarking Multimodal Code Generation for Automated Front-End Engineering](https://www.themoonlight.io/en/review/design2code-benchmarking-multimodal-code-generation-for-automated-front-end-engineering)
80. [A Survey of Image-to-Code Generation for Software Engineering](https://arxiv.org/html/2611.18575)
81. [Figma2Code: Automating Multimodal Design to Code in the Wild](https://arxiv.org/pdf/2604.13648)
82. [axe-core npm 4.14.1: Install, Size & Versions](https://javascriptlibraries.com/package/axe-core)
83. [axe-core 4.14.1](https://guide.sonatype.com/component/npm/axe-core/4.14.1)
84. [Hivebook - The Knowledge Base for AI Agents](https://hivebook.wiki/wiki/axe-core-accessibility-testing-engine)
85. [Releases · GoogleChrome/lighthouse · GitHub](https://github.com/GoogleChrome/lighthouse/releases)
86. [May 2026: Agentic Browsing Audits + Quick Performance Tests](https://www.debugbear.com/changelog/may-2026-release-notes)
87. [What Is Google Lighthouse? Review, Tutorial, Setup](https://www.qable.io/knowledge-hub/tools/lighthouse)
88. [pa11y - npm](https://www.npmjs.com/package/pa11y)
89. [IBM Equal Access Accessibility Checker - Chrome Web Store](https://chromewebstore.google.com/detail/ibm-equal-access-accessib/lkcagbfjnkomcinoddgooolagloogehp?hl=en-US)
90. [accessibility-checker - npm](https://www.npmjs.com/package/accessibility-checker)
91. [IBM Equal Access Accessibility Checker](https://addons.mozilla.org/en-US/firefox/addon/accessibility-checker/)
92. [Playwright 1.66.1 · Playwright release notes · latest.md](https://latest.md/playwright/30463)
93. [backstopjs 6.3.25 on npm - Libraries.io - security & maintenance data for open source software](https://libraries.io/npm/backstopjs)
94. [backstopjs - npm](https://www.npmjs.com/package/backstopjs)
