# **Framework-Agnostic Design Systems for Content-Heavy Websites: Architecture, Accessibility, and AI-Assisted Handover**

This report provides a specification-grounded, framework-agnostic blueprint for an AI assistant that helps non-designers define a brand-derived design system and compile it into three artifacts: light and dark CSS custom properties, written design rules, and static HTML/CSS sample pages ready for handover to any coding agent. It focuses exclusively on content-heavy websites—home pages, product or project pages, articles, and documentation—excluding web applications and e-commerce checkouts. Throughout, empirical research, W3C specifications, and official documentation are separated from practitioner opinion and design convention; versions and publication dates are stated as of December 2026, and areas lacking verified primary data are marked explicitly.  
The central architectural insight across all ten domains is that **AI-generated websites fail less from poor rendering than from unmade decisions and missing constraints**1. Separating brand identity from UI component tokens, shipping a compact semantic theme rather than raw color palettes, pairing automated WCAG 2.2 checks with static HTML state inspection, and handing coding agents a structured contract (such as DESIGN.md alongside reference markup and CSS custom properties) converts subjective taste into verifiable engineering criteria2.

## **1\. From Brand to Website**

Organizations avoid generic websites by treating a brand system and a web design system as distinct, linked artifacts rather than one bloated manual2. Practitioner analyses of public systems note that teams publishing both documents in public generally keep them separate because they answer different questions for different readers: brand guidelines govern identity and prohibited transformations, while the design system governs components, tokens, and interaction states2. Merging them into a single document causes both designers and engineers to skim past essential constraints2.  
Carrying a brand look into the web without defaulting to generic templates relies on five concrete levers rather than vague adjectives. Practitioner guidance recommends testing every brand adjective by writing its opposite—if no organization would claim the opposite (for example, "clean" or "modern"), the word does no decision-making work and should be removed1. Instead, distinctiveness rests on five structural choices: signature shapes and corner geometry (keeping container, button, and media radii consistent across UI components rather than mixing arbitrary curves); typography and fallback strategy (documented weights, web-embedding licenses, and explicit fallback stacks to prevent layout shift)2; color proportion and approved pairings (an explicit foreground-on-background table with measured contrast ratios rather than raw hex palettes)2; imagery rules shown by contrast (approved and rejected images side by side with written reasons for each rejection, rather than vague prose like "authentic, warm, never staged")2; and iconography paired with voice-and-tone traits that flex by situation, from headlines to error messages6.

### **What Stays Constant vs. What Must Change Across Media**

| Brand Element | Constant Across Print, Social Media, and Web | Must Change for the Web |
| :---- | :---- | :---- |
| Logo & Wordmark | Spelling, capitalization rules, core geometry, approved variants (primary, monochrome, reversed, standalone mark), clear-space ratio relative to an element of the mark, and prohibited transformations (stretching, recoloring, rotating)2 | Minimum size expressed in CSS pixels for screens rather than millimeters for print; explicit contrast requirements against light, dark, and photographic backgrounds2 |
| Color Identity | Core brand hue character and dominant-versus-accent proportion2 | Adaptive light/dark surface mappings, text-safe accessible variants meeting WCAG 2.2 contrast ratios, and P3/sRGB fallback handling7 |
| Typography | Primary typeface family (where web licensing permits), hierarchy logic, and pairing contrast2 | Responsive sizing, line height, web-safe fallback stacks with tuned metrics, subsetting, and webfont embedding licenses (print licenses do not automatically cover web embedding)2 |
| Imagery & Graphics | Art direction criteria, approved vs. rejected examples, and illustration style2 | Responsive aspect ratios, cropped focal points, dark-mode surface compatibility, and performance-optimized formats |
| Voice & Tone | Core personality traits and naming conventions6 | Scannable web formatting (short paragraphs, informative headings, link text that stands alone out of context)11 |

### **Analysis of Public Brand Guidelines and Web Design Systems**

Examining public systems illustrates how mature organizations divide brand rules from web implementation without forcing identical visual styles6:

