import { findBanned, findCodes } from '@biz/contracts';
import { expect, test } from 'vitest';
import { en as copy } from './en.ts';
import { vi } from './vi.ts';

// [ASM §6.4-P2] Customer screens never promise credit and never show internal codes: the one list of
// @biz/contracts, shared with the server guard. The twin of vi.test.ts for the English copy.

const strings = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v('1'))] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];

const customer = () => strings({ app: copy.app, num: copy.num, chart: copy.chart, errors: copy.errors, disclaimer: copy.disclaimer, serverDown: copy.serverDown });

test('customer copy has no promise of credit and no internal codes', () => {
  const all = customer();
  expect(all.length).toBeGreaterThan(20);
  for (const s of all) expect([...findBanned(s), ...findCodes(s)], s).toEqual([]);
  expect(copy.disclaimer).toBe('This is advice, not a lending decision.');
});

// [ASM §6.4-P1] Cash flow opens before the RM reviews the advice: its words state the figures, never whether to borrow.
test('cash copy, read before the review, does not talk about borrowing', () => {
  for (const s of strings(copy.app.cash)) expect(s).not.toMatch(/\bborrow|\bloan/i);
});

// English first: no Vietnamese left behind; the personas keep their names (Mr Hùng, Ms Thảo, Mrs Sáu, RM Tuấn).
const VI_LETTERS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const NAMES = /Hùng|Thảo|Sáu|Tuấn/g;

test('customer, shared, demo and shell copy is all English, persona names aside', () => {
  const all = [
    ...customer(),
    ...strings({ brand: copy.brand, serverDownBody: copy.serverDownBody, retry: copy.retry, demo: copy.demo, shell: copy.shell }),
  ];
  expect(all.length).toBeGreaterThan(300);
  for (const s of all) expect(s.replace(NAMES, ''), s).not.toMatch(VI_LETTERS);
});

// lib/tpl.tsx fills the {slots}: each English string keeps the Vietnamese one's, less the honorifics {h} and {H}.
const slots = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].filter((x) => x !== '{h}' && x !== '{H}').sort();
function pairs(a: unknown, b: unknown, path: string, out: [string, string, string][]) {
  if (typeof a === 'string') out.push([path, a, String(b)]);
  else if (a && typeof a === 'object') for (const k of Object.keys(a)) pairs((a as never)[k], (b as never)?.[k], `${path}.${k}`, out);
  return out;
}

test('every slot a screen fills is still there', () => {
  const all = pairs({ app: vi.app, num: vi.num, chart: vi.chart, errors: vi.errors, demo: vi.demo, shell: vi.shell }, copy, '', []);
  expect(all.length).toBeGreaterThan(300);
  for (const [path, v, e] of all) expect(slots(e), path).toEqual(slots(v));
  expect(copy.demo.cases.SME1301).toMatchObject({ title: 'Mrs', name: 'Sáu' });
});
