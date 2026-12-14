// Step 6. Rank: on time first, then score, then lower cost, then faster disbursement. [ASM §6.2-Evaluate]
import type { Atom, CaseData, Params, ProductEval } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { feasibilityCase, type TracedEval } from '../feasibility/index.ts';

export type Ranked = { eligible: TracedEval[]; excluded: TracedEval[]; feasible: TracedEval[]; notFeasible: TracedEval[] };

/** Sort order: on-time group above late, score high to low, cost low to high (unknown last), speed fast to slow. */
export const byRank = (a: ProductEval, b: ProductEval): number =>
  Number(b.onTime) - Number(a.onTime) || b.score - a.score || (a.cost ?? 1e18) - (b.cost ?? 1e18) || a.speed - b.speed;

export const sortByRank = <E extends ProductEval>(list: readonly E[]): E[] => list.slice().sort(byRank);

// [ASM §AppA-1] [ASM §5.1] products outside the advisory scope are not shown, even as excluded.
const outOfScope = (e: ProductEval) => e.fails.some((f) => f.code === '§AppA-1' && f.text.includes('phạm vi'));

/** In-scope products: eligible ones ranked, excluded ones with their reasons, eligible split by feasibility. */
export function rank(evals: readonly TracedEval[]): Ranked {
  const inScope = evals.filter((e) => !outOfScope(e));
  const eligible = sortByRank(inScope.filter((e) => e.eligible));
  return {
    eligible,
    excluded: inScope.filter((e) => !e.eligible),
    feasible: eligible.filter((e) => e.feasible),
    notFeasible: eligible.filter((e) => !e.feasible),
  };
}

/** Steps up to 6 for one case, so this block runs on its own. */
export function rankCase(data: CaseData, P: Params) {
  const s = feasibilityCase(data, P);
  return { ...s, ...rank(s.evals) };
}

export const atom: Atom<Ranked> = {
  name: 'rank',
  run: ({ data, params }) => {
    const { eligible, excluded, feasible, notFeasible } = rankCase(data, resolveParams(params));
    return { eligible, excluded, feasible, notFeasible };
  },
};
