// What the owner and the accountant read, cleaned once on the server [ASM §6.4-P2]. Engine sentences keep the
// prototype's words (src/steps must stay identical to it), so record ids, rule codes, week codes and "giải ngân"
// become plain words here, for every string of a customer response. The RM and ops get the raw strings.
import type { Role, StepTrace } from '@biz/contracts';

type WeekStart = { k: number; start: string };

export const isSme = (role: Role | undefined) => role === 'owner' || role === 'accountant';

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** One engine sentence in customer words: "Đơn DH-SME1136-01 … ở T21 (§AppA-7)" → "Đơn số 01 … từ tuần 22/04". */
export function plainText(text: string, weeks: readonly WeekStart[]): string {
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

// Identifiers and enum values, never prose: the case id, run id, rule code (§AppA-1), product id, figure key,
// and the dataset table and column a figure comes from [ASM §6.4-P5].
const KEEP = new Set(['caseId', 'runId', 'code', 'id', 'key', 'table', 'column']);

/** Every string of a response through plainText, keys of KEEP left as they are. */
export function forCustomer<T>(value: T, weeks: readonly WeekStart[]): T {
  const walk = (v: unknown, key = ''): unknown => {
    if (typeof v === 'string') return KEEP.has(key) ? v : plainText(v, weeks);
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(value) as T;
}

const NEUTRAL: Record<StepTrace['status'], string> = { done: 'Đã xong', running: 'Đang chạy', pending: 'Chưa chạy', failed: 'Chưa xong' };

/** [ASM §6.4-P1] Steps 4–9 name products, the conclusion and amounts: before approval the SME side sees that they ran. */
export const neutralSteps = (steps: StepTrace[]): StepTrace[] =>
  steps.map((s) => (s.step >= 4 && s.step <= 9 ? { ...s, inputSummary: '', outputSummary: NEUTRAL[s.status] } : s));
