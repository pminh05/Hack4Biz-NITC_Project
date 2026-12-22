// BUSINESS_CASE.md → CapEx, OpEx, benefit, NPV, ROI and payback for low / base / high [ASM §8.2], with the
// Appendix B model [ASM §AppB]: CapEx at year 0; OpEx and benefit rows are per year at full adoption, year t
// uses value × adoption_t; fixed OpEx (hosting, upkeep) is paid in full every year, whatever the adoption;
// discounted at `discount_rate`.
import { keyValues, tables } from './blocks.ts';

export const SCENARIOS = ['low', 'base', 'high'] as const;
export type Scenario = (typeof SCENARIOS)[number];
export const SCENARIO_VI: Record<Scenario, string> = { low: 'Thấp', base: 'Cơ sở', high: 'Cao' };
export const KINDS = ['CapEx', 'OpEx', 'OpEx cố định', 'Lợi ích'] as const;
export type Kind = (typeof KINDS)[number];

export type Settings = { years: number; rate: number; hoursPerFte: number; adoption: number[]; unit: string };
export type BcRow = { item: string; kind: Kind; values: Record<Scenario, number>; cells: string[]; line: number };
/** Per-year arrays are indexed by year 0..n (year 0: CapEx only). */
export type Result = {
  capex: number;
  opex: number;
  benefit: number;
  total: number;
  net: number;
  npv: number;
  roi: number | null;
  payback: number | null;
  years: { opex: number[]; benefit: number[]; net: number[]; cum: number[] };
};
export type BusinessCase = Settings & { header: string[]; rows: BcRow[]; results: Record<Scenario, Result>; warnings: { line: number; msg: string }[] };

