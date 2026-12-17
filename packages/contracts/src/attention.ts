import { z } from 'zod';
import { CaseSummary } from './case.ts';
import { TracedNumber } from './number.ts';
import { CaseStatus } from './status.ts';
import { DocItem, RecoType } from './steps.ts';

// The RM's "Mức cần chú ý" and the customer's file facts. Neither is a credit rating: the bank's internal rating
// (Thông tư 31/2024/TT-NHNN, Điều 5) is the bank's own and is never shown [ASM §AppC-N12] [ASM §6.4-P2].

/** call = "Cần gọi ngay", watch = "Theo dõi", ok = "Ổn". The level is the most serious reason, never a sum. */
export const AttentionLevel = z.enum(['call', 'watch', 'ok']);
export type AttentionLevel = z.infer<typeof AttentionLevel>;

/**
 * Named reasons [ASM §AppC-N1] [ASM §AppC-N9]. Before consent only the cash reasons (soon, later, far, thin): the
 * bank's own projection. docs after consent; overdue, cic, loss and late once a full run read CIC and the books
 * [ASM §6.4-P3].
 */
export const ReasonKey = z.enum(['soon', 'overdue', 'cic', 'loss', 'later', 'docs', 'late', 'far', 'thin']);
export type ReasonKey = z.infer<typeof ReasonKey>;

/** One reason and the figure behind it [ASM §6.4-P5]. */
export const AttentionReason = z.object({ k: ReasonKey, level: AttentionLevel, n: TracedNumber.nullable() });
export type AttentionReason = z.infer<typeof AttentionReason>;

/** full: CIC and the books were read (consent and a finished run), so every reason could be checked. */
export const Attention = z.object({ level: AttentionLevel, reasons: z.array(AttentionReason), full: z.boolean() });
export type Attention = z.infer<typeof Attention>;

/** The common documents of credit_file_items and who gets each one [ASM §AppC-N6]: the customer's file before review. */
export const FileFacts = z.object({ docs: z.array(DocItem) });
export type FileFacts = z.infer<typeof FileFacts>;

// GET /portfolio: every VPBank customer, plus market cases once they asked for advice [ASM §AppC-N1] [ASM §5.1].
export const PortfolioRow = CaseSummary.extend({
  /** 12-month revenue, for the masked label "ngành · tỉnh · DT" [ASM §6.4-P4]. */
  rev12: z.number(),
  status: CaseStatus,
  consented: z.boolean(),
  /** Advice type of the last finished run; null before. */
  type: RecoType.nullable(),
  /** Need to prepare, from B(k) and the buffer [ASM §6.2-Forecast]; 0 without a shortage. */
  need: z.number(),
  /** First day of the first week below zero [ASM §AppA-RefCash]; null when none in 26 weeks. */
  shortFrom: z.iso.date().nullable(),
  attention: Attention,
  /** Common documents on file, after consent only. */
  docs: z.object({ have: z.number().int(), total: z.number().int() }).nullable(),
  hasFlag: z.boolean(),
  runId: z.string().nullable(),
});
export type PortfolioRow = z.infer<typeof PortfolioRow>;

export const PortfolioResponse = z.object({
  rows: z.array(PortfolioRow),
  /** The thresholds in force, for the screen's legend. */
  callDays: z.number().int(),
  watchDays: z.number().int(),
});
export type PortfolioResponse = z.infer<typeof PortfolioResponse>;
