// Three figures the customer screens used to work out on their own (P12 finding 27), computed here with their
// source and formula [ASM §6.4-P5]: the days of operating cost the buffer covers, how much cheaper the lead option
// is than the next one, and what the non-loan options add up to. Not in src/steps: the engine output is the one
// checked against the answer keys, and these are only ways of saying it.
import type { SourceTable, TracedNumber } from '@biz/contracts';
import { short, traced, vnd, type Evaluated } from '../../steps/index.ts';

/** [ASM §6.2-Forecast] Days of monthly operating cost the buffer covers; null when the case has no operating cost. */
export function bufferDays(r: Pick<Evaluated, 'c' | 'cf' | 'P'>): TracedNumber | null {
  const { cf, P } = r;
  if (!(cf.opex > 0)) return null;
  const days = Math.round((cf.buffer * 30) / cf.opex);
  return traced(days, `${days} ngày`, { table: 'working_capital_cases', column: 'chi_phi_van_hanh_thang_vnd', rows: r.c.sme_id },
    `Mức nên giữ ${vnd(cf.buffer)} × 30 / chi phí vận hành tháng ${vnd(cf.opex)} = ${days} ngày; ` +
    `mức nên giữ = max(${P.bufferDays}/30 × chi phí vận hành tháng, ${short(P.bufferMin)}) (ĐỀ XUẤT)`);
}

/**
 * [ASM §6.2-Recommend] How much less the lead option costs than the next feasible one in the ranking; null when
 * there is no such option or it does not cost more.
 */
export function cheaperBy(r: Pick<Evaluated, 'top' | 'eligible'>): TracedNumber | null {
  const top = r.top;
  const next = top && r.eligible.find((e) => e.feasible && e.id !== top.id);
  if (!top || !next || top.cost == null || next.cost == null || next.cost <= top.cost) return null;
  const diff = next.cost - top.cost;
  return traced(diff, short(diff),
    { table: 'financing_products', column: 'lai_suat_nam_toi_thieu, lai_suat_nam_toi_da, phi_khoan_vay_pct', rows: `${top.id}, ${next.id}` },
    `Chi phí ${next.name} ${vnd(next.cost)} − chi phí ${top.name} ${vnd(top.cost)} = ${vnd(diff)}`);
}

const tableOf = (src: string): SourceTable => (src.startsWith('accounts_payable') ? 'accounts_payable' : 'accounts_receivable');

/**
 * [ASM §6.2-Evaluate] What the non-loan options with an amount add up to, if every partner agrees; null when none
 * has one. The table is the first option's; the rows name each option's own table and record.
 */
export function nonLoanTotal(r: Pick<Evaluated, 'nonLoan'>): TracedNumber | null {
  const parts = r.nonLoan.filter((x) => x.amount);
  if (!parts.length) return null;
  const sum = parts.reduce((s, x) => s + x.amount!, 0);
  return traced(sum, short(sum), { table: tableOf(parts[0]!.src), column: 'con_lai_vnd', rows: parts.map((x) => x.src).join('; ') },
    `${parts.map((x) => `${x.k} ${vnd(x.amount)}`).join(' + ')} = ${vnd(sum)}, nếu đối tác đồng ý`);
}
