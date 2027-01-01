Research Report: Building Minimal, Machine-Readable Brand Design Kits for AI-Generated Communication

Research reference date: 24 December 2026
Scope: Social media graphics, multi-page documents, illustrations, infographics, and future extensions to presentations and video.
Primary perspective: Brand identity, communication design, design systems, and AI-assisted production.

Executive summary

The central design challenge is not teaching an AI assistant to reproduce a visual style. It is teaching the assistant which decisions must remain consistent, which may vary, and how to produce genuinely new designs within those boundaries.

Your proposed separation between a fixed frame and a newly designed content area is a promising architecture. However, it needs one important refinement: not every recurring brand characteristic should be implemented as a fixed graphical element.

Some characteristics are better represented as rules governing composition, typography, imagery, or relationships between elements.

Principal findings

1. Recognition depends on learned associations, not simply consistency.

Research on distinctive brand assets supports maintaining recognizable visual cues over time. A 2026 study of 1,162 brand assets found that shape-based assets, including logos and packaging shapes, performed substantially better than colors alone on measures of brand association and uniqueness (Phua et al., 2026).

For your assistant, this means a distinctive shape, typographic treatment, or compositional device may be more valuable than strict adherence to a color palette.

2. Communication design requires more than conventional UI design tokens.

A user interface design system typically specifies components, states, colors, typography, spacing, and interaction patterns.

Communication design additionally requires:

Editorial hierarchy and storytelling.
Format-specific composition.
Art direction and image selection.
Relationships between multiple pages.
Variation between successive publications.
Visual treatment of data and explanations.
Motion and transitions.
Rules for balancing brand recognition against creative expression.

Public systems from GitHub, IBM, Dropbox, Ubuntu, and others demonstrate different ways of extending product-oriented design systems into brand communication.

3. A minimal kit should contain four different kinds of information.

Layer Purpose Examples
Identity Establish recognizable characteristics Colors, fonts, logo, signature shapes
Composition Govern visual organization Grids, margins, hierarchy, alignment
Application Define reusable communication structures Social frames, document page types, slide types
Generation Guide creative decisions and enforce constraints Image direction, variation rules, examples, validation

The fourth layer is particularly important for an AI system. A conventional brand manual may assume that a human designer understands how to interpret abstract guidance. An AI production pipeline benefits from explicit, testable instructions.

4. Use the Design Tokens Community Group specification as the foundation, not as the entire kit format.

The Design Tokens Community Group published its first stable specification, version 2025.10, on 28 October 2025.

It provides a vendor-neutral foundation for exchanging design decisions. Importantly, it is a stable Community Group specification, not a W3C Recommendation or W3C Standards Track standard.

It does not replace the need for separate layout, editorial, asset, and generation-rule specifications.

5. AI should not be trusted to enforce every design rule itself.

A useful architecture separates:

Creative generation.
Deterministic layout.
Brand-rule validation.
Visual inspection.
Revision.

Research on retrieval-augmented UI generation suggests that structured design information can improve brand alignment, but the evidence remains limited and context-dependent (Hsieh & Wang, 2026).

6. The best minimal system is deliberately incomplete.

A small design kit should establish enough constraints to produce coherent work without prescribing every composition.

The goal is not to eliminate creative decisions. It is to eliminate unnecessary reinvention.

Recommended overall architecture

For your product, I recommend treating a project design kit as a versioned design contract.

It should contain:

A structured identity definition.
Reusable assets.
Format specifications.
Page-type definitions.
Art-direction rules.
Positive and negative examples.
Machine-testable constraints.
A record of the kit version used to generate each output.

The assistant should generate the creative content within that contract rather than attempt to recreate the entire design system through prompting.

1. What Makes a Look Recognizable
   1.1 Distinctive brand assets

Brand recognition depends partly on associations between a brand and sensory or symbolic characteristics.

These characteristics are commonly called distinctive brand assets.

Examples include:

Logos and symbols.
Signature colors.
Typography.
Geometric shapes.
Illustration styles.
Characters or mascots.
Recurring visual compositions.
Packaging shapes.
Sounds and motion patterns.

Jenni Romaniuk's work at the Ehrenberg-Bass Institute provides an influential framework for identifying and measuring these assets.

Two important dimensions are:

Fame: How often an asset is correctly associated with a brand.

Uniqueness: How exclusively that asset is associated with the brand rather than competitors.

An element can be visually attractive without being distinctive.

For example, a technology company using blue backgrounds, sans-serif typography, and abstract gradients may appear professionally designed while remaining difficult to distinguish from competing companies.

The Ehrenberg-Bass Institute recommends measuring associations rather than assuming that an asset is recognizable because its owner uses it consistently.

Evidence from a large-scale study

Phua and colleagues (2026) examined 1,162 distinctive assets across 21 categories, four countries, and nine years.

Their reported averages included:

Asset category Fame Uniqueness
Shape-based assets 40% 71%
Color assets 12% 39%

The authors concluded that shape-based assets generally performed better than color assets, although results differed by industry.

Interpretation: Color should not automatically be treated as the primary source of brand recognition.

This does not establish that shapes cause better recognition in every application. The findings describe measured asset performance across the study's sample.

Implications for your assistant

When deriving or creating a design kit, ask:

Which elements are consistently present?
Which elements are unusual within the relevant market?
Which elements could be recognized without the logo?
Which elements can be repeated across different formats?
Which elements are important enough to protect?

A useful distinction is:

Brand characteristics: Things that make the design appropriate for the brand.
Distinctive assets: Things that help people identify the brand.

Not every brand characteristic is a distinctive asset.

1.2 The relative contribution of visual elements

There is no universally valid hierarchy of brand-recognition effectiveness.

Nevertheless, different visual elements perform different functions.

Element Main contribution Typical limitation
Logo Explicit brand identification Can become intrusive when repeated excessively
Color Rapid visual association and atmosphere Often shared by competitors
Typography Personality, hierarchy, editorial continuity Similar typefaces may be difficult to distinguish
Shapes Distinctive silhouettes and visual signatures Can become decorative clutter
Layout Recognition through recurring composition Excessive repetition produces monotony
Photography Emotional and contextual associations Subject matter changes between messages
Illustration A consistent visual language Requires strong art-direction rules
Icons Functional and stylistic consistency Small icons rarely establish identity alone
Motion Recognition through movement and timing Not available in static media

Practical recommendation: Identify two or three potential recognition anchors rather than attempting to make every element distinctive.

For example:

A distinctive headline typeface.
A recurring asymmetrical geometric shape.
A recognizable color relationship.

The logo can then reinforce these cues.

This is a design recommendation, not an empirically established optimum of three assets.

1.3 How much must remain constant?

There is no reliable research-derived percentage of a design that must remain unchanged.

A rule such as “keep 70% constant and vary 30%” would be an arbitrary design heuristic, not an evidence-based threshold.

A more useful model distinguishes three levels.

Level A: Identity invariants

These should normally remain stable:

Approved logo artwork.
Core brand colors.
Font families.
Characteristic geometric vocabulary.
Fundamental visual personality.
Logo clear-space rules.
Level B: Systematic variables

These may change within predefined boundaries:

Background color.
Typography scale.
Grid arrangement.
Placement of supporting shapes.
Image crop.
Density.
Alignment.
Accent color.
Level C: Creative variables

These should respond primarily to the message:

