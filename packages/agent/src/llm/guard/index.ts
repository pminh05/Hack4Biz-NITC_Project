import type { GuardVerdict } from '@biz/contracts';
import { checkNumbers, type NumberLike } from './numbers.ts';

// The guard stands between the LLM and people. A failed check means the code-written sentence is used.
export { checkNumbers, type NumberLike } from './numbers.ts';
export { maskDict } from './dict.ts';

/** [ASM §6.4-P2] Shown with every piece of advice. */
export const DISCLAIMER = 'Đây là tư vấn, chưa phải quyết định cấp tín dụng.';

/** Real value -> code (company -> SME0009, customer -> KH-01, supplier -> NCC-01, tax id -> [MST]). */
export type MaskDict = Record<string, string>;

const foldChar = (ch: string) => ch.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** Lowercase, no diacritics, đ -> d. Same length as the NFC input, so indexes map back. */
export const fold = (s: string) => [...s.normalize('NFC')].map((ch) => (foldChar(ch).length === ch.length ? foldChar(ch) : ch)).join('');

const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);

/** Positions of `needle` in `text`, ignoring case and diacritics, on word boundaries. */
function findAll(text: string, needle: string): number[] {
  const t = fold(text);
  const n = fold(needle);
  const out: number[] = [];
  for (let i = t.indexOf(n); n && i >= 0; i = t.indexOf(n, i + 1)) {
    if (!isWordChar(t[i - 1]) && !isWordChar(t[i + n.length])) out.push(i);
  }
  return out;
}

const TAX_ID = /\bSYN\d{7}\b/gi; // ma_so_thue_gia_lap pattern, masked even when the dictionary misses it

/** [ASM §6.4-P4] Replace names, tax ids and account numbers with codes, before sending and before logging. */
export function mask(text: string, dict: MaskDict): string {
  let out = text.normalize('NFC');
  const entries = Object.entries(dict).filter(([raw]) => raw.trim()).sort((a, b) => b[0].length - a[0].length);
  for (const [raw, code] of entries) {
    const raw1 = raw.normalize('NFC');
    for (const i of findAll(out, raw1).reverse()) out = out.slice(0, i) + code + out.slice(i + raw1.length);
  }
  return out.replace(TAX_ID, '[MST]');
}

/** Real values still present in a text. */
export const leaks = (text: string, dict: MaskDict) => [
  ...Object.keys(dict).filter((raw) => raw.trim() && findAll(text, raw).length > 0),
  ...(text.match(TAX_ID) ?? []),
];

// [ASM §6.4-P2] Words that imply a loan is approved, granted, disbursed or signed. Folded form.
const BANNED = [
  'phe duyet', 'da duyet', 'duoc duyet', 'duyet vay', 'duyet khoan vay', 'da duyet khoan vay',
  'duoc vay', 'chac chan duoc vay', 'dam bao duoc vay', 'giai ngan', 'ky hop dong',
  'chap thuan cho vay', 'chap thuan khoan vay', 'cam ket cho vay',
  'approved', 'approval', 'disburse', 'disbursed', 'disbursement',
];

/** Banned phrases in a text, ignoring case, diacritics and punctuation between words. */
export function checkBanned(text: string): string[] {
  const t = ` ${fold(text).replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return BANNED.filter((w) => t.includes(` ${w} `));
}

// Customer text carries no internal codes: no SME…, no T4, no §, no invoice or order ids.
const CODES = /\bSME\d{3,4}\b|\bT\d{1,2}\b|§|\b(?:AR|AP|DH|TX)-[\w-]+/g;
export const checkCodes = (text: string) => text.match(CODES) ?? [];

export type GuardOptions = {
  allowed: NumberLike[]; // figures the code computed for this call
  dict: MaskDict;
  customer: boolean; // customer-facing: banned words and internal codes are checked too
};

type Failure = GuardVerdict['failures'][number];

/** Run every check on a text; extra failures come from job-specific rules. */
export function guardText(text: string, o: GuardOptions, extra: Failure[] = []): GuardVerdict {
  const failures: Failure[] = [
    ...leaks(text, o.dict).map(() => ({ check: 'mask' as const, detail: 'a real name or tax id is in the output' })),
    ...checkNumbers(text, o.allowed).map((n) => ({ check: 'numbers' as const, detail: `number not computed by code: "${n}"` })),
    ...(o.customer ? checkBanned(text).map((w) => ({ check: 'banned' as const, detail: `banned phrase: "${w}"` })) : []),
    ...(o.customer ? checkCodes(text).map((c) => ({ check: 'banned' as const, detail: `internal code: "${c}"` })) : []),
    ...extra,
  ];
  return { pass: failures.length === 0, failures };
}

/** Code appends the disclaimer, so the LLM never has to. */
export const withDisclaimer = (text: string) =>
  fold(text).includes(fold(DISCLAIMER)) ? text : `${text.trim()} ${DISCLAIMER}`;
