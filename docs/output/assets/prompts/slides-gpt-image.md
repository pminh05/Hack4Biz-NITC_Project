# D01 - Image prompts for GPT Image (10 slides)

One prompt per slide. Each prompt is complete on its own: the brand, the frame and the slide copy are all inside it, so paste one prompt into one image request and you get one finished slide.

## Before you start
1. Replace the two placeholders: `<TEAM NAME>` (slide 1) and `<VIDEO LINK>` (slide 10). Everything else is final copy from `D01. SLIDES.md`.
2. Attach the two logos to every request, from `assets/brand/`: `biziness-wordmark-ink.png` and `hack4biz-vpbank.png`. The model cannot redraw them faithfully. If you cannot attach them, the prompt tells the model to leave both spots empty, and you place the logos afterwards.
3. Settings: the newest GPT Image model, quality "high", 16:9 if offered (otherwise the widest size, then crop to 16:9). One slide per request.
4. Stay in one conversation. After slide 1 is good, attach it to the next requests as a style reference and add: "Match the style, frame and type of the attached slide."
5. Check every string against the quotes. If one word is wrong, ask for an edit of that word only ("change only the text X to Y, keep everything else") instead of regenerating the slide.

Source of every number and sentence: `D01. SLIDES.md`. The market figures and their sources are from D02 section A1.

---

## Slide 1 - Title

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 1 OF 10 - TITLE
PAGE COUNTER: "1 / 10".
LAYOUT: title slide, large and airy. Left 60%: text. Right 40%: a quiet illustration.
- Small saffron dot, then a small monospace overline: "D01 - PROJECT OVERVIEW".
- Headline, large serif Iris, up to 3 lines: "Biziness: know when to borrow, know when to wait".
- Two short lines of body text underneath, 22 px, ink colour, each with a small Iris bullet:
  "An AI working capital advisor for textile and garment SMEs and their VPBank relationship managers"
  "The relationship manager reviews every piece of advice before the customer sees it"
- Small monospace footer, muted: "<TEAM NAME> - Hack4Biz 2026 - AI Working Capital Financing Agent" and below it "biziness-six.vercel.app".
ILLUSTRATION (right, no text): a minimal flat line chart, a cash line that falls below a dashed zero line and then rises again; the dip area under the zero line tinted Iris #ECE9FB; a thin Iris arc like a small bridge over the dip. Nothing else.
```

## Slide 2 - The problem

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 2 OF 10 - THE PROBLEM
PAGE COUNTER: "2 / 10".
HEADLINE: "The problem: profitable on paper, short of cash".
SUB-LINE (body, 22 px): "A business can have orders and profit, yet run out of cash before its customers pay".
MAIN: a row of four equal stat cards (white fill, hairline border). In each card: a huge number in terracotta serif/mono, a one-line description in ink, and a tiny source line in muted mono. Exactly this content:
1. "34%" - "of B2B invoices in textiles and clothing are overdue" - source "Atradius, Payment Practices Barometer, Vietnam 2025"
2. "46%" - "of Vietnamese SMEs struggle to plan their cash flow" - source "OECD Economic Surveys: Viet Nam 2025; IFC"
3. "30-60 days" - "suppliers typically wait to be paid after delivery" - source "IFC, Viet Nam Supply Chain Finance Program, 17 Mar 2025"
4. "66.3%" - "of businesses find bank loan applications inconvenient" - source "Vietnam Business Insight Survey, H1 2023"
BELOW the cards, an Iris-tint #ECE9FB banner with a small label "In the competition dataset (synthetic, not market data)" and the text: "567 of 613 make-to-order manufacturers fall below zero within 26 weeks. 303 of them qualify for a transaction-based product, and none of those 303 for a collateral loan".
```

