import { describe, expect, it } from 'vitest';
import { ApiError, CaseIdParam, ENDPOINTS, ERROR_STATUS } from './api.ts';
import { TracedNumber } from './number.ts';

describe('api contract', () => {
  it('maps the 5 Contract error codes to their HTTP status', () => {
    expect(ERROR_STATUS).toMatchObject({
      CONSENT_REQUIRED: 403,
      AWAITING_RM: 423,
      INVALID_STATE: 409,
      REASON_REQUIRED: 422,
      LLM_UNAVAILABLE: 502,
    });
    const err = { error: { code: 'AWAITING_RM', message: 'Lời tư vấn đang chờ RM duyệt', trace_id: 'c7f2' } };
    expect(ApiError.parse(err)).toEqual(err);
  });

  it('lists the 13 Contract endpoints (params split in GET and PUT), the 3 demo ones and the RM portfolio', () => {
    expect(Object.keys(ENDPOINTS)).toHaveLength(18);
  });

  // [ASM §6.4-P2] nothing disburses, signs or approves a loan.
  it('has no disburse, sign or loan-approval route', () => {
    for (const e of Object.values(ENDPOINTS)) expect(e.path).not.toMatch(/disburse|sign|loan|giai-ngan/i);
  });

  // [ASM §Crit-Penalty] case routes read the one case in their path.
  it('validates the case id of every /cases/{id} route', () => {
    for (const e of Object.values(ENDPOINTS)) {
      if (e.path.startsWith('/cases/{id}')) expect('params' in e && e.params).toBe(CaseIdParam);
    }
    expect(CaseIdParam.safeParse({ id: 'SME0009' }).success).toBe(true);
    expect(CaseIdParam.safeParse({ id: '../SME0009' }).success).toBe(false);
  });

  // [ASM §6.4-P5] the Contract's example figure.
  it('parses the TracedNumber example of the Contract', () => {
    const need = {
      value: 5_310_000_000,
      display: '5,31 tỷ',
      source: { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: 'SME0009, tuần 1–26' },
      formula: '−min B(k) + buffer, làm tròn lên triệu',
    };
    expect(TracedNumber.parse(need)).toEqual(need);
    expect(TracedNumber.safeParse({ ...need, value: Infinity }).success).toBe(false);
  });
});
