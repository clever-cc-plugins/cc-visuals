# Teaser, Share and Header Images: An Evidence-Based Guide for a Multi-Brand AI Image Assistant (status: 24 December 2026)

Decorative and teaser images reliably earn attention and modestly raise click intent compared with no image. They do almost nothing for credibility or recall unless they carry specific, relevant information. Your assistant should therefore:

- generate images that are concrete and tied to the article;
- render all text deterministically, outside the image model;
- design one 1200×630 master with a centred safe zone;
- treat Article 50 of the EU AI Act as a live compliance requirement for photorealistic outputs. It has applied since 2 August 2026 and was not postponed by the Digital Omnibus.

## TL;DR

- **Images help attention, not automatically trust.** Peer-reviewed work shows posts with images draw more attention and engagement than text-only posts (Li & Xie, *Journal of Marketing Research*, 2020; Keib et al., *Media Psychology*, 2018). Generic decorative stock, however, is largely ignored (Nielsen Norman Group eyetracking, 2010). In a randomised crossover trial published in *JAMA* (Berkwits et al., 2023), an explanatory graphic beat a decorative article image for link clicks. Relevance and specificity matter more than polish.
- **One technical master works almost everywhere.** Use 1200×630 px (1.91:1), JPEG/WebP under ~600 KB, an absolute HTTPS URL, declared `og:image:width/height/alt`, `twitter:card=summary_large_image`, and keep the headline and focal point inside a centred safe zone. The binding constraints are WhatsApp (600 KB), Bluesky (≈1 MB) and Apple Messages (≥900 px wide, "avoid text"). The main crop risks are X's 2:1 crop and square thumbnails.
- **AI images are usable but regulated, and not protected by copyright by default.** Article 50 of the EU AI Act has applied since 2 August 2026. Your assistant, as provider, must machine-mark its outputs. Brands, as deployers, must visibly label deepfake-type images of real-looking people, places or events; stylised decorative illustrations generally need no visible label. Purely AI-generated images are not protected by copyright in the US (Thaler cert. denied 2 March 2026) and very likely not in the EU. The CJEU's first generative-AI case (C-250/25) is still pending.

## Key Findings

1. **Attention:** images increase attention and engagement in feeds. Faces and emotionally positive images amplify this on some platforms but not all: Li & Xie (2020) found face and relevance effects on Twitter but not on Instagram.
2. **Click-through:** the evidence is thinner and depends on context.
   - In a 60-person eyetracking experiment, positive images raised click *intentions* compared with no image.
   - In a randomised crossover of 205 JAMA trials (Berkwits et al., *JAMA*, 2023), an informative visual abstract as link preview increased actual clicks on Twitter compared with the article image.
3. **Credibility:** generic stock imagery is ignored rather than trusted.
   - In a small 2026 NN/g test, undisclosed AI images performed on par with stock, but suspicion of AI lowered ratings.
   - Audiences are uncomfortable with realistic AI images in news: only 26% were comfortable (Reuters Institute, 2025).
4. **Recall:** there is no reliable published evidence that decorative teaser images improve recall of the linked article. Treat claims to the contrary as unproven.
5. **Headline on the image:** no controlled study isolates the effect of putting text on og:images. Apple explicitly advises against text in preview images, yet most practitioners put a short statement on the image anyway. The defensible compromise is a short, large line that complements the title (never repeats it) and is designed so the image still works when the line is unreadable.
6. **Regulation:** Article 50 of the EU AI Act has applied since 2 August 2026.
   - The Digital Omnibus (Regulation (EU) 2026/1744, in force 27 July 2026) only gave older generative systems a grace period for marking, until 2 December 2026. That period has now expired.
   - The Code of Practice (10 June 2026) was found adequate on 8–9 July 2026.
   - The Commission adopted its guidelines, C(2026) 5054, on 20 July 2026.

---

## 1. Roles and Effect

### What teaser images do compared with explanatory graphics and with no image

**Attention and engagement (reasonably well supported).**

- **Li and Xie (*Journal of Marketing Research*, 2020)**, "Is a Picture Worth a Thousand Words?", is the strongest large-sample evidence. It analysed two Twitter datasets and one Instagram dataset.
  - Images had a robust "mere presence" effect on Twitter engagement. In their samples, likes rose 87% for air-travel tweets and 151% for SUV tweets.
  - Human faces raised engagement on Twitter by 38–291%.
  - Relevance between image and text mattered on Twitter but not on Instagram.
  - Notably, their summary says a link-preview image was less effective than a native image post, because users want to enlarge an image without leaving the platform.
  - Caveat: the data predate X's 2023 redesign and today's algorithmic feeds.
- **Keib et al. (*Media Psychology*, 2018)** ran a within-subjects eyetracking experiment with 60 participants and 29 news posts.
  - Positive images drew more attention than no image (about 2.5 s vs. 1.53 s) and raised intention to click and share.
  - Negative images did not significantly raise click intention.
  - Self-reported intention is not behaviour, and the sample is small.

**Click-through (mixed, depends on context).**

- **JAMA Network trial (Berkwits et al., *JAMA*, 2023):** a random-sequence simultaneous crossover trial covering 205 JAMA Network randomised trials published between 21 September 2021 and 15 May 2022.
  - On Twitter, visual abstracts shown as preview links produced more link clicks than the article image (median 12 vs. 6, P < .001).
  - On Facebook the medians were 1 vs. 1 (P = .11).
  - This is the clearest controlled comparison of an *explanatory* graphic against a *decorative* one, and the explanatory graphic won with this scientific audience.
- **News-site field study (Collier, Stroud & Dunaway, *Journal of Computer-Mediated Communication*, 2021):** behavioural data from seven local broadcast news sites.
  - Adding images to news links increased clicks.
  - The effect was larger for visitors arriving from search than for those arriving from social media or news homepages.
  - Social and mobile visitors clicked less overall.