## Slide 3 - Who it serves

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 3 OF 10 - WHO IT SERVES
PAGE COUNTER: "3 / 10".
HEADLINE: "Who it serves".
LAYOUT: two columns.
LEFT column (55%), three stacked blocks, each with a bold lead-in and one regular sentence:
  "Primary user" - "the VPBank relationship manager (RM) who advises SME clients"
  "Focus segment" - "textile and garment SMEs. They pay for fabric, labour and subcontracting up front and are paid weeks after delivery, so they run short even with a full order book"
  "Same rules, wider reach" - "other make-to-order manufacturers, such as packaging, machinery, food processing, and wood and furniture"
RIGHT column (45%): a panel titled "Four roles in the app" with four stacked role cards, each with a small flat line icon on the left:
  "Owner" - "gives consent" (sand card)
  "Accountant" - "checks the figures" (sand card)
  "RM" - "reviews the advice" (blue card #E5EBF3, thicker border)
  "Operations" - "tunes the parameters and audits every run" (grey card)
Icons are simple abstract line icons (person outline, calculator, check-shield, sliders). No faces.
```

## Slide 4 - The solution

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 4 OF 10 - THE SOLUTION
PAGE COUNTER: "4 / 10".
HEADLINE: "The solution: one working capital decision, end to end".
LEFT (38%): two short body lines with Iris bullets:
  "Answers: is there a gap, when, how much, which option, borrow or not"
  "Code computes every figure; the LLM explains and never invents one"
RIGHT (62%): two flat app-screen mockups side by side, each inside a thin rounded browser-style frame, with a one-line caption under each.
  Mockup 1 - a 26-week cash flow line chart in Iris with the lowest week marked by a small saffron dot and a labelled band "Recommended cash buffer". Caption: "Customer - Cash flow: 26 weeks ahead, as soon as the analysis is done".
  Mockup 2 - three stacked option cards, one highlighted with an Iris border; each card shows four tiny labelled fields "Amount", "Cost", "Arrival date", "Repaid by" with abstract grey bars instead of values. Caption: "Customer - Options: shown after the RM's review".
Do not invent numbers or product names inside the mockups; use grey placeholder bars for values.
```

## Slide 5 - How it works

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 5 OF 10 - HOW IT WORKS
PAGE COUNTER: "5 / 10".
HEADLINE: "How it works: four roles, ten steps".
DIAGRAM (flat flow, left to right, thin arrows, fills per the role colours). Six boxes in one row, each with a tiny monospace step tag above, a bold name, and one line of description:
1. step tag "Step 1" - "Owner" - "Consents to the CIC check and data use" (sand)
2. step tag "Before the run" - "Accountant" - "Checks the 7 input figures and starts the run" (sand)
3. step tag "Steps 2-9" - "Rules engine" - "Forecast, product conditions, ranking, should-borrow gate" (green)
4. step tag "Steps 3 and 9" - "Bizziz" - "Explains the results and drafts the advice" (iris tint)
5. step tag "Step 10" - "VPBank RM" - "Approves the advice, or returns it with a reason" (blue, thick border, a small tag "Mandatory review")
6. step tag "After approval" - "Customer" - "Sees options and documents, or a plan without a loan" (sand)
Arrows run 1 -> 2 -> 3 -> 4 -> 5 -> 6.
A seventh box sits directly BELOW box 4 with a downward arrow from Bizziz: step tag "Right away" - "Customer" - "Sees the 26-week cash flow" (sand).
A curved return arrow runs from the top of box 5 back over the row to the top of box 3, with the label "Return with a reason: Bizziz runs again".
LEGEND along the bottom, small: four colour dots "Person", "Rules engine: every figure and decision", "AI: words only, checked by a guard", "Mandatory review".
```

## Slide 6 - System architecture

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 6 OF 10 - SYSTEM ARCHITECTURE
PAGE COUNTER: "6 / 10".
HEADLINE: "System architecture".
DIAGRAM, boxes with a bold name and one muted line, thin arrows:
Top row, left to right: "Web app" - "React + Vite. Owner, accountant, RM, operations" (grey) -> "API" - "Fastify on Vercel. Consent and role checks" (grey) -> "Orchestrator" - "Runs the 10 steps, keeps status and trace" (grey).
From Orchestrator three arrows go down/right to a second row:
  "Rules engine" - "Steps 2-9: every figure and decision, tested code" (green)
  "Bizziz" - "4 LLM jobs, each behind a guard" (iris tint)
  "Postgres" - "Consents, runs, reviews, activity log" (grey)
Under the Rules engine, a third-row box "Data pack" - "Read-only, simulated core banking, CIC, e-invoices" (grey), with an arrow from the Rules engine.
Under Bizziz, a third-row box "OpenRouter" - "Main model and a fallback" (grey), with an arrow from Bizziz.
Two callout lines in a soft panel at the bottom, each with a small Iris bullet:
  "If the LLM fails, times out or runs out of budget, a sentence written by code is shown and the run goes on."
  "No endpoint moves money, signs anything or grants a loan."
LEGEND small: "System", "Rules engine", "AI".
```

## Slide 7 - Four cases

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 7 OF 10 - FOUR CASES
PAGE COUNTER: "7 / 10".
HEADLINE: "Four cases, run in the app".
MAIN: a clean 3-column table with header row "Case", "Situation", "Result"; four rows separated by hairlines; the Case column shows "S1" to "S4" as bold Iris monospace chips. Header row has fill #ECE9FB. Row text, exactly:
"S1" | "Distributor, market products" | "Short from the week of 24/12-30/12, needs VND 5.31 billion. MB's secured working capital loan, estimated cost VND 247 million; the VPBank option costs about VND 38 million more"
"S2" | "Mechanical workshop, VPBank only" | "VPBank domestic factoring of VND 4.04 billion against unpaid invoices, plus ways to manage without a loan"
"S3" | "Logistics, market products" | "Don't borrow yet: a 15.2% gross margin cannot cover operating costs of 25.1% of revenue, and cash never turns positive within 26 weeks"
"S4" | "Garment factory, VPBank only (our choice)" | "VPBank purchase order financing of VND 3.89 billion, repaid by the signed order due on 8/3/2027. Applying on 15/12 instead covers only VND 2 billion"
Highlight row S4 with a thin Iris border and the Iris-tint fill.
FOOTNOTE small muted: "Figures come from the rules engine and the end-to-end tests of the running app".
```

## Slide 8 - Responsible AI

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 8 OF 10 - RESPONSIBLE AI
PAGE COUNTER: "8 / 10".
HEADLINE: "Responsible AI: safeguards built in".
MAIN: a 3 x 2 grid of six equal white cards with hairline borders. Each card has a small flat line icon in Iris at the top-left, a bold short title and one regular sentence:
1. icon: check-shield. "RM review first" - "The RM reviews the advice before the customer sees it; asking earlier gets a waiting screen"
2. icon: speech bubble with a slash. "No promises" - "No wording promises or implies a loan; every Bizziz answer ends with "This is advice, not a credit decision""
3. icon: lock. "Consent first" - "Consent is recorded before any data is read"
4. icon: mask / eye with a bar. "Masked data" - "Names of customers and suppliers and tax codes are masked in prompts and logs"
5. icon: magnifier over a table. "Every figure traceable" - "Every figure opens its source table, column, row and calculation"
6. icon: filter / gate. "A guard on every sentence" - "A guard blocks invented numbers, banned words and internal codes; on failure, a sentence written by code is shown"
Icons are simple abstract line icons, no faces.
```

## Slide 9 - Value and success metrics

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 9 OF 10 - VALUE AND SUCCESS METRICS
PAGE COUNTER: "9 / 10".
HEADLINE: "Value and success metrics".
UPPER HALF: three equal columns, each with a bold Iris label and one sentence:
  "SMEs" - "see the gap weeks ahead, compare real cost and arrival date, avoid borrowing to cover losses"
  "RMs" - "less time gathering data and comparing products, and a clear basis for every recommendation, "don't borrow" included"
  "The bank" - "spots needs early from cash flows it already sees, and offers transaction-based products, not only secured loans"
LOWER HALF: a 3-column table, header row fill #ECE9FB with the headers "Success metric", "MVP target", "External benchmark". Rows, exactly:
  "RM analysis and preparation time" | "At least 30% less" | "TransUnion, EY-Parthenon: 50% less credit decision time"
  "Manual effort per case" | "At least 30% less" | "Zitec: over 65% less SME loan processing time"
  "Cases handled per RM" | "At least 1.3 times" | "Zitec: nearly 3 times the capacity with the same team"
The "MVP target" column is bold Iris monospace.
```

## Slide 10 - Roadmap

```text
Create ONE finished presentation slide as a single image, 16:9 landscape (1920x1080, or the closest 16:9 size supported). Everything on the slide - headline, text, diagrams, numbers, icons - must be drawn inside this one image. No placeholder text, no lorem ipsum, no watermark.

TEXT RULE: render every string in quotation marks exactly as written, letter by letter: no rewording, no translation, no added or dropped words, no invented numbers. Language is English only. Text inside quotation marks is copy; text outside quotation marks is an instruction and must NOT appear on the slide.

BRAND "Biziness" - calm, editorial, trustworthy banking-fintech. Not flashy.
- Canvas: warm off-white #FAF9F6. Body text ink #23221F. Secondary text #625E57. Hairlines #D2CDC3 (1 px).
- Primary accent: Iris purple #6043D4, with a soft tint #ECE9FB for panels. One tiny saffron dot #F4BF4F may be used at most once. Stat numbers may use terracotta #B5532F.
- Diagram role colours: person = sand fill #FBF0D6, text #8A5A00. Rules engine / code = green fill #E6F0E7, border #2F7A4B. AI = iris tint #ECE9FB, border #6043D4. Mandatory review gate = blue fill #E5EBF3, border #3E6496 (thicker border). System / data = grey fill #ECE9E3, border #837F78.
- Type: headlines in an elegant serif (Newsreader / Cambria style), colour Iris #6043D4. Body in a clean humanist sans (Arial / Inter style). Numbers, tags and page counter in a monospace font.
- Look: flat vector, thin lines, 8-12 px rounded corners, generous white space, strong hierarchy, left-aligned. No gradients, no drop shadows, no 3D, no glossy effects, no stock photos, no people or faces, no clip-art.

FRAME (identical on every slide): safe margin 6% on all sides. Top-left: the Biziness logo. Top-right: the Hack4Biz x VPBank logo. A 1 px hairline #D2CDC3 just below them, full width inside the margins. Bottom-right: page counter in small monospace #625E57. The headline sits under the hairline.
LOGOS: if the two logo images are attached, place them unaltered, about 0.22 in tall on a 7.5 in slide. If no image is attached, leave those two spots EMPTY - do not draw, invent or type any logo or brand name there.

SLIDE 10 OF 10 - ROADMAP
PAGE COUNTER: "10 / 10".
HEADLINE: "Roadmap".
MAIN: a horizontal timeline with three stages joined by a thin Iris line and arrowheads; each stage is a white card with an Iris numbered circle (1, 2, 3), a bold title and a sentence:
  1 "Pilot" - "Run with VPBank RMs on real textile and garment cases, and measure the three targets against the manual process"
  2 "Integrate" - "Replace the simulated data pack with CIC, core banking and e-invoice data"
  3 "Extend the journey" - "Draft the credit proposal for appraisal, follow up after funds arrive, renew credit limits"
BOTTOM BAND (Iris-tint panel, full width): left, in a large serif: "Biziness. See the gap before the bill comes due." Right, two small monospace lines: "Try it: biziness-six.vercel.app" and "Video: <VIDEO LINK>".
```
