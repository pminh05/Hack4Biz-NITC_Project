// Dev and demo entry: `pnpm dev` (root) starts this next to the web app; Vite proxies /api to API_PORT.
import { openStore, storeTarget } from '@biz/agent';
import { loadEnv } from '@biz/data';
import { API_PREFIX, buildApp } from './app.ts';

loadEnv();
// Demo pacing so the "analyzing" screen shows each step; an explicit 0 in .env is kept.
process.env.RUN_STEP_DELAY_MS ??= '400';

const app = buildApp();
const port = Number(process.env.API_PORT || 8787);
try {
  await app.listen({ port, host: 'localhost' });
} catch (e) {
  // A store that cannot open (schema missing, DATABASE_* incomplete): one clear line, no stack.
  console.error(`Biziness API did not start: ${(e as Error).message}`);
  process.exit(1);
}
app.log.info(`Biziness API on http://localhost:${port}${API_PREFIX} (store: ${storeTarget().kind})`);
// The Ops self-test runs on a scratch in-memory store: make its PGlite template now, not on the first click.
void openStore(':memory:').then((s) => s.close(), () => undefined);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().finally(() => process.exit(0)));
}
