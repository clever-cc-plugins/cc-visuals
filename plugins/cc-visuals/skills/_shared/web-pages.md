# Web pages

_Last updated: 2027-01-01_

What the tool reports about fonts, the website theme and pages, and how to repair it.

## What the tool reports

`block` has to be repaired, `warn` has to be looked at. `text` names the file, token or address, `detail` says more. Repair the cause: colors, sizes and fonts in the design system, never in the exported theme.

### Fetching a font

The command `font`. None of these leaves a part of the family behind. A family with spaces in its name needs quotes.

| Code              | Meaning                                                                         | Usual repair                                                                                          |
| ----------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `font-unknown`    | the Google Fonts repository has no family of that name                          | check the spelling; otherwise ask the user for the font file and its licence                          |
| `font-exists`     | another file or a link already has the name of a file to be stored              | ask what it is; move it away, or choose another folder with `--out`                                   |
| `font-damaged`    | a font, its licence or the description of the family is empty or cannot be read | try again later; otherwise ask the user for the file and its licence, or choose another font together |
| `network-missing` | the repository could not be reached or did not send a file; exit code 2         | try again later, or ask the user for the file and its licence; never fetch it another way             |

### Exporting the theme

The command `theme`. If something blocks, no file is written.

| Code                         | Meaning                                                                                                | Usual repair                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `contrast-weak`              | two colors that meet are too close, in the world and mode that `text` names                            | give the role a color with the contrast that `detail` asks for; a brand color too weak for text stays for shapes       |
| `size-ignores-zoom`          | browser zoom cannot bring this text size to 200%, because it grows too much with the window            | bring its values for phone and desktop closer together                                                                 |
| `font-not-in-system`         | a font token names a family that is not among the `fonts` of the system                                | add the font there, with `"installed": true` if there is no file, or take the name out                                 |
| `font-not-included`          | the font is only installed on this machine, so most visitors will not see it                           | if its licence allows websites, put the file into the system; otherwise tell the user which font visitors see instead  |
| `font-not-converted`         | the font could not be made smaller; the theme has the original file, which works but loads more slowly | run `setup --documents`, set up what it names, and export again                                                        |
| `font-without-licence`       | no licence text beside the font or in the folder above                                                 | put it there as `OFL.txt` or `LICENSE.txt`; if there is none, ask whether the font may be on a website                 |
| `token-not-in-theme`         | the theme has no variable for this token                                                               | compare its name and type with `design-system-format.md`; fine if no page needs it                                     |
| `variable-empty`             | a world or mode lacks colors that others have                                                          | add the roles that `detail` names, or do not use these variables there                                                 |
| `generated-edited`           | somebody changed a generated file, or the tool did not write it                                        | show the user the difference; take the change into the system, or replace the file with `--replace <file>` after a yes |
| `generated-conflict`         | a link, a folder or a file is in the way                                                               | do what `detail` says after asking what it is; `--replace` does not help here                                          |
| `generated-leftover`         | a file of an earlier export that is no longer needed; the tool does not delete it                      | remove it if no page uses it                                                                                           |
| `generated-leftover-changed` | the same, but somebody has changed the file since                                                      | ask what it is for, and leave it until that is clear                                                                   |

### Opening a page

The page gets only files of its package: the folder that is handed over, or the whole project if none is named. The theme comes from the design system, whatever the file `theme.css` contains; `theme-outdated` says when the two do not fit.

The command `page` also reads the source and reports, with the same codes, addresses that the browser never asked for: a picture for another width, a ground for a state such as hover, a video, an icon, or an address inside an SVG file. Links to other websites are fine, and so are links to pages that do not exist yet.

