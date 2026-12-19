import { findBanned, findCodes, lang, nameOf, type CaseSummary, type TracedNumber } from '@biz/contracts';
import { dm, short } from './format.ts';

// Presentation only. The server cleans every string the owner and the accountant read with plainText of
// @biz/contracts (record ids, rule and week codes, "giải ngân"), and the RM's "Khách sẽ thấy" calls that same
// function [ASM §6.4-P2]. What stays here, from plainNum and plainNL of ref/prototype/main_logic.js:
// "5.306.000.000 ₫" as "5,31 tỷ", "buffer" as "mức nên giữ", a few engine phrases in the customer's voice, the
// formulas of "Con số này từ đâu?", and the RM screens' own reading of raw strings (no § codes).

export type WeekSpan = { start: string; end: string };

/** KH-01 → "A": the masked partners are letters to the customer, as the connect screen promises. */
const letter = (n: string) => String.fromCharCode(64 + Math.max(1, Number(n)));

/**
 * English: the engine already writes English in the customer's voice, so only amounts in full ("VND 5,306,000,000"
 * → "VND 5.31B") and the masks (KH-01 → "customer A", NCC-01 → "supplier A"), never a phrase.
 */
const plainNumEn = (t: string | null | undefined): string =>
  String(t || '')
    .replace(/VND (\d{1,3}(?:,\d{3})+)/g, (_, n: string) => short(Number(n.replace(/,/g, ''))))
    .replace(/\b(?:([Cc])ustomer )?KH-0*(\d+)/g, (_, c: string | undefined, n: string) => `${c ?? 'c'}ustomer ${letter(n)}`)
    .replace(/\b(?:([Ss])upplier )?NCC-0*(\d+)/g, (_, s: string | undefined, n: string) => `${s ?? 's'}upplier ${letter(n)}`);

/** Short amounts and plain words: "5.306.000.000 ₫" → "5,31 tỷ", "TSBĐ", "buffer", KH-01 → "khách hàng A". */
export const plainNum = (t: string | null | undefined): string =>
  lang() === 'en' ? plainNumEn(t) : String(t || '')
    .replace(/(\d{1,3}(?:\.\d{3})+) ₫/g, (_, n: string) => short(Number(n.replace(/\./g, ''))))
    .replace(/TSBĐ/g, 'tài sản bảo đảm')
    .replace(/buffer/g, 'mức nên giữ')
    .replace(/(?:khách(?: hàng)? )?\bKH-0*(\d+)/g, (_, n: string) => `khách hàng ${letter(n)}`)
    .replace(/(?:nhà cung cấp )?\bNCC-0*(\d+)/g, (_, n: string) => `nhà cung cấp ${letter(n)}`);

/** An engine sentence in the customer's voice ("Đòi …" → "Liên hệ đòi …"), for honorific h ("anh", "chị"). */
export const plainNL = (t: string | null | undefined, h: string): string =>
  lang() === 'en' ? plainNum(t) : plainNum(t)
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
  lang() === 'en' ? who : who.replace(/^Khách; Bizziz soạn nháp/, `Bizziz soạn nháp, ${h} duyệt`).replace(/^Khách/, H);

/**
 * A traced figure for the customer's "Con số này từ đâu?" [ASM §6.4-P5]: the formula's symbols in words, and
 * rows without the case id (the snapshot the accountant checks is not cleaned on the server).
 */
export function plainTrace(n: TracedNumber, caseRows: string): TracedNumber {
  const rows = n.source.rows.replace(/SME\d{4}(,\s*)?/g, '').trim() || caseRows;
  const formula = lang() === 'en'
    ? n.formula
      .replace(/(?<!cash )\bbuffer\b/g, 'cash buffer')
      .replace(/min B\(k\)/g, 'lowest week-end balance')
      .replace(/B\(0\)/g, 'opening balance')
    : n.formula
      .replace(/buffer/g, 'mức nên giữ')
      .replace(/min B\(k\)/g, 'số dư cuối tuần thấp nhất')
      .replace(/B\(0\)/g, 'số dư đầu kỳ');
  return { ...n, source: { ...n.source, rows }, formula };
}

/** A phrase's first letter in lower case, to go inside a sentence; English keeps a name or an acronym ("CIC …"). */
export const lowerFirst = (s: string): string => (lang() === 'en' && !/^[A-Z][a-z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/** The business as its headers name it: the industry, then legal form and province, in the app's language. */
export const bizOf = (c: Pick<CaseSummary, 'nganh' | 'loai_hinh' | 'tinh_thanh'>) => ({
  industry: nameOf('industry', c.nganh),
  where: `${nameOf('legalForm', c.loai_hinh)} · ${nameOf('province', c.tinh_thanh)}`,
});

/** RM screens: no § code, "(§AppA-7)" or bare "§AppA-7" [plan P10: § only on Tests and Trace]. */
export const noCodes = (t: string): string => t.replace(/\s*\(§[^)]*\)/g, '').replace(/\s*§[\w.-]+/g, '').trim();

/** A traced figure with its formula cleaned of § codes, for <Num> on RM screens. */
export const clean = (n: TracedNumber): TracedNumber => ({ ...n, formula: noCodes(n.formula) });

/** [ASM §6.4-P2] No wording of a loan decision and no internal code: the one list of @biz/contracts. */
export const customerSafe = (t: string): boolean => !findBanned(t).length && !findCodes(t).length;
