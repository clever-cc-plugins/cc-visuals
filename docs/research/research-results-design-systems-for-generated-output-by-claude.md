# A Design Kit an AI Can Follow: Recognition, Formats, Rules and Maintenance (status as of 24 December 2026)

A kit stays recognizable when a few shape-based assets never change: the logo or a signature graphic device, one typeface family, and the logo's position in the frame. Everything else can vary inside fixed limits. The kit should be stored as DTCG 2025.10 tokens plus explicit frame definitions and a short rule file. The AI should then assemble output from pre-validated parts and be checked automatically after rendering, not trusted to interpret prose guidelines. The strongest recent evidence supports this. Marketing research finds shapes far outperform color as brand cues.\[1\]\[2\] An HCI study found that LLM agents complied with a design system about 95% of the time when they assembled pre-built components, against about 71% when the style guide was only written into the prompt.\[3\]

## TL;DR

- **Hold a few shape-based assets constant and vary the rest.** Across 1,162 measured brand assets, shape-based assets averaged 40% fame and 71% uniqueness, while colors averaged only 12% and 39% (Phua, Bali, Anesbury & Sharp, 2026). Fix the logo or graphic device, the type family and the frame geometry. Vary images, layouts inside the content area, and accent use.
- **Store the kit as layers.** Use DTCG 2025.10 tokens (stable since 28 October 2025, but not a W3C standard). Add frames as JSON with relative slots and safe zones, and a Markdown rule file with labelled do and don't examples. DESIGN.md (Google Labs, alpha) is a usable wrapper for AI context but is not a standard.
- **Constrain the AI and check every output.** Have it fill registered frames and slots instead of drawing freely, render the result, and check contrast, bounds, text fit and token membership by machine. Version the kit and pin the version to every output. Generative UI tools often say they applied a principle when they did not: over 25% of stated design rationales were not implemented (Imteyaz et al., 2026, arXiv:2607.22928).

---

## Key Findings

| # | Finding | Evidence type |
|---|---|---|
| 1 | Shapes (logos, graphic devices, characters) are the strongest distinctive assets. Color alone is the weakest. | Peer-reviewed, large sample (Phua et al., 2026, International Journal of Advertising, published online 5 March 2026). Figures confirmed in the article's abstract. |
| 2 | Dynamic identities stay recognizable because a few constants carry recognition. Typography is often the constant. | Peer-reviewed content analyses (Lelis et al., 2022; Martins et al., 2019) plus design-theory books (van Nes, 2012; Felsing, 2010) |
| 3 | UI design systems do not cover fixed canvases, platform overlays, print, narrative layouts, data graphics for slides, or motion end frames. Organizations close the gap with a separate brand layer that has channel-specific rules. | Published guidelines (GOV.UK, NHS, IBM, GitLab, Mozilla, ONS) |
| 4 | DTCG 2025.10 is the stable exchange format for values. It cannot express layout, placement or conditional rules. | Specification and tool documentation\[4\] |
| 5 | Giving an LLM pre-built components beats giving it the style guide as text, by about 24 points of compliance. | Peer-reviewed short paper (Cha, Jo, Shin & Seo, CHI 2026 Extended Abstracts) |
| 6 | Generative tools claim design reasoning they do not implement, and their outputs converge on similar looks. | arXiv paper listed by its authors as AIES 2026 (Imteyaz et al., 2026) |
| 7 | In Germany a typeface's design is mainly protected as a registered design, and font files may be protected as software. In the US the typeface is not copyrightable but the font software is. Licences decide what an AI pipeline may do with font files. | Statute, regulation, case law, legal commentary\[5\]\[6\]\[7\] |

---

## 1. What Makes a Look Recognizable

### Evidence: which assets carry recognition

The best-tested framework comes from Jenni Romaniuk at the Ehrenberg-Bass Institute (*Building Distinctive Brand Assets*, Oxford University Press, 2018).\[1\]\[8\] It scores each non-name brand element on two measures:

- **Fame:** the share of category buyers who link the asset to the brand.\[9\]\[10\]
- **Uniqueness:** the share of those links that point to this brand rather than to competitors.\[10\]\[11\]

Practitioner summaries of the book report 50% on each axis as the line between weak and strong. The book's example of a strong asset is the GEICO gecko, at 87% fame and 98% uniqueness. Romaniuk also stresses two points: uniqueness is harder to build than fame, and all new assets start low on both.\[2\]\[12\]

The largest benchmark so far is Phua, Bali, Anesbury and Sharp (2026, *International Journal of Advertising*). They covered 1,162 assets in 21 categories and 4 countries over 9 years:\[1\]\[2\]

- **Average asset:** 26% fame and 54% uniqueness.\[2\]\[11\]
- **Shape-based assets** (logos, pack and product shapes, images): 40% fame and 71% uniqueness.\[2\]
- **Colors:** 12% fame and 39% uniqueness.\[2\]

The article's abstract, published online on 5 March 2026, confirms the shape and color figures. An earlier study measured color–brand links directly (Romaniuk & Nenycz-Thiel, 2014, *Journal of Advertising Research*).\[1\]

**What this means for the kit.** Color gets the most attention in brand kits, yet on its own it is the weakest recognition cue.\[13\] It works when it is always paired with a shape-based asset: the logo, a recurring graphic device (such as the GOV.UK dot), or a distinctive frame geometry. For a small or new brand, assume nothing is famous yet. The goal is to repeat a few ownable shapes often enough for them to become famous.

### How much must stay constant

No peer-reviewed study gives a percentage of elements that must stay fixed. The working rule comes from design theory and case analysis, so treat it as convention: a small set of constants carries recognition and frees the rest to vary.

- **Felsing (2010)** describes flexible identities this way: constant elements work as the mark that guarantees recognition, while variable elements adapt to content and context.\[14\]
- **Van Nes (2012)** sorts dynamic identities into six mechanisms:\[15\]\[16\]
  - **Container:** a fixed shape filled with changing content.
  - **Wallpaper:** a fixed logo on changing backgrounds.
  - **DNA:** fixed building blocks recombined.
  - **Formula:** a fixed rule that produces variants.
  - **Customised:** variants made by or for users.
  - **Generative:** variants produced by an algorithm or data.