/** Vietnamese or plain number: `1.200` → 1200, `1,5` → 1.5, `1.200,5` → 1200.5, `0.25` → 0.25. Null when not a number. */
export function parseNumber(raw: string): number | null {
  let s = raw.replace(/[\s*_]/g, '').replace(/^−/, '-');
  if (!/^-?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** `12%`, `12` or `0.12` → 0.12. */
export function parsePercent(raw: string): number | null {
  const n = parseNumber(raw.replace('%', ''));
  if (n === null) return null;
  return raw.includes('%') || n > 1 ? n / 100 : n;
}

/** `20%, 50%, 80%` → one rate per year; fewer values than years repeat the last. */
export function adoptionByYear(raw: string, years: number): number[] | null {
  const parts = (raw.match(/-?\d+(?:[.,]\d+)?\s*%?/g) ?? []).map(parsePercent);
  if (!parts.length || parts.some((p) => p === null)) return null;
  return Array.from({ length: years }, (_, i) => (parts[Math.min(i, parts.length - 1)] as number));
}

const kindOf = (s: string): Kind | null => KINDS.find((k) => k.toLowerCase() === s.trim().toLowerCase().normalize('NFC')) ?? null;

/** One scenario. `capex` once at year 0; `opex`, `benefit` per year at full adoption; `fixed` OpEx in full each year. */
export function compute(capex: number, opex: number, benefit: number, s: Pick<Settings, 'rate' | 'adoption'>, fixed = 0): Result {
  const y = { opex: [0], benefit: [0], net: [-capex], cum: [-capex] };
  let payback: number | null = capex <= 0 ? 0 : null;
  s.adoption.forEach((a, i) => {
    const t = i + 1;
    y.opex.push(opex * a + fixed);
    y.benefit.push(benefit * a);
    y.net.push(y.benefit[t]! - y.opex[t]!);
    y.cum.push(y.cum[t - 1]! + y.net[t]!);
    if (payback === null && y.cum[t]! >= 0) payback = 12 * (t - 1) + (12 * -y.cum[t - 1]!) / y.net[t]!;
  });
  const sum = (a: number[]) => a.reduce((x, v) => x + v, 0);
  const total = capex + sum(y.opex);
  const net = sum(y.benefit) - total;
  const npv = y.net.reduce((acc, v, t) => acc + v / (1 + s.rate) ** t, 0);
  return { capex, opex: sum(y.opex), benefit: sum(y.benefit), total, net, npv, roi: total === 0 ? null : net / total, payback, years: y };
}

export function parseBusinessCase(md: string): BusinessCase {
  const warnings: { line: number; msg: string }[] = [];
  const kv = keyValues(md);
  const setting = <V>(key: string, parse: (s: string) => V | null, fallback: V, what: string): V => {
    const e = kv.get(key);
    const v = e ? parse(e.value) : null;
    if (v === null) warnings.push({ line: e?.line ?? 0, msg: `\`${key}\` (${what}) chưa có hoặc không đọc được: dùng ${String(fallback)}` });
    return v ?? fallback;
  };
  const years = Math.round(setting('years', (s) => ((parseNumber(s) ?? 0) > 0 ? parseNumber(s) : null), 3, 'số năm'));
  const rate = setting('discount_rate', parsePercent, 0.12, 'tỷ lệ chiết khấu');
  const hoursPerFte = setting('hours_per_fte', parseNumber, 1760, 'giờ hiệu quả của một FTE mỗi năm');
  const adoption = setting('adoption', (s) => adoptionByYear(s, years), adoptionByYear('20%, 50%, 80%', years)!, 'tỷ lệ áp dụng theo năm');
  const unit = kv.get('unit')?.value.trim() || 'triệu đồng';

  const table = tables(md).find((t) => /^khoản$/i.test(t.header[0] ?? '') && /^loại$/i.test(t.header[1] ?? ''));
  if (!table) warnings.push({ line: 0, msg: 'không thấy bảng | Khoản | Loại | Thấp | Cơ sở | Cao |' });
  const rows: BcRow[] = [];
  for (const r of table?.rows ?? []) {
    const kind = kindOf(r.cells[1] ?? '');
    if (!kind) {
      warnings.push({ line: r.line, msg: `"${r.cells[1]}" không phải CapEx, OpEx, OpEx cố định hay Lợi ích: bỏ qua dòng "${r.cells[0]}"` });
      continue;
    }
    const values = {} as Record<Scenario, number>;
    const missing: string[] = [];
    SCENARIOS.forEach((s, i) => {
      const n = parseNumber(r.cells[2 + i] ?? '');
      if (n === null) missing.push(SCENARIO_VI[s]);
      values[s] = n ?? 0;
    });
    if (missing.length) warnings.push({ line: r.line, msg: `"${r.cells[0]}": cột ${missing.join(', ')} chưa là số, tính là 0` });
    rows.push({ item: r.cells[0] ?? '', kind, values, cells: r.cells, line: r.line });
  }
  const sum = (k: Kind, s: Scenario) => rows.filter((r) => r.kind === k).reduce((a, r) => a + r.values[s], 0);
  const settings = { years, rate, hoursPerFte, adoption, unit };
  const results = Object.fromEntries(SCENARIOS.map((s) => [s, compute(sum('CapEx', s), sum('OpEx', s), sum('Lợi ích', s), settings, sum('OpEx cố định', s))])) as Record<Scenario, Result>;
  return { ...settings, header: table?.header ?? [], rows, results, warnings };
}

const num = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
export const fmt = (n: number) => num.format(Math.abs(n) < 0.05 ? 0 : n);
export const pct = (r: number) => `${fmt(r * 100)}%`;
export const fmtRoi = (r: number | null) => (r === null ? '—' : pct(r));
export const fmtPayback = (m: number | null) => (m === null ? 'không hoàn vốn' : `${fmt(m)} tháng`);

/** `bc.<capex|opex|benefit|total|net|npv|roi|payback>.<low|base|high>` and the settings. Money has no unit. */
export function bcVars(bc: BusinessCase): Record<string, string> {
  const v: Record<string, string> = {
    'bc.years': fmt(bc.years),
    'bc.discount_rate': pct(bc.rate),
    'bc.hours_per_fte': fmt(bc.hoursPerFte),
    'bc.adoption': bc.adoption.map(pct).join(', '),
    'bc.unit': bc.unit,
  };
  SCENARIOS.forEach((s, i) => {
    const r = bc.results[s];
    // An input still blank in this scenario counts as 0 in the sums: the figures would mislead, so they stay a blank.
    const open = !bc.rows.length || bc.rows.some((row) => parseNumber(row.cells[2 + i] ?? '') === null);
    const show = (f: string) => (open ? `[ĐIỀN: business case, kịch bản ${SCENARIO_VI[s].toLowerCase()}]` : f);
    for (const k of ['capex', 'opex', 'benefit', 'total', 'net', 'npv'] as const) v[`bc.${k}.${s}`] = show(fmt(r[k]));
    v[`bc.roi.${s}`] = show(fmtRoi(r.roi));
    v[`bc.payback.${s}`] = show(fmtPayback(r.payback));
  });
  return v;
}

/** What `<!-- auto:business-case -->` holds: the results, then net cash flow by year. */
export function resultsTable(bc: BusinessCase): string {
  const y = fmt(bc.years);
  const row = (label: string, f: (r: Result) => string) => `| ${label} | ${SCENARIOS.map((s) => f(bc.results[s])).join(' | ')} |`;
  const yearCols = Array.from({ length: bc.years + 1 }, (_, t) => `Năm ${t}`);
  return [
    `Đơn vị: ${bc.unit}. ${y} năm sau triển khai, chiết khấu ${pct(bc.rate)}/năm, tỷ lệ áp dụng ${bc.adoption.map(pct).join(', ')} theo năm.`,
    '',
    `| Chỉ số | ${SCENARIOS.map((s) => SCENARIO_VI[s]).join(' | ')} |`,
    '| --- | ---: | ---: | ---: |',
    row('CapEx (năm 0)', (r) => fmt(r.capex)),
    row(`OpEx, cộng ${y} năm`, (r) => fmt(r.opex)),
    row(`Lợi ích, cộng ${y} năm`, (r) => fmt(r.benefit)),
    row('Tổng chi phí (CapEx + OpEx)', (r) => fmt(r.total)),
    row('Lợi ích ròng (Lợi ích − Tổng chi phí)', (r) => fmt(r.net)),
    row(`NPV (chiết khấu ${pct(bc.rate)})`, (r) => fmt(r.npv)),
    row('ROI (Lợi ích ròng / Tổng chi phí)', (r) => fmtRoi(r.roi)),
    row('Thời gian hoàn vốn', (r) => fmtPayback(r.payback)),
    '',
    `| Dòng tiền ròng | ${yearCols.join(' | ')} |`,
    `| --- | ${yearCols.map(() => '---:').join(' | ')} |`,
    `| Tỷ lệ áp dụng | — | ${bc.adoption.map(pct).join(' | ')} |`,
    ...SCENARIOS.map((s) => `| ${SCENARIO_VI[s]} | ${bc.results[s].years.net.map(fmt).join(' | ')} |`),
  ].join('\n');
}
