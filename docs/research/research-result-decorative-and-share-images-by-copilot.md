Research Report: Decorative, Teaser and Share Images for AI-Assisted Publishing

Research reference date: 24 December 2026
Scope: Social-media images, Open Graph link previews, article headers, editorial image selection, AI-generated imagery, accessibility and rights management.
Intended application: A multilingual, brand-independent AI assistant that creates images primarily to attract attention, establish context and set expectations.

Executive summary

The central design principle is:

A teaser image should make the right audience want to engage with the content, without misleading them about what they will find.

That distinguishes teaser imagery from explanatory graphics. An explanatory graphic helps readers understand information. A teaser image helps readers recognize a topic, develop an expectation and decide whether to continue.

Seven conclusions should guide the assistant.

Images are not automatically better than text. Their contribution depends on relevance, visual quality, platform, audience and the outcome being measured. Recent experimental research supports a credibility advantage for certain visual formats, but not every format (Khawar et al., 2026).

Specificity matters more than visual spectacle. A modest photograph of an actual object, location or situation may communicate more effectively than a polished but generic illustration.

A headline is not mandatory on a share image. Platforms frequently display the page title separately. The image can instead contribute atmosphere, a distinctive motif, a complementary statement or a question.

Use 1200 × 630 pixels as the default Open Graph image. It closely matches the 1.91:1 format documented by Meta and LinkedIn. It is not a universal rendering guarantee, particularly for compact cards and messaging applications.

Treat composition and typography as separate generation stages. Generate the motif first, then position verified text using deterministic layout and typography tools. This is especially important for multilingual publishing.

AI-generated images require editorial judgment, not merely technical validation. Plausibility, factual implications, audience expectations, rights and provenance must all be checked.

The EU AI Act does not require every AI-generated illustration to carry a visible AI label. Article 50 distinguishes machine-readable marking obligations for providers from disclosure obligations for deployers, particularly concerning deepfakes. Its transparency provisions have applied since 2 August 2026.

Evidence classification

This report distinguishes:

Established: Supported by official specifications, legislation or relatively strong empirical evidence.
Supported but conditional: Evidence exists, but effects vary by context.
Practitioner recommendation: A defensible production rule, not a scientifically established optimum.
Uncertain: Reliable evidence or authoritative platform specifications are insufficient.

Platform documentation is distinguished from third-party descriptions of observed behavior. Publication dates are given where identifiable; undated specifications are marked accordingly. Official sources were accessed on 24 December 2026.

1. Roles and Effect
   1.1 Four different jobs for images
   Image type Primary job Typical content Success criterion
   Decorative image Establish atmosphere, identity or emotional context Photograph, illustration, visual texture Attention and appropriate impression
   Teaser/share image Establish expectations and motivate further reading Central motif, headline or intriguing statement Qualified clicks and accurate expectations
   Explanatory graphic Communicate information Diagram, chart, process, comparison Comprehension and retention
   Evidence image Document or substantiate something Screenshot, original photograph, artifact Authenticity and evidentiary value

These functions overlap, but they should not be confused.

For example, an article about the challenges of validating AI-generated code could use:

Decorative: A visually striking close-up of a software testing workstation.
Teaser: A partially obscured test result accompanied by the question, “Who checks the code?”
Explanatory: A diagram showing generation, review, testing and approval.
Evidence: An authentic screenshot demonstrating a specific testing failure.

The teaser does not need to explain the validation workflow. It needs to introduce the problem accurately.

1.2 Attention and engagement

Images can influence attention through several mechanisms:

Visual salience: contrast, color, size and recognizable objects.
Semantic relevance: rapid recognition of a subject.
Social relevance: people, situations and recognizable experiences.
Novelty: unexpected but understandable visual relationships.
Processing fluency: ease of interpreting what is shown.

However, attention is not equivalent to engagement, and engagement is not equivalent to a qualified click.

A visually spectacular image might increase initial attention while attracting readers who are disappointed by the article.

For an AI image assistant, this means optimizing for attention plus expectation accuracy, rather than attention alone.

Recent empirical evidence

Dang and colleagues (2026) analyzed 34,610 organic brand posts on Facebook and Instagram, combining computer vision, natural-language processing and causal-forest modeling.

Their findings included:

Posts emphasizing text overlays more heavily tended to receive fewer likes and comments.
Text-oriented compositions performed better when their text was centered, informative, positively framed and congruent with the image.
Less visually crowded images improved the conditions under which text overlays worked.

The study was published in Journal of Marketing Research in February 2026.

Importantly, this is observational research with sophisticated statistical modeling, not a randomized experiment establishing universal causal effects.

Implication: The assistant should not automatically place a large headline over every image. Text density should depend on the image's purpose and composition.

1.3 Credibility

Khawar and colleagues (2026) conducted a preregistered experiment involving 1,200 US participants.

They compared text-only posts with posts containing photographs, infographics and data visualizations.

Their findings:

Photographs and infographics generally improved perceived credibility relative to text-only posts.
Data visualizations did not show the same general credibility advantage.
Greater aesthetic appeal improved credibility perceptions.
Production quality alone did not significantly improve credibility across formats.
Processing fluency partly explained the aesthetic effect.

The manuscript was revised on 23 June 2026 and is available as an arXiv preprint. Its findings should not be represented as independently replicated or necessarily peer-reviewed journal evidence.

This supports a useful distinction:

An image can make a message seem credible without making the message more accurate.

The assistant must therefore avoid treating apparent credibility as proof of factual reliability.

1.4 Recall

Images may support memory when they provide distinctive, relevant cues.

The classic picture-superiority effect offers a theoretical basis for expecting some images to be remembered more readily than words.

But this does not establish that adding a decorative image to a social post improves recall of its central message.

Three outcomes must be separated:

Remembering the image.
Remembering the brand or article.
Remembering the actual claim or information.

A memorable image can fail at the second and third tasks.

Recommendation: Prefer imagery with a strong semantic relationship to the article. Evaluate message recall separately from visual recall.

1.5 Generic stock photographs

Generic stock photography has several potential weaknesses:

Repeated use across unrelated brands.
Weak connection to the specific article.
Staged or implausible situations.
Unintended signals about authenticity.
Low distinctiveness.
Cultural assumptions embedded in the scene.

However, “stock photographs always reduce engagement” is not an established scientific rule.

The University of Florida's research publication Choosing the Right Visual for Social Media: Comparing the Engagement of Stock Photos Versus Natural Photos specifically examines the stock-versus-natural-photography question in an agricultural and extension-communication context. Its context-specific findings should not be generalized automatically to every industry.

Practical recommendation

Prefer, in order:

Authentic, relevant photography.
Specific editorial illustration.
Carefully selected, contextually accurate stock photography.
Abstract imagery that genuinely supports the subject.
Generic stock photography only when better options are unavailable.

This is an editorial priority order, not a proven universal performance ranking.

1.6 Compared with no image

Text-only posts have real advantages:

The message can be understood immediately.
There is no visual interpretation burden.
They may feel more personal and spontaneous.
They avoid misleading decorative cues.
They require fewer production resources.

Use text only when the writing itself is the strongest attention device.

For example:

We spent six months automating a process that nobody needed.

That statement may be stronger without a generic photograph of an office meeting.

Decision rule: Add an image only if it contributes something the text does not already provide.

2. Share Images: Technical Facts
   2.1 Open Graph and X Cards

Open Graph (OG) is the principal metadata vocabulary for describing how web pages should appear when shared.

The Open Graph protocol defines four core properties:

og:title
og:type
og:image
og:url

It also supports image dimensions, MIME types, descriptions and alternative text.