| System / Organization | Official Link | Scope (Brand \+ Web) | Structural Pattern Worth Copying |
| :---- | :---- | :---- | :---- |
| **GitHub Brand Toolkit & Primer** | [Primer](https://primer.style/) / [Design Systems Directory](https://www.designsystems.one/design-systems) | Brand Toolkit covers identity, voice, logos, mascots, print/events/swag; Primer covers product UI and marketing web6 | Treats brand identity as versioned documentation and links directly to separate product/marketing design systems6. |
| **IBM Carbon Design System** | [Carbon for IBM.com](https://github.com/carbon-design-system/carbon-for-ibm-dotcom-website) | Enterprise digital products plus web editorial experiences (carbon-for-ibm-dotcom)12 | Publishes @carbon/react and @carbon/web-components from one Apache-2.0 source of truth so multiple front-end stacks consume identical decisions13; assigns narrow semantic jobs to secondary and tertiary actions14. |
| **Atlassian Design System** | [Design Systems Overview](https://www.designsystems.one/design-systems) | Merges in-product Logos inside Foundations alongside tokens and typography; links a separate Brand kit for external partners2 | Separates internal UI usage from external partner permissions; models voice as three concrete traits ("Bold", "Optimistic", "Practical, with a wink") that flex by scenario2. License covers software working with Atlassian products—treat as reference, not dependency13. |
| **BBC GEL (Global Experience Language)** | [BBC GEL](https://www.bbc.co.uk/gel) | Cross-product design patterns and guidelines across BBC digital services12 | Lightweight CSS-oriented pattern language focused on editorial and content-heavy consistency rather than heavy JS framework lock-in12. |
| **GOV.UK Design System** | [GOV.UK via Backlight](https://backlight.dev/mastery/best-design-system-examples) | Public-service web patterns, typography, and accessible components; Crown branding is governed separately from UI rules2 | Documents user flows as task patterns with minimal tokens (\~6 design tokens, \~30 components)13; separates irreversible actions from initial requests with explicit warnings14. |
| **U.S. Web Design System (USWDS)** | [USWDS](https://designsystem.digital.gov) | Federal web standards, accessible typography, and inspectable component states14 | Exposes interactive button states (hover, focus, active) alongside both disabled and aria-disabled code examples for direct inspection14. |

*Note on primary verification:* URLs for GitHub Brand Toolkit, Atlassian Brand Kit, and Slack Media Kit were referenced via secondary reviews captured in November 20266; verify direct canonical paths if linking them inside production assistant prompts.

### **Checkable Rules**

* Store brand identity rules (logo misuse, naming, voice) separately from UI component rules and tokens2.  
* Reject any brand adjective that has no plausible opposite (e.g., remove "modern," "clean," "sleek")1.  
* Define logo clear space as a ratio of a mark element, plus minimum screen size in CSS pixels2.  
* Include at least one visual example of prohibited logo misuse and approved vs. rejected imagery2.  
* Publish a foreground-on-background pairing table with measured WCAG contrast ratios, not raw hex lists alone2.

## **2\. The Smallest Complete Web Theme**

A content website requires a fraction of the token surface used by enterprise application suites. Public examples illustrate this range: GOV.UK ships roughly 6 core design tokens and 30 components for reliable editorial and service pages, whereas full-scale multi-platform systems like Material Design 3 organize tokens into three tiers—reference (raw palette), system (semantic roles), and component (element-specific overrides)8. For an AI assistant generating CSS custom properties, naming tokens by **semantic role** (such as \--color-surface, \--color-text) rather than hue (--dark-blue) ensures that switching themes or rebranding never breaks component code8.

### **Minimal Token Architecture for Content Websites**

| Category | Required Roles (Semantic) | Purpose on Content Pages | Optional / Safely Omitted for Small Sites |
| :---- | :---- | :---- | :---- |
| **Surfaces** | surface (page canvas), surface-raised / surface-container (header, cards, callouts, nav), surface-sunken (code blocks, quotes) | Establishes depth and region separation without heavy borders or drop shadows7 | Multi-step elevation ramps (surface-container-lowest through highest, surface-dim, surface-bright)7 |
| **Text & Foreground** | text (primary body/headings), text-muted (captions, metadata, secondary copy), on-accent (text/icons on filled accent controls) | Guarantees high-contrast readability and paired contrast inside filled components7 | Separate inverse/disabled/tertiary text palettes when muted \+ opacity suffices21 |
| **Borders & Dividers** | border (subtle structural rules, card edges, dividers), border-strong (form inputs, interactive outlines meeting 3:1 contrast) | Distinguishes decorative framing from WCAG 1.4.11 non-text UI boundaries7 | Distinct outline-bright / outline-dim variants21 |
| **Links & Accent** | accent (brand highlight, primary CTA fill), accent-hover, accent-container (soft highlight tint \+ on-accent-container), link, link-visited | Drives hierarchy, navigation affordance, and brand personality7 | Secondary and tertiary accent families when one primary accent carries the site21 |
| **Focus** | focus-ring (high-contrast indicator color, often paired with offset ring for two-tone visibility) | Satisfies WCAG 2.2 focus visibility across light, dark, and colored backgrounds22 | Per-component custom focus rings |
| **Status & Code** | status-info, status-success, status-warning, status-error (with soft background tints); code-bg, code-text | Covers form validation, callout boxes, documentation notices, and inline/fenced code | Full data-visualization scales or complex semantic alert matrices |
| **Typography** | font-sans (or font-body), font-display, font-mono; step scale (xs, sm, base, lg, xl, 2xl, 3xl, 4xl); leading-tight, leading-normal, leading-relaxed; weight-normal, weight-medium, weight-bold | Prevents bloated 14-level scales that encourage inconsistent hierarchy2 | Specialized numeric/caption/overline sub-scales |
| **Spacing, Radii, Shadows, Motion** | Base spacing scale (e.g., 4 px/0.25 rem increments for padding, gaps, section rhythm); radius-sm, radius-md, radius-full; shadow-sm, shadow-md (or flat borders); duration-fast, duration-normal, ease-standard | Encodes spatial rhythm, signature geometry, elevation, and restrained transitions | Complex spring physics tokens (e.g., Material 3 Expressive Android animations), 3D transform tokens8 |

### **Cross-System Role Name Comparison**

Across major public systems, the underlying concepts converge even when naming conventions diverge7:

| Concept | Material Design 3 | Serendie (M3 Subset) | Tailwind CSS v4 @theme Pattern (Custom) | Recommended Neutral Role |
| :---- | :---- | :---- | :---- | :---- |
| Main canvas background | surface7 | surface21 | \--color-background24 | \--color-surface |
| Elevated / grouped area | surface-container7 | surface variants21 | \--color-surface-muted / \--color-card | \--color-surface-raised |
| Primary text | on-surface7 | onSurface (via M3 logic)21 | \--color-foreground | \--color-text |
| Secondary / muted text | on-surface-variant7 | — | \--color-muted-foreground | \--color-text-muted |
| Primary brand accent | primary \+ on-primary7 | primary \+ onPrimary21 | \--color-primary \+ \--color-primary-foreground | \--color-accent \+ \--color-on-accent |
| Soft accent fill | primary-container \+ on-primary-container7 | primaryContainer \+ onPrimaryContainer21 | — | \--color-accent-tint \+ \--color-on-accent-tint |
| Decorative border | outline-variant7 | outlineBright / outlineDim21 | \--color-border | \--color-border |
| Control boundary (3:1) | outline7 | outline21 | \--color-input / \--color-ring | \--color-border-strong |

*Note on verification:* Tailwind CSS v4 lets authors define arbitrary semantic token names inside @theme, so the column above reflects a widespread custom convention rather than mandated built-in keys24. Exact 2026 internal color-token tables for IBM Carbon, GitHub Primer, and USWDS are omitted from the table because they could not be verified from primary documentation in the available sources. What nearly all mature systems share is the separation of **surface**, **foreground ("on")**, **accent**, **border/outline**, **status**, and **interaction state** roles, paired into explicit contrast-checked combinations7.

### **Checkable Rules**

* Use semantic role names (--color-surface, \--color-text, \--color-accent), never hue names (--blue-600) in component CSS8.  
* Pair every filled color role (accent, accent-tint, status-\*) with an explicit foreground token (on-\*)7.  
* Separate decorative dividers (border) from interactive input/control borders (border-strong, minimum 3:1 contrast)7.  
* Cap the initial theme at one primary accent, 2–3 surface levels, 2 border levels, and ≤8 type-scale steps2.  
* Omit component-tier tokens (--comp-button-bg) for small content websites unless a component deviates from system tokens.

## **3\. Light and Dark**

Simply inverting lightness values produces jarring dark themes: saturated brand colors vibrate against dark backgrounds, pure white text causes glare, and dark drop shadows vanish against dark canvases. Modern systems address this by generating structured palettes and reassigning semantic roles per theme rather than applying raw hex inversions7.

### **Methods for Deriving Dark Themes and Text-Safe Brand Colors**

| Method | Mechanism | Strengths | Limits / Pitfalls |
| :---- | :---- | :---- | :---- |
| **OKLCH Lightness & Chroma Steps** | Adjusts perceptual lightness (L) uniformly while slightly reducing chroma (C) at light/dark extremes and holding hue (H) steady (native CSS / Tailwind CSS v4 uses OKLCH)25 | Predictable perceptual steps; clean mathematical shifting for light-to-dark tokens; wide-gamut P3 ready25 | Requires gamut mapping or sRGB fallbacks for older displays; extreme chroma values still clip unexpectedly in sRGB |
| **Tonal Palettes (Material 3 / HCT)** | Derives five tonal palettes (primary, secondary, tertiary, neutral, neutral variant) from one seed color in HCT space (Hue, Chroma, Tone), then assigns fixed tone stops to roles8 | Automates accessible pairings (e.g., light text tone 90 on dark container tone 30; primary tone 80 in dark mode)8 | Tonal Spot schemes can desaturate a brand's signature hue; Fidelity schemes keep the hue in containers while darkening primary text roles8 |
| **Contrast-Driven Scales (e.g., Leonardo)** | Solves for exact lightness values against a target background to satisfy a chosen numeric contrast ratio (e.g., 4.5:1 or 3:1)27 | Eliminates manual trial-and-error for text-safe variants of overly light or neon brand colors27 | Purely ratio-driven outputs can look washed out or muddy if chroma is not hand-tuned afterward8 |

A bright brand color (such as yellow, lime, or light cyan) frequently **cannot** carry white text at accessible contrast8. Two reliable patterns solve this: use the brand color as a **container/fill** with dark ink (on-accent) on top, or derive a **text-safe accent variant** by holding hue constant while dropping lightness (for light mode) or raising lightness and moderating chroma (for dark mode) until it clears 4.5:1 against the surface8.

### **Treatment of Elevation, Shadows, Logos, and Media**

In light themes, elevation relies on drop shadows paired with white or off-white surfaces. In dark themes, dark shadows disappear against dark backgrounds; Material Design 3 instead expresses depth primarily through **subtle surface tone shifts**—layered surfaces grow slightly lighter as they rise above the canvas8—supplemented by crisp 1 px borders (border or border-strong). For **logos**, ship explicit light-background and dark/reversed variants rather than relying on CSS filter: invert(), which ruins brand hues and multi-color marks2. For **photographs and illustrations**, avoid dimming everything blindly; keep images sharp where possible, use subtle scrims behind overlaid text, and provide dark-compatible backgrounds for transparent diagrams or line art.

### **WCAG 2.2 Requirements vs. APCA and WCAG 3.0 Status**

| Standard / Draft | Version & Status (as of Dec 2026\) | Contrast Requirements & Legal Relevance |
| :---- | :---- | :---- |
| **WCAG 2.2** | W3C Recommendation (published Oct 5, 2023; republished with corrections Dec 12, 2024\)28 | Current normative baseline referenced by accessibility laws worldwide5. Standard luminance contrast requirements remain 4.5:1 for normal text (SC 1.4.3 AA), 3:1 for large text, and 3:1 for UI component boundaries and graphical objects (SC 1.4.11 AA)8. |
| **WCAG 3.0** | W3C Working Draft (updated drafts in Mar, Apr, and Sep 2026\)30 | Years from final Recommendation (accessibility specialist Adrian Roselli estimates 2030 at the earliest)29. The contrast section carries **Exploratory** status; the contrast algorithm is explicitly "yet to be determined"29. |
| **APCA** | Draft / experimental research algorithm (not a standard)29 | Marked for removal from WCAG 3.0 in early 2023 and not named in the March 3, 2026 Working Draft29. APCA creator Andrew Somers confirmed in April 2026 that APCA is not "WCAG 3" and advises that teams wanting perceptual tuning without legal exposure should satisfy WCAG 2 simultaneously (e.g., via BridgePCA)29. |

Relying on APCA alone while failing WCAG 2.2 ratios creates legal and automated-testing risk29. An AI assistant should enforce WCAG 2.2 luminance contrast mathematically, optionally using perceptual spaces like OKLCH or BridgePCA as a secondary refinement layer25.

### **When a Website Should Have Only One Theme**

Supporting both light and dark themes doubles QA surface area, logo/asset variants, and screenshot states. A single theme (usually light, or intentionally dark for niche portfolios or nocturnal editorial brands) is defensible when a brand identity relies on a specific photographic, print-inspired, or artistic paper surface that breaks if inverted; when the site is a small brochure or campaign page with limited engineering budget to verify every embedded chart, diagram, and third-party widget in both modes; or when brand governance strictly forbids altering core surface hues. Even then, ensure the site respects OS high-contrast (forced-colors: active) mode gracefully.

### **Checkable Rules**

* Enforce WCAG 2.2 contrast ratios (4.5:1 normal text, 3:1 large text and UI borders) on **every** role pair in both light and dark themes8.  
* Never rely on APCA alone if a pairing fails WCAG 2.2 contrast29.  
* Express dark-mode elevation with lighter surface steps and hairline borders rather than dark drop shadows alone8.  
* Swap explicit dark/reversed logo assets instead of applying CSS invert()2.  
* Avoid pure black (\#000000) with unadjusted pure saturated brand colors where visual vibration or legibility degrades.

## **4\. Type and Spacing Across Screen Sizes**

Responsive typography must scale gracefully across viewports **without** breaking user zoom or OS font-size preferences. The choice between **fluid** sizing (CSS clamp(min, preferred, max)) and **stepped** sizing (media-query breakpoints) is largely a trade-off between smooth intermediate widths and predictability: fluid scales eliminate awkward jumps on tablets and laptops, while stepped scales are simpler to audit visually at fixed snapshots.

### **Critical Zoom Constraint for Fluid Typography**

Tools such as Utopia generate fluid clamp() scales directly in CSS, and explicitly warn that poorly constructed clamp() formulas can violate **WCAG 1.4.4 (Resize Text, AA)** at 200% browser zoom33. If the preferred term relies purely on viewport units (vw) without a rem component—or if max is less than 2× min in extreme ratios—zooming the browser enlarges viewport-independent text less than expected and prevents users from scaling body text up to 200% without assistive technology. Always include a rem baseline inside the preferred argument (for example, clamp(1.75rem, 1.2rem \+ 2vw, 3rem)) and test computed sizes at 200% zoom and enlarged root font sizes.

### **Baseline Ranges (Practitioner Convention, Not Normative Spec)**

No W3C specification mandates exact pixel sizes for headings or body text; the following ranges reflect widely adopted typographic convention for content-heavy websites:

| Parameter | Mobile (\~320–480 px) | Desktop (\~1024–1440+ px) | Notes |
| :---- | :---- | :---- | :---- |
| Body text size | 16 px (1 rem) | 16–18 px (1–1.125 rem) | Avoid going below 16 px for primary prose |
| Heading hierarchy (h1 / h2 / h3) | 28–36 px / 22–26 px / 18–20 px | 40–56 px / 28–36 px / 22–24 px | Maintain clear visual distinction from body text11 |
| Line length (measure) | Natural viewport width with 16–20 px side padding | 55–75 characters (max-width: 60ch–72ch) | Limits horizontal eye-tracking strain on long prose |
| Line height (unitless) | Body: 1.5–1.65; Headings: 1.1–1.25 | Body: 1.5–1.65; Headings: 1.1–1.25 | **Always use unitless values** so line-box height scales with font-size and resists font-swap CLS10 |
| Container & grid | Single column, generous touch padding | Max content shell 1120–1280 px; 12-col CSS Grid or flexible subgrids | Prose columns remain narrow (60ch–72ch) inside wider media/layout shells3 |
| Vertical rhythm | Tighter section padding (40–56 px) | Generous section spacing (72–112 px) | Content sites benefit from wider vertical breathing room than dense dashboards3 |

### **Internationalization, Long Words, Non-Latin Scripts, and RTL**

Multilingual content websites routinely break fixed-width layouts designed solely in English. According to W3C internationalization guidance (*Text size in translation*) and IBM globalization guidelines, sentences translated from English into **German, French, or Finnish typically require 15% to 35% more horizontal space**34. Buttons, navigation links, badges, and table headers must therefore wrap gracefully or flex in width rather than truncate with ellipses. Long compound words (common in German) cause horizontal overflow at 320 px viewports unless containers allow overflow-wrap: break-word (or anywhere) and controlled hyphenation (hyphens: auto with proper \<html lang="..."\>).  
For **right-to-left (RTL)** scripts, eye-tracking research by Nielsen Norman Group demonstrates that the F-shaped scanning pattern **mirrors horizontally** in RTL languages such as Arabic11. Layouts should use CSS **logical properties** (margin-inline-start, padding-inline, text-align: start, inset-inline-end) instead of physical left/right properties so \<html dir="rtl"\> flips alignment, spacing, and directional icons automatically. Non-Latin scripts (such as Arabic, Devanagari, or CJK) frequently require taller line heights, adjusted font-weight mappings (bold weights can fill dense strokes), and dedicated font fallback chains covering the script's Unicode range.

### **Choosing, Licensing, and Loading Web Fonts**

Every additional font file adds network latency and risks **Cumulative Layout Shift (CLS)** during font swapping. On text-heavy pages, unadjusted font swaps can introduce **0.05 to 0.15 CLS units**10. Practitioner best practice and privacy guidance recommend limiting most content websites to **2–3 font variants** (or a single variable font file covering required weights) in **WOFF2** format, combined with font-display: swap35. Open-source licenses permit downloading and self-hosting webfonts directly on your own server, eliminating third-party CDN requests that create GDPR/privacy exposure in European jurisdictions35; commercial typefaces always require separate verification of web-embedding rights because print licenses do not automatically permit webfont hosting2.  
Serving only the Unicode subsets needed for the site's active languages (e.g., Latin \+ Latin-Extended for German/French accents, adding Cyrillic/Arabic/CJK only when used) cuts payload size. To eliminate CLS during swap, define explicit unitless line-height first, then declare a fallback @font-face using size-adjust, ascent-override, descent-override, and line-gap-override calibrated against the chosen web font—automated via tools such as Fontaine or @capsizecss/metrics9.

### **Checkable Rules**

* Ensure fluid clamp() font sizes include a rem term and scale cleanly to 200% zoom without losing readability33.  
* Use unitless line-height (e.g., 1.5, never 24px) on body and heading tokens10.  
* Constrain running prose containers to approximately 60ch–72ch width, independent of outer layout width3.  
* Test UI labels, nav items, and buttons with 35% longer text and long compound words at 320 px width34.  
* Author layout rules with CSS logical properties (margin-inline, padding-inline, text-align: start) for RTL compatibility.  
* Limit self-hosted WOFF2 files to 2–3 core variants (or one variable font) with metric-adjusted fallback @font-face rules9.  
* Verify web-embedding license terms separately from desktop/print licenses2.

## **5\. Page Structure**

Design teams frequently blend empirically tested reading behavior with unexamined layout habits. Separating the two keeps an AI assistant from forcing cookie-cutter landing-page formulas onto every website.

### **What Has Empirical Evidence vs. Habit**

| Finding / Pattern | Basis | Summary of What We Actually Know |
| :---- | :---- | :---- |
| **Above-the-fold priority** | **Evidence** (NN/g quantitative studies)37 | What appears above the fold strongly drives engagement across screen sizes. Two NN/g quantitative studies measured a **66% to 102% difference (average 84%)** in how users treat information above vs. below the fold37. Users scroll, but only when the first screen gives them a clear reason to do so37. |
| **F-shaped scanning & antidotes** | **Evidence** (NN/g eye-tracking studies)11 | Users fall into an F-shaped pattern (top bar, shorter second bar, vertical left-edge scan; mirrored in RTL) when facing unformatted walls of text while trying to be efficient11. The pattern is harmful because users miss key content11. Antidotes: front-load key points in the first two paragraphs, start headings with the two most informative words, visually group chunks, use bullets, and write descriptive link text11. |
| **Consistent help placement** | **Normative requirement** (WCAG 2.2 SC 3.2.6, Level A)38 | If contact details, a contact mechanism, or self-help is offered across pages, it must appear in the same relative order on every page38. |
| **"Hero \+ 3 feature cards \+ testimonial \+ CTA \+ 4-column footer"** | **Habit / Convention** (not empirically superior)1 | Ubiquitous SaaS pattern amplified by Tailwind/shadcn/ui training data1; useful only when the actual content matches that structure, and actively signals low-effort AI output when forced arbitrarily1. |
| **Centered hero vs. left-aligned hero** | **Habit / Convention** | Left-aligned text aligns better with natural reading anchors in LTR languages and avoids forcing awkward ragged edges on long copy; no universal study proves one always converts better across brands1. |

### **Recommended Section Order by Site Type**

A **small product family home page** typically moves from primary navigation (logo, concise destinations, primary action) into a first screen stating what the product family is, who it serves, and a clear next step alongside a real product visual; then a product selector or overview differentiating each offering; key proof (real specifications, customer logos, case studies, or measurable outcomes); a short workflow or benefit explanation; a secondary call to action; and a structured footer with documentation, legal, and consistent help/contact links37.  
A **personal brand or portfolio home page** strips back to minimal navigation, a first screen leading with name, specific role/discipline, and direct work or contact link, selected works or writing (real artifacts with concise outcomes), a brief credibility/bio section, current availability or newsletter/contact prompt, and a simple footer. A **company home page** expands the mid-section into core capabilities or service areas (avoiding vague buzzwords), concrete evidence/trust sections (clients, projects, certifications, publications), leadership or editorial highlights, and a contact/inquiry CTA above a footer with consistent help details38.  
A **content page** (article, documentation, or case study) starts with the site header (plus optional breadcrumb or sidebar nav for docs), followed by the h1 title, concise lead/summary, author/date metadata, an optional table of contents for long pages, scannable body sections with informative subheadings (h2–h4), callouts, lists, and annotated media or code blocks, related reading or sequential Previous/Next doc navigation, and the footer11.

### **Creating Variation Without Losing Unity**

Uniform pages feel monotonous, while erratic pages feel broken. Maintain unity through **shared tokens** (consistent vertical rhythm, container grid, heading hierarchy, and border/radius grammar) while varying section *composition*: alternate text-with-media splits, single-column prose bands, full-bleed tinted surface-raised bands, concise structured tables, and asymmetric two-column layouts. Change background tone sparingly—one subtle surface shift separates major chapters far more cleanly than wrapping every paragraph in a rounded card border3.

### **Checkable Rules**

* Ensure the first screen communicates subject, audience, and primary action without scrolling across both desktop and mobile folds37.  
* Put core conclusions in the first two paragraphs and lead every heading with its most informative words11.  
* Keep navigation items concise, clearly worded, and consistent across pages, including help/contact placement (WCAG 2.2 SC 3.2.6)38.  
* Avoid wrapping sequential prose blocks in identical card grids unless items are genuinely peer comparisons.  
* Vary adjacent section layouts (e.g., split media, tinted summary band, clean list/table) while keeping one shared token scale.

## **6\. Components and States**

Content-heavy websites do not need complex data grids, drag-and-drop kanban boards, or rich WYSIWYG editors. Restricting the component inventory to the essentials keeps both the static HTML reference kit and downstream framework ports compact and reliable.

### **Essential Components and Required States**

| Component | Mandatory States to Specify & Render | Notes for Content Sites |
| :---- | :---- | :---- |
| **Header & Navigation (Desktop \+ Mobile Drawer)** | Default, hover, focus-visible, active, **current page** (aria-current="page") | Collapse rule and mobile menu button must be specified3 |
| **Links (inline prose & standalone)** | Default, hover, focus-visible, active, **visited** | Inline links must remain distinguishable from body text without color alone (typically underlined) |
| **Buttons (Primary, Secondary, Quiet/Tertiary)** | Default, hover, focus-visible, active, **disabled** (or aria-disabled) | Define distinct roles: Carbon reserves secondary for quieter/negative choices like Cancel; destructive actions require clear labels14. USWDS documents both disabled and aria-disabled14. |
| **Basic Form Controls (Input, Textarea, Select, Checkbox/Radio, Submit)** | Default, hover, focus-visible, **disabled**, **error** (aria-invalid="true" \+ visible error message) | Needed for contact, newsletter, and doc search forms |
| **Cards / Teasers / Content Tiles** | Default, hover (if linked), focus-visible (clear perimeter on link/card) | Avoid nesting multiple conflicting click targets inside one card |
| **Callouts / Alerts / Notices** | Semantic variants (info, success, warning, error) | Must not convey meaning through color alone; pair with icon and text label |
| **Code Blocks & Tables** | Default, horizontal scroll container on narrow screens (overflow-x: auto with focusable wrapper if scrollable) | Essential for documentation and technical articles |
| **Breadcrumbs, Pagination, Disclosure (\<details\>/\<summary\>)** | Default, hover, focus-visible, open/expanded, **current page** (aria-current="page") | \<details\> works natively without JavaScript |

### **WCAG 2.2 Requirements for Focus Indicators, Target Sizes, and Reduced Motion**

WCAG 2.2 tightens keyboard and pointer accessibility around four criteria directly relevant to content websites. **Focus Not Obscured — SC 2.4.11 (AA)** requires that a focused element not be completely hidden behind author-created overlays such as sticky headers, cookie banners, or chat widgets (at AAA **SC 2.4.12**, no part may be obscured); setting scroll-margin-top equal to sticky-header height prevents routine failures5. **Focus Appearance — SC 2.4.13 (AAA)** adds a numeric floor for custom focus indicators: an area at least as large as a **2 CSS pixel thick perimeter** around the unfocused component, with at least **3:1 contrast ratio** between focused and unfocused states (complementing **SC 2.4.7 Focus Visible** at Level A and **SC 1.4.11 Non-text Contrast** at Level AA)5. Official W3C CSS Technique **C40** achieves reliable visibility across light, dark, and mid-tone backgrounds using a **two-color focus ring**—two 2 px bands (one light, one dark), so at least one always clears 3:123.  
For pointer ergonomics, **Target Size (Minimum) — SC 2.5.8 (AA)** mandates clickable areas of at least **24 × 24 CSS pixels** (44 × 44 px remains AAA SC 2.5.5), unless exempted by 24 px spacing to adjacent targets, inline prose links, equivalent controls, or unmodified user-agent defaults38. **Dragging Movements — SC 2.5.7 (AA)** requires a single-pointer click/tap alternative for any drag-based interaction38. Finally, **reduced motion** should be honored via @media (prefers-reduced-motion: reduce) by disabling or sharply shortening non-essential parallax, slide, and scroll-linked transitions while restricting CSS animations strictly to transform and opacity to avoid layout thrashing42.

### **What Can Be Shown and Judged in Static HTML & CSS Without Scripts**

Static HTML and CSS cover a large share of a content website's design review surface. You can natively render and judge typography, colors, light/dark themes (via prefers-color-scheme or a CSS-only preview toggle), responsive grids, container queries, :hover, :focus-visible, :active, :visited, :disabled, \<details\>/\<summary\> accordions, CSS validation previews, and a dedicated **States Specimen section** displaying every component state simultaneously via helper classes (e.g., .is-hover, .is-focus, .is-error). What **cannot** be fully judged without JavaScript includes focus trapping inside modal drawers, Escape-key dismissal, dynamic client-side search/filtering, live form submission feedback, aria-expanded/aria-live state transitions, and keyboard-focus restoration after closing overlays.

### **Checkable Rules**

* Render a visible two-color or ≥2 px outline focus ring clearing 3:1 contrast on every interactive element; never write global outline: none without an accessible replacement22.  
* Set scroll-margin-top to keep focused anchors clear of sticky headers (WCAG 2.2 SC 2.4.11)38.  
* Enforce ≥24 × 24 CSS px target areas (44 × 44 px preferred for touch controls) on standalone buttons and icons (SC 2.5.8)38.  
* Include @media (prefers-reduced-motion: reduce) overrides for all CSS transitions and animations.  
* Display every required component state (hover, focus, active, visited, disabled, error, current) explicitly in the static sample kit for visual sign-off14.

## **7\. What Makes AI-Made Websites Look Alike**

Homogeneity in AI-generated front-end output stems from **distributional averaging** rather than technical failure. In a peer-reviewed *Nature* study, Shumailov et al. (2024) documented **model collapse**: when generative models recursively train on model-generated data, tails of the original distribution vanish first ("early collapse") and outputs converge toward a narrow, low-variance mean ("late collapse")43. Subsequent research refines this picture without erasing the warning: Gerstgrasser et al. (2024, cited in Indika AI, 2026\) showed that *accumulating* synthetic data alongside real human data keeps error bounded rather than growing unboundedly, while theoretical work by Dohmatob et al. (2025, cited in Indika AI, 2026\) suggests even small shares of synthetic data can degrade scaling performance45. On the web specifically, coding agents trained on popular repositories heavily dominated by Tailwind CSS and shadcn/ui default directly to the statistical median of those patterns whenever a prompt leaves visual choices open1.

### **Evidence vs. Practitioner Opinion on Common AI Patterns**

| Claim / Observed Pattern | Evidence Class | Detail & Practical Impact |
| :---- | :---- | :---- |
| **Models converge to the statistical mean and lose distribution tails** | **Peer-reviewed study** (Shumailov et al., 2024, *Nature*)43 | Demonstrates the underlying statistical mechanism driving homogeneity across generative modalities (note nuance above regarding replacement vs. accumulation)45. |
| **Default visual "tells": Inter font, indigo-500 (\#6366F1) purple-to-blue gradient, centered hero with badge above \<h1\>, three equal shadcn/ui feature cards, icon tiles** | **Practitioner observation / opinion** (MoreMagpie, 2026\)1 | Widely reported across Lovable, v0, Bolt, and general LLM outputs; Tailwind creator Adam Wathan drew over 1 million views apologizing jokingly for indigo defaults on X in August 20251. No peer-reviewed census quantifying exact prevalence across the web was found. |
| **Generic aesthetics erode perceived trust quickly** | **Practitioner opinion** (MoreMagpie, 2026\)1 | Argues visitors recognize AI defaults in under 3 seconds and read them as low effort1; useful design intuition, though the "3 seconds" figure is unverified by peer-reviewed study. |
| **"Over 40% of AI-generated code contains design flaws"** | **Unverified secondary statistic** (blog citing "Second Talent, 2026")1 | Treat with caution—primary study methodology, sample size, and definition of "design flaw" are not independently verified here. |
| **Functional flaws in AI-generated front ends** | **Benchmark evidence \+ practitioner reports**1 | Empirical benchmarks (Design2Code) show MLLMs frequently miss small visual elements, hallucinate nested structure, drop layout accuracy on complex/non-English pages, and yield functional ratings under 50% in early human evaluations47; CI/CD practitioners report broken keyboard nav, missing canonical tags, and oversized unoptimized images46. |

### **Countermeasures That Help Break Homogeneity**

Locking five concrete decisions *before* generation closes the "decision gap" that pushes models toward safe averages1: supply **concrete structural references** instead of vague adjectives ("clean and modern")1; impose **explicit color constraints** (exact surface and accent tokens, forbidding default indigo/purple gradients unless mandated by the brand)1; name **specific display, body, and monospace fonts** instead of letting the model fall back to Inter1; specify **hero alignment, column ratios, and media placement** directly (e.g., "left-aligned hero, two columns, no pill badge above \<h1\>")1; and write **explicit negative constraints (exclusions)** forbidding gradient buttons, decorative eyebrow badges, or unrequested three-column icon grids1.

### **Checkable Rules**

* Lock five decisions before prompting generation: structural reference, exact color tokens, named font pair, hero/section layout, and explicit exclusions1.  
* Ban default clichés (\#6366F1 gradients, pill badges above \<h1\>, unrequested 3-column icon grids) unless requested by the brand1.  
* Require realistic domain copy and varied section structures rather than repetitive identical card rows.  
* Include explicit accessibility and performance gates (semantic HTML, keyboard nav, image sizing) so visual polish does not mask broken markup46.

## **8\. Letting Non-Designers Decide**

Non-designers struggle to evaluate abstract design tokens, isolated color swatches, or Latin placeholder text. UX practitioners observe that showing *Lorem ipsum* confuses reviewers and distracts them from judging visual hierarchy, spacing, and whether the design fits their content—leading to poor sign-offs and costly late revisions50.

### **Structuring Design Drafts for Useful Non-Designer Feedback**

Because controlled academic trials specifically comparing the number of website drafts shown to non-designers were not identified in the available literature, the following workflow represents **practitioner best practice** grounded in UX communication principles2.  
Present **2 to 3 genuinely distinct directions**, not 5 minor tweaks: each draft should differ meaningfully in layout philosophy, typographic character, surface/color mood, and density (similar to divergent concept exploration in Google Stitch's Ideate flow)51, because too many near-identical options induce choice fatigue. Populate every draft with **real or realistic representative content**—actual headlines, plausible navigation labels, one short paragraph and one long paragraph, realistic button text, and authentic imagery proportions50. Include at least one **awkward edge case**, such as a long German compound word, a multi-line heading, or a destructive action, to expose layout weaknesses early14. Show side-by-side snapshots across consistent viewports—desktop (\~1280 px), mobile (\~390 px), and light vs. dark mode where applicable—so reviewers judge how the system adapts rather than approving only a wide hero banner.  
Order feedback questions from structural to cosmetic so debates do not stall on subjective color tweaks first:

> 1. *Purpose and clarity:* Looking at the first screen alone, is it immediately clear what this site is about and what to do next?37  
> 2. *Brand fit and distinction:* Does this feel specific to your brand—or could any competitor swap in their logo?  
> 3. *Reading comfort and hierarchy:* Does your eye move naturally to the main heading, proof, and primary action?11  
> 4. *Content stress-test:* Does anything feel cramped, too sparse, or broken with your real headings and labels?50  
> 5. *Final polish:* Specific color tweaks, radii, or micro-interactions (asked *last*, never first).

Prompt reviewers with concrete comparative choices ("Which draft makes the documentation feel easier to scan: A or B, and why?") and record rejected choices as explicit rules ("no dark hero," "keep cards flat") so the design rules document captures rationale2.

### **What One Home Page \+ One Content Page Must Prove Together**

To let a coding agent derive the rest of a content website without inventing new visual patterns, just **two approved static sample pages** can carry the entire grammar if scoped properly. The **Home Page** must prove header and navigation (desktop plus mobile collapse), brand wordmark placement, hero/first-screen layout, primary and secondary CTAs, section-to-section surface alternation, card/list overview pattern, proof/credibility presentation, footer layout with consistent help links, and light/dark theme coherence. The **Content Page** must prove running prose measure (60ch–72ch), heading hierarchy (h1–h4), inline links (including visited state), bullets and numbered lists, blockquote/callout variants (info, warning, error), responsive data table, code block (if relevant), basic form control with error state, breadcrumbs/pagination, and \<details\> disclosure.

### **Checkable Rules**

* Present 2–3 meaningfully distinct visual directions rather than micro-variants of one template51.  
* Populate every draft with realistic user-relevant copy and at least one stress-test item (long heading, long word, or German/French expansion)34.  
* Show every draft in desktop \+ mobile viewports and both light and dark themes (if dual-theme).  
* Ask structural/clarity questions before color/style tweaks, and convert every rejection into a written exclusion rule2.  
* Verify that the approved Home Page \+ Content Page pair demonstrates every required typographic level, container, form state, and navigation pattern before handover.

## **9\. Handover to a Coding Agent**

A coding agent rebuilding approved static HTML/CSS pages in React, Vue, Svelte, Astro, or Next.js loses fidelity whenever it receives only a screenshot or only raw JSON tokens. Screenshots omit responsive collapse rules, hover/focus states, and font metrics; raw tokens omit layout intent and negative constraints. High-fidelity handover combines **five artifacts together**: machine-readable theme values, a human- and agent-readable design rules file (DESIGN.md), semantic reference HTML/CSS pages, desktop \+ mobile \+ light/dark reference screenshots, and explicit do's and don'ts3.

### **Established Handover Formats and Their Status (as of Dec 2026\)**

| Format / Standard | Status & Date | Strengths for Agent Handover | Limitations |
| :---- | :---- | :---- | :---- |
| **W3C Design Tokens Format Module 2025.10** (+ Color Module 2025.10) | First stable version published **Oct 28, 2025** by the W3C Design Tokens Community Group (not a W3C Standards Track Recommendation; Community Final Specification Agreement)53 | Vendor-neutral JSON interchange (\$value, \$type, \$description, \$extends / aliases) supported across design tools (e.g., Penpot, Style Dictionary pipelines)12 | Carries no layout intent, prose rationale, responsive rules, or component behavior by itself3 |
| **CSS Custom Properties \+ Tailwind CSS v4 @theme** | Tailwind CSS v4.0 stable **Jan 22, 2025**; v4.1 **Apr 2025**24 | CSS-first @theme block replaces tailwind.config.js and exposes every token as standard runtime CSS variables; Rust-based Oxide engine compiles fast and integrates naturally with modern frameworks and LLM coding workflows24 | Breaking changes from v3 (e.g., shadow-sm → shadow-xs, ring 3px → 1px); targets modern browsers (Safari 16.4+, Chrome 111+, Firefox 128+)59 |
| **DESIGN.md** | Introduced/popularized by **Google Stitch** (major update **Mar 18, 2026**) and community ecosystems (e.g., VoltAgent awesome-design-md)3 | Plain-text Markdown combining tokens, typography, spacing rationale, component specs, breakpoint rules, and exclusions in one version-controlled file read by humans, Claude Code, Cursor, Codex, VS Code, and Stitch MCP3 | Informal community convention, not a formal W3C standard; Google Stitch itself remains an experimental Google Labs product without committed SLA63 |
| **Design Tool Exports (Figma Kits / MCP)** | Active ecosystem (Figma AI, Stitch MCP)4 | Gives agents direct structured access to canvases, assets, and screen lists51 | Proprietary APIs/keys and tool lock-in; Figma files often drift from production code4 |

Because your AI assistant outputs framework-agnostic static files, the cleanest handover bundle emits tokens.json (following W3C Design Tokens 2025.10 format for tool portability)53, theme.css (plain CSS custom properties under :root and \[data-theme="dark"\] / @media (prefers-color-scheme: dark), easily wrapped in Tailwind v4 @theme if the target repo uses Tailwind)24, DESIGN.md (concise prose contract with visual direction, pairing rules, breakpoint behavior, component state specs, and explicit Do / Do Not rules)3, and reference/home.html and reference/content.html plus baseline screenshots (desktop/mobile, light/dark)51.

### **Evidence on Coding-Agent Fidelity and Typical Losses**

Benchmark research exposes where multimodal coding agents systematically lose fidelity when translating designs into code. In **single-page screenshot-to-code (Design2Code, Si et al., 2024/2025)**—evaluated across 484 real webpages65—frontier models (GPT-4o, Gemini 1.5 Pro, Claude) score well on coarse CLIP visual similarity (\~87–89%) yet show **persistent deficits in fine-grained layout, exact positioning, smaller visual elements, color fidelity, and nested DOM structures**47. On the Design2Code-HARD subset, GPT-4o struggled to generate **30–40% of visual elements correctly**, with errors correlating strongly with HTML complexity and **non-English content**47. Human evaluators in the benchmark rated only **45% of generated outputs as fully functional**48. Few-shot reference examples improved performance by roughly 5–10%48.  
Single-page benchmarks miss **multi-page consistency drift**, where a coding agent quietly invents a slightly different header, footer, or brand color on page two52. In the practitioner benchmark design2code-rl (50 sites of five or more pages, 100 trials), Claude Code with Opus 4.7 achieved a mean reward of **0.80** against an oracle score of **0.98**, scoring visual fidelity (70%), text accuracy (15%), semantic/accessible code quality (7.5%), and cross-page brand color consistency (7.5%)64.  
To compare the built page against the approved reference, avoid relying on a single pixel-diff score (font anti-aliasing and minor framework DOM differences trigger false failures). Combine three complementary checks: visual diff / side-by-side screenshots at matched desktop and mobile viewports (e.g., Playwright toHaveScreenshot or pixelmatch, optionally paired with multimodal judge review)46; computed token and typography assertions (verifying rendered color, background-color, font-family, font-size, and border-radius match the approved CSS custom properties); and structural/semantic parity (comparing landmark elements, heading outlines, navigation labels, and cross-page shared header/footer regions)64.

### **Checkable Rules**

* Hand over all four core artifacts together: tokens.json (2025.10), theme.css (CSS custom properties), DESIGN.md (rules \+ exclusions), and approved HTML \+ screenshots3.  
* Document exact breakpoint transitions in DESIGN.md (when nav collapses, grid column shifts, sidebar-to-drawer behavior, touch targets)3.  
* Instruct the coding agent explicitly to build shared regions (header, footer, navigation, prose shell) **once** and reuse them across pages to prevent multi-page drift64.  
* Verify rendered computed values and cross-page consistency with automated Playwright screenshots across desktop, mobile, light, and dark modes46.

## **10\. Automated Checks**

An automated QA pipeline run against rendered static sample pages—and re-run against the coding agent's rebuilt framework pages—catches regressions before humans review them42.

### **Verification Matrix for Rendered Web Pages**

| Check | Automated Method / Assertion | Key Thresholds / Specifications |
| :---- | :---- | :---- |
| **Contrast (all states, both themes)** | axe-core / Pa11y across default, light, dark, and forced component states (.is-hover, .is-focus, .is-error)46 | WCAG 2.2 SC 1.4.3 (4.5:1 normal text, 3:1 large text) & SC 1.4.11 (3:1 UI/focus contrast)8 |
| **Focus visibility & not obscured** | Playwright Tab-traversal script checking outline/computed style changes on every interactive element, bounding box vs. sticky headers/banners39 | WCAG 2.2 SC 2.4.7 (A), 2.4.11 (AA: not fully hidden), 2.4.13 (AAA target: ≥2 px perimeter, 3:1 change)22 |
| **Target size** | Playwright DOM script inspecting getBoundingClientRect() of interactive elements (excluding inline text links) | WCAG 2.2 SC 2.5.8 (AA: ≥24 × 24 CSS px or 24 px spacing to adjacent targets)38 |
| **Reflow at 320 px & horizontal overflow** | Playwright viewport set to 320 × 256 CSS px checking document.documentElement.scrollWidth \<= window.innerWidth | WCAG 2.2 SC 1.4.10 Reflow (no 2D scrolling for standard content at 320 px)39 |
| **Zoom to 200%** | Playwright rendering at 200% zoom / doubled root font-size checking overflow, clipping, and text-resize delta | WCAG 2.2 SC 1.4.4 Resize Text33 |
| **Heading order & landmarks** | axe-core rules \+ DOM tree check (\<h1\> present, no skipped levels without structural reason, \<main\>, \<nav\>, \<header\>, \<footer\>) | Structural accessibility & screen-reader navigation |
| **Line length (measure)** | Playwright computed-width / character-per-line probe on paragraph (\<p\>) nodes at 1280 px+ desktop viewport | Practitioner target: \~55–75 characters (60ch–72ch) for running prose |
| **Unused or foreign CSS values** | Stylelint custom rules forbidding raw hex/rgb literals outside theme.css, restricting animations to transform/opacity, plus PurgeCSS/Knip for dead CSS42 | Prevents agents from hallucinating off-theme hex codes or slow CSS animations |
| **Layout shift (CLS) & performance** | Lighthouse CLI / CI trace under throttled network verifying font-swap and image-dimension stability | Monitor CLS (text-heavy font swaps can add 0.05–0.15 CLS without metric overrides)10 |

### **Recommended Open-Source Tools (Versions & Licenses as of Dec 2026\)**

| Tool | Verified Release & Date | License | Primary Role |
| :---- | :---- | :---- | :---- |
| **Playwright** | v1.65.1 (also v1.64.0 observed Oct/Nov 2026\)42 | Apache-2.042 | Multi-browser rendering (Chromium, Firefox, WebKit), viewports, RTL, light/dark, focus/Tab scripts, visual screenshot regression42 |
| **axe-core** (incl. @axe-core/playwright) | **v4.14.1** (released Nov 16, 2026; v4.14.0 Oct 5, 2026\)67 | MPL-2.042 | Automated WCAG 2.2 (A/AA/AAA) DOM and color-contrast audit engine42 |
| **Pa11y / Pa11y CI** | **Pa11y v10** (Aug 28, 2026; Node ≥22, Puppeteer 25, axe-core 4.13); **Pa11y CI v5.0.0** (Oct 5, 2026\)71 | LGPL-3.0-only73 | CLI/CI multi-URL runner wrapping axe and HTML\_CodeSniffer runners71 |
| **Lighthouse** | **v13.9.0** (released Dec 17, 2026; v13.6.0 Oct 27, 2026; bulk URL CLI added in 13.6)76 | Apache-2.070 | Performance, CLS, SEO, accessibility overview, and "Agentic Browsing" signals (added v13.3.0, May 7, 2026\)77 (Note: Lighthouse CI last release v0.15.1 was June 26, 202580.) |
| **Stylelint** | **v18.2.0** (released Dec 2, 2026; v18.0.0 Nov 3, 2026\)81 | *Not verified in available release excerpts* | Static CSS linting, enforcing token usage, blocking non-composited animations, validating modern CSS rules42 |

### **What Automated Checks Cannot Find**

Automated checks are necessary gates but **never** proof of full accessibility or visual quality. They cannot reliably detect perceptual contrast over complex imagery or gradients (tools frequently flag these as "needs review" rather than pass/fail)71; the quality of copy, heading meaning, or alt text (whether alt text describes the image accurately or a link label makes sense out of context)11; real keyboard usability and cognitive flow (logical tab order, meaningful focus restoration, whether a sticky banner obscures text smoothly during real scrolling, or whether destructive warnings accurately explain consequences)14; brand distinctiveness, aesthetic harmony, and taste (an objectively passing page can still look completely generic)1; or actual screen-reader speech quality across VoiceOver, NVDA, and TalkBack, especially on multilingual or RTL pages.

### **Checkable Rules**

* Run Playwright \+ @axe-core/playwright across **Chromium, Firefox, and WebKit** in both light and dark themes and RTL mode where supported42.  
* Fail CI on missing Playwright installations rather than silently skipping accessibility tests67.  
* Gate commits with Stylelint rules blocking raw color literals outside theme files and non-composited animations (transform/opacity only)42.  
* Add explicit checks for 320 px reflow, 200% zoom, ≥24 × 24 px target sizes, sticky-header focus obstruction, and CLS10.  
* Pair every automated pass with a brief manual keyboard Tab walkthrough and visual inspection of text over photography68.

## **References**

AI Expert. (2026, October 21). *Our Google Stitch review looks at what Google describes as an "AI-native software design canvas"*. https\://www\.ai-expert.co.uk/blog/our-google-stitch-review-looks-at-what-google-describes-as-an-ai-native-software-design-canvas63  
Aurone. (2026). *Google Material Design: From 2014 to Material 3 Expressive*. https\://www\.aurone.com/en/blog/material-design-3/8  
Backlight. (n.d.). *Best design system examples*. https\://backlight.dev/mastery/best-design-system-examples18  
BFIT-Bund. (n.d.). *Einführung: Was ist neu in WCAG 2.2*. https\://handreichungen.bfit-bund.de/bfit-leitfaeden/grundlagen/wcag-was-ist-neu-version2\_2.html39  
Bundesfachstelle Barrierefreiheit / Dienstekonsolidierung Bund. (n.d.). *WCAG 2.2*. https\://www\.barrierefreiheit-dienstekonsolidierung.bund.de/Webs/PB/DE/gesetze-und-richtlinien/wcag/wcag\_2\_2/wcag-2-2-node.html38  
Carbon Design System. (n.d.). *Carbon for IBM.com website* \[GitHub repository\]. GitHub. https\://github.com/carbon-design-system/carbon-for-ibm-dotcom-website16  
Deque Systems. (2026, November 16). *axe-core releases (v4.14.1, v4.14.0)*. GitHub. https\://github.com/dequelabs/axe-core/releases69  
Design Systems Collective. (2026). *The DESIGN.md workflow: How Google Stitch and Claude Code quietly changed the design-to-code handoff*. https\://www\.designsystemscollective.com/the-design-md-workflow-how-google-stitch-claude-code-quietly-changed-the-design-to-code-handoff-c4213f97ed8f4  
Design Tokens Community Group. (2025, October 28). *Design Tokens Format Module 2025.10*. https\://www\.designtokens.org/tr/2025.10/format/54  
Design Tokens Community Group. (2025, October 28). *Design Tokens Specification reaches first stable version*. W3C. https\://www\.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/53  
Design Tokens Community Group. (2026, June 17). *Design Tokens Community Group updates*. W3C. https\://www\.w3.org/community/design-tokens/55  
DesignSystems.one. (n.d.). *Design systems directory*. https\://www\.designsystems.one/design-systems12  
Dr. Web. (n.d.). *Utopia: Fluide Typografie mit clamp() und WCAG 1.4.4*. https\://www\.drweb.de/utopia-fluide-typografie-clamp/33  
Google Material Design. (n.d.). *Material Design 3 color roles*. https\://m3.material.io/styles/color/roles7  
GoogleChrome. (2026, December 17). *Lighthouse v13.9.0 release notes* \[Mirror archive\]. SourceForge. https\://sourceforge.net/projects/lighthouse.mirror/files/v13.9.0/78  
Indika AI. (2026). *Model collapse, read carefully*. https\://indikaai.com/blog/series/model-collapse-read-carefully45  
Inspireca. (2025). *The complete UI design accessibility checklist*. https\://inspireca.design/blog/the-complete-ui-design-accessibility-checklist28  
ItSourceCode. (2026, September 25). *Tailwind CSS v4 complete guide 2026*. https\://itsourcecode.com/web-dev/tailwind-css-v4-complete-guide-2026/59  
Leonardo Color. (n.d.). *Leonardo: Generate colors based on a desired contrast ratio*. https\://leonardocolor.io/27  
LogRocket. (2026). *A dev's guide to Tailwind CSS in 2026*. https\://blog.logrocket.com/tailwind-css-guide/56  
Milkeles. (n.d.). *Brand and visual guidelines template* \[GitHub repository\]. GitHub. https\://github.com/Milkeles/software-doc-templates/blob/main/web-development/foundations/brand-and-visual-guidelines.md2  
Mironsoft. (2026, March 24). *Tailwind CSS v4: New features explained*. https\://www\.mironsoft.de/en/blog/tailwind-css-v4-new-features-explained58  
MoreMagpie. (2026). *Why AI generated websites look the same (and how to break the pattern)*. https\://moremagpie.com/blog/why-ai-generated-websites-look-the-same/1  
Never Code Alone. (2026, December 10). *Google Stitch: Vibe Design Tool 2026*. https\://nevercodealone.de/de/glossare/ki-tools-2026/google-stitch-vibe-design-tool-202660  
Nielsen Norman Group. (n.d.). *F-shaped pattern of reading on the web: Misunderstood, but still relevant (even on mobile)*. https\://www\.nngroup.com/articles/f-shaped-pattern-reading-web-content/11  
Nielsen Norman Group. (n.d.). *The fold manifesto: Why the page fold still matters*. https\://www\.nngroup.com/articles/page-fold-manifesto/37  
Pa11y. (2026, August 28). *Pa11y releases (v10)*. GitHub. https\://github.com/pa11y/pa11y/releases71  
Pa11y. (2026, October 5). *Pa11y CI changelog (v5.0.0)*. GitHub. https\://github.com/pa11y/pa11y-ci/blob/main/CHANGELOG.md72  
Pahal, G. (2026). *design2code-rl: An RL environment for rebuilding multi-page websites from screenshots*. https\://garvitpahal.com/projects/design2code-rl64  
Pegasus Design System. (2026). *Design system examples: 10 public systems worth studying in 2026*. https\://www\.pegasusdesignsystem.com/blog/design-system-examples13  
Roselli, A. (2026, April). *WCAG 3 contrast as of April 2026*. http\://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html29  
SayCraft. (2026, December 19). *Design system examples from GOV.UK, USWDS and IBM Carbon*. https\://saycraft.ai/blog/design-system-examples14  
Serendie Design System. (n.d.). *Color roles*. https\://serendie.design/en/foundations/color/role/21  
Shopify Dev Docs. (n.d.). *Reduce CLS from font swapping*. https\://shopify.dev/docs/storefronts/themes/best-practices/performance/reduce-cls-font-swapping10  
Shumailov, I., Shumaylov, Z., Zhao, Y., Papernot, N., Anderson, R., & Gal, Y. (2024). AI models collapse when trained on recursively generated data. *Nature*, *631*(8022), 755–759. https\://doi.org/10.1038/s41586-024-07566-y43  
Si, C., Zhang, Y., Yang, Z., Liu, R., & Yang, D. (2024/2025). *Design2Code: Benchmarking multimodal code generation for automated front-end engineering* (arXiv:2403.03163). https\://www\.alphaxiv.org/abs/2403.0316347  
SimpleLocalize. (n.d.). *Text expansion calculator* \[referencing W3C *Text size in translation* and IBM globalization guidelines\]. https\://simplelocalize.io/tools/text-expansion-calculator/34  
Studio Huncho. (2026). *Brand guidelines examples*. https\://studiohuncho.com/blog/brand-guidelines-examples6  
Stylelint. (2026, December 2). *Stylelint changelog (v18.2.0)*. https\://stylelint.io/changelog/81  
Tailwind Labs. (2025, January 22). *Tailwind CSS v4.0*. https\://tailwindcss.com/blog/tailwindcss-v424  
The Rundown AI. (2026). *Google Stitch tool overview*. https\://www\.therundown.ai/tools/stitch51  
UX Magazine. (n.d.). *Designing with real content*. https\://uxmag.com/articles/designing-with-real-content50  
VoltAgent. (2026). *design-md* \[GitHub repository\]. GitHub. https\://github.com/VoltAgent/design-md3  
web.dev. (n.d.). *CSS size-adjust for @font-face*. https\://web.dev/articles/css-size-adjust9  
Websky Studio. (2026). *Web fonts performance, GDPR and Google Fonts*. https\://websky-studio.pl/en/knowledge-zone/performance/web-fonts-performance-gdpr-google-fonts/35  
World Wide Web Consortium (W3C). (2024, December 12). *Web Content Accessibility Guidelines (WCAG) 2.2* \[W3C Recommendation\]. https\://www\.w3.org/TR/WCAG22/5  
World Wide Web Consortium (W3C). (n.d.). *Understanding Success Criterion 2.4.13: Focus Appearance*. https\://www\.w3.org/WAI/WCAG22/Understanding/focus-appearance.html22  
World Wide Web Consortium (W3C). (2026). *W3C Accessibility Guidelines (WCAG) 3.0* \[W3C Working Draft\]. https\://www\.w3.org/TR/wcag-3.0/31

#### **Referenzen**

> 1. Why AI Generated Websites Look the Same (And How to Break the, [https\://moremagpie.com/blog/why-ai-generated-websites-look-the-same/](https://moremagpie.com/blog/why-ai-generated-websites-look-the-same/)  
> 2. brand-and-visual-guidelines.md \- software-doc-templates \- GitHub, [https\://github.com/Milkeles/software-doc-templates/blob/main/web-development/foundations/brand-and-visual-guidelines.md](https://github.com/Milkeles/software-doc-templates/blob/main/web-development/foundations/brand-and-visual-guidelines.md)  
> 3. VoltAgent/design-md \- GitHub, [https\://github.com/VoltAgent/design-md](https://github.com/VoltAgent/design-md)  
> 4. The DESIGN.md Workflow: How Google Stitch \+ Claude Code, [https\://www\.designsystemscollective.com/the-design-md-workflow-how-google-stitch-claude-code-quietly-changed-the-design-to-code-handoff-c4213f97ed8f](https://www.designsystemscollective.com/the-design-md-workflow-how-google-stitch-claude-code-quietly-changed-the-design-to-code-handoff-c4213f97ed8f)  
> 5. Web Content Accessibility Guidelines (WCAG) 2.2 \- W3C, [https\://www\.w3.org/TR/WCAG22/](https://www.w3.org/TR/WCAG22/)  
> 6. Brand Guidelines Examples: 10 From Tech Companies (2026), [https\://studiohuncho.com/blog/brand-guidelines-examples](https://studiohuncho.com/blog/brand-guidelines-examples)  
> 7. Color roles \- Material Design 3, [https\://m3.material.io/styles/color/roles](https://m3.material.io/styles/color/roles)  
> 8. Material Design 3: Principles, Expressive and Web Use \- Aurone, [https\://www\.aurone.com/en/blog/material-design-3/](https://www.aurone.com/en/blog/material-design-3/)  
> 9. CSS size-adjust for @font-face \| Articles \- web.dev, [https\://web.dev/articles/css-size-adjust](https://web.dev/articles/css-size-adjust)  
> 10. Reduce CLS from font swapping \- Shopify Dev Docs, [https\://shopify.dev/docs/storefronts/themes/best-practices/performance/reduce-cls-font-swapping](https://shopify.dev/docs/storefronts/themes/best-practices/performance/reduce-cls-font-swapping)  
> 11. F-Shaped Pattern of Reading: Misunderstood, But Still Relevant, [https\://www\.nngroup.com/articles/f-shaped-pattern-reading-web-content/](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/)  
> 12. Design Systems Gallery & Library \| 123 Real-World Examples, [https\://www\.designsystems.one/design-systems](https://www.designsystems.one/design-systems)  
> 13. Design system examples: 10 public systems worth studying in 2026, [https\://www\.pegasusdesignsystem.com/blog/design-system-examples](https://www.pegasusdesignsystem.com/blog/design-system-examples)  
> 14. Design System Examples from GOV.UK, USWDS and IBM Carbon, [https\://saycraft.ai/blog/design-system-examples](https://saycraft.ai/blog/design-system-examples)  
> 15. What is a Design System? 10 Complete Steps Guide \- layerspilot, [https\://layerspilot.com/what-is-a-design-system-10-complete-steps-guide/](https://layerspilot.com/what-is-a-design-system-10-complete-steps-guide/)  
> 16. GitHub \- carbon-design-system/carbon-for-ibm-dotcom-website, [https\://github.com/carbon-design-system/carbon-for-ibm-dotcom-website](https://github.com/carbon-design-system/carbon-for-ibm-dotcom-website)  
> 17. Design Systems Carbon \- UX Components, [https\://www\.ux-components.com/design-systems/carbon](https://www.ux-components.com/design-systems/carbon)  
> 18. Best design system examples \| by \- Backlight.dev, [https\://backlight.dev/mastery/best-design-system-examples](https://backlight.dev/mastery/best-design-system-examples)  
> 19. How Google Designs Their UI: A Material Design Breakdown (2026), [https\://superdesign.dev/blog/material-design-system](https://superdesign.dev/blog/material-design-system)  
> 20. Switch – Material Design 3, [https\://m3.material.io/components/switch/specs](https://m3.material.io/components/switch/specs)  
> 21. Color role \| Serendie Design System, [https\://serendie.design/en/foundations/color/role/](https://serendie.design/en/foundations/color/role/)  
> 22. Understanding Success Criterion 2.4.13: Focus Appearance \| WAI, [https\://www\.w3.org/WAI/WCAG22/Understanding/focus-appearance.html](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html)  
> 23. C40 Focus Indicator: Two-Color WCAG Technique \| accessibility.chat, [https\://www\.accessibility.chat/articles/c40-the-two-color-focus-indicator-that-works-everywhere](https://www.accessibility.chat/articles/c40-the-two-color-focus-indicator-that-works-everywhere)  
> 24. Tailwind CSS v4.0, [https\://tailwindcss.com/blog/tailwindcss-v4](https://tailwindcss.com/blog/tailwindcss-v4)  
> 25. What's new in Tailwind CSS v4 \- Believemy, [https\://believemy.com/en/r/whats-new-in-tailwind-css-v4](https://believemy.com/en/r/whats-new-in-tailwind-css-v4)  
> 26. material-3-skill/skills/material-3/references/color-system.md at, [https\://github.com/hamen/material-3-skill/blob/master/skills/material-3/references/color-system.md](https://github.com/hamen/material-3-skill/blob/master/skills/material-3/references/color-system.md)  
> 27. Leonardo Color Generator, [https\://leonardocolor.io/](https://leonardocolor.io/)  
> 28. The Complete UI Design Accessibility Checklist, [https\://inspireca.design/blog/the-complete-ui-design-accessibility-checklist](https://inspireca.design/blog/the-complete-ui-design-accessibility-checklist)  
> 29. WCAG3 Contrast as of April 2026 \- Adrian Roselli, [http\://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html](http://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html)  
> 30. Hell-Dunkel-Kontrast: Definition, Beispiele, Wirkung \- Lazi Akademie, [https\://www\.lazi-akademie.de/wiki/grundlagen-gestaltung/farbpsychologie/farbkontrast-hell-dunkel/](https://www.lazi-akademie.de/wiki/grundlagen-gestaltung/farbpsychologie/farbkontrast-hell-dunkel/)  
> 31. W3C Accessibility Guidelines (WCAG) 3.0, [https\://www\.w3.org/TR/wcag-3.0/](https://www.w3.org/TR/wcag-3.0/)  
> 32. Farbkontrast: Grenzwerte, Dark Mode, Marke \- html-einfach.de, [https\://html-einfach.de/wcag-und-bfsg/farbkontraste.html](https://html-einfach.de/wcag-und-bfsg/farbkontraste.html)  
> 33. Fluide Typografie mit Utopia: barrierefrei per clamp()? \- Dr. Web, [https\://www\.drweb.de/utopia-fluide-typografie-clamp/](https://www.drweb.de/utopia-fluide-typografie-clamp/)  
> 34. Text Expansion Calculator for Translations \| SimpleLocalize, [https\://simplelocalize.io/tools/text-expansion-calculator/](https://simplelocalize.io/tools/text-expansion-calculator/)  
> 35. Web Fonts — Performance and GDPR (Local Google Fonts), [https\://websky-studio.pl/en/knowledge-zone/performance/web-fonts-performance-gdpr-google-fonts/](https://websky-studio.pl/en/knowledge-zone/performance/web-fonts-performance-gdpr-google-fonts/)  
> 36. Fixing layout shifts caused by web fonts \- Vincent Bernat, [https\://vincent.bernat.ch/en/blog/2024-cls-webfonts](https://vincent.bernat.ch/en/blog/2024-cls-webfonts)  
> 37. The Fold Manifesto: Why the Page Fold Still Matters \- NN/G, [https\://www\.nngroup.com/articles/page-fold-manifesto/](https://www.nngroup.com/articles/page-fold-manifesto/)  
> 38. WCAG 2.2: Neue Version im Dezember 2024 veröffentlicht, [https\://www\.barrierefreiheit-dienstekonsolidierung.bund.de/Webs/PB/DE/gesetze-und-richtlinien/wcag/wcag\_2\_2/wcag-2-2-node.html](https://www.barrierefreiheit-dienstekonsolidierung.bund.de/Webs/PB/DE/gesetze-und-richtlinien/wcag/wcag_2_2/wcag-2-2-node.html)  
> 39. WCAG: Neue Anforderungen der WCAG 2.2 \- BFIT Leitfäden, [https\://handreichungen.bfit-bund.de/bfit-leitfaeden/grundlagen/wcag-was-ist-neu-version2\_2.html](https://handreichungen.bfit-bund.de/bfit-leitfaeden/grundlagen/wcag-was-ist-neu-version2_2.html)  
> 40. Die WCAG 2.2 kommen: Neuerungen & Änderungen, [https\://barrierefreies.design/blog/die-wcag-2-2-kommen-neuerungen-und-aenderungen](https://barrierefreies.design/blog/die-wcag-2-2-kommen-neuerungen-und-aenderungen)  
> 41. C40: Creating a two-color focus indicator to ensure sufficient, [https\://w3c.github.io/wcag/techniques/css/C40](https://w3c.github.io/wcag/techniques/css/C40)  
> 42. GitHub \- AlexandrosLiaskos/lynkeus: Web platform for the analysis, [https\://github.com/AlexandrosLiaskos/lynkeus](https://github.com/AlexandrosLiaskos/lynkeus)  
> 43. AI models collapse when trained on recursively generated data, [https\://pubmed.ncbi.nlm.nih.gov/39048682/](https://pubmed.ncbi.nlm.nih.gov/39048682/)  
> 44. (PDF) AI models collapse when trained on recursively generated data, [https\://www\.researchgate.net/publication/382526401\_AI\_models\_collapse\_when\_trained\_on\_recursively\_generated\_data](https://www.researchgate.net/publication/382526401_AI_models_collapse_when_trained_on_recursively_generated_data)  
> 45. Model Collapse, Read Carefully \| The Data Layer of AI, [https\://indikaai.com/blog/series/model-collapse-read-carefully](https://indikaai.com/blog/series/model-collapse-read-carefully)  
> 46. The AI-Era Production Engineering & CI/CD Master Guide, [https\://www\.smallbusinessesmarketing.com/the-ai-era-production-engineering-ci-cd-master-guide/](https://www.smallbusinessesmarketing.com/the-ai-era-production-engineering-ci-cd-master-guide/)  
> 47. Design2Code: Benchmarking Multimodal Code Generation for, [https\://www\.alphaxiv.org/abs/2403.03163](https://www.alphaxiv.org/abs/2403.03163)  
> 48. Design2Code: Evaluating Multimodal LLMs for Screenshot-to-Code, [https\://www\.reddit.com/r/neuralnetworks/comments/1gx897w/design2code\_evaluating\_multimodal\_llms\_for/](https://www.reddit.com/r/neuralnetworks/comments/1gx897w/design2code_evaluating_multimodal_llms_for/)  
> 49. Design2Code Benchmark: UI-to-Code Evaluation \- Emergent Mind, [https\://www\.emergentmind.com/topics/design2code-benchmark](https://www.emergentmind.com/topics/design2code-benchmark)  
> 50. Designing with Real Content \- UX Magazine, [https\://uxmag.com/articles/designing-with-real-content](https://uxmag.com/articles/designing-with-real-content)  
> 51. Google Stitch: AI UI Design, Features & Limits, [https\://www\.therundown.ai/tools/stitch](https://www.therundown.ai/tools/stitch)  
> 52. Google Stitch Tutorial 2026: The Tool That Made Figma's Stock Drop, [https\://medium.com/@0xmega/google-stitch-tutorial-2026-the-tool-that-made-figmas-stock-drop-10-in-a-day-7a051b77a591](https://medium.com/@0xmega/google-stitch-tutorial-2026-the-tool-that-made-figmas-stock-drop-10-in-a-day-7a051b77a591)  
> 53. Design Tokens specification reaches first stable version \- W3C, [https\://www\.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)  
> 54. Design Tokens Format Module 2025.10, [https\://www\.designtokens.org/tr/2025.10/format/](https://www.designtokens.org/tr/2025.10/format/)  
> 55. Design Tokens Community Group \- W3C, [https\://www\.w3.org/community/design-tokens/](https://www.w3.org/community/design-tokens/)  
> 56. A dev's guide to Tailwind CSS in 2026 \- LogRocket Blog, [https\://blog.logrocket.com/tailwind-css-guide/](https://blog.logrocket.com/tailwind-css-guide/)  
> 57. Tailwind CSS v4: Oxide engine, CSS-first and no more ... \- SEM Devs, [https\://www\.sem-devs.com/de/blog/post/tailwind-css-v4-oxide-css-first](https://www.sem-devs.com/de/blog/post/tailwind-css-v4-oxide-css-first)  
> 58. Tailwind CSS v4: All New Features Explained, CSS-First, Oxide, [https\://www\.mironsoft.de/en/blog/tailwind-css-v4-new-features-explained](https://www.mironsoft.de/en/blog/tailwind-css-v4-new-features-explained)  
> 59. Tailwind CSS v4 Complete Guide 2026 (What's New), [https\://itsourcecode.com/web-dev/tailwind-css-v4-complete-guide-2026/](https://itsourcecode.com/web-dev/tailwind-css-v4-complete-guide-2026/)  
> 60. Google Stitch 2027, Vibe Design mit KI für UI Entwürfe, [https\://nevercodealone.de/de/glossare/ki-tools-2026/google-stitch-vibe-design-tool-2026](https://nevercodealone.de/de/glossare/ki-tools-2026/google-stitch-vibe-design-tool-2026)  
> 61. GitHub \- VoltAgent/awesome-design-md: A collection of DESIGN.md, [https\://github.com/voltagent/awesome-design-md](https://github.com/voltagent/awesome-design-md)  
> 62. awesome-design-md \- Gitee, [https\://gitee.com/Crazycw/awesome-design-md?skip\_mobile=true](https://gitee.com/Crazycw/awesome-design-md?skip_mobile=true)  
> 63. Our Google Stitch review looks at what Google describes as an “AI, [https\://www\.ai-expert.co.uk/blog/our-google-stitch-review-looks-at-what-google-describes-as-an-ai-native-software-design-canvas](https://www.ai-expert.co.uk/blog/our-google-stitch-review-looks-at-what-google-describes-as-an-ai-native-software-design-canvas)  
> 64. design2code-rl \| Projects \- Garvit Pahal, [https\://garvitpahal.com/projects/design2code-rl](https://garvitpahal.com/projects/design2code-rl)  
> 65. A Project-Level Benchmark for Multi-Screen Mobile App Generation, [https\://arxiv.org/html/2607.28645v2](https://arxiv.org/html/2607.28645v2)  
> 66. mcp-web-validator \- mcpchannel.ai, [https\://www\.mcpchannel.ai/discover/mcp-web-validator](https://www.mcpchannel.ai/discover/mcp-web-validator)  
> 67. admin-lte \- Yarn Classic, [https\://classic.yarnpkg.com/en/package/admin-lte](https://classic.yarnpkg.com/en/package/admin-lte)  
> 68. WCAG 2.2: die 9 neuen Kriterien und was rechtlich gilt \- Autemos, [https\://www\.autemos.com/blogs/wcag-2-2](https://www.autemos.com/blogs/wcag-2-2)  
> 69. Releases · dequelabs/axe-core \- GitHub, [https\://github.com/dequelabs/axe-core/releases](https://github.com/dequelabs/axe-core/releases)  
> 70. Axe-core vs Pa11y vs Lighthouse: Which Tool Wins in 2026, [https\://websiteaccessibilitychecker.net/blog/axe-core-vs-pa11y-vs-lighthouse](https://websiteaccessibilitychecker.net/blog/axe-core-vs-pa11y-vs-lighthouse)  
> 71. Releases · pa11y/pa11y \- GitHub, [https\://github.com/pa11y/pa11y/releases](https://github.com/pa11y/pa11y/releases)  
> 72. pa11y-ci/CHANGELOG.md at main \- GitHub, [https\://github.com/pa11y/pa11y-ci/blob/main/CHANGELOG.md](https://github.com/pa11y/pa11y-ci/blob/main/CHANGELOG.md)  
> 73. Pa11y is your automated accessibility testing pal \- GitHub, [https\://github.com/pa11y/pa11y](https://github.com/pa11y/pa11y)  
> 74. Pa11y CI is a CI-centric accessibility test runner, built using ... \- GitHub, [https\://github.com/pa11y/pa11y-ci](https://github.com/pa11y/pa11y-ci)  
> 75. Pa11y, [https\://pa11y.org/](https://pa11y.org/)  
> 76. Lighthouse \- Browse Files at SourceForge.net, [https\://sourceforge.net/projects/lighthouse.mirror/files/](https://sourceforge.net/projects/lighthouse.mirror/files/)  
> 77. lighthouse \- Yarn Classic, [https\://classic.yarnpkg.com/en/package/lighthouse](https://classic.yarnpkg.com/en/package/lighthouse)  
> 78. Lighthouse \- Browse /v13.9.0 at SourceForge.net, [https\://sourceforge.net/projects/lighthouse.mirror/files/v13.9.0/](https://sourceforge.net/projects/lighthouse.mirror/files/v13.9.0/)  
> 79. WebMCP: the web is getting an API for agents \- Pattern, [https\://www\.pattern.co.nz/insight/webmcp-the-web-is-getting-an-api-for-agents/](https://www.pattern.co.nz/insight/webmcp-the-web-is-getting-an-api-for-agents/)  
> 80. dev-quality-gates/research/cross-cutting.md at main \- GitHub, [https\://github.com/mokevnin/dev-quality-gates/blob/main/research/cross-cutting.md](https://github.com/mokevnin/dev-quality-gates/blob/main/research/cross-cutting.md)  
> 81. Changelog \| Stylelint, [https\://stylelint.io/changelog/](https://stylelint.io/changelog/)  
> 82. AI models collapse when trained on recursively generated data., [https\://www\.repository.cam.ac.uk/items/3950b53a-fce7-4ff5-b199-c55ae520a8b6](https://www.repository.cam.ac.uk/items/3950b53a-fce7-4ff5-b199-c55ae520a8b6)  
> 83. Design2Code: Multimodal Web Code Generation \- Emergent Mind, [https\://www\.emergentmind.com/papers/2403.03163](https://www.emergentmind.com/papers/2403.03163)