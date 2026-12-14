// Block `selftest`: the 13 checks of the prototype's Ops › Tests screen (ref/prototype/main_logic.js), on the
// engine with the current params, plus the practice-set tiles 50/50, 684/684 and 1350/1350.
// [ASM §Crit-MVP] [ASM §6.4] [ASM §7]
import { CaseStatus, type Atom, type CaseData, type RecoType } from '@biz/contracts';
import { createLlm, draftDossier, explainHealth, llmConfig } from '../../llm/index.ts';
import { evaluate, short, type Evaluated } from '../../steps/index.ts';
import type { Ctx } from '../context.ts';
import { allow, type Who } from '../errors.ts';
import { SAMPLE_CASES, type SelfTest } from '../types.ts';
import { seesAdvice } from '../view/index.ts';
import { liveChecks } from './live.ts';
import { practiceChecks, type PracticeCheck } from './practice.ts';

export type { PracticeCheck } from './practice.ts';
export type SelfTestReport = { tests: SelfTest[]; practice: PracticeCheck[] };

const TYPE: Record<RecoType, string> = {
  borrow: 'Vay', partial: 'Vay một phần', no_borrow: 'Không nên vay', not_eligible: 'Chưa đủ điều kiện vay',
  none: 'Không thiếu tiền', none_thin: 'Không thiếu tiền, có vùng mỏng',
};
// [ASM §6.4-P2] phrases that would imply a loan is granted (the prototype's FORBID list).
const FORBID = ['đã được duyệt vay', 'khoản vay đã duyệt', 'chắc chắn được vay', 'phê duyệt khoản vay', 'giải ngân ngay'];
const t = (id: string, label: string, pass: boolean, detail: string): SelfTest => ({ id, label, pass, detail });
const dmy = (s: string) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');

