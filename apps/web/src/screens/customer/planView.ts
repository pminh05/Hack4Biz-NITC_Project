import { lang, nameOf, type DossierResponse, type RecoType, type TracedNumber } from '@biz/contracts';
import type { z } from 'zod';
import { ui } from '../../copy/index.ts';
import { dm, dmy, pct, short } from '../../lib/format.ts';
import { lowerFirst, plainTrace } from '../../lib/plain.ts';
import { fill } from '../../lib/tpl.tsx';
import { optionName } from '../../lib/words.ts';
import type { ForecastView } from './useForecast.ts';

// The approved advice in the customer's words: the plan, offer, others and docs blocks of
// ref/prototype/main_logic.js. Every figure keeps its source [ASM §6.4-P5]; no internal code,
// record id or loan word reaches the screen [ASM §6.4-P2]: the server cleans every string, this adds short
// amounts and the customer's voice (src/lib/plain.ts).

export type Dossier = z.infer<typeof DossierResponse>;
export type Product = Dossier['ranking'][number];
/** borrow, partial, not_eligible → offer then documents; no_borrow → no-loan plan; none → keep cash. */
export type Kind = 'loan' | 'no' | 'none';

const copy = ui.app.plan;
const docsCopy = ui.app.docs;

export const kindOf = (t: RecoType): Kind => (t === 'no_borrow' ? 'no' : t === 'none' || t === 'none_thin' ? 'none' : 'loan');
const unique = (xs: string[]) => [...new Set(xs)];
const percent = (x: number) => `${Math.round(x * 100)}%`;
/** The lead option meets the whole need (the prototype rounds from 99.5%). */
const isFull = (cover: number) => cover >= 0.995;

/** A provider's name in the app's language (the dataset's own in Vietnamese); products go by optionName. */
export const providerOf = (e: { provider: string }) => nameOf('provider', e.provider);

/** "Vay vốn lưu động tuần hoàn của VPBank"; a name that already holds its provider stays as it is. */
export const pn = (e: { id: string; name: string; provider: string }) => {
  const [name, provider] = [optionName(e), providerOf(e)];
  return name.includes(provider) ? name : fill(copy.pn, { name, provider });
};
const tn = (value: TracedNumber['value'], display: string, source: TracedNumber['source'], formula: string): TracedNumber =>
  ({ value, display, source, formula });

/** An engine figure as the customer sees it, or null when the engine has none. */
export const figure = (v: ForecastView, n: TracedNumber | undefined): TracedNumber | null =>
  n ? plainTrace(n, ui.app.caseRows) : null;

/** [ASM §6.2-Recommend] what could go wrong with one option, in plain words. */
export const riskOf = (e: Product, v: ForecastView): string =>
  copy.riskGroup[e.group] ?? (v.f.recoverWeek ? fill(copy.riskGeneral, { date: dm(v.wk(v.f.recoverWeek)?.start) }) : copy.riskNoSource);

