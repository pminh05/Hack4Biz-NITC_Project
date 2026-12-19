import { byLang, findBanned, findCodes, fold, lang, type GuardVerdict } from '@biz/contracts';
import { checkNumbers, type NumberLike } from './numbers.ts';

// The guard stands between the LLM and people. A failed check means the code-written sentence is used.
export { checkNumbers, type NumberLike } from './numbers.ts';
export { maskDict } from './dict.ts';
// [ASM §6.4-P2] The banned phrases and internal codes are one list, in @biz/contracts (the web uses it too).
export { findBanned as checkBanned, findCodes as checkCodes, fold } from '@biz/contracts';

/** [ASM §6.4-P2] Shown with every piece of advice: the Vietnamese text (APP_LANG=vi); `disclaimer()` gives the one in force. */
export const DISCLAIMER = 'Đây là tư vấn, chưa phải quyết định cấp tín dụng.';
/** The disclaimer in the language in force; the English one is the web's `ui.disclaimer` (8. ENGLISH_COPY). */
export const disclaimer = byLang({ en: 'This is advice, not a lending decision.', vi: DISCLAIMER });

/** Real value -> code (company -> SME0009, customer -> KH-01, supplier -> NCC-01, tax id -> [MST]). */
export type MaskDict = Record<string, string>;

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
    ...(o.customer ? findBanned(text).map((w) => ({ check: 'banned' as const, detail: `banned phrase: "${w}"` })) : []),
    ...(o.customer ? findCodes(text).map((c) => ({ check: 'banned' as const, detail: `internal code: "${c}"` })) : []),
    ...extra,
  ];
  return { pass: failures.length === 0, failures };
}

/**
 * [ASM §6.4-P1] Customer text that talks about borrowing or the rate. Before the RM approves, whether to borrow is
 * the advice: health text and chat answers that say "vay" or "lãi suất" fall back to the code-written sentence.
 * In English, also "borrow", "loan", "lend", "interest" and "rate".
 */
export const talksLoan = (text: string) =>
  /\bvay\b|\blai suat\b/.test(fold(text)) || (lang() === 'en' && /\bborrow|\bloans?\b|\blend|\binterest\b|\brates?\b/.test(fold(text)));

/** Code appends the disclaimer, so the LLM never has to. */
export const withDisclaimer = (text: string) =>
  fold(text).includes(fold(disclaimer())) ? text : `${text.trim()} ${disclaimer()}`;
