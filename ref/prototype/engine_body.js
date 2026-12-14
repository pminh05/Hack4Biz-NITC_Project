// Biziness engine: body of makeEngine(). Pure functions, no I/O, no network.
// Code computes every figure; the LLM only explains. [ASM §6.2] [ASM §Crit-SD]
const DAY = 86400000;
const toN = (s) => (s ? Math.round(Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') / DAY) : null);
const toD = (n) => (n == null ? '' : new Date(n * DAY).toISOString().slice(0, 10));
const num = (v) => (v === '' || v == null ? 0 : Number(v));
const HARD = ['bat_dong_san', 'may_moc'];
const INV_OK = ['hang_ton', 'bat_dong_san', 'may_moc'];
const AGRI = ['dat_nong_nghiep', 'kho_nong_san'];
const HKD = 'Hộ kinh doanh';

const DEFAULTS = {
  evalDate: '2026-12-03',
  submitDate: '',
  bufferDays: 14,
  bufferMin: 30000000,
  minAmount: 50000000,
  loanCover: 0.7,
  partialCover: 0.45,
  structuralPP: 0.005,
  rateMode: 'cic',
  cicFactor: [0.15, 0.55, 0.85, 1, 1],
  youngBonus: 0.1,
  tenorRule: 'strict',
  revUnsecuredCap: 2000000000,
  minUseDays: 7,
  marketplaceDays: 30,
  w: { cover: 0.34, cost: 0.36, time: 0.16, tenor: 0.14 },
  wUrgent: { cover: 0.3, cost: 0.16, time: 0.4, tenor: 0.14 },
};

function params(over) {
  const P = JSON.parse(JSON.stringify(DEFAULTS));
  if (over) Object.keys(over).forEach((k) => { if (over[k] !== undefined && over[k] !== null) P[k] = over[k]; });
  return P;
}

// [ASM §AppA-RefCash] B(0) = tien_kha_dung_vnd; B(k) = B(k-1) + thu(k) - chi(k)
function cashflow(c, rows, P) {
  const b0 = num(c.tien_kha_dung_vnd);
  const weeks = [];
  let b = b0;
  rows.slice().sort((x, y) => Number(x.tuan) - Number(y.tuan)).forEach((r) => {
    const thu = num(r.thu_ky_vong_vnd), chi = num(r.chi_ky_vong_vnd);
    b = b + thu - chi;
    weeks.push({ k: Number(r.tuan), start: r.ngay_bat_dau, end: r.ngay_ket_thuc, thu, chi, b, fileB: num(r.so_du_cuoi_vnd) });
  });
  let minB = Infinity, minWeek = null, firstNeg = null, lastNeg = null, negWeeks = 0;
  weeks.forEach((w) => {
    if (w.b < minB) { minB = w.b; minWeek = w.k; }
    if (w.b < 0) { negWeeks++; lastNeg = w.k; if (firstNeg == null) firstNeg = w.k; }
  });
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
    critical = weeks[firstNeg - 1].start;
    criticalSrc = 'ASSUMPTION: ngày đầu tuần âm đầu tiên (T' + firstNeg + ')';
    criticalAssumed = true;
  }
  let recoverWeek = null;
  if (minWeek != null) for (const w of weeks) if (w.k > minWeek && w.b >= buffer) { recoverWeek = w.k; break; }
  const returnsPositive = firstNeg == null || (lastNeg != null && lastNeg < weeks.length);
  const fileMatch = weeks.every((w) => w.fileB === 0 || w.fileB === w.b);
  return { b0, weeks, minB, minWeek, firstNeg, lastNeg, negWeeks, opex, buffer, deficit, need, thinWeeks, status, critical, criticalSrc, criticalAssumed, recoverWeek, returnsPositive, fileMatch };
}

// [ASM §AppA] ten binding conditions, applied verbatim. Lists every failing condition.
function appA(c, p) {
  const fails = [];
  const add = (code, text) => fails.push({ code, text });
  const scope = c.pham_vi_tu_van;
  const isHKD = c.loai_hinh === HKD;
  if (scope === 'thi_truong' && p.pham_vi === 'tu_van_vpbank') add('§AppA-1', 'Ngoài phạm vi tư vấn thị trường');
  if (scope === 'chi_vpbank' && p.nha_cung_cap !== 'VPBank') add('§AppA-1', 'Ngoài phạm vi chỉ VPBank');
  if (p.doi_tuong === 'doanh_nghiep' && isHKD) add('§AppA-1', 'Sản phẩm chỉ dành cho doanh nghiệp');
  if (p.doi_tuong === 'ho_kinh_doanh' && !isHKD) add('§AppA-1', 'Sản phẩm chỉ dành cho hộ kinh doanh');
  const cic = num(c.nhom_no_cic);
  if (cic > num(p.cic_toi_da)) add('§AppA-2', 'Nhóm nợ CIC ' + cic + ' vượt trần ' + p.cic_toi_da);
  if (num(c.no_qua_han) === 1) add('§AppA-2', 'Đang có nợ quá hạn');
  if (num(c.so_thang_hoat_dong) < num(p.so_thang_hoat_dong_toi_thieu) || num(c.so_nam_hoat_dong) < num(p.so_nam_hoat_dong_toi_thieu)) add('§AppA-3', 'Chưa đủ thời gian hoạt động');
  if (num(c.doanh_thu_12_thang_vnd) < num(p.doanh_thu_toi_thieu_vnd)) add('§AppA-4', 'Doanh thu 12 tháng dưới mức tối thiểu');
  if (p.nganh_ap_dung !== 'all' && p.nganh_ap_dung.split('|').indexOf(c.ma_nganh) < 0) add('§AppA-5', 'Ngành không áp dụng');
  if (p.ma_san_pham === 'P-VPB-OD-HDDT' && num(c.co_hoa_don_dien_tu) === 0) add('§AppA-6', 'Chưa dùng hóa đơn điện tử');
  if (p.ma_san_pham === 'P-VPB-LIMIT' && c.ngan_hang_chinh !== 'VPBank') add('§AppA-6', 'Ngân hàng chính không phải VPBank');
  if (num(p.yeu_cau_chuong_trinh_scf) === 1 && num(c.co_chuong_trinh_chuoi) === 0) add('§AppA-7', 'Bên mua chưa mở chương trình chuỗi');
  const t = c.loai_tsbd;
  if (p.yeu_cau_tsbd === 'cung' && HARD.indexOf(t) < 0) add('§AppA-8', 'Thiếu tài sản bảo đảm cứng');
  if (p.yeu_cau_tsbd === 'hang_ton' && INV_OK.indexOf(t) < 0) add('§AppA-8', 'Không có hàng tồn hoặc tài sản sản phẩm nhận');
  if (p.yeu_cau_tsbd === 'dat_nong_nghiep' && AGRI.indexOf(t) < 0) add('§AppA-8', 'Không có tài sản nông nghiệp');
  const mkt = num(c.doanh_thu_san_cho_ve_vnd) > 0;
  const tsVal = num(c.gia_tri_tsbd_vnd) > 0;
  const src = p.nguon_tai_san;
  let srcOk = true;
  if (src === 'han_muc_hien_huu') srcOk = num(c.han_muc_chua_dung_vnd) > 0;
  else if (src === 'khoan_phai_thu' || src === 'chuoi_cung_ung') srcOk = num(c.cong_no_xac_nhan_vnd) > 0;
  else if (src === 'don_hang') srcOk = num(c.chi_phi_don_hang_vnd) > 0;
  else if (src === 'chung_tu_xuat') srcOk = num(c.chung_tu_xuat_vnd) > 0;
  else if (src === 'san_tmdt') srcOk = mkt;
  else if (src === 'tsbd_cung') srcOk = tsVal && HARD.indexOf(t) >= 0;
  else if (src === 'hang_ton_hoac_tsbd') srcOk = tsVal && INV_OK.indexOf(t) >= 0;
  else if (src === 'nong_san') srcOk = tsVal && AGRI.indexOf(t) >= 0;
  if (!srcOk) add('§AppA-9', 'Không có nguồn tài trợ khớp sản phẩm');
  if ((src === 'tin_chap' || src === 'tin_chap_co_dieu_kien') && mkt) add('§AppA-9', 'Doanh thu sàn đang chờ về: không xét tín chấp');
  if (p.ma_san_pham === 'P-VPB-REV') {
    const hasAsset = INV_OK.indexOf(t) >= 0;
    const strong = cic === 1 && num(c.doanh_thu_12_thang_vnd) >= 20e9;
    if (!hasAsset && !strong) add('§AppA-10', 'Vay tuần hoàn tín chấp cần TSBĐ/hàng tồn, hoặc CIC 1 và doanh thu từ 20 tỷ');
  }
  return fails;
}

function buildCtx(c, d, cf) {
  const ar = (d.ar || []).filter((r) => r.sme_id === c.sme_id);
  const ap = (d.ap || []).filter((r) => r.sme_id === c.sme_id);
  const so = (d.orders || []).filter((r) => r.sme_id === c.sme_id);
  const arOpen = ar.filter((r) => num(r.con_lai_vnd) > 0);
  const apOpen = ap.filter((r) => num(r.con_lai_vnd) > 0);
  const confirmed = arOpen.filter((r) => num(r.xac_nhan_cong_no) === 1).sort((a, b) => num(b.con_lai_vnd) - num(a.con_lai_vnd));
  const conf = confirmed.find((r) => num(r.con_lai_vnd) === num(c.cong_no_xac_nhan_vnd)) || confirmed[0] || null;
  const order = so.find((r) => num(r.la_nguon_tai_tro_don_hang) === 1) || so[0] || null;
  const exp = arOpen.find((r) => num(r.bo_chung_tu_xuat) === 1) || null;
  return { ar, ap, so, arOpen, apOpen, conf, order, exp };
}

function cashRecovery(cf) {
  if (cf.recoverWeek == null) return null;
  const w = cf.weeks[cf.recoverWeek - 1];
  return { date: w.end, name: 'Dòng tiền tự hồi phục trên buffer ở T' + cf.recoverWeek, src: 'weekly_cashflow_forecast (B(k) ≥ buffer, tuần ' + cf.recoverWeek + ')' };
}

// Funding source value and the named repayment source [ASM §AppA-9] [ASM §AppC-N4]
function sourceOf(c, p, ctx, cf, P, startN) {
  const s = p.nguon_tai_san;
  const t = c.loai_tsbd;
  if (s === 'han_muc_hien_huu') return { value: num(c.han_muc_chua_dung_vnd), vSrc: 'working_capital_cases.han_muc_chua_dung_vnd', repay: cashRecovery(cf) };
  if (s === 'khoan_phai_thu' || s === 'chuoi_cung_ung') {
    const r = ctx.conf;
    return { value: num(c.cong_no_xac_nhan_vnd), vSrc: 'working_capital_cases.cong_no_xac_nhan_vnd (A-02)', repay: r ? { date: r.ngay_thu_du_kien, name: 'Hóa đơn ' + r.invoice_id + ' của ' + r.customer_code, src: 'accounts_receivable.ngay_thu_du_kien (' + r.invoice_id + ')' } : null };
  }
  if (s === 'don_hang') {
    const o = ctx.order;
    return { value: num(c.chi_phi_don_hang_vnd), vSrc: 'working_capital_cases.chi_phi_don_hang_vnd', repay: o ? { date: o.ngay_thu_tien_du_kien, name: 'Đơn ' + o.order_id + ' của ' + o.customer_code, src: 'sales_orders.ngay_thu_tien_du_kien (' + o.order_id + ')' } : null };
  }
  if (s === 'chung_tu_xuat') {
    const r = ctx.exp;
    return { value: num(c.chung_tu_xuat_vnd), vSrc: 'working_capital_cases.chung_tu_xuat_vnd', repay: r ? { date: r.ngay_thu_du_kien, name: 'Bộ chứng từ ' + r.invoice_id, src: 'accounts_receivable.ngay_thu_du_kien (' + r.invoice_id + ')' } : null };
  }
  if (s === 'san_tmdt') return { value: num(c.doanh_thu_san_cho_ve_vnd), vSrc: 'working_capital_cases.doanh_thu_san_cho_ve_vnd', repay: { date: toD(startN + P.marketplaceDays), name: 'Doanh thu sàn chờ đối soát', src: 'ASSUMPTION: sàn đối soát trong ' + P.marketplaceDays + ' ngày' } };
  if (s === 'nong_san') return { value: num(c.gia_tri_tsbd_vnd), vSrc: 'working_capital_cases.gia_tri_tsbd_vnd', repay: c.ngay_thu_vu_du_kien ? { date: c.ngay_thu_vu_du_kien, name: 'Vụ thu hoạch', src: 'working_capital_cases.ngay_thu_vu_du_kien' } : cashRecovery(cf) };
  if (s === 'tsbd_cung' || s === 'hang_ton_hoac_tsbd') return { value: num(c.gia_tri_tsbd_vnd), vSrc: 'working_capital_cases.gia_tri_tsbd_vnd (' + t + ')', repay: cashRecovery(cf) };
  return { value: Infinity, vSrc: 'tín chấp: không cần nguồn', repay: cashRecovery(cf) };
}

function rateOf(c, p, P) {
  if (p.nguon_tai_san === 'han_muc_hien_huu') return { rate: num(c.lai_suat_han_muc_hien_huu), basis: 'theo_han_muc_da_cap', how: 'Lãi suất hạn mức hiện có của khách' };
  const lo = num(p.lai_suat_nam_toi_thieu), hi = num(p.lai_suat_nam_toi_da);
  if (P.rateMode === 'max') return { rate: hi, basis: p.co_so_lai_suat, how: 'Trần dải ' + pct(lo) + '–' + pct(hi) + ' (thận trọng)' };
  const cic = Math.max(1, Math.min(5, num(c.nhom_no_cic)));
  let f = P.cicFactor[cic - 1] + (num(c.so_nam_hoat_dong) < 3 ? P.youngBonus : 0);
  f = Math.min(1, f);
  const rate = Math.round((lo + f * (hi - lo)) * 10000) / 10000;
  return { rate, basis: p.co_so_lai_suat, how: 'Nội suy CIC ' + cic + ' (hệ số ' + f.toFixed(2) + ') trong dải ' + pct(lo) + '–' + pct(hi) };
}
function pct(x) { return (Math.round(x * 1000) / 10).toString().replace('.', ',') + '%'; }

function evalProduct(c, p, cf, ctx, P) {
  const fails = appA(c, p);
  const eligible = fails.length === 0;
  const startN = toN(P.submitDate || P.evalDate);
  const src = sourceOf(c, p, ctx, cf, P, startN);
  const disbN = startN + num(p.so_ngay_giai_ngan);
  const selfDays = num(c.so_ngay_co_the_tu_xoay);
  const deadlineN = cf.critical ? toN(cf.critical) + selfDays : null;
  const onTime = deadlineN == null ? true : disbN <= deadlineN;
  const latestSubmit = deadlineN == null ? '' : toD(deadlineN - num(p.so_ngay_giai_ngan));
  const repayN = src.repay ? toN(src.repay.date) : null;
  const useDays = repayN == null ? null : Math.max(P.minUseDays, repayN - disbN);
  const tenor = num(p.ky_han_toi_da_ngay);
  let tenorOk = useDays != null && useDays <= tenor;
  let tenorPenalty = 0;
  if (P.tenorRule === 'soft' && useDays != null) { tenorOk = useDays <= 1.5 * tenor; if (useDays > 1.25 * tenor) tenorPenalty = 25; }
  let cap = num(p.han_muc_toi_da_vnd);
  let capSrc = 'financing_products.han_muc_toi_da_vnd';
  if (cap === 0 && p.nguon_tai_san === 'han_muc_hien_huu') { cap = num(c.han_muc_chua_dung_vnd); capSrc = 'han_muc_chua_dung_vnd (A-11)'; }
  if (p.ma_san_pham === 'P-VPB-REV' && INV_OK.indexOf(c.loai_tsbd) < 0) { cap = Math.min(cap, P.revUnsecuredCap); capSrc = 'trần tín chấp ' + P.revUnsecuredCap / 1e9 + ' tỷ (ĐỀ XUẤT)'; }
  const adv = num(p.ty_le_ung_truoc);
  const srcCap = src.value === Infinity ? Infinity : Math.floor(src.value * adv);
  const amount = cf.need > 0 ? Math.floor(Math.min(cf.need, cap || Infinity, srcCap) / 1e6) * 1e6 : 0;
  const cover = cf.need > 0 ? amount / cf.need : 0;
  const amountOk = amount >= P.minAmount;
  const r = rateOf(c, p, P);
  const fee = num(p.phi_khoan_vay_pct);
  const interest = useDays == null ? null : Math.round(amount * r.rate * useDays / 365);
  const feeAmt = Math.round(amount * fee);
  const cost = interest == null ? null : interest + feeAmt;
  const urgent = cf.critical && toN(cf.critical) - startN <= 4 && selfDays === 0;
  const W = urgent ? P.wUrgent : P.w;
  const costScore = amount > 0 && cost != null ? Math.max(0, Math.min(1, (0.1 - cost / amount) / 0.1)) : 0;
  const timeScore = onTime ? 1 : 0.15;
  const tenorScore = useDays != null && useDays <= tenor ? 1 : tenorOk ? 0.5 : 0;
  const score = Math.round((100 * (W.cover * Math.min(1, cover) + W.cost * costScore + W.time * timeScore + W.tenor * tenorScore) - tenorPenalty) * 10) / 10;
  const why = [];
  if (eligible && cf.need > 0) {
    if (!src.repay) why.push('Không gọi tên được nguồn trả nợ');
    if (!onTime) why.push('Giải ngân ' + dmy(toD(disbN)) + ' muộn hơn hạn ' + dmy(toD(deadlineN)) + '; kịp nếu nộp trước ' + dmy(latestSubmit));
    if (useDays != null && !tenorOk) why.push('Cần dùng vốn ' + useDays + ' ngày, vượt kỳ hạn ' + tenor + ' ngày');
    if (!amountOk) why.push('Số tiền tài trợ được ' + Math.round(amount / 1e6) + ' tr, dưới mức tối thiểu ' + P.minAmount / 1e6 + ' tr');
  }
  const feasible = eligible && cf.need > 0 && why.length === 0;
  return {
    id: p.ma_san_pham, name: p.ten_san_pham, provider: p.nha_cung_cap, group: p.nhom, isVPB: p.nha_cung_cap === 'VPBank',
    eligible, fails, feasible, why, src, disb: toD(disbN), onTime, latestSubmit, useDays, tenor, tenorOk,
    cap, capSrc, adv, srcCap, amount, cover, rate: r.rate, rateBasis: r.basis, rateHow: r.how, fee, interest, feeAmt, cost,
    speed: num(p.so_ngay_giai_ngan), collateral: p.yeu_cau_tsbd, score, urgent: !!urgent, weights: W,
  };
}

function rank(list) {
  return list.slice().sort((a, b) => (b.onTime - a.onTime) || (b.score - a.score) || ((a.cost == null ? 1e18 : a.cost) - (b.cost == null ? 1e18 : b.cost)) || (a.speed - b.speed));
}

function analysis(c, d, cf, ctx) {
  const mf = (d.monthly || []).filter((r) => r.sme_id === c.sme_id);
  const rev12 = num(c.doanh_thu_12_thang_vnd);
  const cogs12 = mf.reduce((s, r) => s + num(r.gia_von_vnd), 0);
  const arOpen = ctx.arOpen.reduce((s, r) => s + num(r.con_lai_vnd), 0);
  const arOver = ctx.arOpen.filter((r) => r.trang_thai === 'qua_han').reduce((s, r) => s + num(r.con_lai_vnd), 0);
  const apOpen = ctx.apOpen.reduce((s, r) => s + num(r.con_lai_vnd), 0);
  const apOver = ctx.apOpen.filter((r) => r.trang_thai === 'qua_han').reduce((s, r) => s + num(r.con_lai_vnd), 0);
  const byCust = {};
  ctx.arOpen.forEach((r) => { byCust[r.customer_code] = (byCust[r.customer_code] || 0) + num(r.con_lai_vnd); });
  let topCust = null, topShare = 0;
  Object.keys(byCust).forEach((k) => { const sh = arOpen ? byCust[k] / arOpen : 0; if (sh > topShare) { topShare = sh; topCust = k; } });
  const limitTotal = num(c.han_muc_tong_vnd), unused = num(c.han_muc_chua_dung_vnd);
  const gm = num(c.loi_nhuan_gop_pct), opexR = num(c.chi_phi_van_hanh_tren_doanh_thu);
  const lossOrders = ctx.so.filter((o) => num(o.chi_phi_thuc_hien_vnd) > num(o.gia_tri_hop_dong_vnd));
  return {
    gm, opexR, structural: gm < opexR, rev12, cogs12, arOpen, arOver, apOpen, apOver,
    dso: rev12 ? Math.round((arOpen / rev12) * 365) : null, dpo: cogs12 ? Math.round((apOpen / cogs12) * 365) : null,
    cic: num(c.nhom_no_cic), overdue: num(c.no_qua_han) === 1, debt: num(c.du_no_hien_huu_vnd), limitTotal, unused,
    limitUsed: limitTotal ? (limitTotal - unused) / limitTotal : null, limitRate: num(c.lai_suat_han_muc_hien_huu),
    collateral: c.loai_tsbd, collateralValue: num(c.gia_tri_tsbd_vnd), topCust, topShare, lossOrders,
    months: mf.map((r) => ({ m: r.thang, rev: num(r.doanh_thu_vnd), cogs: num(r.gia_von_vnd), opex: num(r.chi_phi_van_hanh_vnd), ebitda: num(r.ebitda_vnd) })),
  };
}

// [ASM §6.2-Analyze] name each cause with evidence from the data
function causes(c, cf, an, ctx) {
  const out = [];
  if (cf.status === 'ok') return out;
  const winEnd = cf.lastNeg ? cf.weeks[cf.lastNeg - 1].end : (cf.thinWeeks.length ? cf.weeks[cf.thinWeeks[cf.thinWeeks.length - 1] - 1].end : cf.weeks[12].end);
  if (an.arOver > 0) {
    const n = ctx.arOpen.filter((r) => r.trang_thai === 'qua_han').length;
    out.push({ k: 'Thu tiền chậm', ev: n + ' hóa đơn phải thu quá hạn, còn ' + vnd(an.arOver), src: 'accounts_receivable.trang_thai = qua_han' });
  }
  if (num(c.chi_phi_don_hang_vnd) > 0 && ctx.order) out.push({ k: 'Chi trước cho đơn hàng', ev: 'Đơn ' + ctx.order.order_id + ' cần ' + vnd(num(ctx.order.chi_phi_thuc_hien_vnd)) + ', thu tiền ' + dmy(ctx.order.ngay_thu_tien_du_kien), src: 'sales_orders (' + ctx.order.order_id + ')' });
  if (c.loai_tsbd === 'hang_ton' && c.ma_nganh.indexOf('phan_phoi') >= 0) out.push({ k: 'Nhập hàng trước mùa bán', ev: 'Tồn kho làm TSBĐ ' + vnd(an.collateralValue) + '; ngành ' + c.nganh, src: 'working_capital_cases.loai_tsbd, gia_tri_tsbd_vnd' });
  const apDue = ctx.apOpen.filter((r) => toN(r.han_thanh_toan) <= toN(winEnd));
  if (apDue.length) out.push({ k: 'Trả nhà cung cấp dồn vào kỳ thiếu', ev: apDue.length + ' hóa đơn phải trả đến hạn trước ' + dmy(winEnd) + ', tổng ' + vnd(apDue.reduce((s, r) => s + num(r.con_lai_vnd), 0)), src: 'accounts_payable.han_thanh_toan' });
  if (an.structural) out.push({ k: 'Biên gộp không đủ bù chi phí vận hành', ev: 'Biên gộp ' + pct(an.gm) + ' < chi phí vận hành/doanh thu ' + pct(an.opexR), src: 'working_capital_cases.loi_nhuan_gop_pct, chi_phi_van_hanh_tren_doanh_thu' });
  if (an.lossOrders.length) out.push({ k: 'Đơn hàng lỗ', ev: an.lossOrders.map((o) => o.order_id + ': chi ' + vnd(num(o.chi_phi_thuc_hien_vnd)) + ' > giá trị ' + vnd(num(o.gia_tri_hop_dong_vnd))).join('; '), src: 'sales_orders.chi_phi_thuc_hien_vnd > gia_tri_hop_dong_vnd' });
  if (an.limitUsed != null && an.limitUsed > 0.95) out.push({ k: 'Hạn mức hiện có gần hết', ev: 'Đã dùng ' + pct(an.limitUsed) + ', còn ' + vnd(an.unused), src: 'han_muc_tong_vnd, han_muc_chua_dung_vnd' });
  return out;
}

function nonLoan(c, cf, an, ctx) {
  if (cf.status === 'ok') return [];
  const out = [];
  const winEnd = cf.lastNeg ? cf.weeks[cf.lastNeg - 1].end : cf.weeks[Math.min(cf.weeks.length, 13) - 1].end;
  if (an.arOver > 0) out.push({ k: 'Thu nợ quá hạn', amount: an.arOver, detail: 'Đòi ' + ctx.arOpen.filter((r) => r.trang_thai === 'qua_han').length + ' hóa đơn quá hạn', src: 'accounts_receivable (qua_han)' });
  const early = ctx.arOpen.filter((r) => r.trang_thai !== 'qua_han' && toN(r.ngay_thu_du_kien) > toN(cf.critical || winEnd)).sort((a, b) => num(b.con_lai_vnd) - num(a.con_lai_vnd))[0];
  if (early) out.push({ k: 'Xin khách thu sớm hoặc ứng trước', amount: num(early.con_lai_vnd), detail: early.invoice_id + ' của ' + early.customer_code + ', dự kiến thu ' + dmy(early.ngay_thu_du_kien), src: 'accounts_receivable (' + early.invoice_id + ')' });
  const ap = ctx.apOpen.filter((r) => toN(r.han_thanh_toan) <= toN(winEnd)).sort((a, b) => num(b.con_lai_vnd) - num(a.con_lai_vnd));
  if (ap.length) out.push({ k: 'Xin nhà cung cấp giãn hạn', amount: num(ap[0].con_lai_vnd), detail: ap[0].bill_id + ' của ' + ap[0].supplier_code + ', hạn ' + dmy(ap[0].han_thanh_toan), src: 'accounts_payable (' + ap[0].bill_id + ')' });
  out.push({ k: 'Góp thêm vốn chủ', amount: null, detail: 'Dữ liệu không có số tiền vốn chủ; chủ tự xoay được ' + num(c.so_ngay_co_the_tu_xoay) + ' ngày', src: 'working_capital_cases.so_ngay_co_the_tu_xoay' });
  out.push({ k: 'Dời hoặc cắt khoản chi chưa bắt buộc', amount: null, detail: 'Rà chi vận hành tháng ' + vnd(cf.opex) + ' cùng khách', src: 'working_capital_cases.chi_phi_van_hanh_thang_vnd' });
  return out.map((x) => Object.assign(x, { confirm: 'Cần khách xác nhận' }));
}

const DOCS = {
  han_muc_san_co: [],
  thau_chi: [['Giấy tờ tài sản bảo đảm (nếu có)', 'Khách nộp; ngân hàng định giá']],
  vay_von_luu_dong: [['Giấy tờ tài sản bảo đảm (nếu có)', 'Khách nộp; ngân hàng định giá']],
  bao_thanh_toan: [['Hóa đơn của khoản phải thu', 'Ngân hàng tra hóa đơn điện tử'], ['Xác nhận công nợ của bên mua', 'Bên mua ký']],
  tai_tro_don_hang: [['Hợp đồng hoặc đơn hàng đã ký', 'Khách nộp'], ['Báo giá hoặc hợp đồng nhà cung cấp nhận tiền', 'Khách nộp']],
  tai_tro_chuoi: [['Xác nhận tham gia chương trình của bên mua', 'Bên mua, ngân hàng']],
  xuat_khau: [['Bộ chứng từ xuất khẩu; hợp đồng hoặc L/C', 'Khách nộp']],
  nong_nghiep: [['Giấy tờ đất hoặc kho nông sản; kế hoạch vụ', 'Khách nộp']],
  tmdt: [['Báo cáo doanh thu chờ đối soát từ sàn', 'Khách tải từ sàn']],
  fintech: [],
};
const WHO = { dk_kd: 'Khách nộp', dk_hkd: 'Khách nộp', uy_quyen_cic: 'Khách ký; ngân hàng tự tra CIC', to_khai_thue: 'Khách nộp', sao_ke: 'Ngân hàng tự lấy nếu mở tài khoản tại đó', bctc: 'Khách nộp' };

function checklist(c, d, prod) {
  const items = (d.docs || []).filter((r) => r.sme_id === c.sme_id).map((r) => ({ name: r.ten_ho_so, have: r.trang_thai === 'co_san', who: WHO[r.ma_ho_so] || 'Khách nộp', kind: 'Chung', src: 'credit_file_items (' + r.ma_ho_so + ')' }));
  if (prod) {
    items.push({ name: 'Phương án sử dụng vốn', have: false, who: 'Khách; Bizziz soạn nháp', kind: 'Riêng (ASSUMPTION)', src: '4. DATA_MAPPING mục 9' });
    (DOCS[prod.group] || []).forEach((x) => items.push({ name: x[0], have: false, who: x[1], kind: 'Riêng (ASSUMPTION)', src: '4. DATA_MAPPING mục 9' }));
  }
  return items;
}

// Full dossier for one case. [ASM §6.2] [ASM §6.3] [ASM §2-Q4]
function evaluate(c, d, over) {
  const P = params(over);
  const rows = (d.weekly || []).filter((r) => r.sme_id === c.sme_id);
  const cf = cashflow(c, rows, P);
  const ctx = buildCtx(c, d, cf);
  const an = analysis(c, d, cf, ctx);
  const evals = (d.products || []).map((p) => evalProduct(c, p, cf, ctx, P));
  const inScope = evals.filter((e) => !e.fails.some((f) => f.code === '§AppA-1' && f.text.indexOf('phạm vi') >= 0));
  const eligible = rank(inScope.filter((e) => e.eligible));
  const excluded = inScope.filter((e) => !e.eligible);
  const feasible = eligible.filter((e) => e.feasible);
  const notFeasible = eligible.filter((e) => !e.feasible);
  // Gate [ASM §2-Q4]: structural loss, no repayment source, funding a loss order
  const gate = [];
  if (cf.need > 0 && an.gm < an.opexR - P.structuralPP && cf.need > cf.opex) gate.push({ k: 'Lỗ cơ cấu', ev: 'Biên gộp ' + pct(an.gm) + ' thấp hơn chi phí vận hành/doanh thu ' + pct(an.opexR) + ' quá ' + (P.structuralPP * 100).toString().replace('.', ',') + ' điểm %, nhu cầu ' + vnd(cf.need) + ' > 1 tháng chi phí ' + vnd(cf.opex) + '. Vay chỉ kéo dài khoản lỗ.' });
  if (cf.need > 0 && !cf.returnsPositive) gate.push({ k: 'Không có nguồn trả nợ', ev: 'Số dư không trở lại dương trong 26 tuần.' });
  if (cf.need > 0 && an.lossOrders.length) gate.push({ k: 'Vay để làm đơn lỗ', ev: an.lossOrders.map((o) => o.order_id + ' chi ' + vnd(num(o.chi_phi_thuc_hien_vnd)) + ' > giá trị ' + vnd(num(o.gia_tri_hop_dong_vnd))).join('; ') });
  let type, top = null;
  if (cf.need === 0) type = cf.status === 'thin' ? 'none_thin' : 'none';
  else if (gate.length) type = 'no_borrow';
  else {
    top = feasible.find((e) => e.cover >= P.loanCover) || null;
    if (top) type = 'borrow';
    else { top = feasible.find((e) => e.cover >= P.partialCover) || null; type = top ? 'partial' : 'not_eligible'; }
  }
  // VPBank alternative for market cases [ASM §6.3]
  let vpb = null;
  if (c.pham_vi_tu_van === 'thi_truong') {
    const lead = top || feasible[0] || eligible[0] || null;
    if (lead && !lead.isVPB) {
      const v = evals.filter((e) => e.isVPB && !e.fails.some((f) => f.text.indexOf('phạm vi') >= 0));
      const best = rank(v.filter((e) => e.eligible))[0];
      if (best) vpb = { status: 'eligible', e: best, lead, better: whatMakesBetter(best, lead) };
      else if (v.length) vpb = { status: 'blocked', e: v[0], lead, blockers: v[0].fails };
    }
  }
  const nl = nonLoan(c, cf, an, ctx);
  const docs = type === 'borrow' || type === 'partial' ? checklist(c, d, top) : type === 'not_eligible' ? checklist(c, d, notFeasible[0] || null) : checklist(c, d, null);
  const conditional = type === 'not_eligible' ? conditionalAdvice(eligible, excluded) : [];
  return { c, P, cf, an, ctx, evals, eligible, excluded, feasible, notFeasible, gate, type, top, vpb, nonLoan: nl, docs, causes: causes(c, cf, an, ctx), conditional, remaining: top ? Math.max(0, cf.need - top.amount) : cf.need };
}

function whatMakesBetter(v, lead) {
  const out = [];
  if (v.cost != null && lead.cost != null && v.cost > lead.cost) {
    const be = v.amount > 0 && v.useDays ? (lead.cost - v.feeAmt) / (v.amount * v.useDays / 365) : null;
    out.push('Chi phí ước tính cao hơn ' + vnd(v.cost - lead.cost) + (be != null && be > 0 ? '; trở thành lựa chọn tốt hơn nếu lãi suất VPBank báo thực tế từ ' + pct(be) + '/năm trở xuống.' : '.'));
  }
  if (v.amount < lead.amount) out.push('Phủ ít hơn ' + vnd(lead.amount - v.amount) + '.');
  if (v.speed > lead.speed) out.push('Giải ngân chậm hơn ' + (v.speed - lead.speed) + ' ngày.');
  if (v.amount > lead.amount) out.push('Tốt hơn nếu cần vượt trần ' + vnd(lead.amount) + ' của lựa chọn đầu.');
  if (!out.length) out.push('Tương đương lựa chọn đầu trên các tiêu chí chính.');
  return out;
}

function conditionalAdvice(eligible, excluded) {
  const out = [];
  eligible.filter((e) => !e.feasible && e.why.length).slice(0, 3).forEach((e) => out.push(e.id + ': ' + e.why[0]));
  excluded.filter((e) => e.fails.length === 1 && ['§AppA-7', '§AppA-8', '§AppA-6'].indexOf(e.fails[0].code) >= 0).slice(0, 2).forEach((e) => out.push('Đủ điều kiện ' + e.id + ' nếu khắc phục: ' + e.fails[0].text.toLowerCase() + ' (' + e.fails[0].code + ')'));
  return out;
}

function vnd(x) {
  if (x == null || isNaN(x)) return 'N/A';
  const s = Math.round(x).toString();
  const neg = s[0] === '-';
  const body = (neg ? s.slice(1) : s).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + body + ' ₫';
}
function short(x) {
  if (x == null || isNaN(x)) return 'N/A';
  const a = Math.abs(x), sg = x < 0 ? '−' : '';
  if (a < 500) return '0';
  if (a >= 1e9) return sg + (Math.round(a / 1e7) / 100).toString().replace('.', ',') + ' tỷ';
  if (a >= 1e6) return sg + Math.round(a / 1e6) + ' tr';
  return sg + Math.round(a / 1e3) + ' nghìn';
}
function dmy(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '—'; }

return { DEFAULTS, params, cashflow, appA, evaluate, rank, vnd, short, dmy, pct, toN, toD };
