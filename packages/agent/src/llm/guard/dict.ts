import { DatabaseSync } from 'node:sqlite';
import { datasetPath } from '@biz/data';
import type { MaskDict } from './index.ts';

// [ASM §6.4-P4] The fields of docs/4. DATA_MAPPING.md §10, read for ONE case [ASM §Crit-Penalty].
// @biz/data already drops them from case data; this dictionary masks free text that may still carry
// them (accountant notes, chat questions) and lets the guard spot a leak in LLM output.
// ASSUMPTION: bank_transactions.doi_tac is masked when it names a customer or supplier; bank names
// and expense labels ("Điện nước", "VPBank") are not personal data and stay.

const code = (prefix: string, id: string) => `${prefix}-${id.split('-').pop()}`;
const LEGAL_FORM = /^(?:Công ty (?:TNHH|CP|Cổ phần|DNTN)(?: MTV)?|Doanh nghiệp tư nhân|DNTN|Hộ kinh doanh)\s+/i;

type Row = Record<string, string | null>;

export function maskDict(smeId: string, path = datasetPath()): MaskDict {
  const db = new DatabaseSync(path, { readOnly: true });
  const all = (sql: string) => db.prepare(sql).all(smeId) as Row[];
  const dict: MaskDict = {};
  const put = (raw: string | null | undefined, to: string) => {
    if (raw && raw.trim() && !(raw in dict)) dict[raw] = to;
  };
  try {
    for (const t of ['working_capital_cases', 'sme_profiles']) {
      for (const r of all(`SELECT ten_doanh_nghiep, ma_so_thue_gia_lap FROM ${t} WHERE sme_id = ?`)) {
        put(r.ten_doanh_nghiep, smeId);
        put(r.ten_doanh_nghiep?.replace(LEGAL_FORM, ''), smeId);
        put(r.ma_so_thue_gia_lap, '[MST]');
      }
    }
    for (const r of all('SELECT so_tai_khoan_gia_lap FROM bank_accounts WHERE sme_id = ?')) put(r.so_tai_khoan_gia_lap, '[STK]');
    // Master tables first, so a name keeps the code of its own customer or supplier id.
    for (const r of all('SELECT customer_id, ten FROM customers WHERE sme_id = ?')) put(r.ten, code('KH', r.customer_id!));
    for (const r of all('SELECT supplier_id, ten FROM suppliers WHERE sme_id = ?')) put(r.ten, code('NCC', r.supplier_id!));
    for (const r of all('SELECT customer_id, ten_khach_hang FROM accounts_receivable WHERE sme_id = ?')) put(r.ten_khach_hang, code('KH', r.customer_id!));
    for (const r of all('SELECT supplier_id, ten_nha_cung_cap FROM accounts_payable WHERE sme_id = ?')) put(r.ten_nha_cung_cap, code('NCC', r.supplier_id!));
    let other = 0;
    for (const r of all('SELECT DISTINCT ten_khach_hang AS ten FROM sales_orders WHERE sme_id = ?')) if (r.ten && !(r.ten in dict)) put(r.ten, `KH-X${++other}`);
    for (const r of all(`SELECT DISTINCT doi_tac FROM bank_transactions WHERE sme_id = ? AND loai IN ('thu_khach_hang', 'chi_nha_cung_cap')`))
      if (r.doi_tac && !(r.doi_tac in dict)) put(r.doi_tac, `DT-${++other}`);
  } finally {
    db.close();
  }
  return dict;
}
