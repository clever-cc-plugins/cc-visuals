Research Report: Designing Self-Contained Social Media Posts with AI

Primary platform: LinkedIn, including personal profiles and company pages
Secondary platforms: Instagram, Facebook, X, Threads, Bluesky and Mastodon
Research reference date: 24 December 2026
Primary application: A multilingual, brand-independent AI assistant that creates post text and accompanying visuals together.

Executive summary

The central recommendation is to design the assistant around information value, not content format.

A successful self-contained social media post should deliver a complete, useful idea within the platform's feed. A reader should not need to visit a website, download a separate resource or read another post to understand the main argument and apply its practical lessons.

This does not mean every post needs a visual.

The assistant should distinguish four primary content products:

Text-only post: Best when language, reasoning, experience or opinion carries the message.
Single-image post: Best when one visual structure makes an idea substantially easier to understand, compare or remember.
Document post: Best when the reader benefits from progressing through several connected ideas, examples or steps.
Series of separate posts: Best when a subject contains several independently valuable questions that deserve separate attention.
Principal findings

1. Document posts are a strong option for LinkedIn, but not an automatic winner.

Large observational studies associate LinkedIn document posts with high engagement. However, the findings do not establish that converting a text post into a PDF will increase its reach. Content quality, subject, audience and creator characteristics are important confounding variables.

2. The distinction between visual content and post text is essential.

The visual should not simply reproduce the caption. A better model is to assign different communicative functions to each component while preserving accessibility.

3. Mobile legibility should be a production requirement.

An attractive presentation viewed on a desktop monitor can become an unreadable document in a smartphone feed. The assistant should validate the rendered output, not merely the original design dimensions.

4. Information density is a design decision, not a universal rule.

A technical audience may appreciate a dense comparison matrix. A general management audience may benefit from the same information divided into several pages.

5. Many popular social media rules lack convincing evidence.

Examples include:

The claim that 7 slides are universally optimal.
The claim that every carousel needs a question on its last page.
The claim that external links always reduce reach.
The claim that every image must contain fewer than 30 words.
The claim that emojis improve LinkedIn engagement.
The claim that swiping automatically produces an algorithmic advantage.

These should be treated as hypotheses or design heuristics, not platform laws.

6. The assistant should produce an integrated content package.

A useful output is not just a caption and a PDF. It includes the content structure, finished assets, accessibility information, source metadata and platform-specific validation.

1. Current platform facts
   1.1 Evidence and terminology

Platform capabilities change frequently, and documentation does not always describe every behavior visible in production applications.

This report distinguishes:

Official: Directly documented by the platform.
Third-party: Reported by vendors, researchers or practitioners.
Recommended: A design choice rather than a platform requirement.
Unverified: A capability or limit for which sufficiently reliable current documentation was not established.

The platform documentation below was consulted on 24 December 2026. Where a source reports its own publication or revision date, that date is also identified.

An important terminology distinction:

LinkedIn document posts are not the same as native carousel advertisements.

An organic document post consists of a file, usually a PDF, whose pages can be browsed within the feed. Paid carousel advertisements consist of separate cards configured through LinkedIn's advertising system.

The distinction matters because advertising specifications should not automatically be applied to organic document posts.

1.2 LinkedIn: Personal profiles and company pages
Supported organic formats
Format Personal profile Company page Important distinction
Text only Yes Yes No visual required
Single image Yes Yes Image and post text
Multiple images Yes Yes Gallery-style layout
Document/PDF Yes Yes Browsable document
Native organic carousel Not a separate generally available format Not a separate generally available format Use documents instead
Native video Yes Yes Video upload with captions
External link Yes Yes Link preview behavior differs from native media

LinkedIn's official help confirms that documents can be uploaded from a homepage, group or LinkedIn Page. It also confirms image uploads from profiles and pages.

Images: Official specifications

LinkedIn's image documentation, updated in December 2026, specifies:

Property Official requirement
Maximum images per post 20
Maximum image upload size 5 MB
Minimum dimensions 552 × 276 px
Recommended width 1,080 px
Supported aspect-ratio range 3:1 to 4:5
Multi-image maximum displayed ratio 4:5
Alternative text Supported
Post-publication image editing Not supported

Images outside the supported ratio range may be centered and cropped.

For multiple images, LinkedIn says the layout depends on the orientation and dimensions of the first image. Two-image posts appear side by side; arrangements with three or more images are more variable.

Practical recommendation: Use a 4:5 image, such as 1080 × 1350 px, for a portrait-oriented educational graphic. Use 1080 × 1080 px when a square layout better suits the information or cross-platform reuse.

These are recommended production dimensions, not evidence that either aspect ratio receives an algorithmic preference.

Cropping on mobile and desktop

LinkedIn's official documentation specifies supported ratios and some gallery behavior, but does not provide a comprehensive, stable matrix of exact desktop and mobile feed cropping.

Therefore, the assistant should not assume that an image will appear identically across devices.

Recommended safeguards:

Keep essential information away from the outer edges.
Avoid placing source details or qualifications in the bottommost few pixels.
Preview the post in narrow and wide layouts.
Verify multi-image arrangements separately.
Do not rely on a visual connection between images that may be rearranged.

Important: A 4:5 image can be a valid upload without necessarily occupying the same visible space in every feed placement.

Documents: Official specifications

LinkedIn documents support:

Property Official requirement
Supported formats PDF, PPT, PPTX, DOC, DOCX
Maximum file size 100 MB
Maximum pages 300
Document title Supported
Post description Supported
Animated content Not supported as animation
Download Available to viewers as PDF
Editing uploaded document Not supported
Mixed page sizes Must be fitted to a consistent size

LinkedIn recommends PDF conversion for quality and says that PDFs containing multiple layers should be flattened or merged.

A critical distinction: The 300-page maximum is a technical upload limit, not a recommendation for social media content.

A 300-page PDF may be uploadable but unsuitable for feed-based reading.

Document aspect ratios

The official document-upload guidance does not prescribe a universal slide aspect ratio.

Recommended production options:

4:5: Portrait documents intended primarily for mobile feeds.
1:1: Square documents, especially when cross-platform reuse matters.
16:9: Presentations containing wide diagrams or screenshots, usually less space-efficient on a phone.

For an AI assistant prioritizing LinkedIn, 4:5 is a reasonable default, subject to mobile readability testing.

Document titles and alternative text

LinkedIn provides a separate document-title field.

A good document title is descriptive and useful outside the immediate context of the post.

Example:

Weak: Five things you should know
Better: Software Test Strategy: Five Risk-Based Prioritization Decisions

Unlike image uploads, LinkedIn's documented document workflow does not establish an equivalent per-page alternative-text editor.

Consequently, the assistant should generate an accessible PDF with meaningful reading order, selectable text and appropriate descriptions, while also supplying a short textual summary in the post.

Flattening a PDF for rendering quality must not be confused with making it accessible. A fully flattened, image-only PDF can be difficult for assistive technology to interpret.

Video

