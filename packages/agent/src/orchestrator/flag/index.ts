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

export function flag(ctx: Ctx, caseId: string, text: string, who: Who): { flagId: string } {
  const a = allow('flag', who);
  const st = requireConsent(ctx, caseId);
  const t = String(text ?? '').trim();
  if (!t) fail('INVALID_INPUT', 'Ghi chú trống');
  if (t.length > 2000) fail('INVALID_INPUT', 'Ghi chú dài quá 2000 ký tự');
  const s = ctx.store, flagId = `f-${randomUUID()}`, dict = ctx.dict(caseId);
  const masked = mask(t, dict);
  s.tx(() => {
    s.run('INSERT INTO flags (flag_id, case_id, run_id, text, actor, at) VALUES (?, ?, ?, ?, ?, ?)', flagId, caseId, st.doneRunId, masked, a.name, s.now());
    s.audit({ actor: a.name, role: a.role, caseId, action: `Báo số liệu cần kiểm: ${masked}` });
  });
  const classify = classifyFlag(masked, { llm: ctx.llmFor(null), caseId, dict }).then(({ output }) => {
    s.run('UPDATE flags SET category = ?, summary = ? WHERE flag_id = ? AND case_id = ?', output.category, output.summary, flagId, caseId);
    s.audit({ actor: AGENT.name, role: AGENT.role, caseId, action: `Phân loại ghi chú của kế toán: ${CATEGORY[output.category]}` });
  });
  ctx.track(classify);
  return { flagId };
}

/** Flags of this case since `since` (its consent), newest first. */
export const flagsOf = (ctx: Ctx, caseId: string, since: string): Flag[] =>
  ctx.store.all('SELECT * FROM flags WHERE case_id = ? AND at >= ? ORDER BY at DESC, rowid DESC', caseId, since).map((r) => ({
    flagId: String(r.flag_id), text: String(r.text), category: (r.category as Flag['category']) ?? null,
    summary: (r.summary as string) ?? null, by: String(r.actor), at: String(r.at),
  }));

// FLAG_NOTE="…" pnpm atom flag --case SME1136: flag on a scratch store, then its classification.
export const atom: Atom = {
  name: 'flag',
  run: async ({ smeId, data }) => {
    const { scratch } = await import('../scratch.ts');
    const o = scratch(data);
    o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const { flagId } = o.flag(smeId, process.env.FLAG_NOTE || 'Số phải thu của KH-01 lệch với sổ sách kế toán.', 'accountant');
    await o.idle();
    const out = { flagId, flags: o.caseView(smeId, 'rm').flags, audit: o.audit({ caseId: smeId }).events.map((e) => e.action).reverse() };
    o.close();
    return out;
  },
};
