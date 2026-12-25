# Standalone Social Posts with Visuals: Platform Facts, Evidence and Design Rules for an AI Post Assistant (LinkedIn first)

For a LinkedIn assistant that has to deliver the full value inside the feed, the best default is a document (PDF) post for multi-step or reference content and a portrait single image for one idea. Pair either with post text that adds what the visual cannot: context, the author's experience, an opinion and a consequence. Format matters less than you might expect. Every performance figure available is vendor data and correlational, and the differences between formats are modest (roughly 1.2–1.4× a profile's own median, not 5×).

## TL;DR

- **Platform facts:** LinkedIn documents accept PDF/PPT(X)/DOC(X) up to 100 MB and 300 pages, one per post. The document cannot be edited after posting, and members can download it as a PDF. Photos run from 3:1 to 4:5, with up to 20 per post and alt text available. No official page size exists for documents, so 4:5 portrait (1080×1350) is a sensible convention, not a rule.\[1\]\[2\]\[3\]\[4\]
- **Performance:** Documents and images beat text-only and link posts in every 2025–2026 vendor dataset found: AuthoredUp (3M+ personal-profile posts), Socialinsider (1.3M company-page posts) and Buffer. But none of these studies is causal. Absolute rates differ by a factor of three depending on the formula used. LinkedIn's own engineering papers confirm that "long dwell" is a ranking target, which is the plausible mechanism.\[5\]\[6\]\[7\]\[8\]
- **Build rules for the assistant:** one message per visual, a headline that states the conclusion, a visible source line, and alt text or a text summary so the post works without the image. Never repeat the slides in the caption. Use documents only when the content really has steps or layers. Write with sober, evidence-led density and few emoji, especially for German-speaking audiences.

---

## 1. Current platform facts

**How to read this section.** "Official" means I saw the platform's own Help Center or developer documentation in search results or fetched it on **24 December 2026** (my access date for every source in this section). "Third-party" means the figure appears only in tool vendors' guides, often claiming to quote the platform. Treat those as unverified until checked against the live platform.

### 1.1 LinkedIn (personal profiles and Company Pages)

| Item | Fact | Status |
|---|---|---|
| Post text | Up to 3,000 characters ("Post and share updates") | Official\[9\] |
| Single/multi image | Up to 20 photos per post. Aspect ratio 3:1 to 4:5 (width:height) ("Share photos or videos") | Official\[4\] |
| Conflicting ratio | The copy of the same article in LinkedIn's Learning help says 3:1 to **2:3**, 5 MB per upload, at least 552×276 px recommended, and wider images "centered and cropped" | Official but inconsistent; design to 4:5 to be safe\[10\]\[11\] |
| Multi-image rendering | Renders at max 4:5 (example 640×800), with "greater visual emphasis on the first image". The layout depends on the first image's orientation | Official\[11\]\[12\] |
| Recommended width 1080 px | Widely quoted as LinkedIn Help; not seen in the official snippets I accessed | Third-party |
| Link + image | You can share a URL link **or** an image in a post, not both.\[4\] The link preview frame is 1.91:1, 1200×627 | Official\[4\]\[13\] |
| Document posts | PPT, PPTX, DOC, DOCX, PDF. Max 100 MB and 300 pages. One document per post. Shareable from homepage, Group or LinkedIn Page | Official ("Upload and share documents"; "Document uploads FAQ")\[2\]\[3\] |
| Document behaviour | Description and title editable after posting; **the file is not**. Members who can see the post can download it as a PDF "for accessibility purposes". Flatten layered PDFs. Animations and video show as static images. Hyperlinks should be secure. A title is required; a missing title is a listed cause of failed uploads | Official\[2\]\[3\] |
| Document page size | No recommended page size or aspect ratio published; pages of mixed sizes should be fitted to one size | Absence confirmed by multiple third-party guides; official page silent\[1\]\[14\] |
| Native carousel | LinkedIn Help ("Carousels on LinkedIn (No longer available)") states organic carousels were removed starting 14 December 2023 (Carousel Ads unaffected); "carousels" today are document posts | Official |
| Alt text | "ALT" button on upload. Visible only to screen-reader users. LinkedIn may auto-generate alt text if none is given; on desktop you are alerted, on mobile not ("Add alternative text to images for accessibility") | Official\[15\] |
| Alt text length | API limit 4,086 characters, under 120 recommended | Third-party (shaflex.com)\[16\] |
| Logged-out/embeds | Multi-photo posts are not visible to signed-out users and cannot be embedded; document posts can be embedded | Official\[17\]\[18\] |
| Video | 75 KB–5 GB, 3 s–15 min (desktop), ratio 1:2.4 to 2.4:1 | Third-party (quoting LinkedIn Help; one guide says 10 min) — not verified\[10\]\[19\] |
| Compression | LinkedIn does not document its image compression; small, low-resolution photos "may appear in low quality" | Official (Learning help copy)\[11\] |
| Feed crop on phone vs desktop | No official pixel-level crop documentation for organic posts beyond the above | Not verified |

