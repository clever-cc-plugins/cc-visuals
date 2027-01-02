# Finished work

Read this when the project has finished pieces: pages, drawings, documents, templates, scripts that make them. The question is not whether each piece is perfect, but where the work leaves the system, and why.

## 1. From the list to the causes

`audit` names each color and font that is not in the system, with the number of places, the folders, the first places and the nearest color of the system. In a grown project these are easily a hundred colors. Nobody reads that. Go through it like this:

1. **Begin with the most frequent ones and with the near ones.** A distance below about 3 with many places is the strongest sign of a slip that is repeated by something.
2. **Find the source.** Open two or three of the files. Do they come from a script, a template or a copied file? Search for the code in scripts and templates. One source that makes forty files is one finding, with the source as its place.
3. **Put together what belongs together,** such as all colors of one old campaign, or the syntax colors of one documentation.
4. **Give each group one of these names, and say why:**

| Group                   | Signs                                                                                                                 | In the report                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Probably a mistake**  | near a color of the system; the same task as a color of the system, with another code; only in some files of a series | a finding, with its source                                                 |
| **Probably on purpose** | somebody else's logo, colors of code, a picture of a screen, a map, a chart with more categories than the system has  | offered as an exception, all of them in one question                       |
| **Out of date**         | an archive, or last changed before the present system                                                                 | one sentence for all of it: how much, from when, and that it stays as it is |
| **Not clear**           | none of these signs                                                                                                   | asked, if it is frequent; otherwise only in `audit.md`                     |

The date of the last change shows `git log -1 -- <file>`. Without Git the date of a file says little.

If a color comes back in many pieces for the same task, and the system has none for it, the mistake may be in the system: it is a gap.

**Many short codes in scripts, or colors that are calculated,** can escape the search. `skipped`, `leftOut` and `notSearched` say what else was not read. Say it in the report.

## 2. Look at pieces

Colors are only what can be counted. Choose up to ten pieces: the newest of each kind of output first, then those that many people see. Look at the finished piece, not only at its code: open pictures, make pictures of the pages of a PDF with `pages <file.pdf>` (needs `setup --documents`), and read HTML and SVG with the rules beside you. `page` is for sheets and website packages of the system and not for foreign pages.

Ask of each piece what the rules say, and nothing else:

- the right logo, in its place, on a ground that it is allowed on
- the signature shapes, with their measures and not more often than allowed
- the accent where it should lead, and only there
- typefaces, smallest sizes, alignment
- shapes, badges and names that are out of date
- what the rules say about this kind of output

**A rule that does not apply is no finding,** such as a rule for pictures in a piece without one. One departure in one piece is a remark. The same one in several pieces is a finding, and then ask which of the two is right: a rule that everybody breaks may be the wrong rule.

Say in the report which pieces you looked at.

## 3. Exceptions

After the yes of the user write what was accepted into `exceptions.json`, by "Exceptions" in `../../_shared/design-system-format.md`:

- **As narrow as possible:** the color at the places where it is meant, never in the whole project. An exception that is too wide hides the next mistake.
- **The real reason,** in words that somebody understands in two years: "Colors of the logo of our partner", not "accepted".
- An archive gets no list of its colors. Name its folder under `in` with the few colors that matter, or leave it as it is, with one row in `audit.md`.

Run `audit --only work` again. What is accepted is gone, and nothing else.

## 4. Repair

Only if the user asks for it. Nothing of this happens along the way.

1. **At the source first.** Change the code in the script, the template or the style sheet, with a small edit. What it makes is made again with the project's own command, after a yes, and never by changing forty files by hand.
2. **Before you do,** keep a picture or a copy of one result outside the project, and compare afterwards: only the color may be different.
3. **Files without a source** that are text, such as single SVG files: replace exactly this code by that one, after showing the list of files. Look at two or three of them afterwards.
4. **Posts, graphics and documents of this plugin** go to their own skills: `/cc-visuals:social-post`, `/cc-visuals:text-graphics`, `/cc-visuals:pdf-document`.
5. **Everything else,** such as Office files, pictures and printed things, is a list with the old and the new value for those who own them.

What has been published or sent is never changed without the user having said so for this very piece.