For an article, the recommended implementation is:

<meta property="og:type" content="article">
<meta property="og:title"
      content="Who Tests AI-Generated Code?">
<meta property="og:description"
      content="Why automated code generation
      changes software verification.">
<meta property="og:url"
      content="https://example.com/articles/ai-testing">

<meta property="og:image"
      content="https://example.com/images/ai-testing-og.jpg">
<meta property="og:image:type"
      content="image/jpeg">
<meta property="og:image:width"
      content="1200">
<meta property="og:image:height"
      content="630">
<meta property="og:image:alt"
      content="A software test result on a monitor,
      with the headline Who Tests AI-Generated Code?">

<meta name="twitter:card"
      content="summary_large_image">
<meta name="twitter:image"
      content="https://example.com/images/ai-testing-og.jpg">
<meta name="twitter:image:alt"
      content="A software test result on a monitor,
      with the headline Who Tests AI-Generated Code?">

The example URLs are illustrative.

For production:

Use absolute HTTPS image URLs.
Return a valid image response without authentication.
Include dimensions matching the actual file.
Supply metadata in the initial HTML response.
Avoid contradictory or duplicated metadata.
Make the image available to crawlers.
Use a new image URL when replacing artwork.
Test the published page, not merely the image file.

The last two requirements are particularly important because social platforms cache fetched images and metadata.

2.2 Recommended dimensions and formats
General-purpose export
Property Recommendation Status
Dimensions 1200 × 630 px Strong cross-platform default
Aspect ratio Approximately 1.91:1 Officially supported by Meta and LinkedIn
Color space sRGB Production recommendation
Photograph format JPEG Production recommendation
Typography-heavy artwork PNG Production recommendation
WebP Optional alternative Verify destination support
Target file size Under 1 MB when practical Performance target, not universal requirement
Preferred headline area Central region Defensive design recommendation

Meta officially recommends at least 1200 × 630 pixels for high-resolution displays, while LinkedIn documents 1200 × 627 pixels for its sharing module.

The difference is negligible for ordinary editorial designs.

Format decisions

JPEG

Best for photographs and complex imagery.

Advantages:

Usually smaller files for photographic content.
Broad compatibility.
Predictable rendering.

Disadvantages:

Compression artifacts around fine text.
No transparency.

PNG

Best for graphics with large typography, flat colors or sharp edges.

Advantages:

Lossless compression.
Crisp typography.
Transparency support.

Disadvantages:

Potentially much larger files.

WebP

Useful for optimized image delivery, but should not be assumed universally supported by every preview crawler.

SVG

Avoid as the sole og:image asset. Raster exports are more interoperable.

Animated GIF

Do not rely on animation being preserved in link previews.

Important distinction

An image's permitted file size is not necessarily its recommended file size.

A platform accepting an 8 MB image does not mean an 8 MB image is desirable.

2.3 Platform-by-platform behavior

The following table separates documented behavior from practical observations.

Evidence notation:

Official: Directly supported by platform documentation.
Partial: Some relevant behavior is documented, but not a complete rendering specification.
Third-party: Based on independent descriptions, not an authoritative platform guarantee.
Unverified: No sufficiently reliable fixed rule was established.
Platform Image handling Cropping and layout Small-preview conditions Cache behavior Evidence
Facebook Reads og:image; recommends 1200 × 630 Approximately 1.91:1 avoids cropping Below 600 × 315, smaller image; minimum 200 × 200 URL-based image caching; Sharing Debugger supports refresh Official
LinkedIn Reads OG metadata; 1200 × 627 documented Approximately 1.91:1; other ratios may crop Images narrower than 401 px display as thumbnails Post Inspector supports inspection and refresh workflows Official
X Uses Twitter Card metadata and OG fallbacks Large summary card uses a wide image, approximately 2:1 summary produces compact thumbnail; summary_large_image requests large format Cached cards; exact invalidation behavior varies Official card specification referenced through third-party summaries; details require live verification
WhatsApp Uses link metadata and preview imagery Client-dependent; no reliable universal crop specification established May show compact preview when metadata, image quality or fetch conditions are unsuitable Cached previews; exact lifetime not established Third-party/partially verified
Slack Reads oEmbed, Twitter Card and OG metadata Unfurl layout depends on client and content Compact rendering is context-dependent Link-expansion responses cached approximately 30 minutes Official
Microsoft Teams Supports rich link unfurling, including schema.org metadata and app-provided cards Adaptive Card and client-dependent presentation Preview size depends on available metadata and card type App link-unfurling results cached for 30 minutes Official
Discord Can display rich link embeds Client-dependent embed layout Depends on metadata and embedding conditions Cache behavior not sufficiently established here Unverified for exact cropping and TTL
iMessage Supports OG images and titles Image size and presentation vary by device and context May use site icon when no suitable preview image exists LinkPresentation supports locally cached metadata Official
Bluesky External links use explicit external-embed records Client-dependent thumbnail presentation Without an external embed, a URL need not produce an image card Thumbnail may be stored with the post's embed Protocol behavior supported by third-party implementation guidance
Mastodon Preview cards use Open Graph metadata Depends on instance and client A link card may contain no image Instance-dependent Official

Critical limitation: No single fixed crop rectangle, cache lifetime or large-preview threshold is authoritatively established across all ten platforms and all their clients. Exact behavior should therefore be treated as a testable deployment property, not a universal specification.

Facebook

Meta documents:

Minimum image dimensions: 200 × 200 px.
Minimum for a larger link preview: 600 × 315 px.
Recommended: 1200 × 630 px.
Maximum file size: 8 MB.
Preferred ratio: approximately 1.91:1.

Meta also explains that adding og:image:width and og:image:height can help the image render on the first share.

Its crawler caches images by URL. Replacing a file without changing its URL may leave an old image in circulation.

LinkedIn

LinkedIn's official sharing guidance specifies:

Maximum file size: 5 MB.
Sharing-module dimensions: 1200 × 627 px.
Recommended aspect ratio: 1.91:1.
Images less than 401 px wide display as thumbnails.

The platform also warns that square and vertical images can be cropped in certain sharing contexts.

These requirements concern link sharing, not every kind of image uploaded to LinkedIn.

X

Two card types matter most:

summary: Compact card with square thumbnail.
summary_large_image: Larger landscape image.

A commonly documented large-card minimum is 300 × 157 px, with a 5 MB file limit and an approximately 2:1 display ratio.

These figures are repeated in November 2026 third-party documentation. They should be checked against X's official https://docs.x.com/resources/fundamentals/cards/overview/markup before being enforced as immutable validation rules.

Practical recommendation: Use summary_large_image for editorial articles unless a compact card is deliberately preferred.

WhatsApp

WhatsApp is especially important because the preview can be relatively small and may appear in different message contexts.

A 1200 × 630 image is a sensible starting point, but do not assume that a headline will remain readable.

Third-party guides sometimes claim specific WhatsApp limits, including a 600 KB target. These should not be treated as universally verified official requirements.

The assistant should produce a visually meaningful image even when all text becomes unreadable.

Slack

Slack's official crawler documentation states that its link-expansion robot reads:

oEmbed metadata.
Twitter Card metadata.
Open Graph metadata.

Slack caches link-expansion responses globally for approximately 30 minutes. Its image proxy also fetches and caches images.

This does not establish a universal 30-minute lifetime for every cached image or rendered preview.

Microsoft Teams

Teams supports link unfurling into cards containing information such as images, titles and descriptions.

Its documented mechanisms include:

Schema.org metadata.
Adaptive Cards.
App-specific link unfurling.
Default URL previews.

Microsoft documents a 30-minute cache for app link-unfurling results. That should not be generalized to every ordinary URL preview.