**Credibility (weakly supported, with a warning).**

- Nielsen Norman Group's eyetracking report "Photos as Web Content" (Jakob Nielsen, 2010) found that users look closely at images that carry information (real people, real products) and ignore "filler" images of generic models. The report is old and largely qualitative, but nothing has contradicted it.
- In August 2026, NN/g tested AI images against stock (Rachel Banawa, "AI-Generated Images Can Perform as Well as Stock Photography", 21 August 2026; 77 US adults, 6 images, 10-second exposure).
  - Undisclosed AI hero images were rated slightly higher than stock on trust, professionalism and authenticity.
  - Only the authenticity difference (0.4 points on a 7-point scale) was significant.
  - Participants who suspected AI rated the sites less favourably.
- What this means: where an image came from matters less than whether it looks specific and plausible. The risk is *perceived* artificiality.

**Recall (no reliable evidence).**

- Memory research shows a general picture-superiority effect, but that does not show that a decorative teaser improves recall of an article.
- I found no study with a published method showing such an effect for og:images or decorative social images.
- Treat "images boost recall by X%" claims, which circulate widely in infographic statistics, as unsupported.

### The case against generic stock

- Generic stock gets ignored (NN/g 2010), and the same pictures recur across competitors, which erodes distinctiveness.
- Reuse is visible. A share image that looks like every other brand's teaser cannot set expectations, because it signals nothing about this article.
- Vendor claims such as "authentic images convert 35% better" come from vendor and agency A/B case studies without published methods. Label them as such and do not rely on them.

**Bottom line for the assistant:** default to images that carry a specific signal from the article: an object, place, type of person, number or situation from the text. Decoration is acceptable as a visual "frame" for a headline. What the evidence rewards is relevance, specificity and faces (where appropriate and rights-cleared), not mood.

---

## 2. Share Images: Technical Facts

All official pages below were accessed on 24 December 2026 unless noted. "(3P)" marks facts found only in third-party sources.

### Tags

| Tag | Purpose | Notes |
|---|---|---|
| `og:image` | Preview image (absolute HTTPS URL) | Required by the Open Graph protocol (ogp.me), together with `og:title`, `og:type`, `og:url`\[1\] |
| `og:image:width` / `og:image:height` | Declared pixel size | Meta: lets its crawler render the image on the first share without downloading it first\[1\] |
| `og:image:type` | MIME type | Optional |
| `og:image:alt` | Alt text | ogp.me: if a page specifies `og:image` it should specify `og:image:alt`; describe what is in the image, not a caption\[1\] |
| `twitter:card` | `summary_large_image` or `summary` | Also controls large vs. small layout in Slack and Discord (3P)\[2\]\[3\]\[4\]\[5\]\[6\] |
| `twitter:image`, `twitter:image:alt` | X-specific image and alt | Falls back to `og:image`; alt up to 420 characters (3P, citing archived X docs)\[7\]\[8\] |

### Platform-by-platform

| Platform | Official guidance | Crop/scale behaviour | Small vs. large preview | Cache/refresh |
|---|---|---|---|---|
| **Facebook / Meta** | Meta for Developers, "Images in Link Shares": at least 1200×630 recommended; minimum 200×200; max 8 MB; keep close to 1.91:1 "to display the full image in Feed without any cropping"\[9\] | Crops off-ratio images toward 1.91:1 | Images below 600×315 display as smaller link posts\[10\] | Caches by URL; re-scrape via Sharing Debugger; use a new filename when replacing an image (3P)\[11\] |
| **X** | Developer docs for `summary_large_image`: 2:1, min 300×157, max 4096×4096, under 5 MB, JPG/PNG/WEBP/GIF (first frame of GIF only). `summary`: 1:1, min 144×144. **The live developer page has moved; specs survive in archived copies and X developer-forum quotes**\[7\]\[12\]\[13\] | Centre-crops 1.91:1 to 2:1 (loses ~15 px top and bottom on a 1200×630 master) | `summary` or missing `twitter:card` gives a small square thumbnail\[13\] | ~7-day card cache; no validator refresh any more (3P)\[8\] |
| **LinkedIn** | LinkedIn Help: minimum 1200×627, 1.91:1, max 5 MB; requires `og:title`, `og:image`, `og:description`, `og:url`\[14\]\[15\] | 1.91:1 frame | Images under 401 px wide display as a small thumbnail (3P quoting LinkedIn Help)\[16\] | Post Inspector re-scrapes; LinkedIn Help mentions waiting 48 hours from last share; other help text says the share box remembers link content for three days (3P quotes; conflicting)\[17\] |
| **WhatsApp** | Meta WhatsApp Business "Link Previews": image under 600 KB, at least 300 px wide, aspect ratio 4:1 or less; tags within the first 300 KB of HTML; `og:title`, `og:description`, `og:url` must not be empty\[18\] | Scales; may show square or wide variants (3P)\[19\] | Meta: if the preview appears small, recheck the image requirements\[20\] | Preview generated by sender's device at send time; stays tied to that URL (3P)\[21\] |
| **Slack** | Slack Developer Docs, "Unfurling links in messages": classic unfurl crawls the URL for Open Graph and X Card metadata\[22\] | Scales into card | Large image with `summary_large_image`, otherwise small thumbnail (3P)\[5\] | Not documented officially |
| **Microsoft Teams** | Microsoft Learn, "Micro-capabilities for website links" (last updated 11 March 2025): Teams unfurls any link into an Adaptive Card with image, title and description; schema.org JSON-LD templates can give richer previews\[23\] | **No official documentation on og:image rules, sizes or cache for ordinary links** | Unknown (3P claims such as "under 1 MB" are unverified) | Unknown |
| **Discord** | Discord's docs (per 3P summaries) list `og:` and `twitter:` tags plus `theme-color`\[2\]\[24\] | Scales | Large image under text only with `summary_large_image` (3P)\[4\]\[6\]\[25\]\[26\] | ~30 min cache; up to 4 `og:image` tags form a gallery (3P)\[2\]\[27\] |
| **iMessage / Apple Messages** | Apple TN3156 "Create rich previews for Messages" (republished 30 April 2024): images should be at least 900 px wide; images under 150 px wide may be ignored or shown as icons; main resource limited to 1 MB; icons square ≥108 px; no JavaScript, no meta redirects; **"Avoid text in preview images"** because images display at varying sizes\[28\] | Scales to context and device | Without usable image: grey bubble with title, domain, small icon\[28\] | No refresh tool; Apple does not publish cache duration (3P)\[29\] |
| **Bluesky** | docs.bsky.app: website-card embeds are built by the posting client, which fetches `og:title`, `og:description`, `og:image` and uploads the image as a blob; images limited to 1,000,000 bytes (stated for image embeds)\[30\]\[31\]\[32\] | Card displayed near 1.91:1 (3P)\[33\] | No `og:image` gives a text-only card | **The thumbnail is frozen into the post at posting time**; changing og:image later does not update existing posts\[30\]\[34\] |
| **Mastodon** | docs.joinmastodon.org PreviewCard entity: card "generated using OpenGraph tags", with image, width, height, blurhash. Size and cache rules are only in source code: JPEG/PNG/GIF/WebP, under 8 MB; not re-fetched until a link is posted again two weeks after last use\[35\]\[36\]\[37\] | Each receiving server fetches its own copy\[38\] | Reads `og:image` only, not `twitter:image` (3P, from source)\[39\] | Per-instance; ~14-day refetch window\[37\] |

