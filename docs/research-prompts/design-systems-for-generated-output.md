# Research Prompt: design systems for generated output

**For:** the onboarding skill and the design kit each project keeps.
**Why research helps:** most design systems describe user interfaces. The plugin needs the part that makes posts, documents and videos recognizable, in a form an AI can apply reliably, and a way to get there for users with a full brand manual as well as for users with nothing but a logo.

Paste the prompt below into a deep-research AI tool. Save the response as `docs/research/research-results-design-systems-for-generated-output-by-<tool>.md`.

---

```text
─────────────────────────────────────────────
Research prompt: design systems an AI can apply
─────────────────────────────────────────────
You are a research analyst with expertise in brand design, design systems, and AI-assisted design. I am building an AI assistant that creates social media images, multi-page documents, graphics and later videos and presentations in the look of the project it works in. Each project keeps a small "design kit" as files: colors, fonts, logo, fixed frames per format, recurring page types, and rules. The frame is fixed; the graphic inside it is designed anew for each message. The kit is imported from an existing design system, derived from existing material, or created from scratch with the user.

Provide a comprehensive, well-structured report using headers to separate these areas:

1. WHAT MAKES A LOOK RECOGNIZABLE
   Evidence and expert practice on distinctive brand assets: color, type, shapes, layout, imagery, logo. How much has to stay constant for recognition, and how much variation is possible or useful. How flexible or dynamic identities solve this.

2. FROM INTERFACE DESIGN SYSTEM TO COMMUNICATION DESIGN
   What user interface design systems lack for social media, documents, video and presentations, and how organizations with public guidelines close the gap. Analyze at least five public brand or design systems that cover communication formats, with links.

3. THE CONTENT OF A MINIMAL KIT
   The smallest set of decisions that yields consistent output: color roles, contrast pairs, type scale per format, spacing, grid and margins, logo placement and clear space, shapes, icon style, image style, data colors, do's and don'ts. What can be left out for a one-person brand.

4. FRAMES, TEMPLATES AND PAGE TYPES
   How to define fixed frames with a free content area: grids, safe zones, slots, limits for text, variants, scaling between aspect ratios. Trade-offs between rigid templates and rules, and signs that a template set has become monotonous.

5. MACHINE-READABLE FORMATS
   Design token formats (W3C Design Tokens Community Group specification and its status, Style Dictionary, Tokens Studio, Figma variables, CSS custom properties), what each can and cannot express, and conversion between them. Formats for describing rules, layouts and examples to AI models.

6. MAKING AI FOLLOW A DESIGN SYSTEM
   What is known about giving large language models design rules: tokens versus prose, positive and negative examples, reference images, component libraries, constraints in code, automated checks. Reported failure patterns and countermeasures.

7. DERIVING A SYSTEM FROM EXISTING MATERIAL
   Methods to extract colors, fonts, layout patterns and image style from websites, PDFs, presentations and images; how to handle inconsistent material; how to separate deliberate choices from accidents; legal limits for fonts and logos.

8. CREATING A SYSTEM FROM SCRATCH WITH A NON-DESIGNER
   Interview questions and exercises designers use (e.g. attributes, contrasts, mood boards, comparing variants), a sensible order of decisions, number of variants to show, and how to reach a usable result in a short session.

9. MAINTENANCE
   Versioning, keeping old output reproducible, reviewing drift, visual regression tests, updating a kit without breaking existing formats.

Requirements:
- Prefer specifications, published guidelines, peer-reviewed research and recognized handbooks. Label practitioner opinion as such.
- State version and date for specifications and tools.
- Distinguish evidence from convention.
- Use in-text citations and provide a formatted source list in APA style with links at the end.
- Respond in Markdown.
─────────────────────────────────────────────
```