LinkedIn's official video guidance specifies:

Maximum file size: 5 GB.
Maximum duration: 15 minutes.
Resolution: 256 × 144 through 4096 × 2304.
Aspect ratio: 1:2.4 through 2.4:1.
Frame rate: 10–60 fps.
Captions: Supported.

LinkedIn also recommends keeping essential information away from interface overlays and video edges.

Compression and rendering

LinkedIn documents that low-resolution images can appear degraded and recommends PDF conversion for document quality.

However, a comprehensive public specification of its image compression pipeline, PDF rasterization behavior and device-dependent rendering is not established by the consulted documentation.

The assistant should therefore:

Export images at adequate resolution.
Avoid repeatedly compressing JPEGs.
Prefer PNG when fine text or diagrams need sharp edges.
Keep text selectable in PDFs wherever possible.
Validate uploaded results visually.

The assistant should not promise pixel-perfect preservation after upload.

1.3 Other platforms

The following comparison concentrates on the capabilities relevant to self-contained educational content.

Where exact limits could not be established from current official documentation, they are deliberately not presented as verified facts.

Platform Main relevant formats Document/PDF as browsable feed post Practical implications
Instagram Single image, multi-image carousel, video/Reels No equivalent general PDF-document post Export document pages as images
Facebook Text, images, multi-image posts, video, links No LinkedIn-equivalent standard PDF carousel Use images or an accessible linked document
X Text, images, video, threads No equivalent native PDF carousel Use images or a thread
Threads Text, images, multi-image posts, video No equivalent native PDF carousel Combine concise text with visual sequences
Bluesky Text, images, video, threaded posts No equivalent native PDF carousel Use images and threads
Mastodon Text, images, video, threads No equivalent native PDF carousel Accessibility and instance-specific behavior matter

This table describes normal organic publishing rather than advertising, messaging or specialized third-party integrations.

Instagram

Instagram is especially relevant for visual educational sequences.

Recommended image production sizes:

Square: 1080 × 1080 px.
Portrait: 1080 × 1350 px.
Landscape: approximately 1080 × 566 px.

These are practical export dimensions, not a complete statement of current platform upload limits.

Instagram's carousel implementation differs from LinkedIn's PDF document format. The assistant must export each page as a separate image rather than assuming a PDF will become a swipeable document.

For Instagram, the assistant should prioritize:

A highly legible first card.
A consistent crop across the sequence.
Less text per card where possible.
Meaningful visual continuity.
Alt text and a useful caption.

A frequently cited maximum of 20 carousel items is not independently confirmed here against accessible current official documentation. It should remain configurable rather than hard-coded as a guaranteed platform limit.

Facebook

Facebook supports image-based and video-based educational posts, but its feed layouts vary by placement and device.

A useful Facebook adaptation may involve:

One self-contained infographic.
A short explanatory caption.
A gallery of related images.
A native video for demonstrations.

The assistant should not assume that LinkedIn's portrait document format transfers directly to Facebook.

Exact current gallery limits, file-size limits and compression rules were not sufficiently established from accessible official documentation for this report.

X

X is primarily a text-and-media publishing environment.

For educational material, useful options include:

A concise standalone post.
One infographic.
A small collection of images.
A thread containing independently meaningful steps.

Unlike LinkedIn, a PDF cannot be assumed to render as a browsable document in the feed.

For an X thread, the opening post should already deliver a useful conclusion rather than merely advertising the remaining posts.

Exact current media limits vary by media type, account entitlement and publishing interface. They require validation against X's current official documentation before implementation.

Threads

Threads is suited to concise observations, conversational explanations and visual sequences.

A document originally designed for LinkedIn may need to be divided into images or rewritten as a text sequence.

For a multilingual assistant, the important distinction is that Threads posts should not be treated as miniature LinkedIn articles.

The assistant should preserve the substantive conclusion while adapting the presentation to a more conversational environment.

Bluesky

Bluesky is relevant for technical, academic and specialist communities.

The assistant should support:

Standalone explanatory text.
Images with meaningful alternative text.
Short threaded explanations.
Links to primary sources where necessary.

Current upload limits and client-specific cropping behavior should be obtained from official Bluesky documentation or validated through the publishing interface. They are not independently verified in this report.

Mastodon

Mastodon's official documentation, updated July 2026, provides unusually concrete media specifications.

Property Documented value
Default text limit 500 characters
Maximum images 4
Supported image formats PNG, JPG, HEIF, WEBP, AVIF
Maximum image size 16 MB
Image downscaling 8.3 megapixels
Video formats MP4, M4V, MOV, WebM
Maximum video size 99 MB
Image descriptions Supported
Thumbnail focal points Supported

Mastodon also documents media transcoding and alternative descriptions.

Qualification: Mastodon is federated. Individual servers can impose different limits or run different software versions.

The assistant should treat these figures as documented defaults, not guarantees for every instance.

Cross-platform conclusion

For the proposed assistant, the most robust internal representation is:

A structured sequence of content units that can be rendered as a LinkedIn PDF, an Instagram image carousel, individual images, or a text-based thread.

The assistant should not make PDF the underlying content model.

PDF should be one export format.

2. What is known about performance
   2.1 What the evidence can establish

Most publicly available platform-performance studies are observational.

They compare published posts, often using data collected from social media management or analytics tools.

This creates several problems:

Creators choose formats for different purposes.
Highly produced documents may contain more useful information than ordinary text posts.
Large accounts and small accounts behave differently.
Personal profiles and company pages are not interchangeable.
Engagement definitions differ.
Impressions are not unique reach.
Likes and comments are not equivalent to saves.
A higher engagement rate does not establish greater business value.

Therefore, the evidence is most useful for identifying promising formats to test.

It is much less reliable for predicting the effect of changing an individual post's format.

2.2 Major studies
Study A: Metricool LinkedIn Study 2025

Publisher: Metricool
Publication: 8 April 2025
Sample: 577,180 LinkedIn posts
Accounts: Approximately 47,735
Period: Longitudinal analysis described as covering two years, with the specific underlying observation windows requiring consultation of the full report
Commercial interest: Metricool sells social media management and analytics software.

Metricool reported:

Carousel engagement of 45.85% under its study definition.
A 53% increase in video posting.
A 28.13% increase in clicks over the comparison period.

The study also reported substantial variation associated with account size.

Interpretation: Document/carousel-style content appears promising, but the 45.85% figure should not be compared directly with another publisher's engagement rate without reconciling the denominators and included interactions.

It does not mean that 45.85% of unique viewers saved, liked or commented on a carousel.

Study B: Metricool Social Media Study 2025

Publisher: Metricool
Publication: 30 January 2025
Observation period: September 2023 to September 2024
Sample: 21,211,149 posts
Accounts: 1,387,457
Platforms: Eight
Commercial interest: Social media analytics and publishing software.

The study grouped accounts by follower size and examined reach, interactions, engagement and clicks.

It identified video as an important format across several platforms, while also emphasizing platform-specific differences.

Limitations:

