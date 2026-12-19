// Recovery of stopped runs. A run whose process died (a crash, a function past its maxDuration) stays "running";
// it is failed here and its case gets its status back, so the case can be started again.
import { byLang } from '@biz/contracts';
import type { Ctx } from '../context.ts';
import { AGENT } from '../errors.ts';
import { failRun, setStep, staleRuns, steps } from './db.ts';

const T = byLang({
  en: { step: 'The process stopped midway', audit: 'The run stopped midway; the case keeps its previous status' },
  vi: { step: 'Tiến trình dừng giữa chừng', audit: 'Lượt chạy dừng giữa chừng, hồ sơ giữ trạng thái cũ' },
});

/**
 * Runs whose process stopped (a crash, a timed-out function) are failed and their case gets its status back.
 * A run counts as stopped when its last step is older than ctx.staleMs: on Postgres other instances' live runs
 * keep moving, so a cold start never kills them [ASM §6.4-P1]. Runs of this process are left alone.
 */
export async function recoverRuns(ctx: Ctx): Promise<void> {
  const { store } = ctx;
  for (const run of await staleRuns(store, new Date(Date.now() - ctx.staleMs).toISOString())) {
    if (ctx.active.has(run.caseId)) continue;
    await store.tx(async () => {
      if (!(await failRun(store, run.runId, 'process stopped during the run'))) return; // another instance did it
      for (const s of await steps(store, run.runId)) if (s.status === 'running') await setStep(store, run.runId, s.step, { status: 'failed', output: T().step });
      if ((await store.getCase(run.caseId))?.runId === run.runId) await store.putCase(run.caseId, { status: run.prevStatus });
      await store.audit({ actor: AGENT.name, role: AGENT.role, caseId: run.caseId, action: T().audit });
    });
  }
}

const RECOVER_EVERY_MS = 60_000;
const lastRecover = new WeakMap<Ctx, number>();
/** On a shared store, a run can stop on another instance at any time: look again at most once a minute. */
export async function recoverSoon(ctx: Ctx): Promise<void> {
  if (!ctx.store.shared || Date.now() - (lastRecover.get(ctx) ?? 0) < RECOVER_EVERY_MS) return;
  lastRecover.set(ctx, Date.now());
  await recoverRuns(ctx);
}
