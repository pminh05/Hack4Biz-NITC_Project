// Step 3. Forecast: B(k) for 26 weeks, the factual deficit apart from the buffer, the need and the critical date.
// [ASM §6.2-Forecast] [ASM §AppA-RefCash]
import { byLang, lang, type Atom, type CaseData, type CaseRow, type Forecast, type Params, type TracedNumber, type WeeklyRow } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { dm, dmy, short, vnd } from '../format.ts';
import { traced, type From } from '../traced.ts';
import { num, ownRows } from '../values.ts';

export type CashTraced = Record<'b0' | 'minB' | 'deficit' | 'buffer' | 'need' | 'firstNeg' | 'critical', TracedNumber>;
export type CashFlow = Forecast & { traced: CashTraced };

const T = byLang({
  en: {
    assumed: (k: number) => 'Assumption: first day of the first week below zero (T' + k + ')',
    weeks: (id: string, n: number) => `${id}, weeks 1–${n}`,
    week: (id: string, k: number | null) => `${id}, week ${k}`,
    lowest: (v: string, range: string) => `min B(k) = ${v}, week of ${range}`,
    b0: (date: string, v: string) => `B(0) = available cash on ${date} = ${v}`,
    minB: (lowest: string) => `Lowest end-of-week balance: ${lowest}`,
    none: 'None',
    deficit: (lowest: string) => `${lowest}; real shortfall = −min B(k) when below zero, before the cash buffer`,
    buffer: (days: number, opex: string, min: string) => `max(${days}/30 × monthly operating costs ${opex}, ${min}), rounded to the thousand`,
    need: (deficit: string, buffer: string, need: string) => `−min B(k) + cash buffer = ${deficit} + ${buffer}, rounded up to the million = ${need}`,
    noNeed: 'No week below zero: funding need = 0; the cash buffer is counted apart',
    firstNeg: (range: string) => `Week of ${range}`,
    firstNegHow: 'First week with B(k) < 0',
    critAssumed: 'No major payment date in the data: first day of the first week below zero (assumption)',
    critTaken: (n: number) => `Taken directly; the owner can cover ${n} more ${n === 1 ? 'day' : 'days'} on their own`,
    critNone: 'No date in the data, and no week below zero',
  },
  vi: {
    assumed: (k: number) => 'ASSUMPTION: ngày đầu tuần âm đầu tiên (T' + k + ')',
    weeks: (id: string, n: number) => id + ', tuần 1–' + n,
    week: (id: string, k: number | null) => id + ', tuần ' + k,
    lowest: (v: string, range: string) => 'min B(k) = ' + v + ', tuần ' + range,
    b0: (date: string, v: string) => 'B(0) = tiền khả dụng ngày ' + date + ' = ' + v,
    minB: (lowest: string) => 'Số dư cuối tuần thấp nhất: ' + lowest,
    none: 'Không',
    deficit: (lowest: string) => lowest + '; thâm hụt thực tế = −min B(k) khi âm, chưa cộng buffer',
    buffer: (days: number, opex: string, min: string) => 'max(' + days + '/30 × chi phí vận hành tháng ' + opex + ', ' + min + '), làm tròn nghìn (ĐỀ XUẤT)',
    need: (deficit: string, buffer: string, need: string) => '−min B(k) + buffer = ' + deficit + ' + ' + buffer + ', làm tròn lên triệu = ' + need,
    noNeed: 'Không tuần nào âm: nhu cầu vốn = 0, không đề xuất vay chỉ để lấp buffer',
    firstNeg: (range: string) => 'Tuần ' + range,
    firstNegHow: 'Tuần nhỏ nhất có B(k) < 0',
    critAssumed: 'Dữ liệu trống: lấy ngày đầu tuần âm đầu tiên (ASSUMPTION)',
    critTaken: (n: number) => 'Lấy trực tiếp; chủ tự xoay thêm ' + n + ' ngày',
    critNone: 'Dữ liệu trống, không tuần nào âm',
  },
});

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
    criticalSrc = T().assumed(firstNeg);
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
  const id = c.sme_id, t = T();
  const range = (k: number | null) => {
    const w = k ? cf.weeks[k - 1] : undefined;
    return w ? dm(w.start) + '–' + dm(w.end) : '—';
  };
  const weekly: From = { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: t.weeks(id, cf.weeks.length) };
  const caseCol = (column: string): From => ({ table: 'working_capital_cases', column, rows: id });
  const lowest = t.lowest(vnd(cf.minB), range(cf.minWeek));
  return {
    b0: traced(cf.b0, short(cf.b0), caseCol('tien_kha_dung_vnd'), t.b0(dmy(c.ngay_danh_gia), vnd(cf.b0))),
    minB: traced(cf.minB, short(cf.minB), weekly, t.minB(lowest)),
    deficit: traced(cf.deficit, cf.deficit ? '−' + short(cf.deficit) : t.none, weekly, t.deficit(lowest)),
    buffer: traced(cf.buffer, short(cf.buffer), caseCol('chi_phi_van_hanh_thang_vnd'),
      t.buffer(P.bufferDays, vnd(cf.opex), short(P.bufferMin))),
    need: traced(cf.need, cf.need ? short(cf.need) : '0', weekly, cf.need ? t.need(vnd(cf.deficit), vnd(cf.buffer), vnd(cf.need)) : t.noNeed),
    firstNeg: traced(cf.firstNeg, cf.firstNeg ? t.firstNeg(range(cf.firstNeg)) : t.none, { ...weekly, column: 'ngay_bat_dau' }, t.firstNegHow),
    critical: traced(cf.critical || null, cf.critical ? dmy(cf.critical) : lang() === 'en' ? 'None' : 'Không có',
      cf.criticalAssumed ? { table: 'weekly_cashflow_forecast', column: 'ngay_bat_dau', rows: t.week(id, cf.firstNeg) } : caseCol('ngay_chi_trong_yeu'),
      cf.criticalAssumed ? t.critAssumed : cf.critical ? t.critTaken(num(c.so_ngay_co_the_tu_xoay)) : t.critNone),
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
