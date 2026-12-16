import type { CaseStatus, QueueItem } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useState } from 'react';
import type { z } from 'zod';
import { vi } from '../../copy/vi.ts';
import { PHONE_QUERY, useDemo, type CaseId } from '../../demo/state.ts';
import { useCase } from '../../useCase.tsx';
import { short } from '../../lib/format.ts';
import { StatusToken, usePoll } from './Tokens.tsx';
import { byPersona, persona } from '../../lib/words.ts';
import { share } from './cols.ts';

// RM › Hàng đợi: counts, a status filter, one row per case (a card on a phone) with its expected advice and the
// customer's note. Cases go by persona, never by id. Nothing reaches the customer before the RM approves
// [ASM §6.4-P1].

type Row = z.infer<typeof QueueItem>;
type Group = keyof typeof T.tiles;
const T = vi.console.queue;
const group = (s: CaseStatus): Group => (s === 'consented' ? 'none' : s === 'draft' ? 'running' : s);
/** The tiles and filters of the design; "Bizziz đang chạy" only while a case runs. */
const GROUPS: readonly Group[] = ['pending', 'running', 'approved', 'returned', 'none'];
const TONE: Record<Group, string> = {
  pending: 'var(--color-text-warning)', running: 'var(--color-text-info)', approved: 'var(--color-text-success)',
  returned: 'var(--color-text-error)', none: 'var(--color-text-secondary)',
};
const typeOf = (r: Row) => (r.type ? vi.console.type[r.type] : '—');
const needOf = (r: Row) => (r.type ? short(r.need) : '—');

function OpenButton({ row, size = 'sm' }: { row: Row; size?: 'sm' | 'md' }) {
  const { set } = useDemo();
  return <Button label={T.open} tooltip={T.openCase(persona(row.case_id))} size={size} onClick={() => set({ caseId: row.case_id as CaseId }, '/console/case')} />;
}

const columns = [
  { key: 'case_id', header: T.cols.case, width: share(1.3), renderCell: (r: Row) => <Text weight="medium">{persona(r.case_id)}</Text> },
  { key: 'scope', header: T.cols.scope, width: share(1.1), renderCell: (r: Row) => T.scope[r.pham_vi_tu_van] },
  { key: 'nganh', header: T.cols.industry, width: share(2) },
  { key: 'need', header: T.cols.need, width: share(1), renderCell: (r: Row) => <Text type="code" hasTabularNumbers>{needOf(r)}</Text> },
  { key: 'type', header: T.cols.type, width: share(1.5), renderCell: typeOf },
  { key: 'status', header: T.cols.status, width: share(1.6, 90), renderCell: (r: Row) => <StatusToken status={r.status} /> },
  { key: 'flag', header: T.cols.note, width: share(1.1), renderCell: (r: Row) => (r.hasFlag ? <Text color="secondary">{T.flag}</Text> : '') },
  { key: 'action', header: T.cols.action, width: share(0.8, 90), renderCell: (r: Row) => <OpenButton row={r} /> },
];

/** A case on a phone: name and status, scope and industry, the advice with the need, and "Mở". */
function CaseCard({ r }: { r: Row }) {
  return (
    <Card padding={4}>
      <VStack gap={1.5}>
        <HStack justify="between" vAlign="start" gap={2}>
          <Text weight="medium">{persona(r.case_id)}</Text>
          <StatusToken status={r.status} />
        </HStack>
        <Text type="supporting" color="secondary">{`${T.scope[r.pham_vi_tu_van]} · ${r.nganh}`}</Text>
        <HStack justify="between" vAlign="center" gap={2}>
          <Text>{`${typeOf(r)} · `}<Text type="code" hasTabularNumbers>{needOf(r)}</Text></Text>
          <OpenButton row={r} size="md" />
        </HStack>
        {r.hasFlag && <Text type="supporting" color="secondary">{T.flag}</Text>}
      </VStack>
    </Card>
  );
}

export function QueueScreen() {
  const { cases, reload } = useCase();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [filter, setFilter] = useState<Group | 'all'>('all');
  usePoll(cases.some((c) => c.status === 'running' || c.status === 'draft'), reload);
  const count = (f: Group | 'all') => (f === 'all' ? cases.length : cases.filter((c) => group(c.status) === f).length);
  const shown = GROUPS.filter((g) => g !== 'running' || count('running') > 0);
  const rows = cases.filter((c) => filter === 'all' || group(c.status) === filter).sort(byPersona((c) => c.case_id));
  const empty = <EmptyState title={T.empty} isCompact />;

  return (
    <VStack gap={5}>
      <Grid columns={{ minWidth: isPhone ? 140 : 160, repeat: 'fit' }} gap={3}>
        {shown.map((k) => (
          <Card key={k} padding={4}>
            <VStack gap={0.5}>
              <Text type="overline">{T.tiles[k]}</Text>
              <Text type="display-3" hasTabularNumbers style={{ color: TONE[k] }}>{String(count(k))}</Text>
            </VStack>
          </Card>
        ))}
      </Grid>
      {isPhone ? (
        // A segmented control cannot wrap: on a phone the filters wrap onto two lines, as in the design.
        <HStack gap={1} padding={1} wrap="wrap" role="group" aria-label={T.filter}
          style={{ background: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)' }}>
          {(['all', ...shown] as const).map((f) => (
            <ToggleButton key={f} label={T.count(T.filters[f], count(f))} size="sm" isPressed={filter === f} onPressedChange={() => setFilter(f)} />
          ))}
        </HStack>
      ) : (
        <VStack hAlign="start">
          <SegmentedControl label={T.filter} value={filter} onChange={(v) => setFilter(v as typeof filter)} size="sm">
            {(['all', ...shown] as const).map((f) => (
              <SegmentedControlItem key={f} value={f} label={T.count(T.filters[f], count(f))} />
            ))}
          </SegmentedControl>
        </VStack>
      )}
      {isPhone ? (
        rows.length ? <VStack gap={3}>{rows.map((r) => <CaseCard key={r.case_id} r={r} />)}</VStack> : empty
      ) : (
        <Card padding={0}>
          <Table data={rows} columns={columns} idKey="case_id" hasHover verticalAlign="middle" emptyState={empty} />
        </Card>
      )}
    </VStack>
  );
}
