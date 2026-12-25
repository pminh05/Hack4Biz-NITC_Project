# @biz/web

The Biziness web app: the customer app (owner, accountant) and the VPBank console (RM, operations), on React + Vite + [Astryx](AGENTS.md) themed with Vona. Run `pnpm --filter @biz/web dev` (port `WEB_PORT`, `/api` proxied to `API_PORT`, both from the root `.env`).

| Where | What | Trace |
|---|---|---|
| `src/routes.ts` | `SCREENS`: one path per screen. A later plan plugs a screen in by passing its component to `app(…)` / `con(…)`; until then it shows "Đang xây". Each screen is its own chunk (`React.lazy`), the shells show `Loading` of `screens/customer/States.tsx` while it loads: the customer app never downloads the console | [ASM §6.1](../../docs/0.%20ASSIGNMENT.md:105) |
| `src/shells/` | `CustomerShell` (phone frame 390, real phone, or web with top tabs) and `ConsoleShell` (side nav, drawer on a phone, page header). Both show the disclaimer on every screen | [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127) |
| `src/demo/` | Demo bar: role, sample case, frame, reset. State lives in the URL (`?role=&case=&frame=`, `?demo=0` hides the bar) | [ASM §Crit-MVP](../../docs/0.%20ASSIGNMENT.md:190) |
| `src/api.ts`, `src/useCase.tsx` | `call(name, { role, params, body, query })` typed from `@biz/contracts`, `X-Role` on every call, Vietnamese error messages. `useCase()` and `useApiData()` reload after every `act()` | [ASM §Crit-Penalty](../../docs/0.%20ASSIGNMENT.md:193) |
| `src/parts/Num.tsx` | A figure with a dotted underline; pressing it shows the table, column, rows and formula | [ASM §6.4-P5](../../docs/0.%20ASSIGNMENT.md:130) |
| `src/parts/RepaymentCard.tsx` | The yearly repayment plan: pick a term and a method, each year's interest, principal and total against the cash generated. The same card on the customer's Options and in the RM's review | [ASM §2-Q3](../../docs/0.%20ASSIGNMENT.md:42) |
| `src/parts/` | `Disclaimer`, `Bizziz`, `useNotify` (toast), `WeekBars` (plain SVG), `Logo`, `PageHeader`, `ServerBanner` | [ASM §6.2-Forecast](../../docs/0.%20ASSIGNMENT.md:114) |
| `src/copy/vi.ts`, `src/copy/vi/` | Every Vietnamese string, one file per area (`demo`, `app` and `advice` for the customer, `console` and `review`, `shared` with the errors), put back together as the one `vi` object. `vi.test.ts` keeps "phê duyệt", "được vay", "giải ngân" and internal codes off customer screens | [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127) |
| `src/lib/format.ts`, `src/lib/plain.ts` | One set of helpers for both apps: money, short money, percent, dates, Vietnam time and the demo clock's time of day; the customer wording the server does not do (short amounts, "mức nên giữ", the formulas of "Con số này từ đâu?") and the RM's `noCodes`. The server cleans every customer string first with `plainText` of `@biz/contracts`, which "Khách sẽ thấy" calls too; figures come from the server with their source, the web does no arithmetic on them | [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127) |
| `src/App.tsx` | Theme, links, layers, and Astryx's `InternationalizationProvider` in `vi-VN`, so the date picker and Astryx's own labels are Vietnamese | [ASM §Crit-SD](../../docs/0.%20ASSIGNMENT.md:189) |
| `src/themes/vona/` | The Vona theme (`vonaTheme.ts`, built with `pnpm --filter @biz/web theme`); `--vona-primary` / `--vona-on-primary` for the mascot in light and dark | [ASM §Crit-SD](../../docs/0.%20ASSIGNMENT.md:189) |

Checks: `pnpm --filter @biz/web typecheck`, `pnpm vitest run --project @biz/web`, `pnpm --filter @biz/web build` then `npx astryx doctor --built dist` (from `apps/web`).
