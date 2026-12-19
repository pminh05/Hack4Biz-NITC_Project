import { byLang, FlagClass, lang, type Atom } from '@biz/contracts';
import { createLlm } from '../client/index.ts';
import type { Fact } from '../facts.ts';
import { fold, mask, maskDict } from '../guard/index.ts';
import { runJob, type JobContext, type JobResult } from '../job.ts';

// [ASM §6.4-P1] The accountant flags a figure in free text; the RM gets a category and a one-line
// summary next to the verbatim note. The note is untrusted data, masked before it leaves
// [ASM §6.4-P4]. RM-facing only, so banned words are not checked; numbers must come from the note.

export async function classifyFlag(note: string, ctx: JobContext): Promise<JobResult<FlagClass>> {
  const masked = mask(note.slice(0, 2000), ctx.dict ?? {});
  const facts: Fact[] = [{ id: 'note', label: T().label, value: null, display: masked, source: 'flags', formula: '' }];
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
// English notes; in English the Vietnamese words still count, an accountant may write either.
const WRONG_EN = /\b(wrong|incorrect|error|mistaken?|mismatch(es|ed)?|(does not|doesn't|do not|don't) match|differs?|different|off by|duplicated?|double[- ]counted|counted twice|entered twice|should be|but the (books|ledger|records))\b/;
const MISSING_EN = /\b(missing|not yet|no record|not recorded|not entered|not updated|not included|left out|lacks?|lacking|absent|needs? to be added)\b/;

const T = byLang({
  en: { label: "The accountant's note", reports: 'Accountant reports: ', empty: 'No content' },
  vi: { label: 'Ghi chú của kế toán', reports: 'Kế toán báo: ', empty: 'Không có nội dung' },
});

/** Keyword classification and the note's first sentence, for mock mode and guard failures. */
export function flagTemplate(maskedNote: string): FlagClass {
  const n = fold(maskedNote);
  const en = lang() === 'en';
  const category = WRONG.test(n) || (en && WRONG_EN.test(n)) ? 'so_lieu_sai' : MISSING.test(n) || (en && MISSING_EN.test(n)) ? 'thieu_du_lieu' : 'khac';
  const first = maskedNote.trim().split(/(?<=[.!?])\s|\n/)[0]?.trim() || T().empty;
  return { category, summary: `${T().reports}${first.length > 160 ? `${first.slice(0, 157)}…` : first}` };
}

export const atom: Atom<JobResult<FlagClass>> = {
  name: 'classifyFlag',
  // Dev knob: FLAG_NOTE="…" pnpm atom classifyFlag --case SME1136
  run: ({ smeId }) =>
    classifyFlag(process.env.FLAG_NOTE || (lang() === 'en' ? "KH-01's receivable in the file does not match the accounting books." : 'Số phải thu của KH-01 trong hồ sơ lệch với sổ sách kế toán.'), {
      llm: createLlm(), caseId: smeId, dict: maskDict(smeId),
    }),
};
