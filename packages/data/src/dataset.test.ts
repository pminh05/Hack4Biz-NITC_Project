import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { CaseNotFoundError, datasetPath, listCases, loadCase, repoRoot } from './index.ts';

type Rows = Record<string, string>[];
const ref = JSON.parse(readFileSync(join(repoRoot(), 'ref/prototype/all_cases.json'), 'utf8')) as { cases: Rows; products: Rows };
const SAMPLES = ['SME0009', 'SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301'];
const perCase = ['weekly', 'ar', 'ap', 'orders', 'docs', 'monthly'] as const;

describe('loadCase', () => {
  it('returns the SME0009 case row exactly as in all_cases.json, column by column', () => {
    const got: Record<string, string> = loadCase('SME0009').case;
    const want = ref.cases.find((c) => c.sme_id === 'SME0009')!;
    expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort());
    for (const col of Object.keys(want)) expect(got[col], col).toBe(want[col]);
  });

  it.each(SAMPLES)('%s case row equals its all_cases.json row', (id) => {
    expect(loadCase(id).case).toEqual(ref.cases.find((c) => c.sme_id === id));
  });

  it('returns 26 weekly rows in week order', () => {
    const weeks = loadCase('SME0009').weekly.map((w) => Number(w.tuan));
    expect(weeks).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
  });

  it('returns the 25 financing products exactly as in all_cases.json', () => {
    expect(loadCase('SME0009').products).toEqual(ref.products);
  });

  it('fails clearly for an unknown id', () => {
    expect(() => loadCase('SME9999')).toThrow(CaseNotFoundError);
    expect(() => loadCase('SME9999')).toThrow('Unknown case "SME9999"');
  });

  // [ASM §Crit-Penalty] data of one case only.
  it.each(SAMPLES)('%s holds rows of that case only', (id) => {
    const data = loadCase(id);
    for (const table of perCase) for (const row of data[table]) expect(row.sme_id, table).toBe(id);
  });

  // [ASM §6.4-P4] names and tax ids never leave the data layer; codes stand in for them.
  it('drops company, customer and supplier names and the tax id', () => {
    const db = new DatabaseSync(datasetPath(), { readOnly: true });
    const id = 'SME1136';
    const secrets = [
      ...db.prepare('SELECT ten_doanh_nghiep v FROM working_capital_cases WHERE sme_id = ?').all(id),
      ...db.prepare('SELECT ma_so_thue_gia_lap v FROM working_capital_cases WHERE sme_id = ?').all(id),
      ...db.prepare('SELECT ten v FROM customers WHERE sme_id = ?').all(id),
      ...db.prepare('SELECT ten v FROM suppliers WHERE sme_id = ?').all(id),
    ].map((r) => String(r.v));
    db.close();
    const json = JSON.stringify(loadCase(id));
    expect(secrets.length).toBeGreaterThan(3);
    for (const s of secrets) expect(json).not.toContain(s);
    expect(json).not.toMatch(/ten_doanh_nghiep|ma_so_thue|ten_khach_hang|ten_nha_cung_cap/);
  });

  it('labels customers and suppliers with masked codes', () => {
    const data = loadCase('SME1136');
    expect(data.orders.map((o) => o.customer_code)).toEqual(['KH-01']);
    for (const r of data.ar) expect(r.customer_code).toMatch(/^KH-\d+$/);
    for (const r of data.ap) expect(r.supplier_code).toMatch(/^NCC-\d+$/);
  });
});

describe('listCases', () => {
  it('summarises all 1350 cases without figures', () => {
    const cases = listCases();
    expect(cases).toHaveLength(1350);
    expect(cases.find((c) => c.sme_id === 'SME0009')).toEqual({
      case_id: 'SME0009',
      sme_id: 'SME0009',
      loai_hinh: 'TNHH',
      ma_nganh: 'phan_phoi_fmcg',
      nganh: 'Phân phối hàng tiêu dùng',
      tinh_thanh: 'Đồng Nai',
      pham_vi_tu_van: 'thi_truong',
    });
  });
});