### When a small instead of a large preview appears

- **X, Slack, Discord:** `twitter:card` is missing or set to `summary`.
- **Facebook:** image under 600×315. **LinkedIn:** under 401 px wide (3P). **Apple:** under 150 px wide.\[10\]\[16\]\[28\]
- **WhatsApp:** if the image is over 600 KB, under 300 px wide or wider than 4:1, the preview degrades or loses the image.
- **All platforms:** the image cannot be fetched or used. Typical causes are a login wall, bot blocking, a relative URL, tags injected by JavaScript, a slow server, or an unsupported format. SVG is not supported on X and fails on Bluesky (3P).

### Recommended master specification

- **1200×630 px, sRGB, JPEG (quality ~80) or WebP, target 150–300 KB, hard ceiling 600 KB.** This meets Meta, LinkedIn (within 3 px), WhatsApp, Bluesky and Apple at once. A 2× variant (2400×1260) gains little, because most targets cap file size.
- Use a unique image per URL and a new versioned filename whenever the image changes. Render the tags on the server, early in `<head>`.

### Safe zones that survive common crops (derived, not official)

No platform publishes a cross-platform safe zone. The following is geometry derived from the documented ratios:

- **Wide crops (1.91:1 → 2:1):** keep all text and the focal point at least **5% (≈30–35 px) from top and bottom** and about 5% from the sides.
- **Square thumbnails (X `summary`, small layouts in Slack and Discord, some WhatsApp variants):** a centred crop keeps only the **middle 630×630 px (52% of the width)**. Put the recognisable core of the motif there. Accept that the headline will be cut, and design so the square crop still reads as "an image of X".
- **Practical rule:**
  - Keep the headline block inside the central ~1080×520 area.
  - Keep the motif's focal point inside the central 630×630.
  - Keep the logo small and inside the safe area, never in a corner that a crop would remove.

---

## 3. Share Images: Content

### Headline on the image or not?

Most platforms place `og:title` directly beside or under the image: Facebook, LinkedIn, Slack, Discord, WhatsApp, iMessage, Bluesky and Mastodon. X has shown only the domain overlay in some redesigns. Repeating the title on the image wastes the most valuable pixels, and in Apple Messages the text may become unreadable, which is why Apple advises against text.

**There is no controlled study isolating the effect of text on og:images.** Practitioner consensus (editorial designers at news organisations, social-card templates) favours a short line on the image, because someone scrolling a feed sees the image before the title. My recommendation is a reasoned position, not a proven fact:

- **Do not repeat the title.** Use the image text to add a second layer: a striking statement, a question, a number, or a named stake ("€1.2 bn hole", "Who pays the bill?").
- **Keep it to roughly 3–7 words** on one or two lines. The image must still work when the text is illegible (iMessage, square crops).
- **For news on matters of public interest, prefer statements the article can back up.**
  - Questions whose answer is "no", and promises the article does not keep, are classic clickbait.
  - Research shows clickbait's engagement effects are mixed and vary by section. A causal analysis of tweets from eight news outlets (arXiv 2020; ICWSM 2021) found clickbait-style messages likely increased engagement at four outlets, with opposite effects for FoxNews politics and entertainment.
  - Audiences punish a mismatch between promise and article with lower trust.

### Type size, hierarchy and elements

This guidance rests on geometry, not evidence. In phone feeds a 1200 px-wide image is shown at roughly 340–500 CSS px wide, i.e. scaled to about 30–40%. Text set at 60–80 px cap height on the master ends up around 18–28 px, which is legible. Anything under ~40 px on the master (category labels, author names, URLs) will be borderline at thumbnail size.

- **Hierarchy:** one dominant element (the motif *or* the headline) and one secondary. Three levels at most.
- **Logo:** small, in a consistent position inside the safe zone. The platform already shows the domain, so the logo is for recognition, not information.
- **Category label:** useful for series and recognition if set large enough; otherwise omit it.
- **Author:** include only if the author is a draw (columnists, personal brands), and use a face rather than a name.
- **Button-like elements ("Read more", arrows, play icons on non-video content):** avoid them.
  - They add no information, and they can mislead: a fake play button implies a video.
  - They may conflict with ad and spam policies on some platforms.
  - There is no evidence they increase clicks.

### What works at thumbnail size

