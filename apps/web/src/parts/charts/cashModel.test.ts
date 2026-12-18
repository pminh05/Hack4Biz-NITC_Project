import { expect, test } from 'vitest';
import { axisMoney, cashRows, niceScale, weekTicks, zeroAt, type CashWeek } from './cashModel.ts';

const wk = (k: number, start: string, thu: number, chi: number, b: number): CashWeek => ({ k, start, end: start, thu, chi, b });
// Chị Hoa's shape in small: steady weeks, one big payment in week 3, one big receipt in week 5.
const weeks = [
  wk(1, '2026-12-03', 100, 90, 110),
  wk(2, '2026-12-10', 100, 110, 100),
  wk(3, '2026-12-17', 100, 700, -500),
  wk(4, '2026-12-31', 100, 95, -495),
  wk(5, '2027-01-07', 720, 100, 125),
];

test('each week opens on the previous close, today for the first', () => {
  const rows = cashRows(weeks, 100);
  expect(rows.map((r) => r.open)).toEqual([100, 110, 100, -500, -495]);
  expect(rows.map((r) => r.out)).toEqual([-90, -110, -700, -95, -100]);
});

test('only the unusually large weeks are flagged, and the big payment by its date', () => {
  const rows = cashRows(weeks, 100, '2026-12-17');
  expect(rows.filter((r) => r.bigOut).map((r) => r.k)).toEqual([3]);
  expect(rows.filter((r) => r.bigIn).map((r) => r.k)).toEqual([5]);
  expect(rows.filter((r) => r.crit).map((r) => r.k)).toEqual([3]);
});

test('the late scenario lines up by week', () => {
  const rows = cashRows(weeks, 100, '', [{ k: 2, b: 80 }]);
  expect(rows.map((r) => r.late)).toEqual([undefined, 80, undefined, undefined, undefined]);
});

test('axis money reads short, with a true minus and a decimal comma', () => {
  expect(axisMoney(0)).toBe('0');
  expect(axisMoney(-4e9)).toBe('−4 tỷ');
  expect(axisMoney(2.5e9)).toBe('2,5 tỷ');
  expect(axisMoney(500e6)).toBe('500 tr');
});

test('month ticks on a long range, every other week on a short one', () => {
  const long = cashRows([...weeks, ...weeks.map((w) => ({ ...w, k: w.k + 5 })), ...weeks.map((w) => ({ ...w, k: w.k + 10 }))], 0);
  expect(weekTicks(long).ticks.slice(0, 2)).toEqual([1, 5]);
  expect(weekTicks(long).label(1)).toBe('thg 12');
  expect(weekTicks(long).label(5)).toBe('thg 1');
  const short = weekTicks(cashRows(weeks, 0));
  expect(short.ticks).toEqual([1, 3, 5]);
  expect(short.label(3)).toBe('17/12');
});

test('zero sits where the balance crosses it', () => {
  expect(zeroAt(-3, 1)).toBe(0.25);
  expect(zeroAt(1, 5)).toBe(1);
  expect(zeroAt(-5, -1)).toBe(0);
});

test('the y-scale leaves room under the lowest week and ticks on round steps', () => {
  const { domain, ticks } = niceScale(-4.96e9, 2.14e9);
  expect(domain[0]).toBeLessThan(-4.96e9 - 0.3e9);
  expect(ticks).toContain(0);
  expect(ticks.every((t) => t % 0.5e9 === 0)).toBe(true);
  expect(domain).toEqual([ticks[0], ticks.at(-1)]);
});