Its underlying observations are now more than two years old.
Cross-platform averages conceal substantial differences.
A format associated with high reach on Instagram may not produce the same result on LinkedIn.
Its sample consists of accounts observable through the vendor's data infrastructure.

This is useful historical evidence, but not a definitive guide to December 2026 algorithms.

Study C: Socialinsider LinkedIn benchmarks

Publisher: Socialinsider
Publication: 2026 reporting and analysis
Sample reported in secondary coverage: Approximately 1.3 million posts from 16,645 business pages
Observation period: January 2024 through December 2025
Commercial interest: Social media analytics software.

A secondary analysis reports these 2025 average engagement rates by impressions:

Format Reported engagement rate
Native document 7.00%
Multiple images 6.45%
Video 6.00%
Single image 5.30%
Text 4.50%
External link 3.25%

These figures are reproduced from secondary coverage of Socialinsider's benchmark and should be treated accordingly.

Socialinsider's own August 2026 carousel guide reports a similar but not identical document benchmark of 6.90%, illustrating the importance of checking study editions and definitions.

Interpretation: The evidence supports considering documents for educational company-page content.

It does not establish that documents outperform other formats for every account, topic or business objective.

Study D: Buffer practitioner experiment

Publisher: Buffer
Publication: 27 March 2024
Sample: Six days of carousel posting by one creator
Commercial interest: Buffer sells social media publishing and analytics software.

Buffer documented an experiment involving daily LinkedIn PDF carousels.

The article describes its creation process, templates and practical observations. It also notes that an earlier Buffer analysis found relatively small differences between several LinkedIn formats.

Interpretation: Useful as a documented production case study.

Evidence strength: Very low for causal claims.

One creator posting over six days cannot establish that a particular format generally improves performance.

2.3 Performance by format
Format What available evidence suggests Important qualification
Text only Can perform well, especially for opinions and experiences No evidence that adding a visual always helps
Single image Useful for immediate comprehension and visual information Engagement depends strongly on content
Document Often associated with high LinkedIn engagement Correlation, not proof of algorithmic preference
Multiple images Competitive in some company-page benchmarks Not equivalent to a PDF document
Video Strong potential for demonstrations and human presence Production cost and completion matter
Link post Sometimes lower engagement in observational comparisons Does not prove links are systematically penalized
External links: An important contradiction

A common claim is that LinkedIn penalizes posts containing external links.

However, Metricool's 2025 LinkedIn analysis reported that posts containing external links were associated with approximately:

4.9% more impressions
13.57% more interactions

than the comparison posts in its dataset.

This does not prove that links improve performance either.

It demonstrates why the categorical advice to avoid all external links is unjustified.

For the proposed assistant, links should be optional supplementary resources, not prerequisites for understanding the post.

2.4 Dwell time

Dwell time is frequently discussed as a reason documents might perform well.

The proposed mechanism is plausible:

A document requires several reading actions.
Those actions can increase time spent with the post.
Longer attention may correlate with perceived relevance.
Relevance may influence distribution.

But these statements should not be collapsed into the claim that every swipe causes additional reach.

A reader can swipe rapidly through an unhelpful document.

Conversely, a reader may spend substantial time studying a single technical diagram.

Evidence assessment: There is insufficient reliable public evidence to assign a universal dwell-time advantage, in seconds, to LinkedIn document posts over comparable single-image or text posts.

Claims such as "carousels generate 20 seconds of dwell time" should not be used unless the original measurement method is available.

2.5 Saves, comments and completion

These metrics require separate treatment.

Saves

Saves are particularly relevant to reusable reference content.

Examples:

Checklists.
Decision matrices.
Technical reference diagrams.
Comparison tables.
Troubleshooting procedures.

However, public datasets do not consistently expose save counts across formats and platforms.

Therefore, a high engagement rate cannot automatically be interpreted as a high save rate.

Comments

Comments may indicate:

Genuine disagreement.
A request for clarification.
Professional discussion.
Social support.
Promotional behavior.

The number of comments is not a direct measure of information quality.

A technical reference that receives few comments but is repeatedly saved may be more valuable than a provocative post generating extensive debate.

Completion

Completion is especially important for document posts.

A useful definition would be:

Document completion rate=Readers reaching the final pageReaders opening the document\text{Document completion rate} = \frac{\text{Readers reaching the final page}} {\text{Readers opening the document}}

However, this requires suitable event data.

Public LinkedIn benchmarking studies do not consistently provide standardized document-completion measurements.

Consequently, claims that a particular page count maximizes completion should be treated cautiously.

Recommended measurement hierarchy

For this assistant, evaluate:

Information success: Can readers understand and use the content?
Qualified reach: Did the intended audience encounter it?
Attention: Did readers spend meaningful time with it?
Utility: Did readers save, share or revisit it?
Discussion: Did it generate substantive comments?
Business outcomes: Did it contribute to relevant relationships, inquiries or conversions?

Avoid optimizing solely for engagement rate.

3. Choosing the format
   3.1 Format selection should begin with the message

The assistant should first identify the content's fundamental structure.

Content structure Preferred format Example
One clear opinion Text only Why a common testing practice is misleading
One memorable distinction Single image Verification versus validation
One comparison Single image Three approaches to test prioritization
One process with several steps Single image or document Incident triage
Several related explanations Document Building a risk-based testing strategy
A detailed worked example Document Applying a quality-risk matrix
Multiple independent questions Series Different applications of AI in software testing
A demonstration requiring motion Video Navigating a software interface
3.2 Decision criteria

The assistant should assess five dimensions.

A. Conceptual complexity

How many distinct ideas must the reader understand?

One idea: text or image.
Two to four closely related ideas: image or short document.
Several dependent ideas: document.
Several independent ideas: series.
B. Visual necessity

Does spatial representation improve understanding?

Examples where visuals are useful:

Comparing alternatives.
Showing dependencies.
Explaining sequences.
Presenting quantitative relationships.
Annotating interfaces.
Showing before-and-after differences.

Examples where visuals may add little:

Personal reflections.
Nuanced arguments.
Short professional opinions.
Anecdotes.
Questions intended to start discussion.
C. Required detail

Can the message remain accurate if compressed?

A single image is inappropriate if compression would remove essential assumptions, caveats or exceptions.

D. Audience knowledge

Experts may understand compact terminology and matrices.

Beginners often need:

Definitions.
Examples.
More explanatory transitions.
Fewer simultaneous concepts.
E. Production cost

The assistant should consider whether the visual provides enough additional value to justify its creation.

3.3 When a visual is not worth it

Do not create a visual merely because the workflow supports image generation.

A visual is probably unnecessary when:

It repeats the caption almost verbatim.
It contains only a decorative quote.
It introduces generic stock imagery unrelated to the argument.
The idea can be understood faster as two sentences.
It forces a nuanced argument into misleading simplifications.
It makes accessibility harder without improving comprehension.

Recommended default: If a visual does not materially improve understanding, memorability or reference value, publish text only.

