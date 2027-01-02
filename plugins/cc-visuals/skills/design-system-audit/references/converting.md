# Converting a system into a draft

Read this before step 3. You take the system over as `design-system` would, but into a draft that nobody uses yet, and without deciding anything for the user.

Read now: `../../design-system/references/import-values.md` for files with values, `../../design-system/references/from-manual.md` for written rules, `../../_shared/import-format.md` for both, and `../../design-system/references/from-visuals.md` for ordinary style sheets and SCSS. They say how it is done. This page says what is different, and goes first where they contradict it.

## 1. The draft

- **A folder of its own:** `design-system/`, or if that is taken a name that can stay, such as `brand-design/`, because it is not renamed later. An old folder called `design-system/` is material: never write into it. Where the references say `design-system/`, take your folder.
- It is registered nowhere, so that nobody works with two systems.
- **`drafts/audit.md` in it** takes the place of `drafts/basis.md`. The next session has only this file, so it begins with: **draft** or **in use**, in these English words in every language, because other skills look for them; the step that is done last; whether the repository is public, and what was decided about it; the old files with the date of each. Then the answers of the user, each before you act on it; the values used for now (section 2); later the table of the switch with the yes, and each step of it that is done.

## 2. What the references leave to the user

- **Where they ask for a yes** to what is taken or left out, go on without it and list it. It is only a draft.
- **Contradictions are findings.** Take the value that you would recommend, by the order of the sources, by date, or by what finished work uses. Write into `drafts/audit.md` both values, their places, the one used for now, and why. In `import.md` the row becomes a `question`. Nothing of this is decided: the user does it after the report.
- **Ask only what blocks the draft,** such as a file that can't be read.
- **Where they send you to the interview, to directions, or to a step of their own SKILL.md,** come back here. Nobody has asked for a new look.
- **What the format cannot do without,** such as a role that nobody has named, you add as `derived` and list it. Don't add what nobody needs: a missing dark mode is no fault.
- **Fonts:** one without a file is `"installed": true`, and a finding if somebody needs the file. Fetch none for the draft. If the licence is not known, write "unknown", and list it.
- **A token file or rules document that fits the format** stays where it is, and the index names it. It is in use, so you don't edit it: what differs goes into the project's own token file.

## 3. Files that repeat the values

**Every other file from which pieces take their values,** such as a style sheet, a theme or the settings of a tool, gets an entry in `exceptions.json`: kind `copy`, and "not decided yet" as the reason. This comparison finds the contradictions between files, so do it before the report.

- With `compare` for JSON, YAML and custom properties in CSS, with `colors` for ordinary style sheets and scripts, by "Exceptions" in `../../_shared/design-system-format.md`.
- **Name the token that is meant, also if the values differ.** A red that is one digit away from your red belongs to the token of your red. That difference is what you are looking for. Don't leave it out, and don't accept it under `values`.
- **A finished piece gets no entry,** and neither does a script that only draws with a few colors. Files with an entry are left out of the search in finished work, so the drift in them would disappear.
- Files that only a program outside this plugin can read, such as Office templates, get the kind `unread`.

Run `audit --system <index> --project <root> --only exceptions`. What it names as different belongs to the contradictions of section 2. Correct nothing in these files now.

## 4. Load it and look at it

1. Run `validate` until it has no errors, and `check-import` if there is a table.
2. Make the overview sheet, as in step 5 of `../../design-system/SKILL.md`, and check it. It needs the roles for links, visited links and focus, so add them as `derived` if they are missing. Nobody approves it yet, so leave out `--approve`. A font that is neither in the project nor on this computer is replaced in the picture: say so wherever you show it.
3. Open the picture. It shows what lists hide: colors that are nearly the same, text that is too pale, a shape that doesn't fit.
4. Note in `drafts/audit.md` that the draft is complete, and go on with step 4 of the SKILL.md.
