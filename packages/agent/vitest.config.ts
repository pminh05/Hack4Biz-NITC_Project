import { defineConfig } from 'vitest/config';

// Tests that open a store load PGlite (WebAssembly Postgres). Liftoff only (no optimizing tier) halves its memory
// (~0.9 GB to ~0.45 GB a worker) and is as fast for short tests. The first store of a worker pays PGlite's start
// (a few seconds, more when workers start together), hence the longer timeout.
export default defineConfig({ test: { name: '@biz/agent', execArgv: ['--liftoff-only'], testTimeout: 30_000 } });
