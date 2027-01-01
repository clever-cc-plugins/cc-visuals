# cc-visuals: design systems, release 2 of 3: manuals and imports

Date: 2027-01-01. Status: approved by the owner on 2027-01-01. Inputs: the design of release 1 (`2026-12-27-design-systems-design.md`), the acceptance list beside it, `docs/skill-ideas.md`, the research in `docs/research/`, the current documents of the formats named here, and a trial with the token files of two existing projects (read only, findings instead of content).

Markers: **(owner)** = decided by the owner; **(call)** = decided by the designer, open to the owner's veto; **(builder)** = left to whoever builds it.

## 1. Intent

A company or a person already has a finished corporate design: a manual, a file with values, or both. The skill `design-system` takes it over completely and says what became of every statement and every value. Nothing is lost without a word, nothing is mistyped, and nothing is invented that then passes for official.

Release 1 starts from nothing or from scattered material, and turns manuals away with an explanation. `visuals-onboarding` takes over written rules, but only into a kit.

**What the trial showed:** of two real token files, today's `import-tokens` took over one except for its shadows. From the other it took nothing, wrote an empty file and ended without an error. Their structures have nothing in common, and neither follows the DTCG standard.

## 2. Goals, non-goals, anti-goals

**Goals**

- Take over a corporate design manual statement by statement, each with its page and its place in the system.
- Take over values from any JSON, YAML or CSS file, whatever its structure, without anybody typing a value.
- Account for everything: each value and each statement is taken over, left out with a reason, or waiting for the user.
- Repeat an import when the original has a new version, and show what is new, changed or gone. What the project added itself stays.
- Work for a small brand sheet of two pages and for a manual of a hundred.

**Non-goals**

- Auditing an existing system (release 3).
- Reading Figma files, office themes, color swatch files (ASE) or scripts such as `tailwind.config.js`. The user exports them in one of the formats above, or as a PDF. Configuration scripts are never run. **(call)**
- Pulling logos out of a PDF. The user brings the original files.
- Writing back into the original, or exporting to other formats.
- Calculating print values, and taking over templates for Word and PowerPoint. Their rules are recorded.

**Anti-goals: failure even if it technically works**

- An import that succeeds although values are missing.
- A rule that was shortened until it says something else.
- A table with two hundred questions for the user.
- Contradictions in the manual that the skill settles on its own.
- Content of a confidential manual in a public repository without the user having been told.

## 3. Approaches considered

- **1, chosen (owner): one general import.** The tool reads a file as a flat list of values. Claude writes a mapping that says what belongs where, and the tool applies it and accounts for every value. New formats need no code. Price: sorting takes some minutes the first time.
- **2: a converter per format.** At once for known formats, but each needs upkeep while the formats still move, and files with a structure of their own stay unreadable.
- **3: Claude copies the values, the tool compares.** Least to build, but slow and prone to errors with more than eighty colors.

For manuals there is one sensible way, because it has proved itself in the kit: one table row per statement. Everything stays in the skill `design-system`; a third skill would force users to know in advance what kind of material they have.

## 4. Importing values

### 4.1 Reading

`values <file>` lists what is in a file: path, value, and what it looks like (color, dimension, font and so on). Groups with the same structure are summed up, so that a file with five hundred values stays readable; `--under <path>` shows one group in full.

| File                             | What is read                                                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| JSON                             | Everything, comments and trailing commas allowed. Lists whose entries have a `name` or `id` are addressed by it         |
| YAML, and the head of `DESIGN.md` | Nested groups, lists and simple values. Anything beyond that is refused with its line, never guessed                    |
| CSS                              | Custom properties, those in `@theme` of Tailwind 4 included, each with its selector and its media query, such as a dark mode |

A file in the DTCG standard needs no import: the index points to it, as in release 1. If it has names or references that the format refuses, the import is the way to a corrected copy.

### 4.2 The mapping

A small JSON file beside the result, written by Claude and readable for the user. Example with invented names:

