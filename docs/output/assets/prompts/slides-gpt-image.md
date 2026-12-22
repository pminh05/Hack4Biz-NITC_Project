# D01 - 10 prompt tạo ảnh slide bằng ChatGPT

Mỗi khối dưới đây là một prompt hoàn chỉnh cho một slide. Nội dung lấy từ [D01. SLIDES.md](../../D01.%20SLIDES.md); số tiền lấy từ [BUSINESS_CASE.md](../../BUSINESS_CASE.md) và BRD mục D5.

## Cách làm

1. Mở một cuộc trò chuyện mới. Mỗi lần chỉ tạo một slide.
2. Đính kèm vào mỗi prompt: hai logo (`../brand/biziness-wordmark-ink.png`, `../brand/hack4biz-vpbank.png`) và ảnh tham chiếu ghi ở từng slide, trong thư mục `style-reference/`. Ảnh tham chiếu là slide cũ, để giữ đúng nhận diện.
3. Dán prompt. Nếu sai chữ, đừng tạo lại từ đầu. Nhắn: `Change only the text "X" to "Y". Keep everything else.`
4. So từng con số với prompt, kỹ nhất là slide 6, 9 và 10.
5. Slide 5 có bốn khung trắng để trống. Ảnh app thật đặt vào sau, vì ChatGPT vẽ lại giao diện sẽ sai chữ: `cash-flow.png`, `waiting-for-review.png`, `recommended-option.png`, `do-not-borrow.png` trong `.github/readme/src/phones/`.
6. Lưu ảnh thành `slide-01.png` đến `slide-10.png`.

## Slide 1 - What Biziness is

Ảnh tham chiếu: `ref-01-cover.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 1 OF 10
HEADLINE (3 lines, italic on the last three words): "Biziness tells SME owners when to borrow, and when not to"
SUBHEAD (sans, under the headline): "An AI working capital advisor for textile and garment SMEs. It forecasts 26 weeks of cash, compares financing options and says whether to borrow at all."
LOWER LEFT: three short rows separated by hairlines. Left column is a small monospace iris label, right column is sans text.
- "PRIMARY USER" | "SME owner, with the accountant"
- "REVIEWER" | "VPBank relationship manager (RM)"
- "STATUS" | "Working MVP: biziness-six.vercel.app"
BOTTOM SOURCE LINE: "Hack4Biz 2026 · Topic 1: AI Working Capital Financing Agent"
RIGHT 40%: the dark wallet mascot standing on three stacked fabric swatches (cream, lilac, iris) with pinking-cut edges, one saffron thread running from the clasp. Same scene as the reference cover.
```

## Slide 2 - Problem

Ảnh tham chiếu: `ref-02-figures.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 2 OF 10
HEADLINE (one or two lines, italic on "too late"): "SMEs find the cash gap too late to choose well"
TOP ROW: four equal columns separated by vertical hairlines. Each has a very large serif figure and two or three lines of sans text. The first figure is terracotta, the others ink.
- "34%" | "of B2B invoices in textiles and clothing are overdue" | small monospace: "Atradius 2025"
- "40+ days" | "average payment terms in the same sector" | "Atradius 2025"
- "46%" | "of businesses struggle to plan cash flow because of customer payment risk" | "Atradius 2026"
- "66.3%" | "of businesses find bank loan procedures inconvenient" | "VCCI 2023"
BOTTOM ROW: monospace label "WHAT THIS MEANS FOR THE OWNER", then three columns, each with a serif title and one sans sentence.
- "Late warning" | "The gap shows up only when a bill is almost due."
- "Hard to compare" | "Cost, arrival date and conditions sit in different places."
- "Wrong loan" | "Some owners borrow to cover losses, not a timing gap."
BOTTOM SOURCE LINE: "Sources: Atradius Vietnam 2025 (textiles) and 2026 (304 firms, all sectors); VCCI survey, 27 September 2023 (400 firms, all sizes)."
DECORATION: a narrow strip of frayed terracotta fabric at the right edge with one loose saffron thread. Small, away from the text.
```

## Slide 3 - Target user and solution

