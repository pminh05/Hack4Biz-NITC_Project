// Steps 2–9 (P03): pure functions, the per-step chains used by the atoms, and evaluate. See README.md.
export { evaluate, type Evaluated } from './evaluate.ts';
export { dm, dmy, pct, short, vnd } from './format.ts';
export { traced, type From as TraceSource } from './traced.ts';
export { analyze, analyzeCase, caseContext, causes, metrics, type CaseAnalysis, type CaseContext, type CaseMetrics, type Cause, type MetricsTraced } from './analyze/index.ts';
export { forecast, forecastCase, type CashFlow, type CashTraced } from './forecast/index.ts';
export { appA, eligibility, outOfScope, SCOPE_FAILS } from './eligibility/index.ts';
export { evalProduct, feasibility, feasibilityCase, type EvalTraced, type TracedEval } from './feasibility/index.ts';
export { byRank, rank, rankCase, sortByRank, type Ranked } from './rank/index.ts';
export { decide, gate, gateCase, type Decision } from './gate/index.ts';
export { scope, scopeCase, whatMakesBetter, type VpbOption } from './scope/index.ts';
export { conditionalAdvice, recommend, recommendCase, type Reco } from './recommend/index.ts';
export { checklist, type DocItem } from './recommend/checklist.ts';
export { nonLoan, type NonLoanOption } from './recommend/nonloan.ts';
