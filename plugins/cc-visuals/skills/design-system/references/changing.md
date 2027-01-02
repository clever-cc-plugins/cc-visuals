# Changing a system

For a first website or kit do only the steps of the SKILL.md it needs. A new color world is drawn by them, but enters the system by sections 2 to 4.

**The original has a new version,** or a file or a manual is to be taken over into a finished system: begin with `import-values.md`, section 6 for a new version, or `from-manual.md`. Both make the copies of section 2 first and lead back to section 3.

The user's version of every other file is right. Make one change at a time. Nothing in the real files changes before the yes.

If `design-system/drafts/change.md` is there, an earlier change was not finished. If it notes a yes, finish section 4, for a new import from point 7 of section 6 in `import-values.md`. Otherwise ask whether to go on or delete what it lists.

## 1. What does the change touch?

Read index, token files and `design-system.md`, and make a list first.

**A color** has relatives and facts that belong to it. `validate` compares the contrast of roles, but not whether a relative or a sentence is out of date:

- **Relatives:** colors derived from it, such as the darker one for text and links, the one for hover, pale areas, and those of the dark mode. Find them by `origin`, `$description`, their hue and the roles that use them. Work each out anew, in every world and mode where it appears. If one should stay, say why. In a chart the colors have to stay distinct.
- **`$description`:** measure the contrast again and correct the number and what the color must not do.
- **`origin`:** `given` only if the user names the new value. A value you worked out is `derived`.
- **Print values:** `print` on the color and every `print.<name>` that refers to it belong to the old color. Take them out, say so, and put "print values for the new color" under Open points until the user brings official ones. Never calculate them.
- **Rules** in `design-system.md` that name the color, its relatives or its proportion.
- **Files that contain the old color:** logo, favicon, icons, pictures, frames and templates of a kit, and what the user made elsewhere, such as Office templates. Search text files, SVG included, for the old value, look at the pictures, and name each file. You don't recolor a logo.

**A typeface:** get or name the files by "Fonts" in the SKILL.md. Look again at sizes, weights, line heights and special characters. A wordmark in the old typeface is a question for the user.

**A shape or an arrangement:** its rules, and every page and frame that shows it.

**What depends on the system:** the website folder if there is one, and every design kit whose `kit.json` has the index as `system`, or names under `tokens` a file that you will edit, because the index can point to the token file of a kit. Any other kit, and roles that a kit sets itself, do not follow; say so, and offer that the kit refers to the system. **The copies in `exceptions.json`** belong to the change as well: list them, and the files of the kind `unread`, which a person has to change.

## 2. Try it beside the system

**Every copy goes on a list,** because the clean-up deletes what is on it and nothing else. Create `design-system/drafts/change.md` with the wish. Before each copy look whether its name is taken. A file or folder that is not on the list belongs to the user: leave it alone and take a free name, such as `next-2.json`. Write the path on the list, then copy. The names below stand for yours. **A new file,** such as a table or an import, gets its final name at once and is listed as `new`.

1. Copy the index to `next.json`, and each file that will change, such as the token file to `next.tokens.json` or the rules to `next.md`, beside its original, so that paths still hold. Let `next.json` name the copies.
2. Make the whole change in the copy: the value, its relatives and the facts from section 1. If the value stands in an original or an imported file, copy the project's own file, which is read after it, and write the new value there with `deviates` and the reason.
3. Run `validate --system design-system/next.json --project <root>`. Repair errors, and weak pairs used for text.

If the wish is open, such as "warmer", try two or three values, and show only those that work. Keep the chosen one in `next.tokens.json`.

## 3. Show before and after

Show everything that depends on the change before the yes. Exit code 1 with `look-changed` is expected here; repair any other finding that blocks.

1. **Overview sheet:** `page design-system/overview/overview.html --system design-system/next.json --project <root> --compare --screens design-system/overview/screens`.
2. **Website:** the call of section 5 in `website.md` with `--compare` instead of `--approve` and with `next.json`. Export nothing yet: the check takes the values from `next.json`.
3. **Each kit that depends on the system:** copy its folder beside itself, as `kit-next`, let `system` in the copy name `next.json`, or `tokens` name `next.tokens.json` if the kit shares its token file, and run `samples --kit <kit-next> --project <root> --compare`.

Each answer names the pictures under `pictures`, `approved` and `now`. Put each pair next to each other before the next comparison, which replaces the `now` pictures: `side-by-side <approved> <now> --out design-system/drafts/<name>.png`. All pictures of this change go there, none into the website folder. Open each before you show it.

**If nothing was ever approved,** the comparison ends with exit code 2. Record the present state first, with the real `design-system.json`, and compare with that:

- Sheet: `page <sheet.html> … --sheet --approve --screens design-system/drafts/before`, then `--compare` with the same folder and `next.json`. Website pages the same way, with `--package` and without `--sheet`, in a folder of their own. With `--sheet` alone the second run deletes the picture of the first.
- Kit: in `kit-next`, before you change its `system` or `tokens`, run `samples --kit <kit-next> --project <root> --approve`.

**If its arrangement changes,** copy the sheet to `design-system/overview/next.html`, change the copy, run `page design-system/overview/next.html … --sheet`, and put the approved picture in `overview/screens/` and the new one in `overview/preview/` next to each other with `side-by-side`. Do the same for a website page, with a copy in `pages/` and `--package`. The check creates `pages/preview/`: list that too if it was not there before, otherwise only the new pictures in it.

Tell the user briefly what changes, old and new, what follows from it, what stays, which copies change, and what you cannot change, such as the logo or print values. Ask for one yes to all. For other wishes change the copies and show again. After a no, ask whether a finished table should wait for later, with the list. Otherwise delete as in step 4 of the next section, and clean up by step 8 of the SKILL.md.

## 4. After the yes

1. Note the yes on the list. What is `new` leaves the list and stays. Make the same change in the real files with small edits, and leave other lines alone: the user may have edited them meanwhile. Only a file with many additions, such as table or rules, replaces its original, after you have compared both and kept such edits. A new original replaces the old one as it is; correct its `asOf`.
2. Raise `version`, add a line with date and reason to Decisions in `design-system.md`, correct the rules from section 1, and leave sentences the user has edited. Ask if one contradicts the change.
3. Put a changed arrangement into the real sheet or page.
4. Delete exactly what is on the list in `design-system/drafts/change.md`, never by a pattern. A folder goes with `rm -r <folder>` as a command of its own. The list itself goes last, with `drafts/` in step 8 of the SKILL.md.
5. **Copies:** change the same values in each with small edits, with the codes under `colors`, until `audit --system <index> --project <root> --only exceptions` names nothing that blocks. Then run `validate` on the real index, and on each kit.
6. Record the yes, each with the real index:
   - the overview sheet as in step 5 of the SKILL.md
   - the website by "After a change in the system" in `website.md`; the theme is exported there
   - each kit with `samples --kit <kit> --project <root> --approve`

Open the new pictures, and ask again only if one differs from what was shown. If nothing had been approved before, ask whether to record this state.

## 5. Finish

**List the changed values** as old and new, so that a website built elsewhere can follow. `theme` gives them under `changes`; without a website take them from the comparison. Name again files with the old color and missing print values.

Then do step 8 of the SKILL.md, and check that the registered Summary still holds.
