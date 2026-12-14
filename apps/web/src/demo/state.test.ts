import { expect, test } from 'vitest';
import { DEFAULT_DEMO, demoSearch, parseDemo } from './state.ts';

test('demo state round-trips through the URL', () => {
  const demo = { role: 'rm', caseId: 'SME1136', frame: 'web', bar: false } as const;
  expect(demoSearch(demo)).toBe('?role=rm&case=SME1136&frame=web&demo=0');
  expect(parseDemo(demoSearch(demo))).toEqual(demo);
});

test('unknown values fall back to the defaults; ?demo=0 alone hides the bar', () => {
  expect(parseDemo('?role=admin&case=SME9999&frame=tv')).toEqual(DEFAULT_DEMO);
  expect(parseDemo('?demo=0')).toEqual({ ...DEFAULT_DEMO, bar: false });
});