Illustration subject.
Visual metaphor.
Diagram structure.
Photography.
Chart type.
Narrative sequence.
Decorative composition.

This is especially suitable for your fixed-frame concept.

The frame can preserve Level A characteristics while exposing controlled Level B choices. The assistant retains substantial freedom over Level C.

1.4 Flexible and dynamic identities

A flexible identity does not necessarily mean that the logo, colors, or layout change arbitrarily.

It usually means that the system defines a recognizable visual grammar capable of producing many expressions.

Consider three approaches.

Static identity

A relatively small number of approved compositions and assets.

Best suited to:

Formal institutional communication.
Highly regulated environments.
Applications requiring strict reproduction.

Flexible identity

Stable elements combined through multiple approved layouts.

Best suited to:

Editorial communication.
Social media.
Campaigns.
Presentations.

Generative identity

A set of rules produces potentially many related visual outcomes.

Best suited to:

Creative organizations.
Cultural institutions.
Digital-first brands.
Systems requiring high content diversity.

The distinction is architectural rather than absolute. A brand may use all three approaches in different contexts.

A particularly useful example: IBM

IBM's published layout guidance explicitly balances structural repetition and expressive variation.

Its 2x Grid establishes spatial relationships, while its layout principles encourage asymmetry, contrast, and variation.

IBM also discusses editorial rhythm, including repeating and alternating different page structures to maintain coherence without monotony.

This is closely aligned with your product concept.

Recommendation: Define a visual grammar rather than a collection of rigid pictures.

For example:

Every composition uses the approved typography, grid, and geometric vocabulary. The arrangement of the content area must respond to the message and may vary substantially between publications.

1.5 How to measure recognition

A useful product feature would be a lightweight brand-recognition test.

Show participants:

A complete design.
The same design without its logo.
A design using only its colors.
A design using its typography and shapes.
A competing brand's design.

Ask participants to identify the brand.

Measure:

Correct attribution.
Confusion with competitors.
Response time.
Confidence.

For a small project, even a modest qualitative test can reveal obvious weaknesses.

However, small convenience samples should not be interpreted as statistically representative.

For established brands, use the more rigorous asset-testing approach described by Romaniuk and the Ehrenberg-Bass Institute.

2. From Interface Design System to Communication Design
   2.1 What conventional UI design systems lack

Interface design systems are generally optimized for reusable digital interactions.

Their central objects include:

Buttons.
Inputs.
Navigation.
Cards.
Dialogs.
Tables.
Interaction states.
Responsive layouts.

Communication design has different requirements.

A social post is not simply a UI component without interaction.

A report is not simply a collection of cards.

A presentation is not simply a sequence of responsive screens.

Communication design must organize attention and meaning over space and time.

The missing layers
Requirement Typical UI design system Additional communication-design requirement
Typography Functional text hierarchy Editorial hierarchy and expressive display typography
Layout Responsive component arrangement Composition, rhythm, visual storytelling
Imagery Product imagery and illustration components Photography direction, cropping, metaphors
Graphics Icons and diagrams Message-specific visual concepts
Repetition Component consistency Variation across a publication series
Templates Application screens Covers, quote pages, charts, case studies, closing pages
Accessibility Interactive and web accessibility Reading distance, presentation legibility, print quality
Motion Interaction feedback Transitions, narrative timing, video identity
Data visualization Interactive charts Static explanatory graphics and presentation charts

A communication design system therefore needs an additional editorial and art-direction layer.

2.2 Analysis of public systems

The following systems are especially relevant because their publicly available guidance extends beyond conventional product UI.

System 1: GitHub Brand Toolkit

Official source: GitHub Brand Toolkit

GitHub publishes guidance covering:

Brand attributes.
Typography.
Color.
Layout.
Illustration.
Iconography.
Diagrams.
Motion.
eBooks.
Presentations.
Social media.
Web communication.

Its Brand in Action section explicitly addresses communication formats.

Particularly relevant practices

GitHub distinguishes between expressive and functional creative work.

It also asks creators to consider audience, context, medium, and purpose before selecting an appropriate visual treatment.

Its social-media guidance explicitly recognizes that social communication requires a more dynamic visual approach than some other brand applications.

Its eBook guidance differentiates cover design from interior pages.

Covers may be expressive, while interior pages should prioritize comfortable reading and avoid unnecessary visual distractions.

Lesson for your assistant

A design kit should not apply one uniform level of expressiveness.

Instead, it should define different creative modes:

Functional.
Editorial.
Expressive.

These modes should influence density, imagery, typography, and composition.

Important limitation: Some GitHub templates and detailed assets are restricted to staff or authorized collaborators. Public documentation should not be confused with unrestricted asset licensing.

System 2: IBM Design Language

Official source: https://www.ibm.com/design/language/

IBM explicitly positions its design language as guidance for products, communications, marketing, events, and digital experiences.

Its published system covers:

Typography.
Color.
Grid.
Logos.
Illustration.
Photography.
Data visualization.
Infographics.
Layout.
Animation.
Particularly relevant practices

IBM's 2x Grid provides a common structural language across media.

Its layout guidance combines:

Hierarchy.
Asymmetry.
Negative space.
Rhythm.
Repetition.
Expressive variation.

Its data-visualization guidance addresses chart anatomy, labeling, color meaning, and chart selection.

Lesson for your assistant

Use a shared compositional system across formats, but do not force identical layouts.

A grid can establish recognizable spatial relationships while supporting very different designs.

IBM is particularly valuable as a reference for:

Multi-page documents.
Presentations.
Infographics.
Technical communication.
System 3: Dropbox Brand Guidelines

Official source: Dropbox Brand Guidelines

Dropbox publishes an integrated system covering:

Strategy and brand framework.
Logo.
Typography.
Iconography.
Color.
Imagery.
Motion.
Particularly relevant practices

Dropbox's logo system includes a tab-like expression that can organize page layouts.

The tab functions not merely as a logo but as a compositional element from which the layout originates.

Its imagery guidelines distinguish:

Photography for real-world stories.
Illustration for abstract concepts.
Product visuals for explaining functionality.
Customer files for enriching customer narratives.

Its motion guidance emphasizes purposeful movement, simplicity, understanding, feedback, and subtle playfulness.

Lesson for your assistant

A signature brand element can serve as a layout-generating mechanism.

Also, imagery rules should explain when to use each visual medium, not merely how the medium should look.

This suggests a decision model such as:

Human story → photography.
Abstract concept → illustration.
Process → diagram.
Product function → product visual.
Quantitative comparison → chart.
System 4: Canonical / Ubuntu Design

Official source: Canonical Design

Ubuntu's public design resources combine brand guidance with product and web design resources.

The system includes:

Brand values.
Logos.
Color.
Typography.
Icons.
Design resources.
Web components.
Email signatures.

Its guidance explicitly applies to professional communication materials, not just interfaces.

Particularly relevant practices

Ubuntu connects visual design decisions to a small number of brand attributes:

Freedom.
Reliability.
Precision.
Collaboration.

These attributes provide a useful bridge between abstract brand strategy and practical visual decisions.

Lesson for your assistant

Include a concise brand-character description in addition to machine-readable tokens.

For example:

Precise, approachable, technical, and optimistic.

Then translate each attribute into observable design behavior.

Attribute Possible design consequence
Precise Strong alignment and controlled spacing
Approachable Warm imagery and understandable diagrams
Technical Structured information and restrained decoration
Optimistic Clear color accents and open compositions

