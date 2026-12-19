import type { HealthResponse, TracedNumber } from '@biz/contracts';
import type { z } from 'zod';
import { useMemo } from 'react';
import { ui } from '../../copy/index.ts';
import { dm, short, vnd } from '../../lib/format.ts';
import { lockOf, useStatus } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { plainFor, plainTrace } from '../../lib/plain.ts';
import { fill } from '../../lib/tpl.tsx';
import { useApiData, useCase } from '../../useCase.tsx';

// GET /health for Tổng quan and Dòng tiền, in the customer's words: plain helpers for this
// forecast and every traced figure cleaned of internal codes [ASM §6.2-Forecast] [ASM §6.4-P5].

type Health = z.infer<typeof HealthResponse>;
export type Week = Health['forecast']['weeks'][number];
type Key = 'b0' | 'minB' | 'deficit' | 'buffer' | 'need' | 'firstNeg' | 'critical';

export function viewOf(data: Health, h: string) {
  const f = data.forecast;
  const plain = plainFor(f.weeks, h);
  const num = (k: Key): TracedNumber | null => {
    const n = f.traced?.[k];
    return n ? plainTrace(n, ui.app.caseRows) : null;
  };
  /** A week's closing balance, with the sum behind it [ASM §AppA-RefCash]. */
  const weekNum = (w: Week): TracedNumber => {
    const range = `${dm(w.start)}–${dm(w.end)}`;
    return {
      value: w.b,
      display: short(w.b),
      source: { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: fill(ui.app.cash.weekTrace, { range }) },
      formula: fill(ui.app.cash.weekFormula, { in: vnd(w.thu), out: vnd(w.chi), b: vnd(w.b) }),
    };
  };
  return {
    f,
    /** Step 2 indicators: margins, concentration (the plan's reasons and risks). */
    an: data.metrics,
    /** The five common documents on file, each with who gets it [ASM §AppC-N6]. */
    baseDocs: data.file?.docs ?? [],
    /** Labelled traced figures by key (b0, minB, need …), cleaned for the customer. */
    kpis: data.kpis.map((k) => ({ ...k, value: plainTrace(k.value, ui.app.caseRows) })),
    plain,
    num,
    weekNum,
    /** The assessment date: the first forecast week starts on it. */
    assess: f.weeks[0]?.start ?? '',
    wk: (k: number | null) => (k ? f.weeks[k - 1] ?? null : null),
    /** Days of operating cost the buffer covers ("Đủ chi 14 ngày vận hành"), worked out by the server with its source. */
    bufferDays: data.bufferDays ? plainTrace(data.bufferDays, ui.app.caseRows) : null,
    causes: data.causes.map((c) => ({ k: c.k, ev: plain.plainNum(c.ev) })),
  };
}
export type ForecastView = ReturnType<typeof viewOf>;

/** The health view once the case has a finished analysis; null data before that. */
export function useForecast() {
  const status = useStatus();
  const { caseId } = useCase();
  const { h } = usePersona();
  const canLoad = !!status && !lockOf(status) && status !== 'running';
  const health = useApiData('health', canLoad ? { params: { id: caseId } } : null);
  const view = useMemo(() => (health.data ? viewOf(health.data, h) : null), [health.data, h]);
  return { status, lock: lockOf(status), error: health.error, loading: health.loading, view, runId: health.data?.runId ?? null };
}