- High contrast between subject and background.
- A single subject: large faces or objects, not crowds or wide landscapes.
- Short words, no fine type, no thin strokes.
- Colours that stand out from the platform UI. White and light-grey cards are common on LinkedIn and Facebook; dark mode is common on X and Discord.

Test every output at 300 px width and in a square crop.

---

## 4. Finding the Motif

### Methods editors and art directors use

The following is professional practice, not experimentally validated, and is offered as a working method.

1. **Extract the stake.** Read the headline, the lede and the article's strongest claim, and ask: what changes, for whom, at what cost? The motif should embody that answer, not the topic label ("digital transformation").
2. **Choose a motif type deliberately:**
   - **Concrete scene:** a recognisable moment from the story, such as a queue at a pharmacy for a drug-shortage story.
   - **Object:** one telling thing, such as an empty prescription bottle. Objects scale and crop well and avoid personality-rights problems.
   - **Metaphor:** only if it is specific to this story and readable in one second.
   - **Person:** a real, named subject (rights-cleared) or an anonymous type. Faces drive attention (Li & Xie 2020) but carry the highest rights and AI-labelling risk.
   - **Detail:** a close-up that implies the whole, such as a hand on a time clock.
   - **Data point:** one number, rendered large, when the number *is* the story's news value.
3. **Generate three to five candidate motifs, then test each:**
   - Is it specific to this article?
   - Is it readable at 300 px?
   - Does it set accurate expectations?
   - Is it rights-safe?

### Avoiding worn-out metaphors

Keep a list of banned clichés that applies across all brands, and check prompts and outputs against it:

- handshakes, light bulbs, robots shaking hands or touching human fingers, glowing brains;
- padlocks on circuit boards, hooded hackers, binary-code rain, globes with network lines;
- chess pieces for strategy, rockets for growth, puzzle pieces for teamwork, dartboards for targets;
- people pointing at transparent screens.

A useful test: if the motif would fit ten unrelated articles, it is a cliché. Replace it with the *consequence* (what the reader would see in real life) or with a specific object from the text.

### Varying motifs across a series

- Fix the **system** (palette, type, framing, lighting or illustration technique). Rotate the **motif category**: object → scene → detail → data → person.
- Log the motifs and dominant colours used per brand, and avoid repeats within the last N posts.
- For recurring formats (weekly column, newsletter), use a consistent slot in the composition, so recognition comes from the structure rather than from repeating the same picture.

---

## 5. Composition With Text

### Making space for text

- **Plan the empty space when generating, not by cropping afterwards.** Specify, for example, "subject on the right third, clean background on the left half", or generate on a larger canvas and place the text in a calm region.
- **Contrast methods, in order of preference:**
  1. a naturally calm, uniform area of the image;
  2. a soft gradient scrim (dark to transparent) behind the text;
  3. a solid or semi-opaque panel;
  4. a text outline or shadow, as a last resort.
- **Check contrast programmatically.** WCAG's 4.5:1 for normal text and 3:1 for large text are sensible minimums, even though WCAG does not formally apply to images of text in feeds.
- **Focal point:** one dominant subject, placed so that text and subject do not compete. The subject's eyes, or the main object, should point toward the text, not away from it.

### Cropping people

- Do not crop at joints (wrists, knees, ankles) or through the chin.
- Keep the eyes in the upper third and leave headroom in proportion to the crop.
- In square crops, the face must survive in the centre.
- Never place text over faces.

### Legibility on phones

- Use sans-serif or sturdy serif typefaces in heavy weights, and avoid light condensed weights.
- Limit the headline to two lines.
- Make sure the script is supported. Arabic and Hebrew run right to left; CJK, Devanagari and Thai need specific fonts and line-breaking rules.
- Render text in a layout engine (HTML/SVG/canvas templates) with proper text shaping, rather than asking the image model to draw it.

### One motif, many aspect ratios

| Ratio | Typical use | Composition approach |
|---|---|---|
| 1.91:1 (1200×630) | og:image, LinkedIn/Facebook link cards | Master. Subject in one third, text in the opposite two thirds |
| 2:1 | X large card | Centre crop of master; protect top/bottom 5% |
| 16:9 (e.g., 1920×1080) | Article headers, YouTube, Google article images | Slightly taller than master; extend background, keep layout |
| 1:1 (1080×1080) | Feed posts, thumbnails | Re-layout: subject centred or upper, text below |
| 4:5 (1080×1350) | Instagram/LinkedIn/Facebook feed posts | Stack: motif top, text bottom (or reverse) |
| 9:16 (1080×1920) | Stories, Reels, Shorts | Keep text out of the top ~14% and bottom ~20% where UI overlays sit (practitioner guidance, not official) |

**Workflow:** generate the motif on a generous canvas (e.g. 2048×2048, or wider than needed) with the subject centred and clean surroundings. Then compose each ratio from that source with its own text layout. For 1:1, 4:5 and 9:16, re-lay out the design rather than just re-cropping it.

---

## 6. Decorative Images in Social Posts

### When a decorative image helps

- In feeds where images dominate and the post's aim is reach (Li & Xie's "mere presence" effect on Twitter).
- When it adds an emotional or situational cue the text cannot: faces, places, the object at stake.
- In link posts on platforms that render a large card anyway, where a good og:image effectively becomes the post image.

### When text-only or an explanatory graphic is better

- **Explanatory graphic:** use one when the story's value is a process, comparison or number. The JAMA visual-abstract trial is the best controlled evidence that informative previews beat decorative ones for clicks, at least with a professional audience.
- **Text only:** better for opinion, personal reflections, quick announcements and replies. There, a stock-like image adds nothing and can make the post feel like an ad.
  - There is **no reliable independent study** comparing text-only and image posts on LinkedIn in 2025–2026.
  - The widely shared figures come from vendors (scheduling-tool and analytics companies) analysing their own customers' posts without published methods. Treat them as rough indications at best.