4. Single-image posts where the image carries the message
   4.1 The central design principle

A successful information-bearing image should communicate its main proposition within a brief glance.

The reader should be able to identify:

The subject.
The principal conclusion.
The relationship between the elements.
The intended practical takeaway.

This does not require every detail to be understood immediately.

The first glance should establish relevance. Additional attention should reward the reader with substance.

4.2 One image, one principal message

Consider the topic of risk-based software testing.

Weak headline:

Risk-Based Testing

Stronger headline:

Test the failures that matter most, not simply the features used most often.

The second version communicates a proposition rather than merely naming a subject.

The rest of the image can explain how likelihood and impact influence prioritization.

4.3 Information hierarchy

A robust image generally contains:

Headline: The conclusion or central question.
Primary visual: The comparison, process or relationship.
Supporting labels: Information necessary to interpret the visual.
Qualification: An important assumption or limitation.
Source: Where the information comes from.
Brand identity: Present but subordinate.

Branding should not compete with the main message.

4.4 How much text?

There is no reliable universal word-count threshold for single-image posts.

A practical starting point for a 1080 × 1350 px graphic is:

Headline: approximately 5–15 words.
Supporting labels: short phrases.
Explanatory text: only what is needed.
Source and qualifications: concise but legible.

These are design heuristics, not empirically established performance thresholds.

A checklist may legitimately contain more words than a comparison diagram.

The correct question is not "Does this image contain fewer than 30 words?"

It is:

Can the intended reader understand the image comfortably at its actual displayed size?

4.5 Useful single-image types
Type What it should contain Common failure
Process Steps, order, decisions and outputs Decorative arrows without meaningful relationships
Comparison Explicit criteria and comparable alternatives Unequal or misleading comparisons
Number with context Metric, unit, period, population and source Large number without denominator
Checklist Actionable items and clear scope Generic advice with no operational detail
Matrix Defined axes and meaningful categories Arbitrary quadrants
Annotated example Realistic example with explanatory callouts Too many annotations
Quote Accurate attribution and relevant context Generic motivational quotation
Process example

Headline: Four decisions before automating a test.

Visual:

Is the behavior stable?
Is the risk significant?
Is the result objectively verifiable?
Will automation reduce total effort?

The graphic should make clear that a negative answer may change the recommended action.

Comparison example

Headline: Three ways to prioritize regression tests.

Columns:

Business criticality.
Historical defect frequency.
Change impact.

Rows:

What it measures.
When it helps.
Main limitation.

The comparison becomes useful because it supports an actual decision.

Number-with-context example

Weak:

37% improvement

Better:

Median test execution time fell by 37% across 24 regression runs after parallelization.

Include the measurement period and baseline where available.

The assistant must never invent a numerical result to make an image more persuasive.

Checklist example

Headline: Before publishing an AI-generated technical explanation.

Verify factual claims.
Check source dates.
Separate requirements from recommendations.
Review numerical calculations.
Test examples.
Confirm accessibility.

This can stand alone as a reference.

4.6 Sources and branding

Sources should be:

Specific.
Legible.
Close to the relevant claim where possible.
Clearly distinguished from the author's interpretation.

For a complex source, a short source line may identify the organization, document and year.

The full reference can appear in the post text.

Branding should establish ownership without consuming the space needed for the information.

5. Document posts
   5.1 What makes a document worth swiping through?

A document should offer something that cannot be delivered equally well as a single image or concise text.

Typical reasons include:

Progressive explanation.
Multiple examples.
A structured decision framework.
A reusable checklist.
A sequence of dependent steps.
A compact reference guide.

A document should not be an article broken into arbitrary rectangles.

5.2 Recommended dramaturgy

A strong default structure is:

Page 1: Cover

Communicate:

The subject.
The specific benefit.
The intended reader, if relevant.

Example:

Risk-Based Testing
Six decisions that make test prioritization defensible

Avoid vague promises such as "Everything you need to know."

Page 2: The problem

Explain why the issue matters.

Example:

Testing everything equally is rarely possible. Prioritization is unavoidable, whether explicit or not.

Page 3: The central insight

Present the organizing principle.

Example:

Prioritize by risk, then refine using change impact and available evidence.

Pages 4–7: Explanation

Introduce the components individually.

Each page should answer a meaningful question.

Page 8: Worked example

Show the framework applied to a realistic case.

Page 9: Limitations

Explain where the framework may fail or require adaptation.

Page 10: Reference summary

Provide a concise decision checklist that remains useful when saved.

This ten-page structure is a practical template, not a statistically established optimum.

5.3 Number of pages

A useful starting framework:

Purpose Suggested length
Simple comparison 3–5 pages
Short explainer 5–7 pages
Practical framework 7–10 pages
Detailed tutorial 10–15 pages
Extensive reference 15+ pages, if justified

These are editorial ranges.

There is no convincing public evidence that one page count consistently maximizes LinkedIn reach, saves or completion.

Recommendation: Use the fewest pages that preserve the intended value and legibility.

5.4 Text per page

A useful starting point is:

Cover: approximately 5–20 words.
Main explanatory page: approximately 20–60 words.
Detailed reference page: potentially more.
Summary page: enough information to be independently useful.

Again, these are production heuristics.

A technical table may require more text than a narrative page.

The assistant should evaluate rendered readability rather than enforcing a universal word limit.

5.5 Page rhythm

A good document alternates between different cognitive tasks.

For example:

Bold proposition.
Short explanation.
Diagram.
Worked example.
Comparison.
Important exception.
Summary.

This is more useful than mechanically alternating background colors.

Repeated page types help readers recognize structure.

However, excessive repetition can make every page look interchangeable.

5.6 Swipe cues and page numbers

Page numbers are useful because they communicate:

Position.
Progress.
Total length.

A simple "3 / 10" is usually sufficient.

Swipe cues can help readers recognize that additional pages exist.

However, there is no strong evidence that adding "Swipe →" universally improves performance.

The assistant should include such cues only when the interface or design makes progression insufficiently obvious.

5.7 The closing page

The final page should deliver value, not merely request engagement.

Good closing-page options:

A complete checklist.
A decision tree.
A summary of the framework.
Three implementation steps.
A concise reference table.

A question or invitation to discuss may follow, but should not replace the substantive conclusion.

5.8 Saved-reference value

A document becomes more valuable when readers can return to it without reconstructing the original context.

For example, a document about AI-assisted testing should contain:

Clear terminology.
Actionable criteria.
Relevant assumptions.
Examples.
Limitations.
Source information.

A document that consists mainly of motivational statements may be engaging but has limited reference value.

5.9 Mobile legibility

The assistant should test each page at a realistic smartphone display size.

Important checks:

Is the headline readable?
Are table labels legible?
Can diagrams be understood without zooming?
Are source lines readable?
Is there sufficient contrast?
Are the margins safe?
Does the page still make sense without animation?

A useful engineering approach is to render each page at a narrow mobile-preview width and inspect it automatically for clipping, while also requiring visual review for complex content.

