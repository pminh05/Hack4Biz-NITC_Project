// Vietnamese display formats, the same as packages/agent/src/steps/format.ts (the web app does
// not depend on @biz/agent): money, short money, dates.

/** 1234567 → '1.234.567 ₫'; negative with a true minus sign; null or NaN → 'N/A'. */
export function vnd(x: number | null | undefined): string {
  if (x == null || isNaN(x)) return 'N/A';
  const s = Math.round(x).toString();
  const neg = s[0] === '-';
  const body = (neg ? s.slice(1) : s).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + body + ' ₫';
}

/** 5306000000 → '5,31 tỷ', 12400000 → '12 tr', 45000 → '45 nghìn', under 500 → '0'. */
export function short(x: number | null | undefined): string {
  if (x == null || isNaN(x)) return 'N/A';
  const a = Math.abs(x);
  const sg = x < 0 ? '−' : '';
  if (a < 500) return '0';
  if (a >= 1e9) return sg + (Math.round(a / 1e7) / 100).toString().replace('.', ',') + ' tỷ';
  if (a >= 1e6) return sg + Math.round(a / 1e6) + ' tr';
  return sg + Math.round(a / 1e3) + ' nghìn';
}

/** '2026-12-03' → '03/12/2026'; empty → '—'. */
export const dmy = (s: string | null | undefined): string =>
  s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '—';

/** '2026-12-03' → '03/12'; empty → '—'. */
export const dm = (s: string | null | undefined): string => (s ? dmy(s).slice(0, 5) : '—');

/** Whole days from one ISO date to another. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 864e5);

/** 0 = Sunday … 6 = Saturday, for an ISO date. */
export const weekday = (s: string): number => new Date(s + 'T00:00:00Z').getUTCDay();

/** 0.1036 → '10,4%'. */
export const pct = (x: number): string => (Math.round(x * 1000) / 10).toString().replace('.', ',') + '%';