- **Native image vs. link card:** Li & Xie found link-preview images less effective than native images. If the goal is engagement on the platform, a native image post with the link in the text may do better. Platforms change how they handle links frequently, so test.

### Personal profiles vs. company pages

Evidence is thin, so the following is practitioner judgement.

- **Personal profiles** trade on voice and authenticity. Real photos (of the person, their work, a whiteboard) beat polished decorative images. Images that are recognisably AI or stock can undermine the sense that a real person is posting.
- **Company pages** need recognisability and consistency. A stable visual system across posts matters more, and decorative images are more accepted.
- **Employees posting on behalf of brands** should prefer a real photo, or text only, over a branded decorative image that looks like an ad.

---

## 7. AI-Generated Images

### Prompting for consistent style

- **Separate style from content.** Keep a style block per brand and inject the article-specific motif separately. The style block covers medium, palette (hex or named colours), lighting, lens or illustration technique, texture, level of detail and composition rules.
- **Use reference images rather than adjectives alone.** Depending on what the model supports, these can be style-reference or image-prompt features, or brand-specific fine-tunes or adapters. Adjectives drift between model versions.
- **Fix what you can:** model version, seed (where supported), aspect ratio, and negative prompts for banned clichés and for text.
- **Version the style block**, and run a fixed set of test images whenever the underlying model changes, to catch visual regressions.

### Typical defects and how to detect them

| Defect | Detection |
|---|---|
| Hands, fingers, teeth, ears malformed | Hand/face detectors plus human review at 100% zoom |
| Garbled or fake text, pseudo-letters on signs and screens | OCR pass: any detected text that is not intentional fails |
| Invented logos, near-copies of real brands or characters | Logo/brand detection; reverse-image similarity checks |
| Physics errors: shadows, reflections, perspective, impossible objects | Human checklist; second-model critique |
| Waxy skin, uncanny symmetry, "AI sheen" | Human rating; these are what audiences notice as "AI" |
| Demographic stereotyping (e.g., default gender for "CEO") | Prompt policy; NN/g 2026 found cultural and gender representation shaped participants' perceptions\[40\] |
| Accidental resemblance to real people | Face similarity checks against public-figure lists where legally permissible |

### Text in images

Do not rely on the image model for headlines. Even when current models render short text well, they remain unreliable for other languages, kerning, exact wording, brand fonts and later edits. Generate the motif without text and add the headline, logo and labels deterministically. This also keeps the headline available as real text for `og:image:alt` and for translation.

### Audience reactions to recognisably AI images

- **Reuters Institute, *Generative AI and News Report 2025*** (Simon, Nielsen & Fletcher, 7 October 2025; six countries; YouGov fieldwork June–July 2025). Share of people comfortable with each use of AI by news outlets:
  - "creating a realistic image when no photo exists": 26%;
  - a generic illustration: 35%;
  - charts and infographics: 47%;
  - spelling and grammar edits: 55%.
- **NN/g (August 2026):** polished AI hero images carried no penalty against stock when undisclosed, but suspicion of AI lowered ratings.
- **Labelling has side effects.** In an experiment by Altay & Gilardi (*PNAS Nexus*, 2024), people became sceptical of headlines labelled as AI-generated even when the headlines were true or human-made, because they assumed full automation.
- **Getty Images, "Building Trust in the Age of AI"** (VisualGPS report, released 30 April 2024; data collected July 2022 to September 2023, 7,500 respondents per survey). It reports that almost 90% of respondents want to know whether an image was made with AI. Getty sells authentic photography, so treat this as data from an interested party.

**Implication:** prefer clearly illustrative, non-photorealistic AI styles for decorative work. Use photorealism only when the scene is generic and obviously not documentary, and never for news events or real people.

### Labelling: platform rules (status December 2026; mostly via third-party summaries of platform help pages)

- **Meta (Facebook, Instagram, Threads):** applies an "AI info" label when it detects C2PA or IPTC AI signals or the user self-discloses. For content only *edited* with AI, the information moves to the post menu. Disclosure is required for photorealistic video and realistic audio (Meta policy, first published April 2024, updated since).
- **TikTok:** creators must label realistic AI-generated content. TikTok also auto-labels uploads that carry C2PA Content Credentials, and these labels cannot be removed. It added invisible watermarks because metadata is stripped on re-upload.
- **LinkedIn:** shows a Content Credentials (C2PA "cr") icon on signed media. I found no general mandatory AI label.
- **YouTube:** requires disclosure at upload for realistic altered or synthetic content (policy update reported in May 2026).
- **X:** I found no general AI label.
- A UK House of Commons Library briefing (CBP-10467, 20 January 2026) confirms that LinkedIn, TikTok and YouTube use C2PA, that Meta uses C2PA plus IPTC, and that Reddit and X do not say which technologies they use.

### Content credentials (C2PA)

Platforms read two industry signals: C2PA manifests (cryptographically signed provenance metadata) and the IPTC `DigitalSourceType` value for trained algorithmic media. Their weakness is that the metadata is often stripped by re-encoding, screenshots and some CMS pipelines, which is why platforms are adding invisible watermarks.

For your assistant:

- embed C2PA and IPTC metadata in every generated file;
- preserve it through your own resizing pipeline;
- add a robust invisible watermark.

This is also the practical route to complying with Article 50(2).

### EU AI Act transparency obligations: current version (verified as of 24 December 2026)

**Timeline**

- **Article 50** of Regulation (EU) 2024/1689 applies from **2 August 2026**.
- **Digital Omnibus on AI** (Regulation (EU) 2026/1744):
  - political agreement on 7 May 2026, Parliament approval on 16 June 2026, Council adoption on 29 June 2026;
  - published in the Official Journal on 24 July 2026 and in force since **27 July 2026**.
  - It postponed the Annex III high-risk obligations to 2 December 2027 and the Annex I obligations to 2 August 2028, but **did not postpone Article 50**.
  - The only Article 50 relief: providers of generative systems placed on the market **before** 2 August 2026 had until **2 December 2026** to comply with the Article 50(2) marking obligation.\[41\] That grace period has expired.
