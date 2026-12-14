// Dev and demo entry: `pnpm dev` (root) starts this next to the web app; Vite proxies /api to API_PORT.
import { loadEnv } from '@biz/data';
import { API_PREFIX, buildApp } from './app.ts';

loadEnv();
// Demo pacing so the "analyzing" screen shows each step; an explicit 0 in .env is kept.
process.env.RUN_STEP_DELAY_MS ??= '400';

const app = buildApp();
const port = Number(process.env.API_PORT || 8787);
await app.listen({ port, host: 'localhost' });
app.log.info(`Biziness API on http://localhost:${port}${API_PREFIX}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().finally(() => process.exit(0)));
}
