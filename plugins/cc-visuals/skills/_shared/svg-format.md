# Format of a graphic

_Last updated: 2026-12-25_

A graphic is one SVG file, and this file is source and result at once. You write shapes and texts with coordinates; the tool breaks lines, sets colors and draws icons into the same file. Calling it twice changes nothing.

## A whole file

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 420" lang="en" data-placements="web" data-form="two steps with a gate" data-kicker="Boat care">
  <title>Only a dry hull gets new paint</title>
  <desc>The hull dries first. Only when it is dry is it painted.</desc>
  <rect width="1200" height="420" data-fill="surface"/>
  <g data-header=""/>
  <path d="M440 310H742" fill="none" stroke-width="3" data-stroke="line" data-connector=""/>
  <path d="M760 310L742 301V319Z" data-fill="line"/>
  <rect x="510" y="288" width="150" height="44" data-fill="surface"/>
  <text x="585" y="310" font-size="24" text-anchor="middle" data-valign="middle" data-fill="muted">if dry</text>
  <g id="step-dry" data-item="">
    <rect x="60" y="240" width="380" height="140" data-fill="field"/>
    <text x="250" y="310" font-size="28" text-anchor="middle" data-width="320" data-valign="middle" data-fill="text">Let the hull dry</text>
  </g>
  <g id="step-paint" data-item="">
    <rect x="760" y="240" width="380" height="140" data-fill="accent"/>
    <text x="950" y="310" font-size="28" font-weight="700" text-anchor="middle" data-width="320" data-valign="middle" data-fill="on-accent">Paint</text>
  </g>
</svg>
```

- **Size:** `viewBox` starts at `0 0`. The width comes from the placement (`validate` lists it), the height is free and follows the content.
- **Type:** `validate` gives the smallest type per placement in units of the drawing. Labels look calm at one and a half times that size. Use at most three sizes and two weights.
- **Order of layers:** a rect in the surface color over the whole drawing, connectors, patches under labels on connectors, areas and boxes, texts. What comes later covers what came before.
- **Groups** hold what belongs together and carry a readable `id` such as `step-dry`, so that a person finds it in a drawing program. Everything else gets an `id` from the tool.
- **Header:** `<g data-header=""/>` is filled with the kit's header, the title and the kicker when the kit puts titles inside. Then the drawing starts below `headerHeight`. When the kit puts titles into the caption, leave the group and `data-kicker` out.
- **`title` and `desc`** are required. `desc` is the alternative text: what the graphic says, with its essential values, not what it looks like.

## Attributes the tool reads

On the `svg` element:

| Attribute         | Value                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| `lang`            | language of the texts, decides line breaks, number marks and direction                         |
| `data-placements` | one or more placements of the kit, separated by spaces; the strictest smallest type counts     |
| `data-form`       | the form in a few words, such as "flow with a gate"; the tool warns when two graphics share it |
| `data-kicker`     | short line above the title, only with a header                                                 |
| `data-world`      | color world of the kit; leave it out for the default                                           |

On elements inside:

| Attribute                  | On                    | What it does                                                                                                                                         |
| -------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-width`               | `text`                | breaks the text into lines of at most this width                                                                                                     |
| `data-valign`              | `text`                | what `y` means: baseline of the first line (`top`, the default), middle of the block (`middle`), baseline of the last line (`bottom`)                |
| `data-line-height`         | `text`                | distance between lines as a multiple of the type size, 1.25 if not given                                                                             |
| `data-fill`, `data-stroke` | shapes, texts, `stop` | color by name: a role of the world (`text`, `muted`, `accent` …), `category-1`, `step-1`, `status-<name>-area`, `-line`, `-text`                     |
| `data-icon`                | empty `g`             | draws an icon of the kit, with a place in `data-box`, as in `"left top size"`, and a color name in `data-color`; find icons with the command `icons` |
| `data-header`              | empty `g`             | see above                                                                                                                                            |
| `data-item`                | group or shape        | counts as one of the elements a reader has to take in                                                                                                |
| `data-connector`           | line or path          | marks a connection, without its arrowhead; the kit may ask for right angles                                                                          |
| `data-chart`, `data-axis`  | `g`                   | a chart: `bars`, `stacked`, `points` or `areas`; `x` or `y` is the direction in which values are read, not needed for `areas`                        |
| `data-value`               | shapes in a chart     | the value as a plain number: `1200.5`, `-12`; the tool compares it with length, position or area and with the label                                  |
| `data-reversed`            | chart of points       | the scale runs the other way on purpose, as for ranks: more is lower or further back; the graphic says so                                            |
| `data-notation`            | `g` or shape          | follows a notation such as `UML`, named in the value; corners and slanted connectors in it need not fit the kit                                      |
| `data-decor`               | shapes                | carries no meaning, for example a grid line; without the contrast a meaningful shape needs                                                           |
| `data-structural`          | texts, `tspan`        | a number that only counts, such as a step number; needs no source                                                                                    |