**Practical implications for the assistant:** export single images at 1080×1350 (4:5) or 1080×1080. Export documents as flattened PDFs with one uniform page size (4:5 portrait is the convention). Keep files small. Always write a document title, and generate alt text yourself rather than leaving it to LinkedIn's auto-captioning. A typo in a document means deleting and reposting, so the QA step has to happen before publishing.\[3\]\[20\]

### 1.2 Other platforms (brief)

| Platform | Media per post | Ratios / size | Alt text | Status |
|---|---|---|---|---|
| **Instagram** | Carousel up to 20 photos/videos (raised from 10 in August 2024). The first slide sets the ratio for all\[21\] | Photos kept at original resolution between 1.91:1 and 3:4 at up to 1080 px width (per Help Center article "Image resolution of photos you share on Instagram", as quoted).\[22\] Profile grid shows 3:4 tiles since early 2025.\[23\] Third-party guides say the publishing API caps feed images at 4:5 and, in some reports, 10 carousel items | Available | Third-party quoting the Help Center; the API limits conflict between sources\[21\]\[24\]\[25\]\[26\]\[27\] |
| **Facebook** | No official per-post photo maximum found | Help Center pages could not be loaded. Third-party guides recommend 1080×1350 (4:5), 1080×1080 or 1200×630, citing the Meta Ads Guide; file-size claims range from 8 MB to 30 MB | — | **Not verified**\[28\]\[29\]\[30\] |
| **X** | 1–4 photos, or 1 GIF, or 1 video. GIFs cannot be combined with multiple images | Photos up to 5 MB; GIFs 5 MB mobile / 15 MB web; GIF, JPEG, PNG ("How to post photos or GIFs on X")\[31\]\[32\] | Up to 1,000 characters | Official for limits; single photos between 2:1 and 3:4 shown uncropped and the alt length are third-party\[33\] |
| **Threads** | Carousel 2–20 images/videos, counts as one post (Meta for Developers, Threads Posts)\[34\]\[35\] | JPEG/PNG up to 8 MB, 320–1440 px wide; 500-character text\[36\] | Up to 1,000 characters | Carousel official; the rest third-party |
| **Bluesky** | Up to 4 images or 1 video, never both | 2 MB per image and 4000×4000 px since an April 2026 update; 300-character text | 2,000 characters per image in the app | Third-party. One October 2026 guide claims 10 images; **not verified, conflicting**\[37\]\[38\]\[39\] |
| **Mastodon** | Default 4 attachments; server-configurable | Default image size limit 16,777,216 bytes (16 MB) and 33,177,600 px in the current docs example (older versions 10 MB); 500 characters; every URL counts as 23 | `description_limit` 1,500 in docs example | Official (docs.joinmastodon.org, Instance entity); always read `/api/v2/instance` per server\[40\]\[41\]\[42\]\[43\] |

**Where practice differs from LinkedIn:** none of these platforms has a PDF document format. A LinkedIn document must become an image carousel (Instagram/Threads up to 20; X, Bluesky and Mastodon up to 4) or a thread. On the 4-image platforms, a 10-page document has to be condensed or split into a series.

---

## 2. What is known about performance

### 2.1 The studies

| Study (publisher, date) | Sample / period | Metric | Key results | Commercial interest |
|---|---|---|---|---|
| **AuthoredUp**, "Best Performing Content on LinkedIn" (pub. 28 Jul 2025, updated 5 Nov 2026) | 3M+ posts, personal profiles, Mar 2025–Feb 2026 | Reach and engagement relative to **each profile's own median** | Document 1.39× reach / 1.30× engagement (4.88% of posts); image 1.20× / 1.33× (57.16%); poll 1.78× / 0.37×; text 1.07× / 0.78×; video 0.86× / 0.93×; article 0.69× / 0.44×; reshare 0.29× / 0.22×. Top 5% of profiles: documents 1.72× / 1.63×. Documents = 12.92% of saved posts (~2.6× their share). Portrait single images 2.83% median engagement vs 2.54% square vs 2.14% landscape (368,489 posts) | Sells a LinkedIn editor/analytics tool\[5\] |
| **Socialinsider**, "LinkedIn Organic Benchmarks 2026" (pub. 16 Mar 2026, updated 22 Oct 2026) | 1.3M posts, 16,645 company pages, Jan 2024–Dec 2025; quarterly tracking of 2.45M posts from 26,000 company pages since | Engagement by impressions (reactions+comments+shares ÷ impressions) | 2025: native document 7.00%, multi-image 6.45%, video 6.00%, image 5.30%, text 4.50%, poll 4.20%, link 3.25%; average 5.20%. Q2 2026: multi-image 6.90%, document 6.60%. Q3 2026: multi-image and document 6.40%, video 5.25%, image 4.70%, text 3.50%, poll 3.60%, link 2.50%. Video views down 36% YoY | Sells social analytics |
| **Buffer**, "Best Content Format on Social Platforms" (data to 3 Dec 2025, pub. Mar 2026) | 45M+ posts across platforms (LinkedIn count not stated) | Median engagements ÷ reach, clicks included | LinkedIn carousels 21.77%, video 7.35%, text 3.18% | Sells scheduling\[7\]\[44\]\[45\] |
| **Buffer**, posting-frequency study (2025) | 2M+ posts, 94,000+ accounts | Impressions per post | 2–5 posts/week ≈ +1,182 impressions per post vs weekly | Same\[46\]\[47\] |
| **Buffer**, 2023 data (older) | 1M+ posts, 2023 | Engagement rate | Video 4.9%, photo 4.8%, PDF 4.2%, text 3.6%, link 2.7% | Same\[48\] |
| **myfeedin** (small vendor) | 42,527 posts, Nov 2025–Oct 2026 | Median impressions | PDF carousel and multi-image ≈1.4× a typical post (median 488 impressions); text-only ≈0.7× | Vendor\[49\] |
| **LinkedIn Engineering**: LiRank (arXiv 2402.06859, Feb 2024); Feed SR (arXiv 2602.12354, Feb 2026) | Production systems | Model design, not format outcomes | The feed model predicts like, comment, share, vote, **long dwell** and click. The long-dwell threshold is set by percentiles that depend on content type, position and platform, so it does not simply favour long content. Feed SR defines long dwell as "longer than a specified threshold … depending on the post-type" | Platform's own; peer-review status: conference/preprint\[8\]\[50\]\[51\] |

