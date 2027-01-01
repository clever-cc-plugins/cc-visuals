Research Report: From Brand Identity to Accessible, Distinctive Websites
Design systems, responsive themes, AI-generated prototypes, and framework-independent implementation

Research reference date: 27 December 2026
Primary audience: Developers of an AI-assisted design-system creation tool
Website scope: Content-heavy websites, including home pages, product and project pages, personal websites, company websites, articles, and documentation
Excluded: Complex web applications, e-commerce checkout flows, and application-specific interaction systems

Executive summary

The central recommendation is to treat website design as a constrained system of decisions, not a collection of attractive pages.

For your proposed assistant, three distinctions are especially important:

Brand identity is not the same as a website theme. A theme expresses reusable visual values. Brand identity also requires rules for composition, imagery, typography, recognizable visual devices, and communication.
A design system is not complete merely because it contains tokens. It must explain how values are combined, which combinations are prohibited, and how components behave across different contexts.
A visually convincing prototype is not sufficient evidence of implementation quality. Responsive behavior, accessibility, localization, interaction states, and fidelity must be verified separately.

A practical architecture is:

Layer Purpose Principal output
Brand identity Define what makes the brand recognizable Brand profile and visual principles
Design foundations Define reusable design decisions Semantic tokens for light and dark
Composition rules Define how visual elements work together Written design rules
Component contracts Define appearance and behavior Component specifications and states
Reference implementation Demonstrate the intended result Approved HTML/CSS pages
Implementation contract Preserve decisions across frameworks Agent instructions and acceptance tests
Quality assurance Detect accessibility and fidelity failures Automated and manual test results

The strongest design-system examples, including IBM Carbon, Adobe Spectrum, Material Design 3, and the U.S. Web Design System, distinguish reusable foundations from the components that consume them. They also demonstrate why semantic roles are more useful than raw color or spacing values.

Evidence classification

Throughout this report:

[S] Specification: Normative technical requirements or published standards.
[G] Official guidance: Documentation from standards bodies, design-system maintainers, or platform developers.
[R] Research: Empirical findings or established research methods.
[P] Practitioner judgment: Reasonable design recommendations without a universally demonstrated optimal solution.
[U] Unverified: Claims or details that could not be established sufficiently.

Numeric design recommendations are defaults for your assistant, not universal accessibility requirements, unless explicitly identified as such.

1. From Brand to Website
   1.1 Brand consistency does not require visual uniformity

An organization should remain recognizable across print, social media, presentations, and websites without forcing every medium into the same composition.

The distinction is between identity invariants and medium-dependent adaptations.

Brand element Preserve across media Adapt for websites
Logo Geometry, identity, approved variants Responsive sizing, contrast variants, SVG
Typography Typeface personality and hierarchy principles Responsive sizes, line lengths, loading
Colors Recognizable relationships and hierarchy Accessible foreground/background pairs
Signature shapes Characteristic geometry and visual meaning Responsive cropping and positioning
Imagery Subject matter, photographic treatment, art direction Responsive formats, crops, alt text
Icons Visual grammar and metaphor conventions Legibility, interaction semantics, sizing
Layout Compositional personality Reflow, reading order, flexible containers
Motion Brand character, if established Reduced-motion alternatives
Voice Vocabulary, tone, message hierarchy Navigation labels, scanning, localization

Important: A brand color may remain visually prominent without being suitable for body text or links.

For example, a vivid yellow can remain the dominant brand accent while a darker related color is used for links on white backgrounds.

This is not brand inconsistency. It is an appropriate adaptation to the medium.

1.2 Five public systems worth studying

The following examples are particularly useful because they connect recognizable identity with digital implementation.

1. IBM Design Language and Carbon

Sources: https://www.ibm.com/design/language/ and Carbon Design System.

IBM documents its visual identity through typography, color, a 2× grid, iconography, illustration, photography, and motion.

Carbon translates the IBM Design Language into digital tokens, components, and patterns. IBM also distinguishes productive interface typography from more expressive editorial and marketing typography.

This distinction is directly relevant to your product: a documentation page and a marketing landing page can share an identity without sharing identical heading treatments.

Transferable lessons:

Establish a recognizable typographic and geometric language.
Allow expressive typography where editorial content benefits from it.
Use restrained, functional typography for dense information.
Preserve the grid's underlying logic while changing compositions.

Risk to avoid: Copying IBM's grid or Plex typography as a universal design solution rather than learning how those choices express IBM's particular identity.

2. GOV.UK Brand Guidelines and Design System

Sources: GOV.UK Brand Guidelines and GOV.UK Design System.

The refreshed GOV.UK brand guidelines cover the logo system, typography, color, illustrations, icons, and a characteristic graphic device based on the dot.

The guidelines explicitly address using the brand across different channels and contexts. The digital design system supplies components, patterns, and functional color roles.

The brand refresh began in June 2025. The design-system website listed GOV.UK Frontend 6.6.0 in October 2026.

Transferable lessons:

Separate brand colors from functional colors.
Treat accessibility as part of identity implementation.
Define rules for a signature graphic device.
Keep navigation and content structures predictable.

GOV.UK's functional colors explicitly distinguish text, links, visited links, focus, errors, success, borders, and surfaces.

Important qualification: GOV.UK's distinctive identity assets should not be reused for unrelated brands. Its service manual explicitly warns against implying government affiliation.

3. Atlassian Design System

Source: Atlassian Design System.

Atlassian documents color, typography, spacing, grids, iconography, illustration, logos, elevation, borders, and radius as foundations.

Its system emphasizes tokens as a shared source of design decisions. It also includes accessibility guidance and component-level specifications.

Transferable lessons:

Make the intended purpose of each token explicit.
Preserve consistent interaction patterns.
Separate decorative identity from interface semantics.
Include written component guidance alongside values.

Limitation: Atlassian's system primarily serves application interfaces. Its components should not be treated as the ideal inventory for a content website.

4. Adobe Spectrum

Sources: Spectrum color system and Spectrum Design Data.

Spectrum distinguishes raw palette values, semantic colors, and component-oriented aliases.

Its color system uses contrast relationships and the Leonardo color-generation approach to produce scalable palettes. Adobe explicitly notes that brand colors and usable interface colors can differ.

Transferable lessons:

Generate usable color roles from brand inputs.
Preserve accessible relationships rather than fixed color values.
Define states such as default, hover, pressed, and focus.
Treat light and dark as different assignments of the same semantic roles.

Limitation: Spectrum's full token inventory is unnecessarily large for a small editorial website.

5. U.S. Web Design System

Source: https://designsystem.digital.gov/.

USWDS distinguishes system palettes from smaller project-specific sets of semantic colors.

Its typography guidance also specifies readable body sizes and line-length recommendations.

USWDS recommends body text of at least an effective 16 px and identifies approximately 66 characters per line as a useful target for long-form reading.

Transferable lessons:

Use a constrained token vocabulary.
Allow projects to express individual identity within shared accessibility rules.
Document typography and layout separately from component styling.
Treat readability as a design-system responsibility.
Comparative assessment
System Strongest contribution to your assistant
IBM Translation of a recognizable visual language into digital foundations
GOV.UK Brand consistency across channels and accessible functional styling
Atlassian Explicit semantic tokens and component contracts
Adobe Spectrum Contrast-driven color systems and theme variants
USWDS Constrained foundations and readable content presentation

Finding: These systems support a common architecture, but not one universal aesthetic.

They demonstrate the usefulness of semantic tokens and documented rules. They do not establish that any particular visual style is optimal for all brands.

1.3 Preventing generic brand translation

