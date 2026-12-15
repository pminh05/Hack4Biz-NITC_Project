// Display helpers for code-written sentences: the money and date formats are the engine's (src/steps/format.ts),
// so a figure reads the same in a step line, a fact and a template. plain() is plainNum/plainNL of
// ref/prototype/main_logic.js: the wording the LLM and the templates see.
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

/** "table.column, column" with row ids dropped, so a source never carries an internal id. */
export const sourceOf = (src: string) => src.replace(/\s*\([^)]*\)/g, '').trim() || 'working_capital_cases';
