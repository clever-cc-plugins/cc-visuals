import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { pluginRoot, runCli } from "./helpers.mjs";

// What the skills tell a model to run and to read has to exist. The usage of the tool is the list of its commands.
const skillsDir = join(pluginRoot, "skills");
const skills = readdirSync(skillsDir).filter((name) => existsSync(join(skillsDir, name, "SKILL.md")));
const texts = readdirSync(skillsDir, { recursive: true }).filter((file) => file.endsWith(".md")).map((file) => join(skillsDir, file));

const commands = new Map();
for (const line of (await runCli([])).stderr.split("\n").filter((l) => /^ {2}[a-z]/.test(l))) {
  const name = line.trim().split(" ")[0];
  const options = commands.get(name) ?? new Set(["--data"]); // The tool takes this one everywhere.
  for (const [option] of line.matchAll(/--[a-z-]+/g)) options.add(option);
  commands.set(name, options);
}
const allOptions = new Set([...commands.values()].flatMap((options) => [...options]));

// Variables of a theme or a frame look like options, and `--auto` belongs to the skills themselves.
const NO_OPTION = /^--(?:auto$|_|(?:role|color|status|palette|chart|font|size|measure|weight|leading|tracking|space|radius|shadow|duration|easing)-)/;
// Files of the user's project that the texts name without a folder. Every other name belongs to the plugin.
const PROJECT_FILES = new Set(["CLAUDE.md", "DESIGN.md", "HANDOVER.md", "audit.md", "basis.md", "briefing.md", "design-system.md", "document.md", "import.md", "kit.md", "material.md", "next.md", "overview.md", "plan.md", "post.md", "review.md", "text.md"]);

// Single words of the formats that differ from a command by one letter.
const NO_COMMAND = new Set(["color", "documents", "fonts", "graphics", "icon", "now", "value"]);
const SHELL = /^(?:rm|git) /;

// At most one letter added, left out or replaced.
function almost(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}
const looksLikeCommand = (code) => (/^[a-z][a-z-]* </.test(code) && !SHELL.test(code)) || (/^[a-z-]+$/.test(code) && !NO_COMMAND.has(code) && [...commands.keys()].some((name) => almost(code, name)));

const optionsIn = (code) => [...code.matchAll(/(?<=^|[\s[(])--[a-z][a-z-]*/g)].map(([option]) => option).filter((option) => !NO_OPTION.test(option));

function wrongCommand(code, { mustBeOne = false } = {}) {
  const [name] = code.split(/\s/);
  const options = optionsIn(code);
  if (name.startsWith("--")) return options.filter((option) => !allOptions.has(option)).map((option) => `no command has ${option}`);
  if (!commands.has(name)) return (mustBeOne || options.length || looksLikeCommand(code)) && !name.startsWith("<") ? [`there is no command ${name}`] : [];
  return options.filter((option) => !commands.get(name).has(option)).map((option) => `${name} has no ${option}`);
}

function wrongPath(code, file) {
  const skill = code.match(/^\/?cc-visuals:([a-z-]+)/)?.[1];
  if (skill) return skills.includes(skill) ? [] : [`there is no skill ${skill}`];
  if (/^(?:\.\.\/|references\/)[\w./-]+\.(?:md|mjs)$/.test(code)) return existsSync(join(dirname(file), code)) ? [] : [`${code} does not exist`];
  if (!/^[\w-]+\.md$/.test(code) || PROJECT_FILES.has(code)) return [];
  return [dirname(file), join(dirname(file), "references"), join(skillsDir, "_shared")].some((dir) => existsSync(join(dir, code))) ? [] : [`${code} is no file of the plugin`];
}

function problemsIn(text, file) {
  const prose = text.replace(/^ *```[\s\S]*?^ *```/gm, "");
  const spans = [...prose.matchAll(/`([^`\n]+)`/g)].map(([, code]) => code);
  const called = [...prose.matchAll(/\b[Rr]un `([a-z][^`\n]*)`/g)].map(([, code]) => code).filter((code) => !SHELL.test(code));
  const table = prose.match(/^## Tool command\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1] ?? "";
  const rows = [...table.matchAll(/^\| `([^`\n]+)`/gm)].map(([, code]) => code);
  const blocks = [...text.matchAll(/visuals\.mjs"? +([^\n`]+)/g)].map(([, code]) => code);
  const tools = [...text.matchAll(/"([^"\n]*\.mjs)"/g)].map(([, path]) => path);
  const skillDir = join(skillsDir, relative(skillsDir, file).split(/[\\/]/)[0]);
  const wrongTools = tools.filter((path) => !existsSync(path.replace("${CLAUDE_SKILL_DIR}", skillDir))).map((path) => `${path} does not exist`);
  return [...new Set([...wrongTools, ...spans.flatMap((code) => [...wrongCommand(code), ...wrongPath(code, file)]), ...[...called, ...rows, ...blocks].flatMap((code) => wrongCommand(code, { mustBeOne: true }))])];
}

test("the usage of the tool is read completely", () => {
  assert.ok(commands.size >= 16, [...commands.keys()].join(" "));
  assert.ok(commands.get("validate").has("--kit") && commands.get("validate").has("--system"));
  assert.ok(commands.get("setup").has("--pages") && commands.get("font").has("--look"));
  for (const option of ["--package", "--sheet", "--approve", "--compare", "--screens", "--replace"]) assert.ok(commands.get("page").has(option), option);
});

