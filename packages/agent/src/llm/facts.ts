import { byLang, lang, nameOf, type Evaluation, type ProductEval } from '@biz/contracts';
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

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Labels, displays and formulas in the language in force; the engine's own keys (cause, gate, non-loan) map by
// their Vietnamese text, which never changes.
const T = byLang({
  en: {
    weeks: (n: number) => plural(n, 'week', 'weeks'),
    days: (n: number) => plural(n, 'day', 'days'),
    weekDays: 'First and last day of that week',
    loop: "Each week's balance = last week's balance + cash in − cash out",
    b0: 'Cash in the account today', b0How: (d: string) => `Available cash on ${d}`,
    horizon: 'Weeks in the forecast',
    minB: 'Lowest balance in the 26 weeks', lowest: 'take the lowest week',
    firstNeg: 'First week the balance is negative', minWeek: 'Week of the lowest balance', lastNeg: 'Last week the balance is negative',
    negWeeks: 'Weeks with a negative balance', negHow: 'Count of weeks with a balance below 0',
    recovery: 'Balance turns positive again', recovers: (w: string) => `Yes, after the week of ${w}`, noRecovery: 'Does not turn positive within 26 weeks',
    deficit: 'Real shortfall, cash buffer not included', noDeficit: 'No shortfall',
    deficitHow: 'The negative part of the lowest balance; counted on its own, without the cash buffer',
    buffer: 'Recommended cash buffer', bufferHow: (n: number, min: string) => `Enough for ${n} days of operating costs, at least ${min}`,
    bufferDays: 'Days of costs the cash buffer covers', teamParam: 'Parameter set by the team',
    need: 'Funding need, cash buffer included', noNeed: 'Not needed',
    needHow: (deficit: string, buffer: string) => `Real shortfall ${deficit} + cash buffer ${buffer}, rounded up to the million`,
    noNeedHow: 'No week is negative, so nothing is needed',
    critical: 'Major payment date',
    criticalAssumed: 'Date cash is needed (the data has no major payment date, so the first day of the first negative week is used)',
    assumed: "The team's assumption when the data is empty", fromFile: 'Taken directly from the case file',
    thinWeeks: 'Weeks with a positive balance below the cash buffer', thinHow: 'Count of weeks with a balance from 0 up to the cash buffer',
    gm: 'Gross margin', direct: 'Taken directly', opexR: 'Operating costs as a share of revenue',
    cause: 'Cause: ',
    causes: {
      'Thu tiền chậm': 'Customers pay late', 'Chi trước cho đơn hàng': 'Paying up front for orders',
      'Nhập hàng trước mùa bán': 'Buying stock before the selling season', 'Trả nhà cung cấp dồn vào kỳ thiếu': 'Supplier payments fall in the short weeks',
      'Biên gộp không đủ bù chi phí vận hành': 'Gross margin does not cover operating costs', 'Đơn hàng lỗ': 'Loss-making orders',
      'Hạn mức hiện có gần hết': 'Existing credit line almost used up',
    } as Record<string, string>,
    kind: {
      borrow: 'Borrow', partial: 'Borrow part, cover the rest another way', no_borrow: "Don't borrow yet",
      not_eligible: 'Not eligible for this amount yet', none: 'No need to borrow', none_thin: 'No need to borrow, some weeks run low',
    } as Record<Evaluation['type'], string>,
    type: 'Conclusion', typeHow: "By the team's rules for borrow, borrow part and don't borrow",
    product: 'Recommended option',
    amount: 'Recommended amount', amountHow: 'The smallest of: the funding need, the product cap, the repayment source value × advance rate',
    cover: 'Share of the funding need covered', coverHow: (need: string) => `Recommended amount divided by the funding need ${need}`,
    cost: 'Estimated cost', noCost: 'Cannot be worked out yet', costHow: (i: string, fee: string) => `Interest ${i} + fees ${fee}`,
    rate: 'Interest rate used', rateShow: (p: string, basis: string) => `${p}/year (${basis})`,
    from: 'Start date for counting the days until funds arrive', fromSubmit: 'Submission date entered by the accountant',
    fromEval: "The dataset's evaluation date, as no submission date is set yet",
    disb: 'Expected date funds arrive', disbHow: (n: number) => `About ${n} days after the file is submitted`,
    speed: 'Days until funds arrive',
    latestSubmit: 'Latest date to submit the file and still meet the major payment',
    useDays: 'How long the funds are used', useHow: 'From the day funds arrive to the day the repayment source pays',
    repay: 'Repayment source', repayShow: (name: string, d: string) => `${name}, collected on ${d}`,
    remaining: 'Still uncovered after the loan', remainingHow: 'Funding need minus the recommended amount',
    second: 'Next option',
    costGap: 'Cheaper than the next option', costGapHow: 'Cost of the next option minus cost of the recommended option',
    topShare: 'Customer who owes the most', topShow: (who: string, p: string) => `${who} holds ${p} of what customers owe`,
    gate: {
      'Lỗ cơ cấu': 'Sales lose money after costs', 'Không có nguồn trả nợ': 'No cash in sight to repay a loan',
      'Vay để làm đơn lỗ': 'The order that needs funding loses money',
    } as Record<string, string>,
    nonLoan: {
      'Thu nợ quá hạn': 'Chase overdue invoices', 'Xin khách thu sớm hoặc ứng trước': 'Ask customers to pay early or in advance',
      'Xin nhà cung cấp giãn hạn': 'Ask suppliers for more time to pay', 'Góp thêm vốn chủ': 'Put in more of your own capital',
      'Dời hoặc cắt khoản chi chưa bắt buộc': 'Delay or cut spending that can wait',
    } as Record<string, string>,
    about: (s: string) => `About ${s}; `, confirm: 'You need to confirm this with the partner',
    nonLoanCount: 'Ways to cover it without borrowing', ways: (n: number) => plural(n, 'way', 'ways'),
    docsMissing: 'Documents still missing', docsShow: (n: number, names: string) => `${plural(n, 'document', 'documents')}: ${names}`, docsDone: 'None missing',
    cond: 'Condition to become eligible',
    partialCover: 'Minimum cover to consider borrowing part',
    stillEligible: 'Still eligible if needed later',
    vpbOption: 'Closest VPBank option',
  },
  vi: {
    weeks: (n: number) => `${n} tuần`,
    days: (n: number) => `${n} ngày`,
    weekDays: 'Ngày đầu và ngày cuối của tuần đó',
    loop: 'Số dư mỗi tuần = số dư tuần trước + tiền thu − tiền chi',
    b0: 'Tiền có trong tài khoản hôm nay', b0How: (d: string) => `Tiền khả dụng ngày ${d}`,
    horizon: 'Số tuần dự báo',
    minB: 'Số dư thấp nhất trong 26 tuần', lowest: 'lấy tuần thấp nhất',
    firstNeg: 'Tuần đầu tiên số dư âm', minWeek: 'Tuần số dư thấp nhất', lastNeg: 'Tuần cuối cùng số dư âm',
    negWeeks: 'Số tuần số dư âm', negHow: 'Đếm các tuần có số dư dưới 0',
    recovery: 'Số dư trở lại dương', recovers: (w: string) => `Có, sau tuần ${w}`, noRecovery: 'Chưa trở lại dương trong 26 tuần',
    deficit: 'Khoản thiếu thật, chưa cộng mức nên giữ', noDeficit: 'Không thiếu',
    deficitHow: 'Phần âm của số dư thấp nhất; tính riêng, không cộng mức nên giữ',
    buffer: 'Mức nên giữ trong tài khoản', bufferHow: (n: number, min: string) => `Đủ chi ${n} ngày vận hành, tối thiểu ${min}`,
    bufferDays: 'Số ngày chi mà mức nên giữ đủ dùng', teamParam: 'Tham số đề xuất của team',
    need: 'Số tiền cần chuẩn bị, đã gồm mức nên giữ', noNeed: 'Không cần',
    needHow: (deficit: string, buffer: string) => `Khoản thiếu thật ${deficit} + mức nên giữ ${buffer}, làm tròn lên triệu`,
    noNeedHow: 'Không tuần nào âm nên không cần',
    critical: 'Ngày có khoản chi lớn',
    criticalAssumed: 'Ngày cần tiền (dữ liệu chưa ghi ngày chi lớn, lấy ngày đầu tuần âm đầu tiên)',
    assumed: 'Giả định của team khi dữ liệu trống', fromFile: 'Lấy trực tiếp từ hồ sơ',
    thinWeeks: 'Số tuần số dư dương nhưng dưới mức nên giữ', thinHow: 'Đếm các tuần có số dư từ 0 đến dưới mức nên giữ',
    gm: 'Biên lãi gộp', direct: 'Lấy trực tiếp', opexR: 'Chi phí vận hành trên doanh thu',
    cause: 'Nguyên nhân: ',
    causes: {} as Record<string, string>,
    kind: {
      borrow: 'Nên vay', partial: 'Vay một phần, phần còn lại xoay cách khác', no_borrow: 'Chưa nên vay',
      not_eligible: 'Chưa đủ điều kiện vay cho số tiền này', none: 'Chưa cần vay', none_thin: 'Chưa cần vay, có tuần sát đáy',
    } as Record<Evaluation['type'], string>,
    type: 'Kết luận', typeHow: 'Theo luật vay, vay một phần, không nên vay của team',
    product: 'Phương án đề xuất',
    amount: 'Số tiền đề xuất', amountHow: 'Nhỏ nhất của: số tiền cần, trần sản phẩm, giá trị nguồn trả × tỷ lệ ứng',
    cover: 'Phần số tiền cần được phủ', coverHow: (need: string) => `Số tiền đề xuất chia số tiền cần ${need}`,
    cost: 'Chi phí ước tính', noCost: 'Chưa tính được', costHow: (i: string, fee: string) => `Lãi ${i} + phí ${fee}`,
    rate: 'Lãi suất dùng để tính', rateShow: (p: string, basis: string) => `${p}/năm (${basis})`,
    from: 'Ngày bắt đầu đếm ngày tiền về', fromSubmit: 'Ngày nộp hồ sơ kế toán nhập',
    fromEval: 'Ngày đánh giá của bộ dữ liệu, khi chưa có ngày nộp',
    disb: 'Ngày tiền về dự kiến', disbHow: (n: number) => `Chờ khoảng ${n} ngày từ ngày nộp hồ sơ`,
    speed: 'Số ngày chờ tiền về',
    latestSubmit: 'Hạn nộp hồ sơ muộn nhất để kịp khoản chi lớn',
    useDays: 'Thời gian dùng vốn', useHow: 'Từ ngày tiền về đến ngày có nguồn trả',
    repay: 'Nguồn trả nợ', repayShow: (name: string, d: string) => `${name}, thu ${d}`,
    remaining: 'Phần còn thiếu sau khoản vay', remainingHow: 'Số tiền cần trừ số tiền đề xuất',
    second: 'Phương án kế tiếp',
    costGap: 'Rẻ hơn phương án kế tiếp', costGapHow: 'Chi phí phương án kế tiếp trừ chi phí phương án đề xuất',
    topShare: 'Khách nợ nhiều nhất', topShow: (who: string, p: string) => `${who} chiếm ${p} tiền khách còn nợ`,
    gate: {
      'Lỗ cơ cấu': 'Bán hàng đang lỗ sau chi phí', 'Không có nguồn trả nợ': 'Chưa thấy tiền để trả khoản vay', 'Vay để làm đơn lỗ': 'Đơn hàng cần vốn đang lỗ',
    } as Record<string, string>,
    nonLoan: { 'Thu nợ quá hạn': 'Đòi các hóa đơn quá hạn', 'Xin khách thu sớm hoặc ứng trước': 'Xin khách hàng trả sớm hoặc ứng trước' } as Record<string, string>,
    about: (s: string) => `Khoảng ${s}; `, confirm: 'Cần anh/chị xác nhận với đối tác',
    nonLoanCount: 'Số cách xoay tiền không cần vay', ways: (n: number) => `${n} cách`,
    docsMissing: 'Giấy tờ còn thiếu', docsShow: (n: number, names: string) => `${n} giấy tờ: ${names}`, docsDone: 'Đã đủ',
    cond: 'Điều kiện để đủ',
    partialCover: 'Mức phủ tối thiểu để xét vay một phần',
    stillEligible: 'Vẫn đủ điều kiện nếu sau này cần',
    vpbOption: 'Phương án VPBank gần nhất',
  },
});

