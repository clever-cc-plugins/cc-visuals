# Evidence-Based Principles for an AI Design Assistant: When to Draw, What to Draw, and How to Check It

A graphic is worth drawing only when it carries or organizes the message's own structure. Representational, organizational and explanatory graphics reliably improve comprehension and transfer, while decorative or "seductive" images are neutral at best and harmful under time pressure. Your assistant should therefore (1) classify the function of the would-be graphic before choosing a form, (2) map the message's logical structure to a form whose visual grammar matches it, and (3) run an ordered quality gate in which truthfulness and legibility outrank aesthetics.

## TL;DR

- **Draw only when the graphic does work the text cannot.** The evidence is strong. In Mayer's research program, removing extraneous material improved transfer in 23 of 23 tests (median d = 0.86). Decorative pictures showed no learning benefit in Levin et al.'s (1987) meta-analysis. Seductive details cost about d = 0.30 (retention) to 0.48 (transfer) in Rey's (2012) meta-analysis. Newer meta-analyses find smaller but still negative effects.
- **Pick the form from the message's structure and the reader's task, then encode quantities with position or length first.** Cleveland and McGill (1984) found length errors 40–250% larger than position errors, and angle and area are worse still. Bars imply discrete comparison and lines imply trends (Zacks & Tversky, 1999). Truncated bar axes exaggerate differences even when readers can see the truncation (Correll et al., 2020).
- **Enforce checkable floors and put meaning in words.** Use WCAG 4.5:1 for text and 3:1 for meaningful graphical parts, never color alone, 11 pt or more at the rendered size on a phone, and titles that state the takeaway. Kong et al. (2018) showed that titles steer what readers remember. Budget for about 4 chunks rather than "7±2" (Cowan, 2001). Treat AI-specific failures (garbled text, wrong counts, mismatched data) as the top review priority.

---

## How to read the evidence ratings

| Label | Meaning |
|---|---|
| **Strong** | Several controlled experiments or meta-analyses agree; effect replicated |
| **Moderate** | Some controlled experiments, or strong evidence from adjacent domains; boundary conditions not fully mapped |
| **Weak** | Single studies, conference abstracts, or mixed results |
| **Convention only** | Standards, platform guidelines or expert craft practice without direct experimental support |

Standards such as WCAG and ISO are **normative**. They are legally or contractually binding in many settings, but their numeric thresholds are partly consensus choices rather than proven perceptual cut-offs.

---

## 1. When a graphic helps

### 1.1 Key findings

**Words plus relevant pictures beat words alone, for explanatory content.** Evidence: strong. Mayer's cognitive theory of multimedia learning grew from 7 principles and 45 experimental comparisons (2001) to 15 principles and about 200 comparisons (3rd ed., 2021).\[1\] The multimedia principle (words plus pictures beat words alone) has one of the largest effects in that program. Practitioner summaries of the 2021 edition report a median effect of 1.35 across 13 tests.\[2\]\[3\] The mechanism is dual coding (Paivio): verbal and pictorial representations are built in partly separate channels and then integrated.

**Extraneous material hurts.** Evidence: strong. In the *Cambridge Handbook of Multimedia Learning*, Mayer and Fiorella report the following medians:
- **Coherence** (exclude extraneous words, pictures and sounds): supported in 23 of 23 tests, median d = 0.86.\[4\]
- **Signaling** (cues that highlight the organization of essential material): supported in 24 of 28 tests, median d = 0.41.\[5\]
- **Redundancy** (graphics plus narration beat graphics plus narration plus identical on-screen text): supported in 16 of 16 tests, median d = 0.86.\[5\]
- **Spatial contiguity** (words placed next to the parts they describe): supported in 22 of 22 tests, median d = 1.10.\[5\]
- **Temporal contiguity**: supported in 9 of 9 tests, median d = 1.22.\[5\]

**Contradicting and moderating evidence.** The redundancy effect is narrower than often claimed. A secondary summary of the 2021 count reports it at only about d = 0.10 across 12 tests.\[3\] The effect mainly applies to narrated, fast-paced, system-paced material, not to static graphics with short labels. Most multimedia effects shrink or vanish for learners with high prior knowledge (the expertise reversal effect).\[6\] Much of the evidence comes from short laboratory lessons with immediate tests.

**Seductive details (interesting but irrelevant content) usually hurt, but less consistently than folklore suggests.** Evidence: moderate to strong for a small negative effect.
- **Rey (2012), 39 studies:** d ≈ 0.30 for retention and 0.48 for transfer. Seductive *illustrations* produced larger effects than seductive text. However, only 11 of 39 studies clearly supported the effect, 13 were mixed and 15 did not. The effect was confirmed mainly when learning and testing were time-limited.\[7\]\[8\]
- **Sundararajan and Adesope (2020), "Keep it Coherent" (*Educational Psychology Review*), 68 effects from 58 studies:** g ≈ −0.33.
- **A newer multi-level meta-analysis**, now peer-reviewed (Cheng, Wu, Wang & Wang, *Educational Psychology Review*, 2026), drew on 177 effect sizes from 50 studies and found a smaller overall g = −0.16. The harm was significant in technology-based settings (g = −0.19) but absent on paper (g = 0.00).
- **Practical reading:** on screens, under time pressure, irrelevant imagery costs comprehension.

**Picture function matters more than picture presence.** Evidence: strong but older. Levin, Anglin and Carney's (1987) meta-analysis of pictures in prose classified five functions: decorational, representational, organizational, interpretational and transformational. Representational, organizational, interpretational and transformational pictures improved learning, with transformational (mnemonic) pictures strongest.\[9\] Decorative pictures showed no benefit and in some analyses a negative effect.\[10\]

**Embellishment can aid memory without hurting accuracy, under some conditions.** Evidence: moderate, contested.
- **Bateman et al. (2010):** Nigel Holmes-style embellished charts were interpreted no less accurately than plain charts, and were recalled better after 2–3 weeks.\[11\]\[12\]
- **Borkin et al. (2013):** visualizations with pictograms and human-recognizable objects were more memorable.\[13\]
- **Li and Moacdieh (2014):** with time limits and larger data sets (10 or more points), chart type affected comprehension and recall time.\[14\]
- **Reconciliation:** embellishment that *encodes or reinforces the data* (for example, a pictogram of the counted thing) differs from decoration that competes with it. Memorability is not comprehension.

### 1.2 A three-way classification your assistant should apply

