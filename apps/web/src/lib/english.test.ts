import { inLang, type TracedNumber } from '@biz/contracts';
import { expect, test } from 'vitest';
import { axisMoney, cashRows, weekTicks } from '../parts/charts/cashModel.ts';
import { byBank, docName } from '../screens/customer/fileView.ts';
import { providerOf } from '../screens/customer/planView.ts';
import { bizOf, lowerFirst, plainNL, plainNum, plainTrace, plainWho } from './plain.ts';

// The English branches of the customer helpers. The engine writes English already, so they only shorten full
// amounts, read the masks as letters and name dataset values; they never rewrite a phrase. The suites around
// run in Vietnamese (vitest.config.ts), so each check here runs in English with inLang.

test('amounts in full read short, masks read as letters, phrases stay as written', () =>
  inLang('en', () => {
    expect(plainNum('Chase 2 overdue invoices of customer KH-01, VND 1,234,567,890 in all')).toBe('Chase 2 overdue invoices of customer A, VND 1.23B in all');
    expect(plainNum('Customer KH-02 pays late; NCC-03 is due −VND 45,000')).toBe('Customer B pays late; supplier C is due −VND 45K');
    expect(plainNL('Chase the buffer with KH-01', 'you')).toBe('Chase the buffer with customer A');
    expect(plainWho('You submit; Bizziz drafts it', 'you', 'You')).toBe('You submit; Bizziz drafts it');
  }));

test('"Where does this number come from?": the formula symbols in words, the case id dropped', () =>
  inLang('en', () => {
    const n: TracedNumber = { value: 1, display: 'VND 1M', formula: 'max(0, buffer − min B(k)); cash buffer from B(0)', source: { table: 'params', column: 'x', rows: 'SME0009' } };
    const t = plainTrace(n, "the business's file");
    expect(t.formula).toBe('max(0, cash buffer − lowest week-end balance); cash buffer from opening balance');
    expect(t.source.rows).toBe("the business's file");
  }));

test('dataset names, the business header and the first letter inside a sentence', () =>
  inLang('en', () => {
    expect(bizOf({ nganh: 'Dịch vụ B2B', loai_hinh: 'CP', tinh_thanh: 'Hà Nội' })).toEqual({ industry: 'B2B services', where: 'Joint-stock company · Hanoi' });
    expect(docName({ name: 'Đăng ký kinh doanh', src: 'credit_file_items (dk_kd)' })).toBe('Business registration certificate');
    expect(docName({ name: 'Proof of collateral', src: 'own list' })).toBe('Proof of collateral');
    expect(providerOf({ provider: 'NhanhVon (tổ chức giả lập)' })).toBe('NhanhVon (simulated lender)');
    expect(lowerFirst('Business registration certificate')).toBe('business registration certificate');
    expect(lowerFirst('CIC credit check authorisation')).toBe('CIC credit check authorisation');
    expect(byBank('You sign; the bank runs the CIC check itself')).toBe(true);
    expect(byBank('You submit')).toBe(false);
  }));

test('the chart axis: compact amounts and month names', () =>
  inLang('en', () => {
    expect([axisMoney(-4e9), axisMoney(2.5e9), axisMoney(500e6), axisMoney(45e3)]).toEqual(['−4B', '2.5B', '500M', '45K']);
    const weeks = Array.from({ length: 26 }, (_, i) => {
      const start = new Date(Date.UTC(2026, 11, 3 + 7 * i)).toISOString().slice(0, 10);
      return { k: i + 1, start, end: start, thu: 0, chi: 0, b: 0 };
    });
    const t = weekTicks(cashRows(weeks, 0));
    expect(t.ticks.slice(0, 2).map(t.label)).toEqual(['Dec', 'Jan']);
  }));

test('Vietnamese stays as it was', () =>
  inLang('vi', () => {
    expect(plainNum('KH-01 nợ 1.234.567.890 ₫')).toBe('khách hàng A nợ 1,23 tỷ');
    expect(lowerFirst('CIC')).toBe('cIC');
    expect(axisMoney(2.5e9)).toBe('2,5 tỷ');
  }));
