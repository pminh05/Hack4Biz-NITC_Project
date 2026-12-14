// Full dossier for one case: steps 2–9 in order, under the keys of the prototype's evaluate.
// [ASM §6.2] [ASM §6.3] [ASM §2-Q4] [ASM §Crit-Penalty] one case's data per call.
import type { CaseData, ParamsPatch } from '@biz/contracts';
import { resolveParams } from '../../params.ts';
import { recommendCase } from './recommend/index.ts';

export function evaluate(data: CaseData, patch: ParamsPatch = {}) {
  const s = recommendCase(data, resolveParams(patch));
  return {
    c: s.c, P: s.P, cf: s.cf, an: s.an, ctx: s.ctx, evals: s.evals,
    eligible: s.eligible, excluded: s.excluded, feasible: s.feasible, notFeasible: s.notFeasible,
    gate: s.gate, type: s.type, top: s.top, vpb: s.vpb, nonLoan: s.nonLoan, docs: s.docs,
    causes: s.causes, conditional: s.conditional, remaining: s.remaining,
  };
}

/** The `Evaluation` of @biz/contracts, plus a `traced` record of TracedNumbers on cf, an and every product. */
export type Evaluated = ReturnType<typeof evaluate>;
