// Every error code of the Contract over HTTP, each as `{ error: { code, message, trace_id } }`.
import { OrchestratorError, llmConfig } from '@biz/agent';
import { ApiError, AskResponse, RunStarted } from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_SCOPES, testApp, type Reply, type TestApp } from './test-support.ts';

let t: TestApp;
afterEach(async () => t?.dispose());

function expectError(r: Reply, status: number, code: string) {
  expect([r.status, r.body?.error?.code]).toEqual([status, code]);
  ApiError.parse(r.body); // INTERNAL too: it is a Contract code (P12 finding 13)
  expect(r.body.error.trace_id).toBe(r.headers['x-trace-id']);
  expect(r.body.error.message).toBeTruthy();
}

/** A case consented, run and waiting for the RM. */
async function pending(id: string) {
  await t.api('POST', `/cases/${id}/consent`, 'owner', { scopes: ALL_SCOPES });
  const { runId } = RunStarted.parse((await t.api('POST', `/cases/${id}/runs`, 'accountant', {})).body);
  await t.settle(runId);
  return runId;
}

describe('error codes [ASM §6.4]', () => {
  it('CONSENT_REQUIRED 403: no data before consent [ASM §6.4-P3]', async () => {
    t = await testApp();
    expectError(await t.api('GET', '/cases/SME0009/snapshot', 'accountant'), 403, 'CONSENT_REQUIRED');
    expectError(await t.api('POST', '/cases/SME0009/runs', 'accountant', {}), 403, 'CONSENT_REQUIRED');
    expectError(await t.api('GET', '/cases/SME0009/health', 'owner'), 403, 'CONSENT_REQUIRED');
    expect(t.reads).toEqual([]);
  });

  it('AWAITING_RM 423: the SME side asks for advice the RM has not approved [ASM §6.4-P1]', async () => {
    t = await testApp();
    await pending('SME0009');
    expectError(await t.api('GET', '/cases/SME0009/dossier', 'owner'), 423, 'AWAITING_RM');
  });

  it('INVALID_STATE 409: consent twice, run while running, review when not pending, note after approval', async () => {
    t = await testApp();
    await t.api('POST', '/cases/SME0009/consent', 'owner', { scopes: ALL_SCOPES });
    expectError(await t.api('POST', '/cases/SME0009/consent', 'owner', { scopes: ALL_SCOPES }), 409, 'INVALID_STATE');
    expectError(await t.api('POST', '/cases/SME0009/review', 'rm', { action: 'approve' }), 409, 'INVALID_STATE');
    const { runId } = RunStarted.parse((await t.api('POST', '/cases/SME0009/runs', 'accountant', {})).body);
    expectError(await t.api('POST', '/cases/SME0009/runs', 'accountant', {}), 409, 'INVALID_STATE');
    await t.settle(runId);
    await t.api('POST', '/cases/SME0009/review', 'rm', { action: 'approve' });
    expectError(await t.api('PATCH', '/cases/SME0009/note', 'rm', { note: 'Thêm ghi chú' }), 409, 'INVALID_STATE');
  });

  it('REASON_REQUIRED 422: a return needs a reason', async () => {
    t = await testApp();
    await pending('SME1091');
    expectError(await t.api('POST', '/cases/SME1091/review', 'rm', { action: 'return' }), 422, 'REASON_REQUIRED');
    expectError(await t.api('POST', '/cases/SME1091/review', 'rm', { action: 'return', reason: '   ' }), 422, 'REASON_REQUIRED');
  });

  it('LLM_UNAVAILABLE: a failing LLM still answers with the code-written sentence and fallback: true', async () => {
    const live = { ...llmConfig({ LLM_MODE: 'live', OPENROUTER_API_KEY: 'test-key', LLM_MODEL: 'test/model' }), mode: 'live' as const };
    t = await testApp({ llm: { config: live, fetch: (() => Promise.reject(new Error('LLM down'))) as unknown as typeof fetch } });
    await pending('SME0009');
    const r = await t.api('POST', '/cases/SME0009/ask', 'rm', { question: 'Nhu cầu vốn là bao nhiêu?' });
    expect(r.status).toBe(200);
    expect(AskResponse.parse(r.body)).toMatchObject({ fallback: true });
  });

  it('LLM_UNAVAILABLE 502: if the orchestrator ever raises it, the API answers 502 in the error shape', async () => {
    t = await testApp({ wrap: (o) => ({ ...o, ask: async () => { throw new OrchestratorError('LLM_UNAVAILABLE', 'LLM không phản hồi'); } }) });
    expectError(await t.api('POST', '/cases/SME0009/ask', 'owner', { question: 'Bao giờ thiếu tiền?' }), 502, 'LLM_UNAVAILABLE');
  });

  it('NOT_FOUND 404: unknown case, unknown run, health before the first run, unknown route', async () => {
    t = await testApp();
    expectError(await t.api('POST', '/cases/SME9999/consent', 'owner', { scopes: ALL_SCOPES }), 404, 'NOT_FOUND');
    expectError(await t.api('GET', '/runs/r-nope', 'rm'), 404, 'NOT_FOUND');
    await t.api('POST', '/cases/SME0007/consent', 'owner', { scopes: ALL_SCOPES });
    expectError(await t.api('GET', '/cases/SME0007/health', 'owner'), 404, 'NOT_FOUND');
    expectError(await t.api('GET', '/nope', 'rm'), 404, 'NOT_FOUND');
    expectError(await t.api('PUT', '/cases/SME0007/consent', 'owner', {}), 404, 'NOT_FOUND');
  });

  it('FORBIDDEN_ROLE 403: no X-Role, an unknown role, the wrong role', async () => {
    t = await testApp();
    expectError(await t.api('GET', '/cases', null), 403, 'FORBIDDEN_ROLE');
    expectError(await t.api('GET', '/cases', 'admin' as never), 403, 'FORBIDDEN_ROLE');
    expectError(await t.api('POST', '/cases/SME0009/review', 'owner', { action: 'approve' }), 403, 'FORBIDDEN_ROLE');
  });

  it('INVALID_INPUT 422: bad case id, empty text, params out of range or unknown, partial consent, bad JSON', async () => {
    t = await testApp();
    expectError(await t.api('GET', '/cases/..%2FSME0009/snapshot', 'accountant'), 422, 'INVALID_INPUT');
    expectError(await t.api('POST', '/cases/SME0009/consent', 'owner', { scopes: { cic: true, acct: true, inv: false } }), 422, 'INVALID_INPUT');
    expectError(await t.api('POST', '/cases/SME0009/consent', 'owner', { scopes: { cic: 'yes' } }), 422, 'INVALID_INPUT');
    await t.api('POST', '/cases/SME0009/consent', 'owner', { scopes: ALL_SCOPES });
    expectError(await t.api('POST', '/cases/SME0009/flags', 'accountant', { text: '  ' }), 422, 'INVALID_INPUT');
    expectError(await t.api('POST', '/cases/SME0009/runs', 'accountant', { submitDate: '23/12/2026' }), 422, 'INVALID_INPUT');
    expectError(await t.api('PUT', '/params', 'ops', { bufferDays: 999 }), 422, 'INVALID_INPUT');
    expectError(await t.api('PUT', '/params', 'ops', { notAParam: 1 }), 422, 'INVALID_INPUT');
    expectError(await t.api('POST', '/cases/SME0009/flags', 'accountant', '{"text":'), 422, 'INVALID_INPUT');
    expectError(await t.api('GET', '/audit?from=yesterday', 'ops'), 422, 'INVALID_INPUT');
  });

  it('an unexpected fault is a 500 in the same shape, logged with its trace_id and without the body [ASM §6.4-P4]', async () => {
    const logs: string[] = [];
    t = await testApp({ logs, wrap: (o) => ({ ...o, queue: () => ({ cases: 'nope' }) as never }) });
    const r = await t.api('GET', '/cases', 'rm');
    expectError(r, 500, 'INTERNAL');
    const line = logs.map((l) => JSON.parse(l)).find((l) => l.reqId === r.body.error.trace_id && l.level === 50);
    expect(line?.detail).toContain('response breaks the contract');
  });
});