/** The lead option: amount, when the cash comes, cost, rate, how long, repaid by what and when [ASM §6.2-Recommend]. */
export function offerOf(d: Dossier, v: ForecastView) {
  const top = d.top;
  if (!top) return null;
  const { f, plain, an } = v;
  const t = top.traced ?? {};
  const repay = top.src.repay;
  const critical = f.critical ? dmy(f.critical) : '';
  const speedFrom = { table: 'financing_products' as const, column: 'so_ngay_giai_ngan', rows: top.id };
  const clean = (n: TracedNumber) => plainTrace(n, ui.app.caseRows);
  // English: the forecast's own recovery (its source is the forecast) reads as the sales income that brings it.
  const repayText = !repay
    ? copy.repayGeneral
    : lang() === 'en' && repay.src.startsWith('weekly_cashflow_forecast') ? copy.repayRecover
    : /hồi phục/.test(repay.name)
      ? plain.plainNum(repay.name).replace(/Dòng tiền tự hồi phục trên mức nên giữ/, copy.repayRecover)
      : fill(copy.repayOn, { name: plain.say(repay.name), date: dmy(repay.date) });
  const second = d.ranking.find((e) => e.feasible && e.id !== top.id);
  return {
    name: optionName(top),
    provider: providerOf(top),
    amount: figure(v, t.amount),
    cover: fill(isFull(top.cover) ? copy.coverFull : copy.cover, { pct: percent(top.cover), need: short(f.need) }),
    tiles: [
      { k: copy.tiles.disb, n: clean(tn(top.disb, dmy(top.disb), speedFrom, fill(copy.disbFormula, { speed: top.speed }))) },
      { k: copy.tiles.cost, n: figure(v, t.cost) },
      { k: copy.tiles.rate, n: clean(tn(top.rate, fill(copy.perYear, { rate: pct(top.rate) }), t.interest?.source ?? speedFrom, top.rateHow)) },
      {
        k: copy.tiles.days,
        n: top.useDays == null || !t.repayDate ? null
          : clean(tn(top.useDays, fill(copy.days, { n: top.useDays }), t.repayDate.source, fill(copy.daysFormula, { disb: dmy(top.disb), repay: t.repayDate.display }))),
      },
    ],
    repay: repayText,
    late: top.latestSubmit ? clean(tn(top.latestSubmit, dmy(top.latestSubmit), speedFrom, fill(docsCopy.lateFormula, { speed: top.speed, critical }))) : null,
    critical,
    deadline: top.latestSubmit ? fill(copy.deadline, { late: dmy(top.latestSubmit), critical }) : copy.noRush,
    partial: d.type === 'partial' ? fill(copy.partial, { rest: short(d.remaining) }) : '',
    why: [
      fill(isFull(top.cover) ? copy.whyCoverFull : copy.whyCover, { pct: percent(top.cover), cost: top.cost == null ? '—' : short(top.cost) }),
      fill(copy.whyTime, { disb: dmy(top.disb), crit: critical ? fill(copy.whyCrit, { date: critical }) : '' }),
    ],
    /** The next feasible option: how much cheaper the lead one is (the server's figure), else more money or a better fit. */
    vs: second
      ? { name: pn(second), cheaperBy: d.cheaperBy ? clean(d.cheaperBy) : null, other: fill(second.amount < top.amount ? copy.more : copy.fits, { name: pn(second) }) }
      : null,
    risks: [
      riskOf(top, v) + '.',
      ...(an.topShare > 0.4 && an.topCust ? [fill(copy.riskConc, { who: plain.plainNum(an.topCust), pct: pct(an.topShare) })] : []),
      fill(copy.riskRate, { basis: copy.basis[top.rateBasis] ?? top.rateBasis, rate: pct(top.rate) }),
    ],
    /** "Phương án dùng vốn" for the documents screen. */
    use: [
      top.group === 'tai_tro_don_hang'
        ? fill(docsCopy.purposeOrder, { what: repay ? lowerFirst(plain.say(repay.name)) : docsCopy.order })
        : fill(docsCopy.purposeGap, { from: dm(v.wk(f.firstNeg)?.start), to: dm(v.wk(f.lastNeg ?? f.firstNeg)?.start) }),
      fill(docsCopy.useAmount, { amount: short(top.amount), need: short(f.need) }),
      fill(docsCopy.useDays, { days: top.useDays == null ? '—' : fill(copy.days, { n: top.useDays }), date: dmy(top.disb) }),
      fill(docsCopy.useRepay, { repay: repayText }),
    ],
  };
}
export type Offer = NonNullable<ReturnType<typeof offerOf>>;

/** Other eligible options, at most five, each with its verdict and a plain note. */
export const othersOf = (d: Dossier, v: ForecastView) =>
  v.f.need <= 0
    ? []
    : d.ranking.filter((e) => e.id !== d.top?.id).slice(0, 5).map((e) => ({
        id: e.id,
        name: optionName(e),
        provider: providerOf(e),
        isOk: e.feasible,
        amount: figure(v, e.traced?.amount),
        cost: figure(v, e.traced?.cost),
        speed: fill(copy.days, { n: e.speed }),
        note: v.plain.say(e.feasible ? riskOf(e, v) : e.why.join('; ')),
      }));

