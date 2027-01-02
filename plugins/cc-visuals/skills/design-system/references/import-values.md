# Importing values from a file

Read this when colors, sizes or other values stand in a file: tokens from a design program, a theme, another design system. You write a mapping that says what belongs where; the tool carries the values over and accounts for each, so that none vanishes without a word.

The user never sees mapping or output, but what section 4 names.

## 1. What is in the file?

- **A file in the DTCG standard** whose names fit `design-system-format.md` needs no import: the index points to it. If `validate` refuses it, the import makes a corrected copy.
- **JSON, YAML, CSS with custom properties, and the head of a `DESIGN.md`** are read, whatever their structure. The text of a `DESIGN.md` holds rules: by `from-manual.md`. Ordinary style sheets and SCSS can't be read; take their values from the text by `from-visuals.md`. Ask for Figma files, office themes and swatch files in one of these formats, or as PDF, and for the values of a configuration script such as `tailwind.config.js`, which is never run, as CSS or JSON.
- **The file has to lie in the project.** One from elsewhere is copied to `design-system/original/`, and `sources` says where it came from. Ask first if the repository is public.

Run `values <file>`, and with `--under <path>` look at each group you can't explain by its name. A style sheet that `passedOver` names as imported has to be read as well. Look for documentation of the file: units and the meaning of names stand there. Files that belong together are imported together, also a style sheet per mode; what stays open because they differ is written by hand.

Without a finished system note in `design-system/drafts/basis.md` what is done, so that an interrupted run can go on.

**In a finished system** note it in `drafts/change.md` instead, and copy index, token file of the project and rules document first, by section 2 of `changing.md`. Use the copies wherever these are named below. Mapping, result and its record are `new` on that list. After section 5, and a manual if there is one, go on with section 3 there, not with step 5 of the SKILL.md.

**An import that exists keeps its mapping and its result.** A further one gets names of its own, such as `app-import.json` and `app.tokens.json`, or it replaces the first by section 6.

## 2. Write the mapping

`design-system/import.json`, in the form that "Importing values" in `import-format.md` gives. Go through the groups of `values` in this order:

1. **The palette** to `color.…`, with the names of the file.
2. **Roles** to `role.<world>.<mode>.<role>`, always with `refer`. With `true` the tool finds the palette color of this value. If several have it, name the one that is meant, such as `"refer": "color.<name>"`. Ask which modes and worlds there are if the file does not say it.
3. **Type, spacing, corners, shadows, motion,** as far as the format has a place.
4. **`unit`** only if the file or its documentation says what the bare numbers mean. Otherwise ask.
5. **`leave`** with a reason in the user's language that says what these values are. Keep these lines narrow: a wide one can hide hundreds of colors.

**What the format cannot hold** stays open until you leave it out with the reason: calculations, unknown units, and typography objects that hold family, size and weight in one. If the system needs such a value, write it into the project's own token file or in words into the rules, and compare it with the original.

## 3. Try it

`import-values design-system/import.json --out design-system/given.tokens.json --project <root> --try` writes nothing. **Add `--system <index>` as soon as there is an index,** so at every later import; before that the tool refuses it.

Repeat until nothing is open:

| In the output | What to do                                                                                                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open`        | Each reason says what is missing: a line, a unit, which of two equal colors. Leave nothing out only to get through; if the system needs the value, ask                       |
| `problems`    | The mapping is wrong: a line that fits nothing, two values with one target                                                                                                   |
| `left`        | Compare count and kinds of each line with what you meant to leave out. Look at colors in a line about something else                                                         |
| `resolved`    | References that named no set, and what each was taken for. Check them against the file, those with "other sets have this name too" first, above all with light and dark sets |
| `passedOver`  | Not a value, or set again later. Tell the user what matters in it                                                                                                            |

With exit code 1 something is open or wrong, and nothing is written.

## 4. Show it and write it

Tell the user how many values there are and how many are taken; each group that is left out, with its number and the reason; and the questions, those of one kind together. After the yes run the same command without `--try`.

## 5. Into the system

1. **Index:** under `tokens` first the imported file, then `system.tokens.json` for everything of the project. Each `source` has its entry in `sources`, for the import with `from` and `asOf`.
2. **The imported file is never edited,** not even by a formatter. If the project formats JSON, offer to except this file and its record `given.tokens.generated.json`. Both stay together with the mapping, also in version control.
3. **The project's own file** holds what is missing, such as roles, and what should differ: the same name with `deviates` and the reason. Print values for an imported color stand there as `print.<name>`.
4. Every family in a font token needs its entry in `fonts`, see "Fonts" in the SKILL.md.
5. Run `validate --system <index> --project <root>`. In a new system it still misses roles, fonts and the rules document. Invent nothing to get through. **Contrast before that:** once each mode has its seven roles, the same command names weak pairs for an index in `drafts/` with a rules document of one line and one provisional font.

If there is a manual too, go back to `from-manual.md`. Otherwise character, proportion and use are missing: ask for the gaps by section 4 of `from-visuals.md`, then go on with step 5 of the SKILL.md, without directions from point 2 on. The index of a draft names the imported file as `../../given.tokens.json`.

## 6. The original has a new version

The same import again, as a change by `changing.md`, but **only the tool writes the imported file.** Codes: `../../_shared/import-format.md`.

1. Put a copy of the new file beside the old one, under a free name on the list. It takes the old one's place only after the yes. If the user has replaced it already, leave it and say so. An original that the index names itself has no mapping: let `next.json` name the new file, and go on in `changing.md`.
2. Copy the mapping to `next-import.json`, name the new file there, and work only with the copy. Run section 3 with it, with the real `--out`, `--system <index>` and `--try`. New values are open until a line of the copy takes or leaves them.
3. **Say in words** what `changes` holds: new, changed (old and new) and gone. If the project's own file replaces a changed value with `deviates`, the change has no effect: ask whether the deviation still holds. If nothing has changed, and nobody has edited the imported file, say so, and after a yes update original and real mapping, correct `asOf`, delete what is listed, and end here.
4. **Names that are gone but still used** are listed in the findings with the place. The import would still be written, and the system then refuse to load. Ask for each: another name there, or the old value in the project's own file. Make the change in a copy of that file.
5. **If the imported file was edited by hand,** the tool refuses. `byHand` names the edits. Ask what each was for, and move what should stay into the copy of point 4, with `deviates`. Say what is lost. Only the run of point 7 gets `--replace`, if the user agrees.
6. **Before and after:** import with `next-import.json` and `--out design-system/next-given.tokens.json`, let `next.json` name that file and the copy of point 4, and go on with sections 1 to 3 of `changing.md`. The import also creates `next-given.tokens.generated.json`; list both.
7. **After the yes** note it on the list, as in point 1 of section 4 of `changing.md`. Change the project's own file first, then original and mapping (with the old path), then run the real import with `--system <index>`. Then `validate --system <index> --project <root>`: a name that is new in the original can be one that the project has added itself. Correct `asOf`, and go on with point 2 of that section.

If a name is gone, search texts, graphics and websites for it yourself; the tool doesn't.