### 2.2 What this means

- **The consistent signal:** documents and images outperform text-only and link posts across all 2025–2026 datasets. Link posts are last everywhere.\[52\] For a "standalone" assistant this supports the core premise: keep the value in the feed.
- **The size of the effect is modest.** AuthoredUp's per-profile normalisation is the most informative design, because it compares each author with themselves and so partially controls for audience size. It finds +39% reach for documents, not multiples.\[5\] The "585% more than text" headline from Buffer is an artefact of a reach-based formula that counts clicks, and document page-swipes plausibly register as clicks.\[44\] Socialinsider's 7.00% and Buffer's 21.77% for the same format show how strongly the method drives the number.\[7\]\[45\]
- **The rankings are unstable.** In Buffer's 2023 data, video and photo beat PDFs;\[48\] in 2025 documents lead; in Socialinsider's Q3 2026 data multi-image ties documents.\[52\] A format "winning" is not a stable law.
- **Correlation, not cause.** Nobody randomised format. People who make documents may be more skilled, post more saveable topics, or have audiences used to them. No study isolates the same content in different formats.
- **Mechanism (moderately supported):** LinkedIn's papers confirm dwell time is a ranking target. Documents take longer to consume, which plausibly helps. But the thresholds are relative per content type, so padding a document does not automatically buy reach.\[8\]\[53\]
- **Weak or missing evidence:** there are no published, method-documented data on **completion rates** for LinkedIn documents (how many readers reach the last page), on optimal page count, on saves by page count, or on alt text's effect on reach. Video completion data for LinkedIn were not found from an independent source. Treat any "8–12 slides optimal" claim as practitioner opinion.

---

## 3. Choosing the format

**Decision rule for the assistant (in order):**

1. **What is the single takeaway?** If it fits in one sentence and needs no visual proof, use **text only**. Text works best for opinions, personal stories, quick reactions and questions. AuthoredUp found text holds reach (1.07×) but engages below median; among top-5% creators text reaches 1.26×, so a strong voice can carry it.\[5\]
2. **Does the message have one visual structure** (a comparison, a number with context, a 2×2, a process of ≤5 steps, an annotated screenshot)? Use a **single image**, 4:5. This is the high-volume, reliable option (1.20× reach, 1.33× engagement in AuthoredUp).\[5\]
3. **Does it have sequence or layers** (6+ steps, a framework with explanations, a mini-report, a checklist people will reuse)? Use a **document**. Its advantages are saveability and the ability to download it as a PDF.\[2\]\[5\]
4. **Is the topic too large for one sitting, or does it have parts with independent value?** Use a **series** of separate posts (Section 7).

**When a visual is not worth it:**
- The visual would only restate the post text as a "quote card" with no added structure.
- The claim is personal, nuanced or controversial; an image makes it look like an advertisement.
- The content is time-critical news, where speed beats production.
- There is no real data or structure, only decoration. Stock-like imagery gives the reader nothing to process.
- The target is a 4-image platform and the content needs ten pages: rewrite instead of cramming.
- Accessibility cannot be ensured, for example dense chart data that cannot be summarised in alt text or the caption.

---

## 4. Single-image posts where the image carries the message

**Understandable in a few seconds** means the viewer can answer "what is this saying?" from the thumbnail alone. Design principles (established in information-design practice; no LinkedIn-specific controlled study was found):

- **One message.** The headline states the *conclusion* ("Half of our churn happens in month 2"), not the topic ("Churn analysis").
- **Hierarchy in three levels:** headline → visual structure → small detail or source. The headline should be readable at phone thumbnail size; as a working rule, no text smaller than roughly 1/30 of the image width. This is a heuristic, not a documented platform rule.
- **Text amount:** as little as possible beyond the headline. Labels, not paragraphs.
- **Source line** at the bottom, in small but legible type (publisher, year, n). This is a credibility element, not decoration.
- **Branding:** a small, consistent name/logo position. Make it brand-independent by building it from the brand's own palette and type tokens, not a fixed style.
- **Portrait 4:5** uses the most feed height. AuthoredUp's single-image data favour portrait (2.83% vs 2.14% landscape), with the usual correlation caveat.\[5\]

