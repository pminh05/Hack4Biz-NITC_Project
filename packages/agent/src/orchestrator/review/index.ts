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

export function review(ctx: Ctx, caseId: string, body: ReviewBody, who: Who): ReviewResult {
  const a = allow('review', who);
  const st = requireConsent(ctx, caseId);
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
  const when = demoTime(at, getRun(s, runId)!.params.evalDate);
  s.tx(() => {
    s.run('INSERT INTO reviews (case_id, run_id, action, reason, actor, at) VALUES (?, ?, ?, ?, ?, ?)', caseId, runId, body.action, shown, a.name, at);
    if (body.action === 'approve') {
      setStep(s, runId, 10, { status: 'done', output: `${a.name} duyệt lời tư vấn lúc ${when}` });
      // From here the run is frozen by trigger, with the note as approved.
      s.run(`UPDATE runs SET review = 'approved', approved_at = ?, approved_by = ?, rm_note = ? WHERE run_id = ?`, at, a.name, st.rmNote, runId);
      s.putCase(caseId, { status: 'approved' });
      s.audit({ actor: a.name, role: a.role, caseId, action: 'Duyệt lời tư vấn' });
    } else {
      setStep(s, runId, 10, { status: 'done', output: `Trả lại: ${shown}` });
      s.run(`UPDATE runs SET review = 'returned' WHERE run_id = ?`, runId);
      s.putCase(caseId, { status: 'returned' });
      s.audit({ actor: a.name, role: a.role, caseId, action: `Trả lại: ${shown}` });
    }
  });
  if (body.action === 'approve') return { status: 'approved' };
  if (!ctx.autoRerun) return { status: 'returned' };
  return { ...startRun(ctx, caseId, {}, 'agent') }; // Bizziz reruns with the current params [ASM §6.4-P1]
}

/** The RM's note to the customer. Not allowed once approved (409); no wording that implies a loan [ASM §6.4-P2]. */
export function note(ctx: Ctx, caseId: string, text: string, who: Who): Edit {
  const a = allow('note', who);
  const st = requireConsent(ctx, caseId);
  if (!st.doneRunId) fail('INVALID_STATE', 'Chưa có hồ sơ tư vấn để ghi chú');
  if (st.status === 'approved') fail('INVALID_STATE', 'Lời tư vấn đã duyệt, không sửa ghi chú nữa');
  const typed = String(text ?? '').trim();
  const banned = checkBanned(typed);
  if (banned.length) fail('INVALID_INPUT', `Ghi chú gửi khách có cụm từ ngụ ý đã duyệt vay: ${banned.join(', ')}`);
  const after = mask(typed, ctx.dict(caseId)); // [ASM §6.4-P4] the note is stored (case, edits, run) with codes, not names
  const s = ctx.store, at = s.now();
  s.tx(() => {
    s.run('INSERT INTO edits (case_id, run_id, field, before_text, after_text, actor, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      caseId, st.doneRunId, 'rmNote', st.rmNote, after, a.name, at);
    s.putCase(caseId, { rmNote: after });
    s.audit({ actor: a.name, role: a.role, caseId, action: 'Sửa ghi chú gửi khách' });
  });
  return { caseId, field: 'rmNote', before: st.rmNote, after, by: a.name, at };
}

/** Edits of this case since `since` (its consent), newest first. */
export const editsOf = (ctx: Ctx, caseId: string, since: string): Edit[] =>
  ctx.store.all('SELECT * FROM edits WHERE case_id = ? AND at >= ? ORDER BY id DESC', caseId, since).map((r) => ({
    caseId, field: String(r.field), before: String(r.before_text), after: String(r.after_text), by: String(r.actor), at: String(r.at),
    shownAt: demoTime(String(r.at), ctx.params().evalDate),
  }));

/** The last RM decision on this case since `since`, or null. */
export function lastReview(ctx: Ctx, caseId: string, since: string): ReviewRow | null {
  const r = ctx.store.one('SELECT * FROM reviews WHERE case_id = ? AND at >= ? ORDER BY id DESC LIMIT 1', caseId, since);
  return r ? { runId: String(r.run_id), action: r.action as ReviewRow['action'], reason: String(r.reason), by: String(r.actor), at: String(r.at) } : null;
}

// `pnpm atom review --case SME0009`: run, return without reason (422), return with reason (new run), approve.
export const atom: Atom = {
  name: 'review',
  run: async ({ smeId, data, params }) => {
    const { scratch } = await import('../scratch.ts');
    const o = scratch(data, params);
    const code = (f: () => unknown) => { try { f(); return 'ok'; } catch (e) { return (e as { code?: string }).code ?? String(e); } };
    o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const first = o.startRun(smeId, {}, 'accountant').runId;
    await o.idle();
    const noReason = code(() => o.review(smeId, { action: 'return', reason: ' ' }, 'rm'));
    const rerun = o.review(smeId, { action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ' }, 'rm');
    await o.idle();
    const approved = o.review(smeId, { action: 'approve' }, 'rm');
    const out = { first, noReason, rerun, approved, ownerSees: !!o.caseView(smeId, 'owner').dossier, audit: o.audit({ caseId: smeId }).events.map((e) => e.action).reverse() };
    o.close();
    return out;
  },
};