The assistant should be allowed to split a page when the information becomes too dense.

6. Division of labor between visual and post text
   6.1 The central tension

The visual and caption should complement each other.

But readers may encounter only one component.

Some readers:

See the image but do not expand the caption.
Read the caption without examining the document.
Use a screen reader.
Cannot download the PDF.
Encounter the content through a repost or screenshot.

Therefore, complete separation of information is not always desirable.

The solution is functional complementarity with essential redundancy.

The two components may perform different roles, but both should preserve the core message.

6.2 Five useful models
Model A: Framework + interpretation

Visual: A decision framework.

Text: Why the framework matters and how the author uses it.

Example:

Image headline:
"Four questions for prioritizing software tests."

Caption:

Test prioritization is often presented as a purely technical exercise. In practice, it also requires explicit agreement about business consequences.

The four questions in the graphic provide a starting point. I would add one rule: document who accepts the remaining risk.

Without that decision, prioritization can become an undocumented transfer of responsibility.

The image provides the framework. The caption adds professional interpretation.

Model B: Evidence + consequence

Visual: A sourced quantitative comparison.

Text: The implications.

Example:

Visual: A comparison of defect-detection results across several approaches, using real, verified data.

Caption:

The difference between these approaches matters less than the circumstances in which each was evaluated.

Before adopting the highest-scoring method, examine the test environment, defect types and operational cost.

A benchmark is evidence about a specific experiment, not a universal implementation recommendation.

Model C: Procedure + personal experience

Visual: A practical checklist.

Text: A lesson learned from applying it.

Example:

Visual: "Six checks before deploying an AI coding assistant."

Caption:

The difficult part of evaluating coding assistants is rarely generating a demonstration.

It is establishing what the organization can verify consistently.

The checklist focuses on operational questions that should be answered before a tool becomes part of a regulated development process.

Model D: Comparison + counterexample

Visual: A matrix comparing alternatives.

Text: A case where the preferred alternative fails.

Example:

Visual: "When to use unit, integration and end-to-end tests."

Caption:

Test pyramids are useful, but they can become misleading when treated as fixed numerical targets.

In systems dominated by external interfaces, integration risk may justify a different balance.

The matrix provides a starting point, not a mandatory distribution.

Model E: Reference + discussion

Visual: A complete reference document.

Text: A question about application.

Example:

Document: "Seven questions for evaluating AI-generated test cases."

Caption:

The document provides a review checklist for teams evaluating AI-generated test cases.

Its central principle is that plausible-looking tests are not necessarily meaningful tests.

Which review criterion is most difficult to apply consistently in your environment?

The question is relevant because the document already delivers the promised value.

6.3 Accessibility requirements
Single images

Generate alternative text that communicates:

The central message.
The important relationships.
The meaningful data.
Any qualifications needed to interpret the image.

Avoid descriptions such as:

An infographic about testing.

Prefer:

A four-step decision framework for test prioritization. First assess business impact, then failure likelihood, change exposure and available test evidence. High-impact, high-likelihood failures receive priority.

The description should reflect the actual visual.

Complex diagrams

A short alt-text field may be insufficient.

Provide:

A concise alt description.
A longer textual explanation when necessary.
The essential conclusion in the caption.
Documents

The assistant should aim for:

Selectable text.
Logical reading order.
Meaningful headings.
Document language metadata.
Accessible tables.
Descriptions of meaningful graphics.
Sufficient contrast.
A concise text summary in the post.

The accessibility of a PDF must be tested, not inferred from its appearance.

Essential redundancy

A useful rule:

The caption must state the central conclusion even when the visual contains the full explanation.

This does not mean duplicating every page.

It means that readers who cannot access the visual should still understand the subject, conclusion and practical relevance.

7. Series of separate posts
   7.1 When a series is preferable

A series is useful when a theme contains multiple questions that can each support a complete post.

Example:

Theme: AI in software testing.

Possible posts:

Where AI-generated test cases help.
Why plausible tests can still be weak.
How to evaluate test coverage.
How to validate generated assertions.
How to document human review.

Each topic is independently valuable.

A single document containing all five may also work, but the series allows separate discussion and deeper treatment.

7.2 Series versus document
Criterion Document Series
Reading experience Continuous Distributed over time
Context Shared across pages Must be reintroduced
Discussion Primarily around one post Separate discussion per topic
Reference value Often high Distributed
Publishing effort One publication Multiple publications
Dependence on order Can be sequential Should be minimal
7.3 Naming and numbering

A recognizable naming convention helps.

Example:

AI Testing Decisions
Part 3: Evaluating Generated Assertions

However, the title should remain understandable without the series label.

Avoid:

Part 3 of 7: The Next Step

Prefer:

Why AI-Generated Assertions Need Independent Review
AI Testing Decisions, Part 3

The substantive headline comes first.

7.4 Each post must stand alone

Every installment should contain:

Its own problem.
Its own explanation.
Its own conclusion.
Any necessary definitions.
Relevant sources.

References to previous installments can provide optional context.

They must not be required for understanding.

7.5 Spacing

There is no convincing universal evidence establishing the ideal interval between series installments.

A practical starting point is one or two installments per week, depending on the account's normal publishing frequency.

The important consideration is consistency without repetition.

The assistant should avoid producing several nearly identical posts merely to fill a publishing schedule.

8. Hooks and credibility
   8.1 What a good expert hook does

A strong hook establishes relevance without withholding essential information.

It can:

Identify a practical problem.
Challenge an assumption.
State a consequential finding.
Present a useful distinction.
Introduce a decision.
Explain an unexpected limitation.
Weak versus stronger hooks
Weak Stronger
Five tips that will change your testing forever Five questions to answer before automating a regression test
Nobody talks about this AI problem AI-generated tests can pass while checking the wrong behavior
You won't believe this result Why the benchmark result changed after controlling for test complexity
The ultimate guide to software quality A practical framework for prioritizing quality risks
Stop doing this immediately When full regression testing creates more cost than value

The stronger examples make a specific intellectual promise.

They do not depend on exaggerated emotion.

8.2 Credibility through specificity

Credible professional content identifies:

The population or system being discussed.
The relevant conditions.
The evidence.
The limitations.
The practical implication.

Compare:

AI improves testing productivity by 40%.

with:

In this controlled internal evaluation, the team completed the specified test-design tasks 40% faster. The result does not establish equivalent gains for maintenance or defect detection.

The second statement is more useful because it defines what the number means.

8.3 Separating evidence from opinion

The assistant should distinguish:

Evidence:
A source reports an observed result.

Interpretation:
The author explains what the result may mean.

Recommendation:
The author proposes an action.

Example:

Evidence: The study observed higher engagement for document posts.

Interpretation: Documents may be particularly suitable for structured educational material.

Recommendation: Test documents against single-image posts for comparable topics before changing the publishing strategy.

This distinction is particularly important for regulated industries.

8.4 What makes content look AI-generated?

Common warning signs include:

Generic introductions.
Unnecessary enthusiasm.
Repeated rhetorical structures.
Excessive emojis.
Vague claims of transformation.
Unsubstantiated statistics.
Artificially balanced lists.
Repeated "not X, but Y" constructions.
Generic illustrations unrelated to the subject.
Decorative diagrams that contain no real relationships.
Conclusions that merely restate the headline.

These are editorial warning signs, not scientifically validated AI-detection criteria.

Human writers also use these patterns.

The assistant should not attempt to appear human through artificial anecdotes or invented personal experience.

Instead, it should improve specificity.

Practical anti-genericity test

Before publication, ask:

Could this post be published unchanged by almost any company?
Does it contain a concrete observation or useful distinction?
Is the central claim supported?
Does the example genuinely illustrate the argument?
Is the conclusion more informative than the headline?

If the answer to the first question is yes, the post probably needs more substance.

9. Cultural and language differences
   9.1 Avoid treating cultures as fixed writing styles

Differences between German-speaking and international B2B communication are real enough to consider during localization, but they should not be converted into rigid national stereotypes.

Industry, seniority, company culture and audience expectations may matter more than nationality.

The evidence base for universal platform-specific language preferences is weak.

The following are editorial starting hypotheses, not proven engagement laws.

9.2 German-speaking B2B audiences

For technical and regulated professional audiences in Germany, Austria and Switzerland, a useful default may emphasize:

Precise terminology.
Explicit assumptions.
Verifiable claims.
Clear distinctions between requirements and recommendations.
Moderate self-promotion.
Practical examples.
Reserved emoji usage.

Example:

KI-generierte Testfälle: Drei Risiken bei der Bewertung

Ein plausibel formulierter Testfall ist noch kein Nachweis für eine ausreichende Prüfung.

Entscheidend sind unter anderem die fachliche Relevanz, die Qualität der Assertions und die Nachvollziehbarkeit der Testabdeckung.

This is more suitable for many technical audiences than:

🚀 KI revolutioniert das Testing! Diese drei Geheimnisse musst du kennen! 🔥

The distinction is one of professional positioning, not a claim that German audiences universally dislike enthusiasm.

9.3 International English-language B2B audiences

English-language professional communication may tolerate more direct self-positioning in some markets.

Example:

Three ways AI-generated test cases can mislead a review team.

The problem isn't always incorrect code. Sometimes the test runs successfully but verifies the wrong requirement.

This is direct without becoming sensational.

For global audiences, avoid assuming that idioms, humor or culturally specific references will translate well.

9.4 Information density

German-language technical content can require more horizontal space than an English equivalent.

The assistant should account for:

Longer compound words.
Different line breaks.
Expanded translations.
Technical terminology.
Abbreviations that may not transfer.
Different punctuation conventions.

A layout that works in English may fail in German.

The correct workflow is to localize the content before finalizing the visual layout.

Do not simply translate text into fixed boxes.

9.5 Emojis

There is insufficient reliable evidence to prescribe a universal emoji count for German-speaking or international B2B audiences.

Recommended approach:

Use emojis only when they contribute meaning or navigation.
Avoid substituting emojis for precise terminology.
Do not rely on color-coded emojis alone.
Consider screen-reader pronunciation.
Respect the brand's established voice.

For technical content, a clear heading and well-structured text are usually more important than decorative symbols.

9.6 Localization beyond translation

The assistant should localize:

Date formats.
Decimal separators.
Units.
Regulatory references.
Examples.
Terminology.
Formality.
Audience assumptions.

For example, a post about software regulation aimed at EU medical-device manufacturers should not casually substitute US regulatory terminology.

The underlying message can remain consistent while the examples and source references change.

10. Checklists
    10.1 Single-image post checklist

Ordered by importance.

Content and accuracy
The image communicates one principal message.
The headline states a meaningful proposition.
The content is factually correct.
Numbers include appropriate context.
Sources are identifiable.
Important qualifications are preserved.
The visual representation is not misleading.
Comprehension
The message is understandable without opening a website.
The visual structure improves understanding.
Labels explain the relationships.
The main conclusion is apparent quickly.
Unnecessary decorative elements are removed.
Readability
Text is readable on a smartphone.
Contrast is sufficient.
Important elements are not close to crop boundaries.
The image works at its intended aspect ratio.
The rendered version has been inspected.
Caption and accessibility
The caption adds context, interpretation or experience.
The caption states the essential conclusion.
Alternative text communicates the visual's meaning.
The source information is accessible.
The post is understandable without relying on color alone.
Branding and publication
Branding is recognizable but unobtrusive.
The visual follows the brand's actual design rules.
The platform's file requirements are satisfied.
The post has a clear, relevant opening.
The final asset has been checked after export.
10.2 Document post checklist

Ordered by importance.

Substance
The document delivers a complete, useful result.
Every page contributes meaningful information.
The content is accurate and sourced.
Important caveats are included.
The document is not merely a fragmented article.
The final page provides a useful conclusion or reference.
Structure
The cover communicates a specific benefit.
The progression is logical.
Each page has a clear purpose.
Examples appear where needed.
The document contains no unnecessary filler pages.
The length is justified by the content.
Page numbers are consistent.
Mobile usability
Every page is readable on a phone.
Tables and diagrams remain understandable.
No text is clipped.
Margins are sufficient.
Visual hierarchy is consistent.
Dense pages are broken up when necessary.
The complete document has been visually inspected.
Caption and accessibility
The caption explains why the document matters.
The caption states its main conclusion.
The caption does not merely repeat the pages.
The PDF has meaningful reading order.
Text is selectable where possible.
Relevant graphics have accessible descriptions.
Document language and metadata are appropriate.
The document title is descriptive.
Technical validation
File type is supported.
File size is within platform limits.
Page count is within platform limits.
Page dimensions are consistent.
Fonts and graphics render correctly.
Source links are appropriate and functional.
The uploaded result has been reviewed.

The platform and performance evidence supports a key distinction: LinkedIn documents are useful for structured reference content, but the available studies do not justify treating them as a universal reach-maximizing format. I’m checking concrete public examples and the remaining source details before completing the report.---

11. Real public examples: What to learn from existing posts

The following are real, publicly accessible LinkedIn posts, rather than invented examples or design templates.

They illustrate different approaches. Their inclusion is not evidence that they outperform other posts. In several cases, the strongest lesson concerns a particular element, not the entire publication.

Example 1: An operational checklist with prioritization

Author: Daniel O'Sullivan
Post: IVR Quick-Wins Checklist
Published: 2025
Format: 16-page LinkedIn document

The post presents 14 practical improvements to interactive voice response systems. Each item includes an expected impact.

Why it is useful:

It addresses a specific operational audience.
It promises immediately applicable improvements.
It helps readers prioritize rather than merely collect ideas.
The document has a clear reference purpose.

What the AI assistant should learn: For practical B2B documents, pair each recommendation with a decision-relevant attribute such as expected impact, effort, risk or prerequisites.

Limitation: The post also points to a separate printable PDF. For the proposed assistant, the in-feed document should contain the complete essential checklist.

