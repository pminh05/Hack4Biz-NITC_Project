import { findBanned, findCodes } from '@biz/contracts';
import { expect, test } from 'vitest';
import { vi as copy } from './vi.ts';

// [ASM §6.4-P2] Customer screens never promise credit and never show internal codes: the one list of
// @biz/contracts (case, diacritics, punctuation and spacing folded), shared with the server guard.

const strings = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v('1'))] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];

test('customer copy has no promise of credit and no internal codes', () => {
  const customer = strings({ app: copy.app, num: copy.num, chart: copy.chart, errors: copy.errors, disclaimer: copy.disclaimer, serverDown: copy.serverDown });
  expect(customer.length).toBeGreaterThan(20);
  for (const s of customer) expect([...findBanned(s), ...findCodes(s)], s).toEqual([]);
  expect(findBanned(copy.disclaimer)).toEqual([]); // "chưa phải quyết định cấp tín dụng" is the disclaimer itself
});

// [ASM §6.4-P1] Dòng tiền opens before the RM approves the advice: its words state the figures, never whether to borrow.
test('cash copy, read before the review, does not talk about borrowing', () => {
  for (const s of strings(copy.app.cash)) expect(s).not.toMatch(/\bvay\b/i);
});