- **Code of Practice on marking and labelling of AI-generated content:**
  - final version published **10 June 2026**;
  - assessed as adequate by the Commission (8 July 2026) and the AI Board (9 July 2026);
  - includes freely available EU icons for labelling (e.g. "fully AI-generated");
  - voluntary, but signatories can rely on it to show compliance with Article 50(2), (4) and (5).
- **Commission Guidelines on Article 50:** adopted **20 July 2026** as C(2026) 5054 final. They are a non-binding interpretation. The Commission's FAQ was last updated on 24 July 2026.
- **Penalties:** up to €15 million or 3% of worldwide annual turnover. National market surveillance authorities do most of the enforcement.

**Who must do what**

- **Whoever operates your assistant is the provider (Art. 50(2)).**
  - Outputs must be marked in a machine-readable format and be detectable as AI-generated or manipulated.
  - The marking techniques must be effective, reliable, robust and interoperable.
  - Exemptions include assistive functions for standard editing that do not substantially alter the input.
- **Brands publishing the images are deployers (Art. 50(4)) and must disclose deepfakes.** A deepfake is AI-generated or manipulated image, audio or video content that resembles existing persons, objects, places, entities or events and would falsely appear authentic or truthful.
  - The Commission FAQ names three criteria that must all be met: resemblance; existence (resembling something that exists or plausibly could); and a false appearance of authenticity.
  - These are judged by the level of resemblance, the message, the deployment context and audience expectations.
  - Disclosure must be clear and perceivable at first exposure. A machine-readable mark alone is not enough.
  - For evidently artistic, creative, satirical or fictional works, the disclosure can be lighter so it does not spoil the work.
- **AI-generated text published to inform the public on matters of public interest** must be labelled. The exception is text reviewed or controlled by someone who holds editorial responsibility; spell-checking alone does not count.
- **Scope:**
  - Personal, non-professional use is out of scope, but individuals who regularly monetise their content count as professional deployers.
  - A brand's employees are not separate deployers.
  - The Guidelines take a broad territorial view: content "used in the EU" may trigger the obligations.
- **No retroactive labelling** is required for content generated before 2 August 2026.\[41\]

**Which images need a visible label and which do not (practical reading, not legal advice)**

| Image type | Visible label? |
|---|---|
| Photorealistic image of a real, identifiable person, or of a real place or event, that could pass as a photo | **Yes** (deepfake) |
| Photorealistic product image that could mislead about the actual product (Guidelines example)\[42\] | **Yes** |
| Photorealistic generic scene (anonymous office, generic city street) that viewers could take as a real photo | **Probably yes** — grey zone; context and audience expectation decide. Label by default |
| Clearly stylised illustration, collage, abstract or obviously fantastical image (dragons, flying humans)\[43\] | **No visible label required**; machine-readable marking still required by the provider |
| Real photo with AI used for standard edits (cropping, colour, background blur, small object removal)\[41\] | **Generally no** — "standard editing"; substantive alterations of meaning are different |
| AI-generated headline text on the image, public-interest topic, no human editorial review | **Yes** (text obligation); with editorial review, no |

Open questions:

- where exactly the line falls for generic photorealistic scenes;
- how re-encoding by platforms affects the provider's compliance;
- how national authorities will enforce.

The Guidelines are not binding, and the CJEU has not ruled.

### Copyright status and usage rights

**United States.**

- In *Thaler v. Perlmutter* (18 March 2025), the D.C. Circuit held that copyright requires a human author. The Supreme Court **denied certiorari on 2 March 2026** (No. 25-449).
- The US Copyright Office's report *Copyright and Artificial Intelligence, Part 2: Copyrightability* (January 2025) holds that prompts alone generally do not make the user an author. Human selection, arrangement and creative modification of AI output can be protected.
- In practice, a bare AI image is likely in the public domain in the US, while the composited layout, typography and human-made elements can be protected.
- How much human input is enough remains **open**.

**European Union.**

- EU copyright requires the author's own intellectual creation, reflecting free and creative choices (CJEU case law such as *Infopaq* and *Painer*). There is no special regime for computer-generated works, so purely AI-generated output is very likely unprotected.
- The European Parliament's resolution of 10 March 2026 on copyright and generative AI supports keeping purely AI-generated content outside protection. This is a political statement, not law.
- The first generative-AI case before the CJEU, *Like Company v Google Ireland* (C-250/25), concerns press publishers' rights and chatbot outputs. Advocate General Szpunar delivered his Opinion on 3 November 2026; the judgment is pending, and it will not directly settle whether AI images are protected.
- Whether training on protected works is lawful under the text-and-data-mining exceptions also remains **open** at EU level.\[44\]

**Usage rights in practice:**

- Check each model provider's terms: who owns outputs, indemnities, commercial use, and restrictions on generating real people or trademarks.
- Avoid prompts that name living artists or protected characters.
- Remember that competitors can legally reuse an unprotected AI image. Brand-critical assets need substantial human authorship.

---

## 8. People, Rights and Accessibility

### Image rights and consent

- **EU:**
  - Under the GDPR, an image of an identifiable person is personal data. Publishing it for marketing typically requires consent or another legal basis.
  - National image rights add further requirements, for example Germany's consent rule in §22 KUG (with news exceptions) and France's *droit à l'image*.
  - Editorial exceptions for news do not cover brand advertising.
- **US:**
  - State right-of-publicity laws prohibit commercial use of a person's name or likeness without consent.
  - States have added rules on digital replicas: Tennessee's ELVIS Act from 1 July 2024, and California's AB 2602 and AB 1836 from 1 January 2025.
  - As far as this research could verify, federal proposals such as the NO FAKES Act have not been enacted; treat their status as **open**.
