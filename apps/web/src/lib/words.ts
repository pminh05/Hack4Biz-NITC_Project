import { lang, nameOf } from '@biz/contracts';
import type { CaseCopy } from '../copy/index.ts';
import { ui } from '../copy/index.ts';
import { dm } from './format.ts';

// How the console names things the API gives by code [ASM §6.4-P4]: a case by its persona ("Anh Minh"), a product
// by its catalogue name, a masked customer as "khách hàng A", a week by its dates. The API strings keep the
// engine's codes (§, SME…, P-…, DH-…, column names, error codes); RM and Ops read them through `plain`.
// In English the engine's sentences are already English: only the codes are replaced ("Mr Minh", "customer A").

const W = ui.console.words;
const CASES = ui.demo.cases as Record<string, CaseCopy>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const en = () => lang() === 'en';

/** "Anh Minh": a case as the console names it, never by its id. */
export function persona(id: string | null | undefined): string {
  const c = id ? CASES[id] : undefined;
  return c ? `${cap(c.title)} ${c.name}` : ui.console.otherCase;
}

/** "anh Minh", inside a sentence; "Mr Minh" in English, where the title keeps its capital. */
export function personaIn(id: string | null | undefined): string {
  const c = id ? CASES[id] : undefined;
  return c ? `${en() ? cap(c.title) : c.title} ${c.name}` : ui.console.otherCase.toLowerCase();
}

const ORDER = Object.keys(CASES);
/** Cases in the demo's order (anh Minh, chị Lan, anh Hùng, …), as the design lists them. */
export const byPersona = <T,>(key: (x: T) => string) => (a: T, b: T) => {
  const i = (x: T) => (ORDER.indexOf(key(x)) + ORDER.length + 1) % (ORDER.length + 1);
  return i(a) - i(b);
};

/** A product's catalogue name from its id (the dossier's own `name` is preferred where there is one). */
export const productName = (id: string | null | undefined): string => (id ? ui.console.products[id] ?? ui.console.otherProduct : '—');

/** An option of the dossier by its own name; in English the catalogue's English name for its id. */
export const optionName = (e: { id: string; name: string }): string => nameOf('product', e.id, e.name);

/** A gate or non-loan key of the engine as a title: Vietnamese shows the key itself, English its title from the customer copy. */
export const gateTitle = (k: string): string => (lang() === 'en' ? ui.app.plan.gates[k] ?? k : k);
export const nonLoanTitle = (k: string): string => (lang() === 'en' ? ui.app.plan.nlTitles[k] ?? k : k);

/** 1 → A: the mask KH-01 read as "khách hàng A". */
const letter = (n: string) => String.fromCharCode(64 + Math.max(1, Math.min(26, Number(n))));

export type WeekSpan = { k: number; start: string; end: string };

/** Week k as "24/12–30/12", from the forecast. */
export function weekRange(weeks: readonly WeekSpan[], k: number | null | undefined): string {
  const w = k ? weeks.find((x) => x.k === k) : undefined;
  return w ? `${dm(w.start)}–${dm(w.end)}` : '—';
}

const N = ui.num;
/** A table or column of the dataset in words; "table.column" reads as its column. Unknown: spaces for underscores. */
function dataWord(c: string): string {
  const col = c.includes('.') ? c.slice(c.indexOf('.') + 1) : c;
  return W.columns[c] ?? N.columns[col] ?? N.tables[c] ?? W.columns[col] ?? col.replace(/_/g, ' ');
}

/** Where a figure was read, in words: "Sổ phải thu: số tiền còn lại, trạng thái · doanh nghiệp, 10 hóa đơn còn mở". */
export function sourceWords(src: { table: string; column: string; rows: string }, weeks: readonly WeekSpan[] = []): string {
  const table = N.tables[src.table] ?? plain(src.table);
  const cols = src.column.split(/,\s*/).map((c) => N.columns[c.trim()]).filter(Boolean).join(', ');
  const said = plain(src.rows.replace(/\bSME\d{3,4}\b,?\s*/g, ''), weeks);
  const rows = en()
    ? said.replace(/\bweeks 1[–-](\d+)(?![\d/])/g, 'all $1 forecast weeks').replace(/\bweek (\d+)(?![\d/–-])/g, 'forecast week $1')
    : said.replace(/\btuần 1[–-](\d+)(?![\d/])/g, 'cả $1 tuần dự báo').replace(/\btuần (\d+)(?![\d/–-])/g, 'tuần thứ $1');
  return [cols ? `${table}: ${cols}` : table, rows].filter(Boolean).join(' · ');
}

/** Record ids, products, cases, masks, error codes and column names in words: the same steps in both languages. */
const ids = (s: string) => s
  .replace(/\bAR-[\w-]+/g, W.receivable)
  .replace(/\bAP-[\w-]+/g, W.payable)
  .replace(/\b(?:DH|TX)-[\w-]+/g, W.record)
  .replace(/\bP-[A-Z0-9]+(?:-[A-Z0-9]+)*/g, (id) => productName(id))
  .replace(/\bSME\d{3,4}\b/g, (id) => W.caseOf(personaIn(id)))
  .replace(/\bKH-0*(\d+)\b/g, (_, n: string) => W.customer(letter(n)))
  .replace(/\bNCC-0*(\d+)\b/g, (_, n: string) => W.supplier(letter(n)))
  .replace(/\b[A-Z]+(?:_[A-Z]+)+\b/g, (c) => W.errors[c] ?? c.toLowerCase().replace(/_/g, ' '))
  .replace(/\b[a-z]+(?:_[a-z0-9]+)+(?:\.[a-z]+(?:_[a-zA-Z0-9]+)*)?\b/g, (c) => dataWord(c))
  .replace(/\bmarketplaceDays\b/g, () => dataWord('marketplaceDays'))
  .replace(/\bmin B\(k\)/g, W.lowest)
  .replace(/\bB\(k\)/g, W.balance);

