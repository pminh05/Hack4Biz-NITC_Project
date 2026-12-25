// P12 finding 27: the three figures the customer screens used to work out on their own come from the server with
// their source [ASM §6.4-P5]. Finding 10: the owner reads the RM's words through plainText of @biz/contracts, the
// function the RM's "Khách sẽ thấy" uses [ASM §6.4-P2]. In-memory store, LLM mock. Expected values are the
// dataset's, worked by hand from the engine's figures (costs, opex, open invoices).
import { DossierResponse, HealthResponse, plainText, RunStarted } from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_SCOPES, testApp, type TestApp } from './test-support.ts';

let t: TestApp;
afterEach(async () => t?.dispose());

async function approved(caseId: string, note?: string) {
  await t.api('POST', `/cases/${caseId}/consent`, 'owner', { scopes: ALL_SCOPES });
  const { runId } = RunStarted.parse((await t.api('POST', `/cases/${caseId}/runs`, 'accountant', {})).body);
  await t.settle(runId);
  if (note) expect((await t.api('PATCH', `/cases/${caseId}/note`, 'rm', { note })).status).toBe(200);
  expect((await t.api('POST', `/cases/${caseId}/review`, 'rm', { action: 'approve', runId })).status).toBe(200);
}
const health = async (id: string) => HealthResponse.parse((await t.api('GET', `/cases/${id}/health`, 'owner')).body);
const dossier = async (id: string, role: 'owner' | 'rm' = 'owner') => DossierResponse.parse((await t.api('GET', `/cases/${id}/dossier`, role)).body);

describe('figures the customer screens show, with their source (finding 27)', () => {
  it('health: the days of operating cost the buffer covers', async () => {
    t = await testApp();
    // SME0009: 14/30 × 741.103.000 = 345.848.000 → 14 days. SME1301: the 30 tr floor over 10.369.000 a month → 87 days.
    for (const [id, days] of [['SME0009', 14], ['SME1301', 87]] as const) {
      await approved(id);
      const n = (await health(id)).bufferDays;
      expect(n).toMatchObject({ value: days, display: `${days} ngày`, source: { table: 'working_capital_cases', column: 'chi_phi_van_hanh_thang_vnd' } });
      expect(n!.formula).toMatch(/× 30/);
    }
  });

  it('dossier: how much cheaper the lead option is than the next one, and what the non-loan options add up to', async () => {
    t = await testApp();
    for (const id of ['SME0009', 'SME1136', 'SME0007']) await approved(id);
    const d9 = await dossier('SME0009');
    // P-VPB-REV 285.768.077 − P-MB-WC 247.268.322
    expect(d9.cheaperBy).toMatchObject({ value: 38_499_755, display: '38 tr', source: { table: 'financing_products', rows: 'P-MB-WC, P-VPB-REV' } });
    expect(d9.cheaperBy!.formula).toContain('285.768.077 ₫ − ');
    // ask the customer KH-… to pay early 1.805.025.000 + ask the supplier for more time 5.779.504.000
    expect(d9.nonLoanTotal).toMatchObject({ value: 7_584_529_000, display: '7,58 tỷ', source: { column: 'con_lai_vnd' } });
    expect(d9.nonLoanTotal!.source.rows).toMatch(/accounts_receivable.*accounts_payable/);
    expect((await dossier('SME1136')).cheaperBy).toBeNull(); // the next option costs less: no "cheaper by"
    const d7 = await dossier('SME0007');
    expect([d7.cheaperBy, d7.nonLoanTotal?.value]).toEqual([null, 1_653_126_000]); // no lead option; three amounts
    // The yearly repayment plan [ASM §2-Q3] [ASM §AppC-N3]: 5.306 tr at 10,36%, a half of the principal in year 1 of 2.
    // The RM reviews the same plan the owner reads; no loan advised, no plan.
    expect(d9.repayment!.terms[0]!.methods[0]!.rows[0]).toMatchObject({ interest: 549_701_600, principal: 2_653_000_000, total: { value: 3_202_701_600 }, fit: 'tight' });
    const figures = (d: typeof d9) => d.repayment!.terms.map((x) => [x.years, x.suggested, x.methods.map((m) => m.rows.map((y) => [y.total.value, y.left, y.fit]))]);
    expect(figures(await dossier('SME0009', 'rm'))).toEqual(figures(d9)); // the wording differs: the owner reads no case id
    expect(d7.repayment).toBeNull();
  });
});

describe('the owner reads the RM\'s words through plainText of @biz/contracts (finding 10)', () => {
  it('SME1136: the note, the draft and the lead option as the owner gets them', async () => {
    t = await testApp();
    await approved('SME1136', 'Anh gửi giúp hợp đồng của đơn DH-SME1136-01 trước T21 (§AppA-7).');
    const [rm, owner] = [await dossier('SME1136', 'rm'), await dossier('SME1136')];
    const weeks = (await health('SME1136')).forecast.weeks;
    expect(owner.rmNote).toBe(`Anh gửi giúp hợp đồng của đơn số 01 trước tuần ${weeks[20]!.start.slice(8, 10)}/${weeks[20]!.start.slice(5, 7)}.`);
    expect(owner.rmNote).toBe(plainText(rm.rmNote, weeks));
    expect(owner.draft!.rationale).toBe(plainText(rm.draft!.rationale, weeks));
    expect(owner.top!.name).toBe(plainText(rm.top!.name, weeks));
  });
});
