import { AskResponse, CasesResponse, CaseStatus, HealthResponse, Role } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { afterEach, describe, expect, it } from 'vitest';
import { checkBanned, checkCodes } from '../../llm/index.ts';
import { ALL_SCOPES, codeOf, testOrch, toPending, type TestOrch } from '../test-support.ts';
import { atom, seesAdvice } from './index.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('view [ASM §6.4-P1] [ASM §6.4-P5]', () => {
  it('the SME side sees the advice in one status only: approved', () => {
    for (const s of CaseStatus.options) {
      expect(seesAdvice('owner', s)).toBe(s === 'approved');
      expect(seesAdvice('accountant', s)).toBe(s === 'approved');
      expect(seesAdvice('ops', s)).toBe(false);
      expect(seesAdvice('rm', s)).toBe(true);
    }
  });

  it('caseView per role: health for SME and RM, dossier for the RM, trace for ops, edits for the RM', async () => {
    o = await testOrch();
    await toPending(o, 'SME0009');
    await o.note('SME0009', 'Cần xác nhận lãi suất', 'rm');
    const by = Object.fromEntries(await Promise.all(Role.options.map(async (r) => [r, await o.caseView('SME0009', r)] as const)));
    expect(by.owner).toMatchObject({ dossier: null, adviceLocked: true, edits: [] });
    expect(by.accountant).toMatchObject({ dossier: null, adviceLocked: true });
    expect(by.rm!.dossier?.rmNote).toBe('Cần xác nhận lãi suất');
    expect(by.rm!.edits).toHaveLength(1);
    expect(by.ops).toMatchObject({ health: null, dossier: null, adviceLocked: false });
    expect(by.ops!.run?.steps).toHaveLength(10);
    for (const r of ['owner', 'accountant', 'rm'] as const) expect(HealthResponse.safeParse(by[r]!.health).success).toBe(true);
    expect(await codeOf(() => o.caseView('SME0009', 'admin' as Role))).toBe('FORBIDDEN_ROLE');
  });

  it('health figures carry their source; labels and assumptions are plain words', async () => {
    o = await testOrch();
    await toPending(o, 'SME0007');
    const h = await o.health('SME0007', 'owner');
    expect(h.kpis.map((k) => k.key)).toContain('need');
    expect(h.kpis.every((k) => k.value.source.table && k.value.formula)).toBe(true);
    const words = [...h.kpis.map((k) => k.label), ...h.assumptions].join('\n');
    expect(checkBanned(words)).toEqual([]);
    expect(checkCodes(words)).toEqual([]);
    expect(h.assumptions.join(' ')).toContain('tạm lấy ngày đầu tuần âm đầu tiên'); // SME0007 has no critical date
  });

  it('the late-payment scenario reaches the RM only [ASM §6.2-Forecast]', async () => {
    o = await testOrch();
    await toPending(o, 'SME0009');
    const rm = await o.health('SME0009', 'rm');
    expect(rm.late?.extraDays.value).toBe(3);
    expect(rm.forecast.minB).toBeGreaterThan(rm.late!.minB.value as number); // the reference stays B(k)
    for (const role of ['owner', 'accountant'] as const) expect((await o.health('SME0009', role)).late).toBeNull();
  });

  // P12 finding 22, engine half: the need formula of a case without a deficit said "không đề xuất vay", and
  // whether to borrow is the advice itself [ASM §6.4-P1]. The RM keeps the engine's words.
  it('the owner\'s health before approval says nothing of a loan', async () => {
    o = await testOrch();
    await toPending(o, 'SME0119'); // no week below zero: need 0
    for (const role of ['owner', 'accountant'] as const) {
      const h = await o.health('SME0119', role);
      expect(JSON.stringify(h)).not.toMatch(/vay/i);
      expect(h.kpis.find((k) => k.key === 'need')!.value.formula).toBe('Không tuần nào âm: nhu cầu vốn = 0; mức nên giữ tính riêng');
    }
    expect((await o.health('SME0119', 'rm')).kpis.find((k) => k.key === 'need')!.value.formula).toContain('không đề xuất vay');
  });

  it('ask: advice questions wait for the RM until approved, never blocked by the LLM', async () => {
    o = await testOrch();
    await toPending(o, 'SME0009');
    const early = AskResponse.parse(await o.ask('SME0009', 'Nên vay ở đâu?', 'owner'));
    expect(early.fallback).toBe(true); // mock mode: the code-written answer
    expect(early.answer).toContain('chuyên viên');
    expect((await o.ask('SME0009', 'Nên vay ở đâu?', 'owner')).awaitingRm).toBe(true);
    expect((await o.ask('SME0009', 'Công ty có thiếu tiền không?', 'owner')).awaitingRm).toBe(false);
    expect((await o.ask('SME0009', 'Nên vay ở đâu?', 'rm')).awaitingRm).toBe(false);
    await o.review('SME0009', { action: 'approve' }, 'rm');
    expect((await o.ask('SME0009', 'Nên vay ở đâu?', 'owner')).awaitingRm).toBe(false);
    expect(await codeOf(() => o.ask('SME0009', '  ', 'owner'))).toBe('INVALID_INPUT');
    expect((await o.runTrace((await o.caseView('SME0009', 'rm')).run!.runId)).llmCalls).toHaveLength(2); // ask calls are not run calls
    expect((await o.store.one<{ n: number }>(`SELECT COUNT(*) AS n FROM llm_calls WHERE job = 'ask'`))!.n).toBe(5);
  });

  it('health before any run is NOT_FOUND; queue lists the sample cases with status, type, need', async () => {
    o = await testOrch();
    await o.consent('SME1123', ALL_SCOPES, 'owner');
    expect(await codeOf(() => o.health('SME1123', 'owner'))).toBe('NOT_FOUND');
    await toPending(o, 'SME0119');
    const q = CasesResponse.parse(await o.queue()).cases;
    expect(q.map((c) => c.sme_id).sort()).toEqual(['SME0007', 'SME0009', 'SME0119', 'SME1091', 'SME1123', 'SME1136', 'SME1301']);
    expect(q.find((c) => c.sme_id === 'SME0119')).toMatchObject({ status: 'pending', type: 'none_thin', need: 0, hasFlag: false });
    expect(q.find((c) => c.sme_id === 'SME1123')).toMatchObject({ status: 'consented', type: null });
    expect(JSON.stringify(q)).not.toMatch(/ten_doanh_nghiep|ma_so_thue/);
  });

  it('atom: owner locked, RM sees the dossier', async () => {
    const out = (await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} })) as Record<string, { adviceLocked: boolean; dossier: string | null }>;
    expect(out.owner).toMatchObject({ adviceLocked: true, dossier: null });
    expect(out.rm!.dossier).toBe('borrow');
  });
});
