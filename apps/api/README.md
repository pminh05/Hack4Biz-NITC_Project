# api · /api/v1 over the orchestrator (P07)

Fastify server that exposes the orchestrator of `@biz/agent` over HTTP: the 13 endpoints of the [Contract](../../ref/prototype/canvas/Contract.dc.html) plus `GET /cases`, `GET /runs/{runId}/trace` and `POST /demo/reset` for the demo (without a `caseId` it resets every case and the params). One route per entry of `ENDPOINTS` in [@biz/contracts](../../packages/contracts/src/api.ts). No route disburses, signs or approves a loan [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127).

| File | Does |
| --- | --- |
| [route.ts](src/route.ts) | `X-Role` against the "Vai" column (403 `FORBIDDEN_ROLE`), zod parse of params, query, body and of the response |
| [errors.ts](src/errors.ts) | Every error as `{ error: { code, message, trace_id } }`; `trace_id` is also the `X-Trace-Id` header |
| [routes/](src/routes/index.ts) | `cases`, `runs`, `review`, `ops`: each handler only calls the orchestrator |
| [app.ts](src/app.ts), [server.ts](src/server.ts) | `buildApp()` for tests, the server on `API_PORT` for `pnpm dev` |
| [vercel.ts](src/vercel.ts), [vercel-url.ts](src/vercel-url.ts) | The same app as a Vercel Function (`pnpm build:vercel`, [DEPLOY.md](../../DEPLOY.md)): one app per instance, background runs kept alive by `waitUntil` |
| [openapi.ts](src/openapi.ts) | Writes [openapi.json](openapi.json) from the zod schemas: raw material for the API spec [ASM §8-D7](../../docs/0.%20ASSIGNMENT.md:155) |

Guards, enforced by the orchestrator and checked again by the tests here:

- Consent first: no case data before it, `CONSENT_REQUIRED` 403 [ASM §6.4-P3](../../docs/0.%20ASSIGNMENT.md:128).
- Owner and accountant get `AWAITING_RM` 423 on `/dossier` until the RM approves; before that `GET /cases` gives them `type`, `need` = null (and `runId` only while running), and `GET /runs/{runId}` shows steps 4–9 as "Đã xong" only. A run starts only from `consented` or `returned`; `POST /review` with a stale `runId` is `INVALID_STATE` 409 [ASM §6.4-P1](../../docs/0.%20ASSIGNMENT.md:126).
- Owner and accountant read health, dossier and ask answers without internal codes or "giải ngân" (cleaned in the orchestrator) [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127).
- Each figure a customer screen shows comes with its table, column, rows and formula, the three the web used to work out included: `health.bufferDays`, `dossier.cheaperBy`, `dossier.nonLoanTotal` (P12 finding 27, `figures.test.ts`), and the totals of the yearly plan `dossier.repayment` [ASM §6.4-P5](../../docs/0.%20ASSIGNMENT.md:130).
- Each request reads the case in its path; `GET /runs/{runId}?caseId=` refuses a run of another case (404), and owner and accountant must send it (422 without) [ASM §Crit-Penalty](../../docs/0.%20ASSIGNMENT.md:193).
- An unexpected fault is `INTERNAL` 500, a Contract code, in the same error shape with its `trace_id`.
- Log lines carry method, path, role and error code, never a body, so typed names never reach the log [ASM §6.4-P4](../../docs/0.%20ASSIGNMENT.md:129). The audit of each state change is written by the orchestrator, once.
- `POST /ask` answers with the code-written sentence and `fallback: true` when the LLM fails [ASM §2-Q3](../../docs/0.%20ASSIGNMENT.md:42).

Settings from the root `.env`: `API_PORT` (8787), `DATABASE_URL` (Supabase; else PGlite at `APP_DB_PATH`), `APP_STORE`, `LOG_LEVEL`, `LLM_MODE`, `RUN_STEP_DELAY_MS` (400 under `pnpm dev`, 150 on Vercel, when unset). With `DATABASE_URL` set the server refuses to start until the schema is migrated.

```sh
pnpm dev                                   # API on :8787 and web on :5173 (Vite proxies /api)
curl -H "X-Role: rm" localhost:5173/api/v1/cases
pnpm --filter @biz/api openapi             # regenerate openapi.json after a contract change
pnpm vitest run apps/api                   # fastify.inject tests: in-memory PGlite, LLM mock, no network
```