For business publishing, include both conventional OG metadata and appropriate schema.org Article metadata.

Discord

Discord previews are commonly described as rich embeds, but a fixed, officially verified crop specification for arbitrary external web links was not established in the reviewed material.

Avoid making assumptions about:

Exact crop positions.
Guaranteed image dimensions.
Cache expiration.
Automatic cache refresh.

Recommendation: Test actual Discord previews before major campaigns.

iMessage

Apple's official guidance is unusually relevant to the question of image typography.

Apple recommends:

Supplying OG images.
Providing a high-resolution site icon.
Using concise metadata titles.
Avoiding text inside preview images.

Apple explicitly notes that preview images may appear at different sizes, making embedded text unreadable.

This is strong support for keeping the motif independently understandable.

Bluesky

Bluesky differs from conventional server-generated link previews.

External link cards are represented by explicit embed records associated with posts.

Third-party implementation documentation explains that a URL alone does not guarantee an external-preview card if the embed record is missing.

For the assistant, this means metadata generation and post composition must be treated as separate operations.

Mastodon

Mastodon's official API documents PreviewCard entities generated using Open Graph metadata.

Cards can contain:

URL.
Title.
Description.
Image.
Width and height.
Provider information.

The API also allows a link preview with no image.

Because Mastodon is federated, a single global cache or rendering rule would be misleading.

2.4 Safe zones

There is no guaranteed universal safe zone that preserves all meaningful content across every large and compact preview.

This is particularly important when a landscape image becomes a square thumbnail.

Consider a 1200 × 630 image.

A centered square crop retains only approximately 630 pixels of its original 1200-pixel width.

Consequently, text positioned near the left or right edge may disappear entirely.

Recommended defensive zones

For a 1200 × 630 master:

Element Suggested placement
Primary motif Central 50–60% of width
Essential text Inside approximately 10% margins
Secondary text Avoid outer 15%
Logo Inside protected margin, but not necessarily central
Critical faces or objects Avoid crop boundaries
Decorative elements May extend to edges

These percentages are practitioner heuristics, not official platform specifications.

For a genuinely compact square preview, create a dedicated square variant.

Do not try to force a long headline into a universal crop-safe region.

2.5 Caching and validation

The assistant should generate unique image URLs, for example:

/images/article-123/og-v3.jpg

A reliable publishing workflow is:

Generate image.
Validate dimensions and file type.
Upload image.
Confirm the URL is publicly accessible.
Publish HTML metadata.
Check crawler-visible source.
Inspect platform previews.
Refresh caches where supported.
Publish social posts.
Retain the old image URL where existing shares may reference it.

Recommended tools include:

https://developers.facebook.com/tools/debug/
LinkedIn Post Inspector
https://docs.x.com/resources/fundamentals/cards/overview/markup

Implementation principle: Technical validity is necessary but not sufficient. A valid OG image may still be badly cropped, unreadable or misleading.

3. Share Images: Content
   3.1 Should the headline appear on the image?

There is no universal answer.

Three strategies are useful.

Strategy A: Image without headline

The image contains only the motif.

Best when:

The platform reliably displays the article title.
The motif is strong.
The image will appear in compact previews.
The subject is visually recognizable.
The brand prefers editorial restraint.

Advantages:

Less duplication.
Better adaptability.
Stronger visual focus.
Easier localization.

Disadvantage:

The image may be ambiguous when viewed independently.
Strategy B: Repeat the article headline

Best when:

The image may circulate separately from the link.
The headline is short.
The content is a campaign announcement.
Brand consistency requires a recognizable title card.

Advantages:

Self-contained communication.
Consistent meaning across contexts.

Disadvantages:

Repetition with metadata.
More crowded composition.
Localization complexity.
Poor performance at very small sizes.
Strategy C: Complement the article title

Often the most interesting editorial option.

Example:

Article title:
“Five Challenges in Validating AI-Generated Code”

On-image statement:
“Generated ≠ Verified”

Or:

“Who checks the machine?”

The image contributes a second layer rather than repeating the first.

Recommendation: Make complementary text the default option when a headline is useful, but allow the assistant to choose no text.

3.2 Statements versus questions

Questions can create curiosity.

Statements can communicate a distinctive position.

Neither is universally superior.

Effective question

Who is responsible when AI-generated code fails?

It introduces a concrete problem.

Weak question

Are you ready for the future?

It is vague and overused.

Effective statement

Faster code. More verification.

It creates a tension directly related to the article.

Weak statement

Innovation changes everything.

It offers little specific information.

Decision rule

Use a question when the article genuinely investigates an uncertainty.

Use a statement when the article advances a clear argument or finding.

Avoid questions whose answers are obvious or whose implications are exaggerated.

3.3 Headline length

For a 1200 × 630 share image, a useful starting range is:

2–6 words: Preferred.
7–10 words: Possible with careful composition.
More than 10 words: Usually requires substantial typographic compromise.

These are editorial heuristics, not experimentally established thresholds.

Character counts are less transferable across languages than rendered text width.

For example:

German compounds can produce unusually long words.
Japanese may communicate meaning in fewer characters.
Arabic requires appropriate shaping and bidirectional layout.
Finnish and Dutch can produce long lexical units.
Chinese line breaking follows different conventions from English.

Implementation: Measure the actual rendered text, not merely its character count.

3.4 Typography and hierarchy

A useful hierarchy is:

Central visual motif or main headline.
Supporting statement, if necessary.
Brand identifier.
Optional category label.

Avoid giving every element equal visual prominence.

Suggested type sizes

For a 1200 × 630 export:

Element Starting range
Main headline 60–110 px
Supporting line 30–50 px
Category label 22–36 px
Logo text Depends on actual mark

These are design starting points, not universal accessibility requirements.

A short headline may justify much larger type.

The correct test is legibility at actual rendered size.

3.5 Logo and brand identification

A logo is useful when:

The image may circulate independently.
The publisher is not obvious from the surrounding interface.
Brand recognition is an explicit goal.
The artwork is part of a recurring editorial series.

A logo may be unnecessary when:

The platform already prominently identifies the publisher.
The image is small.
The logo competes with the motif.
The publisher favors a minimal editorial treatment.

Recommendation: Include branding as a configurable layer, not a mandatory element.

3.6 Category labels

Category labels can help readers recognize recurring editorial content.

Examples:

Research
Opinion
Case Study
Interview
Product Update

They are particularly useful when a brand publishes several content types.

However, a category label should not become a decorative badge without informational value.

3.7 Author names

Author names belong on the image only when authorship itself helps establish relevance.

Examples:

An interview with a recognized expert.
A named opinion column.
A recurring personal essay series.
A report where the researcher's identity is central.

For ordinary company articles, author names usually belong in metadata or article content.

3.8 Button-like elements

Avoid decorative buttons such as:

READ MORE
CLICK HERE
LEARN MORE

unless they are part of a deliberately designed advertising format.

A simulated button inside a static OG image is not independently interactive.

It can also mislead users about where they can click.

There is no strong general evidence that button-like elements improve organic link-preview click-through rates.

3.9 Thumbnail-size test

Every share image should pass three tests.

At approximately 600 px wide:

Is the composition clear?
Is the headline readable?
Is the motif recognizable?

At approximately 300 px wide:

Is the main idea still apparent?
Does the image remain visually distinctive?

At approximately 150 px wide:

Can the viewer identify the principal subject?
Does the image still work without reading its text?

If the final test fails, consider a simpler motif or a dedicated compact variant.

4. Finding the Motif
   4.1 The editorial problem

The assistant should not simply turn the article's most frequent nouns into an image.

