import { z } from 'zod';

/** Read-only dataset tables a figure can come from, plus the team's ĐỀ XUẤT parameters. */
export const SourceTable = z.enum([
  'working_capital_cases',
  'weekly_cashflow_forecast',
  'accounts_receivable',
  'accounts_payable',
  'sales_orders',
  'financing_products',
  'credit_file_items',
  'monthly_financials',
  'params',
]);
export type SourceTable = z.infer<typeof SourceTable>;

// [ASM §6.4-P5] every figure shown carries the rows and the formula behind it.
export const TracedNumber = z.object({
  /** A number, an ISO date (e.g. the day cash comes back), or null when the data has none (N/A). */
  value: z.union([z.number(), z.iso.date(), z.null()]),
  display: z.string(),
  source: z.object({
    table: SourceTable,
    column: z.string().min(1),
    rows: z.string().min(1),
  }),
  formula: z.string(),
});
export type TracedNumber = z.infer<typeof TracedNumber>;

/** A labelled traced figure, as listed on snapshot, health and dossier screens. */
export const TracedItem = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  value: TracedNumber,
});
export type TracedItem = z.infer<typeof TracedItem>;
