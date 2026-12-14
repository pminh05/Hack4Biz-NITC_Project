import { existsSync } from 'node:fs';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { CaseData, CaseSummary, ProductRow } from '@biz/contracts';
import { datasetPath } from './env.ts';

export class CaseNotFoundError extends Error {
  readonly smeId: string;
  constructor(smeId: string) {
    super(`Unknown case "${smeId}": no row in working_capital_cases`);
    this.name = 'CaseNotFoundError';
    this.smeId = smeId;
  }
}

export interface Dataset {
  listCases(): CaseSummary[];
  loadCase(smeId: string): CaseData;
  close(): void;
}

// [ASM §Crit-Penalty] every per-case query is filtered by sme_id; rows keep the dataset order.
const PER_CASE = {
  case: 'SELECT * FROM working_capital_cases WHERE sme_id = ?',
  weekly: 'SELECT * FROM weekly_cashflow_forecast WHERE sme_id = ? ORDER BY CAST(tuan AS INTEGER)',
  ar: 'SELECT * FROM accounts_receivable WHERE sme_id = ? ORDER BY rowid',
  ap: 'SELECT * FROM accounts_payable WHERE sme_id = ? ORDER BY rowid',
  // sales_orders has no customer_id; find it through the same case's customers.
  orders: `SELECT so.*, (SELECT c.customer_id FROM customers c WHERE c.sme_id = so.sme_id AND c.ten = so.ten_khach_hang)
           AS customer_id FROM sales_orders so WHERE so.sme_id = ? ORDER BY so.rowid`,
  docs: 'SELECT * FROM credit_file_items WHERE sme_id = ? ORDER BY rowid',
  monthly: 'SELECT * FROM monthly_financials WHERE sme_id = ? ORDER BY rowid',
} as const;

// The only multi-case read: dataset facts for the case list, no figures, no names.
const LIST = `SELECT case_id, sme_id, loai_hinh, ma_nganh, nganh, tinh_thanh, pham_vi_tu_van
              FROM working_capital_cases ORDER BY case_id`;
const PRODUCTS = 'SELECT * FROM financing_products ORDER BY rowid';

type Row = Record<string, unknown>;

// [ASM §6.4-P4] KH-SME1136-02 -> KH-02, NCC-SME1136-01 -> NCC-01, as the prototype shows them.
const code = (prefix: 'KH' | 'NCC', id: unknown) => (id ? `${prefix}-${String(id).split('-').pop()}` : '');

/** Open the read-only dataset (default: DATASET_PATH from .env). */
export function openDataset(path = datasetPath()): Dataset {
  if (!existsSync(path)) throw new Error(`Dataset not found: ${path}`);
  const db = new DatabaseSync(path, { readOnly: true });
  const stmt = Object.fromEntries(Object.entries(PER_CASE).map(([k, sql]) => [k, db.prepare(sql)])) as Record<
    keyof typeof PER_CASE,
    StatementSync
  >;
  let products: ProductRow[] | undefined;
  const rows = (k: keyof typeof PER_CASE, smeId: string) => stmt[k].all(smeId) as Row[];

  return {
    listCases: () => CaseSummary.array().parse(db.prepare(LIST).all()),
    loadCase(smeId) {
      const row = stmt.case.get(smeId);
      if (!row) throw new CaseNotFoundError(smeId);
      products ??= ProductRow.array().parse(db.prepare(PRODUCTS).all());
      // CaseData.parse keeps only contract columns, so names and tax ids are dropped here. [ASM §6.4-P4]
      return CaseData.parse({
        case: row,
        weekly: rows('weekly', smeId),
        products,
        ar: rows('ar', smeId).map((r) => ({ ...r, customer_code: code('KH', r.customer_id) })),
        ap: rows('ap', smeId).map((r) => ({ ...r, supplier_code: code('NCC', r.supplier_id) })),
        orders: rows('orders', smeId).map((r) => ({ ...r, customer_code: code('KH', r.customer_id) })),
        docs: rows('docs', smeId),
        monthly: rows('monthly', smeId),
      });
    },
    close: () => db.close(),
  };
}

let shared: Dataset | undefined;
const dataset = () => (shared ??= openDataset());

/** Summaries of every case, for the case list and RM queue. */
export const listCases = (): CaseSummary[] => dataset().listCases();

/** All the data of exactly one case. Throws CaseNotFoundError for an unknown id. */
export const loadCase = (smeId: string): CaseData => dataset().loadCase(smeId);