The mappings are proposed design interpretations, not universal psychological laws.

System 5: U.S. Web Design System

Official source: U.S. Web Design System

The USWDS is primarily a web design system, not a comprehensive communication identity.

It is included as a useful boundary case.

Its public system contains:

Design tokens.
Components.
Patterns.
Templates.
Accessibility guidance.
Design kits.

The documentation emphasizes that templates are starting points and can be adapted to user needs.

What it demonstrates

USWDS provides strong reusable foundations for digital interfaces.

However, its public template library does not provide the equivalent of a complete social-media, editorial, or video art-direction system.

That limitation illustrates the gap your assistant must bridge.

Lesson for your assistant

Importing a UI design system should be treated as importing foundations, not as acquiring a complete communication design kit.

The assistant should detect missing communication-specific rules and help create them.

Comparative conclusions
System Strongest contribution Most useful application
GitHub Communication-specific guidance and creative modes Social media, documents, presentations
IBM Grid, editorial rhythm, data visualization Reports, infographics, presentations
Dropbox Signature compositional devices and art direction Social graphics, illustrations, motion
Ubuntu Translation of brand attributes into design guidance Small project kits and onboarding
USWDS Structured foundations, reusable patterns, accessibility Importing existing UI design systems

Assessment: GitHub, IBM, and Dropbox are the strongest direct references for your proposed assistant. Ubuntu helps with small-kit construction, while USWDS demonstrates why UI foundations alone are insufficient.

3. The Content of a Minimal Kit
   3.1 Design for decisions, not documentation volume

The purpose of a minimal kit is to remove recurring ambiguity.

A kit is sufficient when the assistant can answer questions such as:

Which background should this format use?
Which typeface should be used for headlines?
How large may a headline become?
Where can the logo appear?
How should a chart be colored?
Which illustration styles are acceptable?
What happens when text does not fit?
How much variation is permitted?

The kit does not need to document every conceivable design decision.

It should document the decisions that are repeated, identity-critical, or difficult to infer reliably.

3.2 Recommended minimum

The following is a proposed engineering baseline, not a published standard.

Area Minimum specification Recommended starting point
Colors Named semantic roles 5–8 roles
Contrast Approved foreground/background pairs At least 3 pairs
Typography Font families, weights, hierarchy 1–2 families
Type scale Roles per format 3–5 text roles
Spacing Base spacing unit and scale 4 or 8 units
Grid Columns, margins, gutters 1 grid per format
Logo Asset, variants, placement, clear space 1 primary placement and fallback
Shapes Signature geometry 1–3 shape families
Icons Style and source 1 consistent icon family
Imagery Subject, treatment, exclusions 1 concise art-direction profile
Data Categorical and sequential colors Small accessible palette
Examples Positive and negative outputs 3–6 representative examples
Rules Hard and soft constraints 10–20 concise rules

These ranges are intended as practical defaults for small projects. They should be adjusted after testing actual outputs.

3.3 Color roles

Avoid storing only a list of hexadecimal values.

Instead, distinguish between primitive colors and semantic roles.

Primitive colors

{
"navy": "#172B4D",
"coral": "#FF7452",
"cream": "#FFF8ED",
"white": "#FFFFFF",
"ink": "#172B4D"
}

These are illustrative values, not an existing brand palette.

Semantic roles

{
"background.primary": "cream",
"background.inverse": "navy",
"text.primary": "ink",
"text.inverse": "white",
"accent.primary": "coral"
}

Semantic roles allow future palette changes without rewriting every format specification.

Contrast pairs

Store approved combinations explicitly.

For example:

{
"contrastPairs": [
{
"foreground": "text.primary",
"background": "background.primary",
"usage": ["body", "heading"]
},
{
"foreground": "text.inverse",
"background": "background.inverse",
"usage": ["body", "heading"]
}
]
}

For digital communication, WCAG 2.2 provides useful measurable thresholds:

4.5:1 for normal text at Level AA.
3:1 for qualifying large text at Level AA.
3:1 for relevant non-text graphical information under Success Criterion 1.4.11.

These are web accessibility criteria. Applying them to social images, PDFs, and presentation graphics is often sensible, but does not by itself establish accessibility or formal WCAG conformance for every medium.

3.4 Typography

Typography should be defined by roles rather than arbitrary sizes.

Recommended roles:

Display.
Heading.
Subheading.
Body.
Caption.

Each role should specify:

Font family.
Weight.
Size.
Line height.
Letter spacing.
Case rules.
Maximum line length.
Permitted formats.

For a one-person brand, one family with several weights may be sufficient.

A second family is useful only if it contributes a meaningful distinction, such as expressive headlines paired with highly readable body text.

Format-specific typography

Do not assume that one pixel scale works for every output.

A social graphic viewed on a phone, a report printed on A4, and a slide projected across a room have different reading conditions.

Maintain a shared hierarchy but define medium-specific sizes.

For example:

Role Social square, 1080 px A4 document 16:9 presentation
Display 64–100 px 28–40 pt 32–48 pt
Heading 40–64 px 18–28 pt 24–36 pt
Body 28–36 px 10–12 pt 18–24 pt
Caption 22–28 px 8–10 pt 14–18 pt

These are illustrative starting ranges, not universal accessibility requirements. Actual rendered size, viewing distance, language, and density must be tested.

3.5 Spacing, grids, and margins

Use a consistent spatial scale.

For example:

4, 8, 12, 16, 24, 32, 48, 64

This is a design convention, not a scientific requirement.

A small kit should specify:

Base unit.
Outer margins.
Column count.
Gutter.
Spacing between content groups.
Minimum distances between logo and content.
Alignment rules.

For multi-page documents, also specify:

Baseline rhythm.
Header and footer zones.
Page-number placement.
Text-column width.
3.6 Logo placement and clear space

Store the actual logo as an approved asset.

Do not ask an image-generation model to redraw it.

Specify:

Primary logo.
Inverse logo.
Monochrome fallback.
Minimum displayed size.
Clear-space formula.
Allowed placement zones.
Forbidden transformations.

Clear space should be defined relative to the logo geometry where possible.

For example:

Minimum clear space equals the height of the logo symbol.

This is an illustrative rule. An imported brand's actual logo specification must take precedence.

3.7 Shapes and graphic elements

A small number of recurring geometric elements can establish a recognizable visual language.

Examples:

Rounded rectangles.
Diagonal bands.
Circular cutouts.
Corner brackets.
Distinctive underlines.

Define:

Allowed shapes.
Corner-radius relationships.
Stroke weights.
Fill rules.
Permitted rotations.
Whether shapes may overlap photographs.
Whether shapes may contain text.

Avoid allowing arbitrary decorative geometry if the goal is brand consistency.

3.8 Icon and illustration style

Useful properties include:

Outline versus filled.
Stroke thickness.
Corner treatment.
Perspective.
Detail level.
Color restrictions.
Shadow treatment.
Texture.
Human-figure representation.

For example:

Icons use a consistent outline style, rounded joins, and a single stroke weight. Do not mix outline and filled icon families within one composition.

For illustrations, define the visual language separately.

A coherent icon system does not automatically imply a coherent illustration system.

3.9 Data colors

Data visualization requires its own color semantics.

Distinguish:

Categorical palettes.
Sequential palettes.
Diverging palettes.
Positive/negative values.
Neutral reference values.
Highlight colors.

