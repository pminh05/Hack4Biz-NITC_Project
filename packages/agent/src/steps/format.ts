// Display formats of the prototype: money, short money, dates, percents. English by default ('VND 5.31B',
// '3 Dec 2026', '10.4%'); Vietnamese with APP_LANG=vi ('5,31 tỷ', '03/12/2026', '10,4%').
import { lang } from '@biz/contracts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const en = () => lang() === 'en';
const dec = (s: string) => (en() ? s : s.replace('.', ','));

/** 1234567 → 'VND 1,234,567' ('1.234.567 ₫' in Vietnamese); negative with a true minus sign; null or NaN → 'N/A'. */
export function vnd(x: number | null | undefined): string {
  if (x == null || isNaN(x)) return 'N/A';
  const s = Math.round(x).toString();
  const neg = s[0] === '-';
  const body = (neg ? s.slice(1) : s).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
  return (neg ? '−' : '') + (en() ? `VND ${body}` : body + ' ₫');
}

/** 5306000000 → 'VND 5.31B', 12400000 → 'VND 12M', 45000 → 'VND 45K' ('5,31 tỷ', '12 tr', '45 nghìn'); under 500 → '0'. */
export function short(x: number | null | undefined): string {
  if (x == null || isNaN(x)) return 'N/A';
  const a = Math.abs(x);
  const sg = x < 0 ? '−' : '';
  if (a < 500) return '0';
  if (en()) {
    if (a >= 1e9) return `${sg}VND ${Math.round(a / 1e7) / 100}B`;
    if (a >= 1e6) return `${sg}VND ${Math.round(a / 1e6)}M`;
    return `${sg}VND ${Math.round(a / 1e3)}K`;
  }
  if (a >= 1e9) return sg + dec((Math.round(a / 1e7) / 100).toString()) + ' tỷ';
  if (a >= 1e6) return sg + Math.round(a / 1e6) + ' tr';
  return sg + Math.round(a / 1e3) + ' nghìn';
}

/** '2026-12-03' → '3 Dec 2026' ('03/12/2026' in Vietnamese); empty → '—'. */
export const dmy = (s: string | null | undefined): string =>
  !s ? '—' : en() ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);

/** '2026-12-03' → '3 Dec' ('03/12' in Vietnamese); empty → '—'. */
export const dm = (s: string | null | undefined): string =>
  !s ? '—' : en() ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]}` : dmy(s).slice(0, 5);

/** 0.125 → '12.5%' ('12,5%' in Vietnamese). */
export const pct = (x: number): string => dec((Math.round(x * 1000) / 10).toString()) + '%';
