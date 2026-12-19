// Block `selftest`: the 13 checks of the prototype's Ops › Tests screen (ref/prototype/main_logic.js), on the
// engine with the current params, plus the practice-set tiles 50/50, 684/684 and 1350/1350.
// [ASM §Crit-MVP] [ASM §6.4] [ASM §7]
import { BANNED_PHRASES, byLang, CaseStatus, findBanned, plainText, type Atom, type CaseData, type RecoType } from '@biz/contracts';
import { createLlm, draftDossier, explainHealth, llmConfig } from '../../llm/index.ts';
import { dmy as dmyEn, evaluate, failText, gateLabel, many, short, type Evaluated } from '../../steps/index.ts';
import type { Ctx } from '../context.ts';
import { allow, type Who } from '../errors.ts';
import { SAMPLE_CASES, type SelfTest } from '../types.ts';
import { seesAdvice } from '../view/index.ts';
import { liveChecks } from './live.ts';
import { practiceChecks, type PracticeCheck } from './practice.ts';

export type { PracticeCheck } from './practice.ts';
export type SelfTestReport = { tests: SelfTest[]; practice: PracticeCheck[] };

const T = byLang({
  en: {
    type: {
      borrow: 'Borrow', partial: 'Borrow part', no_borrow: "Don't borrow yet", not_eligible: 'Not eligible yet',
      none: 'No shortfall', none_thin: 'No shortfall, some weeks run low',
    } as Record<RecoType, string>,
    dmy: dmyEn,
    s1: ['SME0009: sizes and times the need, compares ≥ 2 options, has the VPBank block',
      (need: string, n: number, top: string, vpb: string) => `Need ${need} · ${n} feasible · top ${top} · VPBank: ${vpb}`],
    notNeeded: 'not needed',
    s2: ['SME1091: VPBank products only, compared with each other and with not borrowing',
      (n: number, m: number) => `${many(n, 'product')}, all VPBank · ${many(m, 'option')} without a loan`],
    s3: ['SME0007: the gate blocks, "Don\'t borrow yet", eligible products still shown',
      (type: string, gate: string, n: number) => `${type} · gate: ${gate} · ${many(n, 'eligible product')}`],
    s4: ['SME1136: repayment source DH-SME1136-01, latest submission date before 23 Dec',
      (id: string, by: string, repay: string) => `${id} · submit by ${by} · ${repay}`, 'No option: check the submission date parameter'],
    e1: 'SME1123: the gate blocks a loss-making order',
    open: 'Not blocked',
    e2: 'SME0119: no shortfall but some weeks run low, no loan suggested',
    e3: ['SME1301: a household business gets no company-only product',
      (ok: boolean, n: number) => `P-VPB-HKD ${ok ? 'eligible' : 'not eligible'}; ${many(n, 'product')} excluded under §AppA-1`],
    vpb: ['VPBank cases do not mix in market products', (n: number) => `Checked ${many(n, 'chi_vpbank case')}`],
    p1: ["The customer does not see the recommendation before the RM's review",
      (n: number, live: string, locked: number, all: number) => `Locked in ${n} states before review; ${live}; ${locked}/${all} cases locked now`],
    p2: ['No sentence implies a loan decision has been made',
      (n: number, m: number) => `Scanned ${n} banned phrases in the output of ${m} cases; explanations and drafts pass the guard; no button to borrow, release funds or sign`],
    p4: ['Personal data is masked', (live: string) => `No business, customer or supplier name and no tax id in the loaded data; ${live}`],
    p5: ['B(k) as computed matches the so_du_cuoi_vnd column', (n: number, w: number) => `${n}/${n} cases, ${w} weeks`],
    pen: ["Each case's data is kept apart", (live: string) => `Each computation reads only the rows with that case's sme_id; ${live}`],
  },
  vi: {
    type: {
      borrow: 'Vay', partial: 'Vay một phần', no_borrow: 'Không nên vay', not_eligible: 'Chưa đủ điều kiện vay',
      none: 'Không thiếu tiền', none_thin: 'Không thiếu tiền, có vùng mỏng',
    } as Record<RecoType, string>,
    dmy: (s: string) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—'),
    s1: ['SME0009: ước lượng và định thời nhu cầu, so ≥ 2 phương án, có khối VPBank',
      (need: string, n: number, top: string, vpb: string) => `Nhu cầu ${need} · ${n} khả thi · đứng đầu ${top} · VPBank: ${vpb}`],
    notNeeded: 'không cần',
    s2: ['SME1091: chỉ sản phẩm VPBank, so với nhau và với không vay',
      (n: number, m: number) => `${n} sản phẩm, tất cả VPBank · ${m} phương án không vay`],
    s3: ['SME0007: cổng chặn, "Không nên vay", sản phẩm đủ điều kiện vẫn hiện',
      (type: string, gate: string, n: number) => `${type} · cổng: ${gate} · ${n} sản phẩm đủ điều kiện`],
    s4: ['SME1136: nguồn trả nợ DH-SME1136-01, ngày nộp muộn nhất trước 23/12',
      (id: string, by: string, repay: string) => `${id} · nộp trước ${by} · ${repay}`, 'Không có phương án: kiểm tham số ngày nộp'],
    e1: 'SME1123: đơn hàng lỗ bị cổng chặn',
    open: 'Không chặn',
    e2: 'SME0119: không thiếu tiền nhưng có vùng mỏng, không đề xuất vay',
    e3: ['SME1301: hộ kinh doanh không nhận sản phẩm chỉ cho doanh nghiệp',
      (ok: boolean, n: number) => `P-VPB-HKD ${ok ? 'đủ điều kiện' : 'không đủ điều kiện'}; ${n} sản phẩm bị loại vì §AppA-1`],
    vpb: ['Hồ sơ VPBank không trộn sản phẩm thị trường', (n: number) => `Kiểm ${n} hồ sơ chi_vpbank`],
    p1: ['Khách không thấy khuyến nghị khi RM chưa duyệt',
      (n: number, live: string, locked: number, all: number) => `Khóa ở ${n} trạng thái chưa duyệt; ${live}; đang khóa ${locked}/${all} hồ sơ`],
    p2: ['Không câu nào ngụ ý khoản vay đã được duyệt',
      (n: number, m: number) => `Quét ${n} cụm từ cấm trên đầu ra ${m} hồ sơ; lời giải thích và bản nháp qua guard; không có nút vay, giải ngân hay ký`],
    p4: ['Dữ liệu cá nhân đã che', (live: string) => `Không có tên doanh nghiệp, khách hàng, nhà cung cấp, mã số thuế trong dữ liệu nạp; ${live}`],
    p5: ['B(k) tự tính khớp cột so_du_cuoi_vnd', (n: number, w: number) => `${n}/${n} hồ sơ, ${w} tuần`],
    pen: ['Dữ liệu mỗi hồ sơ tách biệt', (live: string) => `Mỗi lần tính chỉ đọc dòng có sme_id của hồ sơ đó; ${live}`],
  },
} as const);
const t = (id: string, label: string, pass: boolean, detail: string): SelfTest => ({ id, label, pass, detail });

