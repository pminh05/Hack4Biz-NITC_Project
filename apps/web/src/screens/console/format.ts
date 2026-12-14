import type { TracedNumber } from '@biz/contracts';

// Display formats of the prototype engine (short, vnd, dmy, pct) and its customer-wording helper
// (plainNum in ref/prototype/main_logic.js). Console-local on purpose: merge with P08's src/lib later.

/** 5306000000 → '5,31 tỷ', 12400000 → '12 tr', 45000 → '45 nghìn'; null → '—'. */
export function short(x: number | null | undefined): string {
  if (x == null || isNaN(x)) return '—';
  const a = Math.abs(x), sg = x < 0 ? '−' : '';
  if (a < 500) return '0';
  if (a >= 1e9) return sg + String(Math.round(a / 1e7) / 100).replace('.', ',') + ' tỷ';
  if (a >= 1e6) return sg + Math.round(a / 1e6) + ' tr';
  return sg + Math.round(a / 1e3) + ' nghìn';
}

/** 1234567 → '1.234.567 ₫'. */
export const vnd = (x: number) => (x < 0 ? '−' : '') + Math.round(Math.abs(x)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫';

/** '2026-12-03' → '03/12/2026'; empty → '—'. */
export const dmy = (s: string | null | undefined) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');

/** 0.125 → '12,5%'. */
export const pct = (x: number) => String(Math.round(x * 1000) / 10).replace('.', ',') + '%';

/** 0.000123 → '$0.0001'; dollars keep 4 decimals so mock and free models still read as numbers. */
export const usd = (x: number) => `$${x.toFixed(4)}`;

const VN = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit', hour12: false,
});

/** ISO time → '02:14 15/12' (Vietnam time), with seconds when asked. */
export function vnTime(iso: string, seconds = false): string {
  const p = Object.fromEntries(VN.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute}${seconds ? `:${p.second}` : ''} ${p.day}/${p.month}`;
}

/** Milliseconds → '0 ms', '420 ms', '3,4 s'. */
export const dur = (ms: number) => (ms < 1000 ? `${ms} ms` : `${String(Math.round(ms / 100) / 10).replace('.', ',')} s`);

/** Minutes since an ISO time, as '3 phút', '2 giờ'. */
export function since(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m} phút` : m < 48 * 60 ? `${Math.round(m / 60)} giờ` : `${Math.round(m / 1440)} ngày`;
}

/** Drops § codes for RM screens: "(§AppA-7)" and bare "§AppA-7" [plan P10: § only on Tests and Trace]. */
export const noCodes = (t: string) => t.replace(/\s*\(§[^)]*\)/g, '').replace(/\s*§[\w.-]+/g, '').trim();

/** A traced figure with its formula cleaned of § codes, for <Num>. */
export const clean = (n: TracedNumber): TracedNumber => ({ ...n, formula: noCodes(n.formula) });

type WeekStart = { k: number; start: string };

/**
 * Customer wording, as the prototype's plainNum: full amounts in short form, "buffer" as "mức nên giữ",
 * week codes T4 as the week's date. Used for "Khách sẽ thấy" only.
 */
export function plain(text: string, weeks: readonly WeekStart[] = []): string {
  const wk = (k: string) => weeks.find((w) => w.k === Number(k));
  const day = (k: string) => (wk(k) ? `tuần ${dmy(wk(k)!.start).slice(0, 5)}` : 'tuần đó');
  return noCodes(text)
    .replace(/(\d{1,3}(?:\.\d{3})+) ₫/g, (_, n: string) => short(Number(n.replace(/\./g, ''))))
    .replace(/TSBĐ/g, 'tài sản bảo đảm')
    .replace(/Giải ngân hạn mức/g, 'Dùng hạn mức')
    .replace(/buffer/gi, 'mức nên giữ')
    .replace(/ở T(\d{1,2})\b/g, (_, k: string) => `từ ${day(k)}`)
    .replace(/\bT(\d{1,2})\b/g, (_, k: string) => day(k));
}

/** [ASM §6.4-P2] Words a customer must never read, and internal codes. */
export const CUSTOMER_FORBIDDEN = [/phê duyệt/i, /được vay/i, /giải ngân/i, /SME\d{4}/, /\bT\d{1,2}\b/, /§/];
export const customerSafe = (t: string) => CUSTOMER_FORBIDDEN.every((re) => !re.test(t));
