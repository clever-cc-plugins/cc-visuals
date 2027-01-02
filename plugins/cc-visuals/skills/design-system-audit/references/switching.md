# The switch: old files and exceptions

Read this before step 7. The system is in the format and right; now it becomes the one that everybody uses, and the old files go, or stay under watch. A project whose tools stop working because a file is gone is worse off than before, so in doubt a file stays.

## 1. Which files are old?

- the files from which values or rules were taken: under `files` in the mapping of an import, in the table of `import.md`, under `from` in `sources`
- other files that hold the same values: the entries of the kind `copy` in `exceptions.json`, and what a search for the most important color codes finds
- documents with rules that have gone into the new rules document

**Files that the index itself names in another place,** under `tokens` or `rules`, are part of the system and stay. To move one, copy it into the folder, correct the index, and treat the old place like any other old file.

For each one find out **who uses it:** search the whole project for its name and its path, also in scripts, in the settings of tools, in `CLAUDE.md`, in other skills and in other documents. Look how it is used: does a program read it, does a person, does Claude? A design kit that names an old file under `tokens` is changed by `/cc-visuals:visuals-onboarding` and not by hand; until then the file stays.

## 2. What becomes of each

| Fate                | When                                                                                                    | What happens                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Replaced**        | everything that uses it can read the token file, the rules document or the website theme                | its users are changed and tried, then it is deleted                                   |
| **Stays as source** | the original is kept elsewhere, and new versions come in through this file                              | it stays untouched, and is imported again when it changes                             |
| **Stays as copy**   | a program needs this file or its form, such as a style sheet with names of its own                      | entry of the kind `copy`, with the reason; its values are brought into line           |
| **Stays, not read** | a form that this plugin doesn't cover, such as an Office template                                       | entry of the kind `unread`; somebody has to look at it after a change of the system   |

- **Don't force it.** There is no export into old forms. Changing a script of two hundred lines so that one style sheet can go is usually not worth it: recommend that it stays as a copy.
- **A source that programs read as well** also needs an entry as a copy. Where the system deviates from it, say who still gets the old value.
- **A file from elsewhere that nobody maintains any more** is no source. Ask.

## 3. Two things to settle first

**Does Git ignore the folder of the system?** `git check-ignore <index>` names it if so. Then nobody else would get the system, and whatever reads it would fail in every other copy of the project. Ask to replace the line in `.gitignore`: only `audit.md`, `exceptions.json`, `import.md` and `drafts/` may stay out. If the system must not be public, replace and delete nothing: every old file stays.

**Nothing may be "for now" any more.** Collect every contradiction in which the system uses a value that the user has not confirmed: from `drafts/audit.md`, from `question` in `import.md`, and from what `audit --only exceptions` names as different. Show them in one table: what it is, the values with their files, your recommendation, and what will look different. What the user can't decide stays as it is in both files, with the reason in `exceptions.json`, and goes into Open points.

**Then show the table of the files,** one row for each: name, fate, reason, and what changes in which other file. For many files of one kind one row is enough. Name what will not be found any more when a file goes: what the mapping lists under `leave`, and the rows `not taken over` and `elsewhere` in `import.md`. What somebody still needs moves to another place first, or the file stays.

Show the sheet with both tables, and ask for one yes to all, with exceptions by number. Until then nothing has changed. Write the yes into `drafts/audit.md`; if there is none because the system is in use, make one beside the index that begins with **in use**.

## 4. Carry it out

Take this order, so that the project works at every moment, and note each step that is done.

1. **The sheet:** if it has changed since the user saw it, for example by repairs of the same round, make it again. Once they have said yes to the sheet as it is now, record it: `page <sheet.html> --system <index> --project <root> --sheet --approve --screens <folder of the system>/overview/screens`. If their yes came before the repairs, show the new picture when you deliver, ask, and record it then. **If a font is missing** on this computer, nothing can be recorded. Offer to fetch it by "Fonts" in `../../design-system/SKILL.md`, in one question for all fonts. If that is not possible or not wanted, go on without, and put the approval under Open points.
2. **The result of today:** for each command of the project that reads one of these files, such as a build or a test, name it, say what it does, and run it after one yes for all. Keep the result outside the project.
3. **End each import whose original no longer counts,** because it goes or stays only as a copy, by "Ending an import" in `../../_shared/import-format.md`. An import whose original is kept elsewhere goes on, and that file stays untouched, with its old values.
4. **Bring the copies into line.** Correct with small edits what `audit --only exceptions` names as `copy-differs`, and give each entry its real reason in the place of "not decided yet". Repeat until nothing blocks, and no `copy-uncovered` is left without a reason: a copy that nobody compared is not in line.
5. **Change the users** of each file that is replaced: the path, and the names if they are different, also in instructions for people and for Claude. Keep a list of what you changed.
6. **Try them, and everything that reads a corrected copy,** with the commands of point 2, and compare. Only what was decided may look different. If something fails, or can't be tried, take the change back: the file stays as a copy, with "could not be tried" as the reason.
7. **Register:** the line of the old system in `CLAUDE.md` becomes that of the new one. There must not be two.
8. **Delete** only files with the fate "replaced", and only if Git has them without open changes: `git ls-files -- <file>` has to name the file, and `git status -s -- <file>` has to print nothing. Show the list, and delete each file by its name, with `rm <file>`, never with a pattern. Its entry in `exceptions.json` goes too. A file that Git doesn't have is left to the user: name it.
9. **Search once more** for the names of the deleted files. Nobody may still look for them.
10. Run `validate` and `audit`.

You make no commit. Say: the deleted files are in the last commit and can be brought back from there; the new system is in no commit yet, so now is the moment to commit. In other branches and on other computers the old files are still in use, so whoever works there should take over the change soon.

## 5. What stays under watch

Tell the user in two or three sentences what the exceptions mean: these files stay, the system counts, a change of the system by `/cc-visuals:design-system` changes them too, and the next audit compares them. Name the files that are not read, because nobody but a person can keep them right.
