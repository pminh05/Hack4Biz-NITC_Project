import { LateScenario } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { describe, expect, it } from 'vitest';
import { checkBanned } from '../../llm/index.ts';
import { evaluate } from '../../steps/index.ts';
import { lateScenario, paidDelays, shiftInflows } from './late.ts';

describe('late-payment scenario [ASM §6.2-Forecast] [ASM §6.4-P5]', () => {
  it('moves each week\'s inflow later, spread over its 7 days; what passes the last week leaves', () => {
    expect(shiftInflows([700, 700, 700], 3)).toEqual([400, 700, 700]);
    expect(shiftInflows([700, 0, 0], 10)).toEqual([0, 400, 300]);
    expect(shiftInflows([700, 700], 0)).toEqual([700, 700]);
  });

  it('SME0009: 3 days later than usual, a lower lowest week, back at the buffer one week later', () => {
    const r = evaluate(loadCase('SME0009'));
    const before = structuredClone(r.cf);
    const late = lateScenario(r)!;
    expect(LateScenario.safeParse(late).success).toBe(true);
    expect(r.cf).toEqual(before); // the reference B(k), deficit and need are untouched [ASM §AppA-RefCash]
    expect(paidDelays(r.ctx.ar)).toHaveLength(50);
    expect(late.extraDays.value).toBe(3);
    expect(late.minWeek).toBe(r.cf.minWeek);
    expect(late.minB.value).toBeLessThan(r.cf.minB);
    expect(late.lower.value).toBe(r.cf.minB - (late.minB.value as number));
    expect(late.recoverWeek).toBe(r.cf.recoverWeek! + 1);
    const formulas = [late.extraDays, late.minB, late.lower].map((n) => n.formula).join('\n');
    expect(formulas).toContain('Giả định: dự báo chuẩn đã tính mức chậm trung bình');
    expect(checkBanned(formulas)).toEqual([]);
  });

  it('SME0119: no week below zero in the reference, one in the scenario', () => {
    const r = evaluate(loadCase('SME0119'));
    expect(r.cf.firstNeg).toBeNull();
    const late = lateScenario(r)!;
    expect(late.firstNeg).not.toBeNull();
    expect(late.minB.value).toBeLessThan(0);
  });

  it('no paid invoice, no scenario', () => {
    const r = evaluate(loadCase('SME0009'));
    expect(lateScenario({ ...r, ctx: { ...r.ctx, ar: r.ctx.ar.filter((x) => x.trang_thai !== 'da_thu') } })).toBeNull();
  });
});