/** The words the templates compare a fact with: the cause prefix and "no document missing". */
export const factWords = () => ({ cause: T().cause, docsDone: T().docsDone });

/** Facts for steps 2–3: is cash short, when, how much, how long, why [ASM §2-Q1] [ASM §2-Q2]. */
export function healthFacts({ cf, an, causes, P }: HealthInput): Fact[] {
  const t = T();
  const wk = (k: number | null) => (k ? cf.weeks[k - 1] : undefined);
  const week = (id: string, label: string, k: number | null) => {
    const w = wk(k);
    return w ? [f(id, label, w.start, weekRange(w), `${WEEKS}.ngay_bat_dau, ngay_ket_thuc`, t.weekDays)] : [];
  };
  const loop = t.loop;
  return [
    f('b0', t.b0, cf.b0, short(cf.b0), `${CASES}.tien_kha_dung_vnd`, t.b0How(dmy(P.evalDate))),
    f('horizon', t.horizon, 26, t.weeks(26), WEEKS, loop),
    f('minB', t.minB, cf.minB, short(cf.minB), WEEKS, `${loop}; ${t.lowest}`),
    ...week('firstNeg', t.firstNeg, cf.firstNeg),
    ...week('minWeek', t.minWeek, cf.minWeek),
    ...week('lastNeg', t.lastNeg, cf.lastNeg),
    f('negWeeks', t.negWeeks, cf.negWeeks, t.weeks(cf.negWeeks), WEEKS, t.negHow),
    ...(cf.firstNeg
      ? [f('recovery', t.recovery, cf.returnsPositive ? (wk(cf.lastNeg)?.end ?? null) : null,
          cf.returnsPositive ? t.recovers(weekRange(wk(cf.lastNeg))) : t.noRecovery, WEEKS, loop)]
      : []),
    f('deficit', t.deficit, cf.deficit, cf.deficit ? short(cf.deficit) : t.noDeficit, WEEKS, t.deficitHow),
    f('buffer', t.buffer, cf.buffer, short(cf.buffer), `${CASES}.chi_phi_van_hanh_thang_vnd`, t.bufferHow(P.bufferDays, short(P.bufferMin))),
    f('bufferDays', t.bufferDays, P.bufferDays, t.days(P.bufferDays), 'params', t.teamParam),
    f('need', t.need, cf.need, cf.need ? short(cf.need) : t.noNeed, WEEKS,
      cf.need ? t.needHow(short(cf.deficit), short(cf.buffer)) : t.noNeedHow),
    ...(cf.critical
      ? [f('critical', cf.criticalAssumed ? t.criticalAssumed : t.critical,
          cf.critical, dmy(cf.critical), cf.criticalAssumed ? `${WEEKS}.ngay_bat_dau` : `${CASES}.ngay_chi_trong_yeu`,
          cf.criticalAssumed ? t.assumed : t.fromFile)]
      : []),
    ...(cf.thinWeeks.length
      ? [f('thinWeeks', t.thinWeeks, cf.thinWeeks.length, t.weeks(cf.thinWeeks.length), WEEKS, t.thinHow)]
      : []),
    f('gm', t.gm, an.gm, pct(an.gm), `${CASES}.loi_nhuan_gop_pct`, t.direct),
    f('opexR', t.opexR, an.opexR, pct(an.opexR), `${CASES}.chi_phi_van_hanh_tren_doanh_thu`, t.direct),
    ...causes.map((c, i) => f(`cause${i + 1}`, `${t.cause}${lower(t.causes[c.k] ?? c.k)}`, null, plain(c.ev, cf.weeks), sourceOf(c.src))),
  ];
}