Avoid treating the brand's accent color as the default color for every data series.

IBM's data-visualization guidance explicitly distinguishes categorical and sequential uses and emphasizes meaningful, accessible color choices.

3.10 What a one-person brand can omit

A one-person brand generally does not need:

Extensive co-branding rules.
Large icon libraries.
Multiple sub-brand systems.
Complex approval hierarchies.
Dozens of typography tokens.
Enterprise component documentation.
Large collections of nearly identical templates.
Detailed motion specifications before video is supported.

It should still have:

A reliable logo.
A small palette.
Typography.
Basic layout rules.
Image direction.
A few format definitions.
Representative examples.

Recommended target: A minimal kit should be understandable by a non-designer in approximately 10–15 minutes.

That is a product-design target, not a research-established usability threshold.

4. Frames, Templates, and Page Types
   4.1 Separate the frame from the content composition

Your proposed architecture should distinguish three concepts.

Fixed frame

The non-negotiable structural elements.

Examples:

Canvas dimensions.
Safe zones.
Logo placement.
Persistent brand strip.
Outer margins.
Footer.
Page-number area.
Content area

The region in which the assistant creates a new composition.

Examples:

Illustration.
Photograph.
Chart.
Diagram.
Headline.
Visual metaphor.
Composition rules

Constraints that govern the content area without prescribing its exact appearance.

Examples:

Headline must dominate supporting text.
Visual content must not obstruct the logo.
Primary subject should remain within the safe area.
Maximum three hierarchy levels.
Maintain one dominant focal point.

This distinction is essential.

A content area should not become a single image placeholder that always produces the same visual arrangement.

4.2 A practical frame specification

A frame definition could contain:

{
"id": "social-square-primary",
"canvas": {
"width": 1080,
"height": 1080,
"unit": "px"
},
"safeArea": {
"top": 72,
"right": 72,
"bottom": 72,
"left": 72
},
"grid": {
"columns": 12,
"gutter": 20
},
"slots": [
{
"id": "brand",
"type": "logo",
"locked": true
},
{
"id": "headline",
"type": "text",
"maxLines": 3
},
{
"id": "creative",
"type": "free-composition",
"locked": false
}
]
}

The values are illustrative.

For a real system, the slot specification should also define geometry, stacking order, overflow behavior, and relationships to other slots.

4.3 Page types are more useful than complete page templates

A page type defines the communicative purpose of a page.

Examples:

Page type Purpose Typical elements
Cover Establish topic and attract attention Title, signature visual, logo
Statement Communicate one central message Large typography, minimal imagery
Explanation Explain a concept Diagram, heading, supporting text
Comparison Contrast alternatives Two or more structured regions
Data Communicate quantitative findings Chart, takeaway, source
Quote Highlight a statement Quotation, attribution
Case study Present evidence or an example Situation, action, result
Transition Introduce a new section Section title, visual motif
Summary Consolidate conclusions Key points
Closing End the sequence Conclusion, call to action

A page type should permit multiple compositions.

For example, a comparison page might use:

Two columns.
A matrix.
Opposing diagrams.
Before-and-after imagery.
A central comparison chart.

The assistant selects the composition based on content.

4.4 Text limits

Text limits should be explicit but adaptable.

A useful specification includes:

Maximum headline lines.
Maximum body lines.
Preferred character range.
Minimum font size.
Overflow policy.
Whether content may be shortened.
Whether additional pages may be created.

For example:

{
"headline": {
"preferredMaxLines": 2,
"absoluteMaxLines": 3,
"overflow": [
"rewrite",
"use-compact-variant",
"request-editorial-review"
]
}
}

Do not rely solely on character counts.

German compound words, different scripts, font metrics, and line-breaking rules can produce very different layouts with identical character counts.

Actual rendered text measurement is necessary.

4.5 Scaling between aspect ratios

Simple proportional scaling is often inadequate.

Consider converting a square social graphic into a vertical story.

If every element is scaled uniformly:

The headline may become too small.
The illustration may occupy the wrong proportion.
The logo may be awkwardly positioned.
The composition may lose its hierarchy.

Use semantic adaptation instead.

Preserve:

Content priority.
Logo relationship.
Visual focal point.
Brand geometry.
Relative hierarchy.

Allow changes to:

Column count.
Line breaks.
Image crop.
Element stacking.
Supporting text placement.
Recommended format strategy

Define a small number of layout families:

Square.
Portrait.
Landscape.
Document.
Presentation.

Each family can support multiple exact sizes.

A square composition should not be considered the universal source layout.

4.6 Rigid templates versus flexible rules
Approach Advantage Disadvantage
Fully fixed template Highly predictable Repetitive and inflexible
Template with flexible slots Good balance of consistency and control Requires slot-management logic
Rule-based composition Greater creative freedom Harder to validate
Unrestricted generation Maximum apparent flexibility High risk of brand drift

Recommendation: Use fixed frames, flexible page types, and rule-based composition inside designated regions.

This provides a sensible compromise between reliability and creative diversity.

4.7 Detecting monotony

A template set has become monotonous when:

Every headline occupies the same position.
Every illustration has the same scale.
All posts use the same visual metaphor.
Every page has similar density.
Color distribution barely changes.
Different messages produce nearly identical compositions.
Users can identify the template more easily than the content.
Proposed diversity monitoring

For each output, record:

Page type.
Layout variant.
Dominant color.
Image category.
Headline placement.
Content density.
Main visual composition.

Review sequences of 10–20 outputs.

This is a suggested operational review window, not a validated scientific threshold.

The goal is to detect overuse of particular combinations.

Do not maximize visual diversity indiscriminately. Variation must remain appropriate to the content and brand.

5. Machine-Readable Formats
   5.1 Design Tokens Community Group specification

Reference version: 2025.10
Publication date: 28 October 2025
Status: Stable Community Group specification, not a W3C Recommendation.

Official specification: Design Tokens Technical Reports 2025.10

The specification defines a standardized approach to representing design tokens, including typed values, references, and related metadata.

It provides a foundation for exchanging design decisions between tools.

What it is good for
Colors.
Dimensions.
Typography-related values.
Spacing.
Borders.
Shadows.
References between tokens.
Themes and related design values.
What it does not solve

It is not a complete language for describing:

Editorial page types.
Content semantics.
Art direction.
Brand strategy.
Creative variation.
Image-generation instructions.
Narrative sequencing.
Complete page-layout behavior.

These require additional structures.

5.2 Style Dictionary

Reference generation: Style Dictionary 5.x, with documentation and repository material available in 2026.

Official documentation: Style Dictionary

Style Dictionary is a transformation and build tool.

It takes structured design tokens and generates representations for different platforms.

Its transformations can modify:

Token names.
Values.
Attributes.

For example, a dimension token may be converted into a platform-specific unit.

Recommended role

Use Style Dictionary as a conversion layer.

Do not make its output format the authoritative source of your kit.

Maintain a canonical token representation and generate:

CSS variables.
JavaScript constants.
Renderer-specific values.
Other platform formats.

Version-lock the exact Style Dictionary release in production builds.

5.3 Tokens Studio

Reference: Tokens Studio for Figma, documentation available in 2026.

Official documentation: Tokens Studio documentation

Tokens Studio provides design-token management within Figma and supports JSON-based workflows.

It is useful when importing a system that designers maintain in Figma.

