// GET /portfolio: the RM's book. Every VPBank-scope customer, plus the sample cases and any case that asked for
// advice (a state exists), each with its "Mức cần chú ý" [ASM §AppC-N1] [ASM §AppC-N9].
// Before consent a row reads only the bank's own 26-week projection: no CIC, no documents, no books [ASM §6.4-P3].
// Names never leave the dataset [ASM §6.4-P4]; the row carries industry, province and revenue for a masked label.
import { listCases } from '@biz/data';
import type { CaseSummary, Forecast, Params, PortfolioResponse, PortfolioRow } from '@biz/contracts';
import { attention, byAttention } from '../../attention/index.ts';
import { forecast } from '../../steps/index.ts';
import { num, ownRows } from '../../steps/values.ts';
import type { Ctx } from '../context.ts';
import { allow, type Who } from '../errors.ts';
import { outputs } from '../run/db.ts';
import { SAMPLE_CASES } from '../types.ts';
import { lateScenario } from './late.ts';

type Cash = Pick<Forecast, 'weeks' | 'firstNeg' | 'status' | 'thinWeeks' | 'need'>;
/** What a row needs from the dataset, computed once per buffer setting (the projection does not change). */
type Base = { summary: CaseSummary; rev12: number; cf: Cash; docs: { have: number; total: number } };

let cache: { key: string; rows: Map<string, Base> } | null = null;

/** The book's dataset part: 350 VPBank customers plus the given cases, one case read at a time [ASM §Crit-Penalty]. */
function baseRows(ctx: Ctx, P: Params, extra: ReadonlySet<string>): Map<string, Base> {
  const key = JSON.stringify([P.bufferDays, P.bufferMin]);
  if (cache?.key !== key) cache = { key, rows: new Map() };
  const rows = cache.rows;
  for (const s of listCases()) {
    if (rows.has(s.sme_id) || (s.pham_vi_tu_van !== 'chi_vpbank' && !extra.has(s.sme_id))) continue;
    const d = ctx.loadCase(s.sme_id);
    const cf = forecast(d.case, ownRows(d.case, d.weekly), P);
    const docs = ownRows(d.case, d.docs);
    rows.set(s.sme_id, {
      summary: s,
      rev12: num(d.case.doanh_thu_12_thang_vnd),
      cf: { weeks: cf.weeks, firstNeg: cf.firstNeg, status: cf.status, thinWeeks: cf.thinWeeks, need: cf.need },
      docs: { have: docs.filter((r) => r.trang_thai === 'co_san').length, total: docs.length },
    });
  }
  return rows;
}

export async function portfolio(ctx: Ctx, who: Who): Promise<PortfolioResponse> {
  allow('portfolio', who);
  const P = await ctx.params();
  const states = new Map((await ctx.store.all<{ case_id: string }>('SELECT case_id FROM case_state')).map((r) => [r.case_id, true]));
  const flagged = new Set((await ctx.store.all<{ case_id: string }>(
    `SELECT DISTINCT f.case_id FROM flags f JOIN case_state s ON s.case_id = f.case_id
     WHERE s.consent_at IS NOT NULL AND f.at >= s.consent_at`)).map((r) => r.case_id));
  const extra = new Set<string>([...SAMPLE_CASES, ...states.keys()]);
  const base = baseRows(ctx, P, extra);

  const rows: PortfolioRow[] = [];
  for (const b of base.values()) {
    const id = b.summary.sme_id;
    if (b.summary.pham_vi_tu_van !== 'chi_vpbank' && !extra.has(id)) continue;
    const st = states.has(id) ? await ctx.store.getCase(id) : null;
    const consented = !!st?.consentAt && st.status !== 'none';
    const r = consented && st?.doneRunId ? (await outputs(ctx.store, st.doneRunId))?.result ?? null : null;
    const cf: Cash = r ? r.cf : b.cf;
    const w = cf.firstNeg ? cf.weeks[cf.firstNeg - 1] : undefined;
    rows.push({
      ...b.summary,
      rev12: b.rev12,
      status: st?.status ?? 'none',
      consented,
      type: r?.type ?? null,
      need: cf.need,
      shortFrom: w?.start ?? null,
      attention: attention({
        c: b.summary, cf, P: { evalDate: r?.P.evalDate ?? P.evalDate, callDays: P.callDays, watchDays: P.watchDays },
        docs: consented ? b.docs : null,
        run: r ? { an: r.an, late: lateScenario(r) } : null,
      }),
      docs: consented ? b.docs : null,
      hasFlag: flagged.has(id),
      runId: st?.runId ?? null,
    });
  }
  rows.sort(byAttention);
  return { rows, callDays: P.callDays, watchDays: P.watchDays };
}