The tool writes `data-line`, `data-break`, `data-fallback` and `data-shift` into the `tspan` elements of a text. They keep what the next run needs. When a line of a centred or right-aligned text has several parts, the tool sets `text-anchor="start"`, places every part itself, because Inkscape would draw them over each other otherwise, and notes the alignment you asked for in `data-anchor`. To change the alignment then, change `data-anchor`. To change a text, replace the whole content of the `text` element with the plain new wording.

**Texts:** `x` is where a line starts, is centred or ends, by `text-anchor`. A comment inside a text moves to its beginning. Emphasis is a `tspan` with `font-weight` or `data-fill`; subscripts and superscripts are a `tspan` with a smaller `font-size` and `dy`. A soft hyphen (`&#xAD;`) marks where a long word may break, a no-break space keeps a number and its unit together. `dx` does not survive where the tool writes the lines, so it is refused there. Leave a text at least the kit's `minDistance` from every line and edge.

## What stays out

- **Refused always**, because it could do or load something: scripts, event handlers, animation, `foreignObject`, links to files or the network.
- **Not in our drawings**, because drawing programs or document tools handle it badly: `style` and `class`, `marker`, `filter`, `mask`, `clipPath`, embedded images, a DOCTYPE, `text-decoration` (WeasyPrint leaves it out; draw the line as a path). Arrowheads are small paths. Gradients need `gradientUnits="userSpaceOnUse"` and take their colors from `data-fill` on each `stop`.
- **Other encodings than UTF-8.**
- **Colors and fonts as values.** Only names from the kit. The font is set by the tool.

A document tool such as WeasyPrint places the letters of an SVG one by one. Letter pairs are not moved closer together, so lines can be about one per cent longer than in the preview, and scripts whose letters join or carry marks (Arabic or Devanagari, for example) fall apart. The tool then makes a PNG for the document as well; use that one.

## Building blocks

Parts to combine and change, not layouts. All words and numbers are examples. The corners are sharp here; take `rx` from the radii `validate` lists.

### Box with a label

```svg
<g id="box-dock" data-item="">
  <rect x="60" y="60" width="320" height="140" data-fill="field"/>
  <text x="220" y="130" font-size="28" text-anchor="middle" data-width="260" data-valign="middle" data-fill="text">Book the <tspan font-weight="700">dry dock</tspan> early in the year</text>
</g>
```

### Right-angled connector with an arrowhead

The line ends where the arrowhead begins, and the tip touches the target. Decide what the arrow means, and use one meaning per style.

```svg
<path d="M380 130H470V330H542" fill="none" stroke-width="3" data-stroke="line" data-connector=""/>
<path d="M560 330L542 321V339Z" data-fill="line"/>
```

### Label on a connector

A patch in the color of the ground interrupts the line. It is a little larger than the label.

```svg
<path d="M60 120H542" fill="none" stroke-width="3" data-stroke="line" data-connector=""/>
<path d="M560 120L542 111V129Z" data-fill="line"/>
<rect x="215" y="98" width="170" height="44" data-fill="surface"/>
<text x="300" y="120" font-size="24" text-anchor="middle" data-valign="middle" data-fill="muted">weekly</text>
```

### Bars

Choose a scale first, here 20 units per boat, and calculate every length from it. The names stand at the bars, there is no legend.

