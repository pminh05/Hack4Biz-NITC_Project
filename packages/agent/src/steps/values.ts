// Value helpers shared by the steps: dataset TEXT to numbers and day numbers. Pure, no I/O.
// Code computes every figure; the LLM only explains. [ASM §6.2] [ASM §Crit-SD]
import type { CaseRow } from '@biz/contracts';

const DAY = 86_400_000;

/** An English count with its noun: "1 day", "3 days" (`more` for an irregular plural). */
export const many = (n: number, one: string, more = one + 's') => `${n} ${n === 1 ? one : more}`;

/** Whole days since 1970-01-01 UTC of an ISO date (first 10 chars); null when empty. */
export const toN = (s: string | null | undefined): number | null =>
  s ? Math.round(Date.parse(s.slice(0, 10) + 'T00:00:00Z') / DAY) : null;

/** toN for comparisons: an empty date counts as day 0, exactly as `null < n` does in the prototype's JS. */
export const day = (s: string | null | undefined): number => toN(s) ?? 0;

/** Day number back to an ISO date; '' for null. */
export const toD = (n: number | null): string => (n == null ? '' : new Date(n * DAY).toISOString().slice(0, 10));

/** A TEXT column as a number; '' and null are 0. */
export const num = (v: string | number | null | undefined): number => (v === '' || v == null ? 0 : Number(v));

/** Rows of this case only. [ASM §Crit-Penalty] */
export const ownRows = <R extends { sme_id: string }>(c: CaseRow, rows: readonly R[]): R[] =>
  rows.filter((r) => r.sme_id === c.sme_id);

// [ASM §AppA-8] collateral groups: hard assets, what inventory products accept, agricultural assets.
export const HARD: readonly string[] = ['bat_dong_san', 'may_moc'];
export const INV_OK: readonly string[] = ['hang_ton', 'bat_dong_san', 'may_moc'];
export const AGRI: readonly string[] = ['dat_nong_nghiep', 'kho_nong_san'];
export const HKD = 'Hộ kinh doanh';
