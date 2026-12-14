import { FlagClass, type Atom } from '@biz/contracts';
import { createLlm } from '../client/index.ts';
import type { Fact } from '../facts.ts';
import { fold, mask, maskDict } from '../guard/index.ts';
import { runJob, type JobContext, type JobResult } from '../job.ts';

// [ASM §6.4-P1] The accountant flags a figure in free text; the RM gets a category and a one-line
// summary next to the verbatim note. The note is untrusted data, masked before it leaves
// [ASM §6.4-P4]. RM-facing only, so banned words are not checked; numbers must come from the note.

export async function classifyFlag(note: string, ctx: JobContext): Promise<JobResult<FlagClass>> {
  const masked = mask(note.slice(0, 2000), ctx.dict ?? {});
  const facts: Fact[] = [{ id: 'note', label: 'Ghi chú của kế toán', value: null, display: masked, source: 'flags', formula: '' }];
  return runJob(ctx, {
    job: 'classifyFlag',
    prompt: 'classify-flag',
    input: { note: masked },
    schema: FlagClass,
    facts,
    customer: false,
    text: (o) => o.summary,
    template: () => flagTemplate(masked),
  });
}

const WRONG = /\b(sai|nham|lech|khong dung|khong khop|chenh|thua|ghi trung|bi trung|trung lap)\b/;
const MISSING = /\b(thieu|chua co|khong co|chua cap nhat|chua len|bo sung|chua ghi|chua nhap|mat)\b/;

/** Keyword classification and the note's first sentence, for mock mode and guard failures. */
export function flagTemplate(maskedNote: string): FlagClass {
  const n = fold(maskedNote);
  const category = WRONG.test(n) ? 'so_lieu_sai' : MISSING.test(n) ? 'thieu_du_lieu' : 'khac';
  const first = maskedNote.trim().split(/(?<=[.!?])\s|\n/)[0]?.trim() || 'Không có nội dung';
  return { category, summary: `Kế toán báo: ${first.length > 160 ? `${first.slice(0, 157)}…` : first}` };
}

export const atom: Atom<JobResult<FlagClass>> = {
  name: 'classifyFlag',
  // Dev knob: FLAG_NOTE="…" pnpm atom classifyFlag --case SME1136
  run: ({ smeId }) =>
    classifyFlag(process.env.FLAG_NOTE || 'Số phải thu của KH-01 trong hồ sơ lệch với sổ sách kế toán.', {
      llm: createLlm(), caseId: smeId, dict: maskDict(smeId),
    }),
};
