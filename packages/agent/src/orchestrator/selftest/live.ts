// Checks that run the real orchestrator on a scratch in-memory store (mock LLM, same dataset):
// the P1 lock through every review state [ASM §6.4-P1], masking in logs [ASM §6.4-P4], and one case's
// data never readable through another [ASM §Crit-Penalty].
import { leaks } from '../../llm/index.ts';
import type { Ctx } from '../context.ts';

export type Live = { pass: boolean; detail: string };
const ALL = { cic: true, acct: true, inv: true };

const codeOf = async (f: () => Promise<unknown>) => {
  try {
    await f();
    return 'ok';
  } catch (e) {
    return (e as { code?: string }).code ?? 'error';
  }
};

export async function liveChecks(ctx: Ctx, id = 'SME0009', other = 'SME1091'): Promise<{ lock: Live; masked: Live; isolated: Live }> {
  const { scratchFrom } = await import('../scratch.ts');
  const o = await scratchFrom(ctx);
  try {
    const owner = () => codeOf(() => o.dossier(id, 'owner'));
    const seen: Record<string, string> = {};
    await o.consent(id, ALL, 'owner');
    const { runId } = await o.startRun(id, {}, 'accountant');
    seen.running = await owner();
    await o.idle();
    seen.pending = await owner();
    seen.accountant = await codeOf(() => o.dossier(id, 'accountant'));
    seen.rm = await codeOf(() => o.dossier(id, 'rm'));
    await o.review(id, { action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ' }, 'rm');
    seen.rerun = await owner();
    await o.idle();
    seen.again = await owner();
    await o.review(id, { action: 'approve' }, 'rm');
    seen.approved = await owner();
    const lock = {
      pass: seen.running !== 'ok' && seen.pending === 'AWAITING_RM' && seen.accountant === 'AWAITING_RM' && seen.rm === 'ok' &&
        seen.rerun === 'AWAITING_RM' && seen.again === 'AWAITING_RM' && seen.approved === 'ok',
      detail: `thử thật trên ${id}: đang chạy ${seen.running}, chờ duyệt ${seen.pending}, chạy lại sau trả lại ${seen.rerun}, sau duyệt ${seen.approved}`,
    };

    // A note naming a real customer: the audit line and the LLM log carry its code only.
    const dict = ctx.dict(id);
    const [name, code] = Object.entries(dict).find(([, v]) => v.startsWith('KH-')) ?? [];
    if (name) await o.flag(id, `Số phải thu của ${name} lệch với sổ sách`, 'accountant');
    await o.idle();
    const logs = JSON.stringify([(await o.audit({ caseId: id })).events, await o.store.all('SELECT call_json FROM llm_calls')]);
    const leaked = leaks(logs, dict);
    const masked = {
      pass: !!name && !!code && leaked.length === 0 && logs.includes(code),
      detail: name ? `ghi chú có tên khách thật: nhật ký và log LLM chỉ còn ${code}, ${leaked.length} tên lộ` : 'không tìm được tên khách để thử',
    };

    const cross = await codeOf(() => o.runView(runId, other));
    const otherRead = await codeOf(() => o.health(other, 'rm'));
    const ids = new Set(JSON.stringify(await o.caseView(id, 'rm')).match(/SME\d{4}/g) ?? []);
    const isolated = {
      pass: cross === 'NOT_FOUND' && otherRead === 'CONSENT_REQUIRED' && [...ids].every((x) => x === id),
      detail: `lượt chạy của ${id} đọc bằng ${other}: ${cross}; ${other} chưa đồng ý: ${otherRead}; màn ${id} chỉ chứa mã ${[...ids].join(', ')}`,
    };
    return { lock, masked, isolated };
  } finally {
    await o.idle();
    await o.close();
  }
}
