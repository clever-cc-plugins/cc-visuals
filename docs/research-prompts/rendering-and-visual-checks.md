# Research Prompt: rendering and visual checks

**For:** the plugin's technical core, which turns designed pages into image, PDF and later video files and checks them.
**Why research helps:** the plugin runs on other people's machines. The rendering path decides which dependencies they must install, whether fonts and vector graphics survive, and which mistakes a program can catch before anyone looks at the result.

Paste the prompt below into a deep-research AI tool. Save the response as `docs/research/research-results-rendering-and-visual-checks-by-<tool>.md`.

---

```text
─────────────────────────────────────────────
Research prompt: rendering and checking generated designs
─────────────────────────────────────────────
You are a senior software engineer with expertise in document and graphics rendering, browser automation, and test automation. I am building an open-source (MIT) plugin for an AI coding assistant. The assistant writes designs as SVG and/or HTML with CSS; local scripts turn them into PNG or JPG images, multi-page PDFs and, later, short animated videos (MP4), and check them automatically. It must run on Linux, macOS and Windows on the machines of non-developers, with as few and as easily installed dependencies as possible, without a paid service.

Provide a comprehensive, well-structured report using headers to separate these areas:

1. SOURCE FORMAT
   SVG, HTML/CSS, or HTML with inline SVG as the source for designs written by an AI: automatic line breaking, layout, reuse of a fixed frame, editing in Inkscape, Illustrator, Affinity and Figma, version control, reliability of model output.

2. RENDERING TO IMAGES
   Compare headless browsers (Playwright, Puppeteer, the installed Chrome or Edge), resvg, librsvg, Inkscape, CairoSVG, Satori and similar tools: fidelity, supported CSS and SVG features, fonts, color, speed, size and installation effort per operating system, license, maintenance status with current version.

3. RENDERING TO PDF
   Browser PDF output, WeasyPrint, Typst, Paged.js, Vivliostyle and SVG-to-PDF tools for (a) short documents with pages of 4:5 for social media and (b) long, structured documents: vector output, font embedding, tagged PDF and PDF/UA, file size, page control.

4. ANIMATION AND VIDEO
   Approaches from the same source: frame-by-frame capture of deterministic HTML animations, web animation APIs, Remotion, Motion Canvas, Manim, HyperFrames and similar tools, encoding with ffmpeg. License terms (including commercial use), determinism, effort, audio and captions.

5. FONTS
   Loading project fonts reliably without installing them system-wide, detecting silent fallback fonts, missing glyphs, variable fonts, embedding and subsetting, licensing questions for bundled fonts.

6. AUTOMATED CHECKS
   Methods and existing libraries to detect text overflow and clipping, overlapping elements, elements outside safe zones, text that is too small at phone width, insufficient contrast on flat areas and on images, wrong fonts, off-palette colors, orphans and widows, near-empty pages. For each: how to implement it, reliability, false positives.

7. REVIEW BY VISION MODELS
   What multimodal models detect reliably in rendered designs and what they miss, suitable image sizes, prompting and rubric patterns, combining them with programmatic checks. Cite evaluations.

8. VISUAL REGRESSION TESTS
   Tools and thresholds for comparing renders across versions and operating systems, handling of anti-aliasing and font differences.

9. PACKAGING
   Running Python and Node tools with minimal setup (e.g. uv, npx), pinned versions, browser downloads, offline use, checking for missing tools and guiding the user through installation, security of rendering untrusted HTML or SVG.

10. RECOMMENDATION
   One recommended stack for images and short PDFs that extends to video and long documents, one lighter alternative, and the trade-offs.

Requirements:
- Base technical claims on official documentation, source repositories, changelogs and issue trackers; link them and state versions and dates.
- State licenses exactly.
- Mark anything you could not verify.
- Include small code examples where they clarify a method.
- Provide a formatted source list with links at the end.
- Respond in Markdown.
─────────────────────────────────────────────
```
