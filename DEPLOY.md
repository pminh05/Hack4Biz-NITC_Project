# Deploy · Vercel + Supabase

| What | Where |
| --- | --- |
| Web app (Vite build) | Vercel static files, SPA fallback to `/index.html` |
| API `/api/v1` (Fastify) | One Vercel Node.js Function `api` (Node 24, region `sin1`, up to 300 s), with the dataset SQLite and the prompts inside it |
| What the app writes (consent, runs, reviews, audit, params, LLM calls) | Supabase Postgres, through the transaction pooler (port 6543) |
| LLM | OpenRouter, live; `LLM_BUDGET_USD` is one cap for all instances |

## Once: Supabase

1. Note the project URL `https://<ref>.supabase.co`, the database password and the **Transaction pooler** host (Connect › Transaction pooler, e.g. `aws-0-ap-southeast-1.pooler.supabase.com`).
2. Put them in the local `.env` (`DATABASE_URL`, `DATABASE_PASSWORD`, `DATABASE_POOLER_HOST`), then:

```sh
pnpm db:check --migrate   # creates the tables once; prints "connected, schema v1" (never the URL or password)
pnpm db:check             # later: checks only; exit 2 if the schema is missing or old
```

The API refuses to start on a database without the schema. Every table has row level security and no policy, so the Supabase Data API sees nothing.

## Once: Vercel project settings › Environment Variables (Production)

`DATABASE_URL`, `DATABASE_PASSWORD`, `DATABASE_POOLER_HOST`, `OPENROUTER_API_KEY`, `LLM_MODE` (`live`), `LLM_MODEL`, `LLM_FALLBACK_MODELS`, `LLM_BUDGET_USD`.
Optional (default): `OPENROUTER_BASE_URL` (OpenRouter), `LLM_TEMPERATURE` (0.2), `LLM_MAX_TOKENS` (800), `LLM_TIMEOUT_MS` (20000), `RUN_STEP_DELAY_MS` (150), `RUN_STALE_MS` (300000), `DATABASE_POOL_MAX` (3), `LOG_LEVEL` (info), `APP_LANG` (`en`; `vi` for the Vietnamese product, read by the API and the web build alike, then reset the demo data).
Not needed: `DATASET_PATH` (the function sets its own), `APP_DB_PATH`, `APP_STORE`, `API_PORT`, `WEB_PORT`.

## Each deploy

```sh
pnpm typecheck && pnpm test
pnpm db:check                          # schema in place
pnpm build:vercel                      # writes .vercel/output (static/ + functions/api.func), prints the size
npx vercel deploy --prebuilt --prod    # first time: answer the prompts to link the folder to the project
```

Then open the production URL; `GET /api/v1/cases` with header `X-Role: rm` answers 200.

## Roll back

- Vercel: `npx vercel rollback` (the previous production deployment), or Dashboard › Deployments › an older one › Promote. Instant, no rebuild.
- Database: a deploy never changes it. The API accepts a schema at or above the version it needs, so an older build starts on a newer schema; keep migrations additive so that stays true.
- To start the demo data over: the demo bar (`POST /api/v1/demo/reset`); runs, reviews and audit lines stay (append-only).

## Notes

- A run continues after `POST /cases/{id}/runs` answers, kept alive by `waitUntil` within the function's 300 s.
- A run whose instance died is failed after `RUN_STALE_MS` of silence; the case goes back to its previous status.
- The budget cap is read from the database before each LLM job; under heavy concurrency it can be passed by about one call per instance.
- Local dev with `DATABASE_URL` in `.env` uses Supabase; add `APP_STORE=pglite` to stay on the local store.