| Type | What it needs to work |
|---|---|
| **Process** | ≤5 numbered steps, one verb per step, a visible direction (arrow/flow), an end state |
| **Comparison** | Two columns with identical criteria rows, a clear "winner" or trade-off statement in the headline |
| **Number with context** | One large number, plus a comparison baseline (vs. last year, vs. benchmark), the unit and the source; never a naked number |
| **Checklist** | 5–9 items, parallel phrasing, scannable checkboxes, a title that says *for whom/when* |
| **Matrix (2×2)** | Labelled axes with direction, short quadrant names, 1 example per quadrant |
| **Annotated example** | A real screenshot or artefact, 2–4 callouts with numbers that map to brief notes, cropped to the relevant part |
| **Quote** | Only if the speaker carries authority or the quote is surprising; name, role, date and source; avoid for your own statements (put those in the text) |

---

## 5. Document posts

**Dramaturgy (recommended structure; practitioner consensus, not experimentally validated):**

1. **Cover:** the hook. A specific promise or result, plus who it is for. AuthoredUp suggests creating a "knowledge gap" on slide 1.\[5\] The cover must work alone, because many viewers never swipe.
2. **Page 2: payoff or map.** Give the core answer or the agenda immediately. This rewards early leavers and creates trust.
3. **Body: repeated page types.** For example, a "step page" (number + headline + 1–3 lines) alternates with a "detail page" (example, data, screenshot). Bold pages carry one statement in large type; quieter pages carry the evidence. The repetition teaches the reader the pattern and speeds up scanning.
4. **Summary page:** all key points on one page. This is the page people screenshot and save.
5. **Closing page:** author/brand, the source list, and *one* soft next step (follow, comment with a question). Do not add a link-out that undermines the standalone goal.

**Parameters:**
- **Page count:** AuthoredUp recommends 6–8 substantive slides. Practitioner Richard van der Blom's carousel guide (Dec 2023, older) proposes about 12 slides with 25–50 words per slide.\[5\]\[54\] Neither is backed by completion data. Recommendation: 6–10 pages for most content; go longer only for a true reference document.
- **Text per page:** one idea per page; roughly 15–50 words. Headline plus up to three short lines is the safe default.
- **Swipe cues:** a subtle arrow or "→" on the cover and early pages, plus page numbers ("3/9") so readers can judge the remaining effort. Their effect is unproven; they are cheap and harmless.
- **Document title field:** write a descriptive, searchable title (it is required and shown with the post).\[2\]\[3\] Avoid "Final_v3.pdf".
- **Usefulness as a saved reference:** checklists, frameworks and summary pages are what people save; AuthoredUp's save data put documents at 2.6× their share of saved posts.\[5\]
- **Phone legibility:** 4:5 portrait pages, high contrast, large type (headline readable at feed size), no thin fonts, generous margins, no essential content near the edges. Pages must share one size; flatten the PDF; check embedded fonts after PowerPoint conversion.\[2\]\[20\]
- **Accessibility:** the downloadable PDF should be tagged, with a real text layer (not just images), a logical reading order and alt text for figures. LinkedIn's document viewer offers no alt-text field, so the post text must carry a summary (Section 6).

---

## 6. Division of labour between visual and post text

**Principle:** the visual holds *structure and detail*; the text holds *the why, the who and the so-what*. If a sentence appears in both, delete one.

| Model | Text does | Visual does | Best for |
|---|---|---|---|
| **Context + consequence** | Why this matters now; what changes for the reader | The framework/data | Analyses, frameworks |
| **Experience** | "Where I learned this", one concrete episode | The generalised lesson | Personal brands |
| **Opinion/position** | The author's stance and its limits | The neutral evidence | Thought leadership |
| **Counterexample** | Where the model fails | The model | Expert audiences who distrust neat frameworks |
| **Question** | One specific question for comments | The material to discuss | Community building |
| **Summary-first (accessibility model)** | A 2–4 line plain-text summary of the visual's key points, then context | Full detail | Default for documents |

**Example of the same content in three models** (constructed illustration):
- *Repetition (avoid):* text lists the 5 steps; the document shows the same 5 steps.
- *Complementary:* text says "We cut onboarding time by a third. The step that mattered was the one we almost skipped (#4). Full checklist in the document." The document shows the 5 steps with details.
- *Accessible complementary:* as above, plus a final line: "In short: 1) … 2) … 3) … 4) … 5) …". This gives screen-reader users and text-only readers the full skeleton.

**The accessibility tension resolved:** people who cannot see the image (screen-reader users, slow connections, signed-out viewers of multi-photo posts) only get alt text and post text. So:
- For **single images**, write alt text that states the *message and data*, not the appearance ("Bar chart: churn peaks in month 2 at 18%, vs 6% in month 1…"). Do not rely on LinkedIn's auto-generated alt text.\[15\]
- For **documents** (no alt field), include the summary line in the post text and make the PDF itself accessible.
- Rule: *the post must be understandable with the visual removed.* That is also the best test for whether the text adds value.

---