However, conversion to Figma's native variables is not lossless.

Tokens Studio documents limitations involving:

Unsupported token types.
Composite values.
Gradients.
Certain unit representations.
Variable limits.
Recommended role

Treat Tokens Studio as an import/export integration.

Do not assume that every token can be represented identically as a native Figma variable.

5.4 Figma variables

Reference: Figma variables and modes, documentation available in 2026.

Official documentation: Figma variables

Figma variables support reusable values and context-dependent modes.

Its current English documentation describes six variable types:

Color.
Number.
String.
Boolean.
Timing.
Easing.

Variables can be used to manage different contexts, such as light and dark themes or different layout sizes.

Limitations

Figma variables are not a complete representation of:

Composite typography systems.
Full page templates.
Image style.
Editorial rules.
Creative constraints.

Figma styles, components, and layout structures remain important.

Import recommendation

Import:

Variables.
Styles.
Components.
Layout information.
Relevant example designs.

Then translate these into your canonical kit.

5.5 CSS custom properties

Reference: CSS Custom Properties, browser-platform documentation current in 2026.

Official documentation: MDN: Using CSS custom properties

CSS custom properties are useful for web-based rendering.

For example:

:root {
--brand-background: #fff8ed;
--brand-text: #172b4d;
--brand-accent: #ff7452;
--spacing-base: 8px;
}

They support reuse, inheritance, and context-dependent styling.

However, CSS custom properties do not themselves describe brand meaning, editorial rules, or page-type semantics.

They should therefore be generated from the canonical kit rather than treated as the entire kit.

5.6 Recommended format architecture

Use several complementary files rather than inventing one enormous schema.

design-kit/
manifest.json
tokens/
colors.json
typography.json
spacing.json
assets/
logo-primary.svg
logo-inverse.svg
signature-shape.svg
formats/
social-square.json
social-portrait.json
document-a4.json
presentation-16x9.json
page-types/
cover.json
statement.json
explanation.json
comparison.json
data.json
closing.json
guidance/
brand-character.md
imagery.md
composition.md
prohibited-patterns.md
examples/
positive/
negative/
validation/
rules.json
provenance/
sources.json

This structure is a proposed product architecture.

It is not an established industry standard.

Why separate the files?

Different information has different processing requirements.

Information Recommended representation
Design values DTCG-compatible JSON
Format dimensions JSON
Layout constraints JSON or a typed schema
Brand personality Markdown
Art direction Markdown plus reference images
Logo artwork SVG or other approved vector asset
Positive examples Images plus metadata
Negative examples Images plus explanations
Validation rules JSON and executable tests
Source provenance Structured metadata
5.7 Formats for AI models

An AI model benefits from a compact, task-specific representation.

Do not necessarily send the entire kit to the model.

For a social graphic, the assistant might receive:

Relevant tokens.
The selected format.
The selected page type.
The brand-character summary.
Image-style rules.
Two positive examples.
Relevant prohibitions.

For a multi-page report, it would additionally receive:

Page-type definitions.
Editorial rhythm rules.
Typography and document layout.
Chart conventions.

This is a form of task-specific context selection.

Recommended conversion pipeline

Import → Normalize → Validate → Store → Compile → Generate

The normalization stage should:

Resolve aliases.
Convert units.
Map colors to semantic roles.
Identify unsupported values.
Preserve original values and provenance.
Flag ambiguous conversions.

Avoid silent substitutions.

If a font, gradient, or layout property cannot be represented accurately, preserve the original information and mark the conversion as incomplete.

6. Making AI Follow a Design System
   6.1 The evidence base is emerging

There is a growing body of research on AI-assisted design generation, but comparatively little mature evidence establishing which prompting method best preserves brand identity across all communication formats.

A relevant study by Hsieh and Wang (2026) compared different forms of design information in retrieval-augmented UI generation.

The researchers examined:

Plain text.
Structured CSS.
Structured natural-language guidance.
A baseline without retrieval augmentation.

They reported improved brand alignment from retrieval augmentation, but the relative effectiveness of information formats varied depending on the evaluation criterion.

The structured natural-language guide performed best on one CSS recall measure, while participants preferred outputs associated with plain-text guidance.

Important limitation: This was a small, domain-specific study of UI generation. It does not establish a universal ranking for social graphics, documents, or image-generation models.

6.2 Tokens versus prose

Tokens and prose solve different problems.

Tokens are best for exact values

Examples:

Color.
Font size.
Margin.
Logo dimensions.
Border radius.
Grid spacing.
Prose is best for qualitative judgment

Examples:

“Use imagery that feels authentic rather than staged.”
“Favor clarity over decoration.”
“Avoid overly playful illustrations for technical reports.”
“Use strong asymmetry for expressive cover designs.”
Examples are best for visual interpretation

Examples help communicate:

Composition.
Image style.
Visual density.
Mood.
Relationships between elements.

Recommendation: Combine all three.

Do not expect a list of tokens to communicate an entire visual identity.

Equally, do not expect prose to guarantee exact numerical compliance.

6.3 Positive and negative examples

Positive examples show the assistant what successful output looks like.

Negative examples show what violates the intended design language.

A negative example should include an explanation.

For example:

Incorrect: The illustration uses glossy 3D rendering, although the brand requires flat geometric illustration.

Or:

Incorrect: The headline overlaps the protected logo area.

Negative examples are particularly useful when a brand's rules involve subtle exclusions.

However, avoid flooding the model with unrelated negative examples.

Select examples relevant to the current task.

6.4 Reference images

Reference images can convey visual information that is difficult to express verbally.

They are especially useful for:

Illustration style.
Photography treatment.
Composition.
Texture.
Color relationships.
Visual density.

But a reference image is not a reliable substitute for deterministic constraints.

An image-generation model may reproduce the general appearance while changing:

Logo details.
Text.
Geometry.
Alignment.
Relative proportions.
Recommended division of responsibility

Use generative image models for:

Illustrations.
Photographic concepts.
Background artwork.
Visual metaphors.

Use deterministic rendering for:

Logos.
Typography.
Charts.
Tables.
Fixed frames.
Page numbers.
Precise diagrams.
Text-heavy graphics.

This is a proposed engineering safeguard, not a claim that every image model fails on these elements.

6.5 Component libraries and constrained generation

For repeated elements, use actual components.

Examples:

Logo component.
Quote block.
Chart legend.
Callout.
Footer.
Page number.
Source note.

The AI should select and configure these components rather than recreate them.

A constrained rendering system can enforce:

Allowed font families.
Allowed colors.
Minimum margins.
Protected regions.
Maximum text sizes.
Aspect ratios.
Component geometry.

This reduces dependence on the model remembering every rule.

6.6 Common failure patterns
Failure Likely cause Countermeasure
Wrong brand colors Model approximates colors Apply exact tokens in renderer
Distorted logo Model regenerates artwork Insert approved logo asset
Text overflow Content length exceeds available space Measure text and reflow
Inconsistent illustration style Broad or ambiguous art direction Use reference images and style constraints
Excessive repetition Same template repeatedly selected Track and diversify composition choices
Brand drift Rules interpreted inconsistently Validate against kit
Unreadable contrast Colors selected aesthetically Check rendered contrast
Incorrect chart colors No semantic data palette Use dedicated chart tokens
Layout changes across formats Naive proportional scaling Recompose for each aspect ratio
Inconsistent document pages Pages generated independently Use page-type and sequence rules
6.7 A robust generation pipeline

