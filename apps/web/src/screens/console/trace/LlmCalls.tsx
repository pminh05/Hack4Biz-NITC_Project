import type { LlmCall } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Table, useTableRowExpansion } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useState } from 'react';
import type { z } from 'zod';
import { vi } from '../../../copy/vi.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { dur, usd, vnTime } from '../../../lib/format.ts';
import { PassToken } from '../Tokens.tsx';

// Every LLM call of a run: job, model, tokens, cost, fallback, guardrail verdict and why it failed. The LLM only
// words figures the code computed; a failed guard falls back to the code-written sentence [ASM §Crit-SD],
// [ASM §6.4-P2], [ASM §6.4-P4], [ASM §6.4-P5].

const T = vi.console.trace;
type Call = z.infer<typeof LlmCall>;
const keyOf = (c: Call) => `${c.at}|${c.job}`;

function Detail({ c }: { c: Call }) {
  return (
    <MetadataList>
      <MetadataListItem label={T.prompt}><Text type="code">{c.promptVersion}</Text></MetadataListItem>
      <MetadataListItem label={T.modeLabel}>{T.mode[c.mode]}</MetadataListItem>
      <MetadataListItem label={T.at}><Text type="code">{vnTime(c.at, true)}</Text></MetadataListItem>
      <MetadataListItem label={T.output}>{c.usedTemplate ? T.template : T.llmText}</MetadataListItem>
      {c.guard.failures.map((f, i) => (
        <MetadataListItem key={i} label={T.checks[f.check]}><Text>{f.detail}</Text></MetadataListItem>
      ))}
      {c.error && <MetadataListItem label={T.error}><Text type="code">{c.error}</Text></MetadataListItem>}
    </MetadataList>
  );
}

const Guard = ({ c }: { c: Call }) => (
  <VStack gap={0.5} hAlign="start">
    <PassToken pass={c.guard.pass} />
    {!c.guard.pass && <Text type="supporting" color="secondary">{c.guard.failures.map((f) => T.checks[f.check]).join(', ')}</Text>}
  </VStack>
);

const columns = [
  { key: 'job', header: T.llmCols.job, renderCell: (c: Call) => <VStack gap={0}><Text>{T.jobs[c.job]}</Text><Text type="code" color="secondary">{c.promptVersion}</Text></VStack> },
  { key: 'model', header: T.llmCols.model, renderCell: (c: Call) => <VStack gap={0}><Text type="code">{c.model}</Text><Text type="supporting" color="secondary">{T.mode[c.mode]}</Text></VStack> },
  { key: 'tokens', header: T.llmCols.tokens, align: 'end' as const, renderCell: (c: Call) => <Text hasTabularNumbers>{`${c.tokensIn} / ${c.tokensOut}`}</Text> },
  { key: 'cost', header: T.llmCols.cost, align: 'end' as const, renderCell: (c: Call) => <Text hasTabularNumbers>{usd(c.costUsd)}</Text> },
  { key: 'ms', header: T.llmCols.ms, align: 'end' as const, renderCell: (c: Call) => dur(c.ms) },
  { key: 'fallback', header: T.llmCols.fallback, renderCell: (c: Call) => (c.fallbackUsed ? <Token label={T.yes} color="orange" size="sm" /> : T.no) },
  { key: 'guard', header: T.llmCols.guard, renderCell: (c: Call) => <Guard c={c} /> },
];

export function LlmCalls({ calls }: { calls: readonly Call[] }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const expansion = useTableRowExpansion<Call>({
    expandedKeys: open,
    onToggle: (k) => setOpen((s) => (s.has(k) ? new Set([...s].filter((x) => x !== k)) : new Set([...s, k]))),
    getRowKey: keyOf,
    getRowLabel: (c) => T.jobs[c.job],
    renderExpanded: (c) => <Detail c={c} />,
    hasRowClickExpansion: true,
    panelVariant: 'muted',
  });
  if (!calls.length) return <EmptyState title={T.noLlm} isCompact />;
  if (isPhone) {
    return (
      <List hasDividers>
        {calls.map((c) => (
          <ListItem key={keyOf(c)} label={<Text>{T.jobs[c.job]}</Text>} endContent={<Guard c={c} />}
            description={<VStack gap={0.5}>
              <Text type="supporting" color="secondary">{`${c.model} · ${T.mode[c.mode]} · ${c.tokensIn}/${c.tokensOut} token · ${usd(c.costUsd)} · ${dur(c.ms)}`}</Text>
              <Text type="supporting" color="secondary">{`${T.llmCols.fallback}: ${c.fallbackUsed ? T.yes : T.no} · ${c.usedTemplate ? T.template : T.llmText}`}</Text>
              {c.guard.failures.map((f, i) => <Text key={i} type="supporting">{`${T.checks[f.check]}: ${f.detail}`}</Text>)}
            </VStack>} />
        ))}
      </List>
    );
  }
  return (
    <Card padding={0}>
      <Table data={[...calls]} columns={columns} idKey={keyOf} density="compact" verticalAlign="top" plugins={{ expansion }} />
    </Card>
  );
}