Ảnh tham chiếu: `ref-03-photo-table.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 3 OF 10
HEADLINE (one or two lines, italic on "SME owner"): "Five answers for the SME owner, reviewed by the bank"
LEFT 36%: a documentary photo in a Vietnamese garment workshop: the owner, a woman in a cream shirt, and her accountant, a woman in a brown shirt, look at papers together at a table with fabric. Natural window light. No phones, no text in the photo.
UNDER THE PHOTO: three small rows with hairlines, monospace label and sans text.
- "PRIMARY USER" | "SME owner and accountant" (this row has an iris purple background with white text)
- "REVIEWER" | "Bank relationship manager"
- "SPONSOR" | "VPBank"
RIGHT 60%: a two-column table with hairlines. Column headers in small monospace: "THE OWNER ASKS" and "BIZINESS ANSWERS". The questions are in serif, the answers in sans.
- "Will cash run short?" | "A 26-week cash flow forecast"
- "When, how much, how long?" | "First short week, amount, number of weeks"
- "Which options fit?" | "Cost, arrival date and conditions, side by side"
- "Should we borrow at all?" | "Yes, partly, or not now, with the reasons"
- "What do we prepare?" | "Document checklist and latest filing date"
BOTTOM LINE (sans): "Textile and garment SMEs come first: they pay for fabric and labour weeks before customers pay."
```

## Slide 4 - Workflow

Ảnh tham chiếu: `ref-04-steps.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 4 OF 10
HEADLINE (italic on "six steps"): "From consent to decision in six steps"
MAIN AREA: a process diagram with two horizontal lanes.
LANE 1, tall and dominant (75% of the height), thick iris border, lane label on the left in white on iris: "SME OWNER AND ACCOUNTANT · PRIMARY USER". It holds five cards in order from left to right, joined by arrows:
- "1" "Give consent" / "Owner allows access to accounts, invoices and CIC" / tag "HUMAN"
- "2" "Check the figures" / "Accountant confirms seven figures" / tag "HUMAN"
- "3" "See 26 weeks of cash" / "Shown to the owner at once" / tag "AI + RULES"
- "4" "Compare options" / "Tests cost, timing and whether to borrow" / tag "AI + RULES"
- "6" "Decide" / "A plan without a loan, or the best-fit financing" / tag "HUMAN"
LANE 2, short, thin grey border, lane label "BANK RM · REVIEWER". It holds one card placed under the space between cards 4 and 6:
- "5" "Review the advice" / "Send it, or return it with a reason" / tag "HUMAN REVIEW, MANDATORY"
ARROWS: 1 to 2 to 3 to 4 in lane 1. From card 4 down to card 5. From card 5 up to card 6. There is NO direct arrow from 4 to 6.
CARD COLOURS: "AI + RULES" cards are iris purple with white text; "HUMAN" cards are cream paper; card 5 is cream with a thick terracotta border.
BOTTOM: two columns with a vertical hairline.
- "TODAY" | "Figures gathered by hand, the gap found late, options searched one by one."
- "WITH BIZINESS" | "The owner decides weeks before the bill is due."
BOTTOM SOURCE LINE: "Credit appraisal, approval and disbursement stay with the bank, outside the MVP."
```

## Slide 5 - MVP screens (leave the frames empty)

Ảnh tham chiếu: `ref-03-photo-table.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 5 OF 10
HEADLINE (italic on "in the app"): "What the owner sees in the app"
MAIN AREA: four equal columns. In each column: a monospace iris number, a serif title, one line of sans text, and under them ONE EMPTY PANEL.
- "1" "26-week cash flow" / "Shown as soon as the analysis is done"
- "2" "Waiting for review" / "Options stay locked until the RM reviews"
- "3" "Recommended option" / "Amount, cost, arrival date, how to repay"
- "4" "Don’t borrow yet" / "Reasons, and a plan without a loan"
EMPTY PANELS: four identical portrait rectangles, plain flat white #FFFFFF, soft rounded corners, a very light shadow, width to height ratio 1:2. Measured on a 1920x1080 slide, each is 300 wide and 600 high, the top edge is at y=390, and the left edges are at x=140, 580, 1020 and 1460. Leave them completely empty: no phone, no interface, no text, no icon. Real screenshots are placed there later.
BOTTOM SOURCE LINE: "Real screens of the running app, synthetic data. Try it: biziness-six.vercel.app"
DECORATION: one thin saffron thread passing behind the four panels, visible only in the gaps.
```

## Slide 6 - Results on four cases