- **Real people in edited or generated images:** do not generate or alter images of real, identifiable people (politicians, executives, celebrities, employees) for decorative or teaser use.
  - Even with consent, such outputs are deepfakes under the AI Act and need a visible label.
  - Without consent, they risk defamation claims, personality-rights claims and platform-policy violations.
  - Avoid "lookalike" prompts as well.
- **Minors:** require parental consent, and do not generate realistic images of minors at all.

### Stock licences

Check each licence for:

- **model and property releases**, needed for commercial use of people and recognisable private property;
- **"editorial use only" restrictions**, which make an image unusable for brand marketing or for teasers of promotional pages;
- **sensitive-use clauses** covering health, sexuality, crime and politics;
- whether **modification, AI processing or use as a generation reference** is allowed;
- whether you may **sub-license to clients**, since your assistant serves multiple brands.

Keep the licence records linked to each output.

### Alternative text

- **og:image:alt / twitter:image:alt:**
  - ogp.me says a page that specifies `og:image` should also specify `og:image:alt`, describing what is in the image rather than captioning it.
  - Mastodon and some apps read it (3P).\[39\]
  - If the image contains text, include that text. Otherwise screen-reader users miss the statement or question you put on the image.
  - Keep it under ~420 characters for X.\[7\]
- **Article header images:**
  - If the image is purely decorative and the headline appears in HTML, use empty `alt=""` so screen readers skip it (the WCAG 2.2 technique for decorative images).
  - If it carries meaning (a data point, a specific scene), write a concise description.
- **Social posts:** add alt text in the platform's field for every image. Describe even decorative images briefly, because platforms have no way to mark an image as decorative.
- **Images of text:** WCAG 1.4.5 discourages them for body content. Share images are an accepted exception, but the same text must be available as real text (title, alt).

---

## 9. Checklists

### A. Share image (og:image), ordered by importance

1. **Right file:** 1200×630, JPEG/WebP, ≤600 KB (target ≤300 KB), absolute HTTPS URL, publicly reachable, unique per URL, versioned filename.
2. **Tags complete and rendered on the server:** `og:title`, `og:description`, `og:url`, `og:type`, `og:image`, `og:image:width/height`, `og:image:alt`, `twitter:card=summary_large_image`.
3. **Rights cleared:** no unlicensed stock, no editorial-only assets, no real people without consent, no lookalikes, no third-party logos.
4. **AI compliance:** C2PA/IPTC marking embedded. Add a visible label if the image could pass as a real photo of a real person, place, product or event.
5. **The motif is specific to this article** and sets accurate expectations; it is not on the cliché list.
6. **Safe zones respected:** text and focal point inside the central area; the motif's core readable in a centred square crop.
7. **On-image text adds rather than repeats:** 3–7 words, large, high contrast, rendered by the template engine, in the correct script and language.
8. **Thumbnail test passed:** legible and recognisable at 300 px wide and in a square crop, and still acceptable when the text is unreadable (iMessage).
9. **Alt text written**, including any on-image text.
10. **Previewed** in Meta's Sharing Debugger, LinkedIn's Post Inspector and a real WhatsApp or iMessage chat before publishing.

### B. Decorative post image, ordered by importance

1. **Decide whether an image is needed.** For opinion or personal posts, text only or a real photo may be better. For data stories, use an explanatory graphic instead.
2. **Rights and people:** licensed, consented, and no real people generated or altered.
3. **AI compliance:** marking embedded; a visible label for realistic, deepfake-type content; platform AI-label rules followed (TikTok and Meta toggles).
4. **Relevance:** the motif is tied to the post's specific claim rather than decorating a mood; no clichés.
5. **Correct ratio for the platform:** 4:5 or 1:1 for feeds, 9:16 for stories, re-laid out rather than cropped.
6. **Defect check:** hands, faces, text artefacts, logos, physics, stereotyping.
7. **Brand consistency:** style block applied, palette and type taken from the brand system, varied from recent posts.
8. **Legibility:** any text is large, short, high-contrast and rendered deterministically.
9. **Alt text** added in the platform field.
10. **Log** the motif, style and model version, for variation across a series and for audits.

---

## Recommendations for the Assistant's Design

1. **Pipeline:**
   1. Extract the article's stake.
   2. Draft 3–5 motif candidates and screen them against the cliché list.
   3. Generate the chosen motif without text on a large canvas.
   4. Add text, logo and labels with deterministic templates for each ratio.
   5. Run automated QA: OCR, size, contrast, face and hand checks, file weight.
   6. Sign the file with C2PA/IPTC metadata.
   7. Get human approval for anything photorealistic or involving people.
2. **Defaults:** stylised illustration, or photorealistic objects without identifiable people. Produce photorealistic scenes only on explicit request, and label them.
3. **Brand independence:** make style, type, palette, logo placement and the tone of on-image copy per-brand settings. Keep geometry, safe zones, compliance and QA global.
4. **Measure:** A/B test on-image statements against image-only versions per brand, because the published evidence does not settle the question.

## Caveats

- Several platform specifications could only be confirmed through third-party pages, archived documentation or source code. These include X's specs, LinkedIn's thresholds and cache times, Discord, Slack's layouts, Bluesky's card behaviour and Mastodon's limits. Platforms change these without notice.
- The peer-reviewed engagement evidence comes mostly from Twitter before 2023 and from small lab samples. Its effects on today's algorithmic feeds are not established.
- No reliable evidence exists for:
  - recall effects of teaser images;
  - the best number of words on the image;
  - the value of button-like elements;
  - text-only vs. image performance on LinkedIn in 2025–2026.
- The legal sections describe the law as of 24 December 2026 and are not legal advice. Open questions include:
  - where the deepfake boundary lies for generic photorealistic images;
  - how much human input an AI-assisted work needs to be protected by copyright;
  - the outcome of CJEU case C-250/25;
  - the status of US federal digital-replica legislation.

## Quellen

