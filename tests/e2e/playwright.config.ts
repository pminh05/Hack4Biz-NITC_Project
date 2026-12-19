import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

// The app as `pnpm dev` runs it, on its own ports and a throwaway PGlite store, LLM mocked:
// API 8827, web 5213. A second API on 8828 runs the LLM "live" against a closed local port,
// so every LLM call fails and the code-written sentences must take over. [ASM §Crit-MVP]
// The specs read the Vietnamese labels, so both servers run the Vietnamese product (APP_LANG=vi); English is
// the default everywhere else.
export const PORTS = { api: 8827, web: 5213, brokenApi: 8828, closed: 8829 } as const;

const root = resolve(import.meta.dirname, '../..');
// Workers inherit the main process env, so they reuse the folder made here.
const dir = (process.env.BIZ_E2E_DIR ??= mkdtempSync(join(tmpdir(), 'biz-e2e-')));

const api = (port: number, db: string, extra: Record<string, string> = {}) => ({
  command: 'pnpm --filter @biz/api start',
  cwd: root,
  url: `http://localhost:${port}/api/v1/cases`,
  reuseExistingServer: false,
  timeout: 120_000,
  // APP_STORE=pglite: a throwaway local store even when .env points DATABASE_URL at Supabase.
  env: { APP_LANG: 'vi', API_PORT: String(port), APP_STORE: 'pglite', APP_DB_PATH: join(dir, db), LLM_MODE: 'mock', RUN_STEP_DELAY_MS: '50', LOG_LEVEL: 'warn', ...extra },
});

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // one server and one demo store: tests reset it and run in turn
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORTS.web}`,
    viewport: { width: 1440, height: 900 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: [
    api(PORTS.api, 'app.pglite'),
    api(PORTS.brokenApi, 'broken.pglite', {
      LLM_MODE: 'live',
      OPENROUTER_API_KEY: 'e2e-not-a-key',
      OPENROUTER_BASE_URL: `http://127.0.0.1:${PORTS.closed}/api/v1`,
      LLM_MODEL: 'e2e/no-model',
      LLM_FALLBACK_MODELS: '',
      LLM_TIMEOUT_MS: '3000',
    }),
    {
      command: 'pnpm --filter @biz/web dev --strictPort',
      cwd: root,
      url: `http://localhost:${PORTS.web}`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { APP_LANG: 'vi', WEB_PORT: String(PORTS.web), API_PORT: String(PORTS.api) },
    },
  ],
});
