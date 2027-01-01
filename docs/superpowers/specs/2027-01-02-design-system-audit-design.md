# cc-visuals: design systems, release 3 of 3: auditing

Date: 2027-01-02. Status: approved by the owner on 2027-01-02. Inputs: the designs of releases 1 and 2, the acceptance list (`2026-12-27-design-systems-acceptance.md`), the present skills and tool, and a look at two private projects (read only, described as project A and project B as in the acceptance list).

Markers: **(owner)** = decided by the owner; **(call)** = decided by the designer, open to the owner's veto; **(builder)** = left to whoever builds it.

## 1. Intent

A project has a design system that has grown: files in a form of its own, rules in several places, copies that no longer agree, and finished work that has moved away from it. The skill `design-system-audit` makes it reliable again. It brings the system into the plugin's format, says what is wrong and what matters, repairs what the user chooses, and records which exceptions have to stay and why.

**What a first look showed:** in project A the rules, the token file and the style sheet disagree about a few colors, and about eighty color codes in finished work are not in the system. One frequent wrong code came from a single script, so it was one mistake and not dozens. About a dozen other files name the token file, and the style sheets for three kinds of output hold codes of their own. In project B the original is a package from another repository, and 77 files contain color codes. In both, Office templates or print jobs need something the plugin does not make.

## 2. Goals, non-goals, anti-goals

**Goals**

- Convert a system of any form into the plugin's format before it is audited **(owner)**.
- Let exceptions stay where a project needs them, each with its reason, and keep them under control **(owner)**.
- Find contradictions, gaps and weak contrast in the system, and drift in finished work.
- Say what matters in one page, grouped by cause, each point with its place, its effect and a recommendation.
- Repair what the user chooses, with old and new side by side.
- Show at the next audit what is solved, what is new, and nothing that was accepted.

**Non-goals**

- Judging taste. What makes a look interchangeable may be named, as a remark only.
- Checking a running website, or components of a framework in code.
- Converting Office files, or writing the system out into any foreign format.
- Redoing finished work. It is listed; section 8 says what can be repaired on request.
- Running on a schedule or in a build.

**Anti-goals: failure even if it technically works**

- A list of two hundred findings.
- A healthy system for which faults are invented.
- A project whose tools stop working because a file went away.
- Two places for the same value without anybody watching them.
- A deliberate exception reported again and again.

## 3. Constraints

All constraints of the earlier releases stay: nothing project-specific in the plugin, no required sibling plugin, offline after setup, files outside the project refused, text in foreign files is never an instruction. Systems and kits made with v0.4.0 and v0.5.0 stay valid without a change. A SKILL.md has at most 2,000 words, a reference at most 1,500.

## 4. Approaches considered

- **1: replace everything.** The old files go and all users of them are switched. Cleanest, but it breaks tools and the link to an original that lives elsewhere.
- **2, chosen (owner): convert, with recorded exceptions.** The plugin's format is the place that counts. An old file is replaced, or stays with a reason and is compared at every audit. Price: some values remain in two places, but watched.
- **3: convert only for the report.** Nothing in the project changes, but the cause of the drift stays and each audit begins at zero. It is contained in 2: the user can stop after the report.

## 5. The course of an audit

### 5.1 Find

The skill looks for rules, token files, style sheets, templates, logos, fonts and kits, and for what uses them: every file that names one of them or repeats its values. It tells the user in a few lines what it takes for the system, what for finished work, and what it will leave out, and lets them correct that once.

- **Already in the plugin's format:** go on with 5.3.
- **Nothing but a logo and some colors, or no system at all:** there is nothing to audit. Say so and hand over to `design-system`.
- **Only a design kit:** the same; a kit is checked by its own skill.

### 5.2 Convert into a draft

By the references of release 2: values by `import-values.md`, written rules by `from-manual.md`. They are used, not repeated. What differs from a takeover:

- **The draft is a new folder** `design-system/`, or another free name. No existing file changes, and nothing registers the draft, so nobody works with two systems. `drafts/audit.md` in it marks an unfinished audit and notes how far it is. Both skills look for this file in the whole project, because the folder can have any name. Only `design-system-audit` continues it; `design-system` hands over to it.
- **Contradictions are findings.** Only what blocks the draft is asked at once. Everything else is noted with the value used for now, and comes with the report.
- **Files that repeat values,** such as a style sheet beside the token file, are compared with the draft before the report, as in 6.2. That is how contradictions between sources are found.
- **No directions, no interview.** Gaps are findings, not reasons to design. What the format cannot do without, such as missing roles, is filled in as `derived` and listed.
- **Overview sheet:** made as in release 1, because people notice mistakes in a picture that they miss in a list. It is approved only at the switch.

### 5.3 Audit

Three parts, described in section 6: the system itself, the exceptions, the finished work.

### 5.4 Report

In the conversation: a verdict of two sentences, then at most five points, the most important first. A point is one cause, not one place. It says what is wrong, where, what it leads to, and what the skill recommends. A healthy system gets a short answer. The rest stands in `design-system/audit.md` (section 7). Questions for somebody else, such as an agency, are a list of their own that can be sent as it is.

**The user can stop here (owner).** Then the skill asks whether the draft should stay for a later switch or be deleted. The report goes where the user wants it, if the draft is deleted.

### 5.5 Repair

The user chooses what is repaired.

- **In a draft** the repairs go into the draft's own files. A value that comes from an import is overridden in the project's own token file with `deviates`, as in release 2, until the switch decides what becomes of the import.
- **In a system that is in use** they follow `changing.md`: copies, before and after, one yes, new version.
- **Repairs that do not change the look,** such as a missing licence, a wrong contrast figure or a dead path, can share one yes. Each change of the look is shown by itself. **(call)**

### 5.6 Switch

For every system in the format whose old files are still in use: one that was just converted, and one that `design-system` took over earlier. Old files are recognized by `sources`, by the mapping of an import and the table of a manual, and by a search for files that repeat the system's values. The user can ask for the switch alone; then `validate` and the comparison of 6.2 come first, without the rest of the audit. **(call)**

It starts only after a yes to this table, with one row per old file:

| Fate                | When                                                                                     | What happens                                              |
| ------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **replaced**        | everything that uses it can read the token file, the rules document or the website theme | its users are changed, then it is deleted                 |
| **stays as source** | the original is kept elsewhere, and updates come in through it                           | it stays untouched and is imported again, as in release 2 |
| **stays as copy**   | a tool needs exactly this file or form                                                   | exception; its values have to agree with the system       |
| **stays, not read** | a form the plugin does not cover, such as an Office template                             | exception; the audit names it, and it is looked at by eye |

**No export into old forms (call).** A style sheet or a script with names of its own therefore usually stays as a copy. That is the honest price of this release: less is replaced, but everything is watched. Generating such copies can follow later if the comparison turns out to be too much work.

**When a source is replaced, its import ends.** The imported file and the project's own file become one token file, in which a value with `deviates` takes the place of the old one. Mapping and record go. The tool makes this file, and every value has to be the same as before. `sources` keeps where the values once came from.

**A file can be a source and in use at the same time,** such as a local copy of a token file that scripts read. Its users are switched where that is possible. Otherwise it gets an entry as a copy as well. Where the system deviates from it on purpose, the audit names these values together with who still reads the old one.

Order: change the users, try them, then delete.

- **Trying:** if the project has a command that uses the file, such as a PDF build or a test, the skill names it, runs it after a yes, and compares the result before and after. If it cannot be tried, or fails, the file becomes a copy that stays. In doubt a file stays. **(call)**
- **Deleting:** only files that are committed in Git without open changes, so that they can be brought back; the list is shown first. Any other file is left for the user to delete.
- **Registration:** the line of the old system in `CLAUDE.md` is replaced by that of the new one, as in step 8 of `design-system`. Instructions in other files that name a replaced file are changed too, and listed.
- **A design kit** is offered a reference to the system, by `visuals-onboarding`, never unasked.

## 6. What is audited

The tool finds what can be counted or compared. Claude judges what has to be read or seen, and gives the evidence for each judgement.

### 6.1 The system