```svg
<g id="chart-repairs" data-chart="bars" data-axis="x">
  <text x="260" y="90" font-size="26" text-anchor="end" data-width="200" data-valign="middle" data-fill="text">Hull</text>
  <rect x="280" y="60" width="800" height="60" data-fill="accent" data-value="40"/>
  <text x="1100" y="90" font-size="26" font-weight="700" data-valign="middle" data-fill="text">40</text>
  <text x="260" y="170" font-size="26" text-anchor="end" data-width="200" data-valign="middle" data-fill="text">Sails</text>
  <rect x="280" y="140" width="240" height="60" data-fill="muted" data-value="12"/>
  <text x="540" y="170" font-size="26" font-weight="700" data-valign="middle" data-fill="text">12</text>
</g>
```

### Points over time

Here 10 units stand for one boat. The line through the points needs no value, every point does.

```svg
<g id="chart-season" data-chart="points" data-axis="y">
  <path d="M120 400H1080" fill="none" stroke-width="2" data-stroke="line"/>
  <path d="M200 340L600 260L1000 180" fill="none" stroke-width="4" data-stroke="accent"/>
  <circle cx="200" cy="340" r="10" data-fill="accent" data-value="12"/>
  <circle cx="600" cy="260" r="10" data-fill="accent" data-value="20"/>
  <circle cx="1000" cy="180" r="10" data-fill="accent" data-value="28"/>
  <text x="200" y="305" font-size="26" text-anchor="middle" data-fill="text">12</text>
  <text x="600" y="225" font-size="26" text-anchor="middle" data-fill="text">20</text>
  <text x="1000" y="145" font-size="26" text-anchor="middle" data-fill="text">28</text>
  <text x="200" y="440" font-size="24" text-anchor="middle" data-fill="muted">Spring</text>
  <text x="600" y="440" font-size="24" text-anchor="middle" data-fill="muted">Summer</text>
  <text x="1000" y="440" font-size="24" text-anchor="middle" data-fill="muted">Autumn</text>
</g>
```

### Number tile

A number needs something to compare it with: a total, a period, the value before.

```svg
<g id="tile-seams" data-item="">
  <rect x="60" y="60" width="340" height="220" data-fill="field"/>
  <text x="90" y="150" font-size="72" font-weight="700" data-fill="text">1 in 4</text>
  <text x="90" y="200" font-size="24" data-width="280" data-fill="text">boats needs a new seam every year</text>
</g>
```

### Step card

```svg
<g id="step-seams" data-item="">
  <rect x="60" y="60" width="320" height="250" data-fill="field"/>
  <g data-icon="check" data-box="90 90 64" data-color="text"/>
  <text x="350" y="122" font-size="40" text-anchor="end" data-valign="middle" data-fill="text" data-structural="">2</text>
  <text x="90" y="205" font-size="28" font-weight="700" data-width="260" data-fill="text">Seal the seams</text>
  <text x="90" y="250" font-size="24" data-width="260" data-fill="text">Start at the keel</text>
</g>
```

### Lane

One lane per person or team, their name at the start. A connector that changes the lane is a handover.

```svg
<g id="lane-yard">
  <rect x="40" y="60" width="1120" height="160" data-fill="field"/>
  <text x="64" y="140" font-size="24" font-weight="700" data-width="150" data-valign="middle" data-fill="text">Boatyard</text>
  <path d="M500 140H622" fill="none" stroke-width="3" data-stroke="line" data-connector=""/>
  <path d="M640 140L622 131V149Z" data-fill="line"/>
  <rect x="240" y="95" width="260" height="90" stroke-width="2" data-fill="surface" data-stroke="line" data-item=""/>
  <text x="370" y="140" font-size="24" text-anchor="middle" data-width="210" data-valign="middle" data-fill="text">Check the hull</text>
  <rect x="640" y="95" width="260" height="90" stroke-width="2" data-fill="surface" data-stroke="line" data-item=""/>
  <text x="770" y="140" font-size="24" text-anchor="middle" data-width="210" data-valign="middle" data-fill="text">Write the offer</text>
</g>
```

### Dimension line for a plan to scale

A graphic is shown in different sizes, so a scale such as 1:50 would be wrong. A scale bar stays true. Here 100 units are one metre.

```svg
<g id="plan-shed">
  <rect x="300" y="80" width="600" height="280" stroke-width="4" data-fill="field" data-stroke="line"/>
  <path d="M300 400V440M900 400V440M300 420H900" fill="none" stroke-width="2" data-stroke="line"/>
  <rect x="520" y="398" width="160" height="44" data-fill="surface"/>
  <text x="600" y="420" font-size="24" text-anchor="middle" data-valign="middle" data-fill="text">6.00 m</text>
  <path d="M300 520H400M300 512V528M400 512V528" fill="none" stroke-width="2" data-stroke="line"/>
  <text x="424" y="520" font-size="24" data-valign="middle" data-fill="text">1 m</text>
</g>
```

