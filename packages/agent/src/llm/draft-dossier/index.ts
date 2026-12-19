import { DossierDraft, lang, type Atom } from '@biz/contracts';
import { createLlm } from '../client/index.ts';
import { brief, dossierFacts, factWords, lookup, productName, type DossierInput, type Fact } from '../facts.ts';
import { cap, lower } from '../format.ts';
import { maskDict, withDisclaimer } from '../guard/index.ts';
import { runJob, type JobContext, type JobResult } from '../job.ts';
import { prototypeEvaluate } from '../prototype.ts';

// [ASM §6.2-Recommend] After steps 7–9: rationale, risks, benefits, and a draft note for the RM.
// The verdict, product and every figure come from code; the RM reviews before the customer sees it
// [ASM §6.4-P1]. The rationale ends with the disclaimer [ASM §6.4-P2].

export async function draftDossier(input: DossierInput, ctx: JobContext): Promise<JobResult<DossierDraft>> {
  const facts = dossierFacts(input);
  return runJob(ctx, {
    job: 'draftDossier',
    prompt: 'draft-dossier',
    input: { type: input.type, facts: brief(facts) },
    schema: DossierDraft,
    facts,
    customer: true,
    text: (o) => [o.rationale, ...o.risks, ...o.benefits, o.rmNote].join('\n'),
    template: () => dossierTemplate(input, facts),
    finish: (o) => ({ ...o, rationale: withDisclaimer(o.rationale) }),
  });
}

const RISK: Record<string, string> = {
  tai_tro_don_hang: 'Phụ thuộc đơn giao đúng hạn và bên mua trả tiền.',
  bao_thanh_toan: 'Phụ thuộc bên mua trả đúng hạn.',
  tai_tro_chuoi: 'Phụ thuộc bên mua trả đúng hạn.',
  han_muc_san_co: 'Hạn mức còn ít, chỉ phủ một phần.',
  fintech: 'Lãi cao, kỳ hạn ngắn.',
  tmdt: 'Phụ thuộc đối soát sàn.',
};
const RISK_EN: Record<string, string> = {
  tai_tro_don_hang: 'Depends on the order being delivered on time and the buyer paying.',
  bao_thanh_toan: 'Depends on the buyer paying on time.',
  tai_tro_chuoi: 'Depends on the buyer paying on time.',
  han_muc_san_co: 'Little of the credit line is left, so it covers only part.',
  fintech: 'High interest, short term.',
  tmdt: 'Depends on the marketplace settling payouts.',
};
const items = (facts: Fact[], prefix: string) => facts.filter((x) => new RegExp(`^${prefix}\\d+$`).test(x.id));