- **Lelis, Leitão, Mealha and Dunning (2022, *Visual Communication*)** analysed 50 dynamic logos grouped by van Nes's categories. They found typography is usually the constant element. Wallpaper-type identities vary mostly in other elements, such as color.\[15\]
- **Martins, Cunha, Bicker and Machado (2019)** surveyed dynamic visual identities. The most common ways to vary them were color variation and shape transformation. Flexible identities mostly varied content and color.\[17\]

A public example shows how precise a constant can be. GOV.UK calls itself "a blue brand". It leads with Primary blue and Accent teal on every channel and uses the dot as a graphic device.\[18\]\[19\] Its brand guidelines say the adaptive dot color, which tones the dot to match the background, should not be used in video end frames, "to aid brand recognition".\[20\] So the end frame is a fixed constant, while the dot may vary elsewhere.

### Recommended constants and variables for your kit (practitioner synthesis)

| Hold constant (recognition layer) | Vary per message (expression layer) |
|---|---|
| Logo artwork, its slot in each frame, and its clear space | The graphic or image inside the content area |
| One type family (or one pairing) and the headline style | Layout of the content area, chosen from a set of patterns |
| One signature shape or device (a corner, band, dot, cut-off or frame line) | Which accent color leads, chosen from the palette |
| Frame geometry: margins, safe zones, footer or label bar | Image crop, scale and subject |
| Text color roles and contrast pairs | Illustration or icon content, in one fixed style |

Treat the kit as a "container" or "wallpaper" system in van Nes's terms. That matches your architecture: the frame is the container, and the graphic is designed anew each time.

---

## 2. From Interface Design System to Communication Design

### What UI design systems leave out

UI systems such as Carbon, Material or the GOV.UK Design System describe components that reflow in a viewport and respond to interaction. Communication formats need decisions those systems do not make:

1. **Fixed canvases and aspect ratios.** Examples are 4:5, 1:1, 9:16, 16:9, A4 and Letter, plus bleed and trim for print.
2. **Platform overlays.** Social apps draw UI over the image, so content must stay inside safe zones.
3. **Display typography.** Communication formats need headlines at 5–15% of canvas height, tight leading and line-breaking rules. UI type scales end far below this.
4. **Image direction.** This covers photography and illustration style, cropping and text-on-image rules.
5. **Narrative page types.** Documents and decks need covers, section dividers, quote pages, data pages and closing pages.
6. **Data graphics** that must read in two seconds on a phone.
7. **Time.** Video and animation need intro and end frames, durations and transitions.
8. **Print.** Print needs CMYK or spot equivalents and minimum logo sizes.

IBM states the split openly. The IBM Design Language is the visual expression of the brand, and Carbon translates it into code for digital products.\[21\] The brand layer sits above the UI layer, not inside it.

### How organizations with public guidelines close the gap

| System | URL | What it covers beyond UI | Lesson for your kit |
|---|---|---|---|
| **GOV.UK Brand Guidelines** (GDS, June 2025 refresh) | https://brand.design-system.service.gov.uk | Separate colour guidance for web, app, social, print, charts and maps. A social logo system (wordmark leads, crown supports). Profile icons and social end frames for video. Separate typography rules for web, app, social and print. Kept separate from the UI-focused GOV.UK Design System.\[18\]\[20\]\[22\]\[23\] | Make palettes and logo rules **per channel**, and define end frames as fixed assets. |
| **NHS Identity Guidelines** (NHS England) | https://www.england.nhs.uk/nhsidentity | Rules for social profiles: the logo is required in the profile picture, the digital exclusion zone must be kept, and cover photos must not contain text. Graphic devices must not sit near or inside the logo position (top right or top left). An example gallery covers leaflets, reports, campaigns, apps, vehicles and signage.\[24\]\[25\]\[26\]\[27\] | Reserve the logo corner so no other element can occupy it. Teach by **examples**, not only rules. |
| **IBM Design Language + Carbon** | https://www.ibm.com/design/language | Sections on data visualization (charts, infographics, technical diagrams), layout, illustration styles, photography and animation. Carbon's data palette is a curated subset of the brand palette, extended with warm colors because the brand palette skews cool. Carbon now offers an MCP server so AI agents can query colors, type and guidelines.\[21\]\[28\]\[29\] | Derive **data colors** from brand colors on purpose, and expose the kit to agents through a query interface. |
| **GitLab Brand** (design.gitlab.com and public handbook) | https://design.gitlab.com and https://handbook.gitlab.com/handbook/marketing/brand-and-product-marketing/design/ | Brand guidelines sit beside the Pajamas UI system. Social image sizes are fixed (1800×945 for link cards, 1620×2880 for stories). Templates cover slides, social and email, and requests go through issue templates. The social team notes it builds custom art from basic guidelines because it had "not iterated far enough" for a full template set.\[22\]\[30\]\[31\]\[32\] | Publish exact **canvas sizes**. A candid public note that templates lag behind needs is common. |
| **Mozilla Brand Portal** | https://mozilla.design | Separate guidelines for Mozilla, Mozilla Foundation and Firefox. The Foundation links Google Slides and Docs templates from its design repository. The 2024 rebrand (with Jones Knowles Ritchie) added Mozilla Slab and Mozilla Sans typefaces, a symbol and editorial layouts.\[33\]\[34\]\[35\] | Keep sub-brands as **themes** of one kit, not separate kits. |
| **ONS Service Manual – Social media design** (UK Office for National Statistics) | https://service-manual.ons.gov.uk/brand-guidelines/application/social-media-design | Defined artboard sizes. Charts in social graphics follow the main data-visualization guidance but may be simplified. Supporting imagery is secondary to data. There is a defined social template set.\[36\] | Write a **data-on-social** rule: simplify, and let data lead. |

The common pattern is threefold. A brand layer sits above the UI tokens. Each channel gets its own section with exact canvas sizes. A gallery of approved examples teaches what the rules cannot. All six systems pair written rules with downloadable templates or examples.

---

## 3. The Content of a Minimal Kit

Below is the smallest set of decisions that, in practice, gives consistent output across formats. Values are illustrative. The contrast thresholds come from WCAG 2.2, a W3C Recommendation since October 2023 and the reference GOV.UK cites.\[22\]