test("a wrong command, option or path is noticed", () => {
  const file = join(skillsDir, "social-post/SKILL.md");
  for (const [text, problem] of [
    ["Use `rendr <folder> --kit <kit>`.", "there is no command rendr"],
    ["Then run `aprove`.", "there is no command aprove"],
    ["Use `render <folder> --sheet`.", "render has no --sheet"],
    ["`samples --compare --screens <dir>`", "samples has no --screens"],
    ["With `--relace <file>` it works.", "no command has --relace"],
    ["## Tool command\n\n| Command | Use |\n| --- | --- |\n| `colour <image>` | measures |\n", "there is no command colour"],
    ['```bash\nnode "${CLAUDE_SKILL_DIR}/../_shared/scripts/visuals.mjs" page a.html --final\n```', "page has no --final"],
    ["Read `../_shared/web-page.md`.", "../_shared/web-page.md does not exist"],
    ["Read `references/interview.md`.", "references/interview.md does not exist"],
    ["See `web-page.md`.", "web-page.md is no file of the plugin"],
    ["Go on with `/cc-visuals:onboarding`.", "there is no skill onboarding"],
    ["Call the skill `cc-visuals:onboarding`.", "there is no skill onboarding"],
    ["`colours <image>` measures them.", "there is no command colours"],
    ["Open it with `page-pictures <file.pdf>`.", "there is no command page-pictures"],
    ["Export with `themes`.", "there is no command themes"],
    ['```bash\nnode "${CLAUDE_SKILL_DIR}/../_shared/script/visuals.mjs" <command>\n```', "${CLAUDE_SKILL_DIR}/../_shared/script/visuals.mjs does not exist"],
    ['```bash\nnode "${CLAUDE_SKILL_DIR}/../_shared/scripts/visual.mjs" <command>\n```', "${CLAUDE_SKILL_DIR}/../_shared/scripts/visual.mjs does not exist"],
  ])
    assert.deepEqual(problemsIn(text, file), [problem], text);
  for (const text of ["Use `render <folder> --kit <kit> --final`, `--auto`, `var(--color-text)` and `--size-body`.", 'Run `font "<family>" --look`.', "Read `../_shared/web-pages.md`, `web-pages.md` and `kit.md`.", "Run `rm -r <folder>`, then `/cc-visuals:social-post <topic>` or `cc-content:linkedin-post`.", "The part `graphics` has `fonts` and an `icon`.", '```bash\nnode "${CLAUDE_SKILL_DIR}/../_shared/scripts/visuals.mjs" <command> --data "y"\n```'])
    assert.deepEqual(problemsIn(text, file), [], text);
});

test("the plugin has the skills and texts of a design system", () => {
  for (const skill of ["design-system", "research-prompt"]) assert.ok(skills.includes(skill), skill);
});

// Two skills that claim the same request are called by chance.
test("a finished design is taken over by design-system, and a kit is made by visuals-onboarding", () => {
  const [system, onboarding] = ["design-system", "visuals-onboarding"].map((skill) => {
    const invoke = readFileSync(join(skillsDir, skill, "SKILL.md"), "utf8").match(/^  Invoke when .+$/m)[0];
    return [...invoke.matchAll(/"([^"]+)"/g)].map(([, phrase]) => phrase);
  });
  for (const [phrases, own, other] of [
    [["take over our corporate design", "import our design tokens", "here is our brand manual"], system, onboarding],
    [["set up visuals", "create a design kit"], onboarding, system],
  ])
    for (const phrase of phrases) {
      assert.ok(own.includes(phrase), phrase);
      assert.ok(!other.includes(phrase), phrase);
    }
});

test("the ways to take over a manual and a file with values name their commands", () => {
  const design = (file) => readFileSync(join(skillsDir, "design-system", file), "utf8");
  const missing = (file, wanted) => wanted.filter((words) => !design(file).includes(words));
  assert.deepEqual(missing("references/from-manual.md", ["`pages <file.pdf> --text`", "`check-import ", "`colors <", "drafts/basis.md", "drafts/change.md", "import.md"]), []);
  assert.deepEqual(missing("references/import-values.md", ["`values <file>`", "`--under <path>`", "`import-values ", "`--try`", "`--system <index>`", "`--replace`", "`validate --system ", "import.json", "drafts/change.md"]), []);
  assert.deepEqual(missing("references/changing.md", ["`import-values.md`", "`from-manual.md`"]), []);
  assert.doesNotMatch(design("SKILL.md"), /does not take over manuals/);
  // A change that was interrupted must not be taken for an unfinished first run, which writes into the real files.
  const [change, basis] = ["change", "basis"].map((name) => design("SKILL.md").indexOf(`**\`drafts/${name}.md\`:**`));
  assert.ok(change > 0 && change < basis);
});

test("the texts of design-system stay short enough to be read in full", () => {
  const dir = join(skillsDir, "design-system");
  const words = (file) => readFileSync(join(dir, file), "utf8").split(/\s+/).filter(Boolean).length;
  assert.ok(words("SKILL.md") < 2000, `SKILL.md: ${words("SKILL.md")}`);
  for (const name of readdirSync(join(dir, "references"))) assert.ok(words(`references/${name}`) <= 1500, `${name}: ${words(`references/${name}`)}`);
});

for (const file of texts)
  test(`${relative(skillsDir, file)} names only what exists`, () => {
    assert.deepEqual(problemsIn(readFileSync(file, "utf8"), file), []);
  });

test("every reference is named in the SKILL.md of its skill", () => {
  for (const skill of skills) {
    const dir = join(skillsDir, skill);
    const references = existsSync(join(dir, "references")) ? readdirSync(join(dir, "references")) : [];
    const text = readFileSync(join(dir, "SKILL.md"), "utf8");
    assert.deepEqual(references.filter((name) => !text.includes(`\`references/${name}\``)), [], skill);
  }
});
