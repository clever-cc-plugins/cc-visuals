# Skill contract

_Last updated: 2026-12-26_

What every skill of this plugin does the same way. The SKILL.md names the steps; this file says how to behave in them.

## Language and address

- Talk to the user in the language they write in, and use the form of address their `CLAUDE.md`, voice guide or `kit.md` asks for. These instructions are English only because they are for you.
- Output is written in the language named in the request, otherwise in the one from the kit's preferences, otherwise in the language of the conversation.
- Numbers, dates, quotation marks and reading direction follow the language of the output. No language is the normal case.
- Don't show the user internal words such as finding codes, slots or role names. Say what is wrong and what you do about it.

## Finding context

Every loaded `CLAUDE.md` can hold a table under `## Context files` with the columns File and Summary. Pick files by what the Summary says, never by file name. More specific `CLAUDE.md` files win over general ones.

| Need              | What the Summary mentions           |
| ----------------- | ----------------------------------- |
| Design kit        | "design kit"; the file is `kit.md`  |
| Voice             | brand voice, writing style, tone    |
| Author or company | who they are, products, positioning |
| Audience          | readers, personas, their goals      |

The kit folder is the folder of `kit.md`. If the table names no kit, look for a `kit.json` in the project (not in dependencies or caches) and use it if there is exactly one.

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

`errors` name a field and what is wrong with it. `findings` name a code, page and place; `layout-and-legibility.md` explains every code and its usual repair, for graphics together with `svg-format.md`. For documents all codes stand in `document-format.md`. Never edit the tool, and never build a way around it with another renderer.

Call the tool as a command of its own, not chained with other commands and not from a script, so that the user's permission rules can recognise it. Open files of the plugin and write files of the project with the Read and Write tools. The tool's source does not have to be read: what it expects stands in `kit-format.md`, `svg-format.md`, `document-format.md` and in the SKILL.md, and `validate` names every mistake.

## Setup

Run `setup` at the start of a run. It changes nothing. Its report says which browser is used and lists `nextSteps` when something is missing.

- **Library or browser missing:** say that a one-time download is needed (a small npm package, and a headless browser of about 300 MB in the home directory) and ask. Only after a yes run `setup --install-library` or `setup --install-browser`. With `--auto`, stop and name the command.
- **System libraries missing:** show the command from the report. Someone with administrator rights has to run it. Never use `sudo` yourself.
- **Warning about the sandbox:** mention it once, go on.

PDF documents need no browser. For them `setup --documents` checks `uv`, the Python packages and the system library Pango.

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
