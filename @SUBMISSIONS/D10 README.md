<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/hero-dark.png">
  <img src=".github/readme/hero-light.png" alt="Biziness: know when to borrow, know when to wait. A 26-week cash flow for SME0009 drops to minus 4.96 billion dong in the week of 24 December; Bizziz proposes covering 5.31 billion, the shortfall plus a cash buffer." width="100%">
</picture>

<br>

[![Live demo](https://img.shields.io/badge/Live_demo-biziness--six.vercel.app-23221F?style=for-the-badge&labelColor=F4BF4F)](https://biziness-six.vercel.app/app/welcome?role=owner&case=SME0009&frame=web)
[![Demo video](https://img.shields.io/badge/Demo_video-MP4-23221F?style=for-the-badge&labelColor=ADA2F5)](docs/output/Biziness-D11-English.mp4)
[![Hack4Biz 2026](https://img.shields.io/badge/Hack4Biz_2026-Round_2_·_Topic_1-23221F?style=for-the-badge&labelColor=E8E5DE)](docs/0.%20ASSIGNMENT.md)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Fastify 5](https://img.shields.io/badge/Fastify_5-000000?style=flat-square&logo=fastify&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres_·_Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![OpenRouter](https://img.shields.io/badge/LLM-OpenRouter-6043D4?style=flat-square)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Unit tests](https://img.shields.io/badge/unit_tests-505-2F7A4B?style=flat-square)

**[Try it as the owner](https://biziness-six.vercel.app/app/welcome?role=owner&case=SME0009&frame=web)** ·
**[Open the RM console](https://biziness-six.vercel.app/console/queue?role=rm&case=SME0009&frame=web)** ·
**[The four cases](#testing-the-four-situations)** ·
**[Run it locally](#run-it-locally)** ·
**[Submission documents](#submission-documents)**

</div>

<br>

> A garment factory has just signed a large order. It must pay for fabric on **23 December**; its customer pays on **8 March**.
> Biziness shows that gap weeks before the bill comes due, and tells the owner whether to borrow, how much and from which product, **or not to borrow at all**. A VPBank relationship manager reviews every piece of advice before the customer sees it.

Biziness answers the five questions of the brief for one decision: a working capital need, end to end. Its assistant, **Bizziz**, is a wallet with eyes. Code computes every figure; Bizziz only explains them, and a guard checks every sentence it writes against the computed numbers.

| The question | What Biziness shows |
| --- | --- |
| Does the business need more working capital? | A 26-week cash flow, the real shortfall kept apart from the cash buffer |
| When, how much, for how long? | First negative week, lowest balance, funding need, weeks below zero |
| Which options, at what cost and risk? | Every product checked against the 10 binding conditions, ranked on cover, cost, arrival date and tenor, beside ways to cope without a loan |
| Should it borrow at all? | A gate that says "don't borrow yet" when a loan would fund losses or has nothing to repay it |
| How to prepare the application? | The documents on file and missing, a submit-by date and a named repayment source |

## Why it matters

SMEs that make to order can be profitable and still run out of cash: they pay for materials, labour and subcontracting weeks before their customers pay. In the competition's synthetic dataset (not market data), **567 of 613** make-to-order manufacturers fall below zero within 26 weeks. **303** of them qualify for a product backed by their own transactions, such as order financing or factoring, and **none of those 303** qualifies for a collateral loan. Banks tend to offer the collateral loan first.

Biziness is built for the **owner of a textile and garment SME**, working with the accountant. The **VPBank relationship manager** is the reviewer who checks every piece of advice before the owner sees it. The same rules serve packaging, machinery, food processing, and wood and furniture makers. The segment and its evidence are in [docs/2. PROBLEMS.md](docs/2.%20PROBLEMS.md) and the [BRD](docs/output/D02.%20BRD.md).

## The owner's journey

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/journey-dark.png">
  <img src=".github/readme/journey-light.png" alt="Five phone screens: welcome, consent, the 26-week cash flow, a waiting screen while the RM reviews, and the reviewed advice with amount, product, cost and repayment source." width="100%">
</picture>

The owner sees their cash flow as soon as the analysis is done: those are facts from their own data. Products and amounts stay locked until the RM sends the advice. Customer screens carry the same line: *this is advice, not a lending decision*.

## Four cases, run in the app

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/cases-dark.png">
  <img src=".github/readme/cases-light.png" alt="Four cards with the real 26-week cash curve of each case. S1 SME0009: borrow VND 5.31B from MB's secured working capital loan. S2 SME1091: VPBank domestic factoring of VND 4.04B. S3 SME0007: don't borrow yet, 15.2% gross margin against 25.1% operating costs. S4 SME1136, the team's pick: VPBank purchase order financing of VND 3.89B." width="100%">
</picture>

The curves are the week-end balances of the case pack. Inputs, outputs and why each answer is right: [Testing](#testing-the-four-situations).

## How a case runs

```mermaid
flowchart LR
  O(["Owner<br/>consents"]) --> A(["Accountant<br/>checks 7 figures"])
  A --> E["Rules engine<br/>steps 2–9<br/>forecast · eligibility<br/>rank · borrow gate"]
  E --> B["Bizziz<br/>explains, guard<br/>checks numbers"]
  B --> R{{"VPBank RM<br/>reviews"}}
  R -- send --> C(["Customer<br/>sees the advice"])
  R -. "return with a reason" .-> E
  E -. "cash flow, right away" .-> C

  classDef person fill:#FBF0D6,stroke:#8A5A00,color:#23221F
  classDef engine fill:#E6F0E7,stroke:#2F7A4B,color:#23221F
  classDef ai fill:#ECE9FB,stroke:#6043D4,color:#23221F
  classDef review fill:#E5EBF3,stroke:#3E6496,color:#23221F
  class O,A,C person
  class E engine
  class B ai
  class R review
```

| Step | What happens | Who decides |
| --- | --- | --- |
| 1 · Consent | The owner allows the CIC check and the use of their data; nothing is read before | Owner |
| 2 · Analyze | Inflows, outflows, receivables, obligations, unused limits and the causes of the gap | Code |
| 3 · Forecast | 26 weeks from the case pack, the real shortfall kept apart from a 14-day cash buffer | Code |
| 4 · Eligibility | Every product against the 10 binding conditions of Appendix A | Code |
| 5 · Feasibility | Amount, estimated cost, arrival date and tenor for each eligible product | Code |
| 6 · Rank | Cover 34%, cost 36%, on time 16%, tenor 14% | Code |
| 7 · Borrow gate | "Don't borrow yet" when a loan would fund losses or has no repayment source | Code |
| 8 · Scope | Market cases compare the market and add the closest VPBank option; VPBank cases stay within VPBank | Code |
| 9 · Recommend | Product or action, amount, timing, named repayment source, documents, risks | Code, worded by Bizziz |
| 10 · Review | The RM sends the advice or returns it with a reason | RM |

- **Code decides, the LLM explains.** Steps 2–9 are pure TypeScript functions, deep-equal to the reference prototype on all 1,350 cases ([steps](packages/agent/src/steps/README.md)). The LLM never computes a number.
- **Four LLM jobs, each behind a guard** ([llm](packages/agent/src/llm/README.md)): explain the cash flow, draft the advice, answer the customer's questions with read-only tools, and sort the accountant's flags. Names are masked before the call; the reply is checked against a JSON schema, then for invented numbers, banned words and internal codes. On any failure, timeout or spent budget, the customer reads a sentence written by code from the same figures.
- **Prompts live in files** ([packages/agent/prompts](packages/agent/prompts/explain-health.md)) and are read on every call, so the [prompt document](docs/output/D08.%20PROMPT_ENGINEERING.md) is generated from the code it describes.
- **The RM never edits a figure.** To change one, the RM returns the case with a reason and Bizziz runs again.

## Safeguards built in

| Protection | How the product keeps it |
| --- | --- |
| Human review first | Advice reaches the customer only after the RM sends it; asking earlier returns `423 AWAITING_RM` and a waiting screen |
| No implied approval | No wording promises a loan; no endpoint moves money, signs or disburses |
| Consent recorded | Nothing is read before the owner's consent; reading without it returns `403` |
| Personal data masked | Customer and supplier names and tax codes masked in prompts, logs and the run trace ([guard](packages/agent/src/llm/guard/README.md)) |
| Every figure traceable | Each number opens its source table, column, row and calculation |
| No data between customers | Every read is scoped to one case and one role; another case's run returns `404` |

## The RM's console

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/console-dark.png">
  <img src=".github/readme/console-light.png" alt="The RM console: a customer portfolio sorted by attention level, and an open case with Bizziz's summary, the real shortfall and two actions, send to customer or return with a reason." width="100%">
</picture>

The RM's portfolio sorts every VPBank customer by attention: **call now** when cash runs out within 7 days, **watch** within 90 days. Each case opens with Bizziz's note, the real shortfall, the closest VPBank option for market cases, and one decision. Operations can tune every parameter and see its effect on seven sample cases, read the masked run trace, and run the built-in checks.

## Architecture

```text
apps/
  web/        React 19 + Vite, Astryx design system, Recharts: the owner's app and the RM / operations console
  api/        Fastify 5 on Vercel Functions: 18 endpoints, consent and role checks (openapi.json)
packages/
  agent/      the orchestrator (10 steps), the rules engine (steps 2–9), the LLM jobs and their guard, params.ts
  contracts/  zod schemas shared by web, api and agent
  data/       read-only access to the case pack (simulated core banking, CIC, e-invoices)
  mascot/     Bizziz, drawn with open-bot-avatar
tests/e2e/    Playwright: the four situations and the edge cases, through all three roles
tools/        the document exporter (docs/output → .pptx/.docx/.pdf), Vercel build, database checks
```

| Layer | Choice |
| --- | --- |
| Store | Supabase Postgres in production; PGlite (Postgres in the API process) locally, no setup |
| LLM | OpenRouter: `z-ai/glm-5.3:free`, falling back to `qwen/qwen4-35b-a3b` and `upstage/solar-mini-4-5`; temperature 0.2; one spending cap for all instances |
| Language | English by default; Vietnamese with `APP_LANG=vi` ([copy rules](docs/8.%20ENGLISH_COPY.md)) |
| Deploy | Vercel: static web plus one Node function, dataset bundled ([DEPLOY.md](DEPLOY.md)) |

## Run it locally

You need Node 24 or later and pnpm 9.

```sh
pnpm install
cp .env.example .env    # add OPENROUTER_API_KEY, or set LLM_MODE=mock to run without an LLM
pnpm dev                # API on :8787, web on http://localhost:5173
```

With `DATABASE_URL` empty, the app keeps its data on your machine (PGlite), so Supabase is not needed.

**Walk one case.** Use the demo button on the page: pick a sample case (S1–S4), then switch roles. The owner consents, the accountant checks the figures and starts the run, the RM reviews and sends, and the owner sees the advice. *Reset* starts over.

| Check | Command |
| --- | --- |
| Types | `pnpm typecheck` |
| Unit and integration tests | `pnpm test` |
| End to end, four situations and edge cases | `pnpm e2e` (first run: `npx playwright install chromium`); it starts its own servers with `LLM_MODE=mock` |
| One step on one case | `LLM_MODE=mock pnpm atom explainHealth --case SME0009` |
| Compare LLM models on real prompts | `pnpm llm:eval --cases SME0009 --jobs explainHealth,ask` |

<details>
<summary><b>API: 18 endpoints</b> (role in the <code>X-Role</code> header; full spec in <a href="apps/api/openapi.json">openapi.json</a> and <a href="docs/output/D07.%20API_SPEC.md">D07</a>)</summary>

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/cases` | The RM's review queue and the demo cases |
| GET | `/portfolio` | The RM's customers, by attention level |
| POST | `/cases/{id}/consent` | Owner agrees to the CIC check and to reading accounts and e-invoices |
| GET | `/cases/{id}/snapshot` | The 7 input figures the accountant checks, each with its source |
| POST | `/cases/{id}/flags` | Accountant flags a wrong figure for the RM; the flow goes on |
| POST | `/cases/{id}/runs` | Starts the analysis, steps 2 to 9, in the background |
| GET | `/cases/{id}/health` | Financial position and 26-week cash flow, with causes and sources |
| GET | `/cases/{id}/dossier` | The advice: recommendation, options, documents (customer side after RM approval) |
| POST | `/cases/{id}/ask` | Ask Bizziz: an answer from the computed figures only |
| GET | `/runs/{runId}` | Progress of a run: its 10 steps and the current one |
| GET | `/runs/{runId}/trace` | A run's steps and LLM calls, names masked, for audit |
| POST | `/cases/{id}/review` | RM approves the advice or returns it with a reason |
| PATCH | `/cases/{id}/note` | RM's note to the customer, logged as an edit |
| GET | `/params` | Current model parameters and their defaults |
| PUT | `/params` | Changes parameters and shows their effect on seven sample cases |
| GET | `/audit` | Activity log, append-only, names masked |
| GET | `/selftest` | Runs the engine's built-in checks and the practice-set checks |
| POST | `/demo/reset` | Demo only: resets one case, or every case and the parameters |

</details>

## Testing: the four situations

Each situation runs end to end in `pnpm e2e s1` … `pnpm e2e s4`: through the owner, the accountant and the RM, and every customer screen is scanned for the advice disclaimer, internal codes and words such as "approved" or "disbursed" ([tests/e2e](tests/e2e/README.md)). Amounts in *tr* are millions of dong, in *tỷ* billions.

The method in one paragraph: the cash buffer is 14 days of operating costs, kept apart from the real shortfall; products are ranked on cover (34%), cost (36%), arrival before the payment date (16%) and tenor (14%); the gate says "don't borrow yet" when gross margin falls more than 0.5 points below operating costs over revenue, or when the balance never comes back to supply a repayment source. Every value and its source is in [params.ts](packages/agent/params.ts) and the [BRD](docs/output/D02.%20BRD.md).

### S1 · SME0009 · shortage with several options

- **Input.** Consumer goods distributor in Dong Nai, whole-market scope. Cash 679.3 tr on 3 Dec; negative from week 4 to week 20, lowest −4,959.5 tr in week 4; a major payment on 25 Dec 2026.
- **Output.** "Cash may run short from the week of 24 Dec", lowest −4.96 tỷ, funding need 5.31 tỷ including a 346 tr buffer. After the RM's review: **borrow 5.31 tỷ from MB's secured working capital loan**, 100% cover, estimated cost 247 tr at an illustrative 10.4% a year, submit by 15 Dec so funds land before 25 Dec. The closest VPBank option, the revolving working capital loan, is eligible: about 38 tr dearer, and the better choice if VPBank's actual rate is 9.7% a year or less. Documents: 3 of 7 on file.
- **Why it is right.** 5.31 tỷ is the reference shortfall of −4,959.5 tr plus 14 days of the case's 741.1 tr monthly operating costs (346 tr), shown separately as the brief requires. The company holds inventory as collateral and is in CIC group 1, so secured products are eligible. MB and VPBank both cover the full need and both can arrive in time if the file goes in by 15 Dec, so cost decides, and cost carries the largest weight. The VPBank comparison names the rate at which the ranking would flip.

### S2 · SME1091 · VPBank products only

- **Input.** Mechanical workshop in Can Tho, VPBank scope, CIC group 2, no collateral, large customer balances outstanding (5.52 tỷ of confirmed receivables). Cash 1,722.8 tr; negative from week 3 to week 10, lowest −3,157.7 tr in week 4; a major payment on 19 Dec 2026.
- **Output.** Every ranked option is a VPBank product. Top: **VPBank domestic factoring, 4.04 tỷ**, estimated cost 116 tr at an illustrative 13.7% a year, funds on 7 Dec, repaid by invoice no. 61 collected on 11 Feb 2027. A section on coping without a loan sits beside it; no other bank appears on any customer screen.
- **Why it is right.** The cause of the gap is unpaid customer invoices, and factoring turns exactly those invoices into cash; the 5.52 tỷ of confirmed receivables covers the 4.04 tỷ need (the shortfall plus 877 tr of buffer). The unsecured revolving loan is excluded because the company has no collateral and is in CIC group 2; purchase order financing is excluded because there is no order cost to fund. Products outside VPBank never enter the comparison.

### S3 · SME0007 · borrowing not appropriate

- **Input.** Logistics company in Bac Ninh, whole-market scope. Cash 231.1 tr; negative from week 4 to the end of week 26, lowest −3,076.5 tr in week 26; no major payment date in the data; gross margin 15.24%, operating costs 25.14% of revenue.
- **Output.** Decision `no_borrow`, no top product. The customer reads **"Don't borrow yet"** with two reasons, sales lose money after costs and no money in sight to repay a loan, and a step-by-step plan to cover it without borrowing worth about 1.65 tỷ. The RM still sees the 6 eligible products.
- **Why it is right.** The bank *could* lend: six products pass every binding condition. But the gross margin sits 9.9 points below operating costs over revenue, far past the 0.5-point gate, so a 3.35 tỷ loan would only stretch the loss; and the balance keeps falling to week 26, so there is no repayment source to name. Advising against a loan the customer is eligible for is the customer-first answer.

### S4 · SME1136 · the garment order (our choice)

- **Input.** Garment subcontractor in Hung Yen, VPBank scope, our target segment. Cash 920.6 tr; negative from week 3 to week 13, lowest −3,421.2 tr in week 4; a 4,650.4 tr fabric bill due on 23 Dec 2026 that the owner cannot delay by a single day; a signed order collected on 8 Mar 2027; the existing limit 99.2% used; no collateral.
- **Output.** **Borrow 3.89 tỷ through VPBank purchase order financing**, repaid by the signed order, with a submit-by date so funds land before 23 Dec. When the accountant enters a submission date of 15 Dec instead: a partial answer, **VPBank's revolving loan for 2 tỷ**, and about 1.89 tỷ to cover without a loan.
- **Why it is right.** The loan matches the order that creates the need and is repaid by that order's own payment, the repayment source the brief asks for. 3.89 tỷ is the shortfall plus 469 tr of buffer. The business is healthy (gross margin 20.0% against operating costs of 11.4%), unlike S3. Applying eight days later, order financing no longer arrives before the fabric bill, and the unsecured revolving loan is capped at 2 tỷ, so waiting has a visible price.

### Edge cases

| Edge case | Case | Result |
| --- | --- | --- |
| The order that needs funding loses money | SME1123 | `no_borrow`: "Borrowing for this order only adds to the loss." |
| No shortfall, but some weeks below the buffer | SME0119 | `none_thin`, need "None"; no loan offered just to fill the buffer |
| The bank publishes no interest rate | SME1221 | VPBank Grow 500 digital limit: rate interpolated by CIC group within 22%–28%, labelled, cost still estimated |
| Household business | SME1301 | Business-only products excluded, household products kept; "don't borrow yet", no repayment source in sight |
| Marketplace revenue pending | SME1196 | Unsecured products excluded; top is VPBank seller revenue advance, 320 tr |
| RM returns the advice | SME0009 | No reason: blocked on screen and `422`; with a reason: Bizziz runs again, approving the old run gets `409` |
| Customer asks for advice before review | SME1091 | `423 AWAITING_RM`, waiting screen; Ask Bizziz names no product or amount |
| Data kept apart between cases and roles | SME0009, SME1136 | Another case's run: `404`; before consent: `403` |
| The LLM is down | SME0009 | The run finishes; advice and Ask Bizziz use sentences written by code, still stating 5.31 tỷ |

Sources: [edge-advice.spec.ts](tests/e2e/edge-advice.spec.ts), [edge-guards.spec.ts](tests/e2e/edge-guards.spec.ts).

**Checked against the reference answers.** Cash positions match **50/50** practice cases and Appendix A eligibility matches **684/684** case–product pairs ([forecast.test.ts](packages/agent/src/steps/forecast/forecast.test.ts), [eligibility.test.ts](packages/agent/src/steps/eligibility/eligibility.test.ts)). `pnpm test` runs 505 tests in 74 files. The console's *Tests and protections* page runs 13 checks on the live parameters ([selftest](packages/agent/src/orchestrator/selftest/README.md)).

## Assumptions

The brief lets each team choose its method if it is consistent and explained. Each assumption is labelled in the BRD.

| Assumption | Where |
| --- | --- |
| Days until funds arrive are counted from the assessment date, 3 Dec 2026, or from the submission date the accountant enters | [params.ts](packages/agent/params.ts) `evalDate`, `submitDate` |
| With no major payment date in the data, the first day of the first negative week is used | [forecast](packages/agent/src/steps/forecast/README.md) |
| Marketplace revenue settles 30 days after the sale | [params.ts](packages/agent/params.ts) `marketplaceDays` |
| Product-specific documents are defined by the team | [4. DATA_MAPPING](docs/4.%20DATA_MAPPING.md) |
| Consent to the CIC check is assumed in the sandbox; the consent step is still shown and recorded | consent step, `POST /cases/{id}/consent` |
| Bank counterparties are masked when they are customers or suppliers; bank names and cost labels are kept | [guard](packages/agent/src/llm/guard/README.md) |
| Buffer, thresholds and weights start from the data pack's guidance file, adjusted by the team where noted | [params.ts](packages/agent/params.ts) |

## Limitations

- The data is synthetic. Most rates, fees and conditions are illustrative, not VPBank's offer or policy, and the app labels them "illustrative, the bank must confirm".
- Cost is an estimate for comparing options: amount × rate × days / 365 + fees.
- The data pack has no balance sheet, repayment schedule or CIC detail, so the app computes no DSCR, PD or credit rating.
- The MVP stops at advice and a document checklist: no credit proposal, appraisal, transfer or signature.
- There is no login: the role is picked in the demo panel and sent in the `X-Role` header.
- External systems (CIC, core banking, e-invoices) are simulated by the read-only data pack.
- The LLM budget cap is shared; under heavy concurrency it can be passed by about one call per instance. Past the cap, sentences written by code are used.

## Submission documents

| No. | Deliverable | File |
| --- | --- | --- |
| D1 | Project overview, 10 slides | [D01 Project Overview.pptx](docs/output/final/D01%20Project%20Overview.pptx) · [source](docs/output/D01.%20SLIDES.md) |
| D2 | Business requirements | [D02 BRD.docx](docs/output/final/D02%20BRD.docx) · [source](docs/output/D02.%20BRD.md) |
| D3 | Business flow, as-is and to-be | [D03 Business Flow.pdf](docs/output/final/D03%20Business%20Flow.pdf) |
| D4 | Use cases and user stories | [D04 Use Cases.pdf](docs/output/final/D04%20Use%20Cases.pdf) |
| D5 | Wireframes | [D05 Wireframes.pdf](docs/output/final/D05%20Wireframes.pdf) |
| D6 | Sequence diagrams | [D06 Sequence Diagrams.pdf](docs/output/final/D06%20Sequence%20Diagrams.pdf) |
| D7 | API specification | [D07 API Specification.pdf](docs/output/final/D07%20API%20Specification.pdf) |
| D8 | Prompt engineering | [D08 Prompt Engineering.pdf](docs/output/final/D08%20Prompt%20Engineering.pdf) |
| D9 | Source code | this repository |
| D10 | README | this file |
| D11 | Demo video | [Biziness-D11-English.mp4](docs/output/Biziness-D11-English.mp4) · [script](docs/output/D11.%20VIDEO_SCRIPT.md) |

Every document is written in Markdown under [docs/output](docs/output/README.md) and exported with `pnpm output`; tables of API endpoints, prompts and parameters are generated from the code. The brief itself: [docs/0. ASSIGNMENT.md](docs/0.%20ASSIGNMENT.md).

<br>

<div align="center">
<sub>Built for Hack4Biz 2026, Round 2, Topic 1: AI Working Capital Financing Agent. All data is synthetic. Biziness gives advice, not lending decisions.</sub>
</div>
