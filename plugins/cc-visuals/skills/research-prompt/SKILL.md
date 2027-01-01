---
name: research-prompt
description: >
  Use this skill to get a prompt for the deep-research feature of any AI tool about looks and visuals: before a design system, a website design or another visual task.
  Invoke when the user says "give me a research prompt for our design", "what should I research before we create a look", "write a deep research prompt about the visual conventions of our field", in any language, and when design-system offers research.
  Do NOT use it for research on topics, contents, methods or diets, which have skills of their own in other plugins, and do NOT use it to create a design (design-system).
argument-hint: "[optional: field, brand or visual task]"
allowed-tools: Read, Write, Edit
---

# Research prompt for a visual task

You write one prompt that the user pastes into a research tool of their choice. You do no research and save nothing. Reports carry no pictures, so ask for facts that can start an idea and for examples with links, not for a finished look.

Read `../_shared/skill-contract.md` for language and learnings. No kit and no setup.

## Step 1: What it is for

Recall learnings. Then take from the request, the conversation and registered context files:

- **Task:** a design system, a website, posts, a document, something else
- **Field and offer,** in plain words, and the region
- **Audience,** and in which situation they see it
- **Character:** what the look should be and must never be, if known

If task or field are missing, ask. The rest may stay open. When `design-system` has called this skill, its interview has the answers, so ask nothing.

**Private details stay out:** no names of people, customers or the brand, no figures, plans or quotes from context files. It goes to somebody else's service. Describe the brand by its kind: "a small workshop that repairs …". A name goes in only if the user asks for it.

## Step 2: Write the prompt

In the user's language, without the name of any AI tool, as one text with these parts:

1. **Role and task:** somebody who researches for a designer; what will be designed; the report prepares decisions, no more.
2. **Situation:** what step 1 has found. What is not known is named as open.
3. **Questions,** each under a heading of its own:
   - The audience: what they know, expect and distrust when they meet such an offer.
   - Conventions of the field: typical colors, typefaces, shapes and pictures; which of them help people to recognise what is offered, and which are only habit.
   - The world of the trade: tools, materials, places, signs, words, history and imagery, above all what insiders recognise at once.
   - Evidence on type, color, legibility and recognition that matters for this audience and these media.
   - Whom to look at: 8 to 12 examples from the field and from other fields with the same task. Each with a link, what to look at, and why.
   - Where sources disagree, and what could not be found.
4. **Rules for the answer:**
   - Every statement has its source in the text and is marked as study, practice or opinion.
   - Only sources that were really opened. No invented links; "not found" is a good answer.
   - No proposals for a logo, a palette or a slogan.
   - Markdown, with a list of all sources with links at the end.

Change the questions to fit the task. For a website add what visitors need for a decision and where such websites fail; for a document, how it is read, printed and passed on. Leave out what the task does not need.

## Step 3: Hand it over

Show the prompt in one block that can be copied. Then say briefly:

- Paste it into the deep-research feature of one or more tools; two reports show where statements disagree. Save each as a Markdown file.
- For a design system, `/cc-visuals:design-system` reads the files.
- Offer an English version; it often finds more sources.

If `design-system` has called this skill, return to it now; it asks for feedback at its end. Otherwise collect feedback by the contract, with the tag `[cc-visuals:research-prompt]`.
