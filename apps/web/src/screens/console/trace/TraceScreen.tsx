import type { StepTrace } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Selector } from '@astryxdesign/core/Selector';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useState, type ReactNode } from 'react';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { useApiData, useCase } from '../../../useCase.tsx';
import { dur, usd, vnTime } from '../../../lib/format.ts';
import { usePoll } from '../Tokens.tsx';
import { byPersona, persona } from '../../../lib/words.ts';
import { LlmCalls } from './LlmCalls.tsx';
import { Steps } from './Steps.tsx';

// Ops › Dấu vết agent: one run of Bizziz as it happened. The 10 steps with time, what went in and out and
// their status; every LLM call with its guardrail verdict; this run's spend, and the spend of every run against
// the LLM_BUDGET_USD cap, both from the trace (budgetUsd, spentUsd) [ASM §6.4-P1], [ASM §6.4-P4], [ASM §Crit-SD].
// Laid out as the other Ops screens: overline tiles, then one card per section; runs go by persona, no run id.

const T = ui.console.trace;

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <Text type="overline">{label}</Text>
        <Text type="display-3" hasTabularNumbers>{value}</Text>
        {sub && <Text type="supporting" color="secondary">{sub}</Text>}
      </VStack>
    </Card>
  );
}

/** A section card: title and one line on the left, the content below (as Tham số › Ảnh hưởng). */
function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <HStack justify="between" vAlign="end" wrap="wrap" gap={2}>
          <Heading level={3} accessibilityLevel={2}>{title}</Heading>
          {note && <Text type="supporting" color="secondary">{note}</Text>}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

const total = (steps: readonly StepTrace[]) => steps.reduce((s, x) => s + x.ms, 0);
/** Wall time of the run (steps are paced for the demo), until now while it runs. */
const wall = (t: { startedAt: string; finishedAt: string | null }) =>
  Math.max(0, new Date(t.finishedAt ?? Date.now()).getTime() - new Date(t.startedAt).getTime());

export function TraceScreen() {
  const { cases, caseId, reload } = useCase();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const runs = cases.filter((c) => c.runId).sort(byPersona((c) => c.case_id));
  const [picked, setPicked] = useState<string | null>(null);
  const runId = picked ?? runs.find((c) => c.case_id === caseId)?.runId ?? runs[0]?.runId ?? null;
  const trace = useApiData('trace', runId ? { params: { runId } } : null);
  const t = trace.data?.runId === runId ? trace.data : undefined;
  usePoll(t?.status === 'running', reload);

  const spend = t ? t.llmCalls.reduce((s, c) => s + c.costUsd, 0) : 0; // this run
  const cap = t?.budgetUsd;
  const spentAll = t?.spentUsd ?? spend; // every run of the server, against the one cap
  const done = t ? t.steps.filter((s) => s.status === 'done').length : 0;
  const guardFails = t ? t.llmCalls.filter((c) => !c.guard.pass).length : 0;

  return (
    <VStack gap={5}>
      <HStack gap={3} wrap="wrap" vAlign="end" justify="between">
        {runs.length > 0 && (
          <Selector label={T.run} value={runId ?? ''} width={isPhone ? '100%' : 320} onChange={(v) => setPicked(v)}
            options={runs.map((c) => ({ value: c.runId!, label: `${persona(c.case_id)} · ${ui.console.status[c.status]}` }))} />
        )}
        {t && <Text type="supporting" color="secondary">{T.started(vnTime(t.startedAt, true))}</Text>}
      </HStack>
      {!runs.length && <EmptyState title={T.noRun} description={T.noRunHint} isCompact />}
      {trace.error && <Banner status="error" title={trace.error.message} collapsible={false} />}
      {runId && !t && !trace.error && <Spinner />}
      {t && (
        <>
          <Grid columns={{ minWidth: isPhone ? 140 : 160, repeat: 'fit' }} gap={3}>
            <Tile label={T.tiles.status} value={T.runStatus[t.status]} sub={t.finishedAt ? vnTime(t.finishedAt, true) : undefined} />
            <Tile label={T.tiles.time} value={dur(wall(t))} sub={T.compute(dur(total(t.steps)))} />
            <Tile label={T.tiles.steps} value={`${done}/10`} />
            <Tile label={T.tiles.llm} value={String(t.llmCalls.length)} sub={guardFails ? T.guardFails(guardFails) : T.guardOk} />
            <Tile label={T.tiles.spend} value={usd(spend)} sub={cap != null ? T.ofCap(usd(cap)) : undefined} />
          </Grid>
          <Section title={T.steps} note={T.stepsNote}>
            <Steps steps={t.steps} />
          </Section>
          <Section title={T.llm} note={T.llmNote}>
            <LlmCalls calls={t.llmCalls} />
          </Section>
          {cap != null && (
            <Section title={T.spend}>
              <ProgressBar label={T.spendLabel} value={Math.min(spentAll, cap)} max={cap} hasValueLabel
                formatValueLabel={() => `${usd(spentAll)} / ${usd(cap)}`} />
              <Text type="supporting" color="secondary">{T.spendNote}</Text>
            </Section>
          )}
        </>
      )}
    </VStack>
  );
}
