# Keeping the family docs in sync

cc-visuals is described in several repos. This page lists every place, so that a release never leaves one behind. The drift check in the marketplace repo compares most of them:

```
python3 ../marketplace/scripts/check-doc-sync.py --root ..
```

Run it from this repo with clones of all family repos next to it, with every repo pulled. It also runs weekly in the marketplace repo against GitHub, but only for plugins that are in the catalog.

## First release

Until the first version is usable, the plugin stays out of the catalog and the org profile, because an install would deliver a plugin without skills. No `vX.Y.Z` tag exists before that, so the release workflow does nothing on pushes to `main`.

When the first version is finished:

1. **This repo**
   - [ ] README in the family standard: replace the development note, "Planned output" and "Status" with a skill table (`/cc-visuals:<skill>`), the full installation section (copy from a sibling) and "Getting Started"
   - [ ] `CLAUDE.md`: update the status line and the skill descriptions in the config table
   - [ ] `plugin.json`: version `0.1.0`, description final
   - [ ] GitHub: description and topics still fit; CodeQL default setup covers the languages in use
   - [ ] Tests run in `.github/workflows/tests.yml`
2. **`.github` repo (org profile)**
   - [ ] `assets/plugin-icons/cc-visuals.svg` (copy of `assets/icon.svg`) and a row in `assets/plugin-icons/README.md`
   - [ ] `profile/README.md`: plugin and skill badges including their alt texts, plugin table, quick-start list, "`<N>` plugins ship `/slash` commands", "`<N>` plugins available"
3. **`marketplace` repo**
   - [ ] `.claude-plugin/marketplace.json`: new entry with `git-subdir`
   - [ ] `README.md`: plugin count, install line, table row, footer link
4. **Sibling plugin repos**
   - [ ] Footer link to cc-visuals in the README of every other plugin
   - [ ] cc-content and cc-concept: mention cc-visuals where a skill hands over to visuals, if the design provides for it
5. **Workspace** (parent folder of the clones, not a Git repo)
   - [ ] `CLAUDE.md`: purpose in the repo table is up to date
6. **Release**
   - [ ] `git tag -a v0.1.0 -m "v0.1.0" && git push origin v0.1.0 && gh release create v0.1.0 --generate-notes`
   - [ ] From here on, the release workflow bumps the version, tags and publishes a release on every push to `main` that contains `feat`, `fix` or `perf` commits
   - [ ] Drift check passes; install the plugin from the marketplace in a fresh project and run one skill

## Every later change

| Change                                 | Update                                                                                                                                              |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skill added, renamed or removed        | Skill table in this README; row in the marketplace README; skill badge, quick-start list and "+N more" in the org profile; then run the drift check |
| Plugin does something new              | `plugin.json`, the entry in `marketplace.json`, the texts in the marketplace and org profile tables, the GitHub description                         |
| Icon changed                           | `assets/icon.svg`, `plugins/cc-visuals/.claude-plugin/icon.png`, `plugin-icons/cc-visuals.svg` in the `.github` repo                                |
| `_shared/learnings-protocol.md` edited | The same file in every plugin repo with skills                                                                                                      |