| Code               | Meaning                                                                                                                                                                                                | Usual repair                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `page-active`      | a script, an event handler, an embedded page or object, a `javascript:` address, a `<meta http-equiv>` other than the character set, or a drawing with a style sheet of its own; nothing of it was run | remove it, also a block of data; if `detail` names an SVG file, remove it there                                                                        |
| `page-markup`      | `<noscript>`, `<template>` or `<base>`: a page without scripts does not need them, and they can hide something from the check                                                                          | remove the element and keep what visitors should see; for `<base>` write addresses relative to the page; one in a comment counts too                   |
| `page-encoding`    | a page does not say early that it is UTF-8, or an HTML, CSS or SVG file has or declares another encoding, or holds signs that switch to one                                                            | save the file as UTF-8, with `<meta charset="utf-8">` first in `<head>`; in a text about encodings write `charset: latin1` instead of `charset=latin1` |
| `data-address`     | a picture, font or style that stands in an address, such as `data:` or `blob:`; `text` names the kind, `detail` the file if the browser knows it                                                       | save it as a file in the package and use its path there                                                                                                |
| `blocked-resource` | an address on the network, or a file that is not HTML, CSS, an image or a font                                                                                                                         | put the file into the package and use its path there; remove hints such as `preconnect`                                                                |
| `outside-package`  | a file outside the package, also through a link, or an address that begins with `/` or `file:`                                                                                                         | copy the file into the package and use an address relative to the page                                                                                 |
| `file-missing`     | there is no such file, it cannot be read, or the address is not valid; for `theme.css`, the page does not load the theme                                                                               | correct the path or the rights of the file; a percent sign in a file name is written `%25`                                                             |
| `file-too-large`   | a file has more than 50 MB, or a text file would when it is sent; the browser cannot take it, so it was left out                                                                                       | save pictures and videos much smaller; for a font of the system, use one with fewer characters                                                         |
| `font-failed`      | a font file of the system or the page cannot be read                                                                                                                                                   | replace the file; if it belongs to the system, do so there                                                                                             |

### Checking pages

The command `page <file.html>... --system <design-system.json>`. Name the folder that is handed over with `--package`, and all its pages at once: only then can the tool say which variables no page uses. A page is opened at 320, 390, 768 and 1440 px in every mode that any color world has, because a part of a page can show another world than the rest; a world without that mode stays as it is. It is looked at first as it is, then with every `<details>`, popover and `<dialog>` that a button with `command="show"` opens, and then with each other `<dialog>` alone, as a modal one. With `--sheet` a page with samples is opened at 1440 px only. `detail` ends with the widths and modes a finding was seen in. Pictures at 390 and 1440 px lie in `preview/` beside the page; do not hand them over.

Repair the first width that has a finding, and check again: the others often go with it.

**Barriers**

| Code                  | Meaning                                                                                                                                                                                         | Usual repair                                                                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `axe-<rule>`          | a violation of WCAG 2.2 A or AA that axe-core found; the most frequent rules are below                                                                                                          | do what `detail` says                                                                                                                    |
| `contrast-hover`      | a text gets too weak under the pointer, on a link or control or on a box around it                                                                                                              | swap two roles that belong together, such as a button and its text, or underline instead of changing the color                           |
| `contrast-focus`      | the same with keyboard focus                                                                                                                                                                    | leave text and ground as they are and add an outline                                                                                     |
| `contrast-visited`    | a link that was followed already is too weak on its ground, at rest, under the pointer or with keyboard focus                                                                                   | give `:visited` a role that is made for this ground; a link that looks like a button needs its own `:visited`                            |
| `focus-invisible`     | nothing changes when this element gets the keyboard focus                                                                                                                                       | give `:focus-visible` an outline of `var(--color-focus)`; for a hidden field, its label; bring a skip link into the window with `:focus` |
| `focus-hidden`        | something lies completely over the element that has the focus, mostly a header that stays in place, on the way back                                                                             | set `scroll-padding-top` on `html` to the height of the header, or `scroll-padding-bottom` for a bar at the bottom                       |
| `heading-skipped`     | a heading leaves out a level (`warn`)                                                                                                                                                           | use the next level, and choose its size with CSS                                                                                         |
| `text-on-picture`     | the contrast of a text on a picture or gradient cannot be measured (`warn`)                                                                                                                     | give the text a plain ground of its own; otherwise look at it in every width and mode                                                    |
| `contrast-unmeasured` | the contrast of a text could not be measured, also under the pointer or with keyboard focus, for the reason in `detail` (`warn`); where every possible ground is strong enough, nothing is said | give the text a plain ground of its own, or look at it in every width and mode                                                           |

