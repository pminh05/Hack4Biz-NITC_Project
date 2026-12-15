// P12 findings 1–3: the SME side receives no advice before the RM approves it, and the RM approves the very run
// it read. In-memory store, LLM mock. [ASM §6.4-P1] [ASM §Crit-Penalty]
import { CasesResponse, ReviewResponse, RunStarted, RunView, type Role } from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_SCOPES, testApp, type TestApp } from './test-support.ts';

let t: TestApp;
afterEach(async () => t?.dispose());

const id = 'SME0009';
const row = async (role: Role, caseId = id) => CasesResponse.parse((await t.api('GET', '/cases', role)).body).cases.find((c) => c.case_id === caseId)!;

async function pending(caseId = id) {
  await t.api('POST', `/cases/${caseId}/consent`, 'owner', { scopes: ALL_SCOPES });
  const { runId } = RunStarted.parse((await t.api('POST', `/cases/${caseId}/runs`, 'accountant', {})).body);
  await t.settle(runId);
  return runId;
}

describe('GET /cases (finding 1)', () => {
  it('owner and accountant see no type, need or runId before approval, of this case or any other', async () => {
    t = await testApp();
    const runId = await pending();
    await pending('SME1091');
    for (const role of ['owner', 'accountant'] as const) {
      for (const caseId of [id, 'SME1091']) expect(await row(role, caseId)).toMatchObject({ status: 'pending', type: null, need: null, runId: null });
    }
    expect(await row('rm')).toMatchObject({ status: 'pending', type: 'borrow', runId });
    expect((await row('rm')).need).toBeGreaterThan(0);
    await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'approve' });
    expect(await row('owner')).toMatchObject({ status: 'approved', type: null, need: null, runId: null }); // the dossier carries it
    expect(await row('owner', 'SME1091')).toMatchObject({ type: null, need: null }); // still pending
  });

  // P12 finding 24: the list carries every case, so an approved case shows nobody on the SME side its conclusion.
  it('after another case is approved, owner and accountant still see no type, need or runId of it', async () => {
    t = await testApp();
    await pending('SME0007');
    await t.api('POST', '/cases/SME0007/review', 'rm', { action: 'approve' });
    for (const role of ['owner', 'accountant'] as const) {
      expect(await row(role, 'SME0007')).toMatchObject({ status: 'approved', type: null, need: null, runId: null });
    }
    expect(await row('rm', 'SME0007')).toMatchObject({ status: 'approved', type: 'no_borrow' });
  });
});

describe('GET /runs/{runId} (finding 2)', () => {
  it('the SME side must name the case, and reads no product, conclusion or amount in steps 4–9 before approval', async () => {
    t = await testApp();
    const runId = await pending();
    expect((await t.api('GET', `/runs/${runId}`, 'accountant')).status).toBe(422);
    expect((await t.api('GET', `/runs/${runId}?caseId=SME1091`, 'owner')).status).toBe(404);
    for (const role of ['owner', 'accountant'] as const) {
      const r = RunView.parse((await t.api('GET', `/runs/${runId}?caseId=${id}`, role)).body);
      expect(r.steps.map((s) => s.status)).toEqual([...Array(9).fill('done'), 'pending']);
      expect(r.steps.slice(3, 9).map((s) => [s.inputSummary, s.outputSummary])).toEqual(Array(6).fill(['', 'Đã xong']));
      expect(r.steps.slice(3, 9).every((s) => s.ms >= 0)).toBe(true);
      expect(JSON.stringify(r)).not.toMatch(/P-[A-Z]{2,}|Nên vay|Đứng đầu|kết luận/);
    }
    const rm = RunView.parse((await t.api('GET', `/runs/${runId}`, 'rm')).body);
    expect(rm.steps[8]!.outputSummary).toMatch(/^Nên vay: P-/);
    await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'approve' });
    const seen = RunView.parse((await t.api('GET', `/runs/${runId}?caseId=${id}`, 'owner')).body);
    expect(seen.steps[8]!.outputSummary).toMatch(/^Nên vay: P-/); // approved: the advice may be read
  });
});

describe('runs and review (finding 3)', () => {
  it('no rerun while the RM reviews or after approval; a review names the run it read', async () => {
    t = await testApp();
    const first = await pending();
    expect((await t.api('POST', `/cases/${id}/runs`, 'accountant', { submitDate: '2026-12-10' })).body.error.code).toBe('INVALID_STATE');
    const back = ReviewResponse.parse((await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ', runId: first })).body);
    const second = back.runId!;
    await t.settle(second);
    const stale = await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'approve', runId: first });
    expect([stale.status, stale.body.error.code]).toEqual([409, 'INVALID_STATE']);
    expect((await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'approve', runId: second })).body).toEqual({ status: 'approved' });
    expect((await t.api('POST', `/cases/${id}/runs`, 'accountant', {})).body.error.code).toBe('INVALID_STATE');
    expect((await t.api('GET', `/cases/${id}/dossier`, 'owner')).status).toBe(200); // the approved advice stays
  });
});
