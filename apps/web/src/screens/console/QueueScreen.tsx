import type { AuditEvent, CaseStatus, QueueItem } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useState } from 'react';
import type { z } from 'zod';
import { vi } from '../../copy/vi.ts';
import { PHONE_QUERY, useDemo, type CaseId } from '../../demo/state.ts';
import { useApiData, useCase } from '../../useCase.tsx';
import { short, since } from '../../lib/format.ts';
import { StatusToken, TypeToken, usePoll } from './Tokens.tsx';

// RM › Hàng đợi: counts, a status filter, one row per case with its expected advice, the accountant
// flag and how long it has waited. Nothing reaches the customer before the RM approves [ASM §6.4-P1].

type Row = z.infer<typeof QueueItem>;
type Event = z.infer<typeof AuditEvent>;
const T = vi.console.queue;
const tag = (id: string) => (vi.demo.cases as Record<string, { tag: string }>)[id]?.tag ?? '';
const group = (s: CaseStatus): keyof typeof T.tiles => (s === 'consented' ? 'none' : s === 'draft' ? 'running' : s);
const FILTERS = ['all', 'pending', 'running', 'approved', 'returned', 'none'] as const;

/** Minutes since Bizziz sent the case to the RM (the newest audit line of that case otherwise). */
function waited(events: readonly Event[], id: string): string {
  const mine = events.filter((e) => e.caseId === id);
  const sent = mine.find((e) => e.action.startsWith(T.sentAction)) ?? mine[0];
  return sent ? since(sent.at) : '—';
}

function OpenButton({ row }: { row: Row }) {
  const { set } = useDemo();
  return <Button label={T.open} tooltip={T.openCase(row.case_id)} size="sm" onClick={() => set({ caseId: row.case_id as CaseId }, '/console/case')} />;
}

export function QueueScreen() {
  const { cases, reload } = useCase();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const audit = useApiData('audit', {});
  usePoll(cases.some((c) => c.status === 'running' || c.status === 'draft'), reload);
  const events = audit.data?.events ?? [];
  const count = (f: (typeof FILTERS)[number]) => (f === 'all' ? cases.length : cases.filter((c) => group(c.status) === f).length);
  const rows = cases.filter((c) => filter === 'all' || group(c.status) === filter);
  const wait = (r: Row) => (r.status === 'pending' ? waited(events, r.case_id) : '—');

  const columns = [
    { key: 'case_id', header: T.cols.case, renderCell: (r: Row) => <Text type="code">{`${r.case_id} ${tag(r.case_id)}`}</Text> },
    { key: 'scope', header: T.cols.scope, renderCell: (r: Row) => T.scope[r.pham_vi_tu_van] },
    { key: 'nganh', header: T.cols.industry, width: proportional(1.5) },
    { key: 'need', header: T.cols.need, align: 'end' as const, renderCell: (r: Row) => <Text hasTabularNumbers>{short(r.need)}</Text> },
    { key: 'type', header: T.cols.type, renderCell: (r: Row) => (r.type ? <TypeToken type={r.type} /> : '—') },
    { key: 'status', header: T.cols.status, width: proportional(1.8), renderCell: (r: Row) => <StatusToken status={r.status} /> },
    { key: 'flag', header: T.cols.flag, renderCell: (r: Row) => (r.hasFlag ? <Token label={T.flag} color="orange" size="sm" /> : '') },
    { key: 'wait', header: T.cols.wait, renderCell: wait },
    { key: 'action', header: T.cols.action, align: 'end' as const, renderCell: (r: Row) => <OpenButton row={r} /> },
  ];

  return (
    <VStack gap={5}>
      <Grid columns={{ minWidth: 150 }} gap={3}>
        {(Object.keys(T.tiles) as (keyof typeof T.tiles)[]).map((k) => (
          <Card key={k} padding={4}>
            <VStack gap={1}>
              <Text type="code" color="secondary">{T.tiles[k]}</Text>
              <Text type="display-3" hasTabularNumbers>{String(count(k))}</Text>
            </VStack>
          </Card>
        ))}
      </Grid>
      <TabList value={filter} onChange={(v) => setFilter(v as typeof filter)} hasDivider aria-label={T.filter}>
        {FILTERS.map((f) => (
          <Tab key={f} value={f} label={`${f === 'all' ? T.all : T.tiles[f]} · ${count(f)}`} />
        ))}
      </TabList>
      {isPhone ? (
        rows.length ? (
          <List hasDividers>
            {rows.map((r) => (
              <ListItem
                key={r.case_id}
                label={<HStack gap={2} vAlign="center" wrap="wrap"><Text type="code">{`${r.case_id} ${tag(r.case_id)}`}</Text><StatusToken status={r.status} /></HStack>}
                description={<Text type="supporting" color="secondary">{`${T.scope[r.pham_vi_tu_van]} · ${r.nganh} · ${r.type ? vi.console.type[r.type] : '—'} · ${short(r.need)}${r.hasFlag ? ` · ${T.flag}` : ''}`}</Text>}
                endContent={<OpenButton row={r} />}
              />
            ))}
          </List>
        ) : <EmptyState title={T.empty} isCompact />
      ) : (
        <Card padding={0}>
          <Table data={rows} columns={columns} idKey="case_id" hasHover density="compact" emptyState={<EmptyState title={T.empty} isCompact />} />
        </Card>
      )}
    </VStack>
  );
}
