// Block `review`, step 10. pending → approved, or pending → returned (reason required) → rerun → pending.
// The RM approves the advice, never a loan [ASM §6.4-P2]; the owner sees it only once approved [ASM §6.4-P1],
// [ASM §AppC-S6]. The RM never edits a number: the only edit is the note, logged before/after/who/when.
import type { Atom, CaseStatus } from '@biz/contracts';
import { checkBanned, mask } from '../../llm/index.ts';
import { requireConsent } from '../consent/index.ts';
import type { Ctx } from '../context.ts';
import { allow, fail, type Who } from '../errors.ts';
import { demoTime } from '../clock.ts';
import { getRun, setStep } from '../run/db.ts';
import { startRun } from '../run/index.ts';
import type { Edit } from '../types.ts';

export type ReviewBody = { action: 'approve' | 'return'; reason?: string; runId?: string };
export type ReviewResult = { status: CaseStatus; runId?: string };
export type ReviewRow = { runId: string; action: 'approve' | 'return'; reason: string; by: string; at: string };

export async function review(ctx: Ctx, caseId: string, body: ReviewBody, who: Who): Promise<ReviewResult> {
  const a = allow('review', who);
  const st = await requireConsent(ctx, caseId);
  if (body.action !== 'approve' && body.action !== 'return') fail('INVALID_INPUT', 'action phải là approve hoặc return');
  if (st.status !== 'pending' || !st.doneRunId) fail('INVALID_STATE', 'Chỉ duyệt hoặc trả lại khi hồ sơ đang chờ duyệt');
  if (body.runId && body.runId !== st.doneRunId) fail('INVALID_STATE', 'Lượt chạy này không còn là bản chờ duyệt');
  const runId = st.doneRunId;
  const reason = (body.reason ?? '').trim();
  if (body.action === 'return' && !reason) fail('REASON_REQUIRED', 'Trả lại cần ghi lý do');
  const banned = checkBanned(reason); // [ASM §6.4-P2] the SME side reads the reason while Bizziz reruns
  if (banned.length) fail('INVALID_INPUT', `Lý do trả lại có cụm từ ngụ ý đã duyệt vay: ${banned.join(', ')}`);
  const s = ctx.store, at = s.now();
  const shown = mask(reason, ctx.dict(caseId)); // [ASM §6.4-P4] stored and logged with codes, not names
  const when = demoTime(at, (await getRun(s, runId))!.params.evalDate);
  const approve = body.action === 'approve';
  // Compare and set: the case must still be pending on this run (two RMs, two instances: one decision wins).
  const decided = await s.tx(async () => {
    if (!(await s.moveCase(caseId, { status: 'pending', doneRunId: runId }, { status: approve ? 'approved' : 'returned' }))) return false;
    await s.run('INSERT INTO reviews (case_id, run_id, action, reason, actor, at) VALUES (?, ?, ?, ?, ?, ?)', caseId, runId, body.action, shown, a.name, at);
    if (approve) {
      await setStep(s, runId, 10, { status: 'done', output: `${a.name} duyệt lời tư vấn lúc ${when}` });
      // From here the run is frozen by trigger, with the note as approved.
      await s.run(`UPDATE runs SET review = 'approved', approved_at = ?, approved_by = ?, rm_note = ? WHERE run_id = ?`, at, a.name, st.rmNote, runId);
      await s.audit({ actor: a.name, role: a.role, caseId, action: 'Duyệt lời tư vấn' });
    } else {
      await setStep(s, runId, 10, { status: 'done', output: `Trả lại: ${shown}` });
      await s.run(`UPDATE runs SET review = 'returned' WHERE run_id = ?`, runId);
      await s.audit({ actor: a.name, role: a.role, caseId, action: `Trả lại: ${shown}` });
    }
    return true;
  });
  if (!decided) fail('INVALID_STATE', 'Chỉ duyệt hoặc trả lại khi hồ sơ đang chờ duyệt');
  if (approve) return { status: 'approved' };
  if (!ctx.autoRerun) return { status: 'returned' };
  return { ...(await startRun(ctx, caseId, {}, 'agent')) }; // Bizziz reruns with the current params [ASM §6.4-P1]
}

