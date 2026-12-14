import type { Evaluation, ProductEval } from '@biz/contracts';
import { cap, dmy, lower, pct, plain, short, sourceOf, weekRange } from './format.ts';

// [ASM §6.4-P5] Every figure the LLM may quote, already computed and formatted by code.
// The LLM sees id, label and display; checkNumbers allows only numbers found here [ASM §Crit-SD].

export type Fact = {
  id: string;
  label: string;
  value: number | string | null; // number, ISO date, enum, or null for a sentence of evidence
  display: string;
  source: string;
  formula: string;
};

export type HealthInput = Pick<Evaluation, 'cf' | 'an' | 'causes' | 'P'>;
export type DossierInput = HealthInput &
  Pick<Evaluation, 'type' | 'top' | 'feasible' | 'eligible' | 'gate' | 'vpb' | 'nonLoan' | 'docs' | 'conditional' | 'remaining'>;

const WEEKS = 'weekly_cashflow_forecast';
const CASES = 'working_capital_cases';
const f = (id: string, label: string, value: Fact['value'], display: string, source: string, formula = ''): Fact =>
  ({ id, label, value, display, source, formula });

/** Facts for steps 2–3: is cash short, when, how much, how long, why [ASM §2-Q1] [ASM §2-Q2]. */
export function healthFacts({ cf, an, causes, P }: HealthInput): Fact[] {
  const wk = (k: number | null) => (k ? cf.weeks[k - 1] : undefined);
  const week = (id: string, label: string, k: number | null) => {
    const w = wk(k);
    return w ? [f(id, label, w.start, weekRange(w), `${WEEKS}.ngay_bat_dau, ngay_ket_thuc`, 'Ngày đầu và ngày cuối của tuần đó')] : [];
  };
  const loop = 'Số dư mỗi tuần = số dư tuần trước + tiền thu − tiền chi';
  return [
    f('b0', 'Tiền có trong tài khoản hôm nay', cf.b0, short(cf.b0), `${CASES}.tien_kha_dung_vnd`, `Tiền khả dụng ngày ${dmy(P.evalDate)}`),
    f('horizon', 'Số tuần dự báo', 26, '26 tuần', WEEKS, loop),
    f('minB', 'Số dư thấp nhất trong 26 tuần', cf.minB, short(cf.minB), WEEKS, `${loop}; lấy tuần thấp nhất`),
    ...week('firstNeg', 'Tuần đầu tiên số dư âm', cf.firstNeg),
    ...week('minWeek', 'Tuần số dư thấp nhất', cf.minWeek),
    ...week('lastNeg', 'Tuần cuối cùng số dư âm', cf.lastNeg),
    f('negWeeks', 'Số tuần số dư âm', cf.negWeeks, `${cf.negWeeks} tuần`, WEEKS, 'Đếm các tuần có số dư dưới 0'),
    ...(cf.firstNeg
      ? [f('recovery', 'Số dư trở lại dương', cf.returnsPositive ? (wk(cf.lastNeg)?.end ?? null) : null,
          cf.returnsPositive ? `Có, sau tuần ${weekRange(wk(cf.lastNeg))}` : 'Chưa trở lại dương trong 26 tuần', WEEKS, loop)]
      : []),
    f('deficit', 'Khoản thiếu thật, chưa cộng mức nên giữ', cf.deficit, cf.deficit ? short(cf.deficit) : 'Không thiếu', WEEKS,
      'Phần âm của số dư thấp nhất; tính riêng, không cộng mức nên giữ'),
    f('buffer', 'Mức nên giữ trong tài khoản', cf.buffer, short(cf.buffer), `${CASES}.chi_phi_van_hanh_thang_vnd`,
      `Đủ chi ${P.bufferDays} ngày vận hành, tối thiểu ${short(P.bufferMin)}`),
    f('bufferDays', 'Số ngày chi mà mức nên giữ đủ dùng', P.bufferDays, `${P.bufferDays} ngày`, 'params', 'Tham số đề xuất của team'),
    f('need', 'Số tiền cần chuẩn bị, đã gồm mức nên giữ', cf.need, cf.need ? short(cf.need) : 'Không cần', WEEKS,
      cf.need ? `Khoản thiếu thật ${short(cf.deficit)} + mức nên giữ ${short(cf.buffer)}, làm tròn lên triệu` : 'Không tuần nào âm nên không cần'),
    ...(cf.critical
      ? [f('critical', cf.criticalAssumed ? 'Ngày cần tiền (dữ liệu chưa ghi ngày chi lớn, lấy ngày đầu tuần âm đầu tiên)' : 'Ngày có khoản chi lớn',
          cf.critical, dmy(cf.critical), cf.criticalAssumed ? `${WEEKS}.ngay_bat_dau` : `${CASES}.ngay_chi_trong_yeu`,
          cf.criticalAssumed ? 'Giả định của team khi dữ liệu trống' : 'Lấy trực tiếp từ hồ sơ')]
      : []),
    ...(cf.thinWeeks.length
      ? [f('thinWeeks', 'Số tuần số dư dương nhưng dưới mức nên giữ', cf.thinWeeks.length, `${cf.thinWeeks.length} tuần`, WEEKS, 'Đếm các tuần có số dư từ 0 đến dưới mức nên giữ')]
      : []),
    f('gm', 'Biên lãi gộp', an.gm, pct(an.gm), `${CASES}.loi_nhuan_gop_pct`, 'Lấy trực tiếp'),
    f('opexR', 'Chi phí vận hành trên doanh thu', an.opexR, pct(an.opexR), `${CASES}.chi_phi_van_hanh_tren_doanh_thu`, 'Lấy trực tiếp'),
    ...causes.map((c, i) => f(`cause${i + 1}`, `Nguyên nhân: ${lower(c.k)}`, null, plain(c.ev, cf.weeks), sourceOf(c.src))),
  ];
}