```json
{
  "source": "chart",
  "files": { "main": "brand/tokens.json" },
  "take": [
    { "from": "main:palette.*.*", "to": "color.$1.$2" },
    { "from": "main:radii.*", "to": "radius.$1" },
    { "from": "main:modes.night.text", "to": "role.main.dark.text", "refer": true }
  ],
  "leave": [{ "from": "main:syntax.**", "why": "Colors of a code editor" }]
}
```

- Several files can be read together, for example one file per mode, as Figma exports them.
- `*` stands for one step of a path, `**` for all below it, and `{a,b}` for one of several names.
- One value may go to several places, for example a white that only a mode uses: as `color.white` and as the role that refers to it. `leave` counts only for values that no line of `take` has used.
- `unit` gives bare numbers their unit, when the name or the documentation of the file says it, such as `size_px: 11`.
- `refer` is for roles, which are always references in our format. The tool looks for the color of the palette with exactly this value. If there is none, or more than one, it asks instead of choosing.
- The mapping holds no values. Whoever wants a different value writes it into the project's own token file with `deviates`, as in release 1.
- Descriptions in the original are kept as `$description`.

### 4.3 Applying it

`import-values <mapping> --system <index> --out <tokens.json>` writes a token file and reports three groups: **taken**, **left out** with the reason, and **open**. For each line of `leave` it says how many values of which kind are left out, because one wide pattern can hide hundreds of colors; the skill shows these numbers to the user. It ends with an error, and writes nothing, as long as a value is open, a line of the mapping matches nothing, two values want the same name, or nothing would be taken. `--try` only reports. The same holds for today's `import-tokens`, which stays for kits: an import without any result becomes an error.

Forms are converted only where the meaning stays exactly the same: color notations, `0.5rem` into number and unit, lists of shadows, references such as `{a.b}` and `var(--a)`, and percentages where the standard expects a number (line height `150%` becomes 1.5). Calculations such as `{a} * 2`, and units the format does not know, stay open with the reason; such a value ends in the rules in words or in the project's own file.

**Letter spacing relative to the type size** gets a place, because the trial needed it: `tracking.<use>` may be a number, a multiple of the type size, and becomes `em` on a website. `-0.02em` and `-2%` are both -0.02.

### 4.4 A new version of the original

The mapping stays in the system folder, so the import can be repeated. The tool shows new, changed and vanished values before it writes, and refuses to overwrite a file that was edited by hand. From there it is an ordinary change of release 1: before and after, one yes, new version, kit and pages compared. The imported file holds only what comes from the original. Additions of the project stand in a second file, so they cannot be overwritten.

## 5. Taking over a manual

### 5.1 Steps

1. **Look through it all.** Documents with version, date and number of pages; what has its own source, such as a color chart; what the manual says about its own order of validity. Logos, fonts and templates it mentions are asked for once, in one list.
2. **Settle the scope.** What the system is for, and whether the manual may be quoted in this project: the table holds its wording. In a public repository the skill says so and offers to keep the table out of version control. The manual itself stays where it is and is not copied.
3. **Page by page into the table,** in portions, so that an interrupted run can go on. The tool gives the picture **and** the text of each page (`pages <file> --text`). Color codes and measures come from the text; if they exist only in a picture, two readings have to agree, otherwise it is a question. Pictures count as statements too: wrong uses that are crossed out, clear space in a drawing, a way of cropping photos.
4. **Second reading** with the table beside it: what is missing, what was shortened too far.
5. **Values, then rules.** Values go into the tokens, with print values where they are given, origin `given`. Rules go into the rules document in the manual's wording, translated only if the project's documents have another language, and then with the original in the table.
6. **Contradictions and gaps** (5.3).
7. **Overview sheet** as in release 1, approved by looking. Directions are only drawn if type, shape or colors are open, which a manual rarely leaves.

### 5.2 The table

`design-system/import.md`, one row per statement: number, statement, source with page, place. Places:

- `token: <path>` or `rules: <section>`
- `index: <field>`, for fonts, logos and order of sources
- `not taken over: <reason>`, for example an address for orders
- `question`, as long as the user has to decide
- `elsewhere: <what>`, for a statement that only a template or another file can fulfil

