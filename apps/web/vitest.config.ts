import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { name: '@biz/web', environment: 'happy-dom', include: ['src/**/*.test.{ts,tsx}'], setupFiles: ['src/test/setup.ts'],
    // The existing suites read the Vietnamese copy; English is checked by its own tests (inLang / stubEnv).
    env: { APP_LANG: 'vi', VITE_APP_LANG: 'vi' } },
});