const KIND: Record<Evaluation['type'], string> = {
  borrow: 'Nên vay', partial: 'Vay một phần, phần còn lại xoay cách khác', no_borrow: 'Chưa nên vay',
  not_eligible: 'Chưa đủ điều kiện vay cho số tiền này', none: 'Chưa cần vay', none_thin: 'Chưa cần vay, có tuần sát đáy',
};
const BASIS: Record<string, string> = {
  cong_khai: 'công khai', mot_phan_cong_khai: 'một phần công khai, cần ngân hàng xác nhận',
  theo_han_muc_da_cap: 'theo hạn mức đang có', minh_hoa: 'minh họa, cần ngân hàng xác nhận',
};
const GATE: Record<string, string> = {
  'Lỗ cơ cấu': 'Bán hàng đang lỗ sau chi phí', 'Không có nguồn trả nợ': 'Chưa thấy tiền để trả khoản vay', 'Vay để làm đơn lỗ': 'Đơn hàng cần vốn đang lỗ',
};
const NON_LOAN: Record<string, string> = { 'Thu nợ quá hạn': 'Đòi các hóa đơn quá hạn', 'Xin khách thu sớm hoặc ứng trước': 'Xin khách hàng trả sớm hoặc ứng trước' };
// Two catalogue names start with "Giải ngân", a banned phrase on customer screens [ASM §6.4-P2].
export const productName = (e: ProductEval) => `${e.name.replace(/^Giải ngân/, 'Rút vốn')} (${e.provider})`;