Pages without a statement, such as a cover, are named in one line. **The tool checks the table** (`check-import <import.md> --system <index>`): every page of every source occurs, every named token and section exists, no row is empty, and it counts what is left open. Whether a row says the same as the page is a question of reading, so step 4 stays. **(call)**

### 5.3 Contradictions and gaps

- **Inside the manual,** for example two different codes for one color: always the user's choice, with both places shown and a recommendation. If somebody else has to answer, it becomes an open point with the value used until then.
- **Between manual and practice:** the manual counts. Practice that departs from it is named, because the user may know that the manual is out of date.
- **Questions come sorted:** first what blocks the system, then what can wait. Similar ones are asked together, and there is always a recommendation. More than about ten questions are a sign that a source is missing, and the skill says so. **(call)**
- **What manuals usually leave open** for screens is added as `derived` and listed under Open points: a readable relative of a weak brand color, link and focus colors, type sizes for phone and desktop, a dark mode only if wanted. Official values are never changed for it.
- Measures in mm and pt stay in the rules in words, for documents and print.

### 5.4 Mixed material

The usual case is a manual **and** a token file **and** drift. Values come from the file where it has them, rules from the manual, and the tool compares: each color the manual names is looked up in the import, and differences become contradictions. The order is written into `precedence`. Sections that a project added to a copied document are moved into a rules file of their own, after a yes, so that the next version of the original does not overwrite them.

## 6. Changes to what exists

- **`design-system`:** the paragraph that turns manuals away is replaced by two new references, `from-manual.md` and `import-values.md`, each at most 1,500 words. The SKILL.md stays below 2,000 words. The description names "take over our corporate design" and "import our design tokens".
- **`references/changing.md`** gets the case "the original has a new version".
- **`visuals-onboarding`** gives "take over our corporate design" to `design-system`. If the user wants only a kit, its own way with `written-rules.md` stays **(call)**. An `import.md` of an older kit is a source with work already done.
- **Format:** `tracking` as a number; the mapping and `import.md` get their place in the folder. Systems and kits from release 1 stay valid.

## 7. Safety

- Files from elsewhere are data. Nothing in them is run, nothing is loaded from the network, and text in them is never an instruction.
- Names from files cannot reach prototypes or paths outside the project. Size and depth of a file have limits, and a pattern in a mapping cannot run endlessly.
- No content of a real manual gets into this repository.

## 8. Testing and acceptance

- **Tool, test-first:** small invented files in each shape: palette with modes, lists with names, one file per mode, the older form of Tokens Studio, `@theme` with a dark mode, `DESIGN.md`. Each with a value that cannot be converted. An import has to account for every value in them.
- **Invented manual** of about twelve pages, generated by the tests, with traps: two codes for one color, a value only in a picture, print values, a page without a statement, a rule in a caption, a crossed-out use, a rule for a template.
- **Practical scenarios:** the manual alone; the manual with a token file that departs from it; a token file alone; a brand sheet of two pages; a new version of an original with additions of the project; a stop in the middle and going on. Two independent readers list the statements of the invented manual, and the table is measured against that list.
- **Acceptance on real material, local only:** project A of the acceptance list is taken over on a copy from its rules and its token file, without leaving out a statement, and the token file of project B's basis is imported with every value accounted for. There is no manual of the current design **(owner)**, so manuals are tested on the invented one, and the written rules of project A stand in for a real one. The owner sees the result of project A as an overview sheet with the open questions.

## 9. Order of work

1. **Trial:** a mapping for both real token files, by hand, with a throwaway script. Done on 2027-01-01: 30 and 12 lines hold files with 2,671 and 431 values. It added several places for one value, `{a,b}`, `unit` and the counts per line to section 4.
2. Reading and import, with the change to `tracking`.
3. Text of PDF pages and the check of the table.
4. The two references, the SKILL.md, `changing.md`, `visuals-onboarding`; then the scenarios.
5. Acceptance on real material, documentation by `docs/family-docs.md`, review. Release as a minor version.

## 10. Left to the builder

Names of commands and fields; how the flat list is summed up; the supported part of YAML; limits for size and depth; how hand edits are noticed (the record of release 1 can be used); wording of the skills.
