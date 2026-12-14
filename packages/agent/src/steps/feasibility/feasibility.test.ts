import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import { atom, feasibilityCase } from './index.ts';

const run = (id: string, patch = {}) => feasibilityCase(loadCase(id), resolveParams(patch));
const product = (id: string, pid: string, patch = {}) => run(id, patch).evals.find((e) => e.id === pid)!;

describe('feasibility', () => {
  // [ASM §6.2-Recommend] the repayment source is named, with its date.
  it('SME1136 P-VPB-PO: repaid by a named order, cost = interest + fee', () => {
    const e = product('SME1136', 'P-VPB-PO');
    expect(e.feasible).toBe(true);
    expect(e.src.repay?.name).toMatch(/^Đơn DH-SME1136-/);
    expect(e.interest).toBe(Math.round(e.amount * e.rate * e.useDays! / 365));
    expect(e.cost).toBe(e.interest! + e.feeAmt);
    expect(e.traced.repayDate).toMatchObject({ value: e.src.repay!.date, source: { table: 'sales_orders', column: 'ngay_thu_tien_du_kien' } });
    expect(e.traced.cost.value).toBe(e.cost);
  });

  // A later submission date moves disbursement past the critical date: eligible but not feasible, with the fix.
  it('SME1136 submitted 15/12/2026: P-VPB-PO late, says by when to submit', () => {
    const e = product('SME1136', 'P-VPB-PO', { submitDate: '2026-12-15' });
    expect(e.eligible).toBe(true);
    expect(e.onTime).toBe(false);
    expect(e.why.join(' ')).toContain('kịp nếu nộp trước');
  });

  it('[ASM §AppA-10] unsecured P-VPB-REV is capped at the ĐỀ XUẤT 2 tỷ', () => {
    const e = product('SME0001', 'P-VPB-REV');
    expect([e.eligible, e.cap, e.amount]).toEqual([true, 2_000_000_000, 2_000_000_000]);
    expect(e.capSrc).toContain('ĐỀ XUẤT');
    expect(product('SME0009', 'P-VPB-REV').cap).toBe(8_000_000_000); // inventory collateral: catalogue cap
  });

  it('atom evaluates every catalogue product', async () => {
    const d = loadCase('SME0009');
    const out = await atom.run({ smeId: 'SME0009', data: d, params: {} });
    expect(out).toHaveLength(d.products.length);
  });
});