1. [Share Images and Link Previews: A UK Business Guide, Dacros](https://dacros.com/blog/share-images-and-link-previews-uk-small-business)
2. [Discord link preview (embed): tags, limits and refresh](https://linkpreview.eu/en/blog/platforms/discord)
3. [OG Image & Social Preview Checker — X, Facebook, LinkedIn](https://metablast.dev/open-graph-preview)
4. [Discord Link Preview Checker — Free Discord Embed Tester](https://ogimage.info/discord-link-preview)
5. [Slack Link Preview Checker: Test Your Unfurl](https://strabber.com/tools/slack-link-preview)
6. [Discord Embed Meta Tags: Complete Reference](https://opengraphplus.com/consumers/discord/tags)
7. [X (formerly Twitter) image sizes and crops](https://shaflex.com/tools/x-image-size)
8. [X / Twitter Card Not Showing? Image Rules and How to Refresh](https://www.linkpreview.app/guides/x-twitter-card-not-showing)
9. [Images in Link Shares - Meta for Developers - Facebook](https://developers.facebook.com/documentation/sharing/webmasters/images)
10. [OG Image Size Guide: Open Graph Dimensions by Platform](https://clippingexpertasia.com/blog/og-image-size-guide/)
11. [Why does the wrong picture show when I share my website link?](https://www.beam.page/blog/wrong-picture-when-you-share-a-link)
12. [Degraded image quality in summary cards w/large image? - Cards - X Developers](https://devcommunity.x.com/t/degraded-image-quality-in-summary-cards-w-large-image/81228)
13. [X card validator: how to test link cards in 2026 · X-Autopilot](https://xautopilot.app/blog/x-card-validator)
14. [LinkedIn link preview not showing: Post Inspector and the causes](https://www.launchscaler.com/blog/linkedin-link-preview-not-working)
15. [LinkedIn Link Preview Not Working? 5 Fixes + Post Inspector](https://www.linkpreview.app/guides/linkedin-link-preview-not-working)
16. [LinkedIn Post Inspector: Refresh Link Previews](https://compleadly.com/blog/linkedin-post-inspector)
17. [LinkedIn Post Inspector: Fix a Wrong or Old Link Preview](https://slidedrift.com/blog/linkedin-post-inspector)
18. [Link Previews](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews)
19. [WhatsApp Link Preview: og:image Size, Tags and Fixes (2026)](https://www.ogrilla.com/blog/whatsapp-link-preview-guide)
20. [WhatsApp Link Preview Not Showing? 7 Causes and Fixes](https://onesol.io/blog/whatsapp-link-preview-not-showing)
21. [WhatsApp og:image Not Showing? 7 Causes and Fixes (2026)](https://www.ogrilla.com/blog/whatsapp-og-image-not-showing)
22. [Unfurling links in messages](https://docs.slack.dev/messaging/unfurling-links-in-messages/)
23. [Micro-Capability & Schema for Web Links - Teams](https://learn.microsoft.com/en-us/microsoftteams/platform/messaging-extensions/how-to/micro-capabilities-for-website-links)
24. [Discord Embed Image: How to Get the Large Link Preview](https://launchpack.pics/guides/discord-embed-image/)
25. [Discord Link Previews: OG Tags and Cache - TechCompare](https://www.techcompare.app/open-graph-viewer/discord-link-previews)
26. [Discord link embed not working? How to fix your preview — MetaPeek](https://metapeek.app/guides/discord-embed)
27. [Discord Embed Not Working or Links Not Embedding? 8 Fixes](https://www.linkpreview.app/guides/discord-embed-not-showing)
28. [TN3156: Create rich previews for Messages](https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages)
29. [iMessage Link Preview Not Working? Apple’s Rules and the Fix](https://www.linkpreview.app/guides/imessage-link-preview-not-working)
30. [Bluesky link preview not showing: how link cards work and why they go blank](https://shareglint.com/en/guides/bluesky-link-preview-not-showing)
31. [Posts](https://docs.bsky.app/docs/advanced-guides/posts)
32. [Creating a post](https://docs.bsky.app/docs/tutorials/creating-a-post)
33. [Add a Link Preview on Bluesky or Mastodon](https://socialk.it/en/how-to/how-to-add-link-preview-bluesky-mastodon)
34. [Bluesky Card Caching: Why You Can't Update Link Previews](https://opengraphplus.com/consumers/bluesky/caching)
35. [PreviewCard - Mastodon documentation](https://docs.joinmastodon.org/entities/PreviewCard/)
36. [mastodon/app/models/preview\_card.rb at main · mastodon/mastodon · GitHub](https://github.com/mastodon/mastodon/blob/main/app/models/preview_card.rb)
37. [mastodon/lib/mastodon/cli/preview\_cards.rb at main · mastodon/mastodon · GitHub](https://github.com/mastodon/mastodon/blob/main/lib/mastodon/cli/preview_cards.rb)
38. [Mastodon Open Graph Tags & Preview Cards Guide (2026)](https://opengraphplus.com/consumers/mastodon)
39. [Mastodon link preview not showing: how preview cards are built, from Mastodon's source](https://shareglint.com/en/guides/mastodon-link-preview-not-showing)
40. [AI-Generated Images Can Perform as Well as Stock Photography — wpnews](https://wpnews.pro/news/ai-generated-images-can-perform-as-well-as-stock-photography)
41. [Transparency obligations under Article 50 of the AI Act](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act)
42. [Commission Guidance on Article 50 Transparency Obligations (EU AI Act)](https://docs.modulos.ai/frameworks/eu-ai-act/commission-guidance/transparency)
43. [The EU AI Act’s Transparency Rules: A Practical Guide to Article 50](https://artificialintelligenceact.eu/transparency-rules-article-50/)
44. [AI & Intellectual Property 2026 - EU](https://practiceguides.chambers.com/practice-guides/ai-intellectual-property-2026/eu)
