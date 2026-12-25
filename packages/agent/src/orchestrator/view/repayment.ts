// Yearly repayment plan of the lead option: interest, principal and total due under three methods, each year against
// the cash the business generates [ASM §2-Q3] [ASM §AppC-N3]. A business assumption [ASM §5.2]: no product of the
// catalogue runs past 365 days and the option is repaid from its named source; this asks whether the business could
// also pay the same amount back out of its operations. Not in src/steps, as figures.ts: the engine output is the one
// checked against the answer keys.
import { byLang, type RepayFit, type RepayMethod } from '@biz/contracts';
import { short, traced, vnd, type Evaluated } from '../../steps/index.ts';
import type { Repayment } from '../types.ts';

/** Terms shown, in years. ASSUMPTION: past one year, where the three methods differ, up to a usual medium-term loan. */
export const TERMS = [2, 3, 4, 5] as const;
/** Cash over payment from which a year is comfortable: 20% to spare for a weak month. ASSUMPTION, the team's. */
export const SAFE_COVER = 1.2;
/** Cheapest first: the later the principal comes back, the more interest it costs. */
const METHODS = ['equal', 'annuity', 'agreed'] as const satisfies readonly RepayMethod[];

const T = byLang({
  en: {
    pct: (x: number) => `${x}%`,
    weeks: (id: string, n: number) => `${id}, weeks 1–${n}`,
    months: (id: string, n: number) => `${id}, ${n} months`,
    first: (net: string, last: string, sum: string) =>
      `Next 26 weeks, money in − money out = ${net}; the other half of the year at last year's pace = ${last} / 2; together ${sum}. Before the new loan and before tax`,
    later: (ebitda: string, debt: string, rate: string, interest: string, sum: string) =>
      `Last 12 months, revenue − cost of goods − operating costs = ${ebitda}; minus interest on existing debt ${debt} × ${rate} = ${interest}; leaves ${sum}. Assumption: later years repeat it, and the existing credit line stays in place. Before tax`,
    interest: (open: string, rate: string, interest: string) => `Interest = balance at the start of the year ${open} × ${rate} = ${interest}`,
    principal: {
      equal: (amount: string, years: number, _share: string, p: string) => `principal = ${amount} / ${years} years = ${p}`,
      annuity: (_amount: string, _years: number, _share: string, p: string) => `principal = the fixed yearly payment − interest = ${p}`,
      agreed: (amount: string, _years: number, share: string, p: string) => `principal = ${share} of ${amount} = ${p}`,
    },
    total: (sum: string) => `total ${sum}`,
    allInterest: (parts: string, sum: string) => `${parts} = ${sum}`,
  },
  vi: {
    pct: (x: number) => `${String(x).replace('.', ',')}%`,
    weeks: (id: string, n: number) => `${id}, tuần 1–${n}`,
    months: (id: string, n: number) => `${id}, ${n} tháng`,
    first: (net: string, last: string, sum: string) =>
      `26 tuần tới, tiền vào − tiền ra = ${net}; nửa năm còn lại theo mức năm qua = ${last} / 2; cộng lại ${sum}. Chưa tính khoản vay mới và thuế`,
    later: (ebitda: string, debt: string, rate: string, interest: string, sum: string) =>
      `12 tháng qua, doanh thu − giá vốn − chi phí vận hành = ${ebitda}; trừ lãi nợ hiện có ${debt} × ${rate} = ${interest}; còn ${sum}. Giả định: các năm sau giữ mức này và hạn mức hiện có được duy trì. Chưa trừ thuế`,
    interest: (open: string, rate: string, interest: string) => `Lãi = số dư đầu năm ${open} × ${rate} = ${interest}`,
    principal: {
      equal: (amount: string, years: number, _share: string, p: string) => `gốc = ${amount} / ${years} năm = ${p}`,
      annuity: (_amount: string, _years: number, _share: string, p: string) => `gốc = số trả cố định mỗi năm − lãi = ${p}`,
      agreed: (amount: string, _years: number, share: string, p: string) => `gốc = ${share} của ${amount} = ${p}`,
    },
    total: (sum: string) => `tổng ${sum}`,
    allInterest: (parts: string, sum: string) => `${parts} = ${sum}`,
  },
});

/** A yearly rate in a formula, two decimals so the sum can be redone by hand: 0.1036 → '10.36%'. */
const ratePct = (x: number) => T().pct(Math.round(x * 1e4) / 100);