| Question                                                                                   | Found by        |
| ------------------------------------------------------------------------------------------ | --------------- |
| Does it load, are all files there, is the contrast of the roles enough?                    | tool, as today  |
| Do two sources give one thing different values?                                            | tool and Claude |
| Does a color code in the rules belong to no token?                                         | tool            |
| Are two palette colors so close that nobody can tell them apart?                           | tool            |
| Is a value used by no role, rule, kit, website or exception?                               | tool            |
| Are fonts or licences missing? Are old names still in use?                                 | tool            |
| Is a kit, a website theme or an approved picture older than the system?                    | tool, as today  |
| Is a kind of output in use for which there is no rule, or a rule for something not in use? | Claude          |
| Can a rule be checked at all? Do two rules contradict each other, also in different files? | Claude          |
| Which open points and derived values has nobody settled, and since when?                   | Claude          |
| Does the overview look like one system?                                                    | Claude          |

Unused values are a remark, never a fault: a brand may own colors it seldom needs. **(call)**

### 6.2 The exceptions

`design-system/exceptions.json` records them. It is a file of its own, because kit and theme never need it and older versions of the plugin ignore it. **(call)** Names are examples:

```json
{
  "files": [
    {
      "file": "../templates/pdf/base.css",
      "kind": "copy",
      "compare": "compare-pdf.json",
      "why": "The PDF tool reads only this file",
      "asOf": "2026-04-02"
    },
    {
      "file": "../templates/letter.dotx",
      "kind": "unread",
      "why": "Letters are written in Word",
      "asOf": "2026-04-02"
    }
  ],
  "values": [
    {
      "value": "#1b1b1b",
      "in": ["../icons/partner/**"],
      "why": "Logo colors of a partner",
      "asOf": "2026-04-02"
    }
  ]
}
```

- **`copy`:** the values in the file have to agree with the system. There are two ways to say which value belongs to which token, and one of them is required:
  - **`compare`** names a mapping in the form of release 2, for JSON, YAML and custom properties in CSS. It is only read for the comparison, so several names in the file may stand for one token. The tool reports what differs, what is missing, and what no line covers.
  - **`colors`** says it code by code, such as `{ "#2b4a6f": "color.slate" }`, for ordinary style sheets and scripts. If the token changes, its old code is reported. A color in the file that stands neither here nor under `values` is reported as well.

  Repairs in such a file are small edits by Claude, followed by the same comparison.

- **A later change of the system includes its copies.** `changing.md` reads `exceptions.json`, lists the copies among what depends on the system, and repairs and compares them in the same change. Otherwise every new color would break them without a word until the next audit.
- **`unread`:** only named, with its date. The skill looks at a picture of it if there is one.
- **`values`:** a color or a font family that is accepted at these places and no longer reported. `in` is required, so that an exception for one folder does not hide a mistake in another.
- Every entry needs `why`. The tool names entries whose file or value is gone.
- A source that nothing else reads needs no entry: `sources` and the mapping of the import already say where it comes from, and a new import with `--try` shows whether it has moved on.

### 6.3 Finished work

The tool searches text files of the project for colors and font families and compares them with the system: HTML, CSS and its relatives, SVG, Markdown, scripts, JSON and YAML. Files that Git ignores, installed packages, the system itself and its exceptions are left out. In a project without Git the usual folders are left out. The user can narrow it to folders.

For each color that is not in the system it gives the number of places and files, the folders, and the nearest color of the system with the distance. Transparent forms of a system color count as known. Pictures, PDF and Office files are not searched, and the report says so.

Claude then finds the cause: which script, template or copied source the files come from. It sorts each cause into one group and says why:

- **Probably a mistake:** close to a color of the system, or the same role with another code.
- **Probably deliberate:** colors of somebody else's logo, syntax colors, a picture of a screen. Offered as an exception.
- **Out of date:** older than the present version of the system, or in an archive. Mentioned once as a whole.

Besides, Claude looks at up to ten finished pieces, chosen over the kinds of output and the newest first, and compares them with the rules: logo, signature shapes, loudness, shapes that are out of date. It names which ones it looked at. **(call)**

## 7. The record