/** Facts for steps 7–9: verdict, product, amount, cost, timing, repayment, risks, papers [ASM §6.2-Recommend]. */
export function dossierFacts(ev: DossierInput): Fact[] {
  const { cf, an, P, top } = ev;
  const out = [...healthFacts(ev), f('type', 'Kết luận', ev.type, KIND[ev.type], 'params', 'Theo luật vay, vay một phần, không nên vay của team')];
  if (top) {
    const fin = `financing_products.${top.id}`;
    const repay = top.src.repay;
    out.push(
      f('product', 'Phương án đề xuất', top.id, productName(top), fin),
      f('amount', 'Số tiền đề xuất', top.amount, short(top.amount), fin, 'Nhỏ nhất của: số tiền cần, trần sản phẩm, giá trị nguồn trả × tỷ lệ ứng'),
      f('cover', 'Phần số tiền cần được phủ', top.cover, `${Math.round(top.cover * 100)}%`, fin, `Số tiền đề xuất chia số tiền cần ${short(cf.need)}`),
      f('cost', 'Chi phí ước tính', top.cost, top.cost == null ? 'Chưa tính được' : short(top.cost), fin,
        top.interest == null ? '' : `Lãi ${short(top.interest)} + phí ${short(top.feeAmt)}`),
      f('rate', 'Lãi suất dùng để tính', top.rate, `${pct(top.rate)}/năm (${BASIS[top.rateBasis] ?? top.rateBasis})`, `${fin}.lai_suat_nam_toi_thieu, lai_suat_nam_toi_da`),
      f('from', 'Ngày bắt đầu đếm ngày tiền về', P.submitDate || P.evalDate, dmy(P.submitDate || P.evalDate), 'params',
        P.submitDate ? 'Ngày nộp hồ sơ kế toán nhập' : 'Ngày đánh giá của bộ dữ liệu, khi chưa có ngày nộp'),
      f('disb', 'Ngày tiền về dự kiến', top.disb, dmy(top.disb), `${fin}.so_ngay_giai_ngan`, `Chờ khoảng ${top.speed} ngày từ ngày nộp hồ sơ`),
      f('speed', 'Số ngày chờ tiền về', top.speed, `${top.speed} ngày`, `${fin}.so_ngay_giai_ngan`),
      ...(top.latestSubmit ? [f('latestSubmit', 'Hạn nộp hồ sơ muộn nhất để kịp khoản chi lớn', top.latestSubmit, dmy(top.latestSubmit), fin)] : []),
      ...(top.useDays == null ? [] : [f('useDays', 'Thời gian dùng vốn', top.useDays, `${top.useDays} ngày`, WEEKS, 'Từ ngày tiền về đến ngày có nguồn trả')]),
      ...(repay ? [f('repay', 'Nguồn trả nợ', repay.date, `${cap(plain(repay.name, cf.weeks))}, thu ${dmy(repay.date)}`, sourceOf(repay.src))] : []),
    );
    if (ev.type === 'partial') out.push(f('remaining', 'Phần còn thiếu sau khoản vay', ev.remaining, short(ev.remaining), WEEKS, 'Số tiền cần trừ số tiền đề xuất'));
    const second = ev.feasible.find((e) => e.id !== top.id);
    if (second) {
      out.push(f('second', 'Phương án kế tiếp', second.id, `${productName(second)}, ${short(second.amount)}`, `financing_products.${second.id}`));
      if (second.cost != null && top.cost != null && second.cost > top.cost)
        out.push(f('costGap', 'Rẻ hơn phương án kế tiếp', second.cost - top.cost, short(second.cost - top.cost), 'financing_products', 'Chi phí phương án kế tiếp trừ chi phí phương án đề xuất'));
    }
  }
  if (an.topShare > 0.4 && an.topCust)
    out.push(f('topShare', 'Khách nợ nhiều nhất', an.topShare, `${an.topCust} chiếm ${pct(an.topShare)} tiền khách còn nợ`, 'accounts_receivable.con_lai_vnd'));
  ev.gate.forEach((g, i) => out.push(f(`gate${i + 1}`, GATE[g.k] ?? g.k, null, gatePlain(ev, g), CASES)));
  ev.nonLoan.forEach((x, i) =>
    out.push(f(`nl${i + 1}`, NON_LOAN[x.k] ?? x.k, x.amount, (x.amount ? `Khoảng ${short(x.amount)}; ` : '') + nonLoanDetail(x.detail, cf.weeks), sourceOf(x.src), 'Cần anh/chị xác nhận với đối tác')));
  if (ev.nonLoan.length) out.push(f('nonLoanCount', 'Số cách xoay tiền không cần vay', ev.nonLoan.length, `${ev.nonLoan.length} cách`, CASES));
  const missing = ev.docs.filter((d) => !d.have);
  out.push(f('docsMissing', 'Giấy tờ còn thiếu', missing.length, missing.length ? `${missing.length} giấy tờ: ${missing.map((d) => lower(d.name)).join('; ')}` : 'Đã đủ', 'credit_file_items.trang_thai'));
  ev.conditional.forEach((x, i) => out.push(f(`cond${i + 1}`, 'Điều kiện để đủ', null, plain(x, cf.weeks), 'financing_products')));
  if (ev.type === 'not_eligible') out.push(f('partialCover', 'Mức phủ tối thiểu để xét vay một phần', P.partialCover, pct(P.partialCover), 'params'));
  if (ev.type === 'no_borrow' && ev.eligible.length)
    out.push(f('stillEligible', 'Vẫn đủ điều kiện nếu sau này cần', null, ev.eligible.slice(0, 3).map(productName).join('; '), 'financing_products'));
  if (ev.vpb && cf.need > 0) out.push(f('vpbOption', 'Phương án VPBank gần nhất', ev.vpb.e.id, vpbPlain(ev), 'financing_products'));
  return out;
}