## What the tool reports

| Code                                                                                                                                                                 | Meaning                                                                                           | What to do                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `graphic-active`                                                                                                                                                     | the file could run or load something                                                              | remove it; a file from a drawing program is exported again as plain SVG; the tool does not touch the file                  |
| `graphic-format`                                                                                                                                                     | something drawing programs or document tools handle badly                                         | draw it with plain shapes; put colors, fonts and sizes into attributes                                                     |
| `graphic-invalid`                                                                                                                                                    | the file is no SVG, or a value the tool needs is missing or wrong                                 | the detail names the attribute and the allowed values                                                                      |
| `color-unknown`                                                                                                                                                      | the color name is not in this world of the kit                                                    | choose one of the names in the detail; never write the color value instead                                                 |
| `word-too-wide`                                                                                                                                                      | one word is wider than `data-width`                                                               | a wider block, a shorter word, or a soft hyphen where the word may break; never a smaller font for one word                |
| `font-faked`                                                                                                                                                         | the kit has no font for this weight or style                                                      | use one the kit has, or have the font added to the kit                                                                     |
| `text-small`, `text-too-near`, `text-margin`, `text-cut`, `text-overlap`, `contrast-text`, `contrast-shape`, `covered`, `color-foreign`, `font-foreign`, `last-line` | as for posts, see `layout-and-legibility.md`; sizes are in units of the drawing                   | the same remedies; first more room or fewer words, never smaller type                                                      |
| `title-missing`, `alt-missing`                                                                                                                                       | no `title`, no `desc`                                                                             | write the title of the graphic, and in `desc` what it says                                                                 |
| `corner-foreign`                                                                                                                                                     | a corner radius that is not in the kit                                                            | use a radius of the kit; sharp corners are always allowed; where a notation prescribes the shape, `data-notation`          |
| `connector-slanted`                                                                                                                                                  | a connector with a slanted or curved part in a kit that asks for right angles                     | route it horizontally and vertically, or move the elements; where a notation prescribes the line, `data-notation`          |
| `chart-value-missing`                                                                                                                                                | a filled shape in a chart without a plain number in `data-value`                                  | add the value; mark a shape without meaning with `data-decor`                                                              |
| `chart-mismatch`                                                                                                                                                     | length, position or area does not fit the value, or more is drawn lower                           | calculate the drawing from the numbers again, never adjust the number; `data-reversed` for a scale that runs the other way |
| `chart-baseline`                                                                                                                                                     | bars or stacks do not start at one line, or the parts of a stack do not touch                     | start all at zero; separate parts with an outline                                                                          |
| `chart-label`                                                                                                                                                        | a value is written nowhere, or a negative one without its sign                                    | label it with the same number                                                                                              |
| `number-unsourced`, `number-ambiguous`, `fact-without-source`                                                                                                        | a number stands neither in the text nor in the facts of `plan.md`                                 | correct it, or add the fact with its source; never invent one                                                              |
| `many-items`, `many-connectors`, `many-bars`, `many-accents`                                                                                                         | more than nine elements, twelve connectors, eight bars, two accents                               | split into overview and detail, or leave out; never smaller type                                                           |
| `form-repeated`                                                                                                                                                      | another graphic in the folder has the same `data-form`                                            | another form, unless the content asks for the same twice                                                                   |
| `width-unusual`                                                                                                                                                      | the drawing is not as wide as the placement asks                                                  | draw at the width of the placement, so that type looks the same in all graphics                                            |
| `header-missing`                                                                                                                                                     | the kit puts titles inside, but the graphic has no header                                         | add `<g data-header=""/>` and start the drawing below it, unless it is left out on purpose                                 |
| `ground-missing`                                                                                                                                                     | no shape fills the whole drawing, so the SVG and the PDF are transparent there and the PNG is not | start with a rect in the surface color, unless a transparent ground is wanted                                              |
| `edited-outside`                                                                                                                                                     | somebody changed this file by hand, and `adopt` has noticed                                       | their changes stay; findings with `wouldBlock` are reported, and repaired only where they come from your own change        |
