// Display formats for every screen, customer and console: money, short money, percent, dates, Vietnam time,
// durations. The same rules as packages/agent/src/steps/format.ts (the web app does not depend on @biz/agent).
// English by default ('VND 5.31B', '3 Dec 2026', '10.4%'); Vietnamese with VITE_APP_LANG=vi.
import { lang } from '@biz/contracts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const en = () => lang() === 'en';
const dec = (s: string) => (en() ? s : s.replace('.', ','));

/** 1234567 → 'VND 1,234,567' ('1.234.567 ₫' in Vietnamese); negative with a true minus sign; null or NaN → '—'. */
export function vnd(x: number | null | undefined): string {
  if (x == null || isNaN(x)) return '—';
  const s = Math.round(x).toString(), neg = s[0] === '-';
  const body = (neg ? s.slice(1) : s).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
  return (neg ? '−' : '') + (en() ? `VND ${body}` : body + ' ₫');
}

/** 5306000000 → 'VND 5.31B', 12400000 → 'VND 12M', 45000 → 'VND 45K' ('5,31 tỷ', '12 tr', '45 nghìn'); under 500 → '0'; null → '—'. */
export function short(x: number | null | undefined): string {
  if (x == null || isNaN(x)) return '—';
  const a = Math.abs(x), sg = x < 0 ? '−' : '';
  if (a < 500) return '0';
  if (en()) {
    if (a >= 1e9) return `${sg}VND ${Math.round(a / 1e7) / 100}B`;
    if (a >= 1e6) return `${sg}VND ${Math.round(a / 1e6)}M`;
    return `${sg}VND ${Math.round(a / 1e3)}K`;
  }
  if (a >= 1e9) return sg + dec(String(Math.round(a / 1e7) / 100)) + ' tỷ';
  if (a >= 1e6) return sg + Math.round(a / 1e6) + ' tr';
  return sg + Math.round(a / 1e3) + ' nghìn';
}

/** 0.1036 → '10.4%' ('10,4%' in Vietnamese). */
export const pct = (x: number): string => dec(String(Math.round(x * 1000) / 10)) + '%';

/** 0.000123 → '$0.0001'; dollars keep 4 decimals so mock and free models still read as numbers. */
export const usd = (x: number): string => `$${x.toFixed(4)}`;

/** Milliseconds → '420 ms', '3.4 s' ('3,4 s' in Vietnamese). */
export const dur = (ms: number): string => (ms < 1000 ? `${ms} ms` : `${dec(String(Math.round(ms / 100) / 10))} s`);

/** '2026-12-03' → '3 Dec 2026' ('03/12/2026' in Vietnamese); empty → '—'. */
export const dmy = (s: string | null | undefined): string =>
  !s ? '—' : en() ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;

/** '2026-12-03' → '3 Dec' ('03/12' in Vietnamese); empty → '—'. */
export const dm = (s: string | null | undefined): string =>
  !s ? '—' : en() ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]}` : dmy(s).slice(0, 5);

/** Whole days from one ISO date to another. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 864e5);

/** 0 = Sunday … 6 = Saturday, for an ISO date. */
export const weekday = (s: string): number => new Date(s + 'T00:00:00Z').getUTCDay();

const VN = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit', hour12: false,
});
const partsOf = (iso: string) => Object.fromEntries(VN.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));

/** ISO time → '02:14' Vietnam time of day, '02:14:33' with seconds. No date: the demo clock's date is the dataset's. */
export function clock(iso: string, seconds = false): string {
  const p = partsOf(iso);
  return `${p.hour}:${p.minute}${seconds ? `:${p.second}` : ''}`;
}

/** ISO time → '02:14 15 Dec' ('02:14 15/12' in Vietnamese), Vietnam time, real date, with seconds when asked: technical screens only. */
export const vnTime = (iso: string, seconds = false): string => {
  const p = partsOf(iso);
  return `${clock(iso, seconds)} ${en() ? `${Number(p.day)} ${MONTHS[Number(p.month) - 1]}` : `${p.day}/${p.month}`}`;
};

/** Time since an ISO time, as '3 min', '2 h', '4 days' ('3 phút', '2 giờ', '4 ngày' in Vietnamese). */
export function since(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  const d = Math.round(m / 1440);
  if (en()) return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.round(m / 60)} h` : `${d} day${d === 1 ? '' : 's'}`;
  return m < 60 ? `${m} phút` : m < 48 * 60 ? `${Math.round(m / 60)} giờ` : `${d} ngày`;
}
