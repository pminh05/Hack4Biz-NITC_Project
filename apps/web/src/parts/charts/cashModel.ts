import { lang } from '@biz/contracts';
import { dm } from '../../lib/format.ts';

// The 26-week cash chart's rows, worked out from the forecast weeks the API sends: the balance at the start and end
// of each week, money in and out, and which weeks hold an unusually large payment or receipt. Pure, so it is tested
// on its own (cashModel.test.ts) and the chart only draws.

export type CashWeek = { k: number; start: string; end: string; thu: number; chi: number; b: number };

export type CashRow = {
  k: number;
  start: string;
  end: string;
  /** Balance at the start of the week: the previous week's end, or today's balance for the first week. */
  open: number;
  thu: number;
  chi: number;
  /** Money out drawn below zero. */
  out: number;
  /** Balance at the end of the week. */
  b: number;
  /** The same balance if customers pay late (RM only). */
  late?: number;
  /** A receipt or payment far above the usual week: at least 2,5 times the median week. */
  bigIn: boolean;
  bigOut: boolean;
  /** The week that holds the big payment the advice is timed against. */
  crit: boolean;
};

/** A big week is at least this many times the median week. */
export const BIG = 2.5;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length ? (s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2) : 0;
};

export function cashRows(weeks: readonly CashWeek[], b0: number, critical = '', late?: readonly { k: number; b: number }[] | null): CashRow[] {
  const midIn = median(weeks.map((w) => w.thu));
  const midOut = median(weeks.map((w) => w.chi));
  return weeks.map((w, i) => ({
    k: w.k,
    start: w.start,
    end: w.end,
    open: i ? weeks[i - 1]!.b : b0,
    thu: w.thu,
    chi: w.chi,
    out: -w.chi,
    b: w.b,
    late: late?.find((x) => x.k === w.k)?.b,
    bigIn: midIn > 0 && w.thu >= BIG * midIn,
    bigOut: midOut > 0 && w.chi >= BIG * midOut,
    crit: !!critical && w.start <= critical && critical <= w.end,
  }));
}

/** Axis money: '−4 tỷ', '500 tr', '0', one decimal at most, comma as the decimal mark ('−4B', '2.5B', '500M' in English). */
export function axisMoney(v: number): string {
  if (!v) return '0';
  const a = Math.abs(v);
  const sg = v < 0 ? '−' : '';
  if (lang() === 'en') {
    if (a >= 1e9) return `${sg}${Math.round(a / 1e8) / 10}B`;
    if (a >= 1e6) return `${sg}${Math.round(a / 1e6)}M`;
    return `${sg}${Math.round(a / 1e3)}K`;
  }
  const one = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
  if (a >= 1e9) return `${sg}${one(a / 1e9)} tỷ`;
  if (a >= 1e6) return `${sg}${Math.round(a / 1e6)} tr`;
  return `${sg}${Math.round(a / 1e3)} nghìn`;
}

/** Signed money for a tooltip: '+1,2 tỷ', '−7,11 tỷ'. */
export const signed = (v: number, short: (x: number) => string) => (v > 0 ? `+${short(v)}` : short(v));

/**
 * X-axis ticks: on a long range the first week of each month ("thg 1", "Jan"), on a short one every other week by date.
 * Returns the week numbers to tick and how to label each.
 */
export function weekTicks(rows: readonly CashRow[]): { ticks: number[]; label: (k: number) => string } {
  const byK = new Map(rows.map((r) => [r.k, r]));
  if (rows.length <= 13) {
    return { ticks: rows.filter((_, i) => i % 2 === 0).map((r) => r.k), label: (k) => dm(byK.get(k)?.start) };
  }
  const ticks = rows.filter((r, i) => i === 0 || r.start.slice(5, 7) !== rows[i - 1]!.start.slice(5, 7)).map((r) => r.k);
  // English: the month of '3 Dec' ('Dec').
  return { ticks, label: (k) => (lang() === 'en' ? dm(byK.get(k)?.start).replace(/^\d+ /, '') : `thg ${Number(byK.get(k)?.start.slice(5, 7))}`) };
}

/**
 * Where zero falls inside a box spanning [lo, hi], from the top (0) to the bottom (1): the gradient stop that turns
 * the balance from ink to red. 0 when all of it is below zero, 1 when none is.
 */
export function zeroAt(lo: number, hi: number): number {
  if (hi <= 0) return 0;
  if (lo >= 0) return 1;
  return hi / (hi - lo);
}

/**
 * A y-scale with round ticks and room around the data: the range padded by `pad` of its span on each side, then
 * widened to whole steps of 1, 2, 2,5 or 5 × 10ⁿ, so the lowest point never sits on the axis line.
 */
export function niceScale(lo: number, hi: number, count = 5, pad = 0.08): { domain: [number, number]; ticks: number[] } {
  const span = hi - lo || Math.abs(hi) || 1;
  const a = lo - span * pad;
  const b = hi + span * pad;
  const raw = (b - a) / Math.max(1, count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const first = Math.floor(a / step) * step;
  const last = Math.ceil(b / step) * step;
  const ticks: number[] = [];
  for (let t = first; t <= last + step / 2; t += step) ticks.push(Math.round(t));
  return { domain: [first, last], ticks };
}
