# Research Prompts

Ready-to-paste deep-research prompts that build the knowledge base for cc-visuals. As with cc-chef, the research comes first: skills are designed only after the results are in. All prompts ask for practices that hold regardless of a particular design system.

## Prompts for the first design

| #   | Research prompt                                                                  | Feeds                                                                                 | Best suited tools                                                    |
| --- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | [visual-explanation.md](visual-explanation.md)                                   | Choosing a form for a message, limits per graphic, legibility; used by every format   | Tools with access to scientific databases, plus a general tool       |
| 2   | [self-contained-social-posts.md](self-contained-social-posts.md)                 | Single-image posts, document posts and series, division of labour with the post text  | General deep-research tools, in two or more tools                    |
| 3   | [decorative-and-share-images.md](decorative-and-share-images.md)                 | Decorative social images, og:image and share images, headline on image, AI images     | General deep-research tools                                          |
| 4   | [design-systems-for-generated-output.md](design-systems-for-generated-output.md) | Onboarding, design kit, frames and card types, import and creation of a design system | General deep-research tools                                          |
| 5   | [rendering-and-visual-checks.md](rendering-and-visual-checks.md)                 | Rendering path for image, PDF and video; automated checks                             | Any tool with good web search; technical docs and source code matter |

Prompt 3 belongs to the second stage but is researched now, because it decides how the kit has to treat photos and headlines.

## Prompts for later stages

| #   | Research prompt                        | Feeds                                                                        | Best suited tools                                 |
| --- | -------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------- |
| 6   | [website-design.md](website-design.md) | Design system stage: website theme, sample pages, handover to a coding agent | General deep-research tools, in two or more tools |

## Prompts written later

Supporting graphics for long texts, short explainer videos, designed PDF documents and presentations get their own prompt right before their stage. Platform rules and tools change too fast to research them this early. Prompt 1 already covers the common ground.

## Using a Prompt

1. Open the prompt file.
2. Paste the delimited prompt block into the deep-research feature of an AI tool (Claude, ChatGPT, Gemini, Perplexity, Consensus, Elicit, or similar). Running a prompt in more than one tool is encouraged, especially for prompts 1 and 2.
3. Save the response as Markdown under `docs/research/research-result-<prompt-file-name>-by-<tool>.md`.
4. Once results for all five are in, the design starts from `../skill-ideas.md` and the research files.
