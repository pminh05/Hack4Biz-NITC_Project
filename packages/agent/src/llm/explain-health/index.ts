import { HealthExplanation, type Atom } from '@biz/contracts';
import { createLlm } from '../client/index.ts';
import { brief, healthFacts, lookup, type Fact, type HealthInput } from '../facts.ts';
import { lower } from '../format.ts';
import { maskDict, talksLoan } from '../guard/index.ts';
import { runJob, type JobContext, type JobResult } from '../job.ts';
import { prototypeEvaluate } from '../prototype.ts';

// [ASM §2-Q1] [ASM §2-Q2] After steps 2–3: a title and 2–4 plain sentences, is cash short, from
// which week, how much, for how long, why. Numbers only: whether to borrow waits for the RM [ASM §6.4-P1], so a
// sentence about borrowing or the rate falls back to the template.

export async function explainHealth(input: HealthInput, ctx: JobContext): Promise<JobResult<HealthExplanation>> {
  const facts = healthFacts(input);
  return runJob(ctx, {
    job: 'explainHealth',
    prompt: 'explain-health',
    input: { status: input.cf.status, facts: brief(facts) },
    schema: HealthExplanation,
    facts,
    customer: true,
    text: (o) => [o.title, ...o.sentences].join('\n'),
    template: () => healthTemplate(input, facts),
    check: (o) => (talksLoan([o.title, ...o.sentences].join(' ')) ? [{ check: 'schema' as const, detail: 'talks about borrowing: that is the advice, after RM review' }] : []),
  });
}

/** Code-written explanation, in the prototype's voice (alert and q1–q3 of main_logic.js). */
export function healthTemplate({ cf }: HealthInput, facts: Fact[]): HealthExplanation {
  const d = lookup(facts);
  if (cf.status === 'ok')
    return { title: 'Dòng tiền ổn trong 26 tuần tới', sentences: [`Số dư luôn trên mức nên giữ ${d('buffer')}.`, `Thấp nhất ${d('minB')} vào tuần ${d('minWeek')}.`] };
  if (cf.status === 'thin')
    return {
      title: 'Không thiếu tiền, nhưng có tuần sát đáy',
      sentences: [
        'Số dư không âm tuần nào trong 26 tuần tới.',
        `Có ${d('thinWeeks')} số dư dưới mức nên giữ ${d('buffer')}, thấp nhất ${d('minB')} vào tuần ${d('minWeek')}.`,
        'Mức nên giữ tính riêng, không phải khoản thiếu thật.',
      ],
    };
  const sameWeek = cf.minWeek === cf.firstNeg;
  const cause = facts.find((x) => x.id === 'cause1');
  return {
    title: `Có thể thiếu tiền từ tuần ${d('firstNeg').split('–')[0]}`,
    sentences: [
      `Số dư dự kiến xuống âm từ tuần ${d('firstNeg')}` +
        (sameWeek ? ` và thấp nhất ngay tuần đó, ${d('minB')}.` : `, thấp nhất ${d('minB')} vào tuần ${d('minWeek')}.`),
      `Cộng mức nên giữ ${d('buffer')}, anh/chị cần chuẩn bị khoảng ${d('need')}.`,
      `Số dư âm ${d('negWeeks')}` + (cf.returnsPositive ? `, hết âm sau tuần ${d('lastNeg')}.` : ' và chưa trở lại dương trong 26 tuần tới.') +
        (cf.critical ? ` ${cf.criticalAssumed ? 'Ngày cần tiền tạm tính là' : 'Khoản chi lớn rơi vào'} ${d('critical')}.` : ''),
      ...(cause ? [`Chủ yếu vì ${lower(cause.label.replace('Nguyên nhân: ', ''))}: ${lower(cause.display)}.`] : []),
    ],
  };
}

export const atom: Atom<JobResult<HealthExplanation>> = {
  name: 'explainHealth',
  run: ({ smeId, data, params }) =>
    explainHealth(prototypeEvaluate(data, params), { llm: createLlm(), caseId: smeId, dict: maskDict(smeId) }),
};
