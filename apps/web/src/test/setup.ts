import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// The screens load lazily (routes.ts): on a busy machine the first chunk takes more than findBy's default 1 s.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});