/** Code-written draft, ported from reasons/risks/benefits in ref/prototype/main_logic.js. */
export function dossierTemplate(ev: DossierInput, facts: Fact[]): DossierDraft {
  if (lang() === 'en') return dossierEn(ev, facts);
  const d = lookup(facts);
  const { top, type } = ev;
  const missing = d('docsMissing') === factWords().docsDone ? 'Giấy tờ đã đủ.' : `Còn thiếu ${d('docsMissing')}.`;
  const vpb = d('vpbOption') ? ` Phương án VPBank gần nhất: ${d('vpbOption')}` : '';
  if (top) {
    const second = ev.feasible.find((e) => e.id !== top.id);
    // Two ideas, each from its own day: the deadline that keeps the big payment, and the arrival from the start day.
    const from = ev.P.submitDate ? `Nếu nộp ngày ${d('from')}` : `Nếu nộp ngay ngày đánh giá ${d('from')}`;
    return {
      rationale: [
        `Đề xuất ${d('product')}, khoảng ${d('amount')}, phủ ${d('cover')} số tiền cần ${d('need')}, chi phí ước tính ${d('cost')}.`,
        ...(d('latestSubmit') && d('critical') ? [`Nộp trước ${d('latestSubmit')} thì tiền về kịp khoản chi ${d('critical')}.`] : []),
        `${from}, tiền về khoảng ${d('disb')}.`,
        ...(type === 'partial' ? [`Khoản này chỉ phủ một phần; còn thiếu khoảng ${d('remaining')}, cần xử lý bằng cách không vay.`] : []),
        ...(second && d('costGap') ? [`Rẻ hơn khoảng ${d('costGap')} so với ${productName(second)}.`] : []),
      ].join(' '),
      risks: [
        RISK[top.group] ?? (d('repay') ? `Trả bằng dòng tiền chung: ${lower(d('repay'))}.` : 'Chưa có nguồn trả nợ rõ.'),
        ...(d('topShare') ? [`Tiền khách nợ tập trung: ${d('topShare')}.`] : []),
        `Lãi suất ${d('rate')}.`,
      ],
      benefits: [
        d('critical') ? `Giữ được khoản chi ngày ${d('critical')} mà không phải cắt đơn hay trễ hạn nhà cung cấp.` : 'Có tiền cho tuần thiếu mà không phải cắt đơn.',
        d('repay') ? `Khoản tài trợ khép lại khi có nguồn trả: ${lower(d('repay'))}.` : 'Khoản tài trợ khép lại khi dòng tiền hồi phục.',
      ],
      rmNote: `Cần xác nhận: lãi suất ${d('rate')}; nguồn trả nợ ${lower(d('repay') || 'chưa gọi tên được')}. ${missing}` +
        (d('latestSubmit') ? ` Hạn nộp hồ sơ ${d('latestSubmit')}.` : '') + vpb,
    };
  }
  const nl = items(facts, 'nl').map((x) => lower(x.label));
  if (type === 'no_borrow')
    return {
      rationale: `Chưa nên vay lúc này. ${items(facts, 'gate').map((x) => x.display).join(' ')}`,
      risks: ['Vay thêm làm tăng chi phí lãi trong khi khoản thiếu không tự đóng lại.'],
      benefits: ['Tránh nợ mới; tập trung sửa lãi gộp và dòng tiền.', ...(nl.length ? [`Có ${d('nonLoanCount')} xoay tiền không cần vay, mỗi cách cần anh/chị xác nhận với đối tác.`] : [])],
      rmNote: `Lý do không nên vay: ${items(facts, 'gate').map((x) => lower(x.label)).join('; ')}. Cách không vay: ${nl.join('; ') || 'không có'}.` +
        (d('stillEligible') ? ` Vẫn đủ điều kiện nếu sau này cần: ${d('stillEligible')}.` : '') + vpb,
    };
  if (type === 'not_eligible')
    return {
      rationale: `Chưa đủ điều kiện vay cho số tiền này: không khoản vay nào phủ được từ ${d('partialCover')} số tiền cần ${d('need')}. ` +
        items(facts, 'cond').map((x) => `${x.display}.`).join(' '),
      risks: ['Chưa có phương án vay để đánh giá rủi ro.'],
      benefits: ['Biết rõ điều kiện cần khắc phục trước khi nộp hồ sơ.'],
      rmNote: `Điều kiện còn thiếu: ${items(facts, 'cond').map((x) => x.display).join('; ') || 'không có'}. Cách không vay: ${nl.join('; ') || 'không có'}.`,
    };
  return {
    rationale: `Chưa cần vay: số dư thấp nhất ${d('minB')} vẫn dương.`,
    risks: [type === 'none_thin' ? `Có ${d('thinWeeks')} số dư dưới mức nên giữ ${d('buffer')}.` : 'Không có tuần âm trong 26 tuần theo dự báo.'],
    benefits: ['Không phát sinh chi phí vay.'],
    rmNote: 'Không đề xuất vay chỉ để lấp mức nên giữ; nên giữ số dư bằng thu nợ và giãn chi.',
  };
}

