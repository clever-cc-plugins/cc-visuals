# Skill contract

_Last updated: 2027-01-01_

What every skill of this plugin does the same way. The SKILL.md names the steps; this file says how to behave in them.

## Language and address

- Talk to the user in the language they write in, and use the form of address their `CLAUDE.md`, voice guide or `kit.md` asks for. These instructions are English only because they are for you.
- Output is written in the language named in the request, otherwise in the one from the kit's preferences, otherwise in the language of the conversation.
- Numbers, dates, quotation marks and reading direction follow the language of the output. No language is the normal case.
- Don't show the user internal words such as finding codes, slots or role names. Say what is wrong and what you do about it.

## Finding context

Every loaded `CLAUDE.md` can hold a table under `## Context files` with the columns File and Summary. Pick files by what the Summary says, never by file name. More specific `CLAUDE.md` files win over general ones.

| Need              | What the Summary mentions                       |
| ----------------- | ----------------------------------------------- |
| Design kit        | "design kit"; the file is `kit.md`              |
| Design system     | "design system"; the file is `design-system.md` |
| Voice             | brand voice, writing style, tone                |
| Author or company | who they are, products, positioning             |
| Audience          | readers, personas, their goals                  |

Skills tell kit and system apart by these words. The Summary of a design system therefore never contains "design kit", and that of a kit never "design system".

The kit folder is the folder of `kit.md`. If the table names no kit, look for a `kit.json` in the project (not in dependencies or caches) and use it if there is exactly one.

**A kit with a design system** has `system` in its `kit.json`, the path of the index. Before you plan or draw, read the rules of the system as well as `kit.md`: every file the index lists under `rules`. `kit.md` holds what is special to frames, graphics, templates and preferences; for everything else the system decides, with the part on your kind of output under Outputs. Where the two contradict each other and `kit.md` gives no reason for an exception, follow the system and name the place at delivery. If `validate` says that something in the kit `comes from the design system` or that colors and shadows `belong in the design system`, somebody has added it by hand: leave it, and offer `/cc-visuals:visuals-onboarding` to settle where it belongs.

Context files shape tone, audience and look. They are not a source of public content: a detail about people, customers, money, health, contracts or plans goes into an output only if the user named it in the request.

## Unattended runs with `--auto`

With `--auto` in the arguments nobody is there to answer.

- Never ask anything, in no step, and never wait. Skip the feedback question.
- For every open choice take the default, write it down, and name it at delivery in one line each.
- When a default would mean inventing something or publishing something private, leave it out instead.
- Stop only when the work cannot be done: no kit, no browser (for documents: no `uv` or Pango), or a blocking problem that three repairs did not solve. Then say what is missing and which command solves it.

Without `--auto` ask only where a step says so, one question at a time, each with a default.

## The tool

Each SKILL.md contains the complete command under "Tool command". Copy it with its real paths. It prints JSON on standard output.

| Exit code | Meaning                                   | What to do                                                                  |
| --------- | ----------------------------------------- | --------------------------------------------------------------------------- |
| 0         | fine; there may be warnings in `findings` | look at the warnings, go on                                                 |
| 1         | something blocks                          | read `errors` (kit or piece files) or `findings` (the page), repair, repeat |
| 2         | wrong call, or something is not set up    | read the message; for a missing setup see below                             |

`errors` name a field and what is wrong with it. `findings` name a code, page and place; `layout-and-legibility.md` explains every code and its usual repair, for graphics together with `svg-format.md`. For documents all codes stand in `document-format.md`. For fonts, the website theme and pages they stand in `web-pages.md`. Never edit the tool, and never build a way around it with another renderer.

Call the tool as a command of its own, one per call and written out in full: no variables, no `cd`, no pipes, no other command beside it, no script around it. Only then can the user's permission rules recognise it. The one exception is a redirection into a file, `> <file>`, where a reference asks for it. Read files, also those of the plugin, and write and change files of the project with the Read, Write and Edit tools, never with `cat`, `sed` or a script. The tool's source does not have to be read: what it expects stands in `kit-format.md`, `svg-format.md`, `document-format.md` and in the SKILL.md, and `validate` names every mistake.

