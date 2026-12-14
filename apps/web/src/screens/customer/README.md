# Customer screens, part 1 (P08)

The first six screens of the owner app, on real data through `/api/v1`. Each screen calls `useLanding(key)`: opening the app on the role's home, or picking another case, goes to the screen that fits the case status (`bestScreen` in `src/lib/landing.ts`); otherwise only the gates apply (no check before consent, analyzing only while a run is running).

| File | What it shows | API | Trace |
|---|---|---|---|
| `Welcome.tsx` | Three promises, one button, Bizziz at rest | none | [ASM §6.1](../../../../../docs/0.%20ASSIGNMENT.md:105) |
| `Connect.tsx` | One switch per source, "Chỉ đọc", consent locked until all three are on. The accountant sees that the owner consents | `POST consent` | [ASM §6.4-P3](../../../../../docs/0.%20ASSIGNMENT.md:128) |
| `Check.tsx`, `checkRows.ts` | Seven figures with their source, the submit date, run; a wrong figure is reported to the RM and the run goes on. The owner waits for the accountant here | `GET snapshot`, `POST flags`, `POST runs` | [ASM §6.2-Analyze](../../../../../docs/0.%20ASSIGNMENT.md:113), [§6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126) |
| `Analyzing.tsx` | Ten steps as five groups, polled every 500 ms; step outputs are never shown (they name the recommendation) | `GET runs/{id}` | [ASM §6.2](../../../../../docs/0.%20ASSIGNMENT.md:109) |
| `Home.tsx`, `HomeCards.tsx`, `HomeSide.tsx` | Balance today and its low point, "có thể thiếu X từ tuần dd/mm", the five-step tracker, documents once the RM approved, Ask Bizziz | `GET health`, `GET dossier` (approved only) | [ASM §2-Q1](../../../../../docs/0.%20ASSIGNMENT.md:40) |
| `Cash.tsx`, `CashChart.tsx`, `WeekList.tsx` | 26-week chart, the buffer apart from the real shortfall, weeks below the buffer with "Xem đủ 26 tuần", Bizziz's one line | `GET health` | [ASM §6.2-Forecast](../../../../../docs/0.%20ASSIGNMENT.md:114), [§2-Q2](../../../../../docs/0.%20ASSIGNMENT.md:41) |
| `useForecast.ts`, `bits.tsx`, `States.tsx`, `Onboarding.tsx` | Health in plain words, tinted text and boxes, locked / error / loading / handoff states, the onboarding frame | | [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127), [§6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130) |

Plain words: `src/lib/plain.ts` (`plainNum`, `plainNL`, `wkRange` of the prototype) turns engine strings into "tuần 24/12", "mức nên giữ", "5,31 tỷ"; `forCustomer` cleans a traced figure (no case id, no week or rule code). All copy is in `vi.app` of `src/copy/vi.ts`. Tests: `customer.test.tsx` (tabs locked before consent, a running analysis, no shortfall on SME0119's real health response, a server error).
