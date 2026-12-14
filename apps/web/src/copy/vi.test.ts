import { expect, test } from 'vitest';
import { vi as copy } from './vi.ts';

// [ASM §6.4-P2] Customer screens never promise credit and never show internal codes.
const FORBIDDEN = [/phê duyệt/i, /được vay/i, /giải ngân/i, /SME\d{4}/, /\bT\d{1,2}\b/, /§/];

const strings = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v('1'))] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];

test('customer copy has no promise of credit and no internal codes', () => {
  const customer = strings({ app: copy.app, num: copy.num, chart: copy.chart, errors: copy.errors, disclaimer: copy.disclaimer, serverDown: copy.serverDown });
  expect(customer.length).toBeGreaterThan(20);
  for (const s of customer) for (const re of FORBIDDEN) expect(s, s).not.toMatch(re);
});