/** The same draft in English: written for the owner, the RM note for the RM (8. ENGLISH_COPY). */
function dossierEn(ev: DossierInput, facts: Fact[]): DossierDraft {
  const d = lookup(facts);
  const { top, type } = ev;
  const missing = d('docsMissing') === factWords().docsDone ? 'All documents are in.' : `Still missing ${d('docsMissing')}.`;
  const vpb = d('vpbOption') ? ` Closest VPBank option: ${d('vpbOption')}` : '';
  if (top) {
    const second = ev.feasible.find((e) => e.id !== top.id);
    const from = ev.P.submitDate ? `If submitted on ${d('from')}` : `If submitted right away, on the evaluation date ${d('from')}`;
    return {
      rationale: [
        `Recommended: ${d('product')}, about ${d('amount')}, covering ${d('cover')} of the funding need of ${d('need')}, at an estimated cost of ${d('cost')}.`,
        ...(d('latestSubmit') && d('critical') ? [`Submit by ${d('latestSubmit')} and funds arrive in time for the payment on ${d('critical')}.`] : []),
        `${from}, funds arrive around ${d('disb')}.`,
        ...(type === 'partial' ? [`This covers only part of it; about ${d('remaining')} is still uncovered and needs a way that does not involve borrowing.`] : []),
        ...(second && d('costGap') ? [`About ${d('costGap')} cheaper than the next option, ${productName(second)}.`] : []),
      ].join(' '),
      risks: [
        RISK_EN[top.group] ?? (d('repay') ? `Repaid from general cash flow: ${lower(d('repay'))}.` : 'No clear repayment source yet.'),
        ...(d('topShare') ? [`What customers owe is concentrated: ${d('topShare')}.`] : []),
        `Interest rate ${d('rate')}.`,
      ],
      benefits: [
        d('critical') ? `Keeps the payment on ${d('critical')} without cutting orders or paying suppliers late.` : 'Covers the short weeks without cutting orders.',
        d('repay') ? `The financing closes when the repayment source pays: ${lower(d('repay'))}.` : 'The financing closes when cash flow recovers.',
      ],
      rmNote: `To confirm: interest rate ${d('rate')}; repayment source ${lower(d('repay') || 'not identified yet')}. ${missing}` +
        (d('latestSubmit') ? ` Submission deadline ${d('latestSubmit')}.` : '') + vpb,
    };
  }
  const nl = items(facts, 'nl').map((x) => lower(x.label));
  if (type === 'no_borrow')
    return {
      rationale: `Don't borrow yet. ${items(facts, 'gate').map((x) => x.display).join(' ')}`,
      risks: ['Borrowing more adds interest costs while the shortfall does not close on its own.'],
      benefits: ['Avoids new debt; the focus is on fixing gross margin and cash flow.', ...(nl.length ? [`${cap(d('nonLoanCount'))} to cover it without borrowing, each to be confirmed with the partner.`] : [])],
      rmNote: `Reasons not to borrow: ${items(facts, 'gate').map((x) => lower(x.label)).join('; ')}. Ways without borrowing: ${nl.join('; ') || 'none'}.` +
        (d('stillEligible') ? ` Still eligible if needed later: ${d('stillEligible')}.` : '') + vpb,
    };
  if (type === 'not_eligible')
    return {
      rationale: `Not eligible for this amount yet: no loan covers at least ${d('partialCover')} of the funding need of ${d('need')}. ` +
        items(facts, 'cond').map((x) => `${cap(x.display)}.`).join(' '),
      risks: ['There is no loan option yet whose risk can be assessed.'],
      benefits: ['You know exactly which conditions to fix before submitting a file.'],
      rmNote: `Conditions still missing: ${items(facts, 'cond').map((x) => x.display).join('; ') || 'none'}. Ways without borrowing: ${nl.join('; ') || 'none'}.`,
    };
  return {
    rationale: `No need to borrow: the lowest balance of ${d('minB')} stays positive.`,
    risks: [type === 'none_thin' ? `${d('thinWeeks')} have a balance below the recommended cash buffer of ${d('buffer')}.` : 'No negative week in the 26-week forecast.'],
    benefits: ['No borrowing costs.'],
    rmNote: 'Do not recommend borrowing just to fill the cash buffer; keep the balance up by collecting receivables and spreading out payments.',
  };
}

export const atom: Atom<JobResult<DossierDraft>> = {
  name: 'draftDossier',
  run: ({ smeId, data, params }) =>
    draftDossier(prototypeEvaluate(data, params), { llm: createLlm(), caseId: smeId, dict: maskDict(smeId) }),
};