/** The RM's note to the customer. Not allowed once approved (409); no wording that implies a loan [ASM §6.4-P2]. */
export async function note(ctx: Ctx, caseId: string, text: string, who: Who): Promise<Edit> {
  const a = allow('note', who);
  const st = await requireConsent(ctx, caseId);
  if (!st.doneRunId) fail('INVALID_STATE', 'Chưa có hồ sơ tư vấn để ghi chú');
  if (st.status === 'approved') fail('INVALID_STATE', 'Lời tư vấn đã duyệt, không sửa ghi chú nữa');
  const typed = String(text ?? '').trim();
  const banned = checkBanned(typed);
  if (banned.length) fail('INVALID_INPUT', `Ghi chú gửi khách có cụm từ ngụ ý đã duyệt vay: ${banned.join(', ')}`);
  const after = mask(typed, ctx.dict(caseId)); // [ASM §6.4-P4] the note is stored (case, edits, run) with codes, not names
  const s = ctx.store, at = s.now();
  await s.tx(async () => {
    await s.run('INSERT INTO edits (case_id, run_id, field, before_text, after_text, actor, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      caseId, st.doneRunId, 'rmNote', st.rmNote, after, a.name, at);
    await s.putCase(caseId, { rmNote: after });
    await s.audit({ actor: a.name, role: a.role, caseId, action: 'Sửa ghi chú gửi khách' });
  });
  return { caseId, field: 'rmNote', before: st.rmNote, after, by: a.name, at };
}

/** Edits of this case since `since` (its consent), newest first. */
export async function editsOf(ctx: Ctx, caseId: string, since: string): Promise<Edit[]> {
  const day = (await ctx.params()).evalDate;
  return (await ctx.store.all('SELECT * FROM edits WHERE case_id = ? AND at >= ? ORDER BY id DESC', caseId, since)).map((r) => ({
    caseId, field: String(r.field), before: String(r.before_text), after: String(r.after_text), by: String(r.actor), at: String(r.at),
    shownAt: demoTime(String(r.at), day),
  }));
}

/** The last RM decision on this case since `since`, or null. */
export async function lastReview(ctx: Ctx, caseId: string, since: string): Promise<ReviewRow | null> {
  const r = await ctx.store.one('SELECT * FROM reviews WHERE case_id = ? AND at >= ? ORDER BY id DESC LIMIT 1', caseId, since);
  return r ? { runId: String(r.run_id), action: r.action as ReviewRow['action'], reason: String(r.reason), by: String(r.actor), at: String(r.at) } : null;
}

// `pnpm atom review --case SME0009`: run, return without reason (422), return with reason (new run), approve.
export const atom: Atom = {
  name: 'review',
  run: async ({ smeId, data, params }) => {
    const { scratch } = await import('../scratch.ts');
    const o = await scratch(data, params);
    const code = (p: Promise<unknown>) => p.then(() => 'ok', (e: { code?: string }) => e.code ?? String(e));
    await o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const first = (await o.startRun(smeId, {}, 'accountant')).runId;
    await o.idle();
    const noReason = await code(o.review(smeId, { action: 'return', reason: ' ' }, 'rm'));
    const rerun = await o.review(smeId, { action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ' }, 'rm');
    await o.idle();
    const approved = await o.review(smeId, { action: 'approve' }, 'rm');
    const audit = (await o.audit({ caseId: smeId })).events.map((e) => e.action).reverse();
    const out = { first, noReason, rerun, approved, ownerSees: !!(await o.caseView(smeId, 'owner')).dossier, audit };
    await o.close();
    return out;
  },
};