function sayVi(text: string, weeks: readonly WeekSpan[]): string {
  const week = (k: string) => (weeks.length ? `tuần ${weekRange(weeks, Number(k))}` : `tuần ${k}`);
  const from = (k: string) => {
    const w = weeks.find((x) => x.k === Number(k));
    return w ? `từ tuần ${dm(w.start)}` : `từ tuần ${k}`;
  };
  return ids(text
    .replace(/vì §AppA-1\b/g, W.onlyBusiness)
    .replace(/\s*\(§[^)]*\)/g, '')
    .replace(/\s*\((?:AppA-|A-)\d+\)/g, '')
    .replace(/\s*§[\w./-]+/g, '')
    .replace(/\(ASSUMPTION\)/g, '(giả định)')
    .replace(/\s*\(ĐỀ XUẤT\)/g, '')
    .replace(/(?:ĐỀ XUẤT|ASSUMPTION):?\s*/g, '')
    .replace(/\s*\(\d+\.\s*DATA_MAPPING[^)]*\)/g, '')
    .replace(/\d+\.\s*DATA_MAPPING[^;,.]*/g, 'giả định của nhóm')
    .replace(/Đơn (?:hàng )?DH-SME\d{3,4}-0*(\d+)/g, (_, n: string) => W.orderOf(n))
    .replace(/\bDH-SME\d{3,4}-0*(\d+)/g, (_, n: string) => W.order(n)))
    .replace(/ở T(\d{1,2})\b/g, (_, k: string) => from(k))
    .replace(/\bT(\d{1,2})\b/g, (_, k: string) => week(k))
    .replace(/\bRM\b/g, W.rm)
    .replace(/\bok\b/g, W.ok)
    .replace(/TSBĐ/g, 'tài sản bảo đảm')
    .replace(/\bbuffer\b/g, 'mức nên giữ')
    .replace(/Phụ lục A/g, 'điều kiện vay')
    .replace(/tham số đề xuất, chỉnh ở Vận hành/g, 'nhóm tự đặt, chỉnh ở Vận hành › Tham số')
    .replace(/quyết định cấp tín dụng/g, 'quyết định cho vay')
    .replace(/\bphủ (\d)/g, 'đáp ứng $1')
    .replace(/chi trọng yếu/g, 'khoản chi lớn');
}

/** A preposition before a week code, as it reads before "the week of …" ("at T4" → "in the week of …"). */
const BEFORE_WEEK: Record<string, string> = { at: 'in', due: 'due in' };

function sayEn(text: string, weeks: readonly WeekSpan[]): string {
  const week = (k: string) => (weeks.length ? `week of ${weekRange(weeks, Number(k))}` : `week ${k}`);
  const from = (k: string) => {
    const w = weeks.find((x) => x.k === Number(k));
    return w ? `from the week of ${dm(w.start)}` : `from week ${k}`;
  };
  return ids(text
    .replace(/\b(?:because of|because|under) §AppA-1\b/g, W.onlyBusiness)
    .replace(/\s*\(§[^)]*\)/g, '')
    .replace(/\s*\((?:AppA-|A-)\d+\)/g, '')
    .replace(/\s*§[\w./-]+/g, '')
    .replace(/\(ASSUMPTION\)/g, '(assumption)')
    .replace(/\s*\((?:ĐỀ XUẤT|PROPOSED)\)/g, '')
    .replace(/(?:ĐỀ XUẤT|PROPOSED|ASSUMPTION):?\s*/g, '')
    .replace(/\s*\(\d+\.\s*DATA_MAPPING[^)]*\)/g, '')
    .replace(/\d+\.\s*DATA_MAPPING[^;,.]*/g, 'team assumption')
    .replace(/\b(O|o)rder (?:no\. )?DH-SME\d{3,4}-0*(\d+)/g, (_, o: string, n: string) => (o === 'O' ? W.orderOf(n) : W.order(n)))
    .replace(/\bDH-SME\d{3,4}-0*(\d+)/g, (_, n: string) => W.order(n))
    .replace(/\b(invoices?) (?:AR|AP)-[\w-]+/gi, '$1')
    .replace(/\b(?:[Tt]he )?[Cc]ase (?:of )?(SME\d{3,4})\b/g, (_, id: string) => W.caseOf(personaIn(id))))
    .replace(/\bfrom T(\d{1,2})\b/g, (_, k: string) => from(k))
    .replace(/\b(in|at|by|until|after|before|to|due) T(\d{1,2})\b/g, (_, p: string, k: string) => `${BEFORE_WEEK[p] ?? p} ${weeks.length ? 'the ' : ''}${week(k)}`)
    .replace(/\bT(\d{1,2})\b/g, (_, k: string) => week(k))
    .replace(/\bok\b/g, W.ok)
    .replace(/(?<![Cc]ash )\bbuffer\b/g, 'cash buffer')
    .replace(/\bcredit decision\b/g, 'lending decision')
    .replace(/\bcritical (?:payment|spend(?:ing)?)\b/g, 'major payment');
}

/**
 * An engine sentence for RM and Ops, with no internal code: "§…" tags dropped, case ids as personas, product ids
 * as names, order and invoice ids in words, masks as letters, error codes and column names in Vietnamese, and
 * week codes (T21) as dates when the forecast is given. In English, the same codes in English words.
 */
export function plain(text: string | null | undefined, weeks: readonly WeekSpan[] = []): string {
  const s = String(text ?? '');
  return (en() ? sayEn(s, weeks) : sayVi(s, weeks))
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
