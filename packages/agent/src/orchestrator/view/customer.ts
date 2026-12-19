// What the owner and the accountant read, cleaned once on the server [ASM §6.4-P2] with plainText of
// @biz/contracts (record ids, rule codes, week codes and "giải ngân" become plain words), the same function the
// RM's "Khách sẽ thấy" uses. The RM and ops get the raw strings.
import { byLang, plainText, type Role, type StepTrace, type WeekStart } from '@biz/contracts';

export const isSme = (role: Role | undefined) => role === 'owner' || role === 'accountant';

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

const NEUTRAL = byLang<Record<StepTrace['status'], string>>({
  en: { done: 'Done', running: 'Running', pending: 'Not started', failed: 'Not finished' },
  vi: { done: 'Đã xong', running: 'Đang chạy', pending: 'Chưa chạy', failed: 'Chưa xong' },
});

/** [ASM §6.4-P1] Steps 4–9 name products, the conclusion and amounts: before approval the SME side sees that they ran. */
export const neutralSteps = (steps: StepTrace[]): StepTrace[] =>
  steps.map((s) => (s.step >= 4 && s.step <= 9 ? { ...s, inputSummary: '', outputSummary: NEUTRAL()[s.status] } : s));