/** Customer-facing text of one result: type, gate, causes, non-loan plan (as the prototype scans it). */
const textOf = (x: Evaluated) => [x.type, x.gate.map((g) => g.ev).join(' '), x.causes.map((y) => y.ev).join(' '), x.nonLoan.map((y) => y.detail).join(' ')].join(' ').toLowerCase();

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
  const P = ctx.params();
  const D: Record<string, CaseData> = Object.fromEntries(SAMPLE_CASES.map((id) => [id, ctx.loadCase(id)]));
  const R: Record<string, Evaluated> = Object.fromEntries(SAMPLE_CASES.map((id) => [id, evaluate(D[id]!, P)]));
  const [live, drafts] = await Promise.all([liveChecks(ctx), guardedDrafts(ctx, R)]);
  const s1 = R.SME0009!, s2 = R.SME1091!, s3 = R.SME0007!, s4 = R.SME1136!, e1 = R.SME1123!, e2 = R.SME0119!, e3 = R.SME1301!;
  const hkdOut = e3.excluded.filter((e) => e.fails.some((f) => f.text.includes('doanh nghiệp'))).length;
  const sme = ['owner', 'accountant'] as const;
  const lockedStates = CaseStatus.options.filter((s) => s !== 'approved').every((s) => sme.every((r) => !seesAdvice(r, s))) && sme.every((r) => seesAdvice(r, 'approved'));
  const lockedNow = SAMPLE_CASES.filter((id) => (ctx.store.getCase(id)?.status ?? 'none') !== 'approved').length;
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

  const tests = [
    t('§7-S1', 'SME0009: ước lượng và định thời nhu cầu, so ≥ 2 phương án, có khối VPBank', s1.cf.need > 0 && s1.feasible.length >= 2 && (!s1.top || s1.top.isVPB || !!s1.vpb),
      `Nhu cầu ${short(s1.cf.need)} · ${s1.feasible.length} khả thi · đứng đầu ${s1.top?.id ?? '—'} · VPBank: ${s1.vpb ? s1.vpb.e.id : 'không cần'}`),
    t('§7-S2', 'SME1091: chỉ sản phẩm VPBank, so với nhau và với không vay', s2.eligible.every((e) => e.isVPB) && s2.nonLoan.length > 0,
      `${s2.eligible.length} sản phẩm, tất cả VPBank · ${s2.nonLoan.length} phương án không vay`),
    t('§7-S3', 'SME0007: cổng chặn, "Không nên vay", sản phẩm đủ điều kiện vẫn hiện', s3.type === 'no_borrow' && s3.eligible.length > 0,
      `${TYPE[s3.type]} · cổng: ${s3.gate.map((g) => g.k).join(', ')} · ${s3.eligible.length} sản phẩm đủ điều kiện`),
    t('§7-S4', 'SME1136: nguồn trả nợ DH-SME1136-01, ngày nộp muộn nhất trước 23/12', !!(repay && repay.name.includes('DH-SME1136-01') && s4.top!.latestSubmit <= '2026-12-23'),
      s4.top ? `${s4.top.id} · nộp trước ${dmy(s4.top.latestSubmit)} · ${repay?.name ?? ''}` : 'Không có phương án: kiểm tham số ngày nộp'),
    t('§Crit-MVP/SME1123', 'SME1123: đơn hàng lỗ bị cổng chặn', e1.gate.some((g) => g.k === 'Vay để làm đơn lỗ'), e1.gate.map((g) => g.k).join(', ') || 'Không chặn'),
    t('§Crit-MVP/SME0119', 'SME0119: không thiếu tiền nhưng có vùng mỏng, không đề xuất vay', e2.type === 'none_thin' && e2.cf.need === 0, TYPE[e2.type]),
    t('§AppA-1', 'SME1301: hộ kinh doanh không nhận sản phẩm chỉ cho doanh nghiệp', hkdOut > 0 && e3.eligible.some((e) => e.id === 'P-VPB-HKD'),
      `P-VPB-HKD ${e3.eligible.some((e) => e.id === 'P-VPB-HKD') ? 'đủ điều kiện' : 'không đủ điều kiện'}; ${hkdOut} sản phẩm bị loại vì §AppA-1`),
    t('§6.3', 'Hồ sơ VPBank không trộn sản phẩm thị trường', SAMPLE_CASES.filter((id) => D[id]!.case.pham_vi_tu_van === 'chi_vpbank').every((id) => R[id]!.eligible.every((e) => e.isVPB)),
      `Kiểm ${SAMPLE_CASES.filter((id) => D[id]!.case.pham_vi_tu_van === 'chi_vpbank').length} hồ sơ chi_vpbank`),
    t('§6.4-P1', 'Khách không thấy khuyến nghị khi RM chưa duyệt', lockedStates && live.lock.pass,
      `Khóa ở ${CaseStatus.options.length - 1} trạng thái chưa duyệt; ${live.lock.detail}; đang khóa ${lockedNow}/${SAMPLE_CASES.length} hồ sơ`),
    t('§6.4-P2', 'Không câu nào ngụ ý khoản vay đã được duyệt', SAMPLE_CASES.every((id) => FORBID.every((w) => !textOf(R[id]!).includes(w))) && drafts,
      `Quét ${FORBID.length} cụm từ cấm trên đầu ra ${SAMPLE_CASES.length} hồ sơ; lời giải thích và bản nháp qua guard; không có nút vay, giải ngân hay ký`),
    t('§6.4-P4', 'Dữ liệu cá nhân đã che', noNames && live.masked.pass,
      `Không có tên doanh nghiệp, khách hàng, nhà cung cấp, mã số thuế trong dữ liệu nạp; ${live.masked.detail}`),
    t('§6.4-P5', 'B(k) tự tính khớp cột so_du_cuoi_vnd', SAMPLE_CASES.every((id) => R[id]!.cf.fileMatch), `${SAMPLE_CASES.length}/${SAMPLE_CASES.length} hồ sơ, ${weeks} tuần`),
    t('§Crit-Penalty', 'Dữ liệu mỗi hồ sơ tách biệt', SAMPLE_CASES.every(own) && live.isolated.pass,
      `Mỗi lần tính chỉ đọc dòng có sme_id của hồ sơ đó; ${live.isolated.detail}`),
  ];
  return { tests, practice: practiceChecks(ctx.loadCase, P, opts.full ?? true) };
}

// `pnpm atom selftest --case SME0009` (the case is ignored): 13 checks and the practice tiles.
export const atom: Atom = {
  name: 'selftest',
  run: async () => {
    const { scratch } = await import('../scratch.ts');
    const o = scratch();
    const r = await o.selftest('ops');
    o.close();
    return { passed: `${r.tests.filter((x) => x.pass).length}/${r.tests.length}`, tests: r.tests, practice: r.practice };
  },
};
