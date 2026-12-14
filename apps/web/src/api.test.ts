import { afterEach, expect, test, vi } from 'vitest';
import { ApiFailure, call, urlFor } from './api.ts';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const stub = (res: Response | Error) => {
  const fn = vi.fn(() => (res instanceof Error ? Promise.reject(res) : Promise.resolve(res)));
  vi.stubGlobal('fetch', fn);
  return fn;
};
const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e as ApiFailure);

afterEach(() => vi.unstubAllGlobals());

test('builds the path from the contract and sends X-Role', async () => {
  expect(urlFor('health', { params: { id: 'SME0009' } })).toBe('/api/v1/cases/SME0009/health');
  const fetch = stub(json(200, { cases: [] }));
  await expect(call('cases', { role: 'rm' })).resolves.toEqual({ cases: [] });
  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe('/api/v1/cases');
  expect(init.method).toBe('GET');
  expect(init.headers).toMatchObject({ 'X-Role': 'rm' });
});

test('POST sends a JSON body', async () => {
  const fetch = stub(json(200, { reset: [] }));
  await call('demoReset', { role: 'ops', body: {} });
  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect([url, init.method, init.body]).toEqual(['/api/v1/demo/reset', 'POST', '{}']);
});

test('an API error becomes its Vietnamese message', async () => {
  stub(json(423, { error: { code: 'AWAITING_RM', message: 'awaiting', trace_id: 't-1' } }));
  const e = await failure(call('dossier', { role: 'owner', params: { id: 'SME0009' } }));
  expect(e).toBeInstanceOf(ApiFailure);
  expect([e?.code, e?.status, e?.traceId]).toEqual(['AWAITING_RM', 423, 't-1']);
  expect(e?.message).toBe('Chuyên viên VPBank đang xem lại lời tư vấn. Anh/chị sẽ nhận thông báo khi xong.');
});

test('no server: fetch failure or a proxy 502 without an API body reads "Không kết nối được máy chủ."', async () => {
  stub(new TypeError('Failed to fetch'));
  expect((await failure(call('cases', { role: 'rm' })))?.code).toBe('NETWORK');
  stub(new Response('Bad gateway', { status: 502 }));
  const e = await failure(call('cases', { role: 'rm' }));
  expect([e?.code, e?.message]).toEqual(['NETWORK', 'Không kết nối được máy chủ.']);
});

// P12 finding 13: a server fault (500 INTERNAL, in the API error shape) is not "no server".
test('a 500 INTERNAL from the API reads as a server fault with its trace id', async () => {
  stub(json(500, { error: { code: 'INTERNAL', message: 'bug', trace_id: 't-9' } }));
  const e = await failure(call('cases', { role: 'rm' }));
  expect([e?.code, e?.status, e?.traceId, e?.message]).toEqual(['INTERNAL', 500, 't-9', 'Máy chủ gặp lỗi. Thử lại sau ít phút.']);
});

test('the run read sends the case it belongs to', () => {
  expect(urlFor('run', { params: { runId: 'r-1' }, query: { caseId: 'SME0009' } })).toBe('/api/v1/runs/r-1?caseId=SME0009');
});

test('a response that breaks the contract is refused', async () => {
  stub(json(200, { cases: 'nope' }));
  expect((await failure(call('cases', { role: 'rm' })))?.code).toBe('BAD_RESPONSE');
});
