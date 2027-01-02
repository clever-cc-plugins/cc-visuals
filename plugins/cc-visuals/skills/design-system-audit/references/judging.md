# Judging a system, and the report file

Read this before step 4. The tool counts and compares; here is what only reading and looking can find.

## 1. What the tool has said

| Finding                                      | What to make of it                                                                                                                                                                                                         |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| weak pair in `warnings`                      | a fault if the pair is really used for text in that size. Look where. Large type, from 24 px or bold from about 19 px, needs 3:1                                                                                            |
| `rule-color`                                 | a fault if the rule asks for this color: there is no value for it, or an old one. None if the section says that it was rejected                                                                                             |
| `colors-alike`                               | usually a slip that became a second color. Find out which one is used, and where the other came from                                                                                                                       |
| `token-unused`                               | a remark, never a fault. A brand may own colors that it seldom needs                                                                                                                                                       |
| `copy-differs`                               | a contradiction between two files. Which one is right is the user's decision: recommend by the order in `precedence`, by date, and by what finished work uses                                                              |
| `copy-deviates`                              | intended, but whoever reads that file still gets the old value: say who                                                                                                                                                    |
| `copy-uncovered`, `copy-unchecked`           | not compared. Complete the entry, or say in the report that it is open                                                                                                                                                     |
| a color or a font in `work`                  | by `finished-work.md`                                                                                                                                                                                                      |

For all others the table in `../../_shared/design-system-format.md` says what to do. For `exception-unread`: a new date in `asOf` only after somebody has really looked.

## 2. What you read and look at

Read every rules document in full, also those in other folders and those for a single kind of output.

1. **Contradictions between rules.** Two sentences about the same thing that cannot both be followed, such as another number, another typeface, another place for the logo. A rule for one kind of output may be an exception on purpose: if it gives a reason or names its scope, it is none; if not, ask.
2. **Rules that nobody can check,** such as "modern and natural at the same time". Suggest what could be meant, as something that can be seen in a piece, or that the sentence moves to Basis, where character belongs.
3. **Gaps.** Only for what the project really makes. Look at the folders of finished work: which kinds of output have no rule, and did the makers decide differently each time? A kind of output that nobody makes is no gap. A dark mode, a second typeface or an icon set that nobody needs is none either.
4. **Rules for something that is gone,** such as a badge that is out of date: is it still in the values, the templates, the finished work?
5. **Open points and derived values:** since when, who has to answer, and does anything depend on it?
6. **Facts that must be there for use:** fonts with files or a named source, licences, logo variants for the grounds that are used, print values if something is printed.
7. **The overview sheet,** looked at as a whole: does it belong together? Do colors with the same task look the same? Is text readable where it stands?
8. **What is made from the system.** Run `validate --kit <folder> --project <root>` for each kit that refers to it; `look-changed` means that it was approved with other values. For the overview sheet and website pages compare as "Approving pages and noticing changes" in `../../_shared/web-pages.md` says. Say what is older than the system. Repair nothing here.

Write down for each finding what you have seen and where: file, section, line or picture. If you can't name a place, it is no finding.

## 3. What matters?

Order by consequence, not by number:

1. People can't read or use something, or something official is wrong: a brand color, a logo.
2. Files contradict each other, so the next piece comes out differently depending on who makes it.
3. Something that is needed again and again is not decided.
4. One wrong source that keeps making new faults, such as a script or a template.
5. Single pieces that are wrong, and everything that is only untidy.

Put together what has one cause. What you would not repair yourself if it were your system does not belong among the five points.

## 4. The file `audit.md`

It lies beside the index and is written for people, in the language of the project's documents. All content here is invented:

```markdown
# Audit of the design system

**2026-04-02, version 1.2.0.** The system can be relied on for colors and type. The label rules contradict it in two places, and the plot drawings have had a wrong green since March.

Looked at: 2 rules documents, 1 token file, 1 style sheet, 214 text files, 8 pieces by eye (invitation, data sheet, six drawings). Not looked at: 31 pictures, 2 Word templates, the archive.

| No. | Finding                                                           | Place                        | Recommendation                        | State                     | Since      |
| --- | ----------------------------------------------------------------- | ---------------------------- | ------------------------------------- | ------------------------- | ---------- |
| 1   | The drawings use a green that is not in the system (30 files)     | `tools/draw.mjs`, line 4     | Correct the script, draw them again   | open                      | 2026-04-02 |
| 2   | Data sheets have another typeface for headlines than the rules    | label rules, Type            | Ask whether the printer needs it      | asked: print shop         | 2026-04-02 |
| 3   | The gray of hints is too weak on the ground (2.1:1)               | `web/style.css`, line 14     | Take the darker gray of the captions  | repaired 2026-04-03       | 2026-04-02 |
| 4   | The blue of the partner's logo is not in the system               | `partner/`                   | Leave it, it is somebody else's color | accepted: partner's logo  | 2026-04-02 |

## Questions for others

- **Print shop:** Do the data sheets need their own typeface, or can the headlines use ours?
```

- **States:** `open`, `repaired` with the date, `accepted:` with the reason, `asked:` with the name.
- **The next audit** keeps the numbers. Look at each old finding again: what is gone becomes `repaired`, what has come back is open again under its old number, and what is new gets the next free number. What is accepted stays accepted as long as its reason holds, and is not mentioned in the conversation. Tell the user first what is solved and what is new.
- There is one file. Replace its first two paragraphs, and keep the rows; Git has the older versions.
- Accepted colors, fonts and files also stand in `exceptions.json`, because the tool reads only that. Everything else that was accepted stands here alone.