| Decision | Minimal content | Example | Solo brand can skip? |
|---|---|---|---|
| **Color roles** | 5–7 named roles, not just a swatch list | `bg`, `surface`, `text`, `text-muted`, `brand`, `accent`, `on-brand` | No |
| **Contrast pairs** | An explicit list of allowed foreground/background pairs with their ratio | `text on bg` 12.1:1, `on-brand on brand` 4.8:1. Body text needs ≥4.5:1, large text and meaningful graphics ≥3:1 (WCAG 2.2 SC 1.4.3, 1.4.11). | No. This is the most common AI failure. |
| **Type** | 1 family (or 1 pairing), 2–3 weights, a scale **per format** set relative to canvas height | Social 1080×1350: headline 72–110 px, body ≥32 px. A4: body 10–11 pt. Slides 16:9: ≥24 pt. | Keep one family. Skip the pairing. |
| **Spacing** | Base unit plus 4–6 steps | 8 px base: 8/16/24/40/64 | No |
| **Grid and margins** | Per frame: outer margin as % of short side, columns, gutter | Social: 6% margin, 4 columns. A4: 20 mm margins, 12 columns. | Fewer columns are fine |
| **Logo** | Versions (full, mark, mono), clear space, minimum size, **slot per frame** | Clear space = height of the mark's x-height. Slot: bottom left, inside the safe zone. | Skip co-branding rules |
| **Shapes / device** | One signature element with its construction rule | A 12° cut corner, or a 2 px rule plus a label bar | Strongly advised (see Section 1) |
| **Icon style** | One existing open icon set, stroke width, corner style | A single open-licence line icon set, 1.5 px stroke | Use an existing set |
| **Image style** | 3–5 descriptive rules plus 6–10 reference images | "Natural light, one subject, no stock handshakes, warm grade" | Fewer references are fine |
| **Data colors** | Ordered categorical sequence (max 5–6), one sequential ramp, a highlight color | Carbon's practice: a curated subset of the brand palette, extended where the brand lacks warm hues\[28\] | Can skip until data appears |
| **Do's and don'ts** | 5–10 rules, **each with a rendered example** | "Never place the logo on a busy photo area. Use the label bar instead." | No |

**Safe to leave out for a one-person brand:** sub-brand architecture, co-branding, an extended secondary palette, motion language (until video arrives), print CMYK specs (until print), a custom icon set, an illustration system, and a tone-of-voice book longer than one page.

**Do not leave out:** contrast pairs, the logo slot per frame, and the signature device. These are what an AI gets wrong most often, and what carries recognition.

---

## 4. Frames, Templates and Page Types

### Anatomy of a fixed frame with a free content area

Define every frame in **relative units** (fractions of the short side or of width and height) so that one definition can produce several sizes.

1. **Canvas:** aspect ratio and reference size, for example 4:5 at 1080×1350.
2. **Platform safe zone:** areas covered by app UI. For 9:16 Stories and Reels ads, Meta's Ads Guide advises keeping roughly 14% at the top, 35% at the bottom and 6% on each side free of text, logos and key elements. At 1080×1920 that is about 269 px top, 672 px bottom and 65 px per side; the pixel values are calculated here, since Meta gives only percentages. The guidance is for ads. Meta publishes no separate safe zone for organic Reels, and older Meta pages still state 20% at the bottom, so re-check it.\[37\]\[38\]\[39\]\[40\]
3. **Margins:** the brand's own breathing room inside the safe zone.
4. **Fixed layer:** logo slot, signature device, footer or label bar. These are locked.
5. **Content area:** the rectangle the AI designs into freely.
6. **Slots inside the content area:** headline, body, visual, data and call to action. Each slot has:
   - a maximum character or line count (for example, headline ≤ 6 words / 2 lines at the minimum size);
   - a minimum font size;
   - an overflow policy, in this order: shorten text, then reduce one size step, then switch variant, then fail.
7. **Variants:** 2–4 per frame, such as image-led, type-led, data-led and quote.

### Page types for documents and decks

Name each recurring page type once, with its slots: cover, section divider, standard text, text plus image, full-bleed image, data or chart, quote, comparison, closing or contact. NHS and GOV.UK both organize their examples by output type, which is effectively a page-type catalogue.\[27\]\[41\]

### Scaling between aspect ratios

- **Recompose, don't scale.** Anchor fixed elements to corners or edges in relative units, then reflow the slots. A 4:5 post becomes 9:16 by moving the headline into the upper safe band and pushing the logo slot above the bottom 35%. Shrinking the whole post does not work. This is convention, but it is consistent with how GOV.UK and NHS specify logo placement per channel.
- Keep the **logo and device size in absolute minimums** (for example, mark ≥ 48 px), not only relative sizes.
- Test every frame at its smallest real display size, such as a feed thumbnail.

### Rigid templates vs. rules: the trade-off

| | Rigid templates | Rules plus free content area (your model) |
|---|---|---|
| Consistency | Highest | High if the constants are strong |
| Fit to message | Low: content is forced into slots | High |
| AI suitability | Easy to verify | Needs automated checks |
| Monotony risk | High | Moderate: AI outputs drift toward the same look |

The Design Theater study found that five generative UI tools converged in visual appearance and layout and varied more in color (Imteyaz et al., 2026).\[42\] Without deliberate variety, AI output tends toward sameness.

### Signs a template set has become monotonous (practitioner heuristics)

- One layout variant accounts for more than about half of the last 20 outputs.
- Thumbnails of different messages can't be told apart in a feed grid at a glance.
- Content is regularly cut, abbreviated or padded to fit slots.
- Users bypass the kit, or ask for "something different" for important posts.
- A perceptual-similarity score across recent outputs keeps rising. This can be automated with image embeddings.

The countermeasure is to rotate among content-area patterns and to log which variant each output used.

---

## 5. Machine-Readable Formats

### Status table (checked against sources as of 24 Dec 2026)

