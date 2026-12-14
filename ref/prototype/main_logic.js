class Component extends DCLogic {
  constructor(...a) {
    super(...a);
    const p = (a && a[0]) || this.props || {};
    this._presetDone = this.hasPreset(p);
    this.state = this.preset(this.seed(), p);
  }

  componentDidMount() {
    if (typeof window !== 'undefined') {
      this._onResize = () => this.setState({ vw: window.innerWidth });
      window.addEventListener('resize', this._onResize);
    }
    if (!this._presetDone && this.hasPreset(this.props)) {
      this._presetDone = true;
      this.setState(this.preset(this.state, this.props));
    }
  }

  componentWillUnmount() {
    if (this._t) clearInterval(this._t);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
  }

  hasPreset(p) {
    return !!(p && (p.startRole || p.startScreen || p.startCase || p.startStatus || p.startParams || p.startSubmit || p.startAsk));
  }

  // Props open the prototype on a given role, screen and case (used by the per-screen artboards).
  preset(s, p) {
    if (!p) return s;
    const out = Object.assign({}, s, { cs: Object.assign({}, s.cs) });
    if (p.startCase && out.cs[p.startCase]) out.caseId = p.startCase;
    if (p.startStatus) {
      const st = p.startStatus;
      const RM = 'RM Tuấn (RM-07)';
      const reviewed = st === 'approved' || st === 'returned';
      let patch;
      if (st === 'consented') patch = { consentAt: '08:41 03/12', confirmedAt: '', run: 'idle', step: 0, status: 'none', reviewer: '', reviewedAt: '', reason: '' };
      else if (st === 'running') patch = { consentAt: '08:41 03/12', confirmedAt: '08:52 03/12', run: 'running', step: 6, status: 'none', reviewer: '', reviewedAt: '', reason: '' };
      else if (st === 'none') patch = { consentAt: '', confirmedAt: '', run: 'idle', step: 0, status: 'none', reviewer: '', reviewedAt: '', reason: '' };
      else patch = {
        consentAt: '08:41 03/12', confirmedAt: '08:52 03/12', run: 'done', step: 10, status: st,
        reviewer: reviewed ? RM : '', reviewedAt: reviewed ? '10:15 03/12' : '',
        reason: st === 'returned' ? 'Xin xác nhận lại nguồn trả nợ trước khi gửi khách' : '',
      };
      out.cs[out.caseId] = Object.assign({}, out.cs[out.caseId], patch);
    }
    if (p.startRole) out.role = p.startRole;
    if (p.startScreen) {
      const OLD = { m1: 'connect', m2: 'check', m3: 'cash', m4: 'plan', m5: 'plan', m6: 'docs' };
      const k = OLD[p.startScreen] || p.startScreen;
      if (out.role === 'rm') { if (k === 'r1' || k === 'r2') out.rm = k; }
      else if (out.role === 'ops') { if (k === 'params' || k === 'tests' || k === 'log') out.ops = k; }
      else if (['welcome', 'connect', 'check', 'analyzing', 'home', 'cash', 'plan', 'docs', 'ask'].indexOf(k) >= 0) out.kh = k;
    }
    if (p.startParams) { try { out.over = JSON.parse(p.startParams); } catch (e) { out.over = {}; } }
    if (p.startSubmit) out.over = Object.assign({}, out.over, { submitDate: p.startSubmit });
    if (p.startAsk) out.askLog = String(p.startAsk).split(',').map((x) => x.trim()).filter(Boolean);
    return out;
  }

  eng() {
    if (!this._e) this._e = (function () { /*__ENGINE__*/ })();
    return this._e;
  }

  ds() {
    if (!this._d) this._d = /*__DATA__*/;
    return this._d;
  }

  now() {
    const d = new Date();
    const p = (n) => (n < 10 ? '0' : '') + n;
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1);
  }

  seed() {
    const base = (status, extra) => Object.assign({
      consentAt: status === 'none' ? '' : '08:41 03/12', scopes: { cic: true, acct: true, inv: true },
      confirmedAt: status === 'none' ? '' : '08:52 03/12', flag: '', submitDate: '',
      run: status === 'none' ? 'idle' : 'done', step: status === 'none' ? 0 : 10, status,
      reason: '', reviewer: '', reviewedAt: '', rmNote: '', edits: [], ready: {}, acts: {}, seen: {},
    }, extra || {});
    const RM = 'RM Tuấn (RM-07)';
    const cs = {
      SME0009: base('none'),
      SME1091: base('pending'),
      SME0007: base('pending'),
      SME1136: base('approved', { reviewer: RM, reviewedAt: '10:15 03/12' }),
      SME1123: base('pending'),
      SME0119: base('approved', { reviewer: RM, reviewedAt: '11:02 03/12' }),
      SME1301: base('returned', { reviewer: RM, reviewedAt: '11:20 03/12', reason: 'Hộ kinh doanh: xin xác nhận lại nguồn trả nợ trước khi gửi khách' }),
    };
    const log = [];
    const add = (t, id, who, what) => log.unshift({ t, id, who, what });
    ['SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301'].forEach((id) => {
      add('08:41 03/12', id, 'Chủ SME', 'Đồng ý tra CIC và dùng dữ liệu (CIC, tài khoản, hóa đơn)');
      add('08:52 03/12', id, 'Kế toán', 'Xác nhận số liệu, bắt đầu phân tích');
      add('08:53 03/12', id, 'Bizziz', 'Soạn xong Hồ sơ tư vấn: Nháp → Chờ RM duyệt');
    });
    add('10:15 03/12', 'SME1136', RM, 'Duyệt lời tư vấn');
    add('11:02 03/12', 'SME0119', RM, 'Duyệt lời tư vấn');
    add('11:20 03/12', 'SME1301', RM, 'Trả lại: xin xác nhận lại nguồn trả nợ');
    return {
      role: 'kh', kh: 'welcome', rm: 'r1', ops: 'params', caseId: 'SME0009', cs, over: {}, log,
      vw: typeof window !== 'undefined' ? window.innerWidth : 1440, r2tab: 'health', frame: 'phone',
      trace: null, askLog: [], rmFilter: 'all', returnDraft: '', noteDraft: '', flagDraft: '', showFlag: false, showReturn: false, toast: '',
      showAllWeeks: false, showExcluded: false, showDataUse: false,
    };
  }

  apply(id, patch, entries, extra) {
    const s = this.state;
    const cs = Object.assign({}, s.cs);
    if (id && patch) cs[id] = Object.assign({}, cs[id], patch);
    const t = this.now();
    const log = (entries || []).map((e) => Object.assign({ t, id: id || s.caseId }, e)).reverse().concat(s.log).slice(0, 300);
    this.setState(Object.assign({ cs, log }, extra || {}));
  }

  runAgent(id, rerun) {
    if (this._t) clearInterval(this._t);
    const first = rerun
      ? [{ who: 'Bizziz', what: 'Chạy lại theo lý do RM trả lại (Trả lại → Nháp)' }]
      : [{ who: 'Kế toán', what: 'Xác nhận số liệu, bắt đầu phân tích' }];
    const here = () => this.state.caseId === id && this.state.role === 'kh';
    this.apply(id, { run: 'running', step: 0, status: rerun ? 'draft' : 'none', confirmedAt: this.now(), reviewer: '', reviewedAt: '', reason: '' }, first,
      Object.assign({ trace: null }, here() ? { kh: 'analyzing' } : {}));
    this._t = setInterval(() => {
      const cur = this.state.cs[id];
      const step = (cur ? cur.step : 0) + 1;
      if (step >= 10) {
        clearInterval(this._t);
        this._t = null;
        const go = here() ? { kh: 'home', toast: 'Bizziz đã phân tích xong và gửi lời tư vấn cho chuyên viên VPBank.' } : {};
        this.apply(id, { run: 'done', step: 10, status: 'pending' }, [{ who: 'Bizziz', what: 'Soạn xong Hồ sơ tư vấn: Nháp → Chờ RM duyệt' }], go);
      } else {
        this.apply(id, { step }, []);
      }
    }, 360);
  }

  bestScreen(st) {
    if (!st.consentAt) return 'welcome';
    if (st.run === 'idle') return 'check';
    if (st.run === 'running') return 'analyzing';
    if (st.status === 'approved') return 'plan';
    return 'home';
  }

  renderVals() {
    const E = this.eng();
    const D = this.ds();
    const S = this.state;
    const id = S.caseId;
    const st = S.cs[id];
    const results = {};
    D.cases.forEach((c) => {
      const sd = S.cs[c.case_id].submitDate;
      results[c.case_id] = E.evaluate(c, D, Object.assign({}, S.over, sd ? { submitDate: sd } : {}));
    });
    if (!this._def) {
      this._def = {};
      D.cases.forEach((c) => { this._def[c.case_id] = E.evaluate(c, D, {}); });
    }
    const r = results[id];
    const c = r.c;
    const cf = r.cf;
    const an = r.an;
    const P = r.P;
    const sh = E.short, vnd = E.vnd, dmy = E.dmy, pct = E.pct;
    const self = this;
    const set = (patch) => () => self.setState(patch);

    const TAG = { SME0009: 'S1', SME1091: 'S2', SME0007: 'S3', SME1136: 'S4', SME1123: 'E1', SME0119: 'E2', SME1301: 'E3' };
    const TITLE = {
      SME0009: 'Thiếu tiền, nhiều phương án', SME1091: 'Tư vấn trong phạm vi VPBank', SME0007: 'Không nên vay',
      SME1136: 'Đơn may cần vốn kịp 23/12', SME1123: 'Đơn hàng lỗ', SME0119: 'Không thiếu tiền, vùng mỏng', SME1301: 'Hộ kinh doanh',
    };
    const STATUS = {
      none: ['Chưa có hồ sơ tư vấn', '#6C6861', '#ECE9E3'], draft: ['Nháp', '#365A88', '#E5EBF3'],
      pending: ['Chờ RM duyệt', '#8A5A00', '#FBF0D6'], approved: ['Đã duyệt lời tư vấn', '#2B6E44', '#E6F0E7'],
      returned: ['Trả lại', '#A63F32', '#F6E6E1'],
    };
    const TYPE = {
      borrow: ['Vay', '#2B6E44', '#E6F0E7'], partial: ['Vay một phần', '#8A5A00', '#FBF0D6'],
      no_borrow: ['Không nên vay', '#A63F32', '#F6E6E1'], not_eligible: ['Chưa đủ điều kiện vay', '#A63F32', '#F6E6E1'],
      none: ['Không thiếu tiền', '#2B6E44', '#E6F0E7'], none_thin: ['Không thiếu tiền, có vùng mỏng', '#365A88', '#E5EBF3'],
    };
    const BASIS = { cong_khai: 'Công khai', mot_phan_cong_khai: 'Một phần công khai', theo_han_muc_da_cap: 'Theo hạn mức đã cấp', minh_hoa: 'Minh họa' };
    const COLL = { khong: 'Không', tuy_chon: 'Tùy chọn', cung: 'Tài sản cứng', hang_ton: 'Hàng tồn/tài sản', dat_nong_nghiep: 'Tài sản nông nghiệp' };
    const isPlan = ['no_borrow', 'none', 'none_thin'].indexOf(r.type) >= 0;

    const fig = (label, text, src, calc) => ({ text, open: () => self.setState({ trace: { label, text, src, calc } }) });
    const weekLabel = (k) => (k ? 'T' + k + ' (' + dmy(cf.weeks[k - 1].start).slice(0, 5) + '–' + dmy(cf.weeks[k - 1].end).slice(0, 5) + ')' : 'Không có');

    // ---------- navigation ----------
    const role = S.role;
    const isKH = role === 'kh', isRM = role === 'rm', isOps = role === 'ops';
    const ROLES = [['kh', 'Chủ doanh nghiệp'], ['rm', 'Chuyên viên VPBank'], ['ops', 'Vận hành']];
    const tabs = ROLES.map((x) => ({
      label: x[1], on: role === x[0],
      pick: () => self.setState({ role: x[0], trace: null, toast: '', showReturn: false, kh: x[0] === 'kh' ? self.bestScreen(S.cs[id]) : S.kh }),
      bg: role === x[0] ? '#F7F5F0' : 'transparent', fg: role === x[0] ? '#23221F' : '#D9D5CC',
    }));
    const plain = (cur, k, go) => ({ go, on: cur === k, bg: cur === k ? '#FFFFFF' : 'transparent', bd: cur === k ? '#DEDAD2' : 'transparent', fg: cur === k ? '#23221F' : '#46433E', locked: false });
    const pendingCount = Object.keys(S.cs).filter((k) => S.cs[k].status === 'pending').length;
    const rnav = { r1: plain(S.rm, 'r1', set({ rm: 'r1', trace: null })), r2: plain(S.rm, 'r2', set({ rm: 'r2', trace: null })), pending: pendingCount };
    const onav = { params: plain(S.ops, 'params', set({ ops: 'params' })), tests: plain(S.ops, 'tests', set({ ops: 'tests' })), log: plain(S.ops, 'log', set({ ops: 'log' })) };

    const seeReco = (s) => s === 'approved';
    const lay = (this.props && this.props.layout) || 'auto';
    const mobile = lay === 'mobile' || (lay !== 'desktop' && S.vw < 760);
    const demoBar = !(this.props && this.props.demoBar === 'off');
    const framed = isKH && !mobile && demoBar && S.frame === 'phone';
    const phoneApp = isKH && (mobile || framed);

    // Customer app: the screen actually shown, after the gates (consent, analysis, RM review).
    const MAIN = ['home', 'cash', 'plan', 'docs', 'ask'];
    let ks = S.kh;
    if (MAIN.indexOf(ks) >= 0 && st.run !== 'done') ks = st.run === 'running' ? 'analyzing' : st.consentAt ? 'check' : 'welcome';
    if (ks === 'analyzing' && st.run === 'idle') ks = st.consentAt ? 'check' : 'welcome';
    if (ks === 'analyzing' && st.run === 'done') ks = 'home';
    if (ks === 'check' && !st.consentAt) ks = 'connect';
    if (ks === 'docs' && !seeReco(st.status)) ks = 'plan';
    const inMain = MAIN.indexOf(ks) >= 0;
    const khGo = (k) => () => self.apply(id, { seen: Object.assign({}, S.cs[id].seen, { [k]: true }) }, [], { kh: k, trace: null, toast: '' });

    const scr = {
      r1: isRM && S.rm === 'r1', r2: isRM && S.rm === 'r2', params: isOps && S.ops === 'params', tests: isOps && S.ops === 'tests', log: isOps && S.ops === 'log',
    };
    // On a phone, R2 shows one analysis section at a time (tabs), so the RM is not scrolling 10,000 px.
    const r2tab = S.r2tab || 'health';
    const r2Show = (k) => scr.r2 && (!mobile || r2tab === k);
    scr.health = r2Show('health') && st.run === 'done';
    scr.reco = r2Show('reco') && st.run === 'done';
    scr.docs = r2Show('docs') && st.run === 'done' && !isPlan;
    scr.plan = r2Show('docs') && st.run === 'done' && isPlan;
    const r2Tabs = [['health', 'Dòng tiền'], ['reco', 'Khuyến nghị'], ['docs', isPlan ? 'Kế hoạch' : 'Giấy tờ']].map(([k, label]) => {
      const on = r2tab === k;
      return { label, on, pick: () => this.setState({ r2tab: k, trace: null }), bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#23221F' : '#625E57', sh: on ? '0 1px 2px rgba(35,34,31,.12)' : 'none' };
    });
    scr.r2wait = scr.r2 && st.run !== 'done';
    scr.r2ready = scr.r2 && st.run === 'done';

    const HEAD = {
      r1: ['Hàng đợi', 'Hồ sơ tư vấn chờ duyệt', 'Bizziz soạn lời tư vấn; chuyên viên đọc và duyệt trước khi khách thấy.', '§6.4-P1'],
      r2: ['Hàng đợi  /  ' + id, id + ' · ' + c.nganh, c.loai_hinh + ' · ' + c.tinh_thanh + ' · ' + c.so_nam_hoat_dong + ' năm · ' + c.so_nhan_su + ' nhân sự · doanh thu 12 tháng ' + sh(Number(c.doanh_thu_12_thang_vnd)) + ' · ngân hàng chính ' + c.ngan_hang_chinh, '§6.4-P1 · §AppC-N12'],
      params: ['Vận hành', 'Tham số', 'Đổi một tham số, cả 7 hồ sơ tính lại ngay.', '§5.3 · §8.1'],
      tests: ['Vận hành', 'Kiểm thử và bảo vệ', 'Bài kiểm tự chạy trên engine đang dùng.', '§Crit-MVP · §6.4'],
      log: ['Vận hành', 'Nhật ký', 'Ai làm gì, lúc nào, trên hồ sơ nào.', '§6.4-P1 · §6.4-P5'],
    };
    const hk = isRM ? S.rm : S.ops;
    const head = isKH ? { crumb: '', title: '', sub: '', code: '' } : { crumb: HEAD[hk][0], title: HEAD[hk][1], sub: HEAD[hk][2], code: 'ASM ' + HEAD[hk][3] };

    // ---------- case bar ----------
    const pickCase = (cid) => {
      const s = S.cs[cid];
      self.setState({ caseId: cid, kh: self.bestScreen(s), trace: null, askLog: [], toast: '', showReturn: false, showFlag: false, returnDraft: '', noteDraft: '', flagDraft: '', showAllWeeks: false, showExcluded: false, showDataUse: false });
    };
    const caseChips = D.cases.map((x) => {
      const s = S.cs[x.case_id];
      const on = x.case_id === id;
      return {
        id: x.case_id, tag: TAG[x.case_id], status: STATUS[s.status][0], dot: STATUS[s.status][1],
        bg: on ? '#FFFFFF' : 'transparent', bd: on ? '#837F78' : '#DEDAD2', pick: () => pickCase(x.case_id),
      };
    });
    const yrs = Number(c.so_nam_hoat_dong);
    const cur = {
      id, tag: TAG[id], title: TITLE[id], scope: c.pham_vi_tu_van === 'chi_vpbank' ? 'Chỉ VPBank' : 'Thị trường',
      status: STATUS[st.status][0], sFg: STATUS[st.status][1], sBg: STATUS[st.status][2],
    };

    // ---------- M1 ----------
    const sc = st.scopes;
    const togg = (k) => (e) => self.apply(id, { scopes: Object.assign({}, sc, { [k]: !!e.target.checked }) }, []);
    const m1 = {
      cic: sc.cic, acct: sc.acct, inv: sc.inv, togCic: togg('cic'), togAcct: togg('acct'), togInv: togg('inv'),
      can: sc.cic && sc.acct && sc.inv && !st.consentAt, cannot: !(sc.cic && sc.acct && sc.inv && !st.consentAt), done: !!st.consentAt, at: st.consentAt,
      need: !(sc.cic && sc.acct && sc.inv) && !st.consentAt,
      give: () => self.apply(id, { consentAt: self.now() }, [{ who: 'Chủ SME', what: 'Đồng ý tra CIC và dùng dữ liệu (CIC, tài khoản, hóa đơn)' }], { kh: 'check' }),
      next: khGo('check'),
    };

    // ---------- M2 ----------
    const arN = r.ctx.arOpen.length, arO = r.ctx.arOpen.filter((x) => x.trang_thai === 'qua_han').length;
    const apN = r.ctx.apOpen.length, apO = r.ctx.apOpen.filter((x) => x.trang_thai === 'qua_han').length;
    const ord = r.ctx.so;
    const confirmRows = [
      { k: 'Tiền khả dụng hôm nay B(0)', v: fig('Tiền khả dụng B(0)', vnd(cf.b0), 'working_capital_cases.tien_kha_dung_vnd · ' + id, 'Lấy trực tiếp') },
      { k: 'Phải thu còn mở (' + arN + ' hóa đơn, ' + arO + ' quá hạn)', v: fig('Phải thu còn mở', vnd(an.arOpen), 'accounts_receivable.con_lai_vnd · ' + arN + ' dòng của ' + id, 'Tổng con_lai_vnd > 0') },
      { k: 'Phải trả còn mở (' + apN + ' hóa đơn, ' + apO + ' quá hạn)', v: fig('Phải trả còn mở', vnd(an.apOpen), 'accounts_payable.con_lai_vnd · ' + apN + ' dòng của ' + id, 'Tổng con_lai_vnd > 0') },
      { k: 'Đơn hàng đã ký, chưa giao (' + ord.length + ')', v: fig('Đơn hàng đã ký', ord.length ? vnd(ord.reduce((s2, o) => s2 + Number(o.gia_tri_hop_dong_vnd), 0)) : 'Không có', 'sales_orders.gia_tri_hop_dong_vnd · ' + id, 'Tổng giá trị hợp đồng') },
      { k: 'Hạn mức tổng / còn trống', v: fig('Hạn mức', sh(an.limitTotal) + ' / ' + sh(an.unused), 'working_capital_cases.han_muc_tong_vnd, han_muc_chua_dung_vnd', 'Đã dùng ' + pct(an.limitUsed || 0)) },
      { k: 'Dư nợ hiện hữu', v: fig('Dư nợ hiện hữu', vnd(an.debt), 'working_capital_cases.du_no_hien_huu_vnd', 'Lấy trực tiếp') },
      { k: 'Nhóm nợ CIC · nợ quá hạn', v: fig('CIC', 'Nhóm ' + an.cic + ' · ' + (an.overdue ? 'có' : 'không'), 'working_capital_cases.nhom_no_cic, no_qua_han (tra CIC giả lập)', 'Lấy trực tiếp') },
      { k: 'Tài sản bảo đảm', v: fig('Tài sản bảo đảm', an.collateral === 'khong' ? 'Không có' : an.collateral.replace(/_/g, ' ') + ' · ' + sh(an.collateralValue), 'working_capital_cases.loai_tsbd, gia_tri_tsbd_vnd', 'Lấy trực tiếp') },
    ];
    const docRows = (D.docs || []).filter((d) => d.sme_id === id).map((d) => ({ name: d.ten_ho_so, have: d.trang_thai === 'co_san', label: d.trang_thai === 'co_san' ? 'Có sẵn' : 'Thiếu', fg: d.trang_thai === 'co_san' ? '#2B6E44' : '#A63F32', bg: d.trang_thai === 'co_san' ? '#E6F0E7' : '#F6E6E1' }));
    const STEPS = [
      ['Ghi consent', 'Đồng ý lúc ' + (st.consentAt || '—')],
      ['Phân tích vị thế tiền', arN + ' phải thu mở, ' + apN + ' phải trả mở, ' + r.causes.length + ' nguyên nhân có bằng chứng'],
      ['Dự báo 26 tuần', 'B(k) thấp nhất ' + sh(cf.minB) + ' ở T' + cf.minWeek + '; buffer ' + sh(cf.buffer) + ' tính riêng'],
      ['Lọc Phụ lục A', (r.eligible.length + r.excluded.length) + ' sản phẩm trong phạm vi: ' + r.eligible.length + ' đủ điều kiện, ' + r.excluded.length + ' bị loại'],
      ['Kiểm khả thi', r.feasible.length + ' khả thi cho nhu cầu ' + sh(cf.need)],
      ['Xếp hạng', r.feasible.length ? 'Đứng đầu: ' + r.feasible[0].id : 'Không có phương án vay khả thi'],
      ['Cổng "có nên vay"', r.gate.length ? 'Chặn: ' + r.gate.map((g) => g.k).join(', ') : 'Không chặn'],
      ['Phạm vi và phương án VPBank', c.pham_vi_tu_van === 'chi_vpbank' ? 'Chỉ xét sản phẩm VPBank' : r.vpb ? 'Có khối phương án VPBank' : 'Không cần khối VPBank'],
      ['Soạn khuyến nghị và checklist', TYPE[r.type][0]],
      ['Gửi RM duyệt', 'Nháp → Chờ RM duyệt'],
    ];
    const runSteps = STEPS.map((x, i) => {
      const state = st.run === 'done' || i < st.step ? 'done' : st.run === 'running' && i === st.step ? 'run' : 'wait';
      return { n: i + 1, label: x[0], out: state === 'done' ? x[1] : state === 'run' ? 'Đang chạy…' : 'Chờ', dot: state === 'done' ? '#2F7A4B' : state === 'run' ? '#6043D4' : '#B5B1A8', fg: state === 'wait' ? '#6C6861' : '#23221F' };
    });
    const m2 = {
      locked: !st.consentAt, ok: !!st.consentAt, rows: confirmRows, docs: docRows,
      submitDate: st.submitDate || '', setSubmit: (e) => { const v = e.target.value; const redo = st.run === 'done'; self.apply(id, Object.assign({ submitDate: v }, redo ? { run: 'idle', step: 0, status: 'none', reviewer: '', reviewedAt: '' } : {}), [{ who: 'Kế toán', what: 'Đổi ngày nộp hồ sơ thành ' + (v ? dmy(v) : 'ngày đánh giá') + (redo ? '; cần chạy lại phân tích' : '') }]); },
      submitNote: st.submitDate ? 'Đếm ngày giải ngân từ ' + dmy(st.submitDate) : 'Trống: đếm từ ngày đánh giá 03/12/2026 (giả định A-08)',
      running: st.run === 'running', done: st.run === 'done', idle: st.run === 'idle', steps: runSteps,
      canRun: !!st.consentAt && st.run !== 'running', cannotRun: !(!!st.consentAt && st.run !== 'running'), start: () => self.runAgent(id, false),
      runLabel: st.run === 'done' ? 'Chạy lại phân tích' : 'Số liệu đúng, bắt đầu phân tích',
      showFlag: S.showFlag, toggleFlag: set({ showFlag: !S.showFlag }), flagDraft: S.flagDraft, setFlag: (e) => self.setState({ flagDraft: e.target.value }),
      sendFlag: () => { if (S.flagDraft.trim()) self.apply(id, { flag: S.flagDraft.trim() }, [{ who: 'Kế toán', what: 'Báo số liệu cần kiểm: ' + S.flagDraft.trim() }], { flagDraft: '', showFlag: false }); },
      flag: st.flag, hasFlag: !!st.flag, goM1: khGo('connect'), goM3: khGo('cash'),
    };

    // ---------- chart ----------
    const CW = 960, CH = 280, CL = 64, CR = 16, CT = 18, CB = 40;
    const vals = [cf.b0].concat(cf.weeks.map((w) => w.b));
    let lo = Math.min(0, cf.minB), hi = Math.max.apply(null, vals.concat([cf.buffer]));
    const padv = (hi - lo) * 0.08 || 1; lo -= padv; hi += padv;
    const X = (i) => CL + (i * (CW - CL - CR)) / 26;
    const Y = (v) => CT + ((hi - v) * (CH - CT - CB)) / (hi - lo);
    const f1 = (n) => Math.round(n * 10) / 10;
    const line = vals.map((v, i) => (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v))).join(' ');
    let area = 'M' + f1(X(0)) + ' ' + f1(Y(0));
    for (let i = 0; i < vals.length; i++) {
      if (i > 0 && (vals[i - 1] < 0) !== (vals[i] < 0)) {
        const t = vals[i - 1] / (vals[i - 1] - vals[i]);
        area += ' L' + f1(X(i - 1 + t)) + ' ' + f1(Y(0));
      }
      area += ' L' + f1(X(i)) + ' ' + f1(Y(Math.min(0, vals[i])));
    }
    area += ' L' + f1(X(26)) + ' ' + f1(Y(0)) + ' Z';
    let critX = -100, critOp = 0;
    if (cf.critical) {
      const cn = E.toN(cf.critical);
      const wi = cf.weeks.findIndex((w) => E.toN(w.start) <= cn && cn <= E.toN(w.end));
      if (wi >= 0) { critX = f1(X(wi + 0.5)); critOp = 1; }
    }
    const showBridge = !!r.top && (seeReco(st.status) || isRM);
    const bA = cf.firstNeg ? X(cf.firstNeg - 1) : 0;
    const bEnd = r.top && r.top.src.repay ? cf.weeks.findIndex((w) => E.toN(w.end) >= E.toN(r.top.src.repay.date)) : -1;
    const bB = bEnd >= 0 ? X(bEnd + 1) : X(26);
    const chart = {
      line, area, zeroY: f1(Y(0)), bufY: f1(Y(cf.buffer)), minX: f1(X(cf.minWeek || 0)), minY: f1(Y(cf.minB)),
      yTop: sh(hi - padv), yTopY: f1(Y(hi - padv) + 4), yBot: sh(Math.min(0, cf.minB)), yBotY: f1(Y(Math.min(0, cf.minB)) + 4), zeroTY: f1(Y(0) + 4), bufTY: f1(Y(cf.buffer) - 6),
      bufLabel: 'Buffer ' + sh(cf.buffer), critX, critOp, critTX: f1(critX + 6), critLabel: cf.critical ? 'Chi trọng yếu ' + dmy(cf.critical).slice(0, 5) : '',
      minLabel: cf.minWeek ? 'Thấp nhất ' + sh(cf.minB) + ' · T' + cf.minWeek : '', minTX: f1(X(cf.minWeek || 0) + (X(cf.minWeek || 0) > 700 ? -10 : 10)), minTY: f1(Math.min(CH - CB - 4, Y(cf.minB) + 18)), minAnchor: X(cf.minWeek || 0) > 700 ? 'end' : 'start',
      bridgeTX: f1((bA + bB) / 2), bridgeTY: f1(Y(0) - 44), bridgeLabel: showBridge ? 'Khoản tài trợ ' + sh(r.top.amount) + ' đến khi có nguồn trả' : '',
      bridge: showBridge ? 'M' + f1(bA) + ' ' + f1(Y(0)) + ' Q' + f1((bA + bB) / 2) + ' ' + f1(Y(0) - 70) + ' ' + f1(bB) + ' ' + f1(Y(0)) : 'M0 0', bridgeOp: showBridge ? 1 : 0,
      aria: 'Số dư cuối tuần B(k) 26 tuần của ' + id + ': thấp nhất ' + sh(cf.minB) + ' ở tuần ' + cf.minWeek + ', buffer ' + sh(cf.buffer) + ' vẽ riêng',
    };
    const weekChips = cf.weeks.filter((w) => w.b < cf.buffer).slice(0, 26).map((w) => ({
      k: 'T' + w.k, v: sh(w.b), fg: w.b < 0 ? '#A63F32' : '#365A88', bd: w.k === cf.minWeek ? '#A63F32' : '#DEDAD2', bg: w.k === cf.minWeek ? '#F6E6E1' : 'transparent',
      open: () => self.setState({ trace: { label: 'B(' + w.k + ') tuần ' + dmy(w.start) + '–' + dmy(w.end), text: vnd(w.b), src: 'weekly_cashflow_forecast.thu_ky_vong_vnd, chi_ky_vong_vnd · ' + id + ' tuần ' + w.k, calc: 'B(' + w.k + ') = B(' + (w.k - 1) + ') + thu ' + vnd(w.thu) + ' − chi ' + vnd(w.chi) + ' = ' + vnd(w.b) + '. Khớp cột so_du_cuoi_vnd: ' + (w.fileB === w.b ? 'có' : 'không') } }),
    }));

    // ---------- M3 health ----------
    const statusBanner = cf.status === 'deficit'
      ? { label: 'Thâm hụt thực tế', fg: '#A63F32', bg: '#F6E6E1', text: 'Số dư xuống âm từ ' + weekLabel(cf.firstNeg) + ', thấp nhất ' + sh(cf.minB) + ' ở T' + cf.minWeek + '. ' + cf.negWeeks + ' tuần âm' + (cf.returnsPositive ? ', trở lại dương sau T' + cf.lastNeg + '.' : ', không trở lại dương trong 26 tuần.') }
      : cf.status === 'thin'
        ? { label: 'Vùng mỏng', fg: '#365A88', bg: '#E5EBF3', text: 'Không tuần nào âm, nhưng ' + cf.thinWeeks.length + ' tuần số dư dưới buffer ' + sh(cf.buffer) + ' (thấp nhất ' + sh(cf.minB) + ' ở T' + cf.minWeek + '). Không phải lý do để vay.' }
        : { label: 'Không thiếu tiền', fg: '#2B6E44', bg: '#E6F0E7', text: 'Số dư luôn trên buffer trong 26 tuần.' };
    const kpis = [
      { k: 'Tiền khả dụng B(0)', f: fig('B(0)', sh(cf.b0), 'working_capital_cases.tien_kha_dung_vnd · ' + id, 'B(0) = tiền khả dụng ngày 03/12/2026'), sub: 'Ngày đánh giá 03/12', fg: '#23221F' },
      { k: 'Thâm hụt thực tế', f: fig('Thâm hụt thực tế', cf.deficit ? '−' + sh(cf.deficit) : 'Không', 'weekly_cashflow_forecast · 26 dòng của ' + id, 'min B(k) = ' + vnd(cf.minB) + ' ở T' + cf.minWeek + '; thâm hụt = −min B(k) khi âm, chưa cộng buffer'), sub: cf.deficit ? 'Thấp nhất ở T' + cf.minWeek : 'Không tuần nào âm', fg: cf.deficit ? '#A63F32' : '#23221F' },
      { k: 'Tuần âm đầu tiên', f: fig('Tuần âm đầu tiên', cf.firstNeg ? 'T' + cf.firstNeg : 'Không', 'weekly_cashflow_forecast.ngay_bat_dau', 'Tuần nhỏ nhất có B(k) < 0'), sub: cf.firstNeg ? dmy(cf.weeks[cf.firstNeg - 1].start) : '—', fg: '#23221F' },
      { k: 'Số tuần âm', f: fig('Số tuần âm', String(cf.negWeeks), 'weekly_cashflow_forecast', 'Đếm tuần có B(k) < 0'), sub: cf.lastNeg ? 'Đến T' + cf.lastNeg : '—', fg: '#23221F' },
      { k: 'Buffer an toàn', f: fig('Buffer an toàn', sh(cf.buffer), 'working_capital_cases.chi_phi_van_hanh_thang_vnd = ' + vnd(cf.opex), 'max(' + P.bufferDays + '/30 × chi phí vận hành tháng, ' + sh(P.bufferMin) + '), làm tròn nghìn (ĐỀ XUẤT)'), sub: 'Tách riêng khỏi thâm hụt', fg: '#365A88' },
      { k: 'Nhu cầu vốn', f: fig('Nhu cầu vốn', cf.need ? sh(cf.need) : '0', 'Tính từ thâm hụt thực tế và buffer', cf.need ? '−min B(k) + buffer = ' + vnd(cf.deficit) + ' + ' + vnd(cf.buffer) + ', làm tròn lên triệu = ' + vnd(cf.need) : 'Không tuần nào âm: nhu cầu vốn = 0, không đề xuất vay chỉ để lấp buffer'), sub: 'Trước khi xét sản phẩm', fg: '#23221F' },
      { k: 'Ngày chi trọng yếu', f: fig('Ngày chi trọng yếu', cf.critical ? dmy(cf.critical) : 'Không có', cf.criticalSrc, cf.criticalAssumed ? 'Dữ liệu trống: lấy ngày đầu tuần âm đầu tiên (ASSUMPTION)' : 'Lấy trực tiếp; chủ tự xoay thêm ' + c.so_ngay_co_the_tu_xoay + ' ngày'), sub: cf.criticalAssumed ? 'Giả định: dữ liệu trống' : 'Tự xoay thêm ' + c.so_ngay_co_the_tu_xoay + ' ngày', fg: '#23221F' },
    ];
    const metrics = [
      ['Biên lợi nhuận gộp', fig('Biên gộp', pct(an.gm), 'working_capital_cases.loi_nhuan_gop_pct', 'Lấy trực tiếp')],
      ['Chi phí vận hành / doanh thu', fig('Chi phí vận hành/doanh thu', pct(an.opexR), 'working_capital_cases.chi_phi_van_hanh_tren_doanh_thu', 'Lấy trực tiếp')],
      ['Lỗ cơ cấu?', fig('Lỗ cơ cấu', an.structural ? 'Có' : 'Không', 'loi_nhuan_gop_pct, chi_phi_van_hanh_tren_doanh_thu', 'Biên gộp < chi phí vận hành/doanh thu')],
      ['Phải thu mở · quá hạn', fig('Phải thu', sh(an.arOpen) + ' · ' + sh(an.arOver), 'accounts_receivable.con_lai_vnd, trang_thai', 'Tổng mở; phần trang_thai = qua_han')],
      ['Phải trả mở · quá hạn', fig('Phải trả', sh(an.apOpen) + ' · ' + sh(an.apOver), 'accounts_payable.con_lai_vnd, trang_thai', 'Tổng mở; phần trang_thai = qua_han')],
      ['DSO (ước lượng)', fig('DSO', an.dso == null ? 'N/A' : an.dso + ' ngày', 'accounts_receivable, doanh_thu_12_thang_vnd', 'Phải thu mở ÷ doanh thu 12 tháng × 365')],
      ['DPO (ước lượng)', fig('DPO', an.dpo == null ? 'N/A' : an.dpo + ' ngày', 'accounts_payable, monthly_financials.gia_von_vnd (12 tháng)', 'Phải trả mở ÷ giá vốn 12 tháng × 365')],
      ['Hạn mức đã dùng', fig('Hạn mức đã dùng', an.limitUsed == null ? 'N/A' : pct(an.limitUsed), 'han_muc_tong_vnd, han_muc_chua_dung_vnd', '(tổng − còn trống) ÷ tổng')],
      ['Lãi hạn mức hiện có', fig('Lãi hạn mức', pct(an.limitRate) + '/năm', 'working_capital_cases.lai_suat_han_muc_hien_huu', 'Lấy trực tiếp')],
      ['Khách lớn nhất trong phải thu', fig('Tập trung khách', an.topCust ? an.topCust + ' · ' + pct(an.topShare) : 'N/A', 'accounts_receivable gom theo customer_id (đã che tên)', 'Phải thu mở của khách lớn nhất ÷ tổng phải thu mở')],
    ].map((x) => ({ k: x[0], f: x[1] }));
    const assumptions = [
      'B(k) chỉ lấy từ file dự báo tuần; sổ phải thu, phải trả dùng để giải thích và gọi tên nguồn trả nợ.',
      'Buffer = max(' + P.bufferDays + '/30 chi phí vận hành tháng, ' + sh(P.bufferMin) + '). ĐỀ XUẤT, chỉnh ở Vận hành › Tham số.',
      'Hạn mức hiện có được duy trì suốt 26 tuần (A-04).',
      cf.criticalAssumed ? 'Không có ngày chi trọng yếu: lấy ngày đầu tuần âm đầu tiên.' : 'Ngày chi trọng yếu lấy từ hồ sơ; chủ tự xoay được ' + c.so_ngay_co_the_tu_xoay + ' ngày.',
    ];
    const causes = r.causes.map((x) => ({ k: x.k, ev: x.ev, src: x.src }));

    // ---------- M4 ----------
    const flow = [['draft', 'Nháp'], ['pending', 'Chờ RM duyệt'], ['approved', 'Đã duyệt lời tư vấn']];
    const order = { none: -1, draft: 0, pending: 1, approved: 2, returned: 1 };
    const tracker = flow.map((x, i) => {
      const done = order[st.status] > i || (st.status === x[0] && x[0] === 'approved');
      const now = st.status === x[0];
      return { label: x[1], n: i + 1, bg: done ? '#2F7A4B' : now ? '#6043D4' : '#ECE9E3', fg: done || now ? '#FFFFFF' : '#625E57', tfg: now || done ? '#23221F' : '#6C6861' };
    });
    const m4 = {
      tracker, status: STATUS[st.status][0], sFg: STATUS[st.status][1], sBg: STATUS[st.status][2],
      pending: st.status === 'pending', approved: st.status === 'approved', returned: st.status === 'returned', running: st.run === 'running',
      reason: st.reason, reviewer: st.reviewer, at: st.reviewedAt,
      rerun: () => self.runAgent(id, true), goM5: khGo('plan'), goM3: khGo('cash'), goM4: khGo('plan'), goRM: () => self.setState({ role: 'rm', rm: 'r2', trace: null, toast: '' }),
    };

    // ---------- recommendation ----------
    const top = r.top;
    const tp = TYPE[r.type];
    const repay = top && top.src.repay ? top.src.repay : null;
    const riskOf = (e) => {
      if (e.group === 'tai_tro_don_hang') return 'Phụ thuộc đơn giao đúng hạn và bên mua trả tiền';
      if (e.group === 'bao_thanh_toan' || e.group === 'tai_tro_chuoi') return 'Phụ thuộc bên mua trả đúng hạn';
      if (e.group === 'han_muc_san_co') return 'Hạn mức còn ít, chỉ phủ một phần';
      if (e.group === 'fintech') return 'Lãi cao, kỳ hạn ngắn';
      if (e.group === 'tmdt') return 'Phụ thuộc đối soát sàn';
      return cf.recoverWeek ? 'Trả bằng dòng tiền chung; cần số dư hồi phục ở T' + cf.recoverWeek : 'Chưa có nguồn trả nợ rõ';
    };
    const row = (e) => ({
      id: e.id, name: e.name, provider: e.provider, vpb: e.isVPB,
      amount: fig('Số tiền tài trợ được · ' + e.id, e.amount ? sh(e.amount) : '—', 'Nhu cầu ' + vnd(cf.need) + '; trần ' + (e.cap ? vnd(e.cap) : 'không') + ' (' + e.capSrc + '); nguồn ' + (e.src.value === Infinity ? 'tín chấp' : vnd(e.src.value)) + ' × ' + e.adv + ' (' + e.src.vSrc + ')', 'min(nhu cầu, trần, nguồn × tỷ lệ ứng) làm tròn xuống triệu = ' + vnd(e.amount) + ' · phủ ' + Math.round(e.cover * 100) + '%'),
      cover: Math.round(e.cover * 100) + '%',
      cost: fig('Tổng chi phí ước tính · ' + e.id, e.cost == null ? 'N/A' : sh(e.cost), 'financing_products · ' + e.id + '; lãi ' + pct(e.rate) + ' (' + e.rateHow + ')', e.cost == null ? 'Không tính được: chưa có nguồn trả nợ để biết số ngày dùng vốn' : 'Lãi ' + vnd(e.interest) + ' = số tiền × ' + pct(e.rate) + ' × ' + e.useDays + '/365; phí ' + vnd(e.feeAmt) + ' = số tiền × ' + pct(e.fee)),
      rate: pct(e.rate) + (e.id === 'P-VPB-OD-HDDT' ? ' (1,7%/tháng quy đổi)' : ''), basis: BASIS[e.rateBasis] || e.rateBasis,
      speed: e.speed + ' ngày', use: (e.useDays == null ? '—' : e.useDays + ' ngày') + ' / ' + e.tenor, coll: COLL[e.collateral] || e.collateral,
      risk: riskOf(e), verdict: e.feasible ? 'Khả thi' : 'Chưa khả thi', vFg: e.feasible ? '#2B6E44' : '#8A5A00', vBg: e.feasible ? '#E6F0E7' : '#FBF0D6',
      why: e.why.join('; '), score: String(e.score).replace('.', ','), isTop: top && e.id === top.id,
    });
    const compare = cf.need > 0 ? r.eligible.slice(0, 6).map(row) : [];
    const nlSum = r.nonLoan.reduce((s2, x) => s2 + (x.amount || 0), 0);
    const excluded = r.excluded.map((e) => ({ id: e.id, provider: e.provider, codes: e.fails.map((f) => f.code).filter((v, i, a) => a.indexOf(v) === i).join(' '), text: e.fails.map((f) => f.text).join('; ') }));
    const notFeasible = r.notFeasible.filter((e) => cf.need > 0).map((e) => ({ id: e.id, why: e.why.join('; ') }));
    let headline = '', sub = '';
    if (r.type === 'borrow' || r.type === 'partial') {
      headline = (r.type === 'partial' ? 'Vay một phần: ' : 'Đề xuất ') + top.name + ', khoảng ' + sh(top.amount);
      sub = 'Cần tiền trước ' + dmy(cf.critical) + (repay ? '. Nguồn trả nợ: ' + repay.name + ', thu ' + dmy(repay.date) + '.' : '.') + (r.type === 'partial' ? ' Phần còn lại ' + sh(r.remaining) + ' xử lý bằng cách không vay.' : '');
    } else if (r.type === 'no_borrow') {
      headline = 'Chưa nên vay lúc này';
      sub = 'Ngân hàng có sản phẩm đủ điều kiện, nhưng vay không giải quyết gốc vấn đề: ' + r.gate.map((g) => g.k.toLowerCase()).join(', ') + '.';
    } else if (r.type === 'not_eligible') {
      headline = 'Chưa đủ điều kiện vay cho nhu cầu này';
      sub = 'Không phương án nào phủ từ ' + Math.round(P.partialCover * 100) + '% nhu cầu ' + sh(cf.need) + '. Xem điều kiện để đủ bên dưới.';
    } else {
      headline = 'Không thiếu tiền trong 26 tuần';
      sub = r.type === 'none_thin' ? cf.thinWeeks.length + ' tuần số dư dưới buffer. Nên xử lý bằng thu nợ, giãn chi; không đề xuất vay chỉ để lấp buffer.' : 'Không cần tài trợ thêm.';
    }
    const reasons = [], risks = [], benefits = [];
    if (top) {
      reasons.push('Phủ ' + Math.round(top.cover * 100) + '% nhu cầu ' + sh(cf.need) + ' với chi phí ước tính ' + sh(top.cost) + ' (' + pct(top.cost / top.amount) + ' số tiền).');
      reasons.push('Giải ngân dự kiến ' + dmy(top.disb) + ', kịp ngày chi trọng yếu ' + dmy(cf.critical) + ' nếu nộp hồ sơ trước ' + dmy(top.latestSubmit) + '.');
      const second = r.feasible.find((e) => e.id !== top.id);
      if (second) reasons.push('Đứng trên ' + second.id + ' (điểm ' + String(top.score).replace('.', ',') + ' so với ' + String(second.score).replace('.', ',') + ')' + (second.cost != null && top.cost != null && second.cost > top.cost ? ', rẻ hơn ' + sh(second.cost - top.cost) : '') + '.');
      risks.push(riskOf(top) + '.');
      if (an.topShare > 0.4) risks.push('Phải thu tập trung: ' + an.topCust + ' chiếm ' + pct(an.topShare) + '.');
      risks.push('Lãi suất ' + (BASIS[top.rateBasis] || '').toLowerCase() + ': ' + pct(top.rate) + '/năm, cần ngân hàng xác nhận.');
      benefits.push('Giữ được khoản chi ngày ' + dmy(cf.critical) + ' mà không phải cắt đơn hay trễ hạn nhà cung cấp.');
      benefits.push('Khoản tài trợ khép lại khi ' + (repay ? repay.name.toLowerCase() : 'dòng tiền hồi phục') + '.');
    } else if (r.type === 'no_borrow') {
      r.gate.forEach((g) => reasons.push(g.k + ': ' + g.ev));
      risks.push('Vay thêm làm tăng chi phí lãi trong khi khoản thiếu không tự đóng lại.');
      benefits.push('Tránh nợ mới; tập trung sửa biên lợi nhuận và dòng tiền.');
    } else if (r.type === 'not_eligible') {
      r.conditional.forEach((x) => reasons.push(x));
    } else {
      reasons.push('Số dư thấp nhất ' + sh(cf.minB) + ' vẫn dương.');
      if (r.type === 'none_thin') risks.push('Tuần ' + cf.thinWeeks.slice(0, 6).join(', ') + ' số dư dưới buffer ' + sh(cf.buffer) + '.');
    }
    if (!risks.length) risks.push(r.type === 'not_eligible' ? 'Chưa có phương án vay để đánh giá rủi ro.' : 'Không có tuần âm trong 26 tuần theo dự báo.');
    if (!benefits.length) benefits.push(r.type === 'not_eligible' ? 'Biết rõ điều kiện cần khắc phục trước khi nộp hồ sơ.' : 'Không phát sinh chi phí vay.');
    if (!reasons.length) reasons.push(sub);
    const reco = {
      type: tp[0], tFg: tp[1], tBg: tp[2], headline, sub, reasons, risks, benefits, hasTop: !!top,
      amount: top ? fig('Số tiền đề xuất', vnd(top.amount), 'Xem cột Số tiền của ' + top.id, 'min(nhu cầu, trần, nguồn × tỷ lệ ứng)') : null,
      need: fig('Nhu cầu vốn', sh(cf.need), 'Thâm hụt thực tế + buffer', vnd(cf.deficit) + ' + ' + vnd(cf.buffer)),
      when: cf.critical ? dmy(cf.critical) : '—', product: top ? top.id + ' · ' + top.provider : r.type === 'no_borrow' ? 'Phương án không vay' : '—',
      repay: repay ? repay.name + ' · ' + dmy(repay.date) : '—',
      repayF: repay ? fig('Nguồn trả nợ', repay.name + ', ' + dmy(repay.date), repay.src, 'Ngày thu của nguồn dùng để tính số ngày dùng vốn') : fig('Nguồn trả nợ', 'Chưa gọi tên được', 'weekly_cashflow_forecast', 'Không có khoản thu gọi tên được trả khoản vay trong kỳ hạn'),
      cost: top ? fig('Tổng chi phí', vnd(top.cost), 'financing_products · ' + top.id, 'Lãi ' + vnd(top.interest) + ' + phí ' + vnd(top.feeAmt)) : null,
      reviewer: st.reviewer ? st.reviewer + ' duyệt lời tư vấn lúc ' + st.reviewedAt : 'Chưa có RM duyệt', rmNote: st.rmNote, hasNote: !!st.rmNote,
      compare, hasCompare: compare.length > 0, nl: { amount: nlSum ? sh(nlSum) : 'Cần khách xác nhận', items: r.nonLoan.length },
      excluded, notFeasible, hasNotFeasible: notFeasible.length > 0, cond: r.conditional, hasCond: r.conditional.length > 0,
      isPlan, goNext: khGo('docs'), nextLabel: isPlan ? 'Xem kế hoạch không vay' : 'Xem checklist giấy tờ',
      eligibleIds: r.eligible.map((e) => e.id).join(', ') || 'Không có', eligibleN: r.eligible.length, excludedN: r.excluded.length,
    };
    const vpb = r.vpb && cf.need > 0 ? {
      show: true, eligible: r.vpb.status === 'eligible', id: r.vpb.e.id, lead: r.vpb.lead.id,
      lines: r.vpb.status === 'eligible'
        ? ['Đủ điều kiện. Số tiền ' + sh(r.vpb.e.amount) + ' so với ' + sh(r.vpb.lead.amount) + '; chi phí ' + (r.vpb.e.cost == null ? 'N/A' : sh(r.vpb.e.cost)) + ' so với ' + (r.vpb.lead.cost == null ? 'N/A' : sh(r.vpb.lead.cost)) + '; giải ngân ' + r.vpb.e.speed + ' so với ' + r.vpb.lead.speed + ' ngày.'].concat(r.vpb.better)
        : ['Không đủ điều kiện: ' + r.vpb.blockers.map((f) => f.code + ' ' + f.text).join('; ') + '.'],
    } : { show: false, lines: [] };
    if (vpb.show && r.type === 'no_borrow') vpb.lines.unshift('Chỉ để tham khảo: khuyến nghị hiện tại là chưa nên vay.');

    // ---------- M6 docs ----------
    const docs = r.docs.map((d) => ({ name: d.name, kind: d.kind, who: d.who, label: d.have ? 'Có sẵn' : 'Cần nộp', fg: d.have ? '#2B6E44' : '#8A5A00', bg: d.have ? '#E6F0E7' : '#FBF0D6' }));
    const late = top ? top.latestSubmit : '';
    const m6 = {
      docs, late: late ? dmy(late) : '—', lateF: top ? fig('Ngày nộp muộn nhất', dmy(late), 'financing_products.so_ngay_giai_ngan (' + top.id + ' = ' + top.speed + ' ngày); ngay_chi_trong_yeu; so_ngay_co_the_tu_xoay', 'ngày chi trọng yếu ' + dmy(cf.critical) + ' + ' + c.so_ngay_co_the_tu_xoay + ' ngày tự xoay − ' + top.speed + ' ngày giải ngân') : null,
      product: top ? top.name + ' (' + top.id + ')' : 'Sản phẩm gần đủ điều kiện nhất', missing: docs.filter((d) => d.label !== 'Có sẵn').length,
      plan: top ? ['Mục đích: ' + (top.group === 'tai_tro_don_hang' ? 'chi nguyên liệu và gia công cho ' + (repay ? repay.name.toLowerCase() : 'đơn hàng') : 'bù khoảng thiếu vốn lưu động từ T' + cf.firstNeg + ' đến T' + cf.lastNeg),
        'Số tiền: ' + vnd(top.amount) + ' (nhu cầu ' + vnd(cf.need) + ')', 'Thời gian dùng vốn: ' + top.useDays + ' ngày, từ ' + dmy(top.disb),
        'Nguồn trả nợ: ' + (repay ? repay.name + ', thu ' + dmy(repay.date) : '—')] : [],
      hasTop: !!top,
    };
    // ---------- M7 plan ----------
    const m7 = {
      gate: r.gate.map((g) => ({ k: g.k, ev: g.ev })), hasGate: r.gate.length > 0,
      actions: r.nonLoan.map((x) => ({ k: x.k, amount: x.amount ? sh(x.amount) : 'Chưa có số', detail: x.detail, confirm: x.confirm, src: x.src })),
      stillEligible: r.eligible.map((e) => e.id + ' · ' + e.provider).join(' · ') || 'Không có sản phẩm đủ điều kiện',
      thin: r.type === 'none_thin', thinText: 'Tuần ' + cf.thinWeeks.join(', ') + ' số dư dưới buffer ' + sh(cf.buffer) + '.',
    };

    // ---------- customer app (plain language; every number still comes from the engine) ----------
    const PERSONA = { SME0009: ['anh', 'Minh'], SME1091: ['chị', 'Lan'], SME0007: ['anh', 'Hùng'], SME1136: ['chị', 'Hoa'], SME1123: ['anh', 'Phong'], SME0119: ['chị', 'Thảo'], SME1301: ['cô', 'Sáu'] };
    const STORY = {
      SME0009: 'Sắp tới có khoản chi lớn ngày 25/12. Anh muốn biết công ty có thiếu tiền không, và nếu cần vay thì nên chọn đâu.',
      SME1091: 'Công ty chỉ làm việc với VPBank. Chị muốn biết có cần vay không, và gói nào của VPBank hợp.',
      SME0007: 'Tài khoản cứ hụt dần. Anh định vay thêm cho đỡ căng.',
      SME1136: 'Vừa ký một đơn may lớn, cần tiền làm đơn trước 23/12; bên mua trả tiền sau khi nhận hàng.',
      SME1123: 'Có một đơn gia công mới, cần vốn làm đơn trước 23/12.',
      SME0119: 'Muốn chắc cuối năm không thiếu tiền, đang tính mở sẵn một khoản vay cho yên tâm.',
      SME1301: 'Hộ kinh doanh mới mở, hai người làm. Cô muốn có thêm vốn nhập hàng.',
    };
    const CASE_LABEL = {
      SME0009: 'Sắp thiếu tiền, có nhiều cách vay', SME1091: 'Chỉ làm việc với VPBank', SME0007: 'Lỗ kéo dài, định vay thêm',
      SME1136: 'Đơn may cần vốn trước 23/12', SME1123: 'Cần vốn cho một đơn đang lỗ', SME0119: 'Không thiếu tiền, có tuần sát đáy', SME1301: 'Hộ kinh doanh mới mở',
    };
    const per = PERSONA[id] || ['anh', ''];
    const H = per[0];
    const Hc = H.charAt(0).toUpperCase() + H.slice(1);
    const who = H + ' ' + per[1];
    const ASSESS = c.ngay_danh_gia || '2026-12-03';
    const dm = (s) => (s ? dmy(s).slice(0, 5) : '—');
    const wk = (k) => (k ? cf.weeks[k - 1] : null);
    const wkRange = (k) => (k ? dm(wk(k).start) + '–' + dm(wk(k).end) : '—');
    const plainNum = (t) => String(t || '')
      .replace(/(\d{1,3}(?:\.\d{3})+) ₫/g, (m0, n) => sh(Number(n.replace(/\./g, ''))))
      .replace(/TSBĐ/g, 'tài sản bảo đảm').replace(/buffer/g, 'mức nên giữ')
      .replace(/ở T(\d+)/g, (m0, k) => 'từ tuần ' + dm(wk(Number(k)).start))
      .replace(/\bT(\d{1,2})\b/g, (m0, k) => (Number(k) >= 1 && Number(k) <= 26 ? 'tuần ' + dm(wk(Number(k)).start) : m0));
    const plainNL = (t) => plainNum(t)
      .replace(/AR-[\w-]+ của (KH-\d+)/, 'Hóa đơn của khách $1').replace(/AP-[\w-]+ của (NCC-\d+)/, 'Hóa đơn của nhà cung cấp $1')
      .replace(' cùng khách', ' cùng chuyên viên').replace('Dữ liệu không có số tiền vốn chủ; chủ tự xoay được 0 ngày', 'Chưa có số liệu vốn chủ trong dữ liệu').replace('Dữ liệu không có số tiền vốn chủ; chủ tự xoay được', 'Chưa có số liệu vốn chủ; ' + H + ' tự xoay thêm được')
      .replace('Đòi ', 'Liên hệ đòi ');
    const NL_TITLE = { 'Thu nợ quá hạn': 'Đòi các hóa đơn quá hạn', 'Xin khách thu sớm hoặc ứng trước': 'Xin khách hàng trả sớm hoặc ứng trước' };
    const plainWho = (w) => String(w || '').replace(/^Khách; Bizziz soạn nháp/, 'Bizziz soạn nháp, ' + H + ' duyệt').replace(/^Khách/, Hc);
    const approved = seeReco(st.status);
    const rvName = st.reviewer ? 'chuyên viên ' + st.reviewer.replace(/^RM /, '').replace(/ \(.*\)$/, '') : '';
    const seen = st.seen || {};
    const go = {};
    ['welcome', 'connect', 'check', 'home', 'cash', 'plan', 'docs', 'ask'].forEach((k) => { go[k] = khGo(k); });
    const tabOf = (k) => {
      const on = ks === k || (k === 'plan' && ks === 'docs');
      return { on, go: go[k], fg: on ? '#23221F' : '#6C6861', w: on ? '600' : '500', bar: on ? '#26241F' : 'transparent', dot: k === 'plan' && approved && !seen.plan };
    };
    const daysLeft = cf.firstNeg ? E.toN(wk(cf.firstNeg).start) - E.toN(ASSESS) : null;
    const isLoan = r.type === 'borrow' || r.type === 'partial';
    const isNo = r.type === 'no_borrow' || r.type === 'not_eligible';
    const isNone = r.type === 'none' || r.type === 'none_thin';
    const KTYPE = { borrow: 'Nên vay', partial: 'Vay một phần', no_borrow: 'Chưa nên vay', not_eligible: 'Chưa đủ điều kiện', none: 'Chưa cần vay', none_thin: 'Chưa cần vay' };
    const tone = { danger: ['#A63F32', '#F6E6E1'], warn: ['#8A5A00', '#FBF0D6'], info: ['#365A88', '#E5EBF3'], ok: ['#2B6E44', '#E6F0E7'] };

    // onboarding
    const allOn = sc.cic && sc.acct && sc.inv;
    const onbStep = ks === 'connect' ? 1 : ks === 'check' ? 2 : 3;
    const connect = {
      sources: [
        { title: 'Tài khoản ngân hàng', text: 'Số dư hôm nay và các khoản thu, chi đã lên lịch.', on: sc.acct, tog: togg('acct'), id: 'src-acct', bank: true, inv: false, cic: false },
        { title: 'Hóa đơn, công nợ, đơn hàng', text: 'Ai đang nợ ' + H + ', ' + H + ' đang nợ ai, đơn nào đã ký. Tên đối tác được che thành mã.', on: sc.inv, tog: togg('inv'), id: 'src-inv', bank: false, inv: true, cic: false },
        { title: 'Lịch sử tín dụng (CIC)', text: 'Để biết ' + H + ' đủ điều kiện khoản vay nào. Chỉ tra khi ' + H + ' đồng ý.', on: sc.cic, tog: togg('cic'), id: 'src-cic', bank: false, inv: false, cic: true },
      ],
      canGive: allOn && !st.consentAt, blocked: !allOn && !st.consentAt, done: !!st.consentAt, at: st.consentAt, locked: !!st.consentAt,
      give: () => self.apply(id, { consentAt: self.now() }, [{ who: 'Chủ SME', what: 'Đồng ý tra CIC và dùng dữ liệu (CIC, tài khoản, hóa đơn)' }], { kh: 'check' }),
      showUse: S.showDataUse, toggleUse: set({ showDataUse: !S.showDataUse }),
    };
    const checkRows = [
      { k: 'Tiền trong tài khoản hôm nay', sub: 'Ngày ' + dmy(ASSESS), v: fig('Tiền khả dụng hôm nay', sh(cf.b0), 'working_capital_cases.tien_kha_dung_vnd', vnd(cf.b0)) },
      { k: 'Khách hàng còn nợ ' + H, sub: arN + ' hóa đơn' + (arO ? ', ' + arO + ' quá hạn' : ''), v: fig('Khách hàng còn nợ', sh(an.arOpen), 'accounts_receivable.con_lai_vnd · ' + arN + ' hóa đơn', 'Tổng phần còn phải thu: ' + vnd(an.arOpen)) },
      { k: Hc + ' còn nợ nhà cung cấp', sub: apN + ' hóa đơn' + (apO ? ', ' + apO + ' quá hạn' : ''), v: fig('Còn nợ nhà cung cấp', sh(an.apOpen), 'accounts_payable.con_lai_vnd · ' + apN + ' hóa đơn', 'Tổng phần còn phải trả: ' + vnd(an.apOpen)) },
      { k: 'Đơn hàng đã ký, chưa giao', sub: ord.length + ' đơn', v: fig('Đơn hàng đã ký', ord.length ? sh(ord.reduce((s2, o) => s2 + Number(o.gia_tri_hop_dong_vnd), 0)) : 'Không có', 'sales_orders.gia_tri_hop_dong_vnd', 'Tổng giá trị hợp đồng') },
      { k: 'Hạn mức vay còn trống', sub: 'Trên tổng ' + sh(an.limitTotal), v: fig('Hạn mức còn trống', sh(an.unused), 'working_capital_cases.han_muc_chua_dung_vnd', 'Đã dùng ' + pct(an.limitUsed || 0)) },
      { k: 'Dư nợ vay hiện tại', sub: '', v: fig('Dư nợ hiện tại', sh(an.debt), 'working_capital_cases.du_no_hien_huu_vnd', vnd(an.debt)) },
      { k: 'Lịch sử tín dụng (CIC)', sub: an.overdue ? 'Có nợ quá hạn' : 'Không có nợ quá hạn', v: fig('Nhóm nợ CIC', 'Nhóm ' + an.cic, 'working_capital_cases.nhom_no_cic (tra CIC giả lập)', 'Nhóm 1 là tốt nhất') },
    ];
    const check = {
      rows: checkRows, submitDate: st.submitDate || '', setSubmit: m2.setSubmit,
      submitNote: st.submitDate ? 'Bizziz tính ngày tiền về từ ' + dmy(st.submitDate) + '.' : 'Để trống nếu nộp được ngay. Bizziz sẽ tính như nộp hôm nay, ' + dmy(ASSESS) + '.',
      start: m2.start, cannotRun: m2.cannotRun, runLabel: st.run === 'done' ? 'Chạy lại phân tích' : 'Số liệu đúng, phân tích ngay',
      showFlag: S.showFlag, toggleFlag: m2.toggleFlag, flagDraft: S.flagDraft, setFlag: m2.setFlag, sendFlag: m2.sendFlag, hasFlag: !!st.flag, flag: st.flag,
    };
    const GROUPS = [[0, 2, 'Đọc số dư, công nợ và đơn hàng'], [2, 3, 'Dự báo số dư 26 tuần tới'], [3, 5, 'Tìm khoản vay ' + H + ' đủ điều kiện'], [5, 8, 'So chi phí, tốc độ và rủi ro'], [8, 10, 'Soạn lời tư vấn, gửi chuyên viên VPBank']];
    const analyzing = {
      pct: (st.run === 'done' ? 100 : Math.round((st.step / 10) * 100)) + '%',
      groups: GROUPS.map((g) => {
        const done = st.run === 'done' || st.step >= g[1];
        const now = !done && st.run === 'running' && st.step >= g[0];
        return { label: g[2], done, now, wait: !done && !now, fg: done || now ? '#23221F' : '#6C6861', sub: done ? 'Xong' : now ? 'Đang làm' : '' };
      }),
    };

    // home
    let alert;
    if (cf.status === 'deficit') alert = { t: 'danger', title: 'Có thể thiếu tiền từ tuần ' + dm(wk(cf.firstNeg).start), text: (daysLeft > 0 ? 'Còn ' + daysLeft + ' ngày. ' : 'Ngay tuần này. ') + 'Số dư có thể xuống ' + sh(cf.minB) + ' vào tuần ' + wkRange(cf.minWeek) + '. Cần chuẩn bị khoảng ' + sh(cf.need) + '.' };
    else if (cf.status === 'thin') alert = { t: 'info', title: 'Không thiếu tiền, nhưng có tuần sát đáy', text: cf.thinWeeks.length + ' tuần số dư dưới mức nên giữ ' + sh(cf.buffer) + '. Thấp nhất ' + sh(cf.minB) + ' vào tuần ' + wkRange(cf.minWeek) + '.' };
    else alert = { t: 'ok', title: 'Dòng tiền ổn trong 26 tuần tới', text: 'Số dư luôn trên mức nên giữ ' + sh(cf.buffer) + '.' };
    alert.fg = tone[alert.t][0]; alert.bg = tone[alert.t][1]; alert.danger = alert.t === 'danger'; alert.calm = alert.t !== 'danger';
    const ready = st.ready || {};
    const cdocs = r.docs.map((d) => {
      const ok = d.have || !!ready[d.name];
      return {
        name: d.name, who: plainWho(d.who), ok, todo: !ok, canTog: !d.have, label: d.have ? 'Đã có' : ready[d.name] ? 'Đã chuẩn bị' : 'Cần chuẩn bị',
        fg: ok ? '#2B6E44' : '#8A5A00', bg: ok ? '#E6F0E7' : '#FBF0D6', btn: ready[d.name] ? 'Bỏ đánh dấu' : 'Đã có rồi',
        tog: () => self.apply(id, { ready: Object.assign({}, ready, { [d.name]: !ready[d.name] }) }, [{ who: 'Chủ SME', what: (ready[d.name] ? 'Bỏ đánh dấu: ' : 'Đánh dấu đã chuẩn bị: ') + d.name }]),
      };
    });
    const missingN = cdocs.filter((d) => d.todo).length;
    const actsDone = st.acts || {};
    const acts = r.nonLoan.map((x) => ({
      k: NL_TITLE[x.k] || x.k, amount: x.amount ? 'Khoảng ' + sh(x.amount) : 'Chưa có số', detail: plainNL(x.detail), done: !!actsDone[x.k], notDone: !actsDone[x.k],
      btn: actsDone[x.k] ? 'Bỏ đánh dấu' : 'Đánh dấu đã làm', fg: actsDone[x.k] ? '#2B6E44' : '#6C6861',
      tog: () => self.apply(id, { acts: Object.assign({}, actsDone, { [x.k]: !actsDone[x.k] }) }, [{ who: 'Chủ SME', what: (actsDone[x.k] ? 'Bỏ đánh dấu: ' : 'Đã làm: ') + x.k }]),
    }));
    const STC = { done: ['#2F7A4B', '#FFFFFF'], now: ['#6043D4', '#FFFFFF'], wait: ['#F4BF4F', '#23221F'], todo: ['#ECE9E3', '#6C6861'], bad: ['#A63F32', '#FFFFFF'] };
    const trackerRaw = [
      { label: 'Kết nối dữ liệu', sub: st.consentAt ? 'Lúc ' + st.consentAt : '', s: st.consentAt ? 'done' : 'now' },
      { label: 'Kiểm số liệu', sub: st.confirmedAt ? 'Lúc ' + st.confirmedAt : '', s: st.run !== 'idle' ? 'done' : st.consentAt ? 'now' : 'todo' },
      { label: 'Bizziz phân tích dòng tiền', sub: st.run === 'done' ? 'Đã xong' : st.run === 'running' ? 'Đang chạy' : '', s: st.run === 'done' ? 'done' : st.run === 'running' ? 'now' : 'todo' },
      { label: 'Chuyên viên VPBank xem lại', sub: approved ? 'Đã xem lại, ' + rvName + ' · ' + st.reviewedAt : st.status === 'returned' ? 'Cần làm lại: ' + st.reason : st.status === 'pending' ? 'Đang xem. ' + Hc + ' sẽ nhận thông báo khi xong.' : '', s: approved ? 'done' : st.status === 'returned' ? 'bad' : st.status === 'pending' ? 'wait' : 'todo' },
      { label: isPlan ? 'Làm theo kế hoạch' : 'Chuẩn bị giấy tờ', sub: approved ? (isPlan ? acts.filter((a) => a.done).length + '/' + acts.length + ' việc đã làm' : (missingN ? 'Còn thiếu ' + missingN + ' giấy tờ' : 'Đã đủ giấy tờ')) : 'Mở sau khi chuyên viên xem lại', s: approved ? 'now' : 'todo' },
    ];
    const ctracker = trackerRaw.map((x, i) => Object.assign({}, x, {
      n: i + 1, bg: STC[x.s][0], fg: STC[x.s][1], isDone: x.s === 'done', notDone: x.s !== 'done', hasSub: !!x.sub,
      tfg: x.s === 'todo' ? '#6C6861' : '#23221F', line: i < trackerRaw.length - 1, lineC: x.s === 'done' ? '#2F7A4B' : '#DEDAD2',
    }));
    // small balance line for the home card (stretched; strokes stay crisp)
    const SW = 300, SH = 64;
    const svals = [cf.b0].concat(cf.weeks.map((w) => w.b));
    const smin = Math.min(0, cf.minB), smax = Math.max.apply(null, svals);
    const sy = (v) => f1(4 + ((smax - v) * (SH - 8)) / ((smax - smin) || 1));
    const sx = (i) => f1((i * SW) / 26);
    const spark = {
      line: svals.map((v, i) => (i ? 'L' : 'M') + sx(i) + ' ' + sy(v)).join(' '),
      zeroY: sy(0), lowX: sx(cf.minWeek || 0), lowY: sy(cf.minB), neg: cf.minB < 0,
    };
    const DOW = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dow = DOW[new Date(ASSESS + 'T00:00:00Z').getUTCDay()];
    const home = {
      hello: 'Chào ' + who, date: dow + ', ' + dmy(ASSESS) + ' · số liệu lúc ' + (st.confirmedAt || st.consentAt || '—'),
      b0: sh(cf.b0), b0F: kpis[0].f, lowLabel: cf.minB < 0 ? 'Dự kiến thấp nhất' : 'Thấp nhất trong 26 tuần', low: sh(cf.minB), lowWhen: 'tuần ' + wkRange(cf.minWeek), lowFg: cf.minB < 0 ? '#F2A99B' : '#F7F5F0',
      spark, alert, tracker: ctracker, approved, waiting: !approved,
      reco: { type: KTYPE[r.type], tFg: TYPE[r.type][1], tBg: TYPE[r.type][2], line: isLoan ? top.name + ' · ' + top.provider + ', khoảng ' + sh(top.amount) : isNo ? 'Bizziz đã soạn ' + acts.length + ' cách xoay tiền không cần vay.' : 'Không cần vay thêm. Có vài việc giúp giữ số dư an toàn.' },
    };

    // cash
    const mkChart = (W, HH, nLab) => {
      const L = 8, R = 8, T = 18, B = 30;
      let lo = Math.min(0, cf.minB), hi = Math.max.apply(null, svals.concat([cf.buffer]));
      const pv = (hi - lo) * 0.12 || 1; lo -= pv; hi += pv;
      const X = (i) => L + (i * (W - L - R)) / 26;
      const Y = (v) => T + ((hi - v) * (HH - T - B)) / (hi - lo);
      const areaOf = (fn) => {
        let a = 'M' + f1(X(0)) + ' ' + f1(Y(0));
        for (let i = 0; i < svals.length; i++) {
          if (i > 0 && (svals[i - 1] < 0) !== (svals[i] < 0)) { const t = svals[i - 1] / (svals[i - 1] - svals[i]); a += ' L' + f1(X(i - 1 + t)) + ' ' + f1(Y(0)); }
          a += ' L' + f1(X(i)) + ' ' + f1(Y(fn(svals[i])));
        }
        return a + ' L' + f1(X(26)) + ' ' + f1(Y(0)) + ' Z';
      };
      const ks2 = nLab === 4 ? [1, 9, 17, 25] : [1, 5, 9, 13, 17, 21, 25];
      const mx = X(cf.minWeek || 0);
      let cx = -100, cop = 0;
      if (cf.critical) {
        const cn = E.toN(cf.critical);
        const wi = cf.weeks.findIndex((w) => E.toN(w.start) <= cn && cn <= E.toN(w.end));
        if (wi >= 0) { cx = f1(X(wi + 1)); cop = 1; }
      }
      return {
        vb: '0 0 ' + W + ' ' + HH, w: W, line: svals.map((v, i) => (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v))).join(' '),
        pos: areaOf((v) => Math.max(0, v)), neg: areaOf((v) => Math.min(0, v)), zeroY: f1(Y(0)), zeroTY: f1(Y(0) - 5), zeroBY: f1(Y(0) + 14), bufY: f1(Y(cf.buffer)), bufTY: f1(Y(cf.buffer) - 5),
        x0: L, x1: W - R, xr: W - R - 2, lab: ks2.map((k) => ({ x: f1(X(k)), t: dm(wk(k).start) })), labY: HH - 10,
        minX: f1(mx), minY: f1(Y(cf.minB)), minTX: f1(mx > W * 0.6 ? mx - 9 : mx + 9), minTY: f1(Math.min(HH - B - 6, Y(cf.minB) + (cf.minB < 0 ? 18 : -10))), minA: mx > W * 0.6 ? 'end' : 'start', minLabel: 'Thấp nhất ' + sh(cf.minB),
        critX: cx, critOp: cop, critTX: f1(cx + 5), critLabel: cf.critical ? 'Chi lớn ' + dm(cf.critical) : '', bot: HH - B,
        aria: 'Số dư cuối tuần 26 tuần tới: thấp nhất ' + sh(cf.minB) + ' vào tuần ' + wkRange(cf.minWeek) + '; mức nên giữ ' + sh(cf.buffer),
      };
    };
    const cchart = phoneApp ? mkChart(342, 210, 4) : mkChart(1000, 300, 7);
    const lastWeek = wk(26);
    const firstCause = r.causes.length ? r.causes[0].k.charAt(0).toLowerCase() + r.causes[0].k.slice(1) : '';
    const insight = cf.status === 'ok' ? null : {
      t: cf.status === 'deficit' ? 'danger' : 'info',
      text: 'Tuần ' + wkRange(cf.minWeek) + ' số dư xuống ' + sh(cf.minB) + (firstCause ? ', chủ yếu vì ' + firstCause : '') + '.' + (cf.critical ? ' Khoản chi lớn rơi vào ' + dmy(cf.critical) + '.' : ''),
    };
    if (insight) { insight.fg = tone[insight.t][0]; insight.bg = tone[insight.t][1]; }
    const lowN = cf.weeks.filter((w) => w.b < cf.buffer).length;
    const lowWeeks = cf.weeks.filter((w) => S.showAllWeeks || w.b < cf.buffer).slice(0, S.showAllWeeks ? 26 : 6).map((w) => ({
      range: dm(w.start) + '–' + dm(w.end), inflow: sh(w.thu), outflow: sh(w.chi), bal: sh(w.b),
      fg: w.b < 0 ? '#A63F32' : w.b < cf.buffer ? '#365A88' : '#23221F',
      tag: w.k === cf.minWeek ? 'Thấp nhất' : '', hasTag: w.k === cf.minWeek,
      open: () => self.setState({ trace: { label: 'Số dư tuần ' + dm(w.start) + '–' + dm(w.end), text: vnd(w.b), src: 'weekly_cashflow_forecast · tuần ' + w.k, calc: 'Số dư tuần trước + thu ' + vnd(w.thu) + ' − chi ' + vnd(w.chi) + ' = ' + vnd(w.b) } }),
    }));
    const cash = {
      range: 'Từ ' + dmy(ASSESS) + ' đến ' + dmy(lastWeek.end),
      tiles: [
        { k: 'Tiền hiện có', f: kpis[0].f, sub: 'Ngày ' + dm(ASSESS), fg: '#23221F' },
        { k: 'Thấp nhất', f: fig('Số dư thấp nhất', sh(cf.minB), 'weekly_cashflow_forecast · 26 tuần', 'Số dư cuối tuần thấp nhất: ' + vnd(cf.minB) + ', tuần ' + wkRange(cf.minWeek)), sub: 'Tuần ' + wkRange(cf.minWeek), fg: cf.minB < 0 ? '#A63F32' : '#23221F' },
        { k: 'Mức nên giữ', f: kpis[4].f, sub: 'Đủ chi ' + P.bufferDays + ' ngày vận hành', fg: '#365A88' },
        { k: 'Cần chuẩn bị', f: cf.need ? kpis[5].f : fig('Cần chuẩn bị', 'Không cần', 'Không tuần nào âm', 'Không vay chỉ để lấp mức nên giữ'), sub: cf.need ? 'Đã gồm mức nên giữ' : 'Không tuần nào âm', fg: '#23221F' },
      ],
      chart: cchart, insight, hasInsight: !!insight,
      causes: r.causes.map((x) => ({ k: x.k, ev: plainNum(x.ev) })), hasCauses: r.causes.length > 0, noCauses: r.causes.length === 0,
      weeks: lowWeeks, hasWeeks: lowWeeks.length > 0, weeksTitle: S.showAllWeeks ? 'Đủ 26 tuần' : lowN ? lowN + ' tuần dưới mức nên giữ' : 'Không tuần nào dưới mức nên giữ', weeksMore: !S.showAllWeeks && lowN > 6 ? 'Đang hiện 6 tuần đầu.' : '', hasMore: !S.showAllWeeks && lowN > 6,
      toggleWeeks: set({ showAllWeeks: !S.showAllWeeks }), weeksBtn: S.showAllWeeks ? 'Chỉ xem tuần cần chú ý' : 'Xem đủ 26 tuần',
      bufferText: 'Số tiền tối thiểu nên luôn có trong tài khoản, đủ chi ' + P.bufferDays + ' ngày vận hành (' + sh(cf.buffer) + '). Bizziz tính riêng phần này, không cộng vào khoản thiếu thật.',
    };

    // plan
    const second = top ? r.feasible.find((e) => e.id !== top.id) : null;
    const others = cf.need > 0 ? r.eligible.filter((e) => !top || e.id !== top.id).slice(0, 5).map((e) => ({
      name: e.name, provider: e.provider, amount: e.amount ? sh(e.amount) : '—', cost: e.cost == null ? '—' : sh(e.cost), speed: e.speed + ' ngày', rate: pct(e.rate) + '/năm',
      verdict: e.feasible ? 'Dùng được' : 'Chưa phù hợp', vFg: e.feasible ? '#2B6E44' : '#8A5A00', vBg: e.feasible ? '#E6F0E7' : '#FBF0D6',
      note: plainNum(e.feasible ? riskOf(e) : e.why.join('; ')),
    })) : [];
    const GATE_T = { 'Lỗ cơ cấu': 'Bán hàng đang lỗ sau chi phí', 'Không có nguồn trả nợ': 'Chưa thấy tiền để trả khoản vay', 'Vay để làm đơn lỗ': 'Đơn hàng cần vốn đang lỗ' };
    const gatePlain = (g) => (g.k === 'Lỗ cơ cấu'
      ? 'Lãi gộp ' + pct(an.gm) + ' không đủ bù chi phí vận hành bằng ' + pct(an.opexR) + ' doanh thu. Vay thêm chỉ kéo dài khoản lỗ.'
      : g.k === 'Không có nguồn trả nợ' ? 'Theo dự báo, số dư không trở lại dương trong 26 tuần tới.'
        : 'Đơn ' + plainNum(g.ev).replace(/ chi /, ' cần chi ').replace(' > giá trị ', ' nhưng chỉ thu về ') + '. Vay để làm đơn chỉ làm lỗ thêm.');
    const offer = isLoan ? {
      name: top.name, provider: top.provider, amount: sh(top.amount), amountF: reco.amount, cover: 'Phủ ' + Math.round(top.cover * 100) + '% số tiền cần (' + sh(cf.need) + ')',
      tiles: [
        { k: 'Tiền về dự kiến', v: dmy(top.disb) },
        { k: 'Chi phí ước tính', v: top.cost == null ? 'Chưa tính được' : sh(top.cost) },
        { k: 'Lãi suất', v: pct(top.rate) + '/năm' },
        { k: 'Thời gian dùng vốn', v: top.useDays == null ? '—' : top.useDays + ' ngày' },
      ],
      repay: repay ? (/hồi phục/.test(repay.name) ? plainNum(repay.name).replace(/Dòng tiền tự hồi phục trên mức nên giữ/, 'Tiền bán hàng, khi số dư hồi phục') : plainNL(repay.name) + (repay.date ? ', thu ' + dmy(repay.date) : '')) : 'Dòng tiền chung của doanh nghiệp',
      deadline: top.latestSubmit ? 'Nộp hồ sơ trước ' + dmy(top.latestSubmit) + ' để tiền về trước khoản chi lớn ' + dmy(cf.critical) + '.' : 'Không có hạn nộp gấp.',
      partial: r.type === 'partial', partialText: 'Khoản này chỉ phủ một phần. Còn thiếu khoảng ' + sh(r.remaining) + ', cần xử lý bằng các cách không vay bên dưới.',
      why: ['Phủ ' + Math.round(top.cover * 100) + '% số tiền cần, chi phí khoảng ' + (top.cost == null ? 'chưa tính được' : sh(top.cost)) + '.',
        'Tiền về khoảng ' + dmy(top.disb) + (cf.critical ? ', kịp khoản chi lớn ngày ' + dmy(cf.critical) : '') + '.']
        .concat(second ? ['So với ' + second.name + ' (' + second.provider + '): ' + (second.cost != null && top.cost != null && second.cost > top.cost ? 'rẻ hơn khoảng ' + sh(second.cost - top.cost) : second.amount < top.amount ? 'được nhiều tiền hơn' : 'hợp hơn với nguồn trả') + '.'] : []),
      risks: reco.risks.map(plainNum),
    } : null;
    const plan = {
      wait: !approved, ready: approved, pending: st.status === 'pending', returned: st.status === 'returned', draft: st.status === 'draft' || st.run === 'running',
      waitTitle: st.status === 'returned' ? 'Chuyên viên nhờ Bizziz làm lại một chỗ' : 'Chuyên viên VPBank đang xem lại lời tư vấn',
      waitText: st.status === 'returned' ? 'Lý do: ' + st.reason + '. Bizziz chạy lại xong sẽ gửi chuyên viên xem tiếp.' : 'Mọi lời tư vấn về vay đều được một chuyên viên đọc lại trước khi gửi ' + H + '. ' + Hc + ' sẽ nhận thông báo khi xong.',
      timeline: [
        { label: 'Bizziz soạn xong lời tư vấn', sub: st.confirmedAt ? 'Lúc ' + st.confirmedAt : '', s: 'done' },
        { label: 'Chuyên viên VPBank xem lại', sub: st.status === 'returned' ? 'Trả lại để làm rõ' : 'Đang xem', s: st.status === 'returned' ? 'bad' : 'wait' },
        { label: Hc + ' nhận phương án', sub: 'Nên vay hay không, vay ở đâu, chi phí bao nhiêu, cần giấy tờ gì', s: 'todo' },
      ].map((x, i) => Object.assign(x, { n: i + 1, bg: STC[x.s][0], fg: STC[x.s][1], isDone: x.s === 'done', notDone: x.s !== 'done', line: i < 2, lineC: x.s === 'done' ? '#2F7A4B' : '#DEDAD2', tfg: x.s === 'todo' ? '#6C6861' : '#23221F' })),
      rerun: () => self.runAgent(id, true), running: st.run === 'running',
      reviewed: st.reviewer ? 'Đã được ' + rvName + ' (VPBank) xem lại lúc ' + st.reviewedAt : '',
      rmNote: st.rmNote, hasNote: !!st.rmNote,
      isLoan, isNo, isNone, type: KTYPE[r.type], tFg: TYPE[r.type][1], tBg: TYPE[r.type][2], offer,
      others, hasOthers: others.length > 0,
      title: isNo ? (r.type === 'no_borrow' ? 'Chưa nên vay lúc này' : 'Chưa đủ điều kiện vay cho số tiền này') : isNone ? Hc + ' chưa cần vay' : '',
      sub: r.type === 'no_borrow' ? 'Có sản phẩm ' + H + ' đủ điều kiện, nhưng vay không giải quyết gốc vấn đề. Bizziz đã soạn cách xoay tiền không cần vay.'
        : r.type === 'not_eligible' ? 'Không khoản vay nào phủ được từ ' + Math.round(P.partialCover * 100) + '% số tiền cần (' + sh(cf.need) + '). Dưới đây là điều kiện để đủ và cách xoay tiền khác.'
          : r.type === 'none_thin' ? 'Số dư không âm tuần nào. Có ' + cf.thinWeeks.length + ' tuần sát đáy; nên giữ số dư bằng thu nợ và giãn chi, không vay chỉ để lấp phần này.'
            : 'Số dư luôn trên mức nên giữ trong 26 tuần tới.',
      gates: r.gate.map((g) => ({ k: GATE_T[g.k] || g.k, ev: gatePlain(g) })), hasGates: r.gate.length > 0,
      conds: r.conditional.map(plainNum), hasConds: r.conditional.length > 0,
      acts, hasActs: acts.length > 0, actsTop: acts.slice(0, 3), nlSum: reco.nl.amount,
      planBtn: isNone ? 'Xem cách giữ số dư an toàn' : 'Xem kế hoạch từng bước', docsBtn: missingN ? 'Chuẩn bị giấy tờ · còn thiếu ' + missingN : 'Xem giấy tờ · đã đủ',
      excludedN: r.excluded.length, showExcluded: S.showExcluded, toggleExcluded: set({ showExcluded: !S.showExcluded }),
      excludedBtn: (S.showExcluded ? 'Ẩn ' : 'Xem ') + r.excluded.length + ' khoản vay không phù hợp và lý do',
      excluded: r.excluded.map((e) => ({ name: e.name, provider: e.provider, why: e.fails.map((f) => f.text).filter((v, i, a) => a.indexOf(v) === i).join('; ') })),
      hasExcluded: r.excluded.length > 0, vpb: vpb.show, vpbLines: vpb.lines.map((x) => plainNum(x).replace(/giải ngân (\d+) so với (\d+) ngày/, 'tiền về sau $1 ngày, so với $2 ngày')),
      stillEligible: r.eligible.length ? 'Nếu sau này cần, ' + H + ' vẫn đủ điều kiện: ' + r.eligible.slice(0, 3).map((e) => e.name + ' (' + e.provider + ')').join('; ') + '.' : '',
      hasStill: isNo && r.eligible.length > 0,
      askWhy: () => self.setState({ kh: 'ask', askLog: S.askLog.filter((x) => x !== 'q4').concat(['q4']), trace: null }),
    };
    const docsScreen = {
      isLoan: isLoan, isPlan: !isLoan,
      product: top ? top.name + ' · ' + top.provider : '',
      late: top && top.latestSubmit ? dmy(top.latestSubmit) : '', hasLate: !!(top && top.latestSubmit), critical: cf.critical ? dmy(cf.critical) : '',
      lateF: m6.lateF, docs: cdocs, readyN: cdocs.length - missingN, total: cdocs.length, pctW: Math.round(((cdocs.length - missingN) / (cdocs.length || 1)) * 100) + '%',
      usePlan: isLoan ? ['Mục đích: ' + (top.group === 'tai_tro_don_hang' ? 'chi nguyên liệu và gia công cho ' + (repay ? plainNL(repay.name).toLowerCase() : 'đơn hàng') : 'bù phần thiếu tiền từ tuần ' + dm(wk(cf.firstNeg).start) + ' đến tuần ' + dm(wk(cf.lastNeg || cf.firstNeg).end)),
        'Số tiền: ' + sh(top.amount) + ' (cần ' + sh(cf.need) + ')', 'Dùng vốn: ' + (top.useDays == null ? '—' : top.useDays + ' ngày') + ', từ ' + dmy(top.disb), 'Trả bằng: ' + offer.repay] : [],
      hasUse: isLoan,
      share: () => self.apply(id, null, [{ who: 'Chủ SME', what: 'Gửi danh sách giấy tờ cho kế toán' }], { toast: 'Đã gửi danh sách cho kế toán (bản demo).' }),
      planTitle: isNone ? 'Giữ số dư an toàn' : 'Xoay tiền không cần vay', planSub: isNone ? 'Vài việc giúp số dư không xuống dưới mức nên giữ.' : 'Mỗi việc ghi rõ số tiền và đối tác. Làm xong việc nào thì đánh dấu.',
      acts, actsN: acts.filter((a) => a.done).length, actsTotal: acts.length, actsW: Math.round((acts.filter((a) => a.done).length / (acts.length || 1)) * 100) + '%', hasActs: acts.length > 0, noActs: acts.length === 0,
    };

    // ---------- Ask Bizziz (LLM explains code results only) ----------
    const canReco = seeReco(st.status);
    const QS = [
      ['q1', 'Công ty có thiếu tiền không?', true], ['q2', 'Thiếu khi nào, trong bao lâu?', true], ['q3', 'Vì sao thiếu tiền?', true],
      ['q4', 'Vì sao chọn phương án này?', canReco], ['q5', 'Nếu không vay thì sao?', canReco], ['q6', 'Cần chuẩn bị giấy tờ gì?', canReco],
    ];
    const answer = (k) => {
      if (k === 'q1') return cf.status === 'deficit' ? 'Dạ có. Số dư dự kiến xuống âm từ tuần ' + wkRange(cf.firstNeg) + (cf.minWeek === cf.firstNeg ? ' và thấp nhất ngay tuần đó, ' + sh(cf.minB) + '.' : ', thấp nhất ' + sh(cf.minB) + ' vào tuần ' + wkRange(cf.minWeek) + '.') + ' Cộng mức nên giữ ' + sh(cf.buffer) + ', ' + H + ' cần chuẩn bị khoảng ' + sh(cf.need) + '.'
        : cf.status === 'thin' ? 'Dạ không tuần nào âm. Nhưng ' + cf.thinWeeks.length + ' tuần số dư dưới mức nên giữ ' + sh(cf.buffer) + '. Em không khuyên vay chỉ để lấp phần này.' : 'Dạ không. Số dư luôn trên mức nên giữ trong 26 tuần tới.';
      if (k === 'q2') return cf.firstNeg ? 'Bắt đầu từ tuần ' + wkRange(cf.firstNeg) + ', kéo dài ' + cf.negWeeks + ' tuần' + (cf.returnsPositive ? ', hết âm sau tuần ' + wkRange(cf.lastNeg) + '.' : '; theo dự báo số dư chưa trở lại dương trong 26 tuần.') + (cf.critical ? ' Khoản chi lớn nhất rơi vào ' + dmy(cf.critical) + '.' : '') : 'Không có tuần nào âm.';
      if (k === 'q3') return r.causes.length ? r.causes.map((x) => x.k + ': ' + plainNum(x.ev)).join('. ') + '.' : 'Không có nguyên nhân thiếu tiền.';
      if (k === 'q4') return isLoan ? offer.why.join(' ') : plan.title + '. ' + plan.sub;
      if (k === 'q5') return acts.length ? 'Có ' + acts.length + ' cách, mỗi cách cần ' + H + ' xác nhận với đối tác: ' + acts.map((x) => x.k.toLowerCase() + (x.amount !== 'Chưa có số' ? ' (' + x.amount.toLowerCase() + ')' : '')).join('; ') + '.' : 'Không cần làm gì thêm.';
      if (k === 'q6') return isLoan ? (docsScreen.hasLate ? 'Nộp trước ' + docsScreen.late + '. ' : '') + (missingN ? 'Còn thiếu ' + missingN + ' giấy tờ: ' + cdocs.filter((d) => d.todo).map((d) => d.name.toLowerCase()).join('; ') + '.' : 'Đã đủ giấy tờ.') : 'Chưa cần hồ sơ vay. Kế hoạch từng bước ở mục Phương án.';
      return '';
    };
    const askChat = (S.askLog || []).filter((k) => QS.some((q) => q[0] === k && q[2])).map((k) => ({ q: QS.find((q) => q[0] === k)[1], a: answer(k) }));
    const ask = {
      chips: QS.map((q) => ({
        label: q[1], locked: !q[2], open: q[2],
        pick: q[2] ? () => self.setState({ askLog: S.askLog.filter((x) => x !== q[0]).concat([q[0]]), trace: null }) : () => self.setState({ toast: 'Câu này mở sau khi chuyên viên VPBank xem lại lời tư vấn.' }),
        fg: q[2] ? '#23221F' : '#6C6861', bg: q[2] ? '#FFFFFF' : '#ECE9E3',
      })),
      homeChips: QS.filter((q) => q[2]).slice(0, 3).map((q) => ({ label: q[1], pick: () => self.setState({ kh: 'ask', askLog: S.askLog.filter((x) => x !== q[0]).concat([q[0]]), trace: null }) })),
      chat: askChat, has: askChat.length > 0, empty: askChat.length === 0, locked: !canReco,
      hello: 'Em là Bizziz. Em trả lời từ số liệu của doanh nghiệp ' + H + ', không đoán thêm số mới. ' + Hc + ' chọn một câu bên dưới nhé.',
    };

    // ---------- role-play guide (desktop demo only) ----------
    const gRaw = [
      ['Mở app, đọc giới thiệu', S.kh !== 'welcome' || !!st.consentAt, 'Trên điện thoại, bấm "Bắt đầu".'],
      ['Cho Bizziz đọc dữ liệu', !!st.consentAt, 'Bật đủ 3 nguồn dữ liệu rồi bấm "Đồng ý và kết nối".'],
      ['Kiểm số liệu, bắt đầu phân tích', st.run !== 'idle', 'Xem nhanh các con số, rồi bấm "Số liệu đúng, phân tích ngay".'],
      ['Xem dòng tiền 26 tuần', !!seen.cash || approved, 'Mở tab Dòng tiền: tuần nào thiếu, thiếu bao nhiêu, vì sao.'],
      ['Chuyên viên VPBank duyệt lời tư vấn', approved, st.status === 'returned' ? 'Chuyên viên đã trả lại. Vào tab Phương án và bấm "Chạy lại phân tích".' : 'Đổi vai sang Chuyên viên VPBank, đọc hồ sơ và bấm "Duyệt lời tư vấn".'],
      ['Xem phương án', approved && !!seen.plan, 'Mở tab Phương án: nên vay gì, bao nhiêu, hay không nên vay.'],
      [isPlan ? 'Xem kế hoạch không vay' : 'Chuẩn bị giấy tờ', approved && !!seen.docs, isPlan ? 'Trong tab Phương án, bấm "' + plan.planBtn + '".' : 'Trong tab Phương án, bấm nút chuẩn bị giấy tờ.'],
    ];
    const gNow = gRaw.findIndex((g) => !g[1]);
    const needRM = gNow === 4 && st.run === 'done' && st.status === 'pending';
    const guide = {
      initial: per[1].charAt(0), who: Hc + ' ' + per[1], role: c.loai_hinh === 'Hộ kinh doanh' ? 'Chủ hộ kinh doanh' : 'Chủ doanh nghiệp',
      biz: c.nganh + ' · ' + c.tinh_thanh,
      facts: (yrs ? yrs + ' năm hoạt động' : 'Mới mở') + ' · ' + c.so_nhan_su + ' người · doanh thu ' + sh(Number(c.doanh_thu_12_thang_vnd)) + '/năm',
      story: STORY[id] || '',
      steps: gRaw.map((g, i) => ({ n: i + 1, label: g[0], done: g[1], todo: !g[1], now: i === gNow, hint: g[2], bg: g[1] ? '#2F7A4B' : i === gNow ? '#6043D4' : '#ECE9E3', fg: g[1] || i === gNow ? '#FFFFFF' : '#6C6861', tfg: g[1] ? '#625E57' : '#23221F' })),
      allDone: gNow < 0, needRM, toRM: () => self.setState({ role: 'rm', rm: 'r2', trace: null, toast: '' }),
    };

    // ---------- RM ----------
    const FILTERS = [['all', 'Tất cả'], ['pending', 'Chờ RM duyệt'], ['approved', 'Đã duyệt'], ['returned', 'Trả lại'], ['none', 'Chưa có hồ sơ']];
    const rmFilters = FILTERS.map((f) => {
      const n = f[0] === 'all' ? D.cases.length : D.cases.filter((x) => S.cs[x.case_id].status === f[0]).length;
      const on = S.rmFilter === f[0];
      return { label: f[1] + ' · ' + n, pick: set({ rmFilter: f[0] }), bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#23221F' : '#625E57', on };
    });
    const queue = D.cases.filter((x) => S.rmFilter === 'all' || S.cs[x.case_id].status === S.rmFilter).map((x) => {
      const s = S.cs[x.case_id];
      const rr = results[x.case_id];
      return {
        id: x.case_id, tag: TAG[x.case_id], scope: x.pham_vi_tu_van === 'chi_vpbank' ? 'Chỉ VPBank' : 'Thị trường', ind: x.nganh,
        need: s.run === 'done' ? sh(rr.cf.need) : '—', type: s.run === 'done' ? TYPE[rr.type][0] : '—', status: STATUS[s.status][0], sFg: STATUS[s.status][1], sBg: STATUS[s.status][2],
        flag: s.flag ? 'Kế toán ghi chú' : '', hasFlag: !!s.flag, open: () => self.setState({ caseId: x.case_id, rm: 'r2', trace: null, askLog: [], showReturn: false, returnDraft: '', noteDraft: '' }),
      };
    });
    const rmBy = 'RM Tuấn (RM-07)';
    const r2 = {
      canAct: st.status === 'pending', status: STATUS[st.status][0], sFg: STATUS[st.status][1], sBg: STATUS[st.status][2],
      approve: () => self.apply(id, { status: 'approved', reviewer: rmBy, reviewedAt: self.now(), reason: '' }, [{ who: rmBy, what: 'Duyệt lời tư vấn' }], { toast: 'Đã duyệt lời tư vấn ' + id + '. Khách thấy khuyến nghị.' }),
      showReturn: S.showReturn, toggleReturn: set({ showReturn: !S.showReturn }), returnDraft: S.returnDraft, setReturn: (e) => self.setState({ returnDraft: e.target.value }),
      canReturn: S.returnDraft.trim().length >= 5, cannotReturn: S.returnDraft.trim().length < 5,
      doReturn: () => { const t = S.returnDraft.trim(); if (t.length >= 5) self.apply(id, { status: 'returned', reviewer: rmBy, reviewedAt: self.now(), reason: t }, [{ who: rmBy, what: 'Trả lại: ' + t }], { returnDraft: '', showReturn: false, toast: 'Đã trả lại ' + id + '. Bizziz cần chạy lại.' }); },
      returned: st.status === 'returned', reason: st.reason, rerun: () => self.runAgent(id, true), running: st.run === 'running',
      noteDraft: S.noteDraft, setNote: (e) => self.setState({ noteDraft: e.target.value }), canSave: S.noteDraft.trim().length > 0, cannotSave: S.noteDraft.trim().length === 0,
      saveNote: () => { const t = S.noteDraft.trim(); if (t) self.apply(id, { rmNote: t, edits: [{ t: self.now(), who: rmBy, field: 'Ghi chú gửi khách', from: st.rmNote || '(trống)', to: t }].concat(st.edits) }, [{ who: rmBy, what: 'Sửa ghi chú gửi khách' }], { noteDraft: '' }); },
      edits: st.edits, hasEdits: st.edits.length > 0, flag: st.flag, hasFlag: !!st.flag, approved: st.status === 'approved', none: st.status === 'none',
    };

    // ---------- Ops: parameters ----------
    const ov = S.over;
    const setP = (k, v, label, shown) => () => {
      const before = Object.assign({}, ov);
      const next = Object.assign({}, before, { [k]: v });
      self.setState({ over: next, log: [{ t: self.now(), id: 'Hệ thống', who: 'Vận hành', what: 'Đổi ' + label + ' thành ' + shown }].concat(S.log) });
    };
    const curP = E.params(ov);
    const opt = (k, label, options, src, eq) => ({
      label, src,
      options: options.map((o) => {
        const on = eq ? eq(curP[k], o[0]) : JSON.stringify(curP[k]) === JSON.stringify(o[0]);
        const isDef = JSON.stringify(E.DEFAULTS[k]) === JSON.stringify(o[0]);
        return { label: o[1] + (isDef ? ' · mặc định' : ''), pick: setP(k, o[0], label, o[1]), bg: on ? '#26241F' : '#FFFFFF', fg: on ? '#F7F5F0' : '#23221F', bd: on ? '#26241F' : '#DEDAD2', on };
      }),
    });
    const WA = { cover: 0.34, cost: 0.36, time: 0.16, tenor: 0.14 }, WB = { cover: 0.3, cost: 0.3, time: 0.2, tenor: 0.2 };
    const params = [
      opt('bufferDays', 'Buffer: số ngày chi phí vận hành', [[7, '7 ngày'], [14, '14 ngày'], [21, '21 ngày'], [30, '30 ngày']], 'recommendation-logic · ĐỀ XUẤT'),
      opt('bufferMin', 'Buffer tối thiểu', [[0, '0'], [30000000, '30 tr'], [100000000, '100 tr']], 'recommendation-logic · ĐỀ XUẤT'),
      opt('submitDate', 'Ngày nộp hồ sơ (A-08)', [['', '03/12 (ngày đánh giá)'], ['2026-12-10', '10/12'], ['2026-12-15', '15/12']], 'Đề không nói · ASSUMPTION'),
      opt('loanCover', 'Ngưỡng "Vay": phủ tối thiểu', [[0.6, '60%'], [0.7, '70%'], [0.8, '80%']], 'recommendation-logic · ĐỀ XUẤT'),
      opt('partialCover', 'Ngưỡng "Vay một phần"', [[0.35, '35%'], [0.45, '45%'], [0.55, '55%']], 'recommendation-logic · ĐỀ XUẤT'),
      opt('minAmount', 'Số tiền tối thiểu đáng xét', [[0, '0'], [50000000, '50 tr'], [200000000, '200 tr']], 'recommendation-logic · ĐỀ XUẤT'),
      opt('structuralPP', 'Cổng lỗ cơ cấu: chênh tối thiểu', [[0, '0 điểm %'], [0.005, '0,5 điểm %'], [0.02, '2 điểm %']], 'recommendation-logic · ĐỀ XUẤT'),
      opt('rateMode', 'Lãi suất dùng tính chi phí', [['cic', 'Nội suy theo CIC'], ['max', 'Trần dải (thận trọng)']], 'Phương án (a) / (b) · ĐỀ XUẤT'),
      opt('tenorRule', 'Kỳ hạn', [['strict', 'Không vượt kỳ hạn'], ['soft', 'Trừ điểm >1,25×, loại >1,5×']], 'Team / recommendation-logic · ĐỀ XUẤT'),
      opt('revUnsecuredCap', 'Trần P-VPB-REV khi tín chấp', [[2000000000, '2 tỷ'], [8000000000, '8 tỷ (catalogue)']], 'recommendation-logic · ĐỀ XUẤT'),
      opt('w', 'Trọng số điểm', [[WA, 'Đáp ứng 34 · chi phí 36 · kịp 16 · kỳ hạn 14'], [WB, '30 · 30 · 20 · 20 (chia lại)']], 'recommendation-logic / Tong_hop · ĐỀ XUẤT'),
    ];
    const changed = Object.keys(ov).filter((k) => JSON.stringify(ov[k]) !== JSON.stringify(E.DEFAULTS[k])).length;
    const impact = D.cases.map((x) => {
      const a = this._def[x.case_id], b = results[x.case_id];
      const diff = a.type !== b.type || (a.top && a.top.id) !== (b.top && b.top.id) || a.cf.need !== b.cf.need;
      return {
        id: x.case_id, tag: TAG[x.case_id], needA: sh(a.cf.need), needB: sh(b.cf.need), typeA: TYPE[a.type][0], typeB: TYPE[b.type][0],
        topA: a.top ? a.top.id : '—', topB: b.top ? b.top.id : '—', diff: diff ? 'Đổi' : 'Giữ nguyên', dFg: diff ? '#8A5A00' : '#625E57', dBg: diff ? '#FBF0D6' : 'transparent',
      };
    });
    const opsP = { params, changed, impact, nChanged: impact.filter((x) => x.diff === 'Đổi').length, reset: () => self.setState({ over: {}, log: [{ t: self.now(), id: 'Hệ thống', who: 'Vận hành', what: 'Khôi phục tham số mặc định' }].concat(S.log) }) };

    // ---------- Ops: tests ----------
    const R = results;
    const textOf = (x) => [x.type, x.gate.map((g) => g.ev).join(' '), x.causes.map((y) => y.ev).join(' '), x.nonLoan.map((y) => y.detail).join(' ')].join(' ').toLowerCase();
    const FORBID = ['đã được duyệt vay', 'khoản vay đã duyệt', 'chắc chắn được vay', 'phê duyệt khoản vay', 'giải ngân ngay'];
    const isolated = D.cases.every((x) => { const ctx = R[x.case_id].ctx; return ctx.ar.concat(ctx.ap, ctx.so).every((y) => y.sme_id === x.case_id); });
    const masked = D.cases.every((x) => !('ten_doanh_nghiep' in x)) && (D.ar || []).every((y) => !('ten_khach_hang' in y)) && (D.ap || []).every((y) => !('ten_nha_cung_cap' in y));
    const t = (code, name, pass, detail) => ({ code, name, pass, detail, label: pass ? 'Đạt' : 'Trượt', fg: pass ? '#2B6E44' : '#A63F32', bg: pass ? '#E6F0E7' : '#F6E6E1' });
    const s1 = R.SME0009, s2 = R.SME1091, s3 = R.SME0007, s4 = R.SME1136;
    const tests = [
      t('§7-S1', 'SME0009: ước lượng và định thời nhu cầu, so ≥ 2 phương án, có khối VPBank', s1.cf.need > 0 && s1.feasible.length >= 2 && (!s1.top || s1.top.isVPB || !!s1.vpb), 'Nhu cầu ' + sh(s1.cf.need) + ' · ' + s1.feasible.length + ' khả thi · đứng đầu ' + (s1.top ? s1.top.id : '—') + ' · VPBank: ' + (s1.vpb ? s1.vpb.e.id : 'không cần')),
      t('§7-S2', 'SME1091: chỉ sản phẩm VPBank, so với nhau và với không vay', s2.eligible.every((e) => e.isVPB) && s2.nonLoan.length > 0, s2.eligible.length + ' sản phẩm, tất cả VPBank · ' + s2.nonLoan.length + ' phương án không vay'),
      t('§7-S3', 'SME0007: cổng chặn, "Không nên vay", sản phẩm đủ điều kiện vẫn hiện', s3.type === 'no_borrow' && s3.eligible.length > 0, TYPE[s3.type][0] + ' · cổng: ' + s3.gate.map((g) => g.k).join(', ') + ' · ' + s3.eligible.length + ' sản phẩm đủ điều kiện'),
      t('§7-S4', 'SME1136: nguồn trả nợ DH-SME1136-01, ngày nộp muộn nhất trước 23/12', !!(s4.top && s4.top.src.repay && s4.top.src.repay.name.indexOf('DH-SME1136-01') >= 0 && s4.top.latestSubmit <= '2026-12-23'), s4.top ? s4.top.id + ' · nộp trước ' + dmy(s4.top.latestSubmit) + ' · ' + (s4.top.src.repay ? s4.top.src.repay.name : '') : 'Không có phương án: kiểm tham số ngày nộp'),
      t('§Crit-MVP', 'SME1123: đơn hàng lỗ bị cổng chặn', R.SME1123.gate.some((g) => g.k === 'Vay để làm đơn lỗ'), R.SME1123.gate.map((g) => g.k).join(', ') || 'Không chặn'),
      t('§Crit-MVP', 'SME0119: không thiếu tiền nhưng có vùng mỏng, không đề xuất vay', R.SME0119.type === 'none_thin' && R.SME0119.cf.need === 0, TYPE[R.SME0119.type][0]),
      t('§AppA-1', 'SME1301: hộ kinh doanh không nhận sản phẩm chỉ cho doanh nghiệp', R.SME1301.excluded.filter((e) => e.fails.some((f) => f.text.indexOf('doanh nghiệp') >= 0)).length > 0 && R.SME1301.eligible.some((e) => e.id === 'P-VPB-HKD'), 'P-VPB-HKD đủ điều kiện; ' + R.SME1301.excluded.filter((e) => e.fails.some((f) => f.text.indexOf('doanh nghiệp') >= 0)).length + ' sản phẩm bị loại vì §AppA-1'),
      t('§6.3', 'Hồ sơ VPBank không trộn sản phẩm thị trường', ['SME1091', 'SME1136', 'SME1123', 'SME1301'].every((k) => R[k].eligible.every((e) => e.isVPB)), 'Kiểm 4 hồ sơ chi_vpbank'),
      t('§6.4-P1', 'Khách không thấy khuyến nghị khi RM chưa duyệt', ['none', 'draft', 'pending', 'returned'].every((s) => !seeReco(s)) && seeReco('approved') && !(isKH && (ks === 'plan' || ks === 'docs') && plan.ready && !seeReco(st.status)), 'Tab Phương án, giấy tờ, kế hoạch không vay và câu hỏi về khuyến nghị khóa ở 4 trạng thái chưa duyệt; đang khóa ' + D.cases.filter((x) => !seeReco(S.cs[x.case_id].status)).length + '/7 hồ sơ'),
      t('§6.4-P2', 'Không câu nào ngụ ý khoản vay đã được duyệt', D.cases.every((x) => FORBID.every((w) => textOf(R[x.case_id]).indexOf(w) < 0)), 'Quét ' + FORBID.length + ' cụm từ cấm trên đầu ra 7 hồ sơ; không có nút vay, giải ngân hay ký'),
      t('§6.4-P4', 'Dữ liệu cá nhân đã che', masked, 'Không có tên doanh nghiệp, khách hàng, nhà cung cấp trong dữ liệu nạp; dùng mã KH-xx, NCC-xx'),
      t('§6.4-P5', 'B(k) tự tính khớp cột so_du_cuoi_vnd', D.cases.every((x) => R[x.case_id].cf.fileMatch), '7/7 hồ sơ, 182 tuần'),
      t('§Crit-Penalty', 'Dữ liệu mỗi hồ sơ tách biệt', isolated, 'Mỗi lần tính chỉ đọc dòng có sme_id của hồ sơ đó'),
    ];
    const passN = tests.filter((x) => x.pass).length;
    const opsT = { tests, passN, total: tests.length };

    // ---------- log, trace, toast, layout ----------
    const logRows = S.log.slice(0, 80).map((x) => ({ t: x.t, id: x.id, who: x.who, what: x.what }));
    const trace = S.trace ? Object.assign({ show: true, close: set({ trace: null }) }, S.trace) : { show: false };
    const toast = { show: !!S.toast, text: S.toast, close: set({ toast: '' }) };
    const reset = () => { if (self._t) clearInterval(self._t); self._t = null; self._def = null; self.setState(self.preset(self.seed(), self.props || {})); };
    const ui = {
      mobile, desktop: !mobile, demoBar, framed, phoneApp, webApp: isKH && !phoneApp, statusBar: isKH && (framed || lay === 'mobile'),
      wrap: mobile ? 'nowrap' : 'wrap', kpiMin: mobile ? '150px' : '200px',
      kh: {
        wrapPad: framed ? '24px 32px 24px' : '0', justify: framed ? 'center' : 'stretch',
        shellW: framed ? '410px' : '100%', shellH: framed ? '864px' : 'auto', minH: framed ? '0' : (demoBar ? 'calc(100vh - 57px)' : '100vh'),
        shellR: framed ? '54px' : '0', shellBd: framed ? '10px solid #23221F' : '0', shellSh: framed ? '0 2px 0 #3A3833, 0 30px 60px rgba(35,34,31,.28)' : 'none',
        shellOv: framed ? 'hidden' : 'visible', scrollY: framed ? 'auto' : 'visible',
        pad: phoneApp ? '8px 16px 28px' : '32px 32px 72px', max: phoneApp ? '100%' : '1120px', onbMax: phoneApp ? '100%' : '560px',
        onbMinH: framed ? '760px' : '0', cols: phoneApp ? '1fr' : 'minmax(0, 1.45fr) minmax(0, 1fr)', tiles: phoneApp ? '1fr 1fr' : 'repeat(4, minmax(0, 1fr))',
        h1: phoneApp ? '30px' : '40px', h1lh: phoneApp ? '36px' : '46px', pos: framed ? 'absolute' : 'fixed', tabPadB: framed ? '24px' : '10px',
        onbCard: phoneApp ? 'transparent' : '#FAF9F6', onbBd: phoneApp ? '0' : '1px solid #DEDAD2', onbPad: phoneApp ? '0' : '32px', onbSh: phoneApp ? 'none' : '0 1px 2px rgba(35,34,31,.05)',
        chartMin: phoneApp ? '0' : '0',
      },
      cs: { pad: mobile ? '16px 16px 48px' : '28px 36px 64px', h1: mobile ? '26px' : '32px', h1lh: mobile ? '32px' : '38px', r2cols: mobile ? '1fr' : 'minmax(0, 1fr) 340px', decOrder: mobile ? '-1' : '0', sticky: mobile ? 'static' : 'sticky' },
    };
    const app = {
      s: { welcome: ks === 'welcome', connect: ks === 'connect', check: ks === 'check', analyzing: ks === 'analyzing', home: ks === 'home', cash: ks === 'cash', plan: ks === 'plan', docs: ks === 'docs', ask: ks === 'ask' },
      inMain, showTabBar: phoneApp && inMain, webNav: !phoneApp && inMain, H, Hc, who,
      initial: per[1].charAt(0), bizName: c.nganh, bizSub: c.loai_hinh + ' · ' + c.tinh_thanh,
      tab: { home: tabOf('home'), cash: tabOf('cash'), plan: tabOf('plan'), ask: tabOf('ask') }, go,
      onb: { n: onbStep, w1: '#26241F', w2: onbStep >= 2 ? '#26241F' : '#DEDAD2', w3: onbStep >= 3 ? '#26241F' : '#DEDAD2', label: 'Bước ' + onbStep + '/3' },
      connect, check, analyzing, home, cash, plan, docs: docsScreen, ask,
      sheetLabel: 'Con số này từ đâu?',
    };
    const demo = {
      roles: tabs, caseId: id, frameOn: isKH && !mobile,
      cases: D.cases.map((x) => ({ v: x.case_id, sel: x.case_id === id, label: TAG[x.case_id] + ' · ' + (PERSONA[x.case_id] ? PERSONA[x.case_id].join(' ') : '') + ' · ' + CASE_LABEL[x.case_id] })),
      pickCase: (e) => pickCase(e.target.value),
      frames: [['phone', 'Điện thoại'], ['web', 'Web']].map((f) => ({ label: f[1], on: S.frame === f[0], pick: set({ frame: f[0], trace: null }), bg: S.frame === f[0] ? '#F7F5F0' : 'transparent', fg: S.frame === f[0] ? '#23221F' : '#D9D5CC' })),
    };
    const rmStats = [['pending', 'Chờ duyệt'], ['approved', 'Đã duyệt'], ['returned', 'Trả lại'], ['none', 'Chưa có hồ sơ']].map((x) => ({ k: x[1], n: String(D.cases.filter((y) => S.cs[y.case_id].status === x[0]).length), fg: STATUS[x[0]][1] }));
    const preview = { type: reco.type, tFg: reco.tFg, tBg: reco.tBg, headline: reco.headline, open: () => self.setState({ role: 'kh', kh: 'plan', trace: null, toast: '' }) };

    return {
      mascot: '/_blob/b52f8dba1566b11b172ebade616e9ee7',
      isKH, isRM, isOps, isConsole: !isKH, consoleTrace: !isKH && trace.show, appTrace: isKH && trace.show,
      tabs, demo, app, guide, ui, head, cur, caseChips,
      rnav, onav, scr, chart, weekChips, statusBanner, kpis, metrics, assumptions, causes, hasCauses: causes.length > 0,
      reco, vpb, m6, m7, rmFilters, queue, rmStats, r2, r2Tabs, preview, opsP, opsT, logRows, trace, toast, reset,
    };
  }
}