const BASIS: Record<string, string> = {
  cong_khai: 'công khai', mot_phan_cong_khai: 'một phần công khai, cần ngân hàng xác nhận',
  theo_han_muc_da_cap: 'theo hạn mức đang có', minh_hoa: 'minh họa, cần ngân hàng xác nhận',
};
const basis = (b: string) => (lang() === 'en' ? nameOf('rateBasis', b) : BASIS[b] ?? b);
// Two catalogue names start with "Giải ngân", a banned phrase on customer screens [ASM §6.4-P2].
export const productName = (e: ProductEval) =>
  lang() === 'en' ? `${nameOf('product', e.id, e.name)} (${nameOf('provider', e.provider)})` : `${e.name.replace(/^Giải ngân/, 'Rút vốn')} (${e.provider})`;
/** A document's name: the dataset's 5 common documents by their code (credit_file_items (dk_kd)), else the engine's. */
const docName = (d: DossierInput['docs'][number]) => nameOf('doc', /^credit_file_items \((\w+)\)$/.exec(d.src)?.[1], d.name);

/** Facts for steps 7–9: verdict, product, amount, cost, timing, repayment, risks, papers [ASM §6.2-Recommend]. */
export function dossierFacts(ev: DossierInput): Fact[] {
  const { cf, an, P, top } = ev;
  const t = T();
  const out = [...healthFacts(ev), f('type', t.type, ev.type, t.kind[ev.type], 'params', t.typeHow)];
  if (top) {
    const fin = `financing_products.${top.id}`;
    const repay = top.src.repay;
    out.push(
      f('product', t.product, top.id, productName(top), fin),
      f('amount', t.amount, top.amount, short(top.amount), fin, t.amountHow),
      f('cover', t.cover, top.cover, `${Math.round(top.cover * 100)}%`, fin, t.coverHow(short(cf.need))),
      f('cost', t.cost, top.cost, top.cost == null ? t.noCost : short(top.cost), fin,
        top.interest == null ? '' : t.costHow(short(top.interest), short(top.feeAmt))),
      f('rate', t.rate, top.rate, t.rateShow(pct(top.rate), basis(top.rateBasis)), `${fin}.lai_suat_nam_toi_thieu, lai_suat_nam_toi_da`),
      f('from', t.from, P.submitDate || P.evalDate, dmy(P.submitDate || P.evalDate), 'params',
        P.submitDate ? t.fromSubmit : t.fromEval),
      f('disb', t.disb, top.disb, dmy(top.disb), `${fin}.so_ngay_giai_ngan`, t.disbHow(top.speed)),
      f('speed', t.speed, top.speed, t.days(top.speed), `${fin}.so_ngay_giai_ngan`),
      ...(top.latestSubmit ? [f('latestSubmit', t.latestSubmit, top.latestSubmit, dmy(top.latestSubmit), fin)] : []),
      ...(top.useDays == null ? [] : [f('useDays', t.useDays, top.useDays, t.days(top.useDays), WEEKS, t.useHow)]),
      ...(repay ? [f('repay', t.repay, repay.date, t.repayShow(cap(plain(repay.name, cf.weeks)), dmy(repay.date)), sourceOf(repay.src))] : []),
    );
    if (ev.type === 'partial') out.push(f('remaining', t.remaining, ev.remaining, short(ev.remaining), WEEKS, t.remainingHow));
    const second = ev.feasible.find((e) => e.id !== top.id);
    if (second) {
      out.push(f('second', t.second, second.id, `${productName(second)}, ${short(second.amount)}`, `financing_products.${second.id}`));
      if (second.cost != null && top.cost != null && second.cost > top.cost)
        out.push(f('costGap', t.costGap, second.cost - top.cost, short(second.cost - top.cost), 'financing_products', t.costGapHow));
    }
  }
  if (an.topShare > 0.4 && an.topCust)
    out.push(f('topShare', t.topShare, an.topShare, t.topShow(an.topCust, pct(an.topShare)), 'accounts_receivable.con_lai_vnd'));
  ev.gate.forEach((g, i) => out.push(f(`gate${i + 1}`, t.gate[g.k] ?? g.k, null, gatePlain(ev, g), CASES)));
  ev.nonLoan.forEach((x, i) =>
    out.push(f(`nl${i + 1}`, t.nonLoan[x.k] ?? x.k, x.amount, (x.amount ? t.about(short(x.amount)) : '') + nonLoanDetail(x.detail, cf.weeks), sourceOf(x.src), t.confirm)));
  if (ev.nonLoan.length) out.push(f('nonLoanCount', t.nonLoanCount, ev.nonLoan.length, t.ways(ev.nonLoan.length), CASES));
  const missing = ev.docs.filter((d) => !d.have);
  out.push(f('docsMissing', t.docsMissing, missing.length, missing.length ? t.docsShow(missing.length, missing.map((d) => lower(docName(d))).join('; ')) : t.docsDone, 'credit_file_items.trang_thai'));
  ev.conditional.forEach((x, i) => out.push(f(`cond${i + 1}`, t.cond, null, plain(x, cf.weeks), 'financing_products')));
  if (ev.type === 'not_eligible') out.push(f('partialCover', t.partialCover, P.partialCover, pct(P.partialCover), 'params'));
  if (ev.type === 'no_borrow' && ev.eligible.length)
    out.push(f('stillEligible', t.stillEligible, null, ev.eligible.slice(0, 3).map(productName).join('; '), 'financing_products'));
  if (ev.vpb && cf.need > 0) out.push(f('vpbOption', t.vpbOption, ev.vpb.e.id, vpbPlain(ev), 'financing_products'));
  return out;
}