I recommend six stages.

Stage 1: Interpret the communication task

Determine:

Audience.
Main message.
Format.
Content type.
Required visual elements.
Appropriate expressive mode.
Stage 2: Select the design context

Load:

Relevant kit version.
Format.
Page type.
Tokens.
Art-direction rules.
Examples.
Stage 3: Plan the composition

Generate a structured composition plan.

For example:

{
"pageType": "statement",
"hierarchy": [
"headline",
"illustration",
"supporting-text"
],
"visualConcept": "interconnected geometric forms",
"layoutVariant": "asymmetric-left",
"backgroundRole": "background.primary"
}

Stage 4: Generate creative assets

Create the illustration, photograph, or other message-specific visual.

Stage 5: Render deterministically

Place:

Text.
Logo.
Fixed frame.
Graphic.
Supporting elements.
Stage 6: Validate and revise

Run automated checks and visual review.

Revise only the parts that fail.

This is more controllable than repeatedly asking a model to regenerate an entire page.

6.8 Validation categories

Separate validation into three groups.

Hard constraints

Correct dimensions.
Correct logo.
Approved colors.
No text overflow.
No protected-zone violations.

Soft constraints

Appropriate density.
Good visual hierarchy.
Suitable image style.
Balanced composition.

Creative quality

Relevance.
Originality.
Clarity.
Visual interest.

Hard constraints should generally be tested programmatically.

Soft constraints and creative quality require human judgment or carefully calibrated model-assisted review.

7. Deriving a System from Existing Material
   7.1 Start with a source inventory

A derived kit should not treat every existing artifact as equally authoritative.

Recommended source hierarchy:

Official brand guidelines.
Current design-system files.
Approved templates.
Recent professionally produced materials.
Website styles.
Social media publications.
Older or inconsistent materials.

This hierarchy is a proposed default. An organization may designate different authoritative sources.

7.2 Extracting colors
Websites

Inspect:

CSS custom properties.
Stylesheets.
Design tokens.
Computed styles.
SVG fills and strokes.
PDFs and presentations

Extract:

Vector fills.
Text colors.
Shape colors.
Theme colors.
Embedded assets.
Images

Use:

Color clustering.
Dominant-color analysis.
Palette extraction.
Region-based sampling.

However, dominant colors are not necessarily brand colors.

A photograph of a forest may make green the dominant color of a publication even when green is absent from the brand palette.

Recommended classification

Separate:

Brand colors.
Semantic colors.
Content-specific colors.
Photographic colors.
Accidental colors.

Only promote a color to the kit after examining its role and recurrence.

7.3 Extracting typography

Possible sources include:

CSS font-family declarations.
Embedded PDF font metadata.
Presentation themes.
Font metadata in editable documents.
Visual font identification.

Exact font identification from raster images is uncertain.

A visually similar typeface is not necessarily the original.

Store:

Identified family.
Evidence source.
Confidence.
Available weights.
Licensing status.
Fallback font.

If the font cannot be identified confidently, mark it as unresolved rather than inventing an exact match.

7.4 Extracting layout patterns

Analyze:

Margins.
Columns.
Alignment.
Logo positions.
Headline regions.
Image proportions.
Whitespace.
Footer structures.
Repeated page types.

Normalize measurements relative to canvas dimensions.

For example, an 80-pixel margin on a 1,000-pixel canvas corresponds to 8% of the width.

Normalized measurements make it easier to compare differently sized artifacts.

However, proportional measurements should not automatically become final layout rules.

A4 documents, social graphics, and presentations may require different spacing systems.

7.5 Extracting image style

Image style is more difficult to extract than color or typography.

Useful dimensions include:

Photography versus illustration.
Realistic versus stylized.
Flat versus dimensional.
High versus low detail.
Saturation.
Contrast.
Lighting.
Perspective.
Texture.
Subject treatment.
Background complexity.

The assistant should generate a provisional art-direction profile.

For example:

Editorial photography with natural light, restrained saturation, authentic environments, and minimal artificial staging.

Then compare the description against representative examples.

7.6 Separating deliberate choices from accidents

This is one of the most important steps.

A repeated characteristic may reflect:

A deliberate brand rule.
A tool default.
A designer's habit.
A temporary campaign.
An outdated template.
A production limitation.

Frequency alone cannot establish intent.

Recommended evidence model

For each inferred rule, store:

Source.
Frequency.
Recency.
Consistency.
Whether it appears in official guidance.
Confidence.
Human approval status.

Example:

{
"rule": "headlines-left-aligned",
"evidence": {
"observed": 14,
"total": 18
},
"confidence": "medium",
"status": "inferred",
"requiresApproval": true
}

The numerical example is illustrative.

Resolve inconsistencies explicitly

If the website uses one font and recent presentations use another:

Identify the relevant dates.
Check whether a rebrand occurred.
Determine which source is authoritative.
Ask the user to select the intended direction if necessary.
Preserve the conflict in provenance metadata.

Do not silently merge inconsistent systems.

7.7 Legal considerations

For a product operating in Germany and the EU, several distinctions matter.

Fonts

A font's appearance, software files, and licensing conditions are separate issues.

A font may be visible on a website without being licensed for:

Redistribution.
Embedding.
Server-side rendering.
Commercial document generation.
Use in a hosted design service.

Check the applicable license for each intended use.

Open-source font licenses, including the SIL Open Font License, may permit broad use but still impose conditions.

Logos

Public visibility does not imply permission to reproduce or modify a logo.

Trademark rights and copyright may apply.

A user who owns or is authorized to use a brand's assets may have broader rights than a third party copying those assets.

Existing materials

Extracting design characteristics from documents is different from copying protected illustrations, photographs, or layouts.

The legal assessment depends on the source, intended use, contractual terms, and applicable law.

Recommended product safeguards
Record the origin of every imported asset.
Store license information.
Distinguish user-provided assets from automatically extracted assets.
Avoid redistributing font files without appropriate rights.
Require confirmation of rights for third-party brand assets.
Preserve attribution requirements where applicable.

These are risk-management recommendations, not a substitute for legal advice.

8. Creating a System from Scratch with a Non-Designer
   8.1 Begin with communication needs

A common mistake is starting with color preferences.

Instead, establish what the brand needs to communicate.

Recommended opening questions:

Who should recognize this project?
What kinds of content will it publish?
What should the audience understand or feel?
Which three adjectives should describe the brand?
Which three adjectives should not describe it?
Which existing brands feel appropriate?
Which existing brands feel inappropriate?
Should the identity be restrained or expressive?
Should it feel established or experimental?
What must remain recognizable across all formats?

Avoid asking the user to invent design terminology.

Use visual comparisons and ordinary language.

8.2 Attribute exercises

Ask the user to choose between contrasting attributes.

Examples:

Dimension Direction A Direction B
Personality Serious Playful
Visual density Minimal Rich
Geometry Organic Geometric
Typography Traditional Contemporary
Color Restrained Vibrant
Composition Symmetrical Asymmetrical
Imagery Documentary Conceptual
Tone Institutional Personal

These are not necessarily binary choices.

A slider or comparative selection can capture nuance.

The purpose is to reveal preferences and trade-offs.

8.3 Mood boards

A mood board should explore coherent directions rather than display random attractive images.

For a short session, I recommend showing three distinct directions.