Ảnh tham chiếu: `ref-05-cases.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 6 OF 10
HEADLINE (italic on "four different answers"): "Four test cases, four different answers"
MAIN AREA: a table with four rows separated by hairlines and three columns. Column headers in small monospace: "CASE", "WHAT BIZINESS FOUND", "WHAT IT ADVISED". Case names in large serif, other text in sans. Money and percentages in bold terracotta.
- "S1 Distributor" | "Short from the week of 24 December. Needs VND 5.31 billion." | "Borrow: MB secured working capital loan, cost about VND 247 million. VPBank’s closest option costs about VND 38 million more."
- "S2 Mechanical workshop" | "Cash is tied up in unpaid invoices." | "Borrow: VPBank domestic factoring, VND 4.04 billion."
- "S3 Logistics" | "Gross margin of 15.2% cannot cover operating costs of 25.1%." | "Don’t borrow yet. Use a plan without a loan."
- "S4 Garment factory" | "Fabric bill due 23 December 2026. Customer pays 8 March 2027." | "Borrow: VPBank purchase order financing, VND 3.89 billion, repaid by the signed order."
ROW S4 is printed on a wide strip of iris purple woven fabric with a frayed left edge and a saffron running stitch, all its text white, with a small monospace tag "OUR SEGMENT".
BOTTOM SOURCE LINE: "Source: rules engine and end-to-end tests, synthetic competition dataset. Percentages are shares of revenue."
```

## Slide 7 - Architecture and safeguards

Ảnh tham chiếu: `ref-06-architecture.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: dark charcoal canvas #1E1A17 with a very subtle felt texture; all text cream #F3EEE6; hairlines cream at 50% opacity.
- Headline: large high-contrast editorial serif, cream, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 7 OF 10
HEADLINE (italic on "people decide"): "Rules calculate, AI explains, people decide"
TOP: three outlined boxes in a row, joined by arrows from left to right: "Web app · React", "API · Fastify", "Orchestrator · 10 steps". From the last box, one line branches down to the three cards below.
MIDDLE: three large cards, joined by arrows from left to right.
- cream card: "Rules engine" / "Computes forecasts, eligibility, costs and ranking"
- iris purple card, white text: "Bizziz · LLM" / "Turns results into plain language"
- cream card: "Output guard" / "Blocks any number the engine did not compute"
Below, one thin saffron line across the full width.
BOTTOM LEFT (60%): monospace label "SAFEGUARDS", then five short lines in two columns:
"Consent before any data is read"
"Names masked in prompts and logs"
"Every figure opens its source"
"Code-written text if the LLM fails"
"RM review before the owner sees advice"
BOTTOM RIGHT (40%): monospace label "TEST RESULTS", then three large serif figures with small text:
- "13/13" | "checks passed"
- "50/50" | "cash flow answers match"
- "684/684" | "eligibility answers match"
BOTTOM SOURCE LINE: "Core banking, CIC and e-invoice connections are simulated with the competition dataset."
```

## Slide 8 - Value and success metrics

Ảnh tham chiếu: `ref-07-metrics.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 8 OF 10
HEADLINE (italic on "prove"): "What the pilot will prove"
ROW 1, larger (55% of the height), light lilac paper background, monospace iris label "FOR THE SME OWNER AND ACCOUNTANT". Three columns, large iris figures, sans text under each:
- "≥ 21 days" | "of warning before the cash shortage"
- "1 working day" | "to know the need, RM review included"
- "≥ 80%" | "of application files complete the first time"
ROW 2, smaller, plain canvas, monospace label "FOR VPBANK". Three columns, ink figures, sans text under each:
- "≥ 30% less" | "RM preparation time per case"
- "≥ 30% less" | "manual data work per case"
- "≥ 1.3 times" | "as many cases per RM"
UNDER THE ROWS (sans, bold): "These are pilot targets, measured against the manual process. They are not results."
BOTTOM SOURCE LINE: "Benchmarks: Bain 2021, 2 to 8 RM hours per SME application. EY case study, document review from 6–8 hours to 15–30 minutes."
DECORATION: one thin saffron thread with a small loop between the two rows, not crossing any text.
```

## Slide 9 - CapEx, OpEx and benefits

