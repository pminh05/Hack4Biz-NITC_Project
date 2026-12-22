// Business-Case.xlsx: the input rows, and results as live formulas (adoption, discounting, NPV, payback) so the
// team can try numbers in Excel or Google Sheets [ASM §8.2, §AppB]. Cached results are written too, so a viewer
// that does not recalculate still shows them.
import ExcelJS from 'exceljs';
import { type BusinessCase, KINDS, SCENARIO_VI, SCENARIOS } from './business-case.ts';
import { BLANK } from './text.ts';
import { BRAND, FONT, HEADER_FILL, MARK } from './theme.ts';

const IN = 'Đầu vào';
const LAST = 500; // input rows the formulas cover, so new rows count without editing them
const MONEY = '#,##0.0;[Red]-#,##0.0';
const solid = (argb: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const INPUT = solid('FFFBF0D6'); // cells meant to be edited here
const BLANK_FILL = solid(`FF${MARK}`);
const isBlank = (s = '') => new RegExp(BLANK.source).test(s) || !s.trim();
const col = (i: number) => String.fromCharCode(65 + i); // 0 → A

export async function businessCaseXlsx(bc: BusinessCase): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.calcProperties.fullCalcOnLoad = true;
  const head = (row: ExcelJS.Row) => {
    row.font = { bold: true, color: { argb: `FF${BRAND}` } };
    row.eachCell((c) => (c.fill = solid(`FF${HEADER_FILL}`)));
  };
  const f = (formula: string, result: number | string | null) => ({ formula, result: result ?? undefined }) as ExcelJS.CellFormulaValue;

  // Sheet 1: one row per item; Loại in its canonical spelling, which SUMIF matches.
  const input = wb.addWorksheet(IN, { views: [{ state: 'frozen', ySplit: 1 }] });
  head(input.addRow(bc.header.length >= 5 ? bc.header : ['Khoản', 'Loại', 'Thấp', 'Cơ sở', 'Cao']));
  for (const r of bc.rows) {
    const extra = r.cells.slice(5).map((c) => c.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
    const row = input.addRow([r.item, r.kind, ...SCENARIOS.map((s) => r.values[s]), ...extra]);
    SCENARIOS.forEach((_, i) => {
      const cell = row.getCell(3 + i);
      cell.numFmt = MONEY;
      cell.fill = isBlank(r.cells[2 + i]) ? BLANK_FILL : INPUT;
    });
    extra.forEach((v, i) => {
      const cell = row.getCell(6 + i);
      cell.alignment = { wrapText: true, vertical: 'top' };
      if (new RegExp(BLANK.source).test(v)) cell.fill = BLANK_FILL;
    });
  }
  input.columns.forEach((c, i) => (c.width = i === 0 ? 44 : i === 1 ? 14 : i < 5 ? 12 : 48));
  for (let r = 2; r <= bc.rows.length + 50; r++) input.getCell(`B${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`"${KINDS.join(',')}"`] };
  const sumif = (kind: string, s: number) => `SUMIF('${IN}'!$B$2:$B$${LAST},"${kind}",'${IN}'!${col(2 + s)}$2:${col(2 + s)}$${LAST})`;

  // Sheet 2: settings, then per scenario a block by year (B = year 0, C.. = years 1..n), then the summary.
  const out = wb.addWorksheet('Kết quả');
  const n = bc.years;
  const last = col(1 + n);
  out.getRow(1).values = ['Business case', `Đơn vị: ${bc.unit}`];
  out.getRow(1).font = { bold: true, size: 13 };
  out.getRow(2).values = ['Số năm sau triển khai', n, 'đổi trong BUSINESS_CASE.md rồi chạy lại pnpm output'];
  out.getRow(3).values = ['Tỷ lệ chiết khấu mỗi năm', bc.rate];
  out.getCell('B3').numFmt = '0.0%';
  out.getCell('B3').fill = INPUT;
  out.getRow(4).values = ['Giờ hiệu quả của một FTE mỗi năm', bc.hoursPerFte];
  out.getCell('B4').fill = INPUT;
  out.getRow(6).values = ['Năm', ...Array.from({ length: n + 1 }, (_, t) => t)];
  head(out.getRow(6));
  out.getRow(7).values = ['Tỷ lệ áp dụng', null, ...bc.adoption];
  for (let t = 1; t <= n; t++) Object.assign(out.getCell(7, 2 + t), { numFmt: '0%', fill: INPUT });

  const at = (k: number) => 9 + k * 7; // first row of scenario k's block
  SCENARIOS.forEach((s, k) => {
    const r0 = at(k);
    const y = bc.results[s].years;
    out.getRow(r0).values = [`Kịch bản ${SCENARIO_VI[s]}`];
    head(out.getRow(r0));
    out.getRow(r0 + 1).values = ['CapEx', f(sumif('CapEx', k), bc.results[s].capex)];
    out.getRow(r0 + 2).values = ['OpEx'];
    out.getRow(r0 + 3).values = ['Lợi ích'];
    out.getRow(r0 + 4).values = ['Dòng tiền ròng', f(`-B${r0 + 1}`, y.net[0]!)];
    out.getRow(r0 + 5).values = ['Lũy kế', f(`B${r0 + 4}`, y.cum[0]!)];
    for (let t = 1; t <= n; t++) {
      const c = col(1 + t);
      out.getCell(`${c}${r0 + 2}`).value = f(`${sumif('OpEx', k)}*${c}$7+${sumif('OpEx cố định', k)}`, y.opex[t]!);
      out.getCell(`${c}${r0 + 3}`).value = f(`${sumif('Lợi ích', k)}*${c}$7`, y.benefit[t]!);
      out.getCell(`${c}${r0 + 4}`).value = f(`${c}${r0 + 3}-${c}${r0 + 2}`, y.net[t]!);
      out.getCell(`${c}${r0 + 5}`).value = f(`${col(t)}${r0 + 5}+${c}${r0 + 4}`, y.cum[t]!);
    }
    for (let i = 1; i <= 5; i++) for (let t = 0; t <= n; t++) out.getCell(r0 + i, 2 + t).numFmt = MONEY;
  });

  const S = at(SCENARIOS.length);
  out.getRow(S).values = ['Chỉ số', ...SCENARIOS.map((s) => SCENARIO_VI[s])];
  head(out.getRow(S));
  const labels = [`CapEx (năm 0)`, `OpEx, cộng ${n} năm`, `Lợi ích, cộng ${n} năm`, 'Tổng chi phí (CapEx + OpEx)', 'Lợi ích ròng', 'NPV', 'ROI', 'Hoàn vốn (tháng)'];
  labels.forEach((l, i) => (out.getCell(S + 1 + i, 1).value = l));
  SCENARIOS.forEach((s, k) => {
    const r0 = at(k);
    const c = col(1 + k);
    const res = bc.results[s];
    // Payback: first year whose cumulative turns ≥ 0, interpolated inside that year.
    let payback = '"không hoàn vốn"';
    for (let t = n; t >= 1; t--) payback = `IF(${col(1 + t)}${r0 + 5}>=0,${12 * (t - 1)}+12*-${col(t)}${r0 + 5}/${col(1 + t)}${r0 + 4},${payback})`;
    const cells: [string, number | string | null, string][] = [
      [`B${r0 + 1}`, res.capex, MONEY],
      [`SUM(C${r0 + 2}:${last}${r0 + 2})`, res.opex, MONEY],
      [`SUM(C${r0 + 3}:${last}${r0 + 3})`, res.benefit, MONEY],
      [`${c}${S + 1}+${c}${S + 2}`, res.total, MONEY],
      [`${c}${S + 3}-${c}${S + 4}`, res.net, MONEY],
      [`B${r0 + 4}+NPV($B$3,C${r0 + 4}:${last}${r0 + 4})`, res.npv, MONEY],
      [`IF(${c}${S + 4}=0,"—",${c}${S + 5}/${c}${S + 4})`, res.roi ?? '—', '0.0%'],
      [`IF(B${r0 + 5}>=0,0,${payback})`, res.payback ?? 'không hoàn vốn', '#,##0.0'],
    ];
    cells.forEach(([formula, result, numFmt], i) => Object.assign(out.getCell(S + 1 + i, 2 + k), { value: f(formula, result), numFmt }));
  });
  out.columns.forEach((c, i) => (c.width = i === 0 ? 40 : 15));
  for (const ws of [input, out]) {
    ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
    ws.eachRow((r) => r.eachCell((c) => (c.font = { ...c.font, name: FONT })));
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
