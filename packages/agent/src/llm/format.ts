// Display helpers for code-written sentences: the money and date formats are the engine's (src/steps/format.ts),
// so a figure reads the same in a step line, a fact and a template. plain() is plainNum/plainNL of
// ref/prototype/main_logic.js: the wording the LLM and the templates see.
import { lang, nameOf } from '@biz/contracts';
import { dm, short } from '../steps/format.ts';

export { dm, dmy, pct, short } from '../steps/format.ts';

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export type WeekLike = { k: number; start: string; end: string };
export const weekRange = (w?: WeekLike | null) => (w ? `${dm(w.start)}–${dm(w.end)}` : '—');

/**
 * Engine wording -> customer wording: money in short form, no internal codes (T4, §AppA-7,
 * AR-/AP-/DH- ids), no "giải ngân". [ASM §6.4-P2]
 */
export function plain(text: string, weeks: WeekLike[]): string {
  const wk = (k: string) => weeks[Number(k) - 1];
  if (lang() === 'en') return plainEn(text, wk);
  return text
    .replace(/(\d{1,3}(?:\.\d{3})+) ₫/g, (_, n: string) => short(Number(n.replace(/\./g, ''))))
    .replace(/TSBĐ/g, 'tài sản bảo đảm')
    .replace(/buffer/g, 'mức nên giữ')
    .replace(/Giải ngân/g, 'Tiền về')
    .replace(/giải ngân/g, 'tiền về')
    .replace(/\s*\(§[^)]*\)/g, '')
    .replace(/§[\w.-]+\s*/g, '')
    .replace(/(?:Hóa đơn )?(?:AR|AP)-[\w-]+ của (KH|NCC)-(\d+)/g, (_, p: string, n: string) =>
      p === 'KH' ? `hóa đơn của khách KH-${n}` : `hóa đơn của nhà cung cấp NCC-${n}`)
    .replace(/Bộ chứng từ AR-[\w-]+/g, 'Bộ chứng từ xuất khẩu')
    .replace(/\bAR-[\w-]+/g, 'hóa đơn phải thu')
    .replace(/\bAP-[\w-]+/g, 'hóa đơn phải trả')
    .replace(/Đơn DH-[\w-]+/g, 'Đơn hàng đã ký')
    .replace(/DH-[\w-]+/g, 'đơn hàng')
    .replace(/ở T(\d{1,2})\b/g, (m, k: string) => (wk(k) ? `từ tuần ${dm(wk(k)!.start)}` : m))
    .replace(/\bT(\d{1,2})\b/g, (m, k: string) => (wk(k) ? `tuần ${dm(wk(k)!.start)}` : m));
}

/** Same as plain() for an English engine sentence ('VND 1,234,567', 'Invoice AR-… to KH-01', 'T4'); product ids become names. */
function plainEn(text: string, wk: (k: string) => WeekLike | undefined): string {
  const keep = (m: string, s: string) => (/^[A-Z]/.test(m) ? cap(s) : s);
  return text
    .replace(/VND (\d{1,3}(?:,\d{3})+)/g, (_, n: string) => short(Number(n.replace(/,/g, ''))))
    .replace(/(\d{1,3}(?:\.\d{3})+) ₫/g, (_, n: string) => short(Number(n.replace(/\./g, ''))))
    .replace(/TSBĐ/g, 'collateral')
    .replace(/(?<!cash )\bbuffer\b/g, 'cash buffer')
    .replace(/\s*\(§[^)]*\)/g, '')
    .replace(/§[\w.-]+\s*/g, '')
    .replace(/(?:(?:invoice|bill) )?(?:AR|AP)-[\w-]+ (?:of|from|to|for) (KH|NCC)-(\d+)/gi, (_, p: string, n: string) =>
      p.toUpperCase() === 'KH' ? `customer KH-${n}'s invoice` : `supplier NCC-${n}'s bill`)
    .replace(/(?:export )?documents? AR-[\w-]+/gi, (m) => keep(m, 'export documents'))
    .replace(/\bAR-[\w-]+/g, 'receivable invoice')
    .replace(/\bAP-[\w-]+/g, 'payable invoice')
    .replace(/\border DH-[\w-]+/gi, (m) => keep(m, 'signed order'))
    .replace(/DH-[\w-]+/g, 'order')
    .replace(/\bP-[A-Z0-9]+(?:-[A-Z0-9]+)*/g, (id) => nameOf('product', id))
    .replace(/\bT(\d{1,2})\b/g, (m, k: string) => (wk(k) ? `the week of ${dm(wk(k)!.start)}` : m));
}

/** "table.column, column" with row ids dropped, so a source never carries an internal id. */
export const sourceOf = (src: string) => src.replace(/\s*\([^)]*\)/g, '').trim() || 'working_capital_cases';