const nonLoanDetail = (d: string, weeks: DossierInput['cf']['weeks']) =>
  lang() === 'en'
    ? plain(d, weeks).replace(/ with the customer\b/, ' with your relationship manager')
    : plain(d, weeks).replace(/Dữ liệu không có số tiền vốn chủ; chủ tự xoay được (\d+) ngày/, 'Chưa có số liệu vốn chủ; anh/chị tự xoay thêm được $1 ngày')
      .replace(' cùng khách', ' cùng chuyên viên').replace(/^Đòi /, 'Liên hệ đòi ');

function gatePlain({ an, cf }: DossierInput, g: { k: string; ev: string }): string {
  const en = lang() === 'en';
  if (g.k === 'Lỗ cơ cấu')
    return en
      ? `Gross margin of ${pct(an.gm)} does not cover operating costs of ${pct(an.opexR)} of revenue. Borrowing more only prolongs the loss.`
      : `Lãi gộp ${pct(an.gm)} không đủ bù chi phí vận hành bằng ${pct(an.opexR)} doanh thu. Vay thêm chỉ kéo dài khoản lỗ.`;
  if (g.k === 'Không có nguồn trả nợ')
    return en ? 'On the forecast, the balance does not turn positive in the next 26 weeks.' : 'Theo dự báo, số dư không trở lại dương trong 26 tuần tới.';
  // English from the loss orders themselves, so no order id or engine wording reaches the text.
  if (en)
    return `${an.lossOrders.map((o, i) => `${i ? 'an' : 'An'} order needs ${short(Number(o.chi_phi_thuc_hien_vnd))} but brings in only ${short(Number(o.gia_tri_hop_dong_vnd))}`).join('; ')}. Borrowing to fulfil it only adds to the loss.`;
  return `Đơn ${plain(g.ev, cf.weeks).replace(/ chi /, ' cần chi ').replace(' > giá trị ', ' nhưng chỉ thu về ')}. Vay để làm đơn chỉ làm lỗ thêm.`;
}

