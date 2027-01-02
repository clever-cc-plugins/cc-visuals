# cc-visuals

A Claude Code plugin that turns ideas and texts into ready-to-use visuals in the design of the project it runs in.

Status: stage 1 (design kit and LinkedIn posts: `social-post`, `visuals-onboarding`), stage 2 (graphics in texts: `text-graphics`), stage 3 (PDF documents: `pdf-document`) and stage 2b (design systems: `design-system`, `research-prompt`, with manuals and imports, and `design-system-audit`) are built. The designs are in `docs/superpowers/specs/`, the implementation plans in `docs/superpowers/plans/`.

## Commands

- Test the pre-commit stamping script: `bash tests/stamp-shared-files/test.sh`
- Install the renderer's dependency (once per clone): `npm ci --ignore-scripts --prefix plugins/cc-visuals`
- Test the renderer and its checks: `node --test "tests/visuals/*.test.mjs"`
- Check docs across the plugin family: `python3 ../marketplace/scripts/check-doc-sync.py --root ..` (needs all family clones side by side)
- Activate hooks (once per clone): `chmod +x .githooks/pre-commit && git config core.hooksPath .githooks`

## Key Config Files

| File                                                     | Purpose                                                                                        |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `.claude/format-markdown.sh`                             | PostToolUse hook: formats Markdown files with prettier after edits                             |
| `.claude/guard-secret-files.sh`                          | PreToolUse hook: blocks reads/edits/writes of secret .env files                                |
| `.claude/learnings.md`                                   | Corrections and recurring issues, one line each with a source marker                           |
| `.claude/settings.json`                                  | Permissions, hooks, environment variables                                                      |
| `.githooks/pre-commit`                                   | Date stamping of shared files, CLAUDE.md table sync, then secret scanning (gitleaks)           |
| `.github/workflows/claude-code-review.yml`               | Reviews PRs from trusted authors: Claude reads files only, a separate job posts the comment    |
| `.github/workflows/claude.yml`                           | Runs Claude Code on `@claude` mentions in issues/PR comments/reviews, gated to trusted authors |
| `.github/workflows/release.yml`                          | Triggers the shared `clever-cc-plugins/.github` release workflow on push to `main`             |
| `.github/workflows/tests.yml`                            | Runs the tests on PRs and pushes to `main`                                                     |
| `.gitignore`                                             | Git ignore patterns                                                                            |
| `CLAUDE.md`                                              | Project instructions, loaded every message                                                     |
| `plugins/cc-visuals/.claude-plugin/plugin.json`          | Plugin manifest                                                                                |
| `plugins/cc-visuals/skills/design-system-audit/SKILL.md` | Skill: checks a grown design system, repairs it and replaces its old files                     |
| `plugins/cc-visuals/skills/design-system/SKILL.md`       | Skill: creates, takes over and changes a design system, with website pages if wanted           |
| `plugins/cc-visuals/skills/pdf-document/SKILL.md`        | Skill: turns a text into a designed, accessible PDF with a template of the kit                 |
| `plugins/cc-visuals/skills/research-prompt/SKILL.md`     | Skill: writes a prompt for deep research on a visual task                                      |
| `plugins/cc-visuals/skills/social-post/SKILL.md`         | Skill: makes LinkedIn posts with visual, post text and alternative text                        |
| `plugins/cc-visuals/skills/text-graphics/SKILL.md`       | Skill: draws graphics for passages of a text as SVG and PNG                                    |
| `plugins/cc-visuals/skills/visuals-onboarding/SKILL.md`  | Skill: sets up and changes the design kit of a project                                         |
| `scripts/stamp-shared-files.sh`                          | Pre-commit: stamps `_Last updated_` on changed `_shared/*.md`                                  |
| `scripts/sync-config-table.sh`                           | Keeps Key Config Files table in sync on each commit                                            |

## References

- `docs/skill-ideas.md` — **Read when:** starting the design, or checking what the owner has already decided
- `docs/research-prompts/README.md` — **Read when:** running research or filing its results
- `docs/family-docs.md` — **Read when:** preparing the first release, or adding, renaming or removing a skill

## Conventions

- Follow the [cc-plugin-repo-guideline](https://github.com/clever-cc-plugins/marketplace/blob/main/docs/cc-plugin-repo-guideline.md) for all structural decisions
- Every change to skills, description or icon ends with the matching steps in `docs/family-docs.md`, in the same session, including the README files of the other repos
- Releases are automatic once the first `v0.1.0` tag exists: `feat` → minor, `fix`/`perf` → patch, `!` or `BREAKING CHANGE:` → major, everything else → no release. Choose commit types accordingly
- The plugin is written from scratch from requirements and public documentation. Don't copy code or rule texts from other projects. Read them only when the owner points to them, and take over findings, not wording
- Nothing project-specific goes into the plugin: colors, fonts, logos and layouts belong to the design kit of the project that uses it
- The plugin never requires a sibling plugin; it uses one when it is installed

## Don't

- Don't commit secrets or credentials to git
- Don't use `--force` flags — fix the underlying issue instead
- Don't add the plugin to the marketplace catalog before the first version is usable

## Learnings

When the user corrects a mistake or points out a recurring issue, record a one-line summary in `.claude/learnings.md` by `plugins/cc-visuals/skills/_shared/learnings-protocol.md`: add a source marker, and replace a contradicted entry instead of appending a second one. Don't modify `CLAUDE.md` directly.

## Compact Instructions

When compacting, preserve: list of modified files, current test status, open TODOs, and key decisions made.
