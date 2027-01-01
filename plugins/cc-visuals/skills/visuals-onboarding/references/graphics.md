# Look of graphics

Settle these points; take from the material what it answers, and ask for the rest in words a user understands:

- **Where graphics appear.** "On your website in the article column, which is 720 pixels wide" or "across an A4 page, 165 mm". Every such place is one placement: `kind`, `shownAt` and the smallest type readers get there (13 px on a website and 7 pt in a document if no rule says otherwise). `width` is the width of the drawings in their own units; 1200 suits most places. Two places with nearly the same width are one placement.
- **Title in the graphic or in the caption.** Recommend the caption for articles and documents, because it can be searched, read aloud and translated. Recommend the title inside when graphics are passed on alone. Then draw a small header.
- **Form:** corner radii, connectors right-angled or free, distance from the edge, ground color. The ground is what the graphic stands on in the page, mostly white.

Then show it on real content, in `<kit>/drafts/`:

- **The project already has graphics:** redraw one with the new kit, with the same content, as an SVG by `svg-format.md`. Put the original and the new one next to each other with `side-by-side` and say what is different and why. An SVG shown this way cannot load its font, so take a PNG of the original if the project has one, and otherwise mention it.
- **There are none:** take a passage of the user's own texts that deserves a graphic, or ask for a topic. Draw two real variants that differ in weight, use of areas and lines, and arrangement, not in shades. Show them next to each other, recommend one with a reason and ask.

Run `graphic` on the drafts, with `--text <file>` when the numbers come from a text. Repair what blocks, open every preview in full and in phone size, and improve before you show anything. With several color worlds, show the chosen look once in each. Ask what should change, and show again until it fits. Write what was decided as form rules into `kit.md`, so that the next graphic is drawn the same way: weight of lines, size of type, use of areas, what the accent does.