A text about software reliability might mention:

Software.
Testing.
Quality.
AI.
Automation.
Risk.

These are topics, not necessarily compelling visual motifs.

The actual editorial challenge is to identify what makes this particular article different from other articles about the same topic.

4.2 Six motif-generation approaches

1. Concrete scene

Find an observable situation described or implied by the article.

Example:

Article: “Why automated testing misses integration failures.”

Motif: A workstation showing two apparently successful systems with a visible mismatch at their connection.

Best for:

Case studies.
Practical articles.
Human-centered reporting. 2. Object

Choose a tangible object associated with the central issue.

Example:

Article: “The hidden cost of maintaining legacy software.”

Motif: A heavily repaired industrial control panel.

Best for:

Technical subjects.
Product stories.
Operational problems. 3. Metaphor

Represent an abstract relationship through a recognizable physical analogy.

Example:

Article: “Why adding more AI agents can increase coordination problems.”

Motif: Several mechanical arms attempting to move one object in conflicting directions.

Best for:

Abstract concepts.
Opinion pieces.
Strategic arguments.

Risk:

Overused metaphors.
Misleading simplification.
Cultural ambiguity. 4. Person

Show a person whose action or situation reflects the article.

Example:

Article: “How software testers adapt to AI-generated code.”

Motif: A professional reviewing a complex test result.

Best for:

Career topics.
Interviews.
Workplace stories.

Risk:

Generic corporate photography.
Inauthentic representation.
Implied endorsement. 5. Distinctive detail

Use one small, meaningful element from the article.

Example:

Article: “A single configuration error caused a deployment failure.”

Motif: A close-up of a configuration interface with one highlighted setting.

Best for:

Investigations.
Technical incidents.
Detailed reporting. 6. Data point

Turn a verified numerical finding into a visual motif.

Example:

Article: “One-third of failed tests originated in the same integration.”

Motif: Three physical components, one visibly defective.

The number must come from the article or a verified source.

Do not generate decorative statistics.

4.3 A systematic editorial method

The assistant should perform the following analysis before generating imagery.

Step 1: Extract the editorial proposition

Summarize the article in one sentence:

This article argues that X matters because Y, especially when Z.

Step 2: Identify the tension

Common tensions include:

Speed versus reliability.
Innovation versus regulation.
Convenience versus control.
Growth versus sustainability.
Automation versus accountability.
Simplicity versus complexity.
Step 3: Extract concrete anchors

Identify:

Objects.
Locations.
Actions.
Materials.
Tools.
People.
Distinctive details.
Verified numbers.
Step 4: Generate competing motifs

Produce at least three candidates:

Literal.
Conceptual.
Unexpected but relevant.
Step 5: Score candidates
Criterion Suggested weight
Relevance to article 30%
Specificity 20%
Recognizability at thumbnail size 20%
Distinctiveness 15%
Adaptability across formats 10%
Production feasibility 5%

This weighting is a proposed engineering heuristic, not a validated scientific model.

Step 6: Check factual implications

Ask:

Does the image imply an event actually occurred?
Does it depict a real person?
Could it be mistaken for documentary evidence?
Does the visual metaphor distort the article's conclusion?
Step 7: Select and document the motif

Store a short rationale.

Example:

Selected motif: an inspection instrument examining generated code. It communicates verification rather than generation, which is the article's central distinction.

4.4 Avoiding clichés

Commonly overused motifs include:

Handshakes for partnerships.
Light bulbs for ideas.
Puzzle pieces for integration.
Chess pieces for strategy.
Rockets for growth.
Robots shaking hands with people for AI collaboration.
Glowing brains for artificial intelligence.
Padlocks for cybersecurity.
Floating binary digits for software.
Businesspeople pointing at transparent screens.

These are not prohibited.

They are simply low-specificity defaults.

Better alternative

Instead of:

A robot shaking hands with a human.

Use:

A software engineer examining two conflicting test results on a physical workstation, with the unresolved discrepancy as the focal point.

The second image contains a specific editorial proposition.

4.5 Variation across a series

Repeated visual structure can strengthen brand recognition, but repeated motifs can make a feed monotonous.

Track variation across:

Subject.
Camera distance.
Perspective.
Setting.
Object category.
Human presence.
Color distribution.
Composition.
Metaphorical versus literal treatment.
Recommended system

Maintain a motif history for each brand.

For each new article, compare the proposed image with the previous 10–20 published images.

Flag:

Repeated subject matter.
Near-identical compositions.
Excessive reliance on people.
Repeated symbolic objects.
Similar dominant colors.
Repeated AI-generation artifacts.

This is a production recommendation rather than a scientifically established optimal history length.

5. Composition with Text
   5.1 Generate the image and typography separately

For a multilingual AI assistant, this is one of the most important architectural decisions.

Recommended pipeline:

Generate or select the central motif.
Establish a composition suitable for the intended format.
Reserve space for typography.
Render the image without embedded text.
Add verified text using a layout engine.
Add branding.
Export platform variants.
Validate readability and cropping.

This avoids common generative-image problems involving spelling, typography and localization.

5.2 Negative space

Negative space is not necessarily empty white space.

It can be:

An out-of-focus background.
A uniform wall.
Sky.
Shadow.
A quiet area of an illustration.
A low-detail region of a photograph.

The important characteristic is low visual competition.

Prompting principle

Instead of:

Create a dramatic image about cybersecurity.

Use:

Editorial photograph illustrating software security review. A single workstation with a visible inspection interface occupies the right half of the composition. The left half contains a visually quiet, softly illuminated wall suitable for a large headline. Realistic materials, coherent perspective, no embedded text.

For image generation, the text-free region should be deliberately composed rather than added as an afterthought.

5.3 Contrast methods
Natural contrast

Place text over an inherently uniform area.

Best when:

The photograph already provides sufficient separation.
Gradient overlay

Apply a controlled dark or light gradient behind the text.

Best when:

The underlying photograph has moderate variation.
The image should remain visually integrated.

Risk:

Excessive darkening can flatten the image.
Solid panel

Place text inside a clearly defined area.

Best when:

Reliability and readability matter more than photographic integration.
Multiple languages must fit.
Translucent panel

Use a partially transparent background.

Best when:

Some photographic continuity is desirable.

Risk:

Unpredictable contrast against detailed imagery.
Split composition

Place text and image in separate regions.

Best when:

Long headlines are unavoidable.
The brand uses a systematic editorial design.
Localization must be predictable.
5.4 Contrast requirements

WCAG 2.2 provides useful accessibility reference values:

4.5:1 contrast for normal text.
3:1 for large text.

These values are designed for text contrast, not as a guarantee that rasterized text inside social images will be accessible in every context.

A rasterized headline may become unreadable after downscaling even if its original contrast is excellent.

Recommendation: Apply WCAG contrast principles, then conduct actual-size visual testing.

5.5 Focal point

Every teaser image should have a dominant focal point.

Possible focal points:

A face.
An object.
A gesture.
A distinctive detail.
A typographic statement.

Avoid equally strong competing focal points.

If both the headline and the motif are visually dominant, their relationship must be intentional.

5.6 Cropping people

When cropping people:

Avoid cutting through faces.
Preserve the meaningful action.
Keep important hands or objects when they explain the scene.
Avoid awkward cuts at joints where possible.
Do not crop away contextual details that change the apparent meaning.
Do not reposition people in ways that imply false interactions.

These are editorial conventions, not absolute composition laws.

A deliberate close crop can be highly effective.

5.7 Adapting one motif to five aspect ratios

The assistant should treat aspect-ratio adaptation as recomposition, not simple resizing.

