# api · /api/v1 over the orchestrator (P07)

Fastify server that exposes the orchestrator of `@biz/agent` over HTTP: the 13 endpoints of the [Contract](../../ref/prototype/canvas/Contract.dc.html) plus `GET /cases`, `GET /runs/{runId}/trace` and `POST /demo/reset` for the demo. One route per entry of `ENDPOINTS` in [@biz/contracts](../../packages/contracts/src/api.ts). No route disburses, signs or approves a loan [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127).

| File | Does |
| --- | --- |
| [route.ts](src/route.ts) | `X-Role` against the "Vai" column (403 `FORBIDDEN_ROLE`), zod parse of params, query, body and of the response |
| [errors.ts](src/errors.ts) | Every error as `{ error: { code, message, trace_id } }`; `trace_id` is also the `X-Trace-Id` header |
| [routes/](src/routes/index.ts) | `cases`, `runs`, `review`, `ops`: each handler only calls the orchestrator |
| [app.ts](src/app.ts), [server.ts](src/server.ts) | `buildApp()` for tests, the server on `API_PORT` for `pnpm dev` |
| [openapi.ts](src/openapi.ts) | Writes [openapi.json](openapi.json) from the zod schemas: raw material for the API spec [ASM §8-D7](../../docs/0.%20ASSIGNMENT.md:155) |

Guards, enforced by the orchestrator and checked again by the tests here:

- Consent first: no case data before it, `CONSENT_REQUIRED` 403 [ASM §6.4-P3](../../docs/0.%20ASSIGNMENT.md:128).
- Owner and accountant get `AWAITING_RM` 423 on `/dossier` until the RM approves [ASM §6.4-P1](../../docs/0.%20ASSIGNMENT.md:126).
- Each request reads the case in its path; `GET /runs/{runId}?caseId=` refuses a run of another case (404) [ASM §Crit-Penalty](../../docs/0.%20ASSIGNMENT.md:193).
- Log lines carry method, path, role and error code, never a body, so typed names never reach the log [ASM §6.4-P4](../../docs/0.%20ASSIGNMENT.md:129). The audit of each state change is written by the orchestrator, once.
- `POST /ask` answers with the code-written sentence and `fallback: true` when the LLM fails [ASM §2-Q3](../../docs/0.%20ASSIGNMENT.md:42).

Settings from the root `.env`: `API_PORT` (8787), `APP_DB_PATH`, `LOG_LEVEL`, `LLM_MODE`, `RUN_STEP_DELAY_MS` (400 under `pnpm dev` when unset).

```sh
pnpm dev                                   # API on :8787 and web on :5173 (Vite proxies /api)
curl -H "X-Role: rm" localhost:5173/api/v1/cases
pnpm --filter @biz/api openapi             # regenerate openapi.json after a contract change
pnpm vitest run apps/api                   # fastify.inject tests: temp app.sqlite, LLM mock, no network
```