## 7. Series

**How a series differs from one long document:** a series spreads attention across time. Each part gets its own distribution chance, comments and dwell, and readers can enter at any part. A document concentrates everything in one post and one save. Use a series when the parts have independent value; use a document when the value comes from seeing the whole.

**Rules (practitioner reasoning; no controlled evidence found):**
- **Recognisability:** the same layout grid, cover structure and colour accent for every part. Use a fixed series name and a consistent position for "Part 3/6". This works with any brand style because only the *structure* repeats.
- **Naming and numbering:** a short series name and the number of parts if known ("3/6"); if open-ended, use "#3" instead.
- **Each part stands alone:** its own takeaway, one sentence of context ("This series covers …"), no "see part 1 to understand".
- **Order:** start with the most broadly useful part (it recruits followers), not necessarily the logical first chapter. End with a summary or overview part that links back by name, not by URL.
- **Spacing:** align with your normal cadence. Buffer's frequency data (2–5 posts per week performs better than weekly) suggest one part every 2–4 days.\[55\] Interleave other posts so the feed does not feel monotonous.

---

## 8. Hooks and credibility

**Hooks that work for experts without clickbait:**
- **The specific result:** "We tested 3 pricing pages for 6 weeks; the cheapest-looking one won."
- **The counter-intuitive claim with scope:** "For B2B SaaS under 50 customers, NPS is noise."
- **The concrete number with context:** "18% of churn happens in month 2 (n=1,240 accounts)."
- **The named tension:** "Sales wants more leads; finance wants fewer. Both are right."

Avoid curiosity gaps that withhold the point ("You won't believe…"), fake urgency, and inflated claims. Withholding conflicts with the standalone goal, because the reader should get the value immediately.

**Presenting sources and numbers:**
- Name the source in the text or on the image (publisher, year, sample size). Note vendor interest where relevant ("vendor data").
- Give comparison baselines and units; round sensibly; never present a correlation as a cause.
- Separate fact from opinion visibly: "Data: … / My take: …".

**What makes posts look generic or AI-generated:** the scale of the issue is reported by AI-detection vendors with commercial interest and unknown false-positive rates. Originality.ai estimated 54% of 8,795 long-form LinkedIn posts (Jan 2018–Oct 2024) were likely AI.\[56\] It put the figure at 53.7% in a January 2026 study of 3,368 posts from 99 influential profiles, and 81.2% of 5,000 posts in July 2026.\[57\]\[58\] Pangram Labs (9 July 2026; over 1 million posts on five platforms, 24 April–30 June 2026) found 41% of LinkedIn posts over 250 words and 30% of 50–250-word posts fully AI-generated, claiming a 0.01% false-positive rate. Treat these as direction, not fact. Typical tells (observed in practice, not formally validated):
- Generic openers ("In today's fast-paced world…"), rhetorical triads, and "It's not X, it's Y" constructions.
- One-sentence-per-line "broetry" with an emoji bullet on every line.
- No concrete names, numbers, dates, places or own failures.
- A closing question unrelated to the content ("What do you think?").
- Stock-style or obviously generated imagery with no information.

**How the assistant avoids it:** require at least one concrete specific per post (a number, an example, a named situation) from the user's input. Ask for the user's own experience or opinion if it is missing, instead of inventing it. Vary sentence length. Ban a list of stock phrases per language. Never fabricate data or anecdotes.

---

## 9. Cultural and language differences (German-speaking vs international B2B)

**Evidence base:** contrastive pragmatics research is solid but not social-media-specific; social-media-specific DACH evidence is mostly surveys and agency opinion.

- **Directness and content orientation.** Juliane House's contrastive research (e.g., "Communicative styles in English and German," *European Journal of English Studies*, 2006) finds German speakers tend toward directness, explicitness, content orientation and ad-hoc formulation. English speakers tend toward indirectness, addressee orientation and verbal routines.\[59\]\[60\] For posts this means German audiences tolerate (and often prefer) getting to the point, stating the claim plainly and giving more substantive detail. Anglophone audiences respond better to warmer framing and reader-addressing routines.
- **Self-presentation.** Agency commentary from the DACH market consistently describes skepticism toward loud "I-statement" success stories and lifestyle content without substance; expertise demonstrated through content works better than self-praise.\[61\]\[62\] This is plausible and consistent with House, but **it is practitioner opinion, not measured.** Several agency blogs cite a "Bitkom 2025" figure that 70% (or 84%) of German B2B decision-makers use LinkedIn daily; the Bitkom 2025 figure that can actually be traced (press release of 26 August 2025, survey of about 600 German companies with 20+ employees) says 80% of companies run a social media profile and 36% have a LinkedIn profile — company use, not daily use by decision-makers, so the "daily use" claim is **not verified**.
- **Du vs Sie.** An Appinio survey (April 2019, 4,533 Germans aged 16–54; Appinio blog "Markenkommunikation: Lieber duzen oder siezen?") found the majority prefer to be addressed with *Sie* by companies on LinkedIn and Xing; even among 16–24-year-olds only 41% of LinkedIn users and 36% of Xing users prefer *du*, and older respondents are more formal. This is dated; the assistant should make the form of address a brand setting and default to the brand's existing convention.
- **Density of information.** Consistent with content orientation: German-language B2B posts can carry more detail per page and more explicit sourcing. But German words and compounds are longer, so text lengths on visuals grow by an estimated 20–30% in translation (a typesetting rule of thumb, not verified for this report). The layout must leave room rather than shrinking fonts.
- **Emoji.** A peer-reviewed experiment (Glikson, Cheshin and van Kleef, *Social Psychological and Personality Science*, 2017, DOI 10.1177/1948550617720269; 549 participants from 29 countries) found that smileys in work-related emails do not increase perceived warmth and actually decrease perceived competence. It concerns email and first impressions, not LinkedIn, but it supports emoji restraint for expert audiences. Recommendation: none or very few functional emoji (e.g., as list markers) for DACH and expert audiences; more latitude for creator-style international audiences.
- **Platform relevance in DACH:** the long-running "Social Media in der B2B-Kommunikation" study (2024 edition, 780 companies from Germany, Austria and Switzerland) reports LinkedIn used by 94.9% of responding B2B companies.\[63\] It is a self-selected survey, but it confirms LinkedIn as the priority channel.

