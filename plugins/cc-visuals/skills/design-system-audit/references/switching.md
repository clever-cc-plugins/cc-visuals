# The switch: old files and exceptions

Read this before step 7. The system is in the format and right; now it becomes the one that everybody uses, and the old files go, or stay under watch. A project whose tools stop working because a file is gone is worse off than before, so in doubt a file stays.

## 1. Which files are old?

- the files from which values or rules were taken: under `files` in the mapping of an import, in the table of `import.md`, under `from` in `sources`
- other files that hold the same values: the entries of the kind `copy` in `exceptions.json`, and what a search for the most important color codes finds
- documents with rules that have gone into the new rules document

For each one find out **who uses it:** search the whole project for its name and its path, also in scripts, in the settings of tools, in `CLAUDE.md`, in other skills and in other documents. Look how it is used: does a program read it, does a person, does Claude?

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

**Show the table to the user,** one row for each file: name, fate, reason, and what changes in which other file. For many files of one kind one row is enough. Recommend one fate for each, and ask for one yes to the table. Nothing has changed until then. Write the yes into `drafts/audit.md`, or beside the index into a new `drafts/audit.md` if there is no draft.

## 3. Carry it out

Take this order, so that the project works at every moment, and note each step that is done.

1. **Bring the copies into line.** Correct with small edits what `audit --only exceptions` names as `copy-differs`, and give each entry its real reason in the place of "not decided yet". Repeat until nothing blocks. If a file must keep its value, that is a decision of the user with a reason.
2. **Change the users** of each file that is replaced: the path, and the names if they are different. Instructions for people and for Claude that name the old file are changed too. Keep a list of what you changed.
3. **Try them.** If the project has a command that uses the file, such as a build or a test, name it, say what it does, and run it after a yes. Keep its result from before, outside the project, and compare. If it fails, or can't be tried, take the change back: the file stays as a copy, with "could not be tried" as the reason.
4. **End an import whose original goes,** by "Ending an import" in `../../_shared/import-format.md`: `join-tokens` makes one token file of the imported and the project's own, and the index names it. Then `validate`. Mapping and record go with the original.
5. **The sheet:** make the overview once more, show it, and record the yes as step 5 of `../../design-system/SKILL.md` says.
6. **Register:** the line of the old system in `CLAUDE.md` becomes that of the new one. There must not be two.
7. **Delete.** Only files with the fate "replaced", and only if Git has them without open changes, so that they can come back: `git ls-files -- <file>` has to name it, and `git status -s -- <file>` has to print nothing. Show the list, and delete each file by its name, with `rm <file>`. Never a pattern, and never a folder that holds anything else. A file that Git doesn't have is left to the user: say so, and name it.
8. **Search once more** for the names of the deleted files. Nobody may still look for them.
9. Run `validate` and `audit`.

You make no commit. Say that the deleted files can be brought back as long as nobody throws the changes away, and that now is a good moment to commit.

If the user has other branches or people who work on the project, say that the old files are still in their versions, and that they should take over the change soon.

## 4. What stays under watch

Tell the user in two or three sentences what the exceptions mean: these files stay, the system counts, a change of the system by `/cc-visuals:design-system` changes them too, and the next audit compares them. Name the files that are not read, because nobody but a person can keep them right.
