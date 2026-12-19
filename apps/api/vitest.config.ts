import { defineConfig } from 'vitest/config';

// APP_LANG=vi: the existing suites read the Vietnamese text; English is checked with inLang('en', …).
// Same as packages/agent: the API tests open a PGlite store; Liftoff only halves its memory, and the first store
// of a worker pays PGlite's start.
export default defineConfig({ test: { name: '@biz/api', execArgv: ['--liftoff-only'], testTimeout: 30_000, env: { APP_LANG: 'vi' } } });