| Class | Definition | Test | Default decision |
|---|---|---|---|
| **Message-carrying graphic** | The graphic *is* the argument: chart, process diagram, matrix, map | Remove the body text. Does the core claim survive? | Draw when the content has spatial, quantitative or relational structure (see §2) |
| **Text-supporting graphic** | Organizes or illustrates content stated in the text (organizational or interpretational in Levin's terms) | Does it add structure (order, grouping, causality) the reader would otherwise build mentally? | Draw if it reduces the reader's integration work; place it next to the referring text |
| **Decorative image** | Mood, branding, "visual relief"; no propositional content | Could it be swapped for an unrelated image without loss? | Default **no** in explanatory contexts. If brand requires it, keep it outside the reading path and mark it as decorative for assistive technology |

### 1.3 Decision rules (checkable)

1. **Draw** if the text contains at least one of: three or more ordered steps, a quantitative comparison or trend, two or more interacting dimensions, a spatial layout, or a network of relationships. Evidence: moderate (inferred from the multimedia and coherence principles).
2. **Do not draw** if the content is a single proposition with no internal structure, except for the "single striking number" and "quote" forms in §2, which are emphasis devices. Evidence: convention.
3. **Never add** an image whose only justification is "interest" to an explanatory piece consumed on screen. Evidence: moderate (seductive details and coherence).
4. **Do not duplicate** long text verbatim inside the graphic. Use labels and keywords. Evidence: moderate (the redundancy principle has a narrow scope; spatial contiguity is strong).

---

## 2. From the structure of a message to a visual form

### 2.1 Underlying taxonomies

- **Bertin, *Semiology of Graphics* (1967/1983):** visual variables (position, size, value, texture, color hue, orientation, shape) and their suitability for categorical, ordered and quantitative data. Status: foundational handbook.
- **Mackinlay (1986):** an expressiveness and effectiveness ranking of encodings by data type, which made chart choice something that can be automated.\[12\] Directly relevant to an AI assistant.
- **Cleveland and McGill (1984):** a perceptual ranking for quantitative judgments. See §3.
- **Munzner, *Visualization Analysis and Design* (2014):** the what–why–how framework (data abstraction, task abstraction, idiom). Status: handbook.
- **Zacks and Tversky (1999), and Tversky et al. (2000):** graphical forms carry meaning. Bars are read as discrete comparisons and lines as trends; arrows signal order, direction or causality.\[15\]\[16\]
- **Levin et al. (1987):** picture functions (see §1).
- **Practitioner catalogues** (FT Visual Vocabulary, Data Visualisation Catalogue, Abela's chart chooser). These organize forms by relationship (deviation, correlation, ranking, distribution, change over time, magnitude, part-to-whole, spatial, flow). Status: practitioner, convention only, but useful as a vocabulary.

**The core rule.** Every form carries an implied logic: arrows mean sequence or causality, nesting means containment, a circle means recurrence, and axes mean continuous scales. Choose a form only if its implied logic is true of the content. Evidence: moderate (Zacks & Tversky, 1999, showed that readers infer trends from lines even when the data are categorical; their effect of graph form was stronger than the effect of the underlying data type).\[16\]

### 2.2 Decision guide

| Message structure | Suitable forms | Common misuse | Forms that imply a structure the content lacks |
|---|---|---|---|
| **Sequence** (ordered steps, no return) | Numbered linear flow (left to right in LTR scripts, top to bottom on mobile), timeline, numbered list with icons | More than about 7 steps in one row; unnumbered steps | A **cycle** (implies repetition); a **funnel** (implies attrition); a **staircase** (implies rising value) |
| **Cycle** (genuinely recurring process) | Circular flow with directional arrows, 3–6 stages | Labelling a one-off project plan as a "cycle" for aesthetics | Circle with no arrows (reads as part-to-whole or a set of peers) |
| **Cause and effect** | Arrow diagram, causal loop diagram, fishbone (Ishikawa) for many causes and one effect, driver tree | Arrows meaning sometimes "causes" and sometimes "is followed by" in the same diagram | Timeline (implies mere succession); Venn (implies overlap) |
| **Decision** (conditional branching) | Decision tree or flowchart with labelled yes/no edges, decision table for many conditions | Diamonds without labelled exits; branches that never terminate | Linear process (hides the branches); mind map (implies association, not logic) |
| **Hierarchy** (parent–child) | Tree or org chart, indented outline, icicle or treemap if sizes matter | Using a pyramid when levels are not ordered by size or importance | **Pyramid** (implies a quantity or importance gradient); concentric circles (imply containment) |
| **Part-to-whole** | Single stacked bar, 100% bar, waffle or icon array, pie only for 2–3 parts | Pie with 6+ slices; parts that do not sum to 100%; overlapping categories | Venn (implies overlap); separate bars without a total (hides the whole) |
| **Comparison** (items on the same measures) | Grouped bars, dot plot, table, side-by-side panels with identical scales | Different scales across panels; 3D bars | Pie charts side by side (angle comparison across pies is poor) |
| **Before/after** | Slope chart, dumbbell or dot plot, paired columns, split image with identical framing | Changing scale, crop or angle between the two states | Arrow-only "transformation" graphics with no measure of the change |
| **Ranking** | Sorted horizontal bar chart, ordered dot plot, numbered list | Unsorted bars; alphabetical order when rank is the message | Podium or pyramid graphics (imply magnitude gaps that may not exist) |
| **Quantity / magnitude** | Bar or dot on a common baseline; a big number plus a small reference bar | Bubbles or areas for precise comparison; pictograms scaled in two dimensions | Icons sized by value (area exaggerates); 3D volumes |
| **Change over time** | Line chart (continuous), column chart (discrete periods), small multiples | Uneven time intervals drawn equally spaced; dual y-axes | Bars for dense continuous series (break the sense of continuity); a line across unordered categories (implies a trend) |
| **Classification by two criteria** | 2×2 matrix or quadrant, scatterplot if the criteria are quantitative, cross-tab table | Arbitrary quadrant cut-offs presented as natural; unlabeled axes | Venn (implies overlap); pyramid |
| **Overlap** (shared membership) | Venn or Euler diagram for 2–3 sets, UpSet-style matrix for 4+ sets | 4+ set Venns; circle areas implying set size when they are not proportional | Matrix (implies independent dimensions) |
| **Selection / narrowing** | Funnel with values at each stage, filtering flow, sieve diagram | Funnel stages not proportional to the counts shown, or no counts at all | A funnel used for a plain sequence with no attrition |
| **Roles and hand-offs** | Swimlane diagram (one lane per actor), RACI table, sequence diagram | Hand-offs drawn without the receiving lane; more than about 6 lanes on mobile | Org chart (implies reporting lines rather than workflow) |
| **System structure** | Block or component diagram, network diagram, layered architecture stack | Mixing data flow, control flow and dependency in one arrow style | Hierarchy tree when the system has cycles or many-to-many links |
| **Spatial relationships** | Map, floor plan, annotated photo or cutaway, locator inset | Choropleth of raw counts (shows population, not rate); distorted projections | Abstract boxes when real geography matters |
| **Single striking number** | Large numeral plus a unit plus one comparison or reference ("3 in 10", "vs 1 in 10 in 2015"); optionally a 10×10 icon array | A bare number with no denominator, period or baseline | Gauges and speedometers (imply limits or targets that may not exist) |
| **Quote** | Pull-quote typography with clear attribution (name, role, date), optional portrait | Unattributed or paraphrased quote shown in quotation marks; portrait implying endorsement | Speech bubbles attached to stock photos (imply someone said it) |

### 2.3 Rules for the selector

- **R2.1.** Determine the *task* (look up a value, compare, see a trend, see a distribution, follow a process) before the data type. Different tasks favor different forms even for the same data (Munzner; Franconeri et al., 2021). Evidence: strong for the principle.
- **R2.2.** If two structures compete (for example, a sequence with decision points), choose the one that carries the *claim* in the title. Show the other with secondary means (numbering, branching labels) or split the graphic. Evidence: convention.
- **R2.3.** Reject any form whose implied structure (cycle, pyramid, funnel, Venn, axis) is false for the content. This is the most common misuse in template-driven tools. Evidence: moderate (Zacks & Tversky; Tversky et al.).

---

## 3. Showing quantities honestly

### 3.1 Perceptual accuracy of encodings

**Ranking.** Evidence: strong, replicated. Cleveland and McGill (1984) ranked elementary perceptual tasks from most to least accurate:
1. Position along a common scale
2. Position along non-aligned scales
3. Length, direction, angle
4. Area
5. Volume, curvature
6. Shading and color saturation\[17\]\[18\]

In their experiments, average errors for length judgments were 40–250% larger than for position judgments, and angle judgments were considerably worse than position.\[19\] Heer and Bostock (2010) replicated the ranking with crowdsourced participants, with rectangular area (treemaps) and circular area (bubbles) at the bottom.\[20\] A thesis-level replication found length performing worse than Cleveland and McGill predicted, so treat the middle of the ranking as approximate.\[21\] The top (position) and bottom (area, volume, color intensity) are robust.

**Rules**
- **R3.1.** For any comparison the reader must judge precisely, use position or length on a common baseline (bar chart, dot plot). Evidence: strong.
- **R3.2.** Use area (bubbles, treemaps) only for rough magnitude or when space forces it, and always label the values. Evidence: strong.
- **R3.3.** Use color intensity for quantity only in maps or heatmaps, with a labelled legend and a perceptually uniform, colorblind-safe ramp. Evidence: strong for poor accuracy; convention for the palette choice.
- **R3.4.** Never use 3D depth for data. Evidence: moderate (some studies find 3D bars only mildly harmful, but they add occlusion and perspective distortion and bring no benefit).
- **R3.5.** Pie charts: allow them only for part-to-whole with 2–3 parts where "about half" or "about a quarter" is the message. Evidence: moderate (angle and area are weaker than position, but readers judge simple fractions reasonably).

### 3.2 Baselines and axes

**Truncation.** Evidence: strong.
- **Pandey et al. (2015):** truncated axes, area-scaled encodings and inverted axes measurably distorted readers' conclusions.\[22\]
- **Correll, Bertini and Franconeri (2020):** the exaggeration introduced by truncation "appears to persist across chart types and chart designs, and even when participants make accurate reports of the numbers they observe." Broken-axis symbols and gradient cues did not remove the effect.\[23\]\[24\]

**Rules**
- **R3.6.** Bars and areas must start at zero. No exceptions in an automated tool. Evidence: strong.
- **R3.7.** Line charts and dot plots may use a non-zero baseline when the meaningful variation is small relative to the level (for example, body temperature or exchange rates). Label the axis start clearly, and do not use this to dramatize. Evidence: moderate. Correll et al. show truncation still inflates perceived effect size. The trade-off is between exaggeration and hiding real variation, which is a judgment call the assistant should log.
- **R3.8.** Do not invert axes, except by convention (for example, depth or rank 1 at the top), and then label explicitly. Evidence: strong (Pandey et al.).
- **R3.9.** Dual y-axes: avoid. The apparent crossing points and slopes are arbitrary artifacts of scaling. Evidence: moderate (expert consensus plus some experimental work).
- **R3.10.** Keep scales identical across panels that are meant to be compared, or explicitly label them as "independent scales". Evidence: convention, strongly endorsed.

### 3.3 Proportional areas and icons

- **R3.11.** If magnitude is shown by icon or shape *size*, scale the **area**, not the height. Doubling both height and width quadruples the area. Better still, repeat identical icons (an isotype or icon array) instead of resizing. Evidence: strong (Tufte's "lie factor" measures how much a graphic exaggerates the effect in the data; area misperception is strong).
- **R3.12.** Icon arrays for risks and proportions: use a 10×10 grid (100 units) with consistent ordering (filled icons grouped, not scattered) and the numerical value stated. Evidence: strong in health communication. Galesic, Garcia-Retamero and Gigerenzer (2009) found icon arrays improved accuracy for both low- and high-numeracy people. A caveat: the size of the denominator changes perception, since arrays of 1,000 icons made risks seem more serious than arrays of 100.\[25\] Keep denominators constant across comparisons.

### 3.4 Uncertainty and missing reference values

**Evidence: strong that common formats are misread; moderate on what works best.** Padilla, Kay and Hullman's (2022) review documents several problems:
- The **deterministic construal error**: people read a 95% interval with end caps as daily highs and lows.\[26\]
- **Categorical over-reading** of boundaries such as error bars and the hurricane "cone".\[27\]
- **Standard-error vs standard-deviation confusion**: standard-error bars make treatment effects look larger, and laypeople overpay as a result.\[26\]
- **Overlap misread as significance**: whether two error bars overlap is commonly misinterpreted.\[26\]

Alternatives such as quantile dotplots, hypothetical outcome plots (animated draws) and gradient or density plots often perform better for lay readers.

**Rules**
- **R3.13.** If the source reports uncertainty (a range, margin of error, confidence interval or forecast), show it. Do not draw a point estimate as if exact. Evidence: strong as a principle.
- **R3.14.** For lay audiences, prefer frequency framings ("in 7 of 10 simulated outcomes"), quantile dotplots or shaded ranges over bare error bars. Always state in words what the band means. Evidence: moderate.
- **R3.15.** A number without a reference is not interpretable. Require at least one of: a prior period, a target, a peer or benchmark, a total or denominator, or a unit rate (per capita, per 100,000). If the text provides none, the assistant should flag it rather than invent one. Evidence: convention, strongly supported by the risk-communication literature on denominator neglect.\[28\]
- **R3.16.** Show missing data as gaps with a note, not as zero or as interpolated lines. Evidence: convention.

### 3.5 Typical distortions in business and social-media graphics

Each of the following has been documented by Pandey et al. (2015), Correll et al. (2020) or Lisnic et al. (2023), or is canonical in the handbook literature:
- Truncated bar axes.
- Pictograms scaled by height.
- 3D pies (front slices look larger).
- Cherry-picked time windows.
- Cumulative totals presented as growth.
- Unequal time intervals.
- Percent change on tiny bases.
- Dual axes.
- Choropleths of raw counts.
- Misaligned titles.

Lisnic et al. note that many misleading social-media charts are technically "correct". They mislead through **reasoning errors** (cherry-picking, causal claims from correlation, missing context) rather than visual tricks. A quality gate must therefore check claims, not only geometry.

---

## 4. How much fits into one graphic

### 4.1 What the evidence says

**"Seven plus or minus two" is not a valid design limit.** Evidence: strong against using it.
- Miller's (1956) paper concerned absolute judgment and immediate memory span for unrelated items, and Miller used "magical" rhetorically.\[29\]
- Cowan's (2001) review across verbal, visual, spatial and auditory tasks concluded that focus-of-attention capacity averages **about 4 chunks** in adults when rehearsal and grouping are prevented. Later work by Chen and Cowan put the central limit at about 3 chunks.\[30\]\[31\]
- Some researchers (Pascual-Leone) argue that higher counts arise depending on what is counted.\[32\]
- Neither 4 nor 7 maps directly onto "elements in a graphic". A reader of a static graphic can look back, so the graphic acts as external memory. The limit applies to how many things must be *held and compared at once*, not to how many marks are visible.

**Attention and color categories.** Evidence: moderate.
- **Haroz and Whitney (2012):** increasing the variety of colors degraded visual search and the ability to judge how many categories were present, while spatial grouping of same-colored items improved performance. They found that "severe capacity limits of attention strongly modulate the effectiveness of information visualizations".\[33\]\[34\]
- **Tseng, Quadri, Wang and Szafir (CHI 2023), multiclass scatterplots with 2–10 categories and ten palettes:** the number of categories and the color discriminability of the palette "notably impact people's perception", and judgments became harder as the number of categories grew.
- **The heuristic** "no more than about 7–8 distinguishable categorical colors" is a practitioner convention consistent with this evidence, not a sharp threshold.\[35\]

**Working-memory framing from the visualization literature.** Franconeri et al. (2021) summarize that extracting global statistics (trend, outlier, average) is fast and parallel, but **comparing specific subsets is slow and serial**. Effective graphics "avoid taxing working memory, guide attention, and respect familiar conventions."\[36\]

### 4.2 Checkable budgets

These are defaults, not laws. Raise them for expert audiences and for print or desktop; lower them for phone-first social media.

| Element | Default budget per graphic | Evidence |
|---|---|---|
| Things the reader must compare at once (series, groups) | ≤ 4 | Moderate (Cowan; Franconeri et al.) |
| Distinct categorical colors carrying meaning | ≤ 5 preferred, ≤ 7 hard maximum; plus one neutral grey and one accent | Moderate for "fewer is better"; numbers are convention |
| Process steps in one row or column | ≤ 7. If more, group into 3–5 phases | Convention, consistent with chunking |
| Hierarchy levels visible at once | ≤ 3 | Convention |
| Connectors or arrows per node | ≤ 3–4. Avoid crossing lines | Convention (graph-drawing research finds edge crossings harm readability) |
| Nodes in a network or system diagram (mobile) | ≤ 12–15 labelled nodes | Convention |
| Words in a social or mobile graphic, excluding source line | About 30–50; titles ≤ 12 words | Convention only |
| Labels per data element | 1 short label (≤ 3 words) plus a value | Convention |

### 4.3 Chunking and splitting rules

- **R4.1.** Group items into 3–5 labelled clusters before adding more items. Grouping by proximity and enclosure extends what readers can handle (Haroz & Whitney).\[34\] Evidence: moderate.
- **R4.2.** Split one graphic into several (small multiples or a sequence) when any of these hold:
  - (a) more than 4 series must be compared;
  - (b) two different messages compete for the title;
  - (c) labels would fall below the minimum size in §6 at the target display width;
  - (d) the reading path needs more than one change of direction.

  Evidence: moderate. The segmenting principle in multimedia learning supports chunked presentation; small multiples are a strong handbook convention (Tufte).
- **R4.3.** For small multiples, keep identical scales, order the panels meaningfully, and highlight the focal series in each panel against grey context. Evidence: moderate.

---

## 5. Layout, hierarchy and reading order

| Principle | Rule | Evidence |
|---|---|---|
| **Grouping (Gestalt proximity, similarity, enclosure, connection)** | Related items sit closer together than unrelated items. Use enclosure or common color for groups; connecting lines create the strongest grouping | **Moderate to strong.** Gestalt grouping is well established in perception science; Haroz & Whitney showed grouping aids visual search |
| **Spatial contiguity** | Put labels, numbers and explanations next to the elements they describe; avoid separate keys and footnote references | **Strong** (Mayer: 22/22 tests, median d = 1.10) |
| **Direct labelling vs legends** | Label lines and segments directly at their ends or inside them. Use a legend only when direct labels would collide, and then order the legend to match the visual order | **Moderate** (follows from spatial contiguity and the cost of serial lookups; direct chart-level experiments are fewer) |
| **Signaling and accent color** | One accent color for the focal element; everything else in neutral greys. The accent must match the claim in the title | **Moderate** (signaling d = 0.41; Schneider, Beege, Nebel and Rey's 2018 meta-analysis of 103 studies with 12,201 participants found g = 0.53 for retention and 0.33 for transfer) |
| **Visual entry point** | Exactly one element should be most salient (largest, highest contrast or accent): usually the title or the key data mark | **Convention**, supported by salience research |
| **Reading order** | Follow the script direction: left to right and top to bottom for Latin scripts; mirror for right-to-left scripts. Number steps when order matters | **Convention**, partly supported (spatial schemas follow reading direction across cultures, per Tversky's work) |
| **Alignment** | Align to a grid; align text left in LTR (right in RTL); align numbers on the decimal point in tables | **Convention** |
| **White space** | Use it to separate groups, not to fill gaps evenly; inter-group space should be at least twice the intra-group space | **Convention** (an operationalization of proximity) |
| **Contrast and hierarchy** | Use no more than 3 type sizes and 2 weights per graphic | **Convention** |
| **Arrows and connectors** | One meaning per arrow style. Put a label on any arrow whose meaning is not obvious. Heiser and Tversky (2006) found that adding arrows to structural diagrams shifts readers from structural to functional/causal descriptions, so arrows *add* a causal claim | **Moderate** |
| **Icons** | Use icons only with text labels, unless the icon meets an established standard. Do not rely on an icon alone for meaning | **Moderate to strong** (see below) |

**Icon comprehension.** Icons are understood far less reliably than designers assume. ISO 9186 sets 67% correct comprehension as the acceptance criterion for public-information symbols, and the ANSI Z535 standard uses 85%. An FAA study of aircraft safety-briefing pictorials found a mean comprehension of 65%: only 45.8% of items exceeded the ISO 67% criterion and only 8.3% exceeded the ANSI 85% criterion.\[37\] In a 2023 study of automobile safety-status symbols (Zunjić, Čičević et al., *Applied Sciences*), eight of the sixteen symbols tested, six of them ISO-verified, failed the 67% criterion. Since even professionally designed, standardized symbols frequently fall below 67% in testing, **an AI assistant should label every icon in text**. Generic metaphors (lightbulb = idea, gears = process, handshake = partnership) are decorative unless labelled. Evidence: moderate to strong.

**Evidence vs craft.** Of the items above, only spatial contiguity, signaling, coherence and grouping have direct experimental support for comprehension. Grid alignment, type-scale limits, white-space ratios and entry-point rules are craft conventions. They are well established and low-risk, but they should not be presented to users as "science".

---

## 6. Legibility on small screens

### 6.1 Minimums at the rendered size

| Element | Minimum at rendered size on phone | Recommended | Status |
|---|---|---|---|
| Body or label text | 11 pt (iOS) / 12 sp (Android, Latin) | 14–17 pt | **Convention.** Apple HIG gives 17 pt as the default body and 11 pt as the smallest; Material guidance gives body text no smaller than 12 sp. One practitioner comparison of the two guidelines cites 13 px for Japanese characters\[38\]\[39\] |
| Title | — | ≥ 1.4× label size | Convention |
| CJK, Arabic, Devanagari, Thai | +1–2 pt over Latin minimums | — | Convention (more complex glyphs) |
| Data lines | 1.5 pt | 2–3 pt | Convention |
| Gridlines and axis rules | 0.5–0.75 pt, light grey (decorative structure exempt from 3:1 if not needed) | — | Convention |
| Meaningful strokes and outlines (icons, borders that identify an object) | ≥ 1 pt and ≥ 3:1 contrast | ≥ 1.5 pt | WCAG 1.4.11 for contrast; width is convention |
| Line length (captions, notes) | ≤ 40 characters per line on phone | 30–40 characters | Convention (typographic 45–75 characters for body text on wider formats) |
| Tap or zoom targets (interactive graphics) | 44×44 pt (iOS) / 48×48 dp (Android) | — | Convention |

Apple and Material numbers are platform design conventions for UI text, not empirical legibility thresholds. Readers of an embedded image also cannot use Dynamic Type to enlarge it. This is a strong argument for keeping text in live HTML outside the image where possible.

### 6.2 Calculating source-file sizes from display width

Social platforms and article layouts scale an image to the container width. The calculation:

```
scale factor          s = W_display / W_source
required source size  S_source = S_min_display / s = S_min_display × (W_source / W_display)
```

- `W_display`: rendered width in logical points (CSS px), typically 343–430 on current phones after margins.
- `W_source`: width of the source file in pixels (or in the design tool's units).
- `S_min_display`: minimum size at display, in pt (for example 11 for text, 1.5 for data lines).

**Worked example.** A 1080 px square social graphic shown at 360 pt width gives s = 360/1080 = 1/3.
- Minimum text: 11 × 3 = **33 px** in the source. Comfortable body text: 14 × 3 = **42 px**.
- Data line at 2 pt: **6 px** in the source.
- Thin rule at 0.75 pt: about **2–3 px** in the source.

**Rules**
- **R6.1.** Compute `S_source` for the *smallest* likely display width (use 320–360 pt as the conservative case) and reject any text below it. Evidence: arithmetic on convention-based minimums.
- **R6.2.** Text that must be read should be at least 1/30 of the source width for a full-width phone graphic (33 px at 1080 px wide). This is a quick heuristic derived from the calculation above. Evidence: convention.
- **R6.3.** Test-render at actual size: downscale to 360 px wide and check every label. Evidence: convention, high value.

---

## 7. Accessibility

| Requirement | Rule | Source and strength |
|---|---|---|
| **Text contrast** | ≥ 4.5:1 for normal text; ≥ 3:1 for large text (≥ 18 pt regular or ≥ 14 pt bold) — WCAG 1.4.3 (AA). Text inside an image counts | **Normative** (WCAG 2.2) |
| **Non-text contrast** | Parts of graphics "required to understand the content" (bars, lines, meaningful icons, outlines, focus indicators) need ≥ 3:1 against *adjacent* colors — WCAG 1.4.11 (AA).\[40\]\[41\] Adjacent segments in a stacked bar or pie need 3:1 against each other, or separators | **Normative** |
| **Not color alone** | Color must not be the only way to convey information — WCAG 1.4.1 (A). Use direct labels, patterns, shapes, line styles or position | **Normative**; strongly supported by CVD prevalence |
| **Color vision deficiency** | Red–green CVD affects about 8% of males and 0.5% of females of Northern European ancestry, with lower but substantial rates elsewhere.\[42\] Avoid red/green and red/brown contrasts as the only distinction; test in deuteranopia and protanopia simulation; prefer blue/orange contrasts; vary lightness, not only hue | **Strong** (epidemiology) |
| **Short alternative text** | Identify the graphic and its main message in one or two sentences ("Line chart: unemployment fell from 9% to 4% between 2012 and 2022")\[43\] | **Normative** (WCAG 1.1.1); W3C WAI Images Tutorial |
| **Long description for complex graphics** | W3C WAI's "Complex images" tutorial requires a "two-part text alternative": a short description plus a long description including "scales, values, relationships and trends that are represented visually". Provide the long description as adjacent text, a linked page, a data table, or via `figure`/`figcaption` or `aria-describedby`\[44\]\[45\] | **Normative guidance** |
| **Decorative images** | Mark as decorative (empty `alt=""` in HTML; Artifact in PDF) so screen readers skip them | **Normative** |
| **Reading order in PDFs** | PDF/UA-1 (ISO 14289-1, clause 7.1) states that content "shall be marked in the structure tree with semantically appropriate tags in a logical reading order". Tag a composite graphic as one Figure with alt text (not dozens of fragments),\[46\]\[47\] and put the long description or data table in the tag tree immediately after it. Mark purely decorative vector shapes as Artifacts | **Normative** (PDF/UA; PDF Association guide) |
| **Text as text** | Where the channel allows, keep titles, captions and sources as live text outside the image (searchable, translatable, resizable) | **Convention**, supported by WCAG 1.4.5 (Images of Text) |

**Checkable rules for the assistant**
- Compute the contrast ratio for every text/background pair and every adjacent pair of meaningful fills.
- Simulate deuteranopia and protanopia, and require that every categorical distinction survives, or is carried by a label or pattern.
- Auto-generate alt text containing the type of graphic, the main message, and the key values or extremes.
- Auto-generate a long description or data table for any chart with more than about 5 values.

---

## 8. Words in graphics

### 8.1 Titles: state the message

**Evidence: strong that titles drive what readers take away.** Kong, Liu and Karahalios (2018) showed that slanted titles on the *same* chart shifted which message readers recalled. Readers still judged the visualizations neutral.\[48\]\[49\] In a follow-up, recalled main messages matched the title in 65% of cases with selectively slanted titles, and still in 34% (miscued) and 32% (contradictory) when the title misrepresented the chart. Most people continued to see the chart as impartial.\[50\]\[51\]

- **R8.1.** Use a **message title** (a full claim: "Rents rose twice as fast as wages since 2015") when the graphic has one supported takeaway. Use a **topic title** plus a neutral subtitle ("Rents and wages, 2015–2024, index 2015 = 100") when the data support several readings, or the topic is contested. Evidence: strong for the effect of titles; judgment for when to use each.
- **R8.2.** The title claim must be literally verifiable from the marks shown: no claim that needs data not in the graphic. The accent color must highlight exactly what the title names. Evidence: strong (misaligned titles mislead and persist in memory).
- **R8.3.** Put the measure, unit and period in the subtitle or axis title ("in € billion, nominal, 2015–2024"). Evidence: convention.

### 8.2 Labels and terminology

- **R8.4.** Labels: ≤ 3 words where possible, ≤ 25 characters in the source language. Use horizontal text only; never rotate labels by 90°. Use horizontal bars when category names are long. Evidence: convention.
- **R8.5.** Use **identical terms** in the graphic and in the running text. If the text says "net revenue", the graphic must not say "income". The assistant should extract key terms from the source text and enforce reuse. Evidence: moderate (inconsistent terms break the referential links the contiguity and signaling principles rely on).
- **R8.6.** Write numbers in the locale's format (decimal comma vs point, thousands separators, date order, currency position). Round to the precision the reader needs, usually 2–3 significant figures. Evidence: convention.

### 8.3 Sources and notes

- **R8.7.** Every data graphic needs a source line (organization, dataset or publication, year) and notes for definitions, exclusions, base sizes (n =) and any non-zero baseline. Evidence: convention (journalistic and statistical-office standards).
- **R8.8.** For AI-generated content, include a provenance note where the platform or law requires it. Never fabricate a source. Evidence: convention.

### 8.4 Across languages

- **Text expansion.** W3C's internationalization guidance, reproducing IBM figures, shows that English strings of up to 10 characters can expand to 200–300% of their length when translated into European languages. Strings over 70 characters grow to about 130%.\[52\]\[53\] German averages roughly 20–35% longer for running text and much more for short labels, and its compounds (for example *Datenschutzeinstellungen*) cannot wrap without hyphenation.\[54\]\[55\] Rule: lay out label boxes for the longest target language, allow two-line labels, and supply hyphenation points or soft hyphens for German, Dutch and Finnish. Evidence: convention backed by industry measurement.
- **CJK.** Japanese, Chinese and Korean are usually shorter in characters but need larger minimum sizes\[55\] (13 pt or more for Japanese in one practitioner reading of Material guidance)\[39\] and generous line height. Evidence: convention.
- **Right-to-left scripts (Arabic, Hebrew).** Mirror the reading path: process flows run right to left, and legends and labels sit on the right. **Do not** mirror time axes automatically. Practice varies, and many Arabic and Hebrew publications keep left-to-right time axes, so follow the publication's house style. Numbers remain left to right inside RTL text, and mixed-direction labels need proper bidi handling. Evidence: convention; varies by publisher.
- **Icons and colors across cultures.** Gestures, animals and colors (for example red = loss in Western finance vs red = gain in Chinese markets) change meaning. Label everything and localize the color semantics. Evidence: moderate for icons (ISO 9186 requires multi-country testing); convention for color.

---

## 9. Quality review: an ordered checklist

Ordered by how much each failure damages the reader: first errors that make the graphic **false**, then **unreadable**, then **misleading**, then **inaccessible**, then **inefficient**, then **unpolished**. A failure in tiers 1–2 should block publication.

### Tier 1: Truth (blocking)
1. Every number, label and category in the graphic matches the source text or data exactly (values, units, periods, spelling of names).
2. Counts are correct: the number of icons, steps, bars and segments equals what is claimed. Parts that should sum to 100% do.
3. Encodings are proportional: bars start at zero; icon sizes scale by area; segment angles and areas match the values.
4. The title claim is supported by the marks shown, and the accent color highlights that claim.
5. Uncertainty and denominators present in the source are shown; nothing has been invented (no made-up sources, years or values).

### Tier 2: Legibility (blocking)
6. All text at or above the minimum at the smallest target display width (§6 formula); no truncated, overlapping or clipped labels.
7. Text contrast ≥ 4.5:1 (or ≥ 3:1 for large text); meaningful graphical parts ≥ 3:1 against adjacent colors.
8. Text is spelled correctly in the target language, with correct diacritics, hyphenation and script direction.

### Tier 3: Structural fit
9. The form's implied structure (cycle, hierarchy, funnel, overlap, axis) is true of the content (§2).
10. The encoding matches the task: position or length for precise comparison; line for trend; no 3D; no dual axes.
11. There is one main message. Comparisons the reader must hold at once are kept to about 4 or fewer; otherwise the content is split.

### Tier 4: Accessibility
12. Meaning survives grayscale and CVD simulation (labels, patterns or shapes back up color).
13. Alt text (type + message + key values) and, for complex graphics, a long description or data table are provided. Decorative parts are marked as artifacts; the PDF tag order is logical.

### Tier 5: Coherence and signaling
14. No decorative or seductive elements in the reading path; every element can justify its presence.
15. Labels sit next to their marks (direct labelling); the legend, if any, follows the visual order.
16. Terminology is identical to the running text; a source line and notes are present.
17. A single entry point exists; the reading order follows the script direction; arrows have one meaning each.

### Tier 6: Polish (non-blocking)
18. Grid alignment, consistent spacing, at most 3 type sizes, palette within brand.
19. Icons are consistent in style and stroke weight, and every icon is labelled.

### Typical mistakes of AI-generated graphics (check these first)

Empirical evidence now documents systematic failure modes. These should receive the highest-priority checks.

- **Garbled or misspelled text in image-model output.** Liu et al. (2022, Google) found that "current image generation models struggle to reliably produce well-formed visual text", because popular models lack character-level input features.\[56\] *Mitigation:* never let a diffusion model render text. Render all text as vector or live text in a separate layer.
- **Wrong counts.** Guo et al. (2025, T2ICountBench) found that "all state-of-the-art diffusion models fail to generate the correct number of objects, with accuracy dropping significantly as the number of objects increases", and that prompt refinement does not help.\[57\] *Mitigation:* generate icon arrays, step counts and similar elements programmatically, never by image synthesis.
- **Poor correctness of image-model scientific diagrams.** In ScImage (Zhang et al., ICLR 2025), 11 scientists rated about 3,000 images:
  - DALL·E scored 2.16 and Stable Diffusion 2.19 on overall correctness (1–5 scale).
  - GPT-4o generating TikZ or Python code scored about 3.5, still "below 4 in all three evaluation dimensions, indicating at least some mistakes on average in every output."
  - Node-and-edge graph diagrams averaged below 1.7 across all models.
  - Numerical understanding was the weakest area for the image models (below 1.8).\[58\]

  *Mitigation:* produce diagrams through structured code or templates, not pixel generation.
- **Data and encoding errors in LLM-generated chart code.** In VisEval (Chen et al., IEEE VIS 2024; 2,524 queries), the best model (GPT-4) passed 75.27% of cases with Matplotlib and scored a quality of 2.89 out of 5. Its pass rate fell to 58.70% with Seaborn.\[59\] Documented errors include:
  - wrong data columns and inaccurate legends;
  - wrong chart type;
  - overlapping bars;
  - inverted y-axes;
  - years shown as decimals;
  - clipped axis titles;
  - text overflow or overlap and low-contrast colors;
  - typos in labels.\[59\]

  Adding irrelevant tables to the context lowered pass rates by 9–20 points.\[59\] *Mitigation:* validate the plotted data against the source programmatically, and pass only the relevant data.
- **Other recurring AI failure patterns** (practitioner observation; weak evidence, but frequent in review):
  - template forms chosen for looks (cycles and pyramids for linear content);
  - generic metaphor icons;
  - inconsistent icon styles;
  - fabricated "source" lines;
  - claims in titles not shown in the data;
  - mirror-image errors in RTL layouts;
  - label collisions after translation.

---

## Recommendations for the assistant's pipeline

1. **Gate on function.** Classify the request as message-carrying, text-supporting or decorative (§1.2). Decline or minimize decorative output in explanatory contexts, and tell the user why.
2. **Parse structure before form.** Extract entities, relations and quantities from the text. Label the dominant structure from the 19 types in §2, and reject forms whose implied logic is false.
3. **Separate rendering layers.** Generate data marks and diagram geometry programmatically from structured data. Render text as live or vector type. Use image models, if at all, only for non-informational illustration. This single architectural choice removes most of the AI failure modes documented above.
4. **Encode a rule engine** for the checkable rules: zero baselines, area scaling, contrast ratios, the minimum-size formula, color-count budgets, label lengths, CVD simulation and term consistency.
5. **Generate words deliberately.** Write a message title verified against the data (or a neutral title when the data are contested), a subtitle with measure, unit and period, direct labels, a source line, alt text and a long description.
6. **Localize with layout budgets.** Size label boxes for 200–300% growth of short strings, hyphenate compounds, mirror process flows for RTL, and check locale number formats.
7. **Run the ordered review** (§9). Block publication on tier 1–2 failures, and log tier 3–6 issues for the user.

## Caveats

- Most multimedia-learning evidence comes from short instructional lessons with students. Transfer to marketing, social media or executive audiences is plausible but less tested. Effects shrink for expert readers.
- Seductive-detail effects are real on average but inconsistent across studies. Embellishment research (Bateman, Borkin) shows memorability benefits that can conflict with minimalist rules. Your assistant should distinguish data-reinforcing imagery from distracting imagery rather than ban all imagery.
- Numeric limits for elements, colors and words (§4.2) and mobile text sizes (§6) are conventions, not experimental thresholds. They are stated as defaults to be tuned with user testing.
- Two secondary figures cited here (the 2021 redundancy count of d = 0.10 and the multimedia effect of 1.35) come from practitioner summaries and should be verified against Mayer's primary source before being treated as settled. The signaling figures (Schneider et al., 2018) and the g = −0.16 seductive-details result (Cheng et al., 2026) are now confirmed in peer-reviewed meta-analyses.
- Evidence on AI-generated graphics is evolving quickly. Benchmark scores are model- and version-specific, though the failure *types* have been stable across studies.

## Quellen

1. [Cognitive Theory of Multimedia Learning: Mayer's Principles](https://www.coursebox.ai/blog/mayers-cognitive-theory-of-multimedia-learning)
2. [Mayer's principles of multimedia learning for video (2026)](https://scenema.ai/articles/mayers-principles-of-multimedia-learning)
3. [Multimedia learning in B2B training: Mayer's 15 principles](https://mindstamp.com/blog/multimedia-learning-principles)
4. [Principles for Reducing Extraneous Processing in Multimedia Learning: Coherence, Signaling, Redundancy, Spatial Contiguity, and Temporal Contiguity Principles (Chapter 12) - The Cambridge Handbook of Multimedia Learning](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/CD5B7AE1279A9AB81F8EEBB53DBEC86E)
5. [resolve-he.cambridge.org](https://resolve-he.cambridge.org/core/books/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/CD5B7AE1279A9AB81F8EEBB53DBEC86E)
6. [Mayer's 12 Principles of Multimedia Learning (With Examples)](https://www.devlinpeck.com/content/mayers-principles-of-multimedia-learning)
7. [Seductive details and attention distraction](https://www.sciencedirect.com/science/article/abs/pii/S074756321300438X)
8. [Inconsistent seduction: Addressing confounds and methodological issues in the study of the seductive detail effect - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC8442593/)
9. [Britishlournal o/Educational Psychology, 62,233-246,1992](https://citeseerx.ist.psu.edu/document?doi=d81d3e4514b69578aaa769d888adade75355b563&repid=rep1&type=pdf)
10. [Cognitive Effects of Multimedia Learning Robert Z. Zheng University of Utah,](https://pdfs.semanticscholar.org/ba95/9240f7156797a81c33f12f0cb23f1eb4f78b.pdf)
11. [\[PDF\] Useful junk?: the effects of visual embellishment on comprehension and memorability of charts](https://www.semanticscholar.org/paper/Useful-junk%3A-the-effects-of-visual-embellishment-on-Bateman-Mandryk/62dd68e5e0fcd8893524fd510fca37e98610d4e3)
12. [Do Nineteenth-Century Graphics Still Work for Today's Readers?](https://arxiv.org/pdf/2511.12510)
13. [What Makes a Visualization Memorable? Michelle A. Borkin, Student Member, IEEE,](http://olivalab.mit.edu/Papers/Borkin_etal_MemorableVisualization_TVCG2013.pdf)
14. [Is “chart junk” useful? An extended examination of visual embellishment - Huiyang Li, Nadine Moacdieh, 2014](https://journals.sagepub.com/doi/abs/10.1177/1541931214581316)
15. [\[PDF\] Lines, Blobs, Crosses and Arrows: Diagrammatic Communication with Schematic Figures](https://www.semanticscholar.org/paper/Lines,-Blobs,-Crosses-and-Arrows:-Diagrammatic-with-Tversky-Zacks/c9fff8b62740a7fe7ba676dd735a1d08a376dd69)
16. [Spatial Schemas in Depictions Barbara Tversky Stanford University Department of](https://www.researchgate.net/profile/Barbara-Tversky/publication/243767481_Spatial_schemas_in_depictions/links/0deec529d6777649a4000000/Spatial-schemas-in-depictions.pdf)
17. [William S. Cleveland & Robert McGill (1984)](https://www.textbookofusability.com/references/clevelandmcgill1984.html)
18. [Graphical perception · The Explanation Lab](https://theexplanationlab.com/lessons/cleveland/)
19. [Taylor & Francis, Ltd. and American Statistical Association are collaborating](https://math.pku.edu.cn/teachers/xirb/Courses/biostatistics/Biostatistics2016/GraphicalPerception_Jasa1984.pdf)
20. [STA 313](https://vizdata.org/slides/24/24-graphical-perception.html)
21. [AN EXAMINATION OF CLEVELAND AND MCGILL'S HIERARCHY OF GRAPHICAL ELEMENTS by](https://www.collectionscanada.gc.ca/obj/thesescanada/vol2/002/MR80733.PDF?is_thesis=1&oclc_number=880489090)
22. [How Charts Mislead: Eight Distortions, Worked on One Real Table - DEV Community](https://dev.to/michaelnocito/how-charts-mislead-eight-distortions-worked-on-one-real-table-2oa8)
23. [Truncating the Y-Axis: Threat or Menace?](https://www.researchgate.net/publication/341698318_Truncating_the_Y-Axis_Threat_or_Menace)
24. [Truncating the Y-Axis: Threat or Menace?](https://arxiv.org/pdf/1907.02035)
25. [Using icon arrays to communicate medical risks: overcoming low numeracy.](https://www.semanticscholar.org/paper/Using-icon-arrays-to-communicate-medical-risks:-low-Galesic-Garc%C3%ADa%E2%80%90Retamero/efae8da10f88de01a87420dcfbf0853e19e50b99)
26. [Citation: Padilla, L., Kay, M. and Hullman, J. (2022). Uncertainty](http://space.ucmerced.edu/Downloads/publications/Uncertainty_Visualization_Padilla_Kay_Hullman_2022.pdf)
27. [Uncertainty Visualization](https://www.researchgate.net/publication/340956874_Uncertainty_Visualization)
28. [\[PDF\] Do Icon Arrays Help Reduce Denominator Neglect?](https://www.semanticscholar.org/paper/Do-Icon-Arrays-Help-Reduce-Denominator-Neglect-Garc%C3%ADa-Retamero-Galesic/b04d1f2a07e181a6e80a65d00d5a58b571f07777)
29. [The Magical Number Seven, Plus or Minus Two](https://en.wikipedia.org/wiki/The_Magical_Number_Seven,_Plus_or_Minus_Two)
30. [Modelling Working Memory Capacity: Is the Magical Number Four, Seven, or Does it Depend on What You Are Counting?](https://journalofcognition.org/articles/10.5334/joc.387)
31. [The Magical Mystery Four: How is Working Memory Capacity Limited, and Why? - PubMed](https://pubmed.ncbi.nlm.nih.gov/20445769/)
32. [Modelling Working Memory Capacity: Is the Magical Number Four, Seven, or Does it Depend on What You Are Counting? - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11259112/)
33. [UC Davis UC Davis Previously Published Works Title](https://escholarship.org/content/qt4cs762vs/qt4cs762vs.pdf)
34. [How Capacity Limits of Attention Influence Information Visualization Effectiveness](https://www.researchgate.net/publication/255821429_How_Capacity_Limits_of_Attention_Influence_Information_Visualization_Effectiveness)
35. [Principles-of-Visualization-Course-Pt1](https://indico.cern.ch/event/769356/contributions/3197036/attachments/1743599/3102149/Principles-of-Visualization-Course-Pt1.pdf)
36. [The science of visual data communication: What works](https://scholar.google.com/citations?citation_for_view=WqJQayQAAAAJ%3AnrtMV_XWKgEC&hl=en&user=WqJQayQAAAAJ&view_op=view_citation)
37. [Effective Presentation Media for Passenger Safety I: Comprehension of Briefing Card Pictorials and Pictograms](https://www.faa.gov/sites/faa.gov/files/data_research/research/med_humanfacs/oamtechreports/200820.pdf)
38. [App design guide: UX, UI and usability rules](https://appinstitute.com/app-design-guide/)
39. [Comparing Google and Apple Guidelines｜Rei](https://note.com/re___i/n/nab8affaf1577?hl=en)
40. [WCAG 1.4.11 Non-text Contrast — UI & Graphics Contrast Guide (Level AA)](https://accessibility.build/wcag/1-4-11)
41. [WCAG 2.2 1.4.11 Non-text Contrast - Complete Guide with Examples](https://www.thewcag.com/criteria/1.4.11)
42. [A Global Perspective of Color Vision Deficiency: Awareness, Diagnosis, and Lived Experiences - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC12385717/)
43. [Alt text for complex images: charts, maps and diagrams in PDFs, and where AI helps](https://ockem.com/guides/alt-text-complex-images)
44. [Complex Images](https://www.w3.org/WAI/tutorials/images/complex)
45. [Complex Images](https://www.w3.org/WAI/EO/Drafts/tutorials/images/complex)
46. [Tagged PDF Best Practice Guide: Syntax](https://pdfa.org/wp-content/uploads/2019/06/TaggedPDFBestPracticeGuideSyntax.pdf)
47. [PDFlib: Requirements](https://www.pdflib.com/pdf-knowledge-base/pdfua/requirements/)
48. [\[PDF\] Frames and Slants in Titles of Visualizations on Controversial Topics](https://www.semanticscholar.org/paper/Frames-and-Slants-in-Titles-of-Visualizations-on-Kong-Liu/327655416cb3f92ff58a4dde64166c340c654b97)
49. [Use a neutral open-ended title when a chart supports opposing interpretations](https://chartcoach.dev/guidelines/use-neutral-open-ended-titles-when-a-chart-supports-opposing-interpretations/)
50. [Trust and Recall of Information across Varying Degrees of Title-Visualization Misalignment](https://dl.acm.org/doi/fullHtml/10.1145/3290605.3300576)
51. [Trust and Recall of Information across Varying Degrees of Title-Visualization Misalignment](https://www.researchgate.net/publication/332744991_Trust_and_Recall_of_Information_across_Varying_Degrees_of_Title-Visualization_Misalignment)
52. [Pseudo-Localization: Catch UI Issues Before Translation](https://www.globalizationpartners.com/2026/08/26/pseudo-localization-before-translation/)
53. [Text Expansion in Translation](https://dtp-services.de/resources/text-expansion-in-translation)
54. [Handling Extreme Text Expansion: UI Patterns for German and Finnish Compound Terms in Tight Spaces](https://www.jobpreparena.com/blog/handling-extreme-text-expansion-ui-patterns-for-german-and-finnish-compound-terms-in-tight-spaces)
55. [Text Expansion by Language: The Cheat Sheet for Designers (2026) — LocaleProof](https://localeproof.com/blog/text-expansion-by-language/)
56. [Character-Aware Models Improve Visual Text Rendering](https://arxiv.org/abs/2212.10562)
57. [Text-to-Image Diffusion Models Cannot Count, and Prompt Refinement Cannot Help](https://arxiv.org/abs/2503.06884)
58. [ScImage: How Good Are Multimodal Large Language Models at Scientific Text-to-Image Generation?](https://arxiv.org/pdf/2412.02368)
59. <https://ieeevis.b-cdn.net/vis_2024/pdfs/v-full-1332.pdf>
