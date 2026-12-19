# final/

The files the Hack4Biz 2026 organizers read. Everything here is in English and follows the **Biziness design system** (print style, section "Print", "A4 documents": https://claude.ai/artifact/GLBSL3DJFmoKZT2yFUmgZ8).

## What is here

| File | What it is | Source draft in `docs/output/` |
| --- | --- | --- |
| `D01 Project Overview.pptx` | Ten slides: problem, segment, solution, flow, architecture, the four cases, responsible AI, value, roadmap | `D01. SLIDES.md` |
| `D02 BRD.pdf` | Business Requirements Document: the team's BRD, content word for word | `D02. BRD.md` |
| `D03 Business Flow.pdf` | As-Is and To-Be business flow | `D03. BUSINESS_FLOW.md` |
| `D04 Use Cases.pdf` | Use cases and user stories | `D04. USE_CASES.md` |
| `D06 Sequence Diagrams.pdf` | Sequence diagrams: consent, the run, the RM review gate, Ask Bizziz | `D06. SEQUENCE.md` |
| `D07 API Specification.pdf` | API: endpoints, inputs, outputs, errors; the endpoint table is generated from the code | `D07. API_SPEC.md` |
| `D08 Prompt Engineering.pdf` | Models, prompts, guardrails | `D08. PROMPT_ENGINEERING.md` |

The slides are generated too, but not by the printer: `pnpm output D01` writes `../_export/D01-Project-Overview.pptx`, which is copied here as `D01 Project Overview.pptx`. The export puts a deck found here in place of its own, so delete this copy before exporting again. Their four figures are `../assets/figures/d01-*.html`, printed with `pnpm output:figures d01`. Fill the team name and the video link in `00. SUBMISSION.md` before the last export. The business case (`.xlsx`) is finished by hand in Excel and dropped here with a name that starts with its code.

The PDFs are generated. Do not edit them by hand and do not keep Markdown in this folder: change the draft and print again.

```powershell
pnpm output:final            # all six
pnpm output:final D04        # one
pnpm output:final --final    # strict: refuses to print while a [FILL] blank is left
```

The endpoint table of D07 is generated from the code. Printing does not refresh it: after an API change, run `pnpm output D07` first, then print.

## Branding rules

Every PDF is laid out by `pnpm output:final`; nothing is adjusted by hand.

- **Colour:** paper-white page. Headings in Iris `#6043D4`. Body text `#23221F`, secondary text `#625E57`. Table header fill `iris-100`, borders `graphite-300`. A blank still to be filled is `saffron-100`. No gradients, no full-page colour.
- **Type:** headings in Newsreader (Cambria if it is not installed; never Georgia). Body in Arial 10.5pt, line height 1.4. Numbers in a mono face, right-aligned in tables, never wrapped at a hyphen (`BR-01`, `US-09`).
- **Every page:** Biziness wordmark on the left and the Hack4Biz × VPBank logo on the right, a hairline under them. Footer "Biziness · title" and "n / N". The logo files are in `../assets/brand/`; they are copied from the design system and never redrawn or recoloured.
- **First page:** one overline (Saffron dot, product code and name), the title in Iris, then the topic and the team name.
- **Diagrams and figures:** use the design-system roles: person = Saffron, AI = Iris, rules = green, mandatory safeguard = blue, system = grey, pain point = Saffron, harm = terracotta, outside the MVP = dashed. Each sits in a thin frame and is never split over two pages. A wide diagram goes on a landscape page.
- **Market figures** carry a source and a date. Figures from the system's own data are labelled as the system's.
- **Slides (16:9):** the same tokens. Wordmark and logo above a hairline on every slide, titles in Cambria (Newsreader is not installed on most machines), "n / N" in mono, one Saffron dot on the title slide. PowerPoint needs the logos as PNG: `biziness-wordmark-ink.png` is the SVG rasterized at 4×, not redrawn.

## Content rules

The printer stops, and prints nothing, if a draft breaks one of these:

1. English only. The app speaks Vietnamese, so a Vietnamese screen name or a prompt opener may appear once, in brackets, next to its English name.
2. No citation of the competition brief (no `ASM`, no `§…`).
3. No link to a file in the repository, and no note meant for the team (`> 💡`). Write it as a sentence; `https://` links are fine.
4. No table, column or variable names in `snake_case` outside code.
5. Every `{{variable}}` exists in `00. SUBMISSION.md`; every image exists.

It only warns, and still prints, for:

- **Internal codes** (`SME…` case codes, `P-…` product codes): keep one only when the organizers use that exact code, as the three mandatory scenarios SME0009, SME1091, SME0007 do in the BRD.
- **Banned wording:** never promise or imply that a loan is approved, disbursed or signed. Bizziz advises, the VPBank Relationship Manager approves the recommendation. Say "recommended cash buffer", not "buffer" alone, outside the BRD's own terms.
- A PDF older than its draft: print again.

A `[FILL: …]` blank does not stop a normal print; it appears highlighted so the gap is visible. Fill them all, then run `pnpm output:final --final` before submitting.

## Voice

Short, active sentences, result first and reason second. Say "week of 24/12–30/12", never "W4". Amounts as the app shows them ("VND 5.31 billion"). No emoji.

Full details of how the printer works, the draft syntax (`<div class="wide">` for a landscape page, `<!-- page -->` for a page break) and the hand-drawn figures (`pnpm output:figures`): `../README.md`, section "Bản nộp cho ban tổ chức".
