// Step 8. Advisory scope: in a market case whose lead option is not VPBank, the closest VPBank option and what
// would make it better, or the condition that blocks it. VPBank is ranked on the same criteria. [ASM §5.1] [ASM §6.3]
import { byLang, type Atom, type CaseData, type CaseRow, type Fail, type Params } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { outOfScope } from '../eligibility/index.ts';
import type { TracedEval } from '../feasibility/index.ts';
import { pct, vnd } from '../format.ts';
import { many } from '../values.ts';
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

const T = byLang({
  en: {
    cost: (diff: string) => `Estimated cost is ${diff} higher`,
    breakEven: (rate: string) => `; it becomes the better choice if VPBank's actual rate is ${rate}/year or lower.`,
    less: (diff: string) => `Covers ${diff} less.`,
    slower: (days: number) => `Funds arrive ${many(days, 'day')} later.`,
    more: (cap: string) => `Better if you need more than the ${cap} cap of the first choice.`,
    same: 'On a par with the first choice on the main criteria.',
  },
  vi: {
    cost: (diff: string) => 'Chi phí ước tính cao hơn ' + diff,
    breakEven: (rate: string) => '; trở thành lựa chọn tốt hơn nếu lãi suất VPBank báo thực tế từ ' + rate + '/năm trở xuống.',
    less: (diff: string) => 'Phủ ít hơn ' + diff + '.',
    slower: (days: number) => 'Giải ngân chậm hơn ' + days + ' ngày.',
    more: (cap: string) => 'Tốt hơn nếu cần vượt trần ' + cap + ' của lựa chọn đầu.',
    same: 'Tương đương lựa chọn đầu trên các tiêu chí chính.',
  },
});

/** What would make the VPBank option the better choice: break-even rate, cover, speed. */
export function whatMakesBetter(v: TracedEval, lead: TracedEval): string[] {
  const out: string[] = [], t = T();
  if (v.cost != null && lead.cost != null && v.cost > lead.cost) {
    const be = v.amount > 0 && v.useDays ? (lead.cost - v.feeAmt) / (v.amount * v.useDays / 365) : null;
    out.push(t.cost(vnd(v.cost - lead.cost)) + (be != null && be > 0 ? t.breakEven(pct(be)) : '.'));
  }
  if (v.amount < lead.amount) out.push(t.less(vnd(lead.amount - v.amount)));
  if (v.speed > lead.speed) out.push(t.slower(v.speed - lead.speed));
  if (v.amount > lead.amount) out.push(t.more(vnd(lead.amount)));
  if (!out.length) out.push(t.same);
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