The rules of axe-core that come up most:

| Code                              | Usual repair                                                                                                         |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `axe-color-contrast`              | use the role that is made for this ground; do not mix colors of your own, and do not make text weaker with `opacity` |
| `axe-image-alt`                   | say what the picture tells in `alt`; `alt=""` if it only decorates                                                   |
| `axe-svg-img-alt`                 | give a drawing with `role="img"` an `aria-label`, or `aria-hidden="true"` if it only decorates                       |
| `axe-link-name`                   | put a text into the link, or `aria-label` on a link that only has an icon                                            |
| `axe-button-name`                 | the same for a button                                                                                                |
| `axe-label`                       | connect a `<label for="…">` with the field; a placeholder is no label                                                |
| `axe-link-in-text-block`          | underline links inside a text, because color alone does not show them                                                |
| `axe-target-size`                 | make links and buttons at least 24 by 24 px with padding, or leave more space between them                           |
| `axe-html-has-lang`               | write the language of the page, such as `<html lang="en">`                                                           |
| `axe-document-title`              | give the page a `<title>` of its own                                                                                 |
| `axe-list`                        | put only `<li>` into `<ul>` and `<ol>`                                                                               |
| `axe-meta-viewport`               | write `width=device-width, initial-scale=1` and nothing that forbids zoom                                            |
| `axe-scrollable-region-focusable` | give a box that scrolls `tabindex="0"`, `role="region"` and an `aria-label`                                          |

**Layout and text**

| Code               | Meaning                                                                                                                                                                                                     | Usual repair                                                                                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scrolls-sideways` | at 320 px the page is wider than the window, or a dialog, popover or fixed part, or what is in it, has no room there, or `html` or `body` cuts off a picture or field, or a text or form has to be scrolled | `min-width: 0` or `flex-wrap` for parts in a row, `overflow-wrap: break-word` for long words; a table or code goes into a box of its own with `overflow-x: auto` |
| `viewport-missing` | without `<meta name="viewport">` a phone shows the page as a small picture of the desktop page                                                                                                              | write `<meta name="viewport" content="width=device-width, initial-scale=1">` into `<head>`                                                                       |
| `text-cut`         | a part of a text cannot be seen: as it is, with the wider text spacing of WCAG 1.4.12, or with text at twice its size                                                                                       | `min-height` instead of `height`, no `overflow: hidden` around text; a teaser may be cut short if it links to the whole text                                     |
| `text-shortened`   | a text is cut short on purpose, with an ellipsis or `line-clamp`, and nothing leads to the whole of it, or a checkbox has to be ticked to see the rest (`warn`)                                             | show the whole text, or link to where it stands; `<details>` instead of a checkbox                                                                               |
| `line-long`        | the lines of a text have more than 80 characters on average, or 40 in Chinese, Japanese and Korean (`warn`)                                                                                                 | limit the width of the text, not of the page                                                                                                                     |
| `font-foreign`     | a character is drawn with a font that is not in the system, or the page brings a font of its own                                                                                                            | use another character, such as a drawing instead of an emoji; `font: inherit` for fields and buttons; a font the site needs belongs in the design system         |
| `font-large`       | a font file has more than 300 KB (`warn`)                                                                                                                                                                   | leave out styles the site does not use, in the design system; fonts for Chinese, Japanese and Korean stay large                                                  |
| `filler-text`      | the text only fills the space                                                                                                                                                                               | write what belongs there, or leave the part out                                                                                                                  |

**Values**

| Code             | Meaning                                                                                                                                                                                                                                        | Usual repair                                                                                                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value-foreign`  | a color, font, type size, corner or shadow that is not from the theme, or a variable of the theme that the page sets differently                                                                                                               | use the variable that `detail` suggests; a fallback such as `var(--color-text, …)` can go; if none fits, the system lacks something: ask the user, and add it there. Thin lines, spacing and layout widths are free, also `em` sizes, `0`, `50%`, `inherit`, `currentColor` and `transparent` |
| `role-missing`   | the page uses a variable that the theme does not have, or a name that begins with `--_`                                                                                                                                                        | compare it with the names in `detail`; own variables are fine if the page sets them                                                                                                                                                                                                           |
| `theme-outdated` | with `--package`: the exported `theme.css` is missing, was edited, or comes from an older state of the design system, so visitors would see something else than these pictures; `detail` names what differs (`warn`, but it stops an approval) | export with `theme` into the package and check again; if the export refuses, repair in the system what it names; expected while you try a change with a copy of the index                                                                                                                     |
| `theme-unused`   | variables that no page of the package uses (`warn`)                                                                                                                                                                                            | nothing, if they are for parts still to come; otherwise look whether a role was forgotten                                                                                                                                                                                                     |

