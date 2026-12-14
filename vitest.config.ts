import { defineConfig } from 'vitest/config';

// One run for the whole workspace: every package or app folder is a project
// (its own vitest.config.ts is used when present), plus the root tools.
export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/*', { test: { name: 'tools', include: ['tools/**/*.test.ts'] } }],
    passWithNoTests: true,
  },
});
