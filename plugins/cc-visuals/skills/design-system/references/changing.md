# Changing a system

For a system that is finished: another color, typeface, shape or arrangement. For something new, such as a website, a color world or a further use, do only the steps of the SKILL.md it needs, and approve the overview sheet again if it changes.

The user's version of every file is right, also where it differs from what you once wrote. Make one change at a time. Nothing in the real files changes before the yes.

If `design-system/drafts/change.md` is there, an earlier change was not finished. Show what it changes, and ask whether to go on with it or to delete the copies it lists.

## 1. What does the change touch?

Read the index, its token files and `design-system.md`, and make a list before you change a value.

**A color** has relatives and facts that belong to it. `validate` compares the contrast of roles, but it cannot see that a relative or a sentence is out of date:

- **Relatives:** colors derived from it, such as the darker one for text and links, the one for hover, pale areas, and those of the dark mode. Find them by `origin`, `$description`, their hue and the roles that use them. Work each one out anew from the new color, in every world and mode where the old one appears. If one should stay, say why. In a chart, look whether the colors can still be told apart.
- **`$description`:** measure the contrast again and correct the number and what the color must not do.
- **`origin`:** `given` only if the user names the new value. A value you worked out is `derived`.
- **Print values:** `print` on the color and every `print.<name>` that refers to it belong to the old color. Take them out, say so, and put "print values for the new color" under Open points until the user brings official ones. Never calculate them.
- **Rules** in `design-system.md` that name the color, its relatives or its proportion.
- **Files that contain the old color:** logo, favicon, icons, pictures, frames and templates of a kit, and what the user made elsewhere, such as Office templates. Search text files, SVG included, for the old value, and look at the pictures. Name each file. You don't recolor a logo; the user decides what happens to it.

**A typeface:** the new files are fetched or named as "Fonts" in the SKILL.md says. Look at every size, weight and line height again, because the same number looks different in another typeface, and at the special characters of all languages. The wordmark, if it is set in the old typeface, is a question for the user.

**A shape or an arrangement:** the rules that describe it, and every page and frame that shows it.

**What depends on the system:** the website folder if there is one, and every design kit whose `kit.json` has the index as `system`, or names under `tokens` a file that you will edit, because the index can point to the token file of a kit. Any other kit has colors of its own and does not follow; say so, and offer that it refers to the system from now on. The same holds for single roles that a kit sets itself.

## 2. Try it beside the system

**Every copy goes on a list,** because the clean-up deletes what is on it and nothing else. Create `design-system/drafts/change.md` with the wish. Before each copy in sections 2 and 3, look whether its name is taken. A file or folder that is not on the list belongs to the user: leave it alone and take a free name, such as `next-2.json`. Write the path on the list, then copy. The names below stand for the ones you took.

1. Copy the token file that holds the value to `next.tokens.json` and the index to `next.json`, each beside its original, so that all paths still hold. Let `next.json` name the copy.
2. Make the whole change in the copy: the value, its relatives and the facts from section 1. If the value stands in an original that must stay untouched, copy the project's own file, which is read after it, and write the new value there with `deviates` and the reason.
3. Run `validate --system design-system/next.json --project <root>`. Repair errors, and weak pairs that are used for text.

If the wish is open, such as "warmer", prepare two or three values, look at each yourself, and show only those that work. Keep the one that was chosen in `next.tokens.json`.

## 3. Show before and after

Show everything that depends on the change before the yes. Exit code 1 with `look-changed` is expected here; any other finding that blocks has to be repaired.

1. **Overview sheet:** `page design-system/overview/overview.html --system design-system/next.json --project <root> --compare --screens design-system/overview/screens`.
2. **Website:** the call of section 5 in `website.md` with `--compare` instead of `--approve` and with `next.json`. The pages keep their link to `theme.css`; the check takes the values from `next.json`, so export nothing yet.
3. **Each kit that depends on the system:** copy its folder beside itself, as `kit-next`, let `system` in the copy name `next.json`, or `tokens` name `next.tokens.json` if the kit shares its token file, and run `samples --kit <kit-next> --project <root> --compare`.

Each answer names the pictures under `pictures`, `approved` and `now`. Put each pair next to each other before the next comparison, because that one replaces the `now` pictures: `side-by-side <approved> <now> --out design-system/drafts/<name>.png`. That folder is the place for all pictures of this change; nothing of it belongs into the website folder, which is passed on. Open every picture before you show it.

**If nothing was ever approved,** the comparison ends with exit code 2. Record the present state first as a measure, with the real `design-system.json`, and compare with that:

- Sheet: `page <sheet.html> … --sheet --approve --screens design-system/drafts/before`, then `--compare` with the same folder and `next.json`. Website pages the same way, with `--package` and without `--sheet`, in a folder of their own.
- Kit: in `kit-next`, before you change its `system` or `tokens`, run `samples --kit <kit-next> --project <root> --approve`.

Don't make both states with `--sheet` alone: the pictures get the same names in `preview/`, and the second run deletes the first.

**If the arrangement of the sheet changes,** copy it to `design-system/overview/next.html`, change the copy, run `page design-system/overview/next.html … --sheet`, and put the approved picture in `overview/screens/` and the new one in `overview/preview/` next to each other with `side-by-side`. Do the same for a website page, with a copy in `pages/` and `--package`. The check creates `pages/preview/`: put that on the list too if it was not there before, otherwise only the new pictures in it.

Tell the user in a few lines: what changes, old and new; what follows from it; what stays; what you cannot change, such as the logo or print values. Not one line per finding. Then ask for one yes to all of it. If the user wants it different, change the copies and show it again. After a no, delete the copies as in step 4 of the next section, then clean up by step 8 of the SKILL.md, and leave the rest as it was.

## 4. After the yes

1. Make the same change in the real files with small edits, and leave every other line alone. Don't move the copy over the original: the user may have edited that in the meantime.
2. Raise `version`, add a line with date and reason to Decisions in `design-system.md`, correct the rules from section 1, and leave sentences the user has edited as they are. If one of them contradicts the change, ask.
3. Put a changed arrangement into the real sheet or page.
4. Delete exactly what is on the list in `design-system/drafts/change.md`, never by a pattern. A folder goes with `rm -r <folder>` as a command of its own. The list itself goes last, with `drafts/` in step 8 of the SKILL.md.
5. Run `validate` on the real index, and on each kit.
6. Record the yes, each with the real index:
   - the overview sheet as in step 5 of the SKILL.md
   - the website by "After a change in the system" in `website.md`; the theme is exported there
   - each kit with `samples --kit <kit> --project <root> --approve`

The user has seen these states already. Open the new pictures, and ask again only if one differs from what was shown. Where nothing had been approved before, ask whether this state should be recorded.

## 5. Finish

**List the changed values** as old and new, so that a website built elsewhere can follow. `theme` gives them under `changes`; without a website take them from the comparison. Name again the files that still contain the old color, and the print values that are missing.

Then do step 8 of the SKILL.md: check that the registered Summary still holds, clean up, deliver, feedback and learnings.
