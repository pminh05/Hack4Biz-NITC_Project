// Step 8. Advisory scope: in a market case whose lead option is not VPBank, the closest VPBank option and what
// would make it better, or the condition that blocks it. VPBank is ranked on the same criteria. [ASM §5.1] [ASM §6.3]
import type { Atom, CaseData, CaseRow, Fail, Params } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { outOfScope } from '../eligibility/index.ts';
import type { TracedEval } from '../feasibility/index.ts';
import { pct, vnd } from '../format.ts';
import { gateCase } from '../gate/index.ts';
import { sortByRank, type Ranked } from '../rank/index.ts';

export type VpbOption =
  | { status: 'eligible'; e: TracedEval; lead: TracedEval; better: string[] }
  | { status: 'blocked'; e: TracedEval; lead: TracedEval; blockers: Fail[] }
  | null;

// VPBank alternative for market cases [ASM §6.3]
export function scope(c: CaseRow, evals: readonly TracedEval[], ranked: Ranked, top: TracedEval | null): VpbOption {
  if (c.pham_vi_tu_van !== 'thi_truong') return null;
  const lead = top || ranked.feasible[0] || ranked.eligible[0] || null;
  if (!lead || lead.isVPB) return null;
  const v = evals.filter((e) => e.isVPB && !outOfScope(e));
  const best = sortByRank(v.filter((e) => e.eligible))[0];
  if (best) return { status: 'eligible', e: best, lead, better: whatMakesBetter(best, lead) };
  // Blocked: the VPBank product nearest to passing (fewest failed conditions; catalogue order on a tie). On the
  // 1350 cases this is always the prototype's first product, so the port still equals it (evaluate.test.ts).
  const first = v.slice().sort((a, b) => a.fails.length - b.fails.length)[0];
  return first ? { status: 'blocked', e: first, lead, blockers: first.fails } : null;
}

/** What would make the VPBank option the better choice: break-even rate, cover, speed. */
export function whatMakesBetter(v: TracedEval, lead: TracedEval): string[] {
  const out: string[] = [];
  if (v.cost != null && lead.cost != null && v.cost > lead.cost) {
    const be = v.amount > 0 && v.useDays ? (lead.cost - v.feeAmt) / (v.amount * v.useDays / 365) : null;
    out.push('Chi phí ước tính cao hơn ' + vnd(v.cost - lead.cost) +
      (be != null && be > 0 ? '; trở thành lựa chọn tốt hơn nếu lãi suất VPBank báo thực tế từ ' + pct(be) + '/năm trở xuống.' : '.'));
  }
  if (v.amount < lead.amount) out.push('Phủ ít hơn ' + vnd(lead.amount - v.amount) + '.');
  if (v.speed > lead.speed) out.push('Giải ngân chậm hơn ' + (v.speed - lead.speed) + ' ngày.');
  if (v.amount > lead.amount) out.push('Tốt hơn nếu cần vượt trần ' + vnd(lead.amount) + ' của lựa chọn đầu.');
  if (!out.length) out.push('Tương đương lựa chọn đầu trên các tiêu chí chính.');
  return out;
}

/** Steps up to 8 for one case, so this block runs on its own. */
export function scopeCase(data: CaseData, P: Params) {
  const s = gateCase(data, P);
  return { ...s, vpb: scope(s.c, s.evals, s, s.top) };
}

export const atom: Atom<VpbOption> = {
  name: 'scope',
  run: ({ data, params }) => scopeCase(data, resolveParams(params)).vpb,
};