Ratio Typical use Composition strategy
1.91:1 OG/share image Wide composition, strong horizontal hierarchy
16:9 Article header, video-adjacent formats Landscape composition with more vertical room
1:1 Social feed Central motif, compact hierarchy
4:5 Portrait social feed Vertical arrangement, larger subject
9:16 Stories and vertical formats Tall composition with protected interface areas
Recommended master strategy

Create a high-resolution source composition with:

Separately identifiable subject.
Extendable background.
Editable text layers.
Editable logo layers.
Focal-point coordinates.
Optional background extension.

Then generate each format.

Example

Motif: A person inspecting a technical device.

1.91:1:
Person on right, headline on left.

16:9:
Similar composition with additional vertical context.

1:1:
Person centered, headline above or below.

4:5:
Closer portrait crop, headline in upper region.

9:16:
Subject in middle region, with interface-safe space above and below.

For vertical stories, avoid placing essential content near areas commonly occupied by application controls.

Exact safe zones should be maintained as platform-specific configuration rather than universal constants.

5.8 Multilingual typography

The assistant must support:

Unicode.
Appropriate font coverage.
Right-to-left scripts.
Correct shaping.
Language-specific line breaking.
Non-Latin punctuation.
Hyphenation where appropriate.
Font fallback.
Brand-specific typography constraints.

For Arabic, Hebrew and other right-to-left languages, the assistant must not merely reverse the characters.

For CJK languages, line breaking and punctuation placement require script-aware layout.

Recommended validation

For every localized image:

Check translation accuracy.
Verify the intended headline meaning.
Confirm font support.
Render the actual text.
Detect clipping.
Check line breaks.
Inspect visual hierarchy.
Test at thumbnail size.

Do not assume that a translated headline will fit because the original did.

6. Decorative Images in Social Posts
   6.1 When a decorative image helps

Decorative imagery is most useful when it contributes one or more of the following:

Immediate recognition of the topic.
Emotional context.
A distinctive visual identity.
A sense of place.
Human relevance.
A memorable visual association.
A clear connection to an article or campaign.

Examples:

Company anniversary:
An authentic photograph of the team or workplace.

Product launch:
A recognizable product detail.

Industry commentary:
A specific scene representing the problem.

Event announcement:
An image of the actual venue, speaker or relevant subject.

6.2 When text-only is better

Choose text-only when:

The opening sentence is already compelling.
The message is personal.
The image would add no new information.
Authenticity is more important than visual polish.
The available imagery is generic.
The post is short and conversational.

Example:

The most useful question in our retrospective was also the most uncomfortable: Which tests are we maintaining only because nobody wants to delete them?

A decorative image might weaken this by making the post feel more promotional.

6.3 When an explanatory graphic is better

Choose an explanatory graphic when readers need to:

Compare alternatives.
Understand a process.
Interpret data.
Follow a sequence.
See relationships.
Learn a procedure.

Example:

A post explaining the difference between unit, integration and system testing is better served by a clear diagram than a decorative photograph of a laptop.

6.4 Personal profiles versus company pages
Personal profiles

Often benefit from:

Authentic photography.
Specific personal experiences.
Minimal branding.
Less formal compositions.
Images showing actual work or context.

Potential weakness of highly polished imagery:

It may make an otherwise personal message feel like corporate marketing.

Company pages

Often benefit from:

Consistent visual identity.
Recognizable editorial systems.
Product or service context.
Campaign consistency.
Reusable templates.

Potential weakness:

Excessive uniformity can make individual posts difficult to distinguish.

Evidence limitation

There is no reliable universal rule proving that personal profiles should use unpolished photography while company pages should use highly designed imagery.

These are audience and communication hypotheses that should be tested.

6.5 Recommended decision framework
Situation Preferred format
Personal reflection Text-only or authentic photograph
Strong opinion Text-only or conceptual teaser
Product announcement Product image or designed announcement
Research finding Data graphic if the number is central
Article promotion Teaser/share image
Process explanation Diagram
Event recap Authentic event photograph
Abstract thought leadership Specific editorial illustration
Recruitment story Authentic workplace imagery
Short conversational update Often text-only
6.6 Measurement

Do not optimize solely for likes.

Measure:

Impressions.
Reach.
Click-through rate.
Qualified visits.
Engagement rate.
Saves.
Shares.
Time on article.
Conversion.
Brand recall, where measurable.

For share images, qualified click-through rate is especially important.

A misleading teaser can increase clicks while reducing reader satisfaction.

Experimental design

For an article campaign, test:

A: No image.
B: Motif without headline.
C: Motif with complementary statement.
D: Motif with repeated article headline.

Use comparable audiences and distribution conditions.

Where possible, randomize exposure. If randomization is unavailable, treat observational comparisons cautiously because platform algorithms, timing and audience differences can confound results.

7. AI-Generated Images
   7.1 Prompting for consistency

The assistant should separate prompt information into four layers.

Layer 1: Editorial content

What the image represents.

Example:

A software engineer reviewing a failed automated test.

Layer 2: Visual interpretation

How the concept should be represented.

Example:

Focus on the discrepancy between expected and actual results.

Layer 3: Brand style

Brand-specific parameters supplied externally:

Color palette.
Photography or illustration.
Lighting.
Texture.
Visual complexity.
Preferred perspective.
Subject treatment.
Typography system.
Layer 4: Technical constraints
Aspect ratio.
Output dimensions.
Text-free areas.
Crop requirements.
Prohibited elements.
Background extension requirements.

This separation allows the same editorial concept to work across many brands.

7.2 Reference images

Reference images can help maintain:

Visual identity.
Character consistency.
Product appearance.
Lighting.
Composition.
Material treatment.
Illustration style.

However, the assistant should distinguish reference purposes.

Reference purpose Appropriate use
Style Color, lighting, texture, artistic treatment
Composition Relative placement and framing
Product Accurate appearance of an authorized product
Person Authorized representation of an identifiable individual
Brand Approved visual identity
Source material Faithful transformation of licensed or owned imagery

Do not assume that an image available online may be used as an unrestricted generation reference.

7.3 Typical defects
Anatomical defects
Extra or missing fingers.
Implausible joints.
Incorrect body proportions.
Inconsistent reflections.
Physical defects
Impossible shadows.
Contradictory lighting.
Inconsistent perspective.
Objects merging.
Implausible materials.
Semantic defects
Incorrect professional equipment.
Impossible workplace situations.
Wrong historical details.
Inaccurate technical interfaces.
Misleading cultural representations.
Typography defects
Misspelled words.
Invented letters.
Distorted logos.
Inconsistent character forms.
Incorrect mathematical symbols.
Editorial defects
Generic imagery.
Misleading documentary appearance.
Unintended symbolism.
Inappropriate emotional framing.
Inconsistent series identity.
7.4 Quality-assurance pipeline

The assistant should apply several checks.

Automated checks:

File validity.
Resolution.
Aspect ratio.
File size.
Color space.
OCR.
Text bounding boxes.
Logo consistency.
Duplicate detection.
Similarity to previous images.

Vision-model checks:

Object plausibility.
Scene consistency.
Apparent artifacts.
Composition.
Text-area suitability.
Potentially misleading implications.

Human review:

Required for:

Real people.
Political or public-interest reporting.
Medical or scientific imagery.
Safety-critical subjects.
Alleged incidents.
Historical events.
Images that could be mistaken for documentary evidence.

Automated defect detection is useful but cannot guarantee factual or legal correctness.

7.5 Text in generated images

For multilingual publishing, the preferred approach is:

Generate imagery without text, then render text separately.

Advantages:

Correct spelling.
Reliable localization.
Editable typography.
Better brand consistency.
Easier accessibility support.
More predictable cropping.

The W3C also recommends avoiding images of text where real text can provide the same information, because real text is more adaptable and accessible.

For share images, rasterized typography may still be justified as part of the visual design, provided the information is also available through accessible metadata or surrounding content.

7.6 Audience reactions to AI-generated imagery

There is no reliable basis for claiming that audiences universally dislike AI-generated images.

Responses plausibly depend on:

Whether the image appears authentic.
Whether the subject is sensitive.
Whether AI use is disclosed.
The audience's expectations.
The brand's identity.
Whether the image is artistic or documentary.
Whether people believe the image depicts a real event.
Practical distinction

An obviously fictional editorial illustration is different from a photorealistic image presented in a way that suggests a real event occurred.

The second creates substantially greater risks of deception.

Recommendation: Do not optimize for making AI imagery undetectable. Optimize for appropriate visual representation and truthful context.

7.7 Platform labeling and Content Credentials
C2PA

The Coalition for Content Provenance and Authenticity develops technical standards for recording media provenance.

C2PA Content Credentials can carry cryptographically signed information about:

Origin.
Creation tools.
Editing actions.
AI involvement.
Signing entities.

The specification is not itself a guarantee that an image is truthful.

It establishes a framework for recording and validating provenance assertions.

The official specification series includes versions published during 2026.

Important limitations

C2PA metadata can be:

Absent.
Removed.
Lost during transformations.
Unsupported by a platform.
Misunderstood by viewers.

A valid signature does not prove that the depicted event happened.

Likewise, missing credentials do not prove that an image is AI-generated.

LinkedIn

LinkedIn's official help documentation, updated in late 2026, describes its adoption of C2PA Content Credentials.

LinkedIn indicates that supported image and video content containing credentials can display a C2PA indicator, while acknowledging that not all AI-generated or manipulated content can be identified.

Meta

Meta's 2025 media-literacy documentation describes platform-wide policies that apply to AI-generated content alongside other user-generated content. Its 2026 transparency reporting discusses ongoing work on provenance and disclosure.

These sources do not establish a universal rule that every AI-generated decorative image must receive the same visible label in every Meta product.

Other platforms

For X, Bluesky, Mastodon, Discord, WhatsApp, Slack and Teams, this review does not establish one uniform, current rule requiring visible AI labels on all ordinary generated illustrations.

Implementation: Maintain a versioned platform-policy registry rather than hard-coding a single labeling rule.

7.8 EU AI Act: Transparency obligations
Legal status

The EU AI Act is Regulation (EU) 2024/1689, originally published on 12 July 2024.

EUR-Lex identifies a consolidated version dated 27 July 2026.

The European Commission published Article 50 transparency guidelines on 20 July 2026, with further official guidance appearing in the Official Journal on 12 November 2026.

Article 50's transparency obligations apply from 2 August 2026.

The following summarizes the rules relevant to image generation.

Providers versus deployers

The Act distinguishes between:

Providers: Entities developing or placing AI systems on the market under their name or trademark.
Deployers: Entities using AI systems under their authority in professional contexts.

For your assistant, the distinction matters because the software provider and the brand publishing the image may have different responsibilities.

The Commission's 2026 FAQ explicitly addresses these roles.

Provider obligations

Article 50 requires providers of relevant generative AI systems to ensure that synthetic outputs can be identified through machine-readable marking, subject to specified exceptions.

The Commission explains that exceptions include assistive functions for standard editing and situations where the system does not substantially alter the input data or its semantics.

This is not the same as requiring the publisher to print “AI-generated” visibly on every image.

Deployer obligations

Deployers must disclose AI-generated or manipulated image, audio or video content constituting a deepfake, subject to statutory qualifications and exceptions.

The definition concerns content resembling existing persons, objects, places, entities or events that would falsely appear authentic or truthful.

For evidently artistic, creative, satirical, fictional or analogous works, the disclosure obligation is adapted so that disclosure does not unnecessarily interfere with the work's presentation or enjoyment.

Practical examples
Image Visible AI disclosure under Article 50 Interpretation
Abstract geometric illustration Generally not required solely because it is AI-generated Not ordinarily a deepfake
Clearly fictional editorial illustration Not automatically required; creative-work provisions may matter Assess context
Photorealistic image of an invented generic object Not automatically a deepfake Assess whether authenticity is falsely implied
Synthetic photograph appearing to document a real accident Likely disclosure concern High deception risk
Real politician depicted at an event that never happened Strong deepfake concern Disclosure and other legal risks
AI-enhanced genuine photograph Depends on the extent and nature of manipulation Case-specific
AI-generated decorative background Generally no separate visible label solely because AI was used Provider marking duties remain relevant

This table is an operational interpretation, not a binding legal determination.

Recommended compliance architecture

Record:

asset_id
generation_method
model_provider
model_version
creation_date
source_assets
human_edits
synthetic_content_status
real_person_reference
real_event_reference
deepfake_risk
disclosure_required
disclosure_text
content_credentials_status
reviewer
approval_date

The assistant should not make final legal determinations for ambiguous cases.

Open legal questions

Relevant uncertainties include:

The boundary between a realistic fictional illustration and a deepfake.
What constitutes a sufficiently clear disclosure in different publishing contexts.
How machine-readable marking obligations interact with image transformations and metadata stripping.
How responsibilities are allocated across model providers, assistant developers, agencies and publishing brands.
How Article 50 interacts with national personality rights, privacy law and consumer-protection law.

These should remain explicit review points.

7.9 Copyright and usage rights
United States

The US Copyright Office's January 2025 report, Copyright and Artificial Intelligence, Part 2: Copyrightability, explains that copyright protection depends on human authorship.

Purely AI-generated material does not automatically qualify for copyright protection merely because a person entered a prompt.

Human-authored contributions, creative selection, arrangement and modifications may be protectable where they satisfy the relevant standards.

European Union

EU copyright protection generally depends on original intellectual creation reflecting human creative choices.

The copyright status of particular AI-assisted outputs remains fact-dependent, and the boundaries of human creative contribution are not completely settled.

Do not assume that an AI-generated image is automatically protected or automatically free for unrestricted use.

Distinguish three separate questions

May the user commercially use the output? Depends partly on the AI provider's contractual terms.

Does the user own enforceable copyright in the output? Depends on applicable copyright law and human authorship.

Could the output infringe someone else's rights? Depends on similarity, source material, trademarks, personality rights and other factors.

Permission from an AI provider to use an output commercially does not guarantee copyright ownership or freedom from infringement claims.

Recommended safeguards
Record the generation provider and applicable terms.
Avoid requests to reproduce specific copyrighted artworks.
Avoid unauthorized trademarks and protected characters.
Review unusually close resemblance to existing works.
Retain records of human creative contributions.
Escalate commercially significant or high-risk imagery. 8. People, Rights and Accessibility
8.1 Real people in images

The assistant must distinguish:

Authentic photographs.
Edited photographs.
AI-generated representations of real people.
Fictional synthetic people.

These categories raise different risks.

Authentic photographs

Check:

Copyright or license.
Publication rights.
Privacy implications.
Relevant consent.
Context of use.
Potential endorsement implications.
Edited photographs

Additional questions:

Does the edit change the apparent event?
Does it alter the person's appearance materially?
Does it create a misleading implication?
Does it introduce sensitive or defamatory content?
AI-generated representations of real people

Higher-risk situations include:

False endorsements.
Fabricated events.
Misleading professional contexts.
Sensitive personal implications.
Realistic depictions of people without authorization.
Fictional synthetic people

Synthetic people avoid some model-release problems but can still create misleading impressions.