**What was not checked**

| Code              | Meaning                                                                                                                                                                           | Usual repair                                                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `page-unchecked`  | the page is too large, takes too long, or has a field whose `id` is the name of a function that the checks need; its other findings may be incomplete                             | do what `detail` says and check again; never hand over a page that still has this finding                 |
| `stops-unchecked` | the page has more than 200 stops for the Tab key, and only the first 200 were looked at (`warn`)                                                                                  | try the others yourself with the keyboard, or put fewer links on the page                                 |
| `content-unseen`  | texts or controls that were hidden in every width, so nothing of them was checked, for example a menu that opens with a hidden checkbox; text only for paper is left out (`warn`) | use `<details>`, `<dialog>` or a `popover`, which the check opens; otherwise look at every state yourself |

### Approving pages and noticing changes

Once the user has said yes to the pages, record them: `page <file.html>... --system <design-system.json> --package <dir> --approve --screens <dir>`. It checks the pages once more. If something blocks in one of them, also a `theme.css` that does not fit the system, nothing is written for any. Otherwise the folder, usually `screens/` in the package, gets the pictures `<page>-<width>-<mode>.png` and the record `approved.json`, and `written` and `removed` in the answer name the files. Other approved pages stay as they are. A page that no longer exists leaves the record, together with its pictures; every other file in the folder stays. Two pages with the same file name cannot be approved in one folder. The folder must not hold the pages themselves.

After a change to the system or the pages, run the same with `--compare` instead of `--approve`. It only says what differs from the approval and does not check the pages again. For every page with a finding, `pictures` has the views in each width and mode: `approved` is the approved picture, `now` the page as it is today, and `null` means that there is no such picture. The comparison takes the values of the design system as they are now, so the theme need not be exported first. A page that was approved with `--sheet` is compared as a sheet, also without the option.

It does not notice a picture in the package that was replaced by another of the same size, a color the page now takes from another role, or a change inside a closed menu or dialog. Look at the page itself after such changes.

| Code                | Meaning                                                                                                                                                                                                   | Usual repair                                                                                                                                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `look-changed`      | a color, another token, a font, a logo or the default world of the design system has changed since the approval; a new role counts, another new token does not, because nothing approved can have used it | show the user `pictures`; approve again after a yes, or take the change back in the design system                                                                                                                                                |
| `sample-shifted`    | an element moved or has another size; `detail` has both, in the first width it was seen in                                                                                                                | the first one named is often the cause of the others; approve again after a yes, or repair the page                                                                                                                                              |
| `sample-changed`    | an element is new or gone, also one whose text or place among its neighbors changed                                                                                                                       | the same                                                                                                                                                                                                                                         |
| `sample-unapproved` | the page was never approved in this folder, or its approval has no pictures for a mode that is opened today (`warn`); `detail` says which                                                                 | show it to the user, then approve it                                                                                                                                                                                                             |
| `samples-stale`     | the pages in `text` were approved with another browser or version of the plugin (`warn`); stands in `findings` at the top level                                                                           | nothing if no page has a finding; otherwise look at `pictures`: a small shift everywhere comes from this, so approve again after a yes                                                                                                           |
| `approval-damaged`  | `approved.json` cannot be read, so nothing was compared or written                                                                                                                                        | do what `detail` says: another folder if the file belongs to something else; otherwise an older version from Git, or remove the file, look at all pages and approve all of them again, with `--replace <picture>` for each picture that is there |
| `picture-foreign`   | the approval would replace files that are not in its record, so nothing was checked or written                                                                                                            | ask what they are; move them away or choose another folder; `--replace <picture>` for each one only if it comes from an earlier approval that lost its record                                                                                    |
| `picture-missing`   | an approved picture is not in the folder any more (`warn`)                                                                                                                                                | bring it back from Git, or show the page to the user and approve it again                                                                                                                                                                        |
| `approval-leftover` | an approval broke off or could not clean up, and left a folder `.approval-…` or an outdated picture (`warn`)                                                                                              | look whether an earlier picture in the folder is missed, then remove what `text` names                                                                                                                                                           |

