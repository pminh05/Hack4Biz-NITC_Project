import { defineConfig } from 'vitest/config';

// Same as packages/agent: the API tests open a PGlite store; Liftoff only halves its memory, and the first store
// of a worker pays PGlite's start.
export default defineConfig({ test: { name: '@biz/api', execArgv: ['--liftoff-only'], testTimeout: 30_000 } });