Ảnh tham chiếu: `ref-05-cases.jpg`, `ref-07-metrics.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: warm paper canvas #F0ECE6 with a very subtle paper texture.
- Headline: large high-contrast editorial serif, near-black ink #1E1A17, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 9 OF 10
HEADLINE (italic on "returns"): "What it costs and what it returns"
SUBHEAD (monospace): "BASE CASE FOR VPBANK · VND BILLION"
MAIN AREA: three equal columns separated by vertical hairlines. Each column has a monospace label, a very large serif total, then rows with hairlines (text left, number right-aligned in monospace).
COLUMN 1: "CAPEX, ONE TIME" / total "4.4"
- "Turn the MVP into a product" | "2.0"
- "Connect core banking, CIC, e-invoices" | "1.6"
- "Security, legal review, testing" | "0.8"
COLUMN 2: "OPEX PER YEAR AT FULL USE" / total "1.96"
- "Maintenance" | "1.20"
- "RM review time" | "0.50"
- "Hosting and LLM tokens" | "0.26"
COLUMN 3, iris purple woven fabric background, white text: "BENEFITS PER YEAR AT FULL USE" / total "10.3"
- "RM hours saved: 9,180 hours, 5.2 FTE" | "2.2"
- "Additional income: 306 new facilities" | "8.1"
BOTTOM: two columns of small but readable sans text.
- label "PUBLIC SOURCES" | "Nearly 200,000 VPBank business customers (Tạp chí Tòa án, Apr 2026) × 15.3% in manufacturing (White Book 2026). 2 to 8 RM hours per case (Bain, 2021). RM cost VND 428 million a year (VnBusiness, Jul 2026). Margin 1.76% after cost and risk (MBS, Oct 2025)."
- label "OUR ASSUMPTIONS" | "20% of customers have a case each year. 5% of cases become a new facility. Average balance VND 1.5 billion. Team size and effort."
BOTTOM SOURCE LINE: "SME benefits are not counted in the ROI. All inputs: BRD, section D5."
```

## Slide 10 - ROI scenarios and roadmap

Ảnh tham chiếu: `ref-08-dark-roadmap.jpg`

```text
Create ONE finished presentation slide as a single image, 16:9 landscape, 2560x1440 (or the largest 16:9 size available).

PURPOSE: judges read this slide on their own, without a presenter. Clear information comes first; decoration comes second.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter. No rewording, no added or missing words, no invented numbers, no extra captions. English only. Text outside quotation marks is an instruction and must NOT appear on the slide. All text must be sharp and readable at normal size.

STYLE: match the attached reference slides of the same deck exactly.
- Header band: full width, top 10% of the slide, colour #EAE5DF, with a thin terracotta line #AA5433 under it. Top-left: the attached Biziness wordmark, unaltered. Top-right: the attached HACK4BIZ and VPBank logos, unaltered. If the logos are not attached, leave both spots empty.
- Canvas: dark charcoal canvas #1E1A17 with a very subtle felt texture; all text cream #F3EEE6; hairlines cream at 50% opacity.
- Headline: large high-contrast editorial serif, cream, left-aligned, with only the marked words in italic.
- Body: clean humanist sans. Labels, step numbers and source lines: small monospace.
- Accents: iris purple #4B2BC4, terracotta #B8593F for key figures, saffron #E9A820 only as a real yarn thread.
- Materials: photographed fabric with frayed or pinking-cut edges, cut paper, felt, one saffron yarn. Soft natural light. Keep them at the edges; they never sit behind text.
- Mascot: a rounded wallet with two vertical slit eyes and a clasp with one dot. Use it only where the slide asks for it.
- Thin grey hairlines separate rows and columns. Generous margins of 4%. No page number, no gradients, no glossy 3D, no stock icons, no watermark.

SLIDE 10 OF 10
HEADLINE (italic on "25 months"): "The base case pays back in 25 months"
LEFT 58%: a table with hairlines, numbers right-aligned in monospace. Header row: "THREE YEARS, VND BILLION" | "LOW" | "BASE" | "HIGH". The "BASE" column has an iris purple background.
- "CapEx" | "7.5" | "4.4" | "3.1"
- "OpEx" | "7.5" | "5.1" | "4.1"
- "Benefits" | "3.9" | "15.5" | "31.5"
- "NPV at 12%" | "−10.5" | "3.4" | "17.8"
- "ROI" | "−74%" | "63%" | "340%" (this row is larger and bold)
- "Payback" | "Not in 3 years" | "25 months" | "12 months"
RIGHT 38%: monospace label "WHAT CHANGES (LOW / BASE / HIGH)", then four rows with hairlines:
- "Customers with a case" | "15 / 20 / 25%"
- "New facilities per case" | "3 / 5 / 7%"
- "RM hours per case" | "2 / 5 / 8"
- "Adoption, years 1 to 3" | "20 / 50 / 80% in all"
On the clear space above this block, the small cream felt wallet mascot sits with one saffron thread.
BOTTOM: three columns separated by vertical hairlines, monospace number and serif title, sans text.
- "01" "Pilot" | "Textile and garment SMEs. Prove the targets."
- "02" "Integrate" | "CIC, core banking and e-invoices."
- "03" "Roll out" | "Other manufacturing SMEs. NPV turns positive at about 21,500 customers."
BOTTOM SOURCE LINE: "3 years after go-live, 12% discount rate, 1,760 hours per FTE. Try it: biziness-six.vercel.app"
```