Example 2: A multi-part framework in one document

Author: Alex Turkovic
Post: Hospitality Engine Framework
Published: September 2026
Format: 11-page document

The post addresses the difficulty of making every customer feel individually recognized and introduces a four-part customer-experience framework.

Why it is useful:

The opening identifies a recognizable operational constraint.
The document promises a structured response.
The four-part organization creates a clear reason for using multiple pages.

What the assistant should learn: A document works well when its sections form a coherent system.

Limitation: The post references a broader masterclass. The assistant should ensure that the in-feed explanation remains independently useful.

Example 3: A specific technical framework

Author: Wicflow
Post: Four-Step AI Sales Infrastructure Framework
Published: April 2026
Format: LinkedIn document post

The post challenges the vague use of the phrase "AI Sales Infrastructure" and organizes its alternative around four components.

Why it is useful:

It begins with a terminology problem.
It distinguishes a simple automation from a more complete operating system.
It provides a finite conceptual structure.
The caption previews the components before asking readers to examine the document.

What the assistant should learn: Expert content becomes more credible when it defines a disputed concept and explains its constituent parts.

Limitation: Claims such as "non-negotiable pillars" require justification. A framework should not be presented as universal merely because it has four components.

Example 4: A technical checklist with an explicit principle

Author: Marcia D. Williams
Post: Master Production Schedule Checklist
Published: May 2026
Format: Infographic-based post

The post addresses master production scheduling and provides 12 checks, including demand forecasting, production capacity, inventory policies, bills of materials and supplier risks.

Why it is useful:

The topic is specific.
The checklist is operational.
It uses recognized supply-chain terminology.
It connects planning activities with execution reliability.

What the assistant should learn: A useful expert infographic should contain domain-specific checks, not generic advice.

Limitation: Twelve detailed checks may create substantial visual density. The assistant should test whether a single image remains readable or whether a document would serve readers better.

Example 5: Turning research into an explanatory document

Author: Alireza Qolami
Post: LinkedIn Algorithm Report Q3 2025
Published: December 2025
Format: Document-style slide deck

The author describes extracting findings from an existing report and turning them into a more accessible slide sequence.

Why it is useful:

It demonstrates a realistic repurposing workflow.
It identifies a source document.
It attempts to convert research into actionable information.
It shows how AI can assist with restructuring existing material.

What the assistant should learn: Repurposing should involve selecting, interpreting and reorganizing information, not merely shortening paragraphs.

Important limitation: The post repeats specific algorithm-performance claims. Such claims should not be accepted without independently checking the underlying study and methodology.

Example 6: A single-image design checklist

Author: Muhammad Shahmeer
Post: Ten Design Checks for Cheatsheets and Infographics
Published: 2026
Format: Checklist-oriented visual content

The post addresses hierarchy, scannability, whitespace, consistency, contrast and testing with unfamiliar readers.

Why it is useful:

The advice is organized as practical checks.
It addresses observable design properties.
It emphasizes comprehension over decoration.
It gives readers a reusable review structure.

What the assistant should learn: Visual quality assurance can be translated into explicit checks.

Limitation: The author's experience is practitioner evidence, not a controlled study proving that the checklist improves engagement.

Example 7: A text-first post that already delivers value

Author: Ricky Waters
Post: Twelve Types of LinkedIn Posts
Published: June 2026
Format: Text-based educational post

The post identifies 12 content approaches and briefly explains their purposes.

Why it is useful:

The list is available directly in the feed.
Each item has a recognizable function.
Readers do not need to download anything.
It demonstrates that a visual is not always necessary.

What the assistant should learn: If a structured text post is already readable and useful, converting it into a document may add production cost without adding information value.

Synthesis from the examples

The strongest transferable patterns are:

Address a recognizable problem.
Make a specific promise.
Deliver substantive information.
Use structure to reduce cognitive effort.
Include enough context for independent use.
Make the output reusable.
Avoid making another resource necessary to obtain the promised value.

These patterns are editorial observations, not demonstrated causal performance factors.

12. Implementation recommendations for the AI assistant

Although the requested report focuses on communication and design, the findings imply a practical architecture.

12.1 Separate content planning from rendering

The assistant should not immediately generate an image after receiving a topic.

Instead, use a staged process.

Stage 1: Understand the source material

Extract:

Main subject.
Intended audience.
Central conclusion.
Supporting arguments.
Evidence.
Qualifications.
Practical implications.
Relevant examples.
Source references.

When the input is a finished article, preserve its factual meaning while removing dependencies on the original page.

Stage 2: Identify the information structure

Classify the material as:

Argument.
Comparison.
Process.
Checklist.
Framework.
Quantitative finding.
Worked example.
Narrative.
Reference material.

Multiple structures may coexist.

Stage 3: Select the format

Choose text, single image, document or series according to information requirements.

Do not optimize format selection exclusively for expected engagement.

Stage 4: Design the content relationship

Assign responsibilities to:

The visual.
The caption.
The accessibility description.
The document title.
The source metadata.
Stage 5: Generate the assets

Produce:

Final caption.
Visual content.
Platform-specific export.
Alternative text.
Document title, if applicable.
Source information.
Stage 6: Validate

Check:

Factual accuracy.
Source consistency.
Completeness.
Legibility.
Accessibility.
Brand compliance.
Platform constraints.
12.2 Recommended internal content model

A useful representation could include:

Field Purpose
topic Subject
audience Intended readers
core_message Central conclusion
content_type Argument, process, comparison, etc.
evidence Supporting sources and claims
limitations Important qualifications
format Text, image, document or series
visual_structure Content organization
caption_role Context, interpretation, example, etc.
accessibility_summary Essential nonvisual explanation
language Output language
locale Regional conventions
brand_profile Voice and visual constraints
platform Destination
validation_results Quality checks

The system should store content separately from its rendered appearance.

That makes it possible to reuse the same verified information across languages, brands and platforms without reproducing the same layout.

12.3 Recommended quality gates

Before allowing publication, require five approvals.

Gate 1: Substance

Does the post deliver a complete, useful idea?

Gate 2: Evidence

Are claims supported and qualifications preserved?

Gate 3: Format

Does the chosen format improve communication?

Gate 4: Accessibility

Can readers obtain the essential information without seeing the visual?

Gate 5: Rendering

Does the final asset work on the destination platform?

A post should fail validation if it contains an attractive graphic but lacks a meaningful conclusion.

12.4 Evaluate the assistant using controlled comparisons

The most useful next research step is not another broad benchmark study.

It is an evaluation of the assistant's own output.

For example, create comparable content on the same topics in three formats:

Text only.
Single image.
Document.

Compare performance within similar audiences and publishing conditions.

Measure:

Impressions.
Engagement rate.
Saves, where available.
Substantive comments.
Production time.
Editorial corrections.
Reader comprehension.
Accessibility defects.

Use repeated observations rather than selecting the best-performing individual post.

Where possible, evaluate comprehension independently of social media engagement.

