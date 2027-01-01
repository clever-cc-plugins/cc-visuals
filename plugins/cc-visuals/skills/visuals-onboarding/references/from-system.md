# Deriving the kit from a design system

The kit refers to the system and copies nothing: colors, fonts, logos and icons come from there, and a change in the system reaches the kit at once. The fields stand under "A kit with a design system" in `kit-format.md`.

A new kit takes sections 1 to 3 in place of steps 2 to 4 of the SKILL.md. An existing kit is switched over by section 4.

## 1. Read the system

1. Run `validate --system <index> --project <root>`. Errors are repaired in the system and not worked around in the kit: name them, and offer `/cc-visuals:design-system`.
2. Read the index, its token files and every file it lists under `rules`. For the kit, look for the signature shapes, what an opening and what plain text may do, the parts on posts, graphics and documents under Outputs, Do and don't, and the open points.
3. If there is an approved overview sheet, open its picture in `overview/screens/`. It shows how the rules look when they are applied.

Ask nothing that the system answers, such as colors, licences or the recognisable device. An open point of the system is not yours to settle: name it if the kit depends on it.

## 2. Propose which part uses which mode

| Part of the kit | Usual mode                                      | Why                                  |
| --------------- | ----------------------------------------------- | ------------------------------------ |
| bold frames     | `dark`, if the world has it                     | they have to stand out               |
| quiet frames    | `light`                                         | they give way to the content         |
| graphics        | the one of the page around them, mostly `light` | they stand in the middle of a text   |
| documents       | `light`                                         | they are read for longer and printed |

What the user or the skill `design-system` said about modes comes first.

- **The world has one mode only:** every part uses it. A bold frame gets its weight from single roles that this part replaces, for example a strong color of the system as `surface`. Then replace `field`, `text`, `muted`, `accent`, `on-accent` and `line` as well, because the ones of the mode were made for another ground. Values are references to tokens of the system, such as `{role.main.light.accent}`.
- **Worlds:** take those that the pieces of this kit need. The kit need not use all of them.
- **A role is missing** that a frame or a template needs, such as `band`: add it to this part of the world, as a reference to a token of the system.
- **A color, a font or a version of the logo is missing:** it belongs into the system, never into the kit. Ask whether to add it there with `/cc-visuals:design-system`, or do without.
- **The system has no logo or no icons:** then frames, drawings and samples have none either. The name can stand in the frame as text.

Show in a few lines what the kit takes from the system, which part uses which world and mode, what is missing and what is open, and ask for one yes. This takes the place of the report in step 3.

## 3. Write the kit

Choose the folder as in step 4 of the SKILL.md.

1. **`kit.json`:** `system` with the path of the index, `worlds` with a `mode` for each part, `defaultWorld`. No `fonts`, `fallbackFonts`, `logos` or `icons`. `tokens` only for measures that the frames of this kit alone need.
2. **For graphics:** `graphics.font` names a family of the system. `palettes` stay in the kit and refer to tokens of the system: `chart.<name>` for categories, `status.<state>.<mode>.<part>` for states, in the mode of the graphics.
3. **For documents:** the words in `language`, as in step 4 of the SKILL.md.
4. **Letter spacing** that the system gives as a number, as an import does, has no unit: in frames and templates write `letter-spacing: calc(var(--tracking-<use>) * 1em)`. Without `calc` it has no effect; for a document `css-ignored` says so, for a frame nothing does.
5. **`kit.md`** from `../kit-template.md`: only what is special to frames, graphics, templates and preferences. For everything else it names the rules of the system by their path. Don't repeat them, because two copies drift apart.

Run `validate`, tell the user about its warnings as step 4 of the SKILL.md says, and go on with step 5. The device that carries the frames is the signature shape of the system, in the measures its rules give. If something is decided there that should hold for websites and other pieces as well, offer to add it to the system.

## 4. Switch an existing kit over

Only when the user wants it: offer it once, never do it unasked. The kit in use and the design system both stay as they are until the yes; everything is tried in copies.