---

## 10. Checklists

### 10.1 Single-image post (ordered by importance)
1. One message; the headline states the conclusion.
2. Post makes sense with the image removed (text adds context/opinion/consequence; no duplication).
3. Every number has a unit, baseline and source line; no invented data.
4. Legible on a phone at feed size: large headline, high contrast, minimal text.
5. Portrait 4:5 (1080×1350) or square; nothing essential near edges.
6. Alt text written by hand, describing message and data (not left to auto-alt).
7. Hook in the first line of text is specific and non-clickbait.
8. At least one concrete specific from the author (example, experience, own take).
9. Branding small and consistent; no stock decoration.
10. Language/culture settings applied (du/Sie, emoji level, density); no stock AI phrases.
11. File under 5 MB, JPG/PNG; no link in the same post (image and link are exclusive).\[4\]\[11\]\[64\]

### 10.2 Document post (ordered by importance)
1. Content really needs sequence or layers; otherwise downgrade to a single image or text.
2. The cover works alone: specific promise + audience; readable at thumbnail size.
3. Page 2 delivers the core answer or map; a summary page exists near the end.
4. One idea per page; roughly 15–50 words; consistent repeated page types.
5. Post text includes a 2–4 line plain-language summary of the document (accessibility and text-only readers).
6. Sources on the pages where claims appear, plus a source page; vendor data labelled.
7. 6–10 pages unless it is a deliberate reference document; page numbers ("3/9").
8. Uniform page size (4:5 portrait), flattened PDF, fonts embedded, under 100 MB and 300 pages.\[2\]
9. Descriptive document title filled in.\[3\]
10. Proofread completely before posting (the file cannot be edited afterwards).\[3\]
11. Accessible PDF where possible (text layer, reading order, figure alt text), since members can download it.\[2\]
12. The closing page has one soft next step; no dependency on an external link.

---

## Example posts: verification status

**I could not verify five example posts to your standard, and could not verify any by loading the post itself.** LinkedIn blocks automated access to post pages. What can be stated:

1. **Hrabren Lindfors (@marketingharry), document post "Content creation is changing"** (about May 2025), linkedin.com/posts/marketingharry_content-creation-is-changing-activity-7329104788204220416-1JlR. AuthoredUp's article (which I did load) uses it as its document example and describes a slide-by-slide "learning journey" with skimmable points.\[5\] Page count and post text are unverified.
2. **Silja Engelstoft, single-image overview of LinkedIn features** (about May 2025), linkedin.com/posts/siljaengelstoft_linkedin-can-be-overwhelming-right-eliminate-activity-7327932885502455808-zc5x. AuthoredUp presents it as an image that "delivers immediate value in a single visual." A search snippet shows the opening "LinkedIn can be overwhelming, right? Eliminate overwhelm with a visual overview!"\[5\]\[65\] The image itself is unverified.
3. **McKinsey & Company, document post "5 engineering trends shaping tomorrow"** (about October 2025), linkedin.com/posts/mckinsey_5-engineering-trends-shaping-tomorrowpdf-activity-7382173259989110786-agO5. Search snippets only. Notably, its post text includes a link out, so it is not fully standalone.\[66\]
4. **Richard van der Blom, carousel "How to Create the Perfect Carousel Post on LinkedIn"** (December 2023, older), linkedin.com/posts/richardvanderblom_how-to-create-the-perfect-carousel-post-on-activity-7138425457561006080-VOAi. Snippets indicate it states its own rules (about 12 slides, 25–50 words per slide, vertical, max 3 colours).\[54\] Practitioner advice, unverified.

These should be opened manually before being used as reference examples. Pattern-wise, items 1–2 illustrate the "one idea per slide" document and the "single visual overview" image described in Sections 4–5.

---

## Caveats