A post that generates fewer reactions but communicates a technical concept more accurately may be the better product.

13. Evidence gaps and research priorities

Several important questions remain insufficiently answered by public evidence.

Question Evidence status Recommended response
Do documents cause greater reach than equivalent text posts? Weak Test with comparable content
What is the optimal number of document pages? Weak Optimize for completeness and readability
Does adding a swipe cue increase completion? Weak Treat as a testable design hypothesis
Does 4:5 outperform 1:1 on LinkedIn? Insufficient causal evidence Choose based on readability and layout
How much text should an infographic contain? No universal threshold Test at actual display size
Do saves influence distribution? Exact causal contribution not established Measure saves as a utility indicator
Do external links reduce reach? Conflicting observational evidence Avoid categorical rules
Do emojis improve B2B performance? Weak and context-dependent Follow audience and brand voice
Are German audiences less receptive to personal storytelling? Insufficient generalizable evidence Test audience-specific preferences
Does an accessible PDF perform differently? Limited public evidence Treat accessibility as a requirement regardless

The assistant should distinguish evidence-backed requirements, professional design heuristics and unverified performance hypotheses in its own decision-making.

14. References

The following references use APA-style formatting. Publication dates are given where identifiable. Undated platform documentation is marked n.d. All sources were consulted on 24 December 2026.

Official platform documentation

LinkedIn. (n.d.). Upload and share documents on LinkedIn. LinkedIn Help. Retrieved December 24, 2026, from https://www.linkedin.com/help/linkedin/answer/a518909

LinkedIn. (2026). Share photos on LinkedIn. LinkedIn Help. Retrieved December 24, 2026, from https://www.linkedin.com/help/linkedin/answer/a527229/sharing-photos-or-videos

LinkedIn. (n.d.). Share videos on LinkedIn. LinkedIn Help. Retrieved December 24, 2026, from https://www.linkedin.com/help/linkedin/answer/a7486279

LinkedIn. (n.d.). Add alternative text to images for accessibility. LinkedIn Help. Retrieved December 24, 2026, from https://www.linkedin.com/help/linkedin/answer/a524017

Mastodon. (2026, July 8). Posting to your profile. Mastodon documentation. https://docs.joinmastodon.org/user/posting/

Mastodon. (2026, May 1). Media API methods. Mastodon documentation. https://docs.joinmastodon.org/methods/media/

Accessibility guidance

World Wide Web Consortium. (2026, April 8). Images tutorial. Web Accessibility Initiative. https://www.w3.org/WAI/tutorials/images/

World Wide Web Consortium. (2026, April 8). Complex images. Web Accessibility Initiative. https://www.w3.org/WAI/tutorials/images/complex/

World Wide Web Consortium. (2024, May 13). An alt decision tree. Web Accessibility Initiative. https://www.w3.org/WAI/tutorials/images/decision-tree/

Research and benchmark studies

Bravo, C. (2025, April 8). What works on LinkedIn in 2025? We analyzed 577,180 posts to find out. Metricool. https://metricool.com/linkedin-trends-study-2025/

Metricool. (2025). 2025 social media study [Research report]. https://metricool.com/social-media-study-2025/

Romero, I. (2025, January 30). 2025 social media study: Trends report and previous study comparison. Metricool. https://metricool.com/social-media-study-2025/

Radulescu, A. (2026, August 31). LinkedIn carousel: Performance data, tips and best practices. Socialinsider. https://www.socialinsider.io/blog/linkedin-carousel/

Lok, M. (2026, April 6; updated October 21, 2026). Why LinkedIn carousels get more engagement: Data, psychology, and format. SlideDrift. https://slidedrift.com/blog/why-linkedin-carousels-get-more-engagement

Oladipo, T. (2024, March 27). I posted LinkedIn carousels for a week: Here's what happened. Buffer. https://buffer.com/resources/linkedin-carousels-experiment/

Marketing Tech News. (2025, May 13). The LinkedIn ecosystem in 2025: Data from Metricool's industry report. https://www.marketingtechnews.net/news/the-linkedin-ecosystem-in-2025-data-from-metricools-industry-report/

Practitioner examples

O'Sullivan, D. (2025). IVR quick-wins checklist [LinkedIn document post]. LinkedIn. https://www.linkedin.com/posts/danosullivanusa_ivr-quickwins-checklist-carousel-activity-7372268654417256448-HmCg

Turkovic, A. (2026, September 16). Hospitality engine carousel [LinkedIn document post]. LinkedIn. https://www.linkedin.com/posts/alexturkovic_hospitality-engine-carouselpdf-activity-7505988933533642752-PrJe

Wicflow. (2026, April 22). Four-step framework: AI sales infrastructure [LinkedIn post]. LinkedIn. https://www.linkedin.com/posts/wicflow_4-step-framework-ai-sales-infrastructure-activity-7452589516768530432-tpKY

Williams, M. D. (2026, May 1). Bad MPS destroys execution [LinkedIn infographic post]. LinkedIn. https://www.linkedin.com/posts/marciadwilliams_bad-mps-destroys-execution-this-infographic-activity-7455951031814799360-hclD

Qolami, A. (2025, December 10). LinkedIn algorithm report Q3 2025 [LinkedIn document post]. LinkedIn. https://www.linkedin.com/posts/madebyalireza_linkedin-algorithm-report-q3-2025-activity-7404433497765171200-Hu8t

Shahmeer, M. (2026). Ten design checks for cheatsheets and infographics [LinkedIn post]. LinkedIn. https://www.linkedin.com/posts/shahmeerdesigns_ive-designed-1000-cheatsheets-infographics-activity-7460280325470830592-SY6O

Waters, R. (2026, June 5). Twelve types of LinkedIn posts you should share [LinkedIn post]. LinkedIn. https://www.linkedin.com/posts/therickywaters_12-types-of-linkedin-posts-you-should-share-activity-7468617670867746816-xM7Q

Final recommendations

For the proposed AI assistant, I recommend establishing six foundational rules.

Rule 1: Information comes before format

Choose the simplest format that communicates the complete message accurately.

Rule 2: Visuals must have a communicative function

Do not generate an image merely to accompany text.

Rule 3: Documents must reward progression

Every page should add information, demonstrate a relationship or help the reader apply the material.

Rule 4: Caption and visual should be complementary but independently meaningful

Use the caption for context, interpretation, experience or implications. Preserve the essential conclusion for readers who cannot access the visual.

Rule 5: Accuracy and accessibility are publication requirements

Do not sacrifice qualifications, sources, reading order or mobile legibility for engagement-oriented design.

Rule 6: Treat performance recommendations as hypotheses

Use platform studies to inform experimentation, not to impose universal formulas.

The most important product principle is this:

The assistant should optimize for useful understanding within the feed, not for the production of attractive social media assets.

A reader should finish the post knowing something meaningful, understanding a decision more clearly or possessing a practical tool they can apply.

That is the standard against which the text, visual, document structure and format selection should all be evaluated.