A brand profile should record at least five distinguishing decisions:

Primary recognition cue: What makes the brand recognizable without its logo?
Typographic character: What is distinctive about the typography?
Color distribution: Where should brand colors dominate, and where should they be restrained?
Compositional signature: What recurring layout or geometric principle distinguishes the brand?
Imagery direction: What kinds of images belong to the brand?

For example:

Brand color is used primarily in large editorial accents and section markers, not as a background for every card.

This rule is more useful than:

Use the brand color consistently.

The former controls actual composition.

Checkable rules
Define at least three identity invariants.
Define medium-specific adaptations.
Specify color proportions or usage priorities.
Define imagery and icon rules.
Document at least two prohibited generic treatments. 2. The Smallest Complete Web Theme
2.1 Separate primitives from semantic roles

A small content website needs fewer tokens than an application design system.

However, it still needs enough roles to avoid arbitrary styling.

Use two levels:

Primitive tokens

--palette-blue-600: #2457a7;
--palette-gray-100: #f4f5f6;
--space-4: 1rem;

Semantic tokens

--color-link: var(--palette-blue-600);
--color-surface: var(--palette-gray-100);
--space-section: 4rem;

The distinction matters because components should depend on meaning, not palette position.

Material Design 3 uses paired roles such as primary and on-primary. Spectrum uses semantic and UI aliases. GOV.UK uses functional colors for text, links, focus, and errors.

2.2 Recommended minimum color vocabulary
Category Recommended role
Page --color-bg
Raised or differentiated surface --color-surface
Strong text --color-text
Secondary text --color-text-muted
Borders --color-border
Standard link --color-link
Hovered link --color-link-hover
Visited link --color-link-visited
Brand accent --color-accent
Text on accent --color-on-accent
Focus indicator --color-focus
Error --color-error
Success --color-success
Warning --color-warning
Code background --color-code-bg
Code text --color-code-text

This is a recommended core, not a standardized naming scheme.

Add --color-surface-alt if the design needs alternating section backgrounds.

Add --color-info only if informational status messages exist.

For a minimal site, error, success, and warning roles can remain defined but unused until a component requires them.

2.3 Comparison of naming conventions
Concept Material Design 3 GOV.UK Adobe Spectrum Proposed neutral name
Main background surface body-background background-base-color bg
Main text on-surface text Content-color aliases text
Secondary text on-surface-variant secondary-text Semantic content aliases text-muted
Brand emphasis primary brand accent-\* accent
Text on emphasis on-primary Contextual pairing Paired content alias on-accent
Border outline border Border aliases border
Error error error Negative semantic roles error
Focus Component/state treatment focus Key-focus aliases focus

Sources: Material Design 3, GOV.UK, and Spectrum.

Nearly universal concepts:

Background or surface
Foreground text
Emphasis or primary color
Borders or outlines
Typography
Spacing
Interactive states

Common but not universal as explicit global tokens:

Visited links
Focus colors
Code surfaces
Status colors
Elevation and shadows

The exact names are not standardized across systems.

2.4 Typography roles

A content website usually needs:

Role Purpose
font-body Paragraphs and general interface text
font-heading Headings and display text
font-code Inline and block code
text-body Main reading size
text-small Captions and metadata
text-lead Introductions
text-h1 Main page heading
text-h2 Section heading
text-h3 Subsection heading

H4–H6 can derive from existing sizes unless the content structure requires additional styles.

Semantic heading levels must remain independent of visual sizes.

2.5 Spacing, radius, shadows, and motion

A reasonable starting scale:

Token Initial value
space-1 4 px
space-2 8 px
space-3 12 px
space-4 16 px
space-6 24 px
space-8 32 px
space-12 48 px
space-16 64 px
space-24 96 px

These are conventional defaults, not scientifically established optimum values.

A small website can often use:

Three corner treatments: none, small, large.
Two shadow treatments: none, elevated.
Two motion durations: short and standard.
One easing curve.

Shadows and animation can be omitted entirely when they do not contribute to the intended identity or usability.

2.6 What can safely be omitted?

For the initial theme:

Complex elevation hierarchies.
Dozens of neutral palette steps.
Multiple accent families.
Data-visualization palettes.
Extensive animation scales.
Application-specific state layers.
Component-specific tokens for components that do not exist.

Do not omit focus, link, foreground/background, or responsive typography rules merely to reduce the token count.

Checkable rules
Components use semantic tokens.
Every foreground role has a valid background pairing.
Light and dark expose identical semantic names.
No unnecessary token families are generated.
Every defined token has a documented purpose. 3. Light and Dark
3.1 Dark mode is not color inversion

A dark theme should preserve:

Semantic hierarchy.
Brand recognition.
Readability.
Relative emphasis.
Component relationships.

It should not preserve every light-theme RGB value.

A successful dark theme often uses dark neutral surfaces, light text, and adjusted accent colors.

Material Design 3 explicitly uses different tonal assignments for light and dark themes. Adobe Spectrum uses contrast-driven color relationships rather than simple inversion.

3.2 Three color-generation approaches
Approach A: OKLCH lightness adjustments

OKLCH represents color through perceptual lightness, chroma, and hue.

A practical process:

Convert the brand color to OKLCH.
Preserve its approximate hue.
Generate lighter and darker variants.
Reduce chroma when colors become visually aggressive or leave the display gamut.
Test the resulting colors against their intended backgrounds.
Adjust until the required contrast is achieved.

Advantages

Useful perceptual control.
Good starting point for tonal families.
Supports modern CSS color workflows.

Limitations

Equal lightness steps do not guarantee equal contrast.
Hue and chroma can affect perceived brightness.
Colors may fall outside the supported display gamut.
Different color pairs may need different adjustments.
Approach B: Tonal palettes

Material Design 3 uses tonal palettes and assigns different tones to semantic roles.

For example, its baseline mappings include a darker primary tone for light themes and a lighter primary tone for dark themes.

Advantages

Systematic theme generation.
Consistent role relationships.
Easier automated palette exploration.

Limitations

Can reduce brand-specific color character.
May create colors that are technically usable but aesthetically undesirable.
Requires manual evaluation of the final composition.
Approach C: Contrast-driven scales

Adobe's Leonardo approach generates color relationships using target contrast ratios.

A practical algorithm is:

Fix the background color.
Generate candidate foreground colors.
Calculate contrast.
Reject candidates below the threshold.
Prefer the passing candidate closest to the intended brand hue and chroma.
Review perceptual appearance manually.

For your assistant, this is preferable to simply selecting the nearest preset shade.

3.3 Creating text-safe brand colors

Suppose a brand uses bright yellow.

That yellow may work well as:

A decorative accent.
A large section background.
A highlighted shape.
A button background with dark text.

It may fail as:

A link on white.
Small text.
A thin icon.
A subtle border.

The correct solution is to define distinct roles:

--color-brand: /_ original brand yellow _/;
--color-link: /_ darker, contrast-safe related color _/;
--color-on-accent: /_ tested foreground _/;

The assistant should explain the distinction to the user:

Your original brand color is preserved for visual emphasis. A darker related color is used for links because the original does not provide sufficient contrast against the page background.

This is better than silently replacing the brand color.

3.4 WCAG 2.2 requirements

WCAG 2.2 became a W3C Recommendation on 5 October 2023.

Relevant Level AA requirements include:

Requirement Threshold or rule
Normal text contrast At least 4.5:1
Large text contrast At least 3:1
Non-text interface contrast At least 3:1 where applicable
Text resizing Up to 200% without loss of content/functionality
Reflow Generally 320 CSS px wide without two-dimensional scrolling
Focus visibility Keyboard focus must be visible
Focus obstruction Focused elements must not be entirely obscured
Target size Generally at least 24 × 24 CSS px, subject to exceptions