`--compare` also reports what goes wrong while a page opens, such as `file-missing`, and `page-unchecked`: repair these first, because the pictures are not to be trusted until then.

## Type and spacing across sizes

- Take type sizes from `--size-…`. The theme already moves them between phone and desktop, so a page needs no sizes of its own for single widths. What lies between two of them is written in `em`.
- Line height without a unit, from `--leading-…`, so that it grows with the text. Titles are set tighter than running text; look at a title of three lines on a phone.
- Limit running text to about 45 to 75 characters. The unit `ch` is the width of a zero, and most letters are narrower: `60ch` can hold more than 80 of them.
- Space comes from few steps. What belongs together stands closer than what does not: a heading is nearer to its text than to the one before.
- Begin with the phone. Add columns where the content has room for them, not at the width of a certain device. `repeat(auto-fit, minmax(min(100%, …), 1fr))` often needs no media query at all.
- Boxes with text get no fixed height, so that they can grow with larger text and longer languages.
- Write `margin-inline`, `padding-inline-start` and `text-align: start` instead of left and right if the site has or may get a language that is written from right to left.

## Parts and their states

Every link and control has these states, side by side on the page with all parts:

| State        | What it needs                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| at rest      | recognisable without pointing at it: links in a text are underlined, buttons have a ground or a line                    |
| hover        | a small change that is not the only sign of anything, because a phone has no pointer                                    |
| focus        | an outline of `var(--color-focus)` with some distance, for `:focus-visible`; never `outline: none` without another sign |
| visited      | a role of its own in lists of articles; in navigation and on buttons the same as at rest                                |
| current page | `aria-current="page"`, and a sign other than color alone, such as a line or a heavier weight                            |
| error        | the text says what to do, next to the field and connected with `aria-describedby`; the status color only supports it    |

States take no new colors unless the system has a role for them. They swap roles, underline, or add a line or a shape.

- **Navigation** works without a script: a row on wide windows, and `<details>` or a `popover` on narrow ones. A header that stays in place needs `scroll-padding-top` on `html`.
- **Skip link** as the first element of the page. It comes into view with `:focus`.
- **Tables and code** scroll in a box of their own that the keyboard can reach.
- **Forms** have a visible label for every field, `autocomplete` where the browser can help, and a border that can be told from its ground.
- **Pictures** have `width` and `height`, so that nothing jumps while they load.

## Looking at a page

The tool cannot tell whether a page is good. Open the pictures of both widths and answer in one sentence each:

- Does the first screen say whose site this is, what it offers and what to do next?
- Is it recognisable with the logo covered? Which shape of the design system carries it?
- Does the proportion of colors follow the rules of the design system?
- Does it work in both widths, or was one derived from the other as an afterthought?
- Is there a part that is only there because websites usually have it, such as a small label above the title, three equal cards, a gradient, or icons in tinted squares? It goes unless the content needs it.
- Is any text cut, crowded or lying on something it should not? The tool does not see text that overlaps other text.
- Does the dark mode look chosen, or only inverted? Can pictures and logos be seen in it?

What a person still has to try: use the page with the keyboard alone, listen to it with a screen reader, and open it on a real phone.
