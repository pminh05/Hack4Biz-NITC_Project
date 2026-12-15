// Block `flag`: the accountant flags a figure to check. The text is stored masked (names, tax ids as codes)
// [ASM §6.4-P4], classified by classifyFlag in the background, shown to the RM with the case, and never blocks
// the flow [ASM §6.4-P1].
import { randomUUID } from 'node:crypto';
import type { Atom, FlagClass } from '@biz/contracts';
import { classifyFlag, mask } from '../../llm/index.ts';
import { requireConsent } from '../consent/index.ts';
import type { Ctx } from '../context.ts';
import { AGENT, allow, fail, type Who } from '../errors.ts';

export type Flag = { flagId: string; text: string; category: FlagClass['category'] | null; summary: string | null; by: string; at: string };

const CATEGORY: Record<FlagClass['category'], string> = { so_lieu_sai: 'số liệu sai', thieu_du_lieu: 'thiếu dữ liệu', khac: 'khác' };

export async function flag(ctx: Ctx, caseId: string, text: string, who: Who): Promise<{ flagId: string }> {
  const a = allow('flag', who);
  const st = await requireConsent(ctx, caseId);
  const t = String(text ?? '').trim();
  if (!t) fail('INVALID_INPUT', 'Ghi chú trống');
  if (t.length > 2000) fail('INVALID_INPUT', 'Ghi chú dài quá 2000 ký tự');
  const s = ctx.store, flagId = `f-${randomUUID()}`, dict = ctx.dict(caseId);
  const masked = mask(t, dict);
  await s.tx(async () => {
    await s.run('INSERT INTO flags (flag_id, case_id, run_id, text, actor, at) VALUES (?, ?, ?, ?, ?, ?)', flagId, caseId, st.doneRunId, masked, a.name, s.now());
    await s.audit({ actor: a.name, role: a.role, caseId, action: `Báo số liệu cần kiểm: ${masked}` });
  });
  // In the background, after the answer (kept alive by ctx.defer on Vercel).
  ctx.background(async () => {
    const { llm, flush } = await ctx.llmFor(null);
    const { output } = await classifyFlag(masked, { llm, caseId, dict });
    await flush();
    await s.run('UPDATE flags SET category = ?, summary = ? WHERE flag_id = ? AND case_id = ?', output.category, output.summary, flagId, caseId);
    await s.audit({ actor: AGENT.name, role: AGENT.role, caseId, action: `Phân loại ghi chú của kế toán: ${CATEGORY[output.category]}` });
  });
  return { flagId };
}

/** Flags of this case since `since` (its consent), newest first. */
export const flagsOf = async (ctx: Ctx, caseId: string, since: string): Promise<Flag[]> =>
  (await ctx.store.all('SELECT * FROM flags WHERE case_id = ? AND at >= ? ORDER BY at DESC, seq DESC', caseId, since)).map((r) => ({
    flagId: String(r.flag_id), text: String(r.text), category: (r.category as Flag['category']) ?? null,
    summary: (r.summary as string) ?? null, by: String(r.actor), at: String(r.at),
  }));

// FLAG_NOTE="…" pnpm atom flag --case SME1136: flag on a scratch store, then its classification.
export const atom: Atom = {
  name: 'flag',
  run: async ({ smeId, data }) => {
    const { scratch } = await import('../scratch.ts');
    const o = await scratch(data);
    await o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const { flagId } = await o.flag(smeId, process.env.FLAG_NOTE || 'Số phải thu của KH-01 lệch với sổ sách kế toán.', 'accountant');
    await o.idle();
    const out = { flagId, flags: (await o.caseView(smeId, 'rm')).flags, audit: (await o.audit({ caseId: smeId })).events.map((e) => e.action).reverse() };
    await o.close();
    return out;
  },
};
