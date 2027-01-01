# Research Prompt: website design derived from a design system

**For:** the skill that creates a design system and derives a website design from it: theme values, written rules and approved sample pages, which a coding agent then rebuilds in the framework of the website project.
**Why research helps:** the first five prompts cover posts, graphics and documents on fixed canvases. Websites appear there only as a source for colors and fonts. Page structure, type and spacing that adapt to the screen, light and dark themes, and interactive states are not covered.
**Already covered, so not asked again:** recognition, minimal kits, token formats, deriving a system from existing material and the interview with a non-designer, all in `design-systems-for-generated-output.md`.

Paste the prompt below into a deep-research AI tool. Save the response as `docs/research/research-result-website-design-by-<tool>.md`.

---

```text
─────────────────────────────────────────────
Research prompt: website design derived from a design system
─────────────────────────────────────────────
You are a research analyst with expertise in web design, brand design, accessibility and AI-assisted front-end work. I am building an AI assistant that helps non-designers create a design system for a person, a project or a company. From this system it derives a website design in three parts: theme values as CSS custom properties for light and dark, written rules, and a few static sample pages in HTML and CSS that the user approves. A coding agent then rebuilds the approved pages in any framework. The assistant works for many brands and languages, so keep recommendations independent of a particular visual style and framework. Content-heavy websites (home page, product or project pages, articles, documentation) matter most; web apps and online shops are out of scope.

Provide a comprehensive, well-structured report using headers to separate these areas:

1. FROM BRAND TO WEBSITE
   How organizations carry a brand look into websites without making them generic: signature shapes, type, color proportion, imagery, icons. What has to stay constant between print, social media and web, and what has to change. Analyze at least five public design systems or brand guidelines that cover both brand and website, with links.

2. THE SMALLEST COMPLETE WEB THEME
   The set of values a content website needs: color roles (surfaces, text, borders, links, accent and text on accent, focus, status, code), type roles, spacing, corners, shadows, motion. Compare the role names of widely used systems and frameworks, and say which roles nearly all of them share. What can be left out for a small website.

3. LIGHT AND DARK
   How to derive a dark theme from a brand palette, and a text-safe variant of a brand color that is too light or too saturated for text. Methods (OKLCH lightness steps, tonal palettes, contrast-driven scales), their limits, and treatment of logos, images, shadows and elevation. WCAG 2.2 requirements, and the current status of APCA and WCAG 3. When a website should have only one theme.

4. TYPE AND SPACING ACROSS SCREEN SIZES
   Fluid versus stepped sizes, sizes for body and headings on phone and desktop, line length, line height, vertical rhythm, container widths, grids. Effects of zoom and user font size. Long words, languages with longer texts, other scripts and right-to-left. Choosing and loading web fonts: number of files, subsets, fallback metrics, self-hosting and licences.

5. PAGE STRUCTURE
   What evidence and expert practice say about the structure of a home page for a small product family, a personal brand and a company, and of a content page: order of sections, first screen, navigation, calls to action, proof, footer. Variation between sections without losing unity. Separate findings with evidence from habit.

6. COMPONENTS AND STATES
   The components a content website cannot do without, and the states each needs: hover, focus, active, visited, disabled, error, current page. Requirements for focus indicators and target sizes in WCAG 2.2, and reduced motion. How much of this can be shown and judged in static HTML and CSS without scripts.

7. WHAT MAKES AI-MADE WEBSITES LOOK ALIKE
   Documented and widely reported patterns (for example gradients, identical card grids, centred first screens, badges, icon tiles, standard fonts), typical functional flaws, and countermeasures that demonstrably help. Mark which claims rest on studies and which on opinion.

8. LETTING NON-DESIGNERS DECIDE
   How to present website drafts so that people judge the design and not the placeholder content: number and difference of drafts, real content, screen sizes, light and dark, order of questions, how to collect useful feedback. What a home page and a content page must show between them so that the rest of a website can be derived.

9. HANDOVER TO A CODING AGENT
   What helps coding agents reproduce an approved design in another framework: values, component descriptions, reference HTML, screenshots, do's and don'ts. Known formats and their status, for example DESIGN.md, exports of design tools, design tokens mapped to Tailwind CSS v4 or CSS custom properties. Evidence on fidelity and typical losses, and how to compare the built page with the approved one.

10. AUTOMATED CHECKS
   Checks for a rendered web page: contrast in all states and both themes, focus visibility, target size, reflow at 320 px, zoom to 200 percent, overflow, heading order, line length, unused or foreign values, layout shift. Tools with version and licence, and what they cannot find.

Requirements:
- Prefer specifications, official documentation, published guidelines and peer-reviewed research. Label practitioner opinion as such.
- State version and date for specifications and tools, and mark anything you could not verify.
- Distinguish evidence from convention.
- End each section with rules that can be checked, as short as possible.
- Use in-text citations and provide a formatted source list in APA style with links at the end.
- Respond in Markdown.
─────────────────────────────────────────────
```