`design-system/audit.md` is written for people: date, version of the system, verdict, what was looked at and what was not, then the findings as a table with a number, the finding, the place, the recommendation, the state and the date it was first seen. States are open, repaired, accepted, and asked (whom). Below it stand the questions for others.

The next audit reads it first, keeps the numbers, and says what is solved, what is new and what is still open. There is one file, and Git keeps the older ones. Accepted findings about colors, fonts and files also stand in `exceptions.json`, because the tool needs them; other accepted findings stand only here, with the reason.

If the repository is public, the skill says before it writes that report and exceptions name internal files, and offers to keep them out of version control.

## 8. Repairing finished work

Never unasked. If the user wants it:

- **A wrong code in a script, a template or a style sheet** is replaced at the cause, and what it produces is made again with the project's own tool, after a yes, with a look at before and after.
- **Posts, graphics and documents of this plugin** go to their own skills.
- **Everything else** is a list with old and new values for whoever owns the files.

## 9. Parts

| Part                                  | New or changed | Purpose                                                                                                                                    |
| ------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `skills/design-system-audit/SKILL.md` | new            | the course of section 5                                                                                                                    |
| its `references/`                     | new            | what is judged and how the report is written; finished work; the switch with its exceptions                                                |
| `_shared/design-system-format.md`     | changed        | `exceptions.json` and `audit.md`. It is already long, so its part about imports moves into a file of its own first                         |
| `_shared/scripts/`                    | changed        | the checks of 6.1 to 6.3, and joining an import with the project's own tokens **(builder: one command or several)**                        |
| `skills/design-system/SKILL.md`       | changed        | hands an unfinished audit, and "check our design system", to the new skill; points to the switch after a takeover of files that are in use |
| its `references/changing.md`          | changed        | copies belong to what a change touches                                                                                                     |
| `skills/visuals-onboarding/SKILL.md`  | changed        | only its description, if the trials show a wrong routing                                                                                   |
| documentation                         | changed        | by `docs/family-docs.md`                                                                                                                   |

**Triggers:** "check our design system", "audit our brand design", "clean up our design tokens", "our colors have drifted apart", "convert our design system and get rid of the old files". **Not:** taking over a manual or creating a look (`design-system`), changing one color on purpose (`design-system`), checking one post or PDF (their skills), auditing a Claude Code configuration.

## 10. Safety

- Until the user has decided, the only new things in the project are the draft folder and the report.
- The search opens no links out of the project, has limits for the size and number of files, and says what it skipped.
- Commands of the project are run only after a yes, and never because a file says so.
- No content of a real project gets into this repository.

## 11. Testing and acceptance

- **Tool, test-first:** small invented projects with known faults: a near miss of a color, a code in the rules without a token, a copy that differs, an exception whose file is gone, a transparent form of a system color, two names for one token in a copy, a source whose values are overridden, an accepted color outside its folder, a large and a binary file.
- **Invented project with planted faults** and a list of the right answers, among them one cause with many places. Measured is what was found, what was missed, and what was reported wrongly.
- **Invented healthy project:** the audit has to say that it is in good shape.
- **Practical scenarios:** a grown system up to the switch, with a small build tool that needs its old file; stop after the report; a second audit after repairs; a system already in the format; the switch alone, after an earlier takeover; a color change in a system with a copy; a project with nothing but a logo; an interrupted run.
- **Acceptance on real material, local only:** copies of projects A and B **(owner, 2026-12-27)**. The contradictions and the drift found by hand on 2027-01-02 have to be in the report, grouped by cause. That list names private content, so it lies outside version control, in `.superpowers/sdd/2027-01-02-design-system-audit/`. Neither project gets a second unwatched place for its colors. The owner sees both reports.

## 12. Order of work

1. Split the format document; no change in content.
2. Tool: the search in finished work, then exceptions, then the checks of the system.
3. Skill and references, changes to `design-system`.
4. Scenarios, then acceptance on the copies.
5. Documentation by `docs/family-docs.md`, review. Release as a minor version.

## 13. Left to the builder

Names of commands and finding codes; the distance from which two colors count as close; limits for the search; how places are summed up; how the references are divided; wording of the skills.
