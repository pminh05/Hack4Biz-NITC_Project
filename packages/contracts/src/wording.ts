// [ASM §6.4-P2] The one list of words a customer must never read, the internal codes that never reach a
// customer screen, and the one way to say an engine sentence to the customer. Pure functions, so the guard, the
// self-test, the server's customer view, the console and the copy test share them.

import { lang } from './lang.ts';

const foldChar = (ch: string) => ch.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** Lowercase, no diacritics, đ -> d. Same length as the NFC input, so indexes map back. */
export const fold = (s: string) => [...s.normalize('NFC')].map((ch) => (foldChar(ch).length === ch.length ? foldChar(ch) : ch)).join('');

/**
 * Phrases that imply a loan is approved, granted, disbursed or signed, folded (no case, no diacritics);
 * `#` stands for any number. Each names the loan or the granting, so legitimate copy passes: "duyệt" alone
 * ("chờ chuyên viên duyệt lời tư vấn", the console's "Duyệt lời tư vấn"), "lời tư vấn về vay được chuyên viên
 * đọc lại", the catalogue's "Ngân hàng đang cấp hạn mức", the disclaimer "chưa phải quyết định cấp tín dụng".
 */
export const BANNED_PHRASES = [
  // approved
  'phe duyet', 'da duyet', 'duoc duyet', 'duyet vay', 'duyet khoan vay', 'duyet cho vay',
  'duoc thong qua', 'da thong qua', 'thong qua khoan vay', 'thong qua ho so vay',
  'chap thuan', 'dong y cho vay', 'cam ket cho vay', 'chac chan cho vay', 'se cho vay',
  'ngan hang se duyet', 'vpbank se duyet', 'duyet ngay', 'duyet roi', 'ngan hang dong y', 'vpbank dong y',
  // granted
  'duoc vay', 'vay duoc #', 'anh vay duoc', 'chi vay duoc', 'nghiep vay duoc', 'co the vay duoc', 'se vay duoc',
  'cho anh vay', 'cho chi vay', 'cho anh chi vay', 'cap von', 'duoc cap tin dung', 'duoc cap han muc', 'se cap han muc',
  'nhan khoan vay', 'nhan duoc khoan vay', 'nhan tien vay', 'nhan duoc tien vay',
  // disbursed, signed
  'giai ngan', 'ky hop dong', 'ky ket hop dong',
  // English
  'approve', 'approves', 'approved', 'approval', 'grant', 'granted', 'disburse', 'disbursed', 'disbursement',
  'will lend', 'will be lent', 'loan is guaranteed', 'guaranteed loan', 'sign the contract', 'sign the loan',
] as const;

const words = (text: string) => ` ${fold(text).replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\d+/g, '#').trim()} `;

/** Banned phrases in a text, ignoring case, diacritics, punctuation and spacing between words. */
export const findBanned = (text: string): string[] => {
  const t = words(text);
  return BANNED_PHRASES.filter((w) => t.includes(` ${w} `));
};

// No SME…, no week code T4, no §, no invoice, order or transaction id. KH-01 and NCC-01 are masks, allowed.
const CODES = /\bSME\d{3,4}\b|\bT\d{1,2}\b|§|\b(?:AR|AP|DH|TX)-[\w-]+/g;

/** Internal codes in a text a customer would read. */
export const findCodes = (text: string): string[] => text.match(CODES) ?? [];

/** A forecast week: number k and its first day (ISO). */
export type WeekStart = { k: number; start: string };

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dmEn = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** English engine sentences are already in customer words: only the codes become words ("week of 3 Dec"). */
function plainEn(text: string, weeks: readonly WeekStart[]): string {
  const week = (k: string) => {
    const w = weeks.find((x) => x.k === Number(k));
    return w ? `the week of ${dmEn(w.start)}` : 'that week';
  };
  return text
    .replace(/\s*\((?:§[^)]*|ĐỀ XUẤT|PROPOSED)\)/g, '')
    .replace(/\s*§[\w.-]+/g, '')
    .replace(/\b(?:AR|AP|DH|TX)-SME\d{3,4}-0*(\d+)\b/g, 'no. $1')
    .replace(/\b(?:AR|AP|DH|TX)-[\w-]+/g, 'a record')
    .replace(/\bSME\d{3,4}\b/g, 'your business')
    .replace(/\bT(\d{1,2})\b/g, (_, k: string) => week(k));
}

/**
 * One engine sentence in customer words: "Đơn DH-SME1136-01 … ở T21 (§AppA-7)" → "Đơn số 01 … từ tuần 22/04".
 * The server runs every string the owner and the accountant read through it; the RM's "Khách sẽ thấy" runs the
 * raw strings through it too, so the RM reads what the customer will (P12 finding 10). Engine sentences keep the
 * prototype's words, so record ids, rule codes, week codes and "giải ngân" become plain words here.
 */
export function plainText(text: string, weeks: readonly WeekStart[]): string {
  if (lang() === 'en') return plainEn(text, weeks);
  const week = (k: string) => {
    const w = weeks.find((x) => x.k === Number(k));
    return w ? `tuần ${dm(w.start)}` : 'tuần đó';
  };
  return text
    // P12 finding 22: whether to borrow is the advice itself [ASM §6.4-P1]; the need formula keeps to the figures.
    .replace(/, không đề xuất vay chỉ để lấp buffer/g, '; mức nên giữ tính riêng')
    .replace(/\s*\((?:§[^)]*|ĐỀ XUẤT)\)/g, '')
    .replace(/\s*§[\w.-]+/g, '')
    .replace(/\bAR-[\w-]+ của (KH-\d+)/g, 'Hóa đơn của khách $1')
    .replace(/\bAP-[\w-]+ của (NCC-\d+)/g, 'Hóa đơn của nhà cung cấp $1')
    .replace(/\b(?:AR|AP|DH|TX)-SME\d{3,4}-(\w+)/g, 'số $1')
    .replace(/\b(?:AR|AP|DH|TX)-[\w-]+/g, 'chứng từ')
    .replace(/\bSME\d{3,4}\b/g, 'doanh nghiệp')
    .replace(/ở T(\d{1,2})\b/g, (_, k: string) => `từ ${week(k)}`)
    .replace(/\bT(\d{1,2})\b/g, (_, k: string) => week(k))
    .replace(/(G|g)iải ngân hạn mức/g, (_, g: string) => `${g === 'G' ? 'D' : 'd'}ùng hạn mức`)
    .replace(/Giải ngân|GIẢI NGÂN/g, 'Tiền về')
    .replace(/giải ngân/g, 'tiền về');
}
