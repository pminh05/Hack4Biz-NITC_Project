import { AskAnswer, CaseStatus, type Atom } from '@biz/contracts';
import { createLlm } from '../client/index.ts';
import { idsIn, type Fact } from '../facts.ts';
import { fold, maskDict, withDisclaimer } from '../guard/index.ts';
import { runJob, type JobContext, type JobResult } from '../job.ts';
import { prototypeEvaluate } from '../prototype.ts';
import { answerText, intentOf, NEEDS_RM } from './template.ts';
import { askTools, type AskView } from './tools.ts';

// [ASM §2-Q3] The customer asks in their own words; the LLM answers only from read-only tools.
// The question is untrusted data, masked before it leaves [ASM §6.4-P4]. Before the RM approves,
// getDossier answers AWAITING_RM and the reply must say the advice is waiting for review [ASM §6.4-P1]; a reply
// that recommends anyway (from getHealth alone) falls back to the code-written sentence.

export { AWAITING_RM, askTools, visibleFacts, type AskView } from './tools.ts';
export { intentOf } from './template.ts';

export type AskInput = AskView & { question: string };
export type AskResult = JobResult<AskAnswer> & { awaitingRm: boolean };

export async function ask(input: AskInput, ctx: JobContext): Promise<AskResult> {
  const { tools, visible, state } = askTools(input);
  const intent = intentOf(input.question);
  const known = new Set(visible.map((x) => x.id));
  const r = await runJob(ctx, {
    job: 'ask',
    prompt: 'ask',
    input: { question: input.question.slice(0, 500) },
    schema: AskAnswer,
    facts: visible,
    customer: true,
    tools,
    text: (o) => o.answer,
    check: (o) => [
      ...o.numberIds.filter((id) => !known.has(id)).map((id) => ({ check: 'numbers' as const, detail: `unknown number id "${id}"` })),
      // A case question the model answered without any tool call is a guess (seen live with small models).
      ...(ctx.llm.mode === 'live' && !state.read && intent !== 'out' ? [{ check: 'schema' as const, detail: 'answered without reading the case (no tool call)' }] : []),
      ...(state.awaitingRm && !fold(o.answer).includes('chuyen vien')
        ? [{ check: 'schema' as const, detail: 'advice is awaiting RM review but the answer does not say so' }]
        : []),
      ...(input.status !== 'approved' && hintsAdvice(o.answer, input, visible) && !waits(o.answer)
        ? [{ check: 'schema' as const, detail: 'advice before RM approval, whatever tools were read' }]
        : []),
    ],
    template: () => {
      const answer = answerText(intent, input, visible);
      return { answer, numberIds: idsIn(answer, visible) };
    },
    finish: (o) => ({ ...o, answer: withDisclaimer(o.answer) }),
  });
  const awaitingRm = r.call.usedTemplate ? NEEDS_RM.includes(intent) && input.status !== 'approved' : state.awaitingRm;
  return { ...r, awaitingRm };
}

/** [ASM §6.4-P1] The answer carries the recommendation: a verdict, a product, a rate, or the need as a loan. */
function hintsAdvice(answer: string, { ev }: AskView, visible: Fact[]): boolean {
  const t = fold(answer);
  const products = [...ev.eligible, ...(ev.vpb ? [ev.vpb.e] : [])];
  const need = ev.cf.need > 0 ? visible.find((x) => x.id === 'need')?.display : undefined;
  return /\bnen vay\b|\blai suat\b/.test(t) || products.some((p) => t.includes(fold(p.id)) || t.includes(fold(p.name))) ||
    (!!need && answer.includes(need) && /\bvay\b/.test(t));
}

/** The answer says the advice waits for the specialist. */
const waits = (answer: string) => /cho chuyen vien|chuyen vien[^.]*(xem lai|duyet)/.test(fold(answer));

export const atom: Atom<AskResult> = {
  name: 'ask',
  run: ({ smeId, data, params }) => {
    // Dev knobs, since an atom only gets the case: ASK_QUESTION="…" ASK_STATUS=approved pnpm atom ask --case SME0009
    const status = CaseStatus.parse(process.env.ASK_STATUS || 'pending');
    const question = process.env.ASK_QUESTION || 'Công ty có thiếu tiền không?';
    return ask({ ev: prototypeEvaluate(data, params), status, question }, { llm: createLlm(), caseId: smeId, dict: maskDict(smeId) });
  },
};