1. **Read the system** by section 1.
2. **List what the kit uses:** every `var(--…)`, `data-fill`, `data-stroke`, `data-logo`, `data-icon` and font family in `frames/`, `documents/` and `samples/`, every reference in `kit.json`, and the roles of each part. After the switch each of them has to come from somewhere. `validate` names what a frame, a template or a palette misses, but not what the drawings in `samples/` miss.
3. **Compare the list with the system, and collect everything the system would need in addition:**
   - a color, a font, a logo file or an icon that the kit uses and the system lacks
   - a world of the kit that the system lacks; or this world leaves the kit
   - the `logos` for the modes of a world that showed another version of the logo in the kit

   For each, ask whether it should go into the system. What should not go there, the kit has to do without.

4. **Make the copies.** Read sections 2 and 4 of `../../design-system/references/changing.md`, and keep its list `design-system/drafts/change.md` for every copy, also for those of the kit. If that list is there already, look whether the copies on it still exist. If all are gone, that change is finished: go on, and start the list anew. If one is left, the change is not finished; settle this first.
   - Copy the kit as `kit-next` and record its present look, as points 1 and 2 of "Try it on a copy" in `changing.md` say.
   - **Only if something has to be added:** copy the index as `next.json` and the token file as `next.tokens.json`, each beside its original, and put all additions there. Run `validate --system <next.json> --project <root>`.
5. **Change `kit.json` in the copy:**
   - add `system`, and remove `fonts`, `fallbackFonts`, `logos`, `icons` and the `logos` of the worlds. As long as you try, `system` names `next.json` if there is one.
   - remove `tokens` if the system names this token file itself or holds all its values. The file stays: the system may read it. Otherwise keep only measures of the frames in it.
   - give each part of each world a `mode`. Compare its old roles with those of the mode one by one: a role the system lacks is added to the part; for a role that differs, the system wins unless the old value was meant for this part. Ask when you cannot tell. A `use` that the system has as well can go.
   - raise `version`.
6. **Names that have changed** are corrected in the stylesheets, HTML parts, graphics and samples of the copy as well. A system made from this kit usually kept them.
7. **`kit.md` in the copy:** name the rules of the system. Take a sentence out only if the same rule stands there. If it says something else than the system, ask by section 5. In `import.md`, rows whose rule has moved get `design system: <section or token>`.
8. **Compare and show** by points 3 to 5 of "Try it on a copy". Two kinds of findings need care:
   - `Approved: not there` only means that the system has more values than the kit had, so leave these out, **except under `worldLogos.`:** there a part shows another version of the logo than before.
   - `Now: not there` is a value or a version of the logo that a piece may still need.

   If nothing changes that can be seen, say so. That is the best result. Tell what is added to the system as well, and ask for one yes to both.

9. **After the yes** write the additions into the real index and token file with small edits, raise the `version` of the system, and add a line to Decisions. Then change the real kit, with `system` naming the real index. If you made the samples in the copy because the kit had none, move them into the real kit first: without samples `samples --approve` records nothing and reports no error. Run `validate` on both, and `samples --approve` for the kit. If the system has approved sheets, pages or other kits, record their new values by point 6 of section 4 in the other `changing.md`.
10. **In both cases, yes or no,** delete exactly the copies on the list, then the list itself. Leave everything else in `drafts/` to the skill `design-system`.

## 5. When kit and system differ

This holds for edits by hand too: a font that somebody has added to the kit, a color in its token file, a role that points elsewhere, a sentence in `kit.md`. `validate` names the first two as errors, and the third with `look-changed`. Show both sides, and ask which of three it is:

- **It belongs into the system,** because it should hold everywhere: `/cc-visuals:design-system` changes it there.
- **It is an exception for this kit:** a color becomes a single role of the part, as a reference to a token of the system, and `kit.md` says why. Do it by "Try it on a copy" in `changing.md`. If the edit is in the kit already, `samples --compare` there shows before and after, and `samples --approve` follows the yes. A color that the system lacks cannot be an exception: it goes into the system first, or it can go.
- **It can go.**

In doubt recommend the system. Overwrite nothing without a yes.