- All format-performance data come from vendors with commercial interests, use different denominators (impressions vs reach, with or without clicks) and are observational. None proves that converting the same content into a document increases its reach.
- Official LinkedIn help pages are inconsistent (4:5 vs 2:3 maximum ratio).\[4\]\[11\] Several commonly cited specs (1080 px width, video limits, Instagram ratios, Facebook specs, Bluesky image count) were found only in third-party sources and are marked as such.
- There is no reliable evidence for optimal page counts, swipe cues, page numbers, emoji levels on LinkedIn, posting time, or completion rates of documents; recommendations in those areas are reasoned defaults.
- AI-content prevalence figures come from detector vendors with undisclosed error rates.
- Cultural findings come from contrastive linguistics (robust but general) and dated or self-selected surveys; individual brands and sectors vary more than national averages.
- Platform limits change frequently; the assistant should read limits from APIs (e.g., Mastodon's `/api/v2/instance`) where possible,\[67\] and re-verify official pages at least quarterly.

## Quellen

1. [LinkedIn post size guide for images, documents, video and link previews](https://linkedincontent.co/blog/linkedin-post-image-size)
2. [Upload and share documents on LinkedIn](https://www.linkedin.com/help/linkedin/answer/a518909)
3. [Document uploads on LinkedIn FAQ](https://www.linkedin.com/help/linkedin/answer/a523054)
4. [Share photos on LinkedIn](https://www.linkedin.com/help/linkedin/answer/a527229)
5. [Best Performing Content on LinkedIn in 2026: What the Data Says](https://authoredup.com/blog/best-performing-content-on-linkedin)
6. [LinkedIn Post Formats: Text, Carousels, Documents and Video](https://thatbrandthing.com/linkedin-carousel/)
7. [Average LinkedIn Engagement Rate 2026: Metrics & Benchmarks](https://meet-lea.com/en/blog/linkedin-engagement-metrics-benchmarks)
8. [LiRank: Industrial Large Scale Ranking Models at LinkedIn](https://arxiv.org/html/2402.06859v1)
9. [Post and share updates](https://www.linkedin.com/help/linkedin/answer/a528176)
10. [LinkedIn Image Sizes (2026): Every Spec, Sourced](https://traxy.ai/blog/linkedin-image-sizes)
11. [Share photos on LinkedIn](https://www.linkedin.com/help/learning/answer/a527229)
12. [Share photos or videos](https://www.linkedin.com/help/linkedin/answer/a527229/share-photos-or-videos?lang=en)
13. [Share articles or links](https://www.linkedin.com/help/linkedin/answer/a525301/sharing-articles-or-links?lang=en-us&intendedLocale=und)
14. [How to Post a PDF on LinkedIn (Desktop and Mobile, 2026)](https://www.exeedin.com/post/how-to-post-a-pdf-on-linkedin)
15. [Add alternative text to images for accessibility](https://www.linkedin.com/help/lms/answer/a519856)
16. [Alt Text Character Limits on Every Social Network](https://shaflex.com/blog/alt-text-on-social-media)
17. [Sharing Public Posts On and Off LinkedIn](https://www.linkedin.com/help/linkedin/answer/a523372/sharing-public-posts-on-and-off-linkedin?lang=en)
18. [Availability of your content off LinkedIn](https://www.linkedin.com/help/linkedin/answer/a529065)
19. [LinkedIn Image and Video Specs for Posts and Ads](https://hedgehox.com/specifications/linkedin-image-video-specs/)
20. [How to Post a Document on LinkedIn (PDF, PPT and DOCX)](https://www.commenti.in/blogs/how-to-post-a-document-on-linkedin)
21. [Instagram Carousel Size 2026: 1080 x 1350 or 1080 x 1440](https://www.socialfaktory.com/blog/instagram-carousel-size)
22. [Instagram Carousel Limit in 2026: 20 Slides, Video Length, Size, How to Post One, and What Our Audits Show](https://instapect.com/blog/instagram-carousel)
23. [Instagram Carousel Size: Dimensions, Ratios, Slide Limit · Postora](https://www.smartaiclouds.com/guides/instagram-carousel-size)
24. [Instagram's New Grid Layout: Size and Dimensions (2026)](https://www.kapwing.com/resources/instagrams-new-grid-layout-size-and-dimensions-2025/)
25. [Instagram post size 2026: image and video sizes](https://skedsocial.com/blog/best-instagram-image-and-video-size-recommendations)
26. [How Many Photos in an Instagram Carousel? Limits and Sizes](https://blog.recurpost.com/instagram-carousel-limits/)
27. [Instagram Post Size 2026: Feed, Story & Reel Dimensions](https://inmagic.ai/instagram-post-size/)
28. [Social Media Image Sizes in 2027: Guide for 9 Major Networks](https://buffer.com/resources/social-media-image-sizes/)
29. [Facebook Post Size 2027: Every Image and Video Dimension](https://madgicx.com/blog/facebook-post-size)
30. [Facebook Post Size 2026: 1080x1350, Plus the Right Size for Every Post Type](https://www.krumzi.com/blog/facebook-post-size)
31. [How to post photos or GIFs on X](https://help.x.com/en/using-x/posting-gifs-and-pictures)
32. [The Right X Image Size for Posts and Headers](https://adaptlypost.com/blog/x-image-size)
33. [Twitter Header Size 1500x500 and Other X Image Sizes](https://postnext.io/blog/twitter-image-size/)
34. [Threads Posts](https://developers.facebook.com/documentation/threads/posts.md)
35. [Threads limits in 2026: characters, carousels and scheduling](https://ignisapp.co/blog/threads-for-brands-limits-formats-and-scheduling)
36. [Threads Character Limit, Video Length & Carousel Size (2026)](https://www.postdaily.app/limits/threads)
37. [Bluesky Character Limit (300) and Every Media Limit in 2026](https://getskyscraper.com/blog/bluesky-character-limit-image-video-limits-2026)
38. [What is Bluesky's image size limit in 2026?](https://opentweet.io/answers/bluesky-image-size-limit)
39. [How Many Images Can You Post on Bluesky? (2026)](https://withsynapse.app/blog/how-many-images-can-you-post-on-bluesky)
40. [Instance - Mastodon documentation](https://docs.joinmastodon.org/entities/Instance/)
41. [V1::Instance - Mastodon documentation](https://docs.joinmastodon.org/entities/V1_Instance/)
42. [instance API methods - Mastodon documentation](https://docs.joinmastodon.org/methods/instance/)
43. [Social Media Post Sizes and Character Limits (2026 Guide)](https://postdovo.com/social-media-post-sizes-character-limits/)
44. [Best Content Format on Social Platforms in 2026: 45M+ Posts Analyzed](https://buffer.com/resources/data-best-content-format-social-media/)
45. [LinkedIn Post Formats Ranked by Data (2026)](https://taplio.com/blog/linkedin-post-formats)
46. [How Often Should You Post on LinkedIn in 2027? Data From 2 Million+ Posts](https://buffer.com/resources/how-often-to-post-on-linkedin/)
47. [How to Write a LinkedIn Post That Actually Gets Seen in 2027](https://nealschaffer.com/linkedin-post/)
48. [How to Create and Schedule LinkedIn Carousel Posts to Maximize Engagement + Reach](https://buffer.com/resources/linkedin-carousels/)
49. [Best LinkedIn post format: data from 40,000+ posts](https://myfeedin.co/best-linkedin-post-format)
50. [An Industrial-Scale Sequential Recommender for LinkedIn Feed Ranking](https://arxiv.org/pdf/2602.12354)
51. [LinkedIn Dwell Time: What It Is, and Why You Cannot See It](https://depost.ai/blog/linkedin-dwell-time)
52. [LinkedIn Organic Benchmarks 2026](https://www.socialinsider.io/social-media-benchmarks/linkedin)
53. [LinkedIn dwell time: the signal that's rising in 2026](https://linkhub.gg/en/blog/dwell-time-linkedin)
54. [Richard van der Blom on LinkedIn: How to Create the Perfect Carousel Post on LinkedIn™️](https://www.linkedin.com/posts/richardvanderblom_how-to-create-the-perfect-carousel-post-on-activity-7138425457561006080-VOAi)
55. [How LinkedIn’s Algorithm Works in 2027, According to the LinkedIn Team](https://buffer.com/resources/linkedin-algorithm/)
56. [AI LinkedIn Posts: Keep Your Voice, Boost Output](https://linkedinsider.blog/ai-linkedin-posts)
57. [Over half of LinkedIn posts are now likely AI, but authenticity still wins](https://ppc.land/over-half-of-linkedin-posts-are-now-likely-ai-but-authenticity-still-wins/)
58. [How Much of LinkedIn Is AI-Written? Reach and Trust Data (2026)](https://shrutikaushik.com/writing/linkedin-ai-written-posts-reach-trust-data-2026)
59. [Communicative styles in English and German](https://www.researchgate.net/publication/232928913_Communicative_styles_in_English_and_German)
60. [Translation Quality Assessment](https://parhamti.com/wp-content/uploads/2023/07/Translation-Quality-Assessment-%E2%80%93-Past-and-Present.pdf)
61. [LinkedIn Sichtbarkeit erhöhen im DACH-Raum: Das B2B-System, das 2026 wirklich funktioniert - BOOSTLi](https://www.boostli.ch/blog/linkedin-sichtbarkeit-erhoehen-dach-b2b-ki-strategie-2026)
62. [LinkedIn B2B 2026: Was im DACH-Raum funktioniert](https://gedankensturm.com/linkedin-b2b-2026/)
63. [Rekordnutzung von Social Media im B2B-Bereich](https://medienmanager.at/2024/10/rekordnutzung-von-social-media-im-b2b-bereich/)
64. [Tag a LinkedIn Page in your photo](https://www.linkedin.com/help/linkedin/answer/a594193?trk=hc-articlePage-sidebar)
65. [LinkedIn Content Made with AuthoredUp](https://authoredup.com/made-with-authoredup)
66. [5 engineering trends shaping tomorrow.pdf](https://www.linkedin.com/posts/mckinsey_5-engineering-trends-shaping-tomorrowpdf-activity-7382173259989110786-agO5)
67. [\[feat\] Adicionar provedor Mastodon (fediverso, OAuth por instância) · Issue #1154 · Ryan-Carloso/post-engineer · GitHub](https://github.com/Ryan-Carloso/post-engineer/issues/1154)
