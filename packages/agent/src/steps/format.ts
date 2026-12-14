// Vietnamese display formats of the prototype: money, short money, dates, percents.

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

/** 0.125 → '12,5%'. */
export const pct = (x: number): string => (Math.round(x * 1000) / 10).toString().replace('.', ',') + '%';
