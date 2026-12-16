import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Res } from '../../../api.ts';
import { vi as copy } from '../../../copy/vi.ts';
import { customerSafe } from '../../../lib/plain.ts';
import { renderApp } from '../../../test/render.tsx';
import health119 from '../../customer/sme0119.health.json';
import { LateCard } from './LateCard.tsx';

// RM › Duyệt › Dòng tiền: the late-payment scenario sits beside the reference, weeks by date, no codes
// [ASM §6.2-Forecast] [ASM §6.4-P5].

const T = copy.console.review.health.late;
const fig = (value: number, display: string, table: 'accounts_receivable' | 'weekly_cashflow_forecast') =>
  ({ value, display, source: { table, column: 'thu_ky_vong_vnd', rows: 'SME0119' }, formula: 'B\'(k) = B\'(k−1) + thu\'(k) − chi(k)' });

const withLate = {
  ...health119,
  late: {
    extraDays: fig(3, '3 ngày', 'accounts_receivable'),
    minB: fig(-378e6, '−378 tr', 'weekly_cashflow_forecast'),
    minWeek: 4,
    lower: fig(477e6, '477 tr', 'weekly_cashflow_forecast'),
    firstNeg: 4,
    recoverWeek: 7,
    weeks: [],
  },
} as unknown as Res<'health'>;

test('the RM reads what late payments would do, the reference beside it', () => {
  const { container } = renderApp(<LateCard h={withLate} />, '/console/case?role=rm&case=SME0119');
  expect(screen.getByRole('heading', { name: T.title })).toBeTruthy();
  expect(screen.getAllByText('−378 tr').length).toBeGreaterThan(0);
  expect(screen.getByText(T.ref(T.noNeg))).toBeTruthy(); // the reference has no week below zero
  expect(screen.getAllByText(T.week('24/12–30/12')).length).toBeGreaterThan(0);
  expect(screen.queryByText(T.ref(T.week('14/01–20/01')))).toBeNull(); // same recovery week: no reference shown
  expect(customerSafe(container.textContent ?? '')).toBe(true);
});

test('no scenario, no card', () => {
  const { container } = renderApp(<LateCard h={{ ...withLate, late: null }} />, '/console/case?role=rm&case=SME0119');
  expect(container.textContent).toBe('');
});