Large text means at least 18 pt regular or 14 pt bold, approximately 24 CSS px and 18.67 CSS px respectively under standard CSS conversions.

WCAG 2.2 also includes Focus Appearance at Level AAA, requiring an indicator area comparable to a 2 CSS px perimeter and a 3:1 change-of-state contrast. This is not an AA requirement.

Important: A 44 × 44 CSS px target is a useful generous design default, but it is not the general WCAG 2.2 AA minimum.

3.5 APCA and WCAG 3 status

As of December 2026:

WCAG 2.2 remains the published W3C Recommendation.
WCAG 3 remains a Working Draft.
A WCAG 3 draft was published on 10 September 2026.
The future WCAG 3 contrast method is not finalized.
APCA must not be presented as a current WCAG 2.2 conformance method.

The W3C explicitly recommends meeting WCAG 2.2 while WCAG 3 continues development.

Recommendation: Use WCAG 2.2 contrast calculations as the compliance gate. APCA may be an additional experimental readability signal, but must not override WCAG failures.

3.6 Logos, images, and elevation

Logos

Prefer approved light and dark variants.
Do not recolor protected logo artwork automatically.
Preserve clear space and proportions.
Check visibility against actual backgrounds.

Images

Avoid global inversion.
Evaluate dark-theme surroundings separately.
Use theme-specific assets only when justified.
Ensure diagrams and screenshots remain readable.

Shadows

Dark surfaces often require borders or tonal separation rather than stronger black shadows.

Elevation

Represent elevation through a combination of:

Surface tone.
Border.
Shadow, where useful.
Spatial separation.
3.7 When one theme is better

A single theme can be appropriate when:

The site is primarily editorial.
Brand photography depends on a specific visual environment.
The organization has only one approved visual mode.
Maintaining two accessible modes would introduce disproportionate complexity.
The user has explicitly chosen a single-theme experience.

Dark mode is not a WCAG 2.2 requirement.

However, if the assistant generates both modes, both must be tested and approved.

Checkable rules
No automatic RGB inversion.
Every color pair passes its applicable WCAG threshold.
Original brand colors remain distinguishable from accessible functional variants.
Logos and imagery are reviewed in each mode.
Dark mode is optional, not assumed. 4. Type and Spacing Across Screen Sizes
4.1 Recommended starting typography

For content-heavy websites, a practical initial scale is:

Role Phone Desktop
Body 16–18 px 17–20 px
Small text 14–16 px 14–16 px
Lead 19–22 px 21–26 px
H1 32–40 px 48–72 px
H2 26–32 px 34–48 px
H3 21–26 px 26–34 px

These are practitioner defaults.

They should be adjusted for:

Typeface metrics.
Content density.
Script.
Language.
Brand character.
Intended reading distance.

USWDS recommends at least 16 px effective body text and approximately 66 characters per line as a useful long-form target.

4.2 Fluid versus stepped sizing

Stepped sizing changes values at breakpoints.

Advantages:

Predictable.
Easy to review.
Suitable for compact design systems.

Disadvantages:

Can produce abrupt changes.
Requires breakpoint decisions.

Fluid sizing uses expressions such as clamp().

Example:

font-size: clamp(2rem, 1.4rem + 2vw, 4rem);

Advantages:

Smooth scaling.
Fewer abrupt transitions.
Useful for expressive headings.

Disadvantages:

Can interact poorly with zoom if the viewport-dependent portion dominates.
Requires careful minimum and maximum values.
Can create undesirable intermediate sizes.

Recommendation: Use fluid typography selectively for major headings and section spacing. Keep body text relatively stable.

4.3 Line length and line height

Recommended initial values:

Element Recommendation
Long-form text Approximately 45–75 characters per line
Preferred starting target Around 60–70 characters
Body line height Approximately 1.45–1.7
Large headings Approximately 1.05–1.25
Short labels Approximately 1.2–1.5

USWDS allows a broader 45–90-character range and identifies 66 characters as a useful target.

The exact ideal depends on font, language, line height, and reading context.

A useful CSS pattern is:

.prose {
max-inline-size: 68ch;
line-height: 1.6;
}

The ch unit is an approximation, not a guaranteed character count.

4.4 Vertical rhythm

A content website should distinguish:

Spacing within a paragraph.
Spacing between paragraphs.
Spacing before and after headings.
Spacing between content blocks.
Spacing between major sections.

A useful principle is:

The distance between unrelated sections should generally exceed the distance between related elements.

Do not enforce a rigid baseline grid at the expense of multilingual wrapping or user font preferences.

4.5 Containers and grids

Recommended starting widths:

Container Typical maximum
Article text 640–760 px
Standard content 960–1200 px
Wide editorial layout 1200–1440 px

These are design defaults, not accessibility standards.

Use:

One-column reading layouts on narrow screens.
Two-column layouts where content relationships justify them.
Three-column grids only when cards remain readable.
Flexible gutters using clamp() or equivalent CSS.

Avoid treating desktop grid columns as fixed requirements on mobile.

4.6 Zoom and user font settings

Responsive testing must include:

Browser zoom.
Increased default font size.
Text-only resizing where supported.
Narrow viewport widths.
Long translated content.

A site that works at 320 px under normal settings may still fail when users enlarge text.

Use relative units for typography and spacing where appropriate.

Avoid fixed-height text containers.

4.7 Multilingual and RTL requirements

Your assistant should test actual language characteristics.

German: Long compounds and expanded navigation labels.

French and Spanish: Different text lengths and punctuation conventions.

Arabic and Hebrew: Right-to-left layout and mixed-direction content.

Chinese, Japanese, Korean: Different line-breaking and glyph metrics.

Indic scripts: Font shaping, vertical metrics, and combining marks.

Recommended CSS techniques:

.content {
overflow-wrap: break-word;
}

.article {
hyphens: auto;
}

.card {
min-inline-size: 0;
}

Use lang attributes for language-sensitive behavior.

Use logical CSS properties such as margin-inline-start rather than assuming left-to-right layouts.

Do not automatically reverse every visual element in RTL. Logos, charts, and directional symbols require individual decisions.

4.8 Web font selection and loading

Google's web.dev guidance recommends WOFF2, font subsetting, fewer font resources, and careful font-loading strategies.

For a small website, start with:

One primary family.
Optionally one display family.
One monospace fallback stack.
Variable font files where appropriate.
Only necessary language subsets.

A practical initial budget is one or two primary font files, plus required subsets. This is a performance target, not a universal rule.

Use font-display deliberately.

Fallback metrics can be adjusted with:

size-adjust
ascent-override
descent-override
line-gap-override

These help reduce layout shifts when fonts load.

Licensing: Verify that the font license permits web embedding, self-hosting, modification, and redistribution where relevant. A font being available for desktop use does not automatically establish web-hosting rights.

Checkable rules
Body text starts at an effective 16 px or larger.
Long-form text has a controlled measure.
Layout survives 200% text enlargement.
No fixed-height text clipping.
Test at least one long-text language and RTL where supported.
Every font has documented licensing and fallback behavior. 5. Page Structure
5.1 What the evidence actually supports

Research supports clear communication, recognizable navigation, meaningful headings, and visible paths to relevant content.

It does not establish one universally optimal sequence of homepage sections.

Nielsen Norman Group's 2024 homepage guidance identifies five principles:

Make the homepage easy to access.
Explain who the organization is and what it does.
Reveal content through examples.
Provide useful actions and navigation.
Keep the page simple.

These are research-informed guidelines, not a mandatory page template.

Information-scent research provides another important principle: users choose links based on whether their wording and context suggest that the destination will answer their question.

5.2 Home page for a small product family

**Recommended structure **

Navigation and identity.
Clear statement of the product family's purpose.
Overview of the products and their differences.
Important benefits or use cases.
Evidence, examples, or demonstrations.
Product-specific navigation.
Supporting resources.
Primary next action.
Footer.

The most important design problem is helping visitors understand the relationship between products.

A page should answer:

What is this family of products?
Which product is relevant to me?
How do the products differ?
Where can I learn more?

Avoid presenting products as visually identical cards when their importance or intended audiences differ.

A comparison section may communicate the differences better than a decorative card grid.

Evidence qualification: Baymard's research demonstrates the importance of discoverable categories and understandable navigation, but its primary evidence concerns e-commerce. Its detailed conversion findings should not be transferred directly to non-commerce product websites.

5.3 Home page for a personal brand

**Recommended structure **

Identity and professional positioning.
Clear statement of expertise or contribution.
Selected work, publications, or projects.
Evidence of experience.
Areas of expertise.
Personal perspective or approach.
Contact or collaboration opportunity.
Footer.

The central design question is whether the person is primarily:

A professional offering services.
A creator publishing work.
A researcher or expert sharing knowledge.
A professional maintaining an online identity.

These purposes produce different homepage priorities.

A writer's website may appropriately lead with articles. A consultant's website may lead with services and outcomes.

Neither requires a conventional marketing hero.

5.4 Home page for a company

**Recommended structure **

Organization identity and navigation.
Concise explanation of what the company does.
Principal offerings.
Relevant customer problems or applications.
Evidence of capability.
Selected projects or case studies.
Company information.
Contact or next action.
Footer.

The most common structural mistake is making the homepage primarily about the organization's self-description rather than visitors' information needs.

For example:

We are a dynamic, innovative company committed to excellence.

communicates less than:

We develop software testing solutions for medical-device manufacturers.

The second statement provides clearer information scent.

5.5 Content pages

Articles, documentation, and project pages should use structures appropriate to their content.

Article
Title.
Optional summary.
Author and publication metadata.
Main content.
Headings and supporting media.
References or further reading.
Related content.
Footer.
Documentation
Product or documentation navigation.
Page title.
Short explanation of purpose.
Prerequisites, where relevant.
Main instructions or reference content.
Examples.
Related topics.
Feedback or correction mechanism, if supported.
Project page
Project identity.
Problem or objective.
Context and constraints.
Approach.
Selected evidence or outputs.
Results.
Related projects or next action.

Nielsen Norman Group's eye-tracking research supports scannable headings and clear content organization. Its published research synthesis draws on three large-scale eye-tracking studies involving more than 500 participants and over 750 hours of testing.

5.6 The first screen

The first viewport should usually communicate:

Where the visitor is.
What the page concerns.
Why it may be relevant.
What the visitor can do next.

It does not need to contain:

Every benefit.
Multiple CTAs.
Social proof.
A large illustration.
A centered heading.
A decorative badge.

Those are conventions, not requirements.

The first screen must also work at different viewport heights.

Do not design exclusively for a 1440 × 900 desktop screenshot.

5.7 Navigation, calls to action, and proof

Navigation

Use recognizable labels based on actual content categories.

Calls to action

Choose actions according to user intent.

For an informational website, the primary action may be:

Read documentation.
Explore projects.
Compare products.
Contact the organization.
Download a resource.

Not every page needs a large button.

Proof

Use evidence appropriate to the claim:

Real project examples.
Published research.
Product demonstrations.
Case studies.
Verifiable credentials.
Customer testimonials with permission.

Do not fabricate testimonials, customer logos, or performance statistics.

5.8 Section variation without fragmentation

A website can vary:

Background treatment.
Image placement.
Text alignment.
Section density.
Column structure.
Heading scale.

But should preserve:

Typography families.
Color roles.
Container logic.
Spacing relationships.
Image treatment.
Component behavior.

**Recommended constraint ** Each major section should introduce no more than one or two substantial compositional changes unless a stronger contrast is intentional.

This is a design-review heuristic, not a measured optimum.

Checkable rules
The homepage identifies the subject and purpose.
Navigation labels describe destinations.
Every section has a distinct information purpose.
Proof is genuine and attributable.
Content pages support scanning and sustained reading.
Section variation preserves shared design foundations. 6. Components and States
6.1 Minimum component inventory

A content website does not need an extensive application component library.

It does need reusable solutions for its recurring content and navigation patterns.

Component Essential? Important variants
Site header Yes Desktop, mobile
Navigation links Yes Default, hover, focus, current
Footer Yes Standard
Headings Yes H1–H6 semantics
Paragraphs Yes Standard, lead
Text links Yes Default, hover, focus, visited
Buttons or action links Usually Primary, secondary
Images and captions Usually Standard, wide
Lists Yes Ordered, unordered
Content sections Yes Standard, alternate
Cards Conditional Linked, unlinked
Breadcrumbs Conditional Current page
Tables Conditional Responsive
Code blocks Conditional Inline, block
Callouts Conditional Information, warning
Forms Conditional Default, error, disabled
Search Conditional Open, results, no results

Do not create a component merely because it appears in a popular UI library.

For example, an editorial site with no card-based content does not need a card component.

6.2 Required states

The assistant should distinguish interaction states from semantic states.

State Applies to Design requirement
Default All components Normal appearance
Hover Interactive elements Clear optional pointer feedback
Focus-visible Keyboard-focusable elements Visible focus indicator
Active/pressed Interactive elements Immediate activation feedback
Visited Links Optional but useful distinction
Current page Navigation Persistent location indicator
Disabled Controls Distinguishable unavailable state
Error Forms and messages Clear identification and explanation
Success Forms and messages Clear confirmation
Expanded Disclosure components Visible state and accessible semantics

Important distinctions:

:active is not the same as a persistent selected state.
:focus is not always equivalent to :focus-visible.
A disabled control is not necessarily appropriate when an explanation or alternative action would be more useful.
aria-current="page" identifies the current page; it does not replace visual styling.
6.3 Focus indicators

WCAG 2.2 Level AA requires visible keyboard focus and includes the Focus Not Obscured (Minimum) criterion.

At Level AAA, Focus Appearance adds explicit size and contrast requirements.

A robust design default is:

:focus-visible {
outline: 3px solid var(--color-focus);
outline-offset: 3px;
}

The chosen focus color must be tested against the actual surrounding surfaces.

A 3 px outline is a design recommendation, not a universal guarantee of WCAG conformance.

Avoid:

\*:focus {
outline: none;
}

unless an accessible replacement is provided.

6.4 Target sizes

WCAG 2.2 SC 2.5.8, Level AA, generally requires pointer targets of at least 24 × 24 CSS px.

Exceptions include sufficient spacing, equivalent controls, inline links, browser-controlled sizes, and essential presentations.

For your assistant:

Use 24 × 24 CSS px as the general minimum test.
Prefer approximately 40–48 px targets for prominent standalone controls.
Do not apply a 44 px minimum mechanically to inline article links.
Measure the actual clickable area, not merely the icon.
6.5 Reduced motion

Use the user's motion preference:

@media (prefers-reduced-motion: reduce) {
_,
_::before,
\*::after {
scroll-behavior: auto;
}
}

For animations and transitions, provide reduced or removed motion where appropriate.

