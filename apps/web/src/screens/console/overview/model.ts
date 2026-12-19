import { nameOf, type AttentionLevel, type PortfolioRow } from '@biz/contracts';
import { LANG } from '../../../copy/index.ts';
import { daysBetween } from '../../../lib/format.ts';

// RM › Tổng quan, worked out from GET /portfolio alone: how many customers need a call, when their shortages start,
// which industries carry them, and who to call first [ASM §AppC-N1]. Pure functions, tested in model.test.ts; the
// screen only draws. Counts and sums come from the rows the API sends, nothing is estimated here.

export type Row = PortfolioRow;
export type Levels = Record<AttentionLevel, number>;
/** What the page is narrowed to: the selectors above it, and a click on a chart. */
export type Filter = { industry: string | null; province: string | null; week: string | null };
export const NO_FILTER: Filter = { industry: null, province: null, week: null };

const LEVELS: readonly AttentionLevel[] = ['call', 'watch', 'ok'];
const zero = (): Levels => ({ call: 0, watch: 0, ok: 0 });
/** Industries in the app's language and alphabet (the dataset names them in Vietnamese). */
const byName = (a: string, b: string) => nameOf('industry', a).localeCompare(nameOf('industry', b), LANG);
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/**
 * The assessment date the portfolio was ranked on: a shortage reason states its days from that date, so the date is
 * the first day short minus those days. Falls back to the earliest first day short.
 */
export function assessOf(rows: readonly Row[]): string | null {
  for (const r of rows) {
    const cash = r.attention.reasons.find((x) => (x.k === 'soon' || x.k === 'later' || x.k === 'far') && x.n);
    if (cash?.n?.value != null && r.shortFrom) return addDays(r.shortFrom, -cash.n.value);
  }
  return rows.map((r) => r.shortFrom).filter((d): d is string => !!d).sort()[0] ?? null;
}

/** The first day of the forecast week holding `day`, weeks counted from the assessment date. */
export const weekOf = (day: string, assess: string) => addDays(assess, Math.floor(daysBetween(assess, day) / 7) * 7);

/** Industry and province from the selectors; the week from a click on the shortage chart. */
export function applyFilter(rows: readonly Row[], f: Filter, assess: string | null): Row[] {
  return rows.filter((r) =>
    (!f.industry || r.nganh === f.industry) &&
    (!f.province || r.tinh_thanh === f.province) &&
    (!f.week || (!!assess && !!r.shortFrom && weekOf(r.shortFrom, assess) === f.week)));
}

export function totals(rows: readonly Row[]) {
  const levels = zero();
  for (const r of rows) levels[r.attention.level]++;
  const short = rows.filter((r) => r.need > 0);
  return {
    levels,
    pending: rows.filter((r) => r.status === 'pending').length,
    need: short.reduce((s, r) => s + r.need, 0),
    short: short.length,
    noShort: rows.filter((r) => !r.shortFrom).length,
  };
}

/** Customers by level, the sum they need by level (`needs`), and the totals. */
export type WeekBucket = Levels & { start: string; end: string; n: number; need: number; needs: Levels; top: { name: string; n: number } | null };

/** The most frequent industry in a set, for a tooltip line. */
function topIndustry(rows: readonly Row[]): { name: string; n: number } | null {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.nganh, (m.get(r.nganh) ?? 0) + 1);
  const [name, n] = [...m].sort((a, b) => b[1] - a[1] || byName(a[0], b[0]))[0] ?? [];
  return name ? { name, n: n! } : null;
}

/**
 * Customers by the week their balance first goes below zero, split by attention level: at least `min` weeks so an
 * empty stretch shows as empty, never more than 26 (the forecast's reach).
 */
export function byWeek(rows: readonly Row[], assess: string, min = 8): WeekBucket[] {
  const short = rows.filter((r) => r.shortFrom);
  const last = Math.max(0, ...short.map((r) => Math.floor(daysBetween(assess, r.shortFrom!) / 7)));
  const count = Math.min(26, Math.max(min, last + 2));
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(assess, i * 7);
    const inWeek = short.filter((r) => weekOf(r.shortFrom!, assess) === start);
    const b: WeekBucket = { start, end: addDays(start, 6), ...zero(), n: inWeek.length, need: 0, needs: zero(), top: topIndustry(inWeek) };
    for (const r of inWeek) {
      b[r.attention.level]++;
      b.needs[r.attention.level] += r.need;
      b.need += r.need;
    }
    return b;
  });
}

export type IndustryBucket = Levels & { name: string; n: number; need: number; needs: Levels };

/** Customers per industry by attention level, the industries with the most calls first. */
export function byIndustry(rows: readonly Row[]): IndustryBucket[] {
  const m = new Map<string, IndustryBucket>();
  for (const r of rows) {
    const b = m.get(r.nganh) ?? { name: r.nganh, ...zero(), n: 0, need: 0, needs: zero() };
    b[r.attention.level]++;
    b.needs[r.attention.level] += r.need;
    b.n++;
    b.need += r.need;
    m.set(r.nganh, b);
  }
  return [...m.values()].sort((a, b) => b.call - a.call || b.watch - a.watch || b.n - a.n || byName(a.name, b.name));
}

const rank = (l: AttentionLevel) => LEVELS.indexOf(l);

/** Who to call first: the most serious level, then the soonest shortage, then the largest need. */
export function callFirst(rows: readonly Row[], limit: number): Row[] {
  return rows
    .filter((r) => r.status !== 'pending' && r.attention.level !== 'ok')
    .sort((a, b) => rank(a.attention.level) - rank(b.attention.level) ||
      (a.shortFrom ?? '9999').localeCompare(b.shortFrom ?? '9999') || b.need - a.need)
    .slice(0, limit);
}

/** Advice waiting for the RM, the most serious first. */
export const waiting = (rows: readonly Row[]): Row[] =>
  rows.filter((r) => r.status === 'pending').sort((a, b) => rank(a.attention.level) - rank(b.attention.level) || b.need - a.need);