/**
 * Part of the principal due in year k of n when it is agreed: 1, 2 … n parts (over 3 years 1/6, 2/6, 3/6), so the
 * first years are the lightest. ASSUMPTION: an example, the real split is settled between the business and the bank.
 */
const agreedParts = (n: number) => (n * (n + 1)) / 2;

export type YearDue = { year: number; open: number; interest: number; principal: number };

/**
 * One payment a year; interest is charged on the balance at the start of the year. Whole VND: the last year pays
 * what is left, so the principal always adds up to the amount.
 */
export function schedule(amount: number, rate: number, years: number, method: RepayMethod): YearDue[] {
  const payment = Math.round(rate > 0 ? (amount * rate) / (1 - (1 + rate) ** -years) : amount / years);
  let open = amount;
  return Array.from({ length: years }, (_, i) => {
    const year = i + 1, interest = Math.round(open * rate);
    const principal = year === years ? open
      : method === 'equal' ? Math.round(amount / years)
        : method === 'annuity' ? payment - interest
          : Math.round((amount * year) / agreedParts(years));
    const row = { year, open, interest, principal };
    open -= principal;
    return row;
  });
}

const fitOf = (cover: number): RepayFit => (cover >= SAFE_COVER ? 'ok' : cover >= 1 ? 'tight' : 'short');

/** Cash left each year to repay new debt: year 1 from the forecast, later years from the last 12 months [ASM §AppC-N3]. */
function cashOf(r: Pick<Evaluated, 'c' | 'cf' | 'an'>) {
  const { cf, an } = r, id = r.c.sme_id, t = T();
  const ebitda = an.months.reduce((s, m) => s + m.ebitda, 0);
  const interest = Math.round(an.debt * an.limitRate);
  const last = ebitda - interest;
  const net = cf.weeks.reduce((s, w) => s + w.thu - w.chi, 0); // already after the interest on existing debt
  const first = Math.round(net + last / 2);
  return {
    first: traced(first, short(first), { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: t.weeks(id, cf.weeks.length) },
      t.first(vnd(net), vnd(last), vnd(first))),
    later: traced(last, short(last), { table: 'monthly_financials', column: 'doanh_thu_vnd, gia_von_vnd, chi_phi_van_hanh_vnd', rows: t.months(id, an.months.length) },
      t.later(vnd(ebitda), vnd(an.debt), ratePct(an.limitRate), vnd(interest), vnd(last))),
  };
}

/** The plan of one stored result; null when no loan is advised. */
export function repaymentPlan(r: Pick<Evaluated, 'c' | 'cf' | 'an' | 'top'>): Repayment | null {
  const { top } = r;
  if (!top || !r.an.months.length) return null;
  const t = T(), { first, later } = cashOf(r);
  const cash = Array.from({ length: Math.max(...TERMS) }, (_, i) => (i ? later : first));
  const from = top.traced.interest.source; // where today's rate of the option is read

  const terms = TERMS.map((years) => {
    const plans = METHODS.map((method) => {
      const due = schedule(top.amount, top.rate, years, method);
      const covers = due.map((y, i) => (cash[i]!.value as number) / (y.interest + y.principal));
      const worst = Math.min(...covers);
      const sum = due.reduce((s, y) => s + y.interest, 0);
      const rows = due.map((y, i) => {
        const total = y.interest + y.principal;
        const formula = [
          t.interest(vnd(y.open), ratePct(top.rate), vnd(y.interest)),
          t.principal[method](vnd(top.amount), years, `${y.year}/${agreedParts(years)}`, vnd(y.principal)),
          t.total(vnd(total)),
        ].join('; ');
        return {
          year: y.year, interest: y.interest, principal: y.principal, total: traced(total, short(total), from, formula),
          left: (cash[i]!.value as number) - total, fit: fitOf(covers[i]!),
        };
      });
      const totalInterest = traced(sum, short(sum), from, t.allInterest(due.map((y) => vnd(y.interest)).join(' + '), vnd(sum)));
      return { worst, plan: { method, fit: fitOf(worst), totalInterest, rows } };
    });
    // The cheapest method that is comfortable every year; else the one whose tightest year is least tight, if covered.
    const best = plans.find((p) => p.plan.fit === 'ok') ?? [...plans].sort((a, b) => b.worst - a.worst)[0]!;
    return { years, suggested: best.plan.fit === 'short' ? null : best.plan.method, methods: plans.map((p) => p.plan) };
  });
  return { safeCover: SAFE_COVER, cash, terms };
}