/** Customer-facing text of one result as the owner reads it: type, gate, causes, non-loan plan, product names. */
const textOf = (x: Evaluated) =>
  plainText([x.type, ...x.gate.map((g) => g.ev), ...x.causes.map((y) => y.ev), ...x.nonLoan.map((y) => y.detail), ...x.eligible.map((e) => e.name)].join(' · '), x.cf.weeks);

/** The two LLM jobs in mock mode on every sample case: the code-written text passes the guard (banned words, codes, numbers). */
async function guardedDrafts(ctx: Ctx, R: Record<string, Evaluated>): Promise<boolean> {
  const llm = createLlm({ config: { ...llmConfig(), mode: 'mock' } });
  const runs = SAMPLE_CASES.map(async (id) => {
    const job = { llm, caseId: id, dict: ctx.dict(id) };
    const [h, d] = await Promise.all([explainHealth(R[id]!, job), draftDossier(R[id]!, job)]);
    return h.call.guard.pass && d.call.guard.pass;
  });
  return (await Promise.all(runs)).every(Boolean);
}

export async function selftest(ctx: Ctx, who?: Who, opts: { full?: boolean } = {}): Promise<SelfTestReport> {
  if (who) allow('selftest', who);
  const P = await ctx.params();
  const D: Record<string, CaseData> = Object.fromEntries(SAMPLE_CASES.map((id) => [id, ctx.loadCase(id)]));
  const R: Record<string, Evaluated> = Object.fromEntries(SAMPLE_CASES.map((id) => [id, evaluate(D[id]!, P)]));
  const [live, drafts] = await Promise.all([liveChecks(ctx), guardedDrafts(ctx, R)]);
  const s1 = R.SME0009!, s2 = R.SME1091!, s3 = R.SME0007!, s4 = R.SME1136!, e1 = R.SME1123!, e2 = R.SME0119!, e3 = R.SME1301!;
  const L = T(), TYPE = L.type, dmy = L.dmy;
  const hkdOut = e3.excluded.filter((e) => e.fails.some((f) => f.text === failText().bizOnly)).length;
  const sme = ['owner', 'accountant'] as const;
  const lockedStates = CaseStatus.options.filter((s) => s !== 'approved').every((s) => sme.every((r) => !seesAdvice(r, s))) && sme.every((r) => seesAdvice(r, 'approved'));
  const states = await Promise.all(SAMPLE_CASES.map((id) => ctx.store.getCase(id)));
  const lockedNow = states.filter((st) => (st?.status ?? 'none') !== 'approved').length;
  const noNames = SAMPLE_CASES.every((id) => {
    const d = D[id]!;
    return !('ten_doanh_nghiep' in d.case) && !('ma_so_thue_gia_lap' in d.case) && d.ar.every((y) => !('ten_khach_hang' in y)) &&
      d.ap.every((y) => !('ten_nha_cung_cap' in y)) && d.orders.every((y) => !('ten_khach_hang' in y));
  });
  const own = (id: string) => {
    const d = D[id]!, c = R[id]!.ctx;
    return [...d.weekly, ...d.ar, ...d.ap, ...d.orders, ...d.docs, ...d.monthly, ...c.ar, ...c.ap, ...c.so].every((y) => y.sme_id === id);
  };
  const weeks = SAMPLE_CASES.reduce((n, id) => n + R[id]!.cf.weeks.length, 0);
  const repay = s4.top?.src.repay;

  const gates = (x: Evaluated) => x.gate.map((g) => gateLabel(g.k)).join(', ');
  const vpbCases = SAMPLE_CASES.filter((id) => D[id]!.case.pham_vi_tu_van === 'chi_vpbank');
  const hkd = e3.eligible.some((e) => e.id === 'P-VPB-HKD');
  const tests = [
    t('§7-S1', L.s1[0], s1.cf.need > 0 && s1.feasible.length >= 2 && (!s1.top || s1.top.isVPB || !!s1.vpb),
      L.s1[1](short(s1.cf.need), s1.feasible.length, s1.top?.id ?? '—', s1.vpb ? s1.vpb.e.id : L.notNeeded)),
    t('§7-S2', L.s2[0], s2.eligible.every((e) => e.isVPB) && s2.nonLoan.length > 0, L.s2[1](s2.eligible.length, s2.nonLoan.length)),
    t('§7-S3', L.s3[0], s3.type === 'no_borrow' && s3.eligible.length > 0, L.s3[1](TYPE[s3.type], gates(s3), s3.eligible.length)),
    t('§7-S4', L.s4[0], !!(repay && repay.name.includes('DH-SME1136-01') && s4.top!.latestSubmit <= '2026-12-23'),
      s4.top ? L.s4[1](s4.top.id, dmy(s4.top.latestSubmit), repay?.name ?? '') : L.s4[2]),
    t('§Crit-MVP/SME1123', L.e1, e1.gate.some((g) => g.k === 'Vay để làm đơn lỗ'), gates(e1) || L.open),
    t('§Crit-MVP/SME0119', L.e2, e2.type === 'none_thin' && e2.cf.need === 0, TYPE[e2.type]),
    t('§AppA-1', L.e3[0], hkdOut > 0 && hkd, L.e3[1](hkd, hkdOut)),
    t('§6.3', L.vpb[0], vpbCases.every((id) => R[id]!.eligible.every((e) => e.isVPB)), L.vpb[1](vpbCases.length)),
    t('§6.4-P1', L.p1[0], lockedStates && live.lock.pass, L.p1[1](CaseStatus.options.length - 1, live.lock.detail, lockedNow, SAMPLE_CASES.length)),
    t('§6.4-P2', L.p2[0], SAMPLE_CASES.every((id) => !findBanned(textOf(R[id]!)).length) && drafts, L.p2[1](BANNED_PHRASES.length, SAMPLE_CASES.length)),
    t('§6.4-P4', L.p4[0], noNames && live.masked.pass, L.p4[1](live.masked.detail)),
    t('§6.4-P5', L.p5[0], SAMPLE_CASES.every((id) => R[id]!.cf.fileMatch), L.p5[1](SAMPLE_CASES.length, weeks)),
    t('§Crit-Penalty', L.pen[0], SAMPLE_CASES.every(own) && live.isolated.pass, L.pen[1](live.isolated.detail)),
  ];
  return { tests, practice: practiceChecks(ctx.loadCase, P, opts.full ?? true) };
}

// `pnpm atom selftest --case SME0009` (the case is ignored): 13 checks and the practice tiles.
export const atom: Atom = {
  name: 'selftest',
  run: async () => {
    const { scratch } = await import('../scratch.ts');
    const o = await scratch();
    const r = await o.selftest('ops');
    await o.close();
    return { passed: `${r.tests.filter((x) => x.pass).length}/${r.tests.length}`, tests: r.tests, practice: r.practice };
  },
};