For example, a fictional patient shown in a hospital advertisement might be interpreted as a real testimonial.

Recommendation: Do not use photorealistic synthetic people as apparent documentary evidence.

8.2 Stock licenses

The assistant should record:

Provider.
Asset identifier.
License type.
Download or acquisition date.
Permitted commercial uses.
Attribution requirements.
Modification permissions.
Restrictions on sensitive uses.
Restrictions on redistribution.
Model-release status, where applicable.

A stock license is not necessarily a blanket authorization for every context.

Particular caution is needed with:

Political advertising.
Medical conditions.
Criminal allegations.
Sexual or sensitive contexts.
Implied endorsements.
8.3 Accessibility: decorative images

The W3C's Web Accessibility Initiative explains that purely decorative images should normally have empty alternative text:

<img src="decoration.jpg" alt="">

This prevents screen readers from announcing irrelevant descriptions or filenames.

But “decorative” is a functional classification.

A photograph may be decorative in one article and informative in another.

8.4 Accessibility: share images

A share image may contain information not otherwise available to the reader.

If the image includes:

Generated ≠ Verified

and that statement is not present elsewhere, the alternative text should preserve it.

Example:

<meta property="og:image:alt"
      content="An automated software test interface
      with the statement Generated is not Verified.">

The Open Graph protocol recommends og:image:alt when og:image is specified.

However, support for exposing this metadata to assistive technologies varies by platform.

Therefore, og:image:alt should not be treated as a substitute for accessible article content.

8.5 Alternative-text decision rules
Situation Recommended treatment
Purely decorative image on a webpage Empty alt=""
Informative photograph Brief description of relevant information
Image containing unique text Include that text in the alternative
Image repeating adjacent text Avoid unnecessary duplication
Functional image or linked control Describe the function or destination
Complex diagram Provide an equivalent explanation
OG share image Supply concise og:image:alt

These distinctions align with the W3C's image accessibility guidance and alternative-text decision tree.

8.6 Accessibility beyond alternative text

The assistant should also consider:

Text contrast.
Minimum practical text size.
Color-blind accessibility.
Avoiding color as the only carrier of meaning.
Avoiding unnecessary flashing or animation.
Language-appropriate typography.
Correct text direction.
Clear reading order.
Adequate spacing.
Availability of the same information in real text.

The assistant should not claim that a visually attractive image is accessible merely because it contains alternative text.

9. Checklists
   9.1 Share-image checklist

Ordered by importance.

Editorial correctness

1. The image accurately represents the article.
2. It does not imply false facts, events, people or endorsements.
3. The central motif is specific and recognizable.
4. The image creates an appropriate expectation of the content.
5. Any headline or statement is accurate and editorially justified.
   Rights and compliance
6. Image-generation and source-asset rights have been checked.
7. Real-person and sensitive-content risks have been reviewed.
8. Applicable AI disclosure requirements have been assessed.
9. Provenance information is recorded.
   Composition
10. The motif remains recognizable at thumbnail size.
11. Essential content survives intended crops.
12. Text is readable on mobile.
13. Typography has sufficient contrast.
14. Branding does not compete with the main message.
15. The image remains meaningful without embedded text.
    Technical implementation
16. Correct output dimensions and aspect ratio.
17. Supported file type and acceptable file size.
18. Correct og:image and related metadata.
19. Correct twitter:card configuration.
20. Accessible alternative text.
21. Publicly accessible image URL.
22. Unique versioned URL for updated artwork.
23. Preview tested on target platforms.
24. Cache behavior checked before distribution.
    Localization
25. Text is correctly translated.
26. Font supports the language and script.
27. Line breaks and text direction are correct.
28. No clipping or unintended text overflow.
    9.2 Decorative social-post checklist

Ordered by importance.

Communication value

1. The image adds value beyond the post text.
2. The motif is relevant and specific.
3. The image does not misrepresent the subject.
4. A text-only post or explanatory graphic would not serve the purpose better.
5. The visual treatment suits the audience and publishing context.
   Quality and authenticity
6. The image avoids unnecessary clichés.
7. The focal point is immediately recognizable.
8. The composition works at feed size.
9. AI-generated defects have been checked.
10. The image does not appear falsely documentary.
    Rights and accessibility
11. Rights and licenses have been verified.
12. Real-person and privacy risks have been checked.
13. Applicable AI labeling obligations have been assessed.
14. Appropriate alternative text is supplied.
    Brand and production
15. The image follows the brand's visual guidelines.
16. It is sufficiently distinct from recent posts.
17. The crop suits the intended platform.
18. File quality and dimensions are appropriate.
19. Any embedded text is correct and readable.
20. The final image has been reviewed at actual display size.
21. Recommended Architecture for the AI Assistant

The research suggests that the assistant should not be implemented as a single prompt that converts an article into an image.

A more reliable architecture separates editorial decisions, visual generation, technical rendering and validation.

10.1 Stage 1: Content analysis

Inputs:

Article text.
Article title.
Summary.
Target audience.
Publication type.
Brand.
Language.
Intended platforms.

Outputs:

{
"central_claim": "AI-generated code requires independent verification",
"reader_expectation": "An article about software quality risks",
"editorial_tension": "Generation speed versus reliability",
"concrete_anchors": [
"test results",
"software workstation",
"verification process"
],
"sensitive_content": false
}

10.2 Stage 2: Visual strategy

The assistant selects:

Decorative, teaser or explanatory role.
Literal or metaphorical treatment.
Human or object focus.
Whether text is needed.
Intended emotional tone.
Primary and secondary formats.
10.3 Stage 3: Motif generation

Generate several candidates.

Evaluate:

Relevance.
Specificity.
Distinctiveness.
Thumbnail recognition.
Factual implications.
Brand compatibility.
Crop adaptability.

Reject generic motifs when more specific alternatives exist.

10.4 Stage 4: Text strategy

Choose one of:

No text.
Repeated title.
Complementary statement.
Editorial question.
Category label plus short statement.

Validate the text against the source article.

10.5 Stage 5: Image production

Generate the visual motif separately from typography.

Store:

Prompt.
Model.
Generation parameters.
Source references.
Asset identifier.
Rights metadata.
Human modifications.
10.6 Stage 6: Layout and localization

Render:

Headline.
Category.
Logo.
Other required elements.

Use deterministic typography.

Generate aspect-ratio variants.

10.7 Stage 7: Quality assurance

Apply:

Technical checks.
OCR.
Visual inspection.
Similarity detection.
Accessibility checks.
Rights checks.
AI transparency assessment.
Platform-preview validation.
10.8 Stage 8: Publication and learning

Track image variants against actual outcomes.

Useful experimental variables include:

Text versus no text.
Literal versus metaphorical motif.
Human versus object focus.
Short versus longer headline.
Photographic versus illustrative treatment.
Branded versus minimally branded.
Different crop compositions.

Avoid changing many variables simultaneously when trying to identify causal effects.

Recommended optimization objective

The assistant should optimize a combination of:

Editorial relevance + attention + expectation accuracy + accessibility + technical reliability.

Click-through rate is one useful metric, but it should not dominate the system.

A high-performing image that systematically misleads readers is a poor editorial product.

11. Evidence Gaps and Research Priorities

Several common design recommendations are plausible but insufficiently established.

Claim Evidence assessment
Every social post should contain an image Not established
Images always improve click-through rate Not established
Generic stock photography always performs worse Not established universally
Questions always outperform statements Not established
Headlines should always be placed on share images Not established
Repeating the article title improves clicks Insufficient direct evidence
Large logos improve brand recall in share cards Context-dependent; insufficient direct evidence
A particular safe-zone percentage works everywhere False as a universal claim
Recognizably AI-generated images always reduce trust Not established universally
Photorealistic images are always more credible Not established
A 1200 × 630 image renders identically everywhere False
A technically valid OG image guarantees a large preview False
C2PA credentials prove an image is truthful False
Highest-priority experiments

