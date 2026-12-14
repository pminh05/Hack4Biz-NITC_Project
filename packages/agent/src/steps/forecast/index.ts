// Step 3. Forecast: B(k) for 26 weeks, the factual deficit apart from the buffer, the need and the critical date.
// [ASM §6.2-Forecast] [ASM §AppA-RefCash]
import type { Atom, CaseData, CaseRow, Forecast, Params, TracedNumber, WeeklyRow } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { dm, dmy, short, vnd } from '../format.ts';
import { traced, type From } from '../traced.ts';
import { num, ownRows } from '../values.ts';

export type CashTraced = Record<'b0' | 'minB' | 'deficit' | 'buffer' | 'need' | 'firstNeg' | 'critical', TracedNumber>;
export type CashFlow = Forecast & { traced: CashTraced };

// [ASM §AppA-RefCash] B(0) = tien_kha_dung_vnd; B(k) = B(k-1) + thu(k) - chi(k)
export function forecast(c: CaseRow, rows: readonly WeeklyRow[], P: Params): CashFlow {
  const b0 = num(c.tien_kha_dung_vnd);
  let b = b0;
  const weeks = rows
    .slice()
    .sort((x, y) => Number(x.tuan) - Number(y.tuan))
    .map((r) => {
      const thu = num(r.thu_ky_vong_vnd), chi = num(r.chi_ky_vong_vnd);
      b = b + thu - chi;
      return { k: Number(r.tuan), start: r.ngay_bat_dau, end: r.ngay_ket_thuc, thu, chi, b, fileB: num(r.so_du_cuoi_vnd) };
    });
  let minB = Infinity, minWeek: number | null = null, firstNeg: number | null = null, lastNeg: number | null = null;
  let negWeeks = 0;
  for (const w of weeks) {
    if (w.b < minB) { minB = w.b; minWeek = w.k; }
    if (w.b < 0) { negWeeks++; lastNeg = w.k; if (firstNeg == null) firstNeg = w.k; }
  }
  if (!weeks.length) minB = b0;
  const opex = num(c.chi_phi_van_hanh_thang_vnd);
  const buffer = Math.round(Math.max((P.bufferDays / 30) * opex, P.bufferMin) / 1000) * 1000;
  const deficit = minB < 0 ? -minB : 0; // [ASM §6.2-Forecast] factual deficit, shown apart from buffer
  const need = minB < 0 ? Math.ceil((deficit + buffer) / 1e6) * 1e6 : 0;
  const thinWeeks = weeks.filter((w) => w.b >= 0 && w.b < buffer).map((w) => w.k);
  const status = minB < 0 ? 'deficit' : thinWeeks.length ? 'thin' : 'ok';
  let critical = c.ngay_chi_trong_yeu || '';
  let criticalSrc = 'working_capital_cases.ngay_chi_trong_yeu';
  let criticalAssumed = false;
  if (!critical && firstNeg != null) {
    critical = weeks[firstNeg - 1]!.start;
    criticalSrc = 'ASSUMPTION: ngày đầu tuần âm đầu tiên (T' + firstNeg + ')';
    criticalAssumed = true;
  }
  let recoverWeek: number | null = null;
  if (minWeek != null) for (const w of weeks) if (w.k > minWeek && w.b >= buffer) { recoverWeek = w.k; break; }
  const returnsPositive = firstNeg == null || (lastNeg != null && lastNeg < weeks.length);
  const fileMatch = weeks.every((w) => w.fileB === 0 || w.fileB === w.b);
  const cf = {
    b0, weeks, minB, minWeek, firstNeg, lastNeg, negWeeks, opex, buffer, deficit, need, thinWeeks, status,
    critical, criticalSrc, criticalAssumed, recoverWeek, returnsPositive, fileMatch,
  } satisfies Forecast;
  return { ...cf, traced: cashTraced(c, cf, P) };
}

// [ASM §6.4-P5] source and formula of each figure, as the prototype's trace sheet shows them.
function cashTraced(c: CaseRow, cf: Forecast, P: Params): CashTraced {
  const id = c.sme_id;
  const range = (k: number | null) => {
    const w = k ? cf.weeks[k - 1] : undefined;
    return w ? dm(w.start) + '–' + dm(w.end) : '—';
  };
  const weekly: From = { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: id + ', tuần 1–' + cf.weeks.length };
  const caseCol = (column: string): From => ({ table: 'working_capital_cases', column, rows: id });
  const lowest = 'min B(k) = ' + vnd(cf.minB) + ', tuần ' + range(cf.minWeek);
  return {
    b0: traced(cf.b0, short(cf.b0), caseCol('tien_kha_dung_vnd'), 'B(0) = tiền khả dụng ngày ' + dmy(c.ngay_danh_gia) + ' = ' + vnd(cf.b0)),
    minB: traced(cf.minB, short(cf.minB), weekly, 'Số dư cuối tuần thấp nhất: ' + lowest),
    deficit: traced(cf.deficit, cf.deficit ? '−' + short(cf.deficit) : 'Không', weekly,
      lowest + '; thâm hụt thực tế = −min B(k) khi âm, chưa cộng buffer'),
    buffer: traced(cf.buffer, short(cf.buffer), caseCol('chi_phi_van_hanh_thang_vnd'),
      'max(' + P.bufferDays + '/30 × chi phí vận hành tháng ' + vnd(cf.opex) + ', ' + short(P.bufferMin) + '), làm tròn nghìn (ĐỀ XUẤT)'),
    need: traced(cf.need, cf.need ? short(cf.need) : '0', weekly, cf.need
      ? '−min B(k) + buffer = ' + vnd(cf.deficit) + ' + ' + vnd(cf.buffer) + ', làm tròn lên triệu = ' + vnd(cf.need)
      : 'Không tuần nào âm: nhu cầu vốn = 0, không đề xuất vay chỉ để lấp buffer'),
    firstNeg: traced(cf.firstNeg, cf.firstNeg ? 'Tuần ' + range(cf.firstNeg) : 'Không', { ...weekly, column: 'ngay_bat_dau' },
      'Tuần nhỏ nhất có B(k) < 0'),
    critical: traced(cf.critical || null, cf.critical ? dmy(cf.critical) : 'Không có',
      cf.criticalAssumed ? { table: 'weekly_cashflow_forecast', column: 'ngay_bat_dau', rows: id + ', tuần ' + cf.firstNeg } : caseCol('ngay_chi_trong_yeu'),
      cf.criticalAssumed ? 'Dữ liệu trống: lấy ngày đầu tuần âm đầu tiên (ASSUMPTION)'
        : cf.critical ? 'Lấy trực tiếp; chủ tự xoay thêm ' + num(c.so_ngay_co_the_tu_xoay) + ' ngày' : 'Dữ liệu trống, không tuần nào âm'),
  };
}

/** Steps up to 3 for one case, so this block runs on its own. */
export function forecastCase(data: CaseData, P: Params) {
  const c = data.case;
  return { c, P, cf: forecast(c, ownRows(c, data.weekly), P) };
}

export const atom: Atom<CashFlow> = {
  name: 'forecast',
  run: ({ data, params }) => forecastCase(data, resolveParams(params)).cf,
};