| Format / tool | Version and date | Status |
|---|---|---|
| **DTCG Design Tokens Specification** | **2025.10**, published 28 Oct 2025. Format, Color and Resolver modules.\[43\]\[44\] | "First stable version". A Final Community Group Report, **not on the W3C Standards Track**. File extension `.tokens` / `.tokens.json`, media type `application/design-tokens+json`. The FAQ says it is safe for production but still evolving.\[4\]\[44\]\[45\]\[46\] |
| **Style Dictionary** | **v5.x**. The latest release seen is **5.7.0**, which added DTCG 2025.10 duration values and `$root` handling. 5.7.0 was out by 16 October 2026, when a Renovate dependency update to it is dated. | Has read DTCG natively since v4. Its documentation says full 2025.10 support is still a work in progress in v5. A third-party report says 5.5.5 did not yet read Resolver documents. v5 requires Node 22+. |
| **Tokens Studio for Figma** | Plugin version not verified | The **legacy format is the default** and DTCG is optional. It keeps "unofficial" types (spacing, sizing, borderRadius, borderWidth) that `@tokens-studio/sd-transforms` maps to DTCG `dimension`. Its documentation says some DTCG types are not yet supported.\[47\]\[48\]\[49\]\[50\] |
| **Figma variables** | Native DTCG import/export, announced at Schema 2025 (Figma's 28 Oct 2025 recap promised it for November) and rolled out in stages, with Brightter.com dating the rollout to December 2025 | Variable types are color, number, string and boolean. **There are no composite variables** for typography, shadow, border or gradient, which stay in Styles. Each imported DTCG file becomes one mode. The REST Variables API needs an Enterprise full seat. |
| **CSS custom properties** | CSS Custom Properties Level 1 (W3C Candidate Recommendation); `@property` for typed properties | Work at runtime and cascade. Without `@property` they are untyped, and they have no descriptions or metadata. |
| **DESIGN.md** (Google Labs / Stitch) | Open-sourced 21 Apr 2026, Apache-2.0, **marked alpha** | YAML front matter holds tokens and a Markdown body holds rationale. The CLI `@google/design.md` lints broken references and WCAG AA contrast for component pairs, and exports to Tailwind or DTCG. It is not a standard.\[51\]\[52\] |

### What each can and cannot express

- **DTCG 2025.10 can express:**
  - typed values: color (including Display P3 and OKLCH through the Color module), dimension, fontFamily, fontWeight, duration, cubicBezier and number;\[43\]\[53\]
  - composites: strokeStyle, border, transition, shadow, gradient and typography;
  - aliases and references, descriptions, `$deprecated`, and `$extensions`;
  - themes and modes through the Resolver module.\[44\]\[54\]
- **DTCG cannot express:** where things go (grids, slots, safe zones), conditional rules ("never on photos", "only on dark backgrounds"), image style, or examples. Put these in `$extensions` or in separate files.
- **Figma variables cannot hold** composite typography or shadows. A round trip through Figma loses them unless you rebuild them from Styles.\[55\]\[56\]
- **CSS custom properties** suit HTML/CSS rendering of social images and documents. They are the natural output target, but a poor source of truth because they carry no types or metadata.

### Conversion path (recommended)

The DTCG `.tokens.json` file in the repository is the **source of truth**.

1. Style Dictionary v5 builds it into **CSS custom properties** for the HTML renderer, plus JSON for other renderers.
2. Figma variables can be imported from the same file if a human designer works in Figma.
3. Composite typography is rebuilt as Figma Text Styles, by hand or with a plugin.

Expect losses at these points:

- composites going into Figma;\[56\]
- Tokens Studio's unofficial types going into DTCG;\[48\]
- OKLCH or P3 colors going into sRGB-only targets (use the DTCG `hex` fallback).

### Formats for rules, layouts and examples aimed at an AI

No standard exists. A workable kit layout, which is a practitioner recommendation:

```
kit/
  kit.json            # name, version (semver), changelog pointer
  tokens.tokens.json  # DTCG 2025.10
  frames/
    social-4x5.json   # canvas, safe zone, margins, fixed layer, slots (relative units),
                      # text limits, overflow policy, variants
    a4-report.json
  page-types.json     # cover, divider, data page ... with slot lists
  rules.md            # numbered rules, each: MUST/SHOULD, rationale, check method
  examples/
    good/ 01.png + 01.md   # what makes it right, which rule it shows
    bad/  01.png + 01.md   # which rule it breaks
  DESIGN.md           # optional: generated view of the above for agent context
```

Validate frame files with a JSON Schema, so that malformed frames fail before generation.

---

## 6. Making AI Follow a Design System

### What the evidence says

- **Components beat prose.** Cha, Jo, Shin and Seo (2026, CHI Extended Abstracts, SeoulTech) generated six real-world UIs with three context strategies.\[3\]\[57\] These were the compliance rates:

  | Strategy | What the agent gets | Compliance |
  |---|---|---|
  | Instruction-based | The complete style guide embedded in the prompt | 70.98% ± 13.93% |
  | Context-based | Only the style-guide parts relevant to the task | 84.55% ± 9.51% |
  | Registry-based | Pre-built components to assemble from a registry | 95.08% ± 4.77% |

  The registry-based strategy used the most tokens, about 0.37 million. The abstract nonetheless calls its overhead moderate. A pilot with 9 practitioners reported lower perceived difficulty. The authors read the result as moving adherence "from LLM interpretation to component-level pre-validation".\[3\]\[57\] Per-strategy task times and failure categories could not be verified, because the full text was inaccessible.
- **Stated reasoning is not evidence.** Imteyaz et al. (2026, arXiv:2607.22928, listed by the authors as an AIES 2026 paper) evaluated 120 interfaces from five generative UI tools across 24 tasks. Results:
  - Over 25% of design rationales the tools gave were not implemented, rising to 34% for functional requirements.
  - The tools recognized about half of the UX principles embedded in prompts (mean 0.54), and four of the five tools implemented 6% or fewer of the functional principles.
  - Outputs converged in visual appearance and layout.\[42\]
- **LLM judges over-apply rules.** In a CHI 2024 study of GPT-4 giving guideline-based feedback on UI mockups, all 12 participants saw it apply guidelines too literally, ignoring context and conflicts between guidelines (Duan et al., 2024).\[58\] An LLM reviewer is useful but needs deterministic checks beside it.

### Tokens vs. prose, examples, references

| Input | Use it for | Evidence status |
|---|---|---|
| **Exact token values** | Colors, sizes, spacing. Reference them by name, never as ranges. | Supported indirectly: registry and context strategies beat full-prose prompts (Cha et al., 2026) |
| **Prose rules** | Intent and trade-offs ("calm, editorial; one idea per post") | Weak alone: 71% compliance with full style guides in prompts |
| **Positive and negative examples** | Image style, composition and the don'ts. Label which rule each example shows. | Convention. No controlled study found for brand graphics. |
| **Reference images** | Photography and illustration style | Convention. Not verified by controlled study here. |
| **Component or frame registry** | Logo slot, device, footer, chart styles | Strongest evidence (95% compliance) |
| **Constraints in code** | Clamp sizes to the scale, snap colors to tokens, refuse disallowed pairs | Engineering practice. Makes failure impossible rather than unlikely. |
| **Automated checks** | Contrast, safe-zone bounds, text overflow, token membership, minimum logo size | Deterministic, recommended alongside any LLM judge |

### Reported failure patterns and countermeasures

| Failure | Countermeasure |
|---|---|
| Off-palette or "nearly right" colors | Snap every color to the nearest token, and fail if the color difference is too large. Report the share of values that come from tokens. |
| Insufficient contrast, especially text on images | Allow only listed contrast pairs. Put text on images only over a scrim or label bar. Measure contrast after rendering. |
| Text overflow, truncation or orphans | Character limits per slot and an overflow policy. Measure rendered text boxes against slot bounds. |
| Logo distorted, recolored or misplaced | The logo is a locked asset in a fixed slot. The AI never draws it. |
| Elements inside platform safe zones | Check rendered bounding boxes against the safe-zone polygon |
| Generic "default AI look" and homogeneity | A signature device in every frame, rotation of layout variants, similarity monitoring (Section 4) |
| Claimed but not applied rules ("Design Theater") | Never accept the model's self-report. Check the rendered artifact.\[42\] |
| Over-literal rule application by an LLM reviewer | Use the LLM for judgment calls only, and deterministic checks for the rest |

---

## 7. Deriving a System from Existing Material

### Extraction methods by source

| Source | Reliable method | Pitfall |
|---|---|---|
| **Websites** | Read **computed styles** from rendered pages, then count frequency by property (color, background, font-family, font-size). Project Wallace's css-design-tokens is listed as a DTCG adopter. | Screenshot palette extraction picks up hero photos. Brand-extraction vendors themselves warn that it returns image colors, not brand colors.\[4\]\[59\] |
| **PDFs** | Embedded font names from the PDF font resources, and fill and stroke colors from content streams. Measure margins and grid from text-block positions across pages. | Subset font names (prefixes like `ABCDEF+`). Colors converted to CMYK. |
| **Presentations (PPTX)** | The theme XML holds theme colors, major and minor fonts, and slide-master and layout placeholders. Read it directly; this is the closest thing to a declared system. | Decks often override the theme locally. Count overrides. |
| **Images and social posts** | Area-weighted palette clustering, logo position statistics, text-zone detection, and a vision model describing the image style | Photos dominate the palette. Separate graphic elements from photography first. |

### Handling inconsistent material: separating choices from accidents

Score every candidate value on four signals (a practitioner method):

1. **Frequency** across files.
2. **Spread** across media: a color in the logo, website and deck is deliberate.
3. **Recency.**
4. **Prominence:** headlines, logo and masters count more than body detail.

Then apply these steps:

- **Merge near-duplicates.** Colors within a small perceptual distance, such as #1A5FB4 and #1B60B3, are almost always one intended color with a conversion error.
- **Flag tool defaults as probable accidents.** Calibri, Arial, default Office theme blue and default chart palettes are signs that no decision was made.
- **Treat what appears in the logo files and in the template masters as declared.** Treat what appears once as incidental.
- **Present conflicts to the user as choices**, for example: "Two blues used equally: A in the logo, B on the website. Which is primary?" Don't resolve them silently.

### Legal limits for fonts and logos (Germany/EU and US)

*This is general information, not legal advice. Have a lawyer check specific cases.*

**Typeface designs: Germany and EU**

- The design of a typeface is mainly protected through **design law**. The German Design Act (DesignG) explicitly lists typographic characters as products that can be registered as designs (§ 1 Nr. 2 DesignG).\[60\]\[61\] Protection lasts at most 25 years.\[60\]\[62\] An unregistered Community design gives shorter EU-wide protection against copying.\[63\]
- **Copyright** in the letterforms is rare for text faces. In the 1958 "Candida-Schrift" decision (BGH, I ZR 21/57, BGHZ 27, 351), the BGH accepted that text typefaces can in principle enjoy copyright but denied it in the case, because the shapes of an ordinary text face are largely dictated by function.
- **Font files** may be protected as computer programs under § 69a UrhG. The one published German decision granting this is LG Köln, 12 Jan 2000, 28 O 133/97, and legal commentators dispute its reasoning.\[63\]\[64\]
- The practical consequence is that the **licence (EULA)** governs use of font files: desktop, web embedding, PDF embedding, app, and **server-side rendering**.\[61\]\[64\] An AI assistant that renders images on a server with commercial fonts usually needs a server or app licence. Check each font.
- **Data protection, a related point:** loading web fonts from a third-party server can transmit visitors' IP addresses. The LG München I awarded €100 damages under Art. 82 GDPR plus an injunction over remote Google Fonts embedding (20 Jan 2022, 3 O 17493/20), a ruling the Hessian data protection authority also cites. Self-hosting fonts avoids the problem.

**Typeface designs: US**

- "Typeface as typeface" is not copyrightable (37 C.F.R. § 202.1(e); Compendium § 906.4). Since its 1992 rule "Registrability of Computer Programs that Generate Typefaces" (57 FR 6201, 21 Feb 1992), the Copyright Office has registered **font software** as a computer program where it contains enough original code.
- Design patents are possible but rare.\[7\]
- Result: in the US you may draw lookalike letterforms, but you may not copy the font files. In Germany and the EU a registered design can block lookalikes too.\[64\]\[65\]

**Logos**

- Logos are protected mainly as **trademarks**: national under the German Trade Mark Act (MarkenG), EU-wide under Regulation (EU) 2017/1001, and in the US under the Lanham Act. Distinctive logos may also attract copyright.
- Using a client's own logo inside their kit needs their authorization, which a kit-import flow should record.
- Extracting another organization's logo or brand assets for your own output risks infringement and confusion claims.
- Fonts or images found in client material are **not licensed to you** just because the client used them. Record the licence status of every asset in the kit.

---

## 8. Creating a System from Scratch with a Non-Designer

### A sensible order of decisions

The order runs from meaning to form, and from things that are hard to change to things that are easy to change. This is convention, consistent with practitioner workshop guides.

1. **Purpose and audience.** Who sees this, on which channels, and what should they think and feel?
2. **Three attributes plus their opposites.** For example "calm, precise, warm" and "not loud, not corporate, not playful".
3. **Contrast sliders.** Place the brand between paired opposites, such as approachable↔premium, playful↔serious, minimal↔rich and classic↔contemporary. The "this or that" format comes from in-house brand workshops (Glassdoor Design) and agency practice, such as Rob Meyerson's opposing-pair brand personality cards.\[66\]\[67\]\[68\]
4. **Reference board.** Show 12–20 images and have the user sort them into yes, no and why. Collect the reasons, because they become rules.
5. **Competitor check.** Collect 5–10 competitors' posts and note colors and devices to **avoid**. Uniqueness is the hard part (Romaniuk, 2018).\[2\]\[11\]
6. **Type.** Show 3 type candidates set in a real headline and body.
7. **Color.** One accent plus neutrals. Show 3 palettes applied to the same post.
8. **Signature device.** Show 3 options applied to the same post.
9. **Logo placement and frames.** Define 1 social frame and 1 document page type.
10. **Test.** Run 3–5 real upcoming messages through the kit and adjust.

### How many variants to show

No study was found on the right number of variants for brand-kit decisions, so this is practitioner convention:

- Show **2–3 options per decision**.
- Always **apply them to the same real content**, side by side. Never show abstract swatches.
- Ask "which is closer to the three attributes?" rather than "which do you like?".
- For finer tuning, use **pairwise comparisons** (A vs. B, then the winner vs. C). They are easier for non-designers than ranking several options at once.

### A 60–90 minute session plan

| Minutes | Activity | Output |
|---|---|---|
| 0–15 | Purpose, audience and channels; 3 attributes and 3 anti-attributes | `brand.md`: one paragraph and six words |
| 15–30 | Sliders, then sorting the reference board | Image-style rules plus 6–10 references |
| 30–50 | Type (3 options) and palette (3 options), each shown on the same sample post | Tokens v0.1 |
| 50–65 | Signature device (3 options) and logo slot | Frame v0.1 |
| 65–85 | Generate 3 real messages, then critique them | Rules plus good and bad examples |
| 85–90 | Freeze as kit v1.0.0 and list open questions | A versioned kit |

**Practical tip:** generate options in the background while the user answers the next question, so the user is always comparing rather than waiting.

---

## 9. Maintenance

### Versioning

Use **semantic versioning for the kit** (a practitioner convention applied to kits):

| Change | Version step | Examples |
|---|---|---|
| Changes the look of existing frames | MAJOR | New typeface, new primary color, moved logo slot |
| Adds without changing existing output | MINOR | New frame, new page type, new token |
| Corrects without visual change | PATCH | Typo in a rule, better description |

Keep a changelog entry for every change. Public precedents:

- **GOV.UK** shipped its 2025 brand refresh through versioned releases: services on GOV.UK Frontend v6 or later get the new look, and older versions are told to upgrade.\[22\]
- **DTCG** supports `$deprecated`. Keep a renamed token as an alias for at least one minor version, for example `accent` → `{brand}`, so old frames still resolve.\[69\]

### Keeping old output reproducible

Write a **manifest** with every output: kit version, frame ID and variant, token file hash, font files and versions, asset hashes, renderer version, model ID, prompt, and seed where available. Store the source (HTML/SVG/JSON), not only the PNG or PDF. Archive each released kit version unchanged, so that any past output can be re-rendered from its manifest. Tool formats change too: zeroheight, for example, announced it would end support for its legacy token export formats in November 2026 after moving to Style Dictionary v5 and DTCG 2025.10.\[70\]

### Reviewing drift

- **Automated, per output:**
  - share of colors and sizes that come from tokens;
  - contrast pairs;
  - safe-zone and slot bounds;
  - text fit;
  - logo presence and minimum size.
- **Periodic, monthly or every 50 outputs:** a contact sheet of recent outputs reviewed by a human, the layout-variant distribution, and a similarity trend (see the Section 4 monotony signs).
- **Distinguish drift from evolution.** If users keep overriding the same rule, the rule may be wrong. Change the kit through a version bump instead of tolerating exceptions.

### Visual regression tests

For each frame and page type, keep **golden fixtures**: 3–5 fixed sample messages, including a worst case with the longest headline and an image with a light background. On every kit change:

1. Re-render the fixtures.
2. Run a pixel or perceptual diff against the stored references, using common browser-screenshot testing tools such as Playwright or BackstopJS.
3. Run the deterministic checks above.

A MINOR or PATCH release must show **no unexpected diffs** in existing frames. A MAJOR release updates the references on purpose, after human approval.

### Updating without breaking formats

- Add new frames beside old ones, not in place of them.
- Migrate stored outputs only on demand.
- Run old and new kit versions side by side during a transition.
- Never change a token's meaning under the same name: rename it and deprecate the old one.

---

## Recommendations (decision-ready)

1. **Define the recognition layer first and lock it.** That means the logo slot, one type family, one signature device and the frame geometry. Make the AI unable to change these: render them from locked assets, not from the model.
2. **Make DTCG 2025.10 your token source of truth.** Generate CSS custom properties with Style Dictionary v5 for HTML-based rendering. Keep layout, frames and rules in your own schema-validated JSON and Markdown. Generate a DESIGN.md view only for agent context.
3. **Give the model a registry, not a rulebook.** Offer frames, slots, variants and chart styles as parts to choose and fill. Keep prose for intent and image style.
4. **Check every output after rendering** for contrast, bounds, text fit, token membership and logo integrity. Use an LLM reviewer only for subjective judgments.
5. **For derivation, confirm with the user.** Extract by frequency, spread and prominence, merge near-duplicates, flag tool defaults, and present conflicts as choices. Record the licence status of every font and logo.
6. **For creation from scratch,** run a 60–90 minute session that shows 2–3 options per decision, always on the same real content, and freeze the result as v1.0.0.
7. **Version the kit with semver, attach a manifest to every output, and keep golden fixtures** for visual regression on each frame.

## Caveats

- The Phua et al. (2026) shape and color figures are confirmed in the article's abstract, but the Romaniuk thresholds were checked only through consistent secondary summaries, because the book was not accessible. The direction of the finding (shapes above colors) also matches earlier Ehrenberg-Bass work.
- The LLM evidence is young and mostly about UI, not brand graphics. Cha et al. (2026) is a short paper with six tasks. Imteyaz et al. (2026) is available as an arXiv version, which its authors list as an AIES 2026 paper; that listing was not checked against the proceedings. No controlled study was found on reference images or negative examples for brand-consistent image generation.
- Tool support changes monthly. For Style Dictionary, Tokens Studio and Figma, the dates and support levels come partly from third-party write-ups dated October–December 2026. Check the official changelogs before building a pipeline.
- Meta's safe-zone percentages apply to ads.\[39\] Organic placements and other platforms have different and changing overlays.
- The legal section is general information for Germany/EU and the US, not legal advice. Font licences vary by vendor and override general rules in practice.
- Sources are named in the text by author and year or by organization. Full references are attached separately.

## Quellen

1. [Distinctive Brand Assets: What They Are, Examples](https://wepushers.com/frameworks/distinctive-brand-assets/)
2. [Distinctive Brand Assets](https://innovarastudios.com/blog/distinctive-brand-assets)
3. [Design System-Compliant User Interface Generation with LLM Agents: A Comparative Study of Context Engineering Strategies](https://dl.acm.org/doi/10.1145/3772363.3798616)
4. [FAQ | Design Tokens Community Group](https://www.designtokens.org/faq/)
5. [Computerschriftarten und Schriftartlizenzen - Rechtliche Hintergründe und praktische Hinweise (Teil 1/3) - Lexology](https://www.lexology.com/library/detail.aspx?g=409346e0-adf9-4f5d-950c-8a2951ee94c4)
6. [Corporate Liability Alert](https://www.vondranlegal.com/corporate-liability-alert-copyright-infringement-fonts-on-product-packaging-yes-its-happening)
7. [The Fine Print: Avoiding IP Pitfalls in Unlicensed Fonts - Lexology](https://www.lexology.com/library/detail.aspx?g=c22448c5-d75d-406d-960a-f9005e79ce0a)
8. [The Ehrenberg-Bass Institute for Marketing Science](https://en.wikipedia.org/wiki/The_Ehrenberg-Bass_Institute_for_Marketing_Science)
9. [Distinctive Brand Assets — Definition, Measurement & Evidence](https://boringlyeffective.com/distinctive-assets/)
10. [Distinctive Brand Assets: What They Are, How To Measure Them, and How To Build Ones That Work](https://studiokalex.com/blog/distinctive-brand-assets-how-to-build-them)
11. [Full article: Shape-based assets are strongest: benchmarking distinctive brand asset performance across industries](https://www.tandfonline.com/doi/full/10.1080/02650487.2026.2637295)
12. [Distinctive brand assets: a DIY audit for small businesses](https://thegrowthgrove.com/guides/distinctive-brand-assets/)
13. [Building Distinctive Brand Assets for Small Businesses](https://www.nineblaess.de/blog/distinctive-brand-assets/)
14. [Ana Rita Horta Estevinha da Silva COMPUTATIONAL TOOLS FOR THE DEVELOPMENT OF](https://attachments.are.na/50652001/22bd9950f94ba5c178b50e80201246d0.pdf?1790070404=)
15. [Typography: the constant vector of dynamic logos - Catarina Lelis, Sandra Leitão, Óscar Mealha, Ben Dunning, 2022](https://journals.sagepub.com/doi/10.1177/1470357220966775)
16. [Artigo original](https://ojs.veredasjournal.com/index.php/veredas/article/download/7967/29274)
17. [(PDF) Dynamic Visual Identities: From a Survey of the State-Of-The-Art to a Model of Features and Mechanisms](https://www.researchgate.net/publication/333729365_Dynamic_Visual_Identities_From_a_Survey_of_the_State-Of-The-Art_to_a_Model_of_Features_and_Mechanisms)
18. [GOV.UK is a blue brand - Colour - GOV.UK Brand Guidelines](https://brand.design-system.service.gov.uk/colour/govuk-blue/)
19. [Owen Boswarva on X: "There's now an accessible version of the GOV·UK brand guidelines i.e. GDS made a special website for them https://t.co/tcMkzs4Pf1 + https://t.co/wgtbCWZSiN The PDF version has been removed, because portability and local archiving are not user needs https://t.co/RFcqm5oyQ6" / X](https://x.com/owenboswarva/status/2036457543740821998)
20. [brand.design-system.service.gov.uk](https://brand.design-system.service.gov.uk/logo-system/social)
21. [Overview](https://www.carbondesignsystem.com/getting-started/designing/overview)
22. [Brand Guidelines: Template, Examples & Checklist 2026](https://www.brandsdrive.com/brand-guidelines/)
23. [Brand Guidelines: What to Include, with Examples](https://ecollectivedigital.co.uk/insights/articles/brand-guidelines-what-to-include-with-examples/)
24. [NHS Identity Guidelines](https://www.england.nhs.uk/nhsidentity/identity-examples-categories/social-media/)
25. [NHS Identity Guidelines](https://www.england.nhs.uk/nhsidentity/examples/twitter-profile-for-an-nhs-organisation/)
26. [NHS Identity Guidelines](https://www.england.nhs.uk/nhsidentity/identity-guidelines/visual-styles-graphic-devices-and-straplines/)
27. [NHS Identity Guidelines](https://www.england.nhs.uk/nhsidentity/examples/)
28. [Color palettes and accessibility features for data visualization](https://medium.com/carbondesign/color-palettes-and-accessibility-features-for-data-visualization-7869f4874fca)
29. [ibm.com](https://ibm.com/design/language/iconography/pictograms/library)
30. [content/handbook/marketing/brand-and-product-marketing/design.md · a70aa86c2583acc4b5c6167c809dd5d480ff5deb · GitLab.com / Content Sites / handbook · GitLab](https://gitlab.com/gitlab-com/content-sites/handbook/-/blob/a70aa86c2583acc4b5c6167c809dd5d480ff5deb/content/handbook/marketing/brand-and-product-marketing/design.md)
31. [The GitLab Brand Strategy team](https://handbook.gitlab.com/handbook/marketing/brand-and-product-marketing/brand/brand-strategy/)
32. [Social Marketing Handbook](https://handbook.gitlab.com/handbook/marketing/integrated-marketing/digital-strategy/social-marketing/)
33. [GitHub - MozillaFoundation/Design: For all issues related to design at the Mozilla Foundation. · GitHub](https://github.com/MozillaFoundation/Design)
34. [Mozilla rebrand takes from early internet aesthetics, to move its cause to reclaim the web](https://www.itsnicethat.com/articles/jkr-mozilla-rebrand-graphic-design-project-240924)
35. [Landing - Mozilla Brand Portal - Mozilla Brand Portal](https://mozilla.design/mozilla/)
36. [Digital products: Social media design](https://service-manual.ons.gov.uk/brand-guidelines/application/social-media-design)
37. [Meta Reels ad specs (2026): size, length, safe zone and text limits — AOOI](https://aooi.ai/guides/meta-reels-ad-specs/)
38. [Meta Ads Safe Zones for Reels, Stories and Feed (2026)](https://yosefk.me/blog/meta-ads-safe-zones-complete-guide-2026/)
39. [Instagram Reels safe zones and export settings, 2026](https://zeroshotstudio.com/journal/instagram-reels-safe-zones-and-export-settings/)
40. [Awareness Image Ad Specs on Instagram Reels](https://www.facebook.com/business/ads-guide/update/image/instagram-reels)
41. [NHS Identity Guidelines](https://www.england.nhs.uk/nhsidentity/applying-the-identity/all/)
42. [Design Theater: Evaluating the Gap Between User-Facing Design Reasoning and Implementation in Generative UI Tools](https://arxiv.org/html/2607.22928v2)
43. [Design Tokens specification reaches first stable version](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)
44. [DTCG format 2025.10: what the token standard settled](https://fisyco.com/blog/dtcg-format-2025)
45. [CSS/JSON Design Tokens](https://www.humanstandards.org/code-design-tokens/css-json-tokens/)
46. [Design Tokens Specification Reaches First Stable Version with W3C Community Group](https://designzig.com/design-tokens-specification-reaches-first-stable-version-with-w3c-community-group/)
47. [Feedback - Tokens Studio](https://feedback.tokens.studio/en)
48. [Tokens Studio JSON Format — LLM Reference Guide · GitHub](https://gist.github.com/xavortm/d952afe340c2443ecfdcf6e4164a34bb)
49. [Tokens Studio: Design Tokens from Figma, Step by Step](https://www.fernandoux.com/en/wiki/tools/tokens-studio/)
50. [Design tokens in 2026: from Figma variables to code](https://maniruzzamanjubayer.com/blog/design-tokens-guide)
51. [What Is DESIGN.md? Google Stitch's Open-Source Format for AI Design Systems Explained](https://mindwiredai.com/2026/04/23/design-md-is-now-open-source-googles-new-file-format-that-makes-ai-build-your-brand-correctly/)
52. [Google Stitch DESIGN.md Format Explained](https://vucense.com/dev-corner/google-labs-stitch-design-md-open-source-2026/)
53. [style-dictionary changes by version: breaking changes, deprecations, new APIs · unstale](https://unstale.sh/npm/style-dictionary/)
54. [The W3C Design Tokens Spec Is Stable: A Practical Guide to DTCG 2025.10](https://uiarchives.com/blog/design-tokens-w3c-spec-guide)
55. [Figma Typography Variables: Build a Text Token System](https://atomize.tools/blog/figma-typography-variables/)
56. [Export Figma Variables to JSON and Code: DTCG Guide](https://atomize.tools/blog/figma-variables-export-json/)
57. <https://pure.seoultech.ac.kr/en/publications/design-system-compliant-user-interface-generation-with-llm-agents/>
58. [Generating Automatic Feedback on UI Mockups with Large Language Models](https://people.eecs.berkeley.edu/~bjoern/papers/duan-heuristic-chi2024.pdf)
59. [Brandprint — The Most Accurate Brand Extraction API](https://brandprint.io/)
60. [Rechtsschutz von Schriftzeichen](https://de.wikipedia.org/wiki/Rechtsschutz_von_Schriftzeichen)
61. [Schriftlizenzen: Desktop, Web, App, Broadcast](https://www.lazi-akademie.de/wiki/grundlagen-gestaltung/typografie-schriften/schriftlizenzierung/)
62. [Intellectual property protection of typefaces](https://en.wikipedia.org/wiki/Intellectual_property_protection_of_typefaces)
63. [Urheberrechtlicher Schutz von Fonts und Schriftarten - Rechtliche Fallstricke für Unternehmen und ihre Agenturen - Lexology](https://www.lexology.com/library/detail.aspx?g=cef9bea0-db08-43c7-9973-7036c5af9852)
64. [Die Tücken mit der Typo: COHAUSZ & FLORACK](https://www.cohausz-florack.de/blog/artikel/die-tuecken-mit-der-typo/)
65. [Can you copyright a typeface? BB readers debate. - Boing Boing](https://boingboing.net/2004/12/26/can-you-copyright-a-.html)
66. [The Brand Personality Workshop: Understanding who you are as a brand](https://medium.com/glassdoor-design/the-brand-personality-workshop-understanding-who-you-are-as-a-brand-e71107323eec)
67. [Six branding workshop exercises you haven't tried yet—but should - How Brands Are Built](https://howbrandsarebuilt.com/branding-workshop/)
68. [How to Run a Brand Identity Workshop That Works - Brand Blocks](https://blog.momoadvisors.com/how-to-run-a-brand-identity-workshop-that-works/)
69. [Style Dictionary in practice: CSS, SCSS and TypeScript](https://fisyco.com/blog/style-dictionary-in-practice)
70. [Migrating to Style Dictionary v5 in tokens automation](https://help.zeroheight.com/hc/en-us/articles/48049028236187-Migrating-to-Style-Dictionary-v5-in-tokens-automation)