For example:

Minimal and editorial.
Warm and approachable.
Bold and geometric.

Each direction should include:

Typography.
Color.
Composition.
Imagery.
One realistic application.

Three directions are a practical facilitation heuristic, not an empirically established optimum.

Too many options can make comparison difficult, while a single option gives the user little opportunity to express preference.

8.4 Compare actual applications

Do not ask the user to choose solely between color palettes.

Show the same message in each proposed visual direction.

For example:

Five practical ways to improve software quality.

Create three different social graphics using that headline.

This helps the user evaluate the visual system in context.

It also prevents the decision from being dominated by an attractive but unrepresentative mood-board image.

8.5 Recommended decision sequence

A short design session should follow this order:

Communication goals.
Brand attributes.
Visual directions.
Preferred direction.
Typography.
Color.
Signature geometry.
Image style.
Frame and page types.
Test outputs.

The sequence moves from meaning to execution.

It also reduces the risk of selecting colors or fonts that conflict with the desired brand character.

8.6 A 45–60-minute workflow

The following is a proposed product workflow.

Time Activity Output
0–10 min Goals and attribute interview Brand-character profile
10–20 min Compare three visual directions Preferred direction
20–30 min Refine typography and color Initial identity tokens
30–40 min Choose shape and imagery rules Visual grammar
40–50 min Generate sample applications Two or three test outputs
50–60 min Review and finalize Kit version 1.0

The workflow should remain flexible.

Some users may need more time to choose a direction. Others may arrive with strong preferences.

8.7 What the assistant should produce

At the end of the session:

A concise brand-character statement.
A small color system.
Approved typography.
A signature geometric vocabulary.
Image-style guidance.
One or two initial formats.
Several example outputs.
A machine-readable kit.
A list of unresolved decisions.

Do not require the user to complete an extensive brand-strategy exercise before producing anything useful.

A working prototype often makes preferences easier to articulate.

9. Maintenance
   9.1 Version the kit as a production dependency

Every generated artifact should record the kit version used to create it.

For example:

{
"projectId": "example-project",
"designKitVersion": "1.2.0",
"formatId": "social-square-primary",
"pageType": "statement",
"rendererVersion": "2.4.1"
}

These identifiers and versions are illustrative.

9.2 Semantic versioning

A useful convention is:

Major version: Changes that substantially alter the visual identity or break compatibility.

Minor version: New page types, formats, or backward-compatible capabilities.

Patch version: Corrections that preserve intended behavior.

For example:

1.0.0: Initial kit.
1.1.0: Adds presentation formats.
1.1.1: Corrects a logo clear-space rule.
2.0.0: Introduces a substantially different identity.

This is a proposed application of semantic-versioning principles.

9.3 Reproducibility requires more than a kit version

For deterministic output, preserve:

Kit version.
Asset versions.
Renderer version.
Font files or exact font identifiers.
Layout data.
Source content.
Export settings.

For generative imagery, also preserve:

Model identifier.
Model version where available.
Prompt.
Reference images.
Generation parameters.
Random seed where supported.
Generated image asset.

Even with a seed, exact regeneration may not be guaranteed across model or infrastructure changes.

Recommendation: Preserve the final generated creative assets if exact historical reproduction matters.

Do not rely on future regeneration alone.

9.4 Visual regression testing

Visual regression testing compares a rendered output against a previously approved reference.

Playwright provides screenshot comparison functionality for browser-rendered content.

Its documentation warns that differences in operating systems, browser versions, fonts, and rendering environments can affect comparisons.

For your system, use visual regression tests for:

Fixed frames.
Logo placement.
Typography.
Margins.
Page numbering.
Reusable components.
Export behavior.

Do not require pixel-identical matches for newly generated illustrations.

Instead, test their placement and constraints separately.

9.5 Drift monitoring

Brand drift occurs when successive outputs gradually move away from the intended design language.

Possible indicators include:

Unapproved colors.
New font families.
Inconsistent logo placement.
Increasingly complex decoration.
Unrelated illustration styles.
Inconsistent chart conventions.
Repeated violations of preferred hierarchy.

Maintain a small set of reference outputs.

Periodically compare new work against them.

Suggested review cadence

For an actively used small project:

Automated validation: every generation.
Lightweight visual review: after approximately 10–20 outputs.
Kit review: every three months or after a major change.
Full identity review: when business positioning or communication needs change.

These are proposed operational intervals, not empirically established standards.

9.6 Updating without breaking existing formats

Use compatibility checks before releasing a kit update.

For example:

Does every existing page type still resolve its tokens?
Are all referenced fonts available?
Do approved color pairs still meet contrast requirements?
Do logos still fit their designated regions?
Do text layouts still fit?
Are existing output formats supported?

Generate a representative test suite before publishing the new kit.

Recommended test matrix

Include at least:

Short headline.
Long headline.
Dense body text.
Illustration-heavy composition.
Data visualization.
Multi-page document.
Dark-background variant.
Narrow aspect ratio.

If a kit update breaks an existing format, either provide a migration or introduce a new major version.

10. Recommended Product Architecture

The preceding findings suggest a clear implementation strategy.

10.1 Treat the kit as a contract, not a prompt

The design kit should be authoritative structured data.

Prompts should be generated from it.

This prevents the assistant from relying on a long, loosely interpreted brand description.

10.2 Separate four production responsibilities
Brand system

Stores:

Identity.
Tokens.
Assets.
Rules.
Formats.
Examples.
Creative planner

Decides:

Page type.
Content hierarchy.
Visual concept.
Layout variant.
Appropriate imagery.
Renderer

Enforces:

Dimensions.
Typography.
Grid.
Logo placement.
Asset placement.
Export.
Validator

Checks:

Hard constraints.
Accessibility-related properties.
Visual consistency.
Output quality.

This division makes the system easier to debug and extend.

10.3 Start with a narrow format set

For an initial product, I recommend:

Square social graphics.
Portrait social graphics.
A4 documents.
Multi-page social carousels.

Add presentations and video after the core kit and generation pipeline are reliable.

The underlying architecture should anticipate motion, but the initial kit does not need comprehensive animation specifications.

10.4 Build three kit-creation workflows
Workflow A: Import an existing design system

Inputs:

Design tokens.
Figma assets.
Existing brand guidelines.
Approved logos.

Output:

Normalized kit.
Missing-rule report.
Communication-specific extensions.
Workflow B: Derive from existing material

Inputs:

Website.
PDFs.
Presentations.
Images.
Existing social posts.

Output:

Proposed kit.
Evidence and confidence for inferred rules.
Conflicts requiring resolution.
Sample outputs.
Workflow C: Create from scratch

Inputs:

Short interview.
Attribute comparisons.
Visual preferences.
Example content.

Output:

Initial kit.
Several test applications.
Editable design decisions.

All three workflows should produce the same canonical kit structure.

10.5 Minimum viable validation

Before releasing an output, the system should verify:

Correct format dimensions.
Approved logo asset.
Approved font families.
Approved colors.
Safe-zone compliance.
No text clipping.
Acceptable text contrast.
Correct page-type structure.
No missing assets.
Successful export.

A second review can evaluate art direction and creative quality.

10.6 The most important design decision

Your product should distinguish between:

Identity consistency: Does this look like the same project?

Creative appropriateness: Does this particular graphic communicate its message effectively?

These are related but different objectives.