Do not indiscriminately remove motion that communicates essential state changes without providing an alternative.

6.6 What static HTML and CSS can demonstrate

Static reference pages can demonstrate:

Typography.
Responsive layouts.
Light and dark themes.
Hover states.
Focus indicators.
Visited-link styling.
Current-page navigation.
Reduced-motion CSS.
Error-state appearance.
Native disclosure behavior using appropriate HTML.

They cannot fully validate:

Dynamic menu behavior.
Form submission.
Client-side validation.
Search.
State persistence.
Complex keyboard interactions.
Screen-reader announcements after dynamic updates.

For a CSS-only prototype, create a component state gallery showing representative states side by side.

This allows non-designers to judge visual treatments without requiring a complete application.

Checkable rules
Every interactive component has documented states.
Keyboard focus is visible.
Pointer targets meet applicable requirements.
Current-page state is distinguishable.
Reduced motion is supported.
Static prototypes do not claim to validate unimplemented interactions. 7. What Makes AI-Made Websites Look Alike
7.1 The evidence is more nuanced than the popular criticism

AI-generated websites are frequently criticized for repeating:

Purple and blue gradients.
Centered hero sections.
Oversized headings.
Rounded cards.
Three-column feature grids.
Small badges above headings.
Generic icons.
Similar sans-serif fonts.
Repeated marketing language.

These patterns are widely reported in practitioner commentary.

However, their prevalence should not be exaggerated.

A December 2026 exploratory audit of 2,830 homepages found that the stereotypical combination of dark backgrounds, purple gradients, and Inter or Geist was relatively uncommon.

The stronger convergence signal was reuse of common implementation kits. Among the builder-hosted sites examined, 97.3% used Tailwind and 74.2% used shadcn/ui. These figures describe that study's sample, not all AI-generated websites.

7.2 Evidence for design convergence
Study 1: Design Creativity Bench

A 2026 preprint introduced measures of originality, creative range, and appropriateness in LLM-generated interfaces.

Its reported results included:

Model-to-model originality score: 0.592.
Human-to-model comparison score: 0.764.
Model creative-range score: 0.581.
Human creative-range score: 0.902.

The study also reported high appropriateness scores, illustrating that designs can satisfy requirements while remaining visually repetitive.

Evidence status: Research preprint; independent peer review not verified.

Study 2: One Tool, One Taste?

A 2026 study examined 73 promotional websites created with Lovable.

A representative clustering configuration assigned 88% of sites to six clusters.

The researchers also found that subjective satisfaction and perceived control did not reliably indicate whether a design was visually distinctive within the cohort.

Evidence status: Research preprint; limited sample and production context.

Study 3: Design Theater

A 2026 benchmark evaluated 120 generated interfaces across five tools and 24 tasks.

It reported that more than 25% of design rationales were not reflected in the generated interfaces, with greater failures for functional requirements.

The study also identified visual and structural convergence.

Evidence status: Research preprint; benchmark-specific findings.

Study 4: Specification literacy

An exploratory study compared expert-written prompts with unmodified prompts for Figma Make.

It found more varied structural outputs when prompts contained explicit constraints and exclusions.

The sample was small, with five outputs per group.

Evidence status: Published conference pilot study; insufficient to establish general effect sizes across tools.

7.3 What is evidence and what is opinion?
Claim Assessment
Generated interfaces can converge visually Supported by emerging studies
Popular UI kits contribute to similar appearances Supported by observational audits
Purple gradients dominate AI-generated websites Not established generally
Generic prompts encourage generic results Plausible and supported by limited studies
More detailed constraints improve distinctiveness Promising, but evidence remains limited
Every AI-generated website looks recognizable Unsupported generalization
AI-generated websites are necessarily less usable Unsupported generalization
Visual quality alone reveals whether AI was used Unreliable
7.4 Typical functional flaws

The most important risk is not aesthetic similarity alone.

Common failure categories include:

Incorrect semantic HTML.
Missing keyboard states.
Insufficient contrast.
Responsive overflow.
Decorative elements without purpose.
Inconsistent spacing.
Generic or fabricated content.
Components that look interactive but are not.
Incomplete localization.
Design rationales that do not match the implementation.

The Design Theater findings are particularly relevant because they show why an AI assistant's explanation should not be accepted as evidence that a design requirement was implemented.

7.5 Countermeasures
Countermeasure A: Require brand-specific constraints

Instead of:

Create a modern professional website.

Use:

Create an editorial website with restrained color, strong typographic hierarchy, asymmetric image placement, and minimal card containers. Preserve the brand's angular graphic motif.

Countermeasure B: Generate structural alternatives

Ask for meaningfully different approaches:

Editorial-first.
Product-navigation-first.
Evidence-first.

Do not produce three versions differing only in colors.

Countermeasure C: Require explicit exclusions

Examples:

No decorative gradients.
No generic icon grid.
No invented testimonials.
No centered hero unless justified.
No repeated three-card sections.
No unnecessary badges.

These exclusions should come from the brand profile, not a universal ban on those patterns.

Countermeasure D: Evaluate originality separately

Your assistant should score:

Brand alignment.
Content suitability.
Accessibility.
Internal consistency.
Distinctiveness.

A design can perform well on the first four and still be generic.

Countermeasure E: Use genuine content

Real content introduces constraints that generic templates cannot anticipate.

For example, an actual technical article may require:

Long headings.
Tables.
Code.
Citations.
Diagrams.
Notes.
Multiple heading levels.

These requirements naturally discourage simplistic landing-page patterns.

Checkable rules
Generate structurally different alternatives.
Record brand-specific exclusions.
Reject fabricated proof.
Evaluate originality separately from usability.
Verify that written design rationales match rendered output.
Do not classify a design as AI-generated based on visual clichés alone. 8. Letting Non-Designers Decide
8.1 The central evaluation problem

Non-designers may react strongly to:

Placeholder wording.
Attractive photographs.
Familiar layouts.
Trendy colors.
Personal taste.

These reactions are not necessarily evidence that the design communicates the brand effectively.

The assistant should therefore structure the review process.

Nielsen Norman Group's Promptframes method recommends using realistic, meaningful content rather than relying on Lorem Ipsum, because placeholder content can distort feedback and obscure actual requirements.

8.2 How many drafts?

Recommendation Generate three initial design directions.

Three is a practical compromise between exploration and decision complexity, not an experimentally established optimum.

Each direction should differ substantially.

Direction Primary difference
A Typography-led, editorial composition
B Image-led, expressive composition
C Information-led, structured composition

These labels describe possible approaches, not mandatory styles.

For some brands, all three directions might be restrained and typographic.

The alternatives should emerge from the brand brief.

8.3 Use the same content across alternatives

To compare visual approaches fairly:

Keep the main message consistent.
Use the same product descriptions.
Use the same factual claims.
Use equivalent imagery where possible.
Keep the information architecture comparable unless structure is being evaluated deliberately.

Otherwise, the user may select a draft because its copy is more persuasive rather than because its design is better.

8.4 Recommended review sequence
Round 1: Brand fit

Show the three directions.

Ask:

Which feels most recognizable for this brand?
Which feels least appropriate?
What specifically creates that impression?

Avoid asking only:

Which do you like best?

Round 2: Communication

Ask:

Is the subject immediately understandable?
What would you expect to find next?
Which information feels most important?
Is anything visually overemphasized?
Round 3: Practical use

Show:

Desktop.
Narrow phone.
Long content.
Relevant language variants.
Light and dark, if both are proposed.

Ask:

Is the text comfortable to read?
Does navigation remain understandable?
Do headings and images work at both sizes?
Does the design still feel consistent?
Round 4: Detailed refinement

Only after choosing a direction, discuss:

Colors.
Typefaces.
Corner shapes.
Section spacing.
Button treatments.
Image crops.

This order reduces premature debates about minor details.

8.5 Collect actionable feedback

Use structured categories:

Category Example feedback
Brand fit Too playful for our organization
Hierarchy Product differences are not prominent enough
Readability Article headings are too large
Navigation Documentation is difficult to find
Imagery Photography feels too generic
Consistency Cards use too many corner styles

Convert each comment into a design decision.

Example:

Feedback: The page feels too corporate.

Possible interpretation: Photography and typography are too formal.

Action: Review image direction and heading typography.

Do not automatically change every design parameter.

8.6 What must the approved pages demonstrate?

Your proposed two-page minimum is reasonable, provided the pages are chosen carefully.

Home page

Must demonstrate:

Header and navigation.
Primary brand expression.
Hero or introduction.
At least three different section compositions.
Main CTA treatment.
Cards or content previews, if used.
Images.
Footer.
Content page

Must demonstrate:

Long-form typography.
Heading hierarchy.
Paragraph spacing.
Lists.
Links.
Images and captions.
Metadata.
Related content.
Code, tables, or callouts if relevant.

Together, the pages should demonstrate the majority of the site's design vocabulary.

However, two pages are insufficient when the website has a materially different third page type.

For example, documentation with side navigation may require a separate reference page.

**Recommended rule ** Generate two pages by default and add a third only when a significant layout pattern remains unrepresented.

8.7 Approval should be explicit

Record approval at three levels:

Foundations approved: Colors, typography, spacing, shapes.
Composition approved: Page structures and visual hierarchy.
Reference pages approved: Specific rendered pages and responsive behavior.

This prevents a later coding agent from interpreting approval of a screenshot as permission to invent missing design rules.

Checkable rules
Present three meaningfully different directions by default.
Use comparable realistic content.
Review brand fit before details.
Show phone and desktop.
Show both themes when applicable.
Record approved decisions and unresolved issues.
Add a reference page if a major pattern is missing. 9. Handover to a Coding Agent
9.1 The handover is an implementation contract

Your coding agent should not be asked to redesign the website.

It should be asked to reproduce an approved design system.

The distinction is important:

Implement the approved design using the target framework.

is a different task from:

Build a beautiful website inspired by these screenshots.

The first requires fidelity. The second invites reinterpretation.

9.2 Recommended handover package

A compact but complete package should contain:

design/
DESIGN.md
tokens.json
theme.css
components.md
pages/
home.html
article.html
screenshots/
home-desktop-light.png
home-mobile-light.png
article-desktop-light.png
article-mobile-light.png
assets/
acceptance.md

If dark mode is approved, include corresponding dark screenshots.

The exact directory structure is your product's convention, not a standard.

9.3 What each artifact contributes
Artifact Purpose
DESIGN.md Human-readable design intent
tokens.json Structured design values
theme.css Browser-ready semantic variables
components.md Component behavior and constraints
HTML pages Reference structure and styling
Screenshots Approved visual outcomes
Assets Fonts, images, logos, icons
acceptance.md Objective verification criteria

The coding agent should receive all of these where applicable.

A screenshot alone cannot communicate:

Semantic HTML.
Responsive behavior.
Hover states.
Focus treatment.
Token relationships.
Accessibility expectations.

Conversely, tokens alone cannot communicate composition.

9.4 DESIGN.md status

By late 2026, Google's design.md project documents a format combining human-readable Markdown guidance with machine-readable YAML design tokens.

Its specification describes tokens as normative values and prose as contextual guidance.

It also supports typed token groups and references between tokens.

Status: An emerging, tool-oriented format, not a W3C Recommendation or universally adopted design-system standard.

For your assistant, DESIGN.md is useful as a readable implementation guide.

It should not replace structured token files or reference HTML.

9.5 Design Tokens Community Group format

The Design Tokens Community Group published version 2025.10 on 28 October 2025.

It is a stable Community Group specification for exchanging design tokens.

It is explicitly not a W3C Standard or W3C Recommendation.

The format supports:

Typed tokens.
Groups.
References and aliases.
Modern color spaces.
Structured token exchange.

For your project, this is a strong choice for the canonical machine-readable token source.

Recommendation: Store semantic tokens in a DTCG-compatible representation, then generate CSS custom properties and framework-specific mappings.

9.6 CSS custom properties as the primary runtime contract

For a framework-independent website, CSS custom properties are an appropriate lowest-common-denominator output.

Example:

:root {
--color-bg: #ffffff;
--color-text: #202124;
--color-link: #2457a7;
--color-border: #d4d7dc;

--font-body: system-ui, sans-serif;
--font-heading: system-ui, sans-serif;

--space-section: 4rem;
--radius-card: 0.5rem;
}

[data-theme="dark"] {
--color-bg: #17191c;
--color-text: #f1f2f4;
--color-link: #9dc0ff;
--color-border: #4a4e55;
}

These are illustrative values, not a verified accessible production palette.

The coding agent should preserve token names and validated pairings.

9.7 Mapping to Tailwind CSS v4

Tailwind CSS v4 uses CSS-based theme variables through @theme.

Its documented namespaces include:

--color-_
--font-_
--text-_
--spacing-_
--radius-_
--shadow-_
--ease-\*

These variables can generate corresponding utility classes.

For your assistant:

Keep the canonical theme framework-independent.
Export Tailwind-specific aliases only when requested.
Preserve semantic names.
Avoid replacing approved values with Tailwind defaults.

For example, map an approved semantic color to a Tailwind color namespace rather than selecting a visually similar preset.

9.8 Figma and design-tool exports

Design-tool exports can provide:

Variables.
Component properties.
Dimensions.
Typography.
Assets.
Screenshots.

They may not fully communicate:

Why a composition was chosen.
Which variations are allowed.
How responsive behavior should work.
Which visual details are essential.
Which implementation shortcuts are prohibited.

Figma's October 2026 guidance explicitly recommends supplying agents with design libraries, meaningful component names, documented rules, exceptions, and examples.

This supports your decision to include written rules rather than relying on visual exports alone.

9.9 Typical fidelity losses

Common losses during framework reconstruction include:

Incorrect font weights or metrics.
Changed line breaks.
Different container widths.
Altered spacing.
Generic replacement icons.
Wrong image crops.
Inconsistent border radii.
Missing focus states.
Changed responsive breakpoints.
Unapproved color substitutions.

These are plausible and frequently encountered implementation risks. Their relative frequency has not been established here by a representative comparative study.

9.10 Comparing implementation with approval

Use three complementary checks.

A. Token fidelity

Compare implemented values with the approved token set.

Flag:

Missing tokens.
Changed values.
Unapproved hard-coded colors.
Unknown font families.
Unapproved spacing values.
B. Structural fidelity

Compare:

Heading hierarchy.
Section order.
Navigation.
Content.
Component inventory.
Responsive layout behavior.
C. Visual fidelity

Capture screenshots at the same:

Viewport size.
Browser engine.
Device scale.
Font-loading state.
Theme.
Content state.

Playwright supports screenshot comparisons through toHaveScreenshot().

Its documentation warns that rendering differences across operating systems, browsers, fonts, and environments can affect comparisons.

Do not require absolute pixel identity across unrelated rendering environments.

Use visual differences to identify meaningful deviations, then review them.