For an AI assistant serving multiple brands, the most valuable research would compare:

No image versus decorative image versus explanatory graphic.
No headline versus repeated headline versus complementary statement.
Generic versus article-specific motifs.
Literal versus metaphorical representations.
AI-generated versus authentic photography.
Brand-heavy versus minimal branding.
Platform-specific variants versus a universal OG image.

Where possible, measure both immediate interaction and downstream outcomes.

The system should learn brand- and audience-specific preferences rather than treating universal visual-design rules as established facts.

12. Final Recommendations

For the proposed assistant, I recommend ten default rules.

Determine the image's communication role before generating anything.
Extract the article's central tension and distinctive concrete details.
Prefer specific motifs over generic symbols.
Make text optional, not mandatory.
Use complementary statements when they add meaningful information.
Generate imagery and typography separately.
Use 1200 × 630 as the default OG export, with dedicated variants when necessary.
Treat factual accuracy, rights and AI transparency as release gates.
Validate real previews and actual thumbnail readability.
Learn from controlled performance tests without optimizing for misleading clicks.

The most important distinction is between visual attractiveness and editorial effectiveness.

A beautiful image may attract attention. An effective teaser image attracts the appropriate audience, communicates a truthful expectation and supports the content that follows.

That should be the assistant's governing principle.

References

APA-style references. Official technical documentation is marked as such. Access date for online documentation: 24 December 2026 unless otherwise indicated. “n.d.” indicates that a reliable publication date was not established.

Academic research

Dang, I. C., Kwan, C. M. C., et al. (2026). When words meet visuals: How content composition drives social media engagement for marketer-generated content. Journal of Marketing Research, 63(1). https://doi.org/10.1177/00222437251373042

Khawar, S., Lu, Y., Peng, Y., Yeon, J., & Shen, C. (2026, June 23). Visual matters: Connecting aesthetic appeal and production quality of photos, infographics and data visualizations to credibility of social media posts (Version 3) [Preprint]. arXiv. https://doi.org/10.48550/arXiv.2605.26309

Zagonel, A., Baker, L. M., Shellhouse, J., Boyer, C., Peterson, H., & Morrison, A. (n.d.). Choosing the right visual for social media: Comparing the engagement of stock photos versus natural photos (AEC783/WC444). University of Florida, IFAS Extension. https://ask.ifas.ufl.edu/publication/WC444

Open Graph and platform documentation

Apple. (n.d.). TN3156: Create rich previews for Messages [Official developer documentation]. Retrieved December 24, 2026, from https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages

Apple. (n.d.). LPLinkMetadata [Official developer documentation]. Retrieved December 24, 2026, from https://developer.apple.com/documentation/linkpresentation/lplinkmetadata

LinkedIn. (n.d.). Make your website shareable on LinkedIn [Official help documentation]. Retrieved December 24, 2026, from https://www.linkedin.com/help/linkedin/answer/a521928/image-specifications-for-your-linkedin-pages-and-career-page

LinkedIn. (2026). Image specifications for your LinkedIn Pages and Career Pages [Official help documentation]. https://www.linkedin.com/help/lms/answer/a563309/image-specifications-for-your-linkedin-pages-and-career-pages?lang=en

Mastodon. (2026). PreviewCard [Official API documentation]. https://docs.joinmastodon.org/entities/PreviewCard/

Meta. (n.d.). Images in link shares [Official developer documentation]. Retrieved December 24, 2026, from https://developers.facebook.com/documentation/sharing/webmasters/images.md/

Microsoft. (2026, November 26). Add link unfurling to app manifest [Official Teams developer documentation]. Microsoft Learn. https://learn.microsoft.com/en-us/microsoftteams/platform/messaging-extensions/how-to/link-unfurling

Microsoft. (2025, March 11). Micro-capability & schema for web links [Official Teams developer documentation]. Microsoft Learn. https://learn.microsoft.com/en-us/microsoftteams/platform/messaging-extensions/how-to/micro-capabilities-for-website-links

Open Graph Protocol. (n.d.). The Open Graph protocol [Technical specification]. Retrieved December 24, 2026, from https://ogp.me/

Slack. (n.d.). Slack robots [Official developer documentation]. Retrieved December 24, 2026, from https://api.slack.com/robots

Third-party platform guidance

These sources are not authoritative platform specifications.

SocialImageKit. (2026, October). LinkedIn link preview image size. https://socialimagekit.com/social-media-image-sizes/linkedin/

SocialKit. (2026, May 26). Add a link preview on Bluesky or Mastodon. https://socialk.it/en/how-to/how-to-add-link-preview-bluesky-mastodon

TwitterCard. (2026, November 11). X Card image sizes: The 2026 cheat sheet. https://twittercard.com/guides/image-sizes/

Lucky Graphics. (2026, November 13). Open Graph image size: What each app documents. https://lucky.graphics/learn/open-graph-image-size-og-image-guide-2026/

AI transparency, provenance and copyright

Coalition for Content Provenance and Authenticity. (2026, January 5). Content Credentials: C2PA technical specification (Version 2.3). https://spec.c2pa.org/specifications/specifications/2.3/specs/_attachments/C2PA_Specification.pdf

European Commission. (2026, July 20). Guidelines on transparency obligations for providers and deployers of AI systems. https://digital-strategy.ec.europa.eu/en/library/guidelines-transparency-obligations-providers-and-deployers-ai-systems

European Commission. (2026, November 12). Guidelines on the implementation of the transparency obligations for certain AI systems under Article 50 of Regulation (EU) 2024/1689 (the AI Act) (C/2026/6005). Official Journal of the European Union. https://publications.europa.eu/resource/cellar/caabe0cd-de39-11f1-ba80-01aa75ed71a1.0006.01/DOC_1

European Commission. (2026). Transparency obligations under Article 50 of the AI Act: Frequently asked questions. https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act

European Parliament & Council of the European Union. (2024). Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act). Official Journal of the European Union. https://eur-lex.europa.eu/eli/reg/2024/1689/art_50/oj

LinkedIn. (2026). Content credentials [Official help documentation]. https://www.linkedin.com/help/linkedin/answer/a6282984

U.S. Copyright Office. (2025, January). Copyright and artificial intelligence: Part 2, copyrightability. Library of Congress. https://www.copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-2-Copyrightability-Report.pdf

Accessibility

World Wide Web Consortium. (n.d.). Decorative images. Web Accessibility Initiative. Retrieved December 24, 2026, from https://www.w3.org/WAI/tutorials/images/decorative/

World Wide Web Consortium. (2026). Images tutorial. Web Accessibility Initiative. https://www.w3.org/WAI/tutorials/images/

World Wide Web Consortium. (n.d.). Images of text. Web Accessibility Initiative. Retrieved December 24, 2026, from https://www.w3.org/WAI/tutorials/images/textual/

World Wide Web Consortium. (2024). An alt decision tree. Web Accessibility Initiative. https://www.w3.org/WAI/tutorials/images/decision-tree/

Research and legal caveat: This report is intended as an evidence-informed editorial and technical design foundation, not legal advice. Platform interfaces and requirements change, and some messaging-platform behaviors are not publicly specified in sufficient detail to support universal rules. The AI Act discussion reflects the identified legal framework and Commission guidance available by 24 December 2026; legally consequential edge cases require jurisdiction-specific review.