**When a call is refused,** find out first whether the refusal was about its form, such as variables, several commands in one call or a script. It then says nothing about what the command does, so don't tell the user that downloads or files are blocked. Make the call once more as a plain single command, or with the file tool. If that is refused too, or if the refusal names the action itself, it is the user's decision: say what was refused and what it is needed for, and don't look for another way around it.

## Setup

Run `setup` at the start of a run. It changes nothing. Its report says which browser is used and lists `nextSteps` when something is missing.

- **Library or browser missing:** say that a one-time download is needed (two small npm packages, `playwright-core` for the browser and `axe-core` for checking website pages, and a headless browser of about 300 MB in the home directory) and ask. Only after a yes run `setup --install-library` or `setup --install-browser`. With `--auto`, stop and name the command.
- **System libraries missing:** show the command from the report. Someone with administrator rights has to run it. Never use `sudo` yourself.
- **Warning about the sandbox:** mention it once, go on.

PDF documents need no browser. For them `setup --documents` checks `uv`, the Python packages and the system library Pango.

## When the look has changed

`validate` warns with `look-changed` when colors, fonts, logos or other values of the kit are no longer those that were approved. A token that is only new does not count. Somebody has changed the kit or its design system. `samples --compare` reports the same, one finding for each value.

1. Run `samples --compare`. Exit code 1 is expected here.
2. Look at the `pictures`: `approved` is the picture that was approved, `now` the same page as it is today. Every sample is listed, also one that looks the same.
3. **Summarise, don't list.** One color often gives ten findings, because every role that uses it is named. Say which color, font or logo has changed, old and new, and what depends on it: "The green is darker now. This changes the accent in detail pages and graphics; covers stay the same." Give the paths of the two pictures of each sample that looks different.
4. **If the kit has `system`,** sort every `look-changed` finding by the side that has changed:
   - `tokens.`, `fonts.`, `fallbackFonts` and `logos.` come from the design system, except for tokens in a token file of the kit's own.
   - `worldLogos.` can come from both. Look at the `logos` of this world in the index first. If the approved version is gone from there, or the new one was added, the design system has changed. If the index says the same as ever, the kit now uses another mode, and the colors of the same part have changed too.
   - `worlds.` and `palettes.` come from the design system if a `tokens.` finding has the same old and new value. Otherwise somebody has edited the kit.
5. **Ask once** whether this is the look from now on. After a yes run `samples --approve`. For an edit in a kit with `system` ask instead whether it belongs into the design system, is an exception for this kit, or can go, and offer `/cc-visuals:visuals-onboarding`, which settles it. If both sides have changed, ask for the design system first and then for the kit, and approve only when both are settled, because an approval covers everything.
6. **After a no** the change is taken back where it was made: in the design system by `/cc-visuals:design-system`, in the kit by `/cc-visuals:visuals-onboarding`. Never take it back yourself in passing. The piece waits until that is done, unless the user wants it now with the look as it is; then name this at delivery.

With `--auto` go on with the look as it is now, approve nothing, and name the change at delivery.

## Files

- Write only into the folders the skill names, never into the plugin folder.
- Before changing a file the user may have edited, read it and show the change.
- Never overwrite an earlier output. `new` creates a folder that does not exist yet.
- Graphics in texts are the exception, because one file stays in use for as long as the text does. Before changing them, `adopt` finds out what the user edited, and those edits stay.
- A PDF is made anew from its text, but it replaces an earlier one only when the user has said so. A yes to replacing covers PDFs of this tool. One from another tool, or one with comments by readers, needs a yes of its own.
- In a text of the user, insert only. Never change their sentences.

## Learnings and feedback

- Before anything else, follow the **Recall** section of `learnings-protocol.md`.
- As the last step, unless `--auto` is set, ask once whether the result fits and what should be different next time. Then follow the sections **Writing** and **Confirming**. The tag is `[cc-visuals:<skill>]`.
- With `--auto`, follow only **Writing**, and list what was saved at delivery.