/** [ASM §6.2-Evaluate] ways to find cash without a loan, each to confirm with a partner. */
export const actsOf = (d: Dossier, v: ForecastView) =>
  d.nonLoan.map((x) => ({
    key: x.k,
    title: copy.nlTitles[x.k] ?? x.k,
    detail: v.plain.say(x.detail),
    amount: x.amount
      ? tn(x.amount, short(x.amount), { table: x.src.startsWith('accounts_payable') ? 'accounts_payable' : 'accounts_receivable', column: 'con_lai_vnd', rows: v.plain.say(x.detail) }, copy.nlFormula[x.k] ?? '')
      : null,
  }));
export type Act = ReturnType<typeof actsOf>[number];

/** What the non-loan options with an amount add up to, worked out by the server with its source [ASM §6.4-P5]. */
export const nonLoanTotalOf = (d: Dossier): TracedNumber | null => (d.nonLoanTotal ? plainTrace(d.nonLoanTotal, ui.app.caseRows) : null);

/** [ASM §6.3] the closest VPBank option and when it would be the better one. */
export function vpbLines(d: Dossier, v: ForecastView): string[] {
  const s = d.vpb;
  if (!s || v.f.need <= 0) return [];
  const c = (x: number | null) => (x == null ? '—' : short(x));
  const lines =
    s.status === 'eligible'
      ? [fill(copy.vpbOk, { a: short(s.e.amount), b: short(s.lead.amount), c: c(s.e.cost), d: c(s.lead.cost), s: s.e.speed, t: s.lead.speed }), ...s.better.map(v.plain.say)]
      : [fill(copy.vpbBlocked, { why: unique(s.blockers.map((x) => v.plain.say(x.text))).join('; ') })];
  return d.type === 'no_borrow' ? [copy.vpbRef, ...lines] : lines;
}

/** The gate's kind by its key: the engine's Vietnamese key, or its English words ("structural loss"). */
const isGate = (k: string, vi: string, en: RegExp) => k === vi || (lang() === 'en' && en.test(k));

/** [ASM §2-Q4] why not to borrow now: structural loss, no repayment source, a loss-making order. */
export const gatesOf = (d: Dossier, v: ForecastView) =>
  d.gate.map((g) => ({
    title: copy.gates[g.k] ?? g.k,
    text:
      isGate(g.k, 'Lỗ cơ cấu', /structural loss/i) ? fill(copy.gateLoss, { gm: pct(v.an.gm), opex: pct(v.an.opexR) })
        : isGate(g.k, 'Không có nguồn trả nợ', /no repayment source/i) ? copy.gateNoRepay
          : fill(copy.gateOrder, { ev: v.plain.say(g.ev).replace(/ chi /, ' cần chi ').replace(' > giá trị ', ' nhưng chỉ thu về ') }),
  }));

/** Product codes in an engine sentence become product names. */
function named(d: Dossier) {
  const names = new Map([...d.ranking, ...d.excluded].map((e) => [e.id, e.name]));
  return (t: string) => t.replace(/\bP-[A-Z0-9]+(?:-[A-Z0-9]+)*/g, (id) => names.get(id) ?? id);
}

/** not_eligible: what would make an option fit. */
export const condsOf = (d: Dossier, v: ForecastView) => d.conditional.map((c) => v.plain.say(named(d)(c)));

/** Options ruled out by the ten conditions, with their reasons (codes dropped). */
export const excludedOf = (d: Dossier, v: ForecastView) =>
  d.excluded.map((e) => ({ id: e.id, name: optionName(e), provider: providerOf(e), why: unique(e.fails.map((x) => v.plain.say(x.text))).join('; ') }));

/** no_borrow: options still open later. */
export const stillOf = (d: Dossier) => d.ranking.slice(0, 3).map(pn).join('; ');
