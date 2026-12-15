// [ASM §6.4-P2] The one list of words a customer must never read, and the internal codes that never reach a
// customer screen. Pure functions, so the guard, the self-test, the console and the copy test share them.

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
