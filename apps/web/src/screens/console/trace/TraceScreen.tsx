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
import { useState } from 'react';
import { vi } from '../../../copy/vi.ts';
import { useApiData, useCase } from '../../../useCase.tsx';
import { dur, usd, vnTime } from '../../../lib/format.ts';
import { usePoll } from '../Tokens.tsx';
import { LlmCalls } from './LlmCalls.tsx';
import { Steps } from './Steps.tsx';

// Ops › Dấu vết agent: one run of Bizziz as it happened. The 10 steps with time, what went in and out and
// their status; every LLM call with its guardrail verdict; this run's spend, and the spend of every run against
// the LLM_BUDGET_USD cap, both from the trace (budgetUsd, spentUsd) [ASM §6.4-P1], [ASM §6.4-P4], [ASM §Crit-SD].

const T = vi.console.trace;

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card padding={3}>
      <VStack gap={0.5}>
        <Text type="supporting" color="secondary">{label}</Text>
        <Text type="large" weight="semibold" hasTabularNumbers>{value}</Text>
        {sub && <Text type="supporting" color="secondary">{sub}</Text>}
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
  const runs = cases.filter((c) => c.runId);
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
          <Selector label={T.run} value={runId ?? ''} width={360} onChange={(v) => setPicked(v)}
            options={runs.map((c) => ({ value: c.runId!, label: `${c.case_id} · ${vi.console.status[c.status]} · ${c.runId!.slice(0, 10)}` }))} />
        )}
        {t && <Text type="code" color="secondary">{`${t.runId} · ${vnTime(t.startedAt, true)}`}</Text>}
      </HStack>
      {!runs.length && <EmptyState title={T.noRun} description={T.noRunHint} isCompact />}
      {trace.error && <Banner status="error" title={trace.error.message} collapsible={false} />}
      {runId && !t && !trace.error && <Spinner />}
      {t && (
        <>
          <Grid columns={{ minWidth: 150 }} gap={3}>
            <Tile label={T.tiles.status} value={T.runStatus[t.status]} sub={t.finishedAt ? vnTime(t.finishedAt, true) : undefined} />
            <Tile label={T.tiles.time} value={dur(wall(t))} sub={T.compute(dur(total(t.steps)))} />
            <Tile label={T.tiles.steps} value={`${done}/10`} />
            <Tile label={T.tiles.llm} value={String(t.llmCalls.length)} sub={guardFails ? T.guardFails(guardFails) : T.guardOk} />
            <Tile label={T.tiles.spend} value={usd(spend)} sub={cap != null ? T.ofCap(usd(cap)) : undefined} />
          </Grid>
          <VStack gap={2}>
            <HStack justify="between" wrap="wrap" gap={2}>
              <Heading level={3}>{T.steps}</Heading>
              <Text type="code" color="secondary">{T.stepsNote}</Text>
            </HStack>
            <Steps steps={t.steps} />
          </VStack>
          <VStack gap={2}>
            <HStack justify="between" wrap="wrap" gap={2}>
              <Heading level={3}>{T.llm}</Heading>
              <Text type="code" color="secondary">{T.llmNote}</Text>
            </HStack>
            <LlmCalls calls={t.llmCalls} />
          </VStack>
          {cap != null && (
            <Card>
              <VStack gap={2}>
                <Heading level={3}>{T.spend}</Heading>
                <ProgressBar label={T.spendLabel} value={Math.min(spentAll, cap)} max={cap} hasValueLabel
                  formatValueLabel={() => `${usd(spentAll)} / ${usd(cap)}`} />
                <Text type="supporting" color="secondary">{T.spendNote}</Text>
              </VStack>
            </Card>
          )}
        </>
      )}
    </VStack>
  );
}
