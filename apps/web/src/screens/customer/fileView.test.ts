import { expect, test } from 'vitest';
import { blockersOf, fileOf } from './fileView.ts';
import type { Act, Dossier } from './planView.ts';
import dossier9 from './sme0009.dossier.json';

// The owner's file card on Tổng quan: levels, the bank's own papers, blockers, three actions [ASM §2-Q5].

const d9 = dossier9 as unknown as Dossier;
const base = d9.docs.filter((x) => x.kind === 'Chung');
const clean = { overdue: false, cic: 1, structural: false, gm: 0.2, opexR: 0.1, lossOrders: [] };
const metrics = clean as unknown as Parameters<typeof fileOf>[0]['metrics'];
const none = () => false;
const run = (o: Partial<Parameters<typeof fileOf>[0]> = {}) =>
  fileOf({ status: 'pending', base, dossier: null, acts: [], isTicked: none, isDone: none, metrics, ...o });

test('before the review: five common papers and the accountant check; the bank gets statements and CIC', () => {
  const f = run();
  expect(f.kind).toBe('base');
  expect(f.items).toHaveLength(6);
  expect(f.items.filter((i) => i.byBank).map((i) => i.name)).toEqual(['Giấy ủy quyền tra cứu CIC', 'Sao kê tài khoản thanh toán 12 tháng']);
  expect(f.done).toBe(5); // only the tax return is missing
  expect(f.level).toBe('near');
  expect(f.actions).toEqual([{ kind: 'doc', key: 'Tờ khai thuế 12 tháng gần nhất', title: 'Tờ khai thuế 12 tháng gần nhất', who: 'Khách nộp', due: null }]);
  expect(run({ isTicked: (n) => n.startsWith('Tờ khai') })).toMatchObject({ done: 6, level: 'near', actions: [] });
});

test('the dossier waits for the approval [ASM §6.4-P1]', () => {
  expect(run({ dossier: d9 }).kind).toBe('base');
});

test('after approval, a loan plan: product papers, the deadline on every one, then "Nộp hồ sơ trước"', () => {
  const f = run({ status: 'approved', dossier: d9 });
  expect(f).toMatchObject({ kind: 'loan', due: '2026-12-15', done: 5 });
  expect(f.items).toHaveLength(8);
  expect(f.level).toBe('not'); // three missing: tax return, plan for the money, collateral papers
  expect(f.actions.map((a) => a.key)).toEqual(['Tờ khai thuế 12 tháng gần nhất', 'Phương án sử dụng vốn', 'Giấy tờ tài sản bảo đảm (nếu có)']);
  expect(f.actions.every((a) => a.due === '2026-12-15')).toBe(true);
  const two = run({ status: 'approved', dossier: d9, isTicked: (n) => n.startsWith('Tờ khai') });
  expect(two.level).toBe('near');
  const all = run({ status: 'approved', dossier: d9, isTicked: () => true });
  expect(all).toMatchObject({ level: 'ready', done: 8, actions: [{ kind: 'submit', due: '2026-12-15' }] });
});

test('blockers come before everything: overdue debt, CIC group 2+, a structural loss or a loss order', () => {
  expect(blockersOf({ ...clean, overdue: true, cic: 3 } as never).map((b) => b.k)).toEqual(['overdue', 'cic']);
  expect(blockersOf({ ...clean, structural: true, lossOrders: [{}] } as never).map((b) => b.k)).toEqual(['loss']);
  expect(blockersOf({ ...clean, lossOrders: [{}, {}] } as never)).toEqual([{ k: 'order', n: 2 }]);
  const f = run({ status: 'approved', dossier: d9, isTicked: () => true, metrics: { ...clean, cic: 2 } as never });
  expect(f.level).toBe('not');
});

test('no-loan plan: the steps are the items; no level; three steps at most', () => {
  const acts = ['a', 'b', 'c', 'd'].map((k) => ({ key: k, title: k, detail: '', amount: null })) as Act[];
  const f = run({ status: 'approved', dossier: { ...d9, type: 'no_borrow' }, acts, isDone: (k) => k === 'a' });
  expect(f).toMatchObject({ kind: 'plan', level: null, done: 1, more: 0 });
  expect(f.actions.map((a) => a.key)).toEqual(['b', 'c', 'd']);
  const g = run({ status: 'approved', dossier: { ...d9, type: 'no_borrow' }, acts, isDone: none });
  expect(g.more).toBe(1);
});

test('no shortage: says so, keeps the common papers', () => {
  const f = run({ status: 'approved', dossier: { ...d9, type: 'none' } });
  expect(f).toMatchObject({ kind: 'none', level: null, done: 5 });
  expect(f.items).toHaveLength(6);
});
