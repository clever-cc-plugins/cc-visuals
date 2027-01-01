# Changing a kit

Find out what the user wants to change and do only the steps of the SKILL.md this needs: a preference is one line; a new frame is step 5 for this frame, a new template step 7 for this template, both with points 1 and 2 of step 9 (sample, clean-up of `drafts/`).

- Read the files as they are now. The user may have edited them, and their version is right.
- Run `validate` first. If it warns with `look-changed`, somebody has changed the look since the last approval. Settle that first, because your own approval would cover it unseen. "When the look has changed" in the contract says which side has changed and what to ask. An edit in a kit with `system` is settled by section 5 of `from-system.md`. **To take a change in the kit back,** put in the approved values that the findings name, with small edits, until `samples --compare` finds nothing; no approval is needed then. For a font or logo whose file has changed, look for the old file with `git log`, or ask the user for it.
- Show every change as before and after, and write only after an OK. Use small edits: parts you don't change stay as they are, letter by letter.
- Raise `version` in `kit.json` when the look changes.
- When frames, templates or form rules changed, run `samples --compare`, show what moved, and run `samples --approve` after the OK.

## Where the change belongs

- **The kit has `system`:** colors, fonts, logos, icons and rules for the whole look are changed in the design system. Call the skill `cc-visuals:design-system` with the wish; it shows the change on this kit too. Changed here is what belongs to the kit alone: frames, graphics, templates, preferences, and which part uses which mode. **A mode, a single role, a palette or a measure in the kit's own token file goes through "Try it on a copy" below,** because the approval records these values. If kit and system contradict each other, follow section 5 of `from-system.md`.
- **There is a finished design system, but the kit does not refer to it:** offer once to switch the kit over, by section 4 of `from-system.md`. If the user has just agreed to it in the skill `design-system`, do it without asking again. After a no make the change the user came for as in a project with only a kit. Only if the system names the token file of this kit, a color is changed by `cc-visuals:design-system`, because it belongs to both.
- **There is only a kit:** a color, a font or a logo is changed by "Another color, font or logo" below.

## Adding a missing part

Documents to a kit for posts and graphics, or any other: do step 2 only for what the new part needs, then step 4 for the new fields, step 5, 6 or 7, the open preferences, and step 9. In a kit with `system`, sections 2 and 3 of `from-system.md` for the new part replace steps 2 to 4. Everything else in the kit stays as it is, also where you would do it differently today. If the project has written rules and the kit has no `import.md`, offer to write one by `written-rules.md`, because a kit for posts alone has left rules aside.

## Another color, font or logo

A color has relatives: a darker one for text, pale areas, palettes, the same color in other worlds. Work them out anew, and keep the pairs readable as step 4 of the SKILL.md says. A font may stand by its name in stylesheets, header and `graphics.font`; look at sizes and special characters again. Correct the rules in `kit.md` and descriptions in the token file that speak of the old value.

If the wish is open, such as "warmer", try two or three values, look at each yourself, and show those that work. Name the files that still contain the old color, such as the logo, icons and pictures. You don't recolor a logo; the user decides about it.

If the kit's token file is one that the project uses elsewhere too, say so before you ask for the yes.

## Try it on a copy

So the user sees the change before it is written.

1. Copy the kit folder beside itself as `kit-next`, or under another free name. If `tokens` points to a file outside the folder that will change, copy that one beside its original too, and let the `tokens` of the copy name it. Remember both paths. When you switch a kit over, all copies stand on the list of section 4 of `from-system.md`.
2. **Before any change** run `samples --approve` on the copy. It records the present look; approvals of older versions hold no colors, so a comparison with them would find nothing. If the kit has no samples, make them first by step 9 of the SKILL.md. If a sample blocks, show that first.
3. Make the whole change in the copy. Run `validate` and repair errors.
4. Run `samples --compare` on the copy. Exit code 1 is expected here: `look-changed` names the values, and another font moves elements. Repair what can no longer be read or drawn. Open the `pictures`. Put `approved` and `now` of each sample that looks different next to each other with `side-by-side`, into the copy and under a name of its own, such as `before-after-<sample>-1.png`. Do this before the next comparison, which replaces the `now` pictures; it matters when you try several values. A color world without a sample shows no picture: name its changes in words.
5. Tell it in a few lines, by "When the look has changed" in the contract, and ask for one yes.
6. **After a yes** make the same change in the real files with small edits. If you made the samples in the copy because the kit had none, move them into the real kit now. Then run `validate` and `samples --approve` there, and open the stored pictures. **In both cases** delete exactly the copies of point 1, a folder with `rm -r <folder>` as a command of its own.