A system that optimizes only consistency may produce monotonous output.

A system that optimizes only creativity may lose its identity.

The best architecture makes identity constraints explicit while allowing the creative planner to choose appropriate compositions.

11. Evidence, Conventions, and Open Research Questions

The following distinctions are important when translating this report into product requirements.

Claim or recommendation Evidence status
Distinctive assets can be measured through brand associations Established research and practitioner methodology
Shape-based assets outperform colors on average in the cited 2026 sample Peer-reviewed empirical evidence
A brand needs exactly three recognition anchors Not established; practical heuristic
Consistent grids can support varied compositions Established design practice
Communication design needs additional rules beyond UI tokens Strong practitioner and systems evidence
DTCG 2025.10 provides a stable token interchange foundation Published specification
DTCG tokens can express complete editorial art direction Not supported
Retrieval-augmented design guidance can improve AI brand alignment Emerging empirical evidence
Structured tokens always outperform prose Not established
Reference images improve every model's brand fidelity Not established universally
Deterministic rendering improves enforceability of exact layout rules Strong engineering rationale
Three visual directions are optimal for non-designers Practitioner heuristic
A 45–60-minute session is sufficient for every brand Not established
Versioning and regression tests improve reproducibility Established software-engineering practice
Research gaps

Several questions would benefit from controlled product experiments.

1. How many brand cues are necessary?

Test whether recognition differs when outputs preserve:

Logo only.
Logo and typography.
Logo, typography, and signature shape.
Full design kit.

2. Which guidance representation works best?

Compare:

Prose only.
Tokens only.
Tokens plus prose.
Tokens, prose, and reference images.

Measure both rule compliance and perceived brand consistency.

3. How much variation is desirable?

Test sequences of outputs with different degrees of layout variation.

Measure:

Brand recognition.
Perceived freshness.
Message comprehension.
User preference.

4. Can automated evaluators reliably detect brand drift?

Compare automated judgments with evaluations from designers and target audiences.

5. Which imported characteristics are genuinely intentional?

Compare automatically inferred rules with the decisions of the brand's original designers or owners.

These experiments would provide product-specific evidence that existing research cannot fully supply.

12. Final Recommendations

For the assistant you are building, I would prioritize the following decisions.

Priority 1: Establish a canonical kit format

Use DTCG-compatible tokens for design values and separate structured files for formats, layouts, and rules.

Priority 2: Implement fixed frames with flexible composition

Lock identity-critical elements while allowing the assistant to design the content area for each message.

Priority 3: Build a small library of semantic page types

Start with:

Cover.
Statement.
Explanation.
Comparison.
Data.
Closing.

Avoid building dozens of narrowly defined templates.

Priority 4: Keep exact design decisions out of image generation

Use approved assets and deterministic rendering for logos, typography, grids, and other precise elements.

Priority 5: Make kit derivation evidence-aware

Store provenance and confidence for every inferred design rule.

Distinguish approved decisions from automatically inferred patterns.

Priority 6: Make consistency measurable

Validate technical rules automatically and review brand recognition and creative quality separately.

Priority 7: Preserve historical reproducibility

Version kits, assets, renderers, and generated creative content.

Priority 8: Design for gradual expansion

Add presentations and video as new applications of the same identity system.

Do not require every small project to define motion behavior before it needs it.

Overall conclusion

The most promising model is neither a conventional brand manual nor a collection of fixed templates.

It is a small, executable visual identity system.

Its purpose is to preserve the distinctive characteristics of a project while allowing new communication designs to emerge from each message.

The most important principle is:

Keep the identity stable, the composition adaptable, and the creative content specific to the message.

That principle should guide the kit format, the AI workflow, and the validation architecture.

References

APA-style references. Specifications and documentation are identified by the publication date or version available in the cited source. Where a source does not provide a clear publication date, “n.d.” is used.

Research and theoretical foundations

Ehrenberg-Bass Institute for Marketing Science. (n.d.). Distinctive assets measurement. https://assets.marketingscience.info/distinctive-asset-measurement.pdf

Hsieh, Y.-H., & Wang, H.-H. (2026). Optimizing retrieval-augmented generation-assisted user interface generation: A comparative study on data standardization for brand visual consistency. Engineering Proceedings, 120(1), Article 37. https://doi.org/10.3390/engproc2025120037

Phua, P., Bali, L., Anesbury, Z., & Sharp, B. (2026). Shape-based assets are strongest: Benchmarking distinctive brand asset performance across industries. International Journal of Advertising. https://doi.org/10.1080/02650487.2026.2637295

Romaniuk, J. (2018). Building distinctive brand assets. Oxford University Press.

Brand and communication design systems

Canonical. (n.d.). Canonical Design. https://design.ubuntu.com/

Canonical. (n.d.). Our brand values. https://design.ubuntu.com/brand/

Dropbox. (n.d.). Dropbox brand guidelines. https://brand.dropbox.com/

Dropbox. (n.d.). Imagery. https://brand.dropbox.com/imagery

Dropbox. (n.d.). Logo. https://brand.dropbox.com/logo

Dropbox. (n.d.). Motion. https://brand.dropbox.com/motion

GitHub. (2026). GitHub brand toolkit. https://brand.github.com/

GitHub. (2026). Brand in action. https://brand.github.com/brand-in-action

GitHub. (2026). Social. https://brand.github.com/brand-in-action/social

GitHub. (2026). eBooks. https://brand.github.com/brand-in-action/eBooks

IBM. (2026). IBM Design Language. https://www.ibm.com/design/language/

IBM. (n.d.). Layout: Overview. https://www.ibm.com/design/language/layout/overview/

IBM. (n.d.). Layout: Tips and techniques. https://www.ibm.com/design/language/layout/tips-and-techniques/

IBM. (n.d.). Data visualization: Design basics. https://www.ibm.com/design/language/data-visualization/design/basics/

U.S. General Services Administration. (n.d.). U.S. Web Design System. https://designsystem.digital.gov/

U.S. General Services Administration. (n.d.). Templates. https://designsystem.digital.gov/templates/

Specifications and technical documentation

Design Tokens Community Group. (2025, October 28). Design Tokens Technical Reports 2025.10 [Final Community Group Report]. https://www.designtokens.org/tr/2025.10/

Design Tokens Community Group. (2025, October 28). Design Tokens specification reaches first stable version. World Wide Web Consortium. https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/

Figma. (n.d.). Overview of variables, collections, and modes. https://help.figma.com/hc/en-us/articles/14506821864087-Overview-of-variables-collections-and-modes

Figma. (n.d.). Guide to variables in Figma. https://help.figma.com/hc/en-us/articles/15339657135383-Guide-to-variables-in-Figma

Mozilla. (2026). Using CSS custom properties (variables). MDN Web Docs. https://developer.mozilla.org/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties

Playwright. (n.d.). Visual comparisons. https://playwright.dev/docs/test-snapshots

Style Dictionary. (n.d.). Design tokens. https://styledictionary.com/info/tokens/

Style Dictionary. (n.d.). Transforms. https://styledictionary.com/reference/hooks/transforms/

Tokens Studio. (n.d.). Variables skipped on export. https://docs.tokens.studio/figma/export/variables-skipped

World Wide Web Consortium. (2024, December 12). Web Content Accessibility Guidelines (WCAG) 2.2 [W3C Recommendation]. https://www.w3.org/TR/WCAG22/