Checkable rules
Canonical tokens remain framework-independent.
Reference HTML and screenshots are preserved.
Component states are documented.
The coding agent may not invent replacements without approval.
Compare tokens, structure, and screenshots.
Record intentional deviations explicitly. 10. Automated Checks
10.1 Use a layered testing strategy

No single automated tool can establish that a website is accessible, visually faithful, responsive, and brand-consistent.

Your assistant should combine:

Static source analysis.
Rendered-page accessibility checks.
Browser interaction tests.
Visual regression tests.
Performance measurements.
Manual review.
10.2 Recommended tools

The following versions were identifiable from official repositories or release documentation available by the research date.

Tool Verified version/status License Main use
axe-core 4.14.1, November 2026 MPL-2.0 Automated accessibility rules
Lighthouse 13.9.1, December 2026 Apache-2.0 Performance and accessibility auditing
Pa11y 10.0.0, 2026 LGPL-3.0 Command-line accessibility testing
Playwright Current documentation verified; exact latest version not established Apache-2.0 Browser and visual regression testing
Tailwind CSS v4 documentation MIT Optional framework-specific token mapping
DTCG Format 2025.10 Community Group specification Token interchange

axe-core 4.14.1 and Lighthouse 13.9.1 were verified through their release records. Pa11y's repository documents version 10.0.0 and its LGPL-3.0 license.

Version limitation: The exact latest Playwright release and the current versions of every optional supporting package were not independently established. Pin versions in your implementation rather than relying on an unspecified latest.

10.3 Recommended automated test matrix
Check Method Pass condition
Text contrast axe-core plus computed-style analysis Applicable WCAG threshold met
Non-text contrast Automated analysis plus review Applicable 3:1 threshold met
Hover contrast Force hover state and inspect Required contrast maintained
Focus visibility Keyboard traversal and screenshots Visible indicator
Focus obstruction Keyboard navigation Focused control not entirely hidden
Target size Geometry and spacing analysis WCAG 2.5.8 satisfied
Reflow Render at 320 CSS px No prohibited horizontal scrolling
Text resize 200% enlargement No loss of content or functionality
Overflow DOM geometry inspection No unintended clipping
Heading hierarchy DOM inspection Logical structure
Line length Rendered text measurement Within chosen design range
Token consistency CSS analysis No unapproved values
Visual fidelity Screenshot comparison No unexplained material differences
Layout shift Lighthouse and field measurement CLS target achieved
Reduced motion Emulated media preference Nonessential motion reduced
RTL Render representative RTL page Correct direction and layout
Font loading Network and layout analysis No significant avoidable shifts
10.4 Contrast testing

Do not test only the token definitions.

Test actual rendered combinations.

For example:

Link on page background.
Link on alternate surface.
Button text on accent.
Focus outline beside a button.
Error message on an error surface.
Code text on code background.
Visited link on article background.

Test both themes.

A color can pass in one context and fail in another.

10.5 Focus and target testing

Automated tests can detect some problems with target geometry and focus-related markup.

They cannot reliably determine every interaction's usability.

For example, a focus indicator may technically exist but remain difficult to distinguish in a complex visual environment.

WCAG's target-size criterion also contains exceptions requiring contextual interpretation.

Include a manual keyboard test.

10.6 Reflow and zoom

Test at least:

320 CSS px.
375 CSS px.
768 CSS px.
1280 CSS px.
1440 CSS px.

These are recommended test widths, not mandated breakpoints.

Also test:

200% browser zoom.
Increased user font size.
Long navigation labels.
Long unbroken strings.
RTL content where applicable.

Check both document-level overflow and clipping inside components.

10.7 Heading order and reading structure

Automated checks should flag:

Missing page title.
Missing H1 where the page design requires one.
Unexpected heading-level jumps.
Empty headings.
Headings used only for styling.
Content that visually resembles a heading but lacks heading semantics.

A skipped heading level is not automatically a WCAG failure in every context. Treat such findings as structural review items rather than universal conformance violations.

10.8 Detecting foreign values

This is especially important for AI-generated code.

Create an approved-value registry containing:

Colors.
Font families.
Font weights.
Spacing.
Radii.
Shadows.
Breakpoints.
Motion values.

Then analyze generated CSS.

Example policy:

All authored color declarations must reference approved semantic tokens, except explicitly documented exceptions.

Do not flag browser defaults or legitimate one-off values indiscriminately.

A value such as 1px may be appropriate for a border even if it is not represented by a dedicated token.

10.9 Layout shift

Google's Core Web Vitals guidance defines a good Cumulative Layout Shift score as 0.1 or less, evaluated at the 75th percentile of page visits.

Common causes include images without reserved dimensions, late-loading fonts, and dynamically inserted content.

For your assistant:

Reserve image dimensions.
Use appropriate font fallbacks.
Avoid inserting content above existing content without reserved space.
Measure both initial loading and later interactions.

A Lighthouse laboratory result does not necessarily represent real-user CLS.

10.10 What automated tools cannot determine

Automated testing cannot reliably establish:

Whether the website feels appropriate for the brand.
Whether a photograph communicates the intended message.
Whether an alt description is genuinely useful.
Whether navigation labels match users' expectations.
Whether content is accurate.
Whether a layout is aesthetically distinctive.
Whether a translated page reads naturally.
Whether an interaction is understandable to all users.
Whether a design is genuinely approved by the stakeholder.

Nielsen Norman Group's November 2026 usability-testing guidance emphasizes observing representative users performing realistic tasks rather than assuming that expert judgment or AI generation can predict every usability problem.

Checkable rules
Test every approved page in both themes where applicable.
Test responsive widths and zoom.
Test all meaningful interaction states.
Run accessibility and visual regression checks.
Reject unapproved design values.
Record tool versions.
Require manual review for semantic and experiential questions. 11. Recommended Product Architecture

Although this extends beyond the ten research areas, it is the most direct implementation consequence for your assistant.

11.1 Separate the design process into six stages
Stage 1: Brand extraction

Collect:

Brand name and purpose.
Audience.
Existing identity assets.
Brand colors.
Typography.
Imagery examples.
Preferred and prohibited visual treatments.
Content types.
Languages.

Output: brand-profile.json.

Stage 2: Design direction generation

Produce three genuinely different directions.

Each should contain:

A short design rationale.
A small visual vocabulary.
Typography direction.
Color usage principles.
Composition rules.
Example section treatments.

Output: Three reviewable design directions.

Stage 3: Theme generation

Generate:

Semantic color roles.
Light and optional dark values.
Typography roles.
Spacing.
Radii.
Shadows.
Motion.
Responsive constraints.

Run initial contrast and consistency checks.

Output: Structured tokens and CSS custom properties.

Stage 4: Reference page generation

Generate:

Home page.
Representative content page.
Optional third page when required.

Use realistic content and assets.

Output: Static HTML/CSS reference implementation.

Stage 5: Approval

Collect decisions on:

Brand fit.
Communication.
Typography.
Color.
Composition.
Responsive behavior.
Theme variants.

Freeze the approved design baseline.

Output: Approved design package.

Stage 6: Coding-agent handover

Generate:

DESIGN.md.
Structured tokens.
Theme CSS.
Component contracts.
Reference pages.
Screenshots.
Acceptance criteria.

The coding agent implements the design in the chosen framework.

Automated checks compare the result against the approved baseline.

11.2 Suggested internal data model

Use four primary objects.

Brand

Contains identity, audience, assets, and distinguishing rules.

Theme

Contains semantic tokens and their theme-specific values.

Components

Contains component appearance, states, semantics, and responsive behavior.

Pages

Contains approved page structures and reference implementations.

This separation allows the assistant to change a page layout without unnecessarily regenerating the brand or theme.