function vpbPlain({ vpb, cf }: DossierInput): string {
  if (!vpb) return '';
  const en = lang() === 'en';
  if (vpb.status === 'blocked')
    return `${productName(vpb.e)}: ${en ? 'not eligible yet, because' : 'chưa đủ điều kiện, vì'} ${vpb.blockers.map((b) => lower(plain(b.text, cf.weeks))).join('; ')}.`;
  const cost = (e: ProductEval) => (e.cost == null ? (en ? 'cannot be worked out yet' : 'chưa tính được') : short(e.cost));
  const better = vpb.better.map((x) => plain(x, cf.weeks)).join(' ');
  if (en)
    return `${productName(vpb.e)}: eligible, ${short(vpb.e.amount)} against ${short(vpb.lead.amount)}; cost ${cost(vpb.e)} against ${cost(vpb.lead)}; funds arrive after ${T().days(vpb.e.speed)} against ${T().days(vpb.lead.speed)}.${better ? ` ${better}` : ''}`;
  return `${productName(vpb.e)}: đủ điều kiện, ${short(vpb.e.amount)} so với ${short(vpb.lead.amount)}; chi phí ${cost(vpb.e)} so với ${cost(vpb.lead)}; tiền về sau ${vpb.e.speed} ngày so với ${vpb.lead.speed} ngày. `
    + better;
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
