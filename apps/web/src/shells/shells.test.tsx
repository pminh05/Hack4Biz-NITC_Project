import { screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { SCREENS, type AppScreenDef, type ConsoleScreenDef } from '../routes.ts';
import { renderApp } from '../test/render.tsx';
import { ConsoleShell } from './ConsoleShell.tsx';
import { CustomerShell } from './CustomerShell.tsx';

const DISCLAIMER = 'Đây là lời tư vấn, chưa phải quyết định cho vay.';
const home = SCREENS.find((s): s is AppScreenDef => s.path === '/app/home')!;
const queue = SCREENS.find((s): s is ConsoleScreenDef => s.path === '/console/queue')!;

const offline = () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

test('customer shell shows the disclaimer, the 4 tabs and the server-down banner', async () => {
  offline();
  renderApp(<CustomerShell screen={home} />, '/app/home?role=owner&case=SME0009&frame=web');
  expect(screen.getByText(DISCLAIMER)).toBeTruthy();
  for (const tab of ['Tổng quan', 'Dòng tiền', 'Phương án', 'Hỏi Bizziz']) expect(screen.getAllByText(tab).length).toBeGreaterThan(0);
  await waitFor(() => expect(screen.getByText('Không kết nối được máy chủ')).toBeTruthy());
});

test('console shell shows the disclaimer, the page header and the five protections', async () => {
  offline();
  renderApp(<ConsoleShell screen={queue} />, '/console/queue?role=rm&case=SME0009');
  expect(screen.getByText(DISCLAIMER)).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Hồ sơ tư vấn chờ duyệt' })).toBeTruthy();
  expect(screen.getByText('Bảo vệ khách hàng')).toBeTruthy();
  expect(screen.getByText('5/5 lớp đang bật')).toBeTruthy();
  await waitFor(() => expect(screen.getByText('Không kết nối được máy chủ')).toBeTruthy());
});