const nonLoanDetail = (d: string, weeks: DossierInput['cf']['weeks']) =>
  plain(d, weeks).replace(/Dữ liệu không có số tiền vốn chủ; chủ tự xoay được (\d+) ngày/, 'Chưa có số liệu vốn chủ; anh/chị tự xoay thêm được $1 ngày')
    .replace(' cùng khách', ' cùng chuyên viên').replace(/^Đòi /, 'Liên hệ đòi ');

function gatePlain({ an, cf }: DossierInput, g: { k: string; ev: string }): string {
  if (g.k === 'Lỗ cơ cấu') return `Lãi gộp ${pct(an.gm)} không đủ bù chi phí vận hành bằng ${pct(an.opexR)} doanh thu. Vay thêm chỉ kéo dài khoản lỗ.`;
  if (g.k === 'Không có nguồn trả nợ') return 'Theo dự báo, số dư không trở lại dương trong 26 tuần tới.';
  return `Đơn ${plain(g.ev, cf.weeks).replace(/ chi /, ' cần chi ').replace(' > giá trị ', ' nhưng chỉ thu về ')}. Vay để làm đơn chỉ làm lỗ thêm.`;
}

function vpbPlain({ vpb, cf }: DossierInput): string {
  if (!vpb) return '';
  if (vpb.status === 'blocked') return `${productName(vpb.e)}: chưa đủ điều kiện, vì ${vpb.blockers.map((b) => lower(plain(b.text, cf.weeks))).join('; ')}.`;
  const cost = (e: ProductEval) => (e.cost == null ? 'chưa tính được' : short(e.cost));
  return `${productName(vpb.e)}: đủ điều kiện, ${short(vpb.e.amount)} so với ${short(vpb.lead.amount)}; chi phí ${cost(vpb.e)} so với ${cost(vpb.lead)}; tiền về sau ${vpb.e.speed} ngày so với ${vpb.lead.speed} ngày. `
    + vpb.better.map((x) => plain(x, cf.weeks)).join(' ');
}

/** What the model sees: no value, source or formula, so it can only copy display strings. */
export const brief = (facts: Fact[]) => facts.map(({ id, label, display }) => ({ id, label, display }));
/** Look up a display by id; '' when the fact is absent. */
export const lookup = (facts: Fact[]) => (id: string) => facts.find((x) => x.id === id)?.display ?? '';
/** Ids of the facts whose display appears whole in a text (first fact per display), for code-written answers. */
export function idsIn(text: string, facts: Fact[]): string[] {
  const seen = new Set<string>();
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return facts
    .filter((x) => x.display && !seen.has(x.display) && seen.add(x.display) && new RegExp(`(?<![\\p{N},.−-])${esc(x.display)}(?!\\p{N})`, 'u').test(text))
    .map((x) => x.id);
}
