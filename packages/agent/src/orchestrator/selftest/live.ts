// Checks that run the real orchestrator on a scratch in-memory store (mock LLM, same dataset):
// the P1 lock through every review state [ASM §6.4-P1], masking in logs [ASM §6.4-P4], and one case's
// data never readable through another [ASM §Crit-Penalty].
import { byLang } from '@biz/contracts';
import { leaks } from '../../llm/index.ts';
import type { Ctx } from '../context.ts';

export type Live = { pass: boolean; detail: string };
const ALL = { cic: true, acct: true, inv: true };

const T = byLang({
  en: {
    reason: 'Please confirm the repayment source again',
    lock: (id: string, running: string, pending: string, rerun: string, after: string) =>
      `live test on ${id}: running ${running}, waiting for review ${pending}, rerun after a return ${rerun}, after the review ${after}`,
    flag: (name: string) => `The receivable from ${name} does not match the books`,
    masked: (code: string, n: number) => `a note with a real customer name: the log and the LLM log keep only ${code}, ${n} names leaked`,
    noName: 'no customer name found to test with',
    isolated: (id: string, other: string, cross: string, otherRead: string, ids: string) =>
      `run of ${id} read as ${other}: ${cross}; ${other} without permission: ${otherRead}; the ${id} screen holds only the id ${ids}`,
  },
  vi: {
    reason: 'Xin xác nhận lại nguồn trả nợ',
    lock: (id: string, running: string, pending: string, rerun: string, after: string) =>
      `thử thật trên ${id}: đang chạy ${running}, chờ duyệt ${pending}, chạy lại sau trả lại ${rerun}, sau duyệt ${after}`,
    flag: (name: string) => `Số phải thu của ${name} lệch với sổ sách`,
    masked: (code: string, n: number) => `ghi chú có tên khách thật: nhật ký và log LLM chỉ còn ${code}, ${n} tên lộ`,
    noName: 'không tìm được tên khách để thử',
    isolated: (id: string, other: string, cross: string, otherRead: string, ids: string) =>
      `lượt chạy của ${id} đọc bằng ${other}: ${cross}; ${other} chưa đồng ý: ${otherRead}; màn ${id} chỉ chứa mã ${ids}`,
  },
});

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
  const o = await scratchFrom(ctx), t = T();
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
    await o.review(id, { action: 'return', reason: t.reason }, 'rm');
    seen.rerun = await owner();
    await o.idle();
    seen.again = await owner();
    await o.review(id, { action: 'approve' }, 'rm');
    seen.approved = await owner();
    const lock = {
      pass: seen.running !== 'ok' && seen.pending === 'AWAITING_RM' && seen.accountant === 'AWAITING_RM' && seen.rm === 'ok' &&
        seen.rerun === 'AWAITING_RM' && seen.again === 'AWAITING_RM' && seen.approved === 'ok',
      detail: t.lock(id, seen.running!, seen.pending!, seen.rerun!, seen.approved!),
    };

    // A note naming a real customer: the audit line and the LLM log carry its code only.
    const dict = ctx.dict(id);
    const [name, code] = Object.entries(dict).find(([, v]) => v.startsWith('KH-')) ?? [];
    if (name) await o.flag(id, t.flag(name), 'accountant');
    await o.idle();
    const logs = JSON.stringify([(await o.audit({ caseId: id })).events, await o.store.all('SELECT call_json FROM llm_calls')]);
    const leaked = leaks(logs, dict);
    const masked = {
      pass: !!name && !!code && leaked.length === 0 && logs.includes(code),
      detail: name ? t.masked(code!, leaked.length) : t.noName,
    };

    const cross = await codeOf(() => o.runView(runId, other));
    const otherRead = await codeOf(() => o.health(other, 'rm'));
    const ids = new Set(JSON.stringify(await o.caseView(id, 'rm')).match(/SME\d{4}/g) ?? []);
    const isolated = {
      pass: cross === 'NOT_FOUND' && otherRead === 'CONSENT_REQUIRED' && [...ids].every((x) => x === id),
      detail: t.isolated(id, other, cross, otherRead, [...ids].join(', ')),
    };
    return { lock, masked, isolated };
  } finally {
    await o.idle();
    await o.close();
  }
}
