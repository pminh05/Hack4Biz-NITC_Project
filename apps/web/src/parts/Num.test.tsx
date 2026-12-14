import type { TracedNumber } from '@biz/contracts';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderApp } from '../test/render.tsx';
import { Num } from './Num.tsx';

const value: TracedNumber = {
  value: -412_000_000,
  display: '-412 tr',
  source: { table: 'weekly_cashflow_forecast', column: 'so_du_cuoi', rows: 'tuần 22/12–28/12' },
  formula: 'số dư đầu tuần + tiền vào − tiền ra',
};

test('<Num> shows the figure and opens "Con số này từ đâu?" with table, column, rows and formula', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
  renderApp(<Num value={value} label="Số dư thấp nhất" />);
  const figure = screen.getByRole('button', { name: /-412 tr/ });
  expect(screen.queryByRole('dialog', { name: 'Con số này từ đâu?' })).toBeNull();
  fireEvent.click(figure);
  const sheet = await screen.findByRole('dialog', { name: 'Con số này từ đâu?' });
  expect(sheet.textContent).toContain('-412 tr');
  for (const text of ['Số dư thấp nhất', 'weekly_cashflow_forecast', 'so_du_cuoi', 'tuần 22/12–28/12', 'số dư đầu tuần + tiền vào − tiền ra', 'Cách tính', 'Lấy từ']) {
    expect(screen.getByText(text)).toBeTruthy();
  }
});
