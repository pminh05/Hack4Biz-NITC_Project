import { findBanned, findCodes, type TracedNumber } from '@biz/contracts';
import { dm, short } from './format.ts';

// Words of the engine said plainly, for the few rules the server does not apply. The server already cleans
// every string the owner and the accountant read (packages/agent/src/orchestrator/view/customer.ts: record ids,
// rule and week codes, "giải ngân") [ASM §6.4-P2]. What stays here, from plainNum and plainNL of
// ref/prototype/main_logic.js: "5.306.000.000 ₫" as "5,31 tỷ", "buffer" as "mức nên giữ", a few engine phrases
// in the customer's voice, the formulas of "Con số này từ đâu?", and the RM screens that get raw strings.

export type WeekSpan = { start: string; end: string };
type WeekStart = { k: number; start: string };

/** Short amounts and plain words: "5.306.000.000 ₫" → "5,31 tỷ", "TSBĐ", "buffer". */
export const plainNum = (t: string | null | undefined): string =>
  String(t || '')
    .replace(/(\d{1,3}(?:\.\d{3})+) ₫/g, (_, n: string) => short(Number(n.replace(/\./g, ''))))
    .replace(/TSBĐ/g, 'tài sản bảo đảm')
    .replace(/buffer/g, 'mức nên giữ');

/** An engine sentence in the customer's voice ("Đòi …" → "Liên hệ đòi …"), for honorific h ("anh", "chị"). */
export const plainNL = (t: string | null | undefined, h: string): string =>
  plainNum(t)
    .replace(' cùng khách', ' cùng chuyên viên')
    .replace('Dữ liệu không có số tiền vốn chủ; chủ tự xoay được 0 ngày', 'Chưa có số liệu vốn chủ trong dữ liệu')
    .replace('Dữ liệu không có số tiền vốn chủ; chủ tự xoay được', `Chưa có số liệu vốn chủ; ${h} tự xoay thêm được`)
    .replace('Đòi ', 'Liên hệ đòi ');

export type Plain = {
  /** Week k as '22/04–28/04'. */
  wkRange: (k: number | null | undefined) => string;
  plainNum: (t: string | null | undefined) => string;
  /** Any engine sentence a customer reads. */
  say: (t: string | null | undefined) => string;
};

/** The helpers for one forecast (`weeks[k - 1]` is week k) and one honorific. */
export function plainFor(weeks: readonly WeekSpan[], h: string): Plain {
  const wkRange = (k: number | null | undefined) => {
    const w = k ? weeks[k - 1] : undefined;
    return w ? `${dm(w.start)}–${dm(w.end)}` : '—';
  };
  return { wkRange, plainNum, say: (t) => plainNL(t, h) };
}

/** Who gets a document, said to the customer: "Khách nộp" → "Anh nộp". */
export const plainWho = (who: string, h: string, H: string): string =>
  who.replace(/^Khách; Bizziz soạn nháp/, `Bizziz soạn nháp, ${h} duyệt`).replace(/^Khách/, H);

/**
 * A traced figure for the customer's "Con số này từ đâu?" [ASM §6.4-P5]: the formula's symbols in words, and
 * rows without the case id (the snapshot the accountant checks is not cleaned on the server).
 */
export function plainTrace(n: TracedNumber, caseRows: string): TracedNumber {
  const rows = n.source.rows.replace(/SME\d{4}(,\s*)?/g, '').trim() || caseRows;
  const formula = n.formula
    .replace(/buffer/g, 'mức nên giữ')
    .replace(/min B\(k\)/g, 'số dư cuối tuần thấp nhất')
    .replace(/B\(0\)/g, 'số dư đầu kỳ');
  return { ...n, source: { ...n.source, rows }, formula };
}

/** RM screens: no § code, "(§AppA-7)" or bare "§AppA-7" [plan P10: § only on Tests and Trace]. */
export const noCodes = (t: string): string => t.replace(/\s*\(§[^)]*\)/g, '').replace(/\s*§[\w.-]+/g, '').trim();

/** A traced figure with its formula cleaned of § codes, for <Num> on RM screens. */
export const clean = (n: TracedNumber): TracedNumber => ({ ...n, formula: noCodes(n.formula) });

/**
 * The RM's "Khách sẽ thấy": a raw sentence as the customer app would show it, the server's cleaning (week
 * codes, "giải ngân") plus plainNum. Lines still unsafe are left out with customerSafe.
 */
export function preview(text: string, weeks: readonly WeekStart[] = []): string {
  const day = (k: string) => {
    const w = weeks.find((x) => x.k === Number(k));
    return w ? `tuần ${dm(w.start)}` : 'tuần đó';
  };
  return plainNum(noCodes(text))
    .replace(/ở T(\d{1,2})\b/g, (_, k: string) => `từ ${day(k)}`)
    .replace(/\bT(\d{1,2})\b/g, (_, k: string) => day(k))
    .replace(/(G|g)iải ngân hạn mức/g, (_, g: string) => `${g === 'G' ? 'D' : 'd'}ùng hạn mức`)
    .replace(/Giải ngân/g, 'Tiền về')
    .replace(/giải ngân/g, 'tiền về');
}

/** [ASM §6.4-P2] No wording of a loan decision and no internal code: the one list of @biz/contracts. */
export const customerSafe = (t: string): boolean => !findBanned(t).length && !findCodes(t).length;
