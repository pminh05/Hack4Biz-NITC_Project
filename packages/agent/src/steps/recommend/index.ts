// Step 9. Recommendation: type, lead option, what remains uncovered, non-loan plan, documents, conditional advice.
// [ASM §6.2-Recommend] [ASM §2-Q5]
import { lang, type Analysis, type Atom, type CaseData, type Forecast, type Params, type RecoType } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import type { CaseContext } from '../analyze/index.ts';
import type { TracedEval } from '../feasibility/index.ts';
import type { Decision } from '../gate/index.ts';
import type { Ranked } from '../rank/index.ts';
import { scopeCase } from '../scope/index.ts';
import { checklist, type DocItem } from './checklist.ts';
import { nonLoan, type NonLoanOption } from './nonloan.ts';

export type Reco = {
  type: RecoType;
  top: TracedEval | null;
  remaining: number;
  nonLoan: NonLoanOption[];
  docs: DocItem[];
  conditional: string[];
};

/** "Eligible for P-X if …": first reasons of eligible-but-not-feasible options, then exclusions fixable by one condition. */
export function conditionalAdvice(eligible: readonly TracedEval[], excluded: readonly TracedEval[]): string[] {
  const out: string[] = [];
  for (const e of eligible.filter((x) => !x.feasible && x.why.length).slice(0, 3)) out.push(e.id + ': ' + e.why[0]);
  const fixable = excluded.filter((x) => x.fails.length === 1 && ['§AppA-7', '§AppA-8', '§AppA-6'].includes(x.fails[0]!.code));
  for (const e of fixable.slice(0, 2)) {
    const f = e.fails[0]!;
    out.push(lang() === 'en'
      ? `Eligible for ${e.id} once this is fixed: ${f.text.charAt(0).toLowerCase() + f.text.slice(1)} (${f.code})`
      : 'Đủ điều kiện ' + e.id + ' nếu khắc phục: ' + f.text.toLowerCase() + ' (' + f.code + ')');
  }
  return out;
}

export function recommend(data: CaseData, cf: Forecast, an: Analysis['an'], ctx: CaseContext, ranked: Ranked, d: Decision): Reco {
  const c = data.case;
  const { type, top } = d;
  // Documents of the lead option; for not_eligible, of the closest eligible-but-not-feasible one.
  const prod = type === 'borrow' || type === 'partial' ? top : type === 'not_eligible' ? ranked.notFeasible[0] || null : null;
  return {
    type,
    top,
    remaining: top ? Math.max(0, cf.need - top.amount) : cf.need,
    nonLoan: nonLoan(c, cf, an, ctx),
    docs: checklist(c, data, prod),
    conditional: type === 'not_eligible' ? conditionalAdvice(ranked.eligible, ranked.excluded) : [],
  };
}

/** Steps up to 9 for one case, so this block runs on its own. */
export function recommendCase(data: CaseData, P: Params) {
  const s = scopeCase(data, P);
  return { ...s, ...recommend(data, s.cf, s.an, s.ctx, s, s) };
}

export const atom: Atom<Reco> = {
  name: 'recommend',
  run: ({ data, params }) => {
    const { type, top, remaining, nonLoan, docs, conditional } = recommendCase(data, resolveParams(params));
    return { type, top, remaining, nonLoan, docs, conditional };
  },
};
