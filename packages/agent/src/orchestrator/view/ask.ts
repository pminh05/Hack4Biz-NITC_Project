// POST /cases/{id}/ask: Bizziz answers from the stored run, through read-only tools [ASM §2-Q3].
// Before approval the advice stays hidden from the SME side [ASM §6.4-P1]. An LLM failure never blocks:
// the answer is the code-written sentence and `fallback` is true.
import { lang } from '@biz/contracts';
import { ask as askJob } from '../../llm/index.ts';
import { requireConsent } from '../consent/index.ts';
import type { Ctx } from '../context.ts';
import { allow, fail, type Who } from '../errors.ts';
import { outputs } from '../run/db.ts';
import { forCustomer, isSme } from './customer.ts';
import { seesAdvice } from './index.ts';

export type AskReply = { answer: string; numberIds: string[]; fallback: boolean; awaitingRm: boolean };

export async function askBizziz(ctx: Ctx, caseId: string, question: string, who: Who): Promise<AskReply> {
  const a = allow('ask', who);
  const st = await requireConsent(ctx, caseId);
  const q = String(question ?? '').trim();
  if (!q) fail('INVALID_INPUT', lang() === 'en' ? 'The question is empty' : 'Câu hỏi trống');
  const o = st.doneRunId ? await outputs(ctx.store, st.doneRunId) : null;
  if (!o) fail('NOT_FOUND', lang() === 'en' ? 'There is no analysis result to answer from yet' : 'Chưa có kết quả phân tích để trả lời');
  // The job shows the advice only for status "approved"; the RM reviewing a draft may read it too.
  const status = seesAdvice(a.role, st.status) ? 'approved' : st.status === 'approved' ? 'pending' : st.status;
  const { llm, flush } = await ctx.llmFor(null);
  const r = await askJob({ ev: o.result, status, question: q }, { llm, caseId, dict: ctx.dict(caseId) });
  await flush();
  const answer = isSme(a.role) ? forCustomer(r.output.answer, o.result.cf.weeks) : r.output.answer; // [ASM §6.4-P2]
  return { answer, numberIds: r.output.numberIds, fallback: r.call.usedTemplate, awaitingRm: r.awaitingRm };
}