It also supports multiple websites belonging to the same organization.

11.3 The most important product rule

The assistant should explain every substantial design decision in terms of brand identity, content needs, accessibility, or user behavior.

If it cannot explain why a gradient, card grid, icon, animation, or layout exists, that element should be reconsidered.

This does not mean every aesthetic decision requires scientific evidence.

It means aesthetic choices should be intentional and consistent with the approved identity.

12. Final Recommendations

For your particular product, I would prioritize the following decisions.

Priority Recommendation Reason
1 Use semantic CSS custom properties as the runtime contract Framework independence
2 Maintain a structured token source Reliable export and validation
3 Separate brand identity from functional UI colors Accessibility without losing identity
4 Require written composition rules Prevent generic output
5 Generate three structurally distinct directions Support meaningful user choice
6 Use realistic content in prototypes Reveal actual layout constraints
7 Approve at least a home page and a content page Cover marketing and reading patterns
8 Include component states Prevent incomplete implementations
9 Supply coding agents with HTML, CSS, rules, and screenshots Reduce interpretation
10 Compare implementations against approved references Detect fidelity losses
11 Automate accessibility and responsive checks Catch repeatable failures
12 Preserve manual evaluation Address what automated tools cannot judge

Overall conclusion: The strongest opportunity is not to make AI generate more visually impressive websites. It is to make AI produce coherent, distinctive, accessible, explainable, and reproducible design decisions that non-designers can understand and approve.

That requires treating the approved design system as a durable specification rather than a temporary prompt.

References

The following references use APA-style author, date, title, and source information. Where an exact publication date was not established, n.d. is used. Tool documentation and continuously updated design systems should be treated as living sources.

Standards and official specifications

Design Tokens Community Group. (2025, October 28). Design Tokens Format Module 2025.10. https://www.designtokens.org/tr/2025.10/format/

World Wide Web Consortium. (2023). Web Content Accessibility Guidelines (WCAG) 2.2. https://www.w3.org/TR/WCAG22/

World Wide Web Consortium. (n.d.). Understanding WCAG 2.2. https://w3c.github.io/wcag/understanding/

World Wide Web Consortium. (n.d.). Understanding Success Criterion 2.4.13: Focus Appearance. https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance

World Wide Web Consortium. (n.d.). Understanding Success Criterion 2.5.8: Target Size (Minimum). https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum

World Wide Web Consortium. (2026, September 10). For review: WCAG 3 Working Draft. https://www.w3.org/WAI/news/2026-09-10/wcag3/

World Wide Web Consortium. (2026). WCAG 3 introduction. https://www.w3.org/WAI/standards-guidelines/wcag/wcag3-intro/

World Wide Web Consortium. (2021). Structural markup and right-to-left text in HTML. https://www.w3.org/International/questions/qa-html-dir.en.html

Design systems and brand guidelines

Adobe. (n.d.). Spectrum color system. https://spectrum.adobe.com/page/color-system

Adobe. (n.d.). Spectrum Design Data: Tokens. https://opensource.adobe.com/spectrum-design-data/tokens/

Atlassian. (n.d.). Atlassian Design System: Foundations. https://atlassian.design/foundations

Government Digital Service. (2026). GOV.UK brand guidelines. https://brand.design-system.service.gov.uk/

Government Digital Service. (n.d.). GOV.UK Design System. https://design-system.service.gov.uk/

Government Digital Service. (n.d.). Colour. GOV.UK Design System. https://design-system.service.gov.uk/styles/colour/

Google. (n.d.). Material Design 3: Color. https://m3.material.io/styles/color

IBM. (2026). IBM Design Language. https://www.ibm.com/design/language/

IBM. (2026). Carbon Design System: Overview. https://www.carbondesignsystem.com/getting-started/designing/overview

U.S. Web Design System. (n.d.). Design tokens. https://designsystem.digital.gov/design-tokens/

U.S. Web Design System. (n.d.). Typography. https://designsystem.digital.gov/components/typography/

User experience and content research

Budiu, R. (2020, February 2). Information scent: How users decide where to go next. Nielsen Norman Group. https://www.nngroup.com/articles/information-scent/

Moran, K., & Rosala, M. (2026, November 27). Usability testing 101. Nielsen Norman Group. https://www.nngroup.com/articles/usability-testing-101/

Nielsen Norman Group. (n.d.). How people read online: The eyetracking evidence (2nd ed.). https://www.nngroup.com/reports/how-people-read-web-eyetracking-evidence/

Sunwall, E. (2024, May 17). Promptframes: Evolving the wireframe for the age of AI. Nielsen Norman Group. https://www.nngroup.com/articles/promptframes/

Wang, H.-H. (2024, March 15). Homepage design: 5 fundamental principles. Nielsen Norman Group. https://www.nngroup.com/articles/homepage-design-principles/

AI-generated design research

Boussioux, L., Zhao, Z., & Cho, K. (2026). One tool, one taste? How vibe coding trades collective diversity for individual creativity [Preprint]. arXiv. https://arxiv.org/pdf/2609.38183

Imteyaz, K., Imteyaz, K., Rajpal, N., Shaikh, K., Muller, M., & Savage, S. (2026). Design theater: A benchmark for generative UI [Preprint]. arXiv. https://arxiv.org/html/2607.22928

Rusia, A., Bhole, A., Gupta, P., & Dey, D. (2026). Design Creativity Bench: Measuring creativity in LLM-generated UI [Preprint]. arXiv. https://arxiv.org/html/2610.11539

Xikota Lemme, T. K. C., Teixeira, J. M., Azonnoudo, S. F. D. E., & Böhm, S. (2026). Structural convergence in AI-generated media: How specification literacy moderates homogenization in GenAI-assisted interface design. AIMEDIA 2026. https://www.thinkmind.org/articles/aimedia_2026_2_130_40099.pdf

Implementation and testing documentation

Argyle, A. (2021). CSS size-adjust for @font-face. web.dev. https://web.dev/articles/css-size-adjust

Deque Systems. (2026). axe-core releases. GitHub. https://github.com/dequelabs/axe-core/releases

Figma. (2026, October 23). How to put your design system to work with the Figma agent. https://www.figma.com/blog/how-to-put-your-design-system-to-work-with-the-figma-agent/

Google Chrome. (2026). Lighthouse releases. GitHub. https://github.com/GoogleChrome/lighthouse/releases

Google Chrome Developers. (n.d.). Best practices for fonts. web.dev. https://web.dev/articles/font-best-practices

Google Labs. (2026). DESIGN.md format. GitHub. https://github.com/google-labs-code/design.md/blob/main/docs/spec.md

Microsoft. (n.d.). Playwright: Visual comparisons. https://playwright.dev/docs/test-snapshots

Osmani, A., & Pollard, B. (2025). Optimize Cumulative Layout Shift. web.dev. https://web.dev/articles/optimize-cls

Pa11y. (2026). Pa11y: Automated accessibility testing. GitHub. https://github.com/pa11y/pa11y

SIL Global. (2026). Open Font License FAQ, version 1.1-update8. https://openfontlicense.org/ofl-faq/

Tailwind Labs. (n.d.). Theme variables. Tailwind CSS documentation. https://tailwindcss.com/docs/theme

Final assessment: For your assistant, the most defensible foundation is a combination of WCAG 2.2, semantic design tokens, explicit brand rules, realistic HTML/CSS reference pages, and browser-based acceptance tests. The evidence is considerably stronger for accessibility, readability, semantic consistency, and usability testing than for any supposedly optimal visual style or homepage section order.
