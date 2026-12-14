import type { TracedNumber } from '@biz/contracts';
import { dm, short } from './format.ts';

// plainNum, plainNL and wkRange of ref/prototype/main_logic.js (customer app section): engine
// strings in plain words for the customer. "T21" becomes "tuần 22/04", "buffer" becomes
// "mức nên giữ", "5.306.000.000 ₫" becomes "5,31 tỷ". [ASM §6.4-P2] no internal codes on screen.

export type WeekSpan = { start: string; end: string };

export type Plain = {
  wkRange: (k: number | null | undefined) => string;
  plainNum: (t: string | null | undefined) => string;
  plainNL: (t: string | null | undefined) => string;
  /** plainNL, then no record ids (they carry the case id) and no "giải ngân": any engine sentence a customer reads. */
  say: (t: string | null | undefined) => string;
};

/** [ASM §6.4-P2] "giải ngân" never reaches a customer: "Giải ngân hạn mức …" is "Dùng hạn mức …", else "tiền về". */
export const noDisburse = (t: string): string =>
  t
    .replace(/(G|g)iải ngân hạn mức/g, (_, g: string) => (g === 'G' ? 'D' : 'd') + 'ùng hạn mức')
    .replace(/Giải ngân/g, 'Tiền về')
    .replace(/giải ngân/g, 'tiền về');

/** Who gets a document, said to the customer: "Khách nộp" → "Anh nộp". */
export const plainWho = (who: string, h: string, H: string): string =>
  who.replace(/^Khách; Bizziz soạn nháp/, `Bizziz soạn nháp, ${h} duyệt`).replace(/^Khách/, H);

/** The three helpers for one forecast (`weeks[k - 1]` is week k) and one honorific ("anh", "chị"). */
export function plainFor(weeks: readonly WeekSpan[], h: string): Plain {
  const wk = (k: number) => weeks[k - 1];
  const wkRange = (k: number | null | undefined) => (k && wk(k) ? dm(wk(k)!.start) + '–' + dm(wk(k)!.end) : '—');
  const plainNum = (t: string | null | undefined) =>
    String(t || '')
      .replace(/(\d{1,3}(?:\.\d{3})+) ₫/g, (_, n: string) => short(Number(n.replace(/\./g, ''))))
      .replace(/TSBĐ/g, 'tài sản bảo đảm')
      .replace(/buffer/g, 'mức nên giữ')
      .replace(/ở T(\d+)/g, (m0, k: string) => (wk(Number(k)) ? 'từ tuần ' + dm(wk(Number(k))!.start) : m0))
      .replace(/\bT(\d{1,2})\b/g, (m0, k: string) => (Number(k) >= 1 && Number(k) <= 26 && wk(Number(k)) ? 'tuần ' + dm(wk(Number(k))!.start) : m0))
      // Added to the prototype's version: engine strings can still carry "(§AppA-7)".
      .replace(/\s*\(§[^)]*\)/g, '')
      .replace(/§[\w.-]+/g, '');
  const plainNL = (t: string | null | undefined) =>
    plainNum(t)
      .replace(/AR-[\w-]+ của (KH-\d+)/, 'Hóa đơn của khách $1')
      .replace(/AP-[\w-]+ của (NCC-\d+)/, 'Hóa đơn của nhà cung cấp $1')
      .replace(' cùng khách', ' cùng chuyên viên')
      .replace('Dữ liệu không có số tiền vốn chủ; chủ tự xoay được 0 ngày', 'Chưa có số liệu vốn chủ trong dữ liệu')
      .replace('Dữ liệu không có số tiền vốn chủ; chủ tự xoay được', 'Chưa có số liệu vốn chủ; ' + h + ' tự xoay thêm được')
      .replace('Đòi ', 'Liên hệ đòi ');
  const say = (t: string | null | undefined) => noDisburse(plainNL(t).replace(/\b[A-Z]{2,4}-SME\d{4}-(\w+)/g, 'số $1'));
  return { wkRange, plainNum, plainNL, say };
}

/**
 * A traced figure as the customer sees it in "Con số này từ đâu?": same table, column and
 * formula, but no case id in the rows and no internal week or rule codes [ASM §6.4-P5].
 */
export function forCustomer(n: TracedNumber, { wkRange }: Plain, caseRows: string): TracedNumber {
  const rows = n.source.rows.replace(/SME\d{4}(,\s*)?/g, '').trim() || caseRows;
  const formula = n.formula
    .replace(/\bT(\d{1,2})\b/g, (m0, k: string) => (wkRange(Number(k)) === '—' ? m0 : 'tuần ' + wkRange(Number(k))))
    .replace(/buffer/g, 'mức nên giữ')
    .replace(/min B\(k\)/g, 'số dư cuối tuần thấp nhất')
    .replace(/B\(0\)/g, 'số dư đầu kỳ')
    .replace(/\s*\((§[^)]*|ĐỀ XUẤT)\)/g, '');
  return { ...n, source: { ...n.source, rows }, formula: noDisburse(formula) };
}
