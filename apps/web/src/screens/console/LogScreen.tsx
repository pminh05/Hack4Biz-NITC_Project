import type { AuditEvent } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Selector } from '@astryxdesign/core/Selector';
import { pixel, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useState } from 'react';
import type { z } from 'zod';
import { vi } from '../../copy/vi.ts';
import { PHONE_QUERY } from '../../demo/state.ts';
import { useApiData, useCase } from '../../useCase.tsx';
import { clock } from '../../lib/format.ts';

// Nhật ký (ops and RM): the append-only audit log, filtered by case and by time on the server (GET /audit).
// Names are masked before they are written (KH-01, NCC-01) [ASM §6.4-P4]; who did what, when [ASM §6.4-P1].

const T = vi.console.log;
type Event = z.infer<typeof AuditEvent>;
type Range = keyof typeof T.ranges;
const ALL = 'all';

/** Start of the window, fixed when ops picks it (so the query does not change on every render). */
function fromOf(range: Range, now = Date.now()): string | undefined {
  if (range === 'all') return undefined;
  if (range === 'today') {
    const vn = now + 7 * 3600_000; // Asia/Ho_Chi_Minh, no daylight saving
    return new Date(vn - (vn % 86_400_000) - 7 * 3600_000).toISOString();
  }
  return new Date(now - (range === '15m' ? 15 : 60) * 60_000).toISOString();
}

/** When, on the demo clock: the dataset's assessment date with the real time of day (shownAt, from the API). */
const when = (e: Event) => e.shownAt ?? clock(e.at);

/** The actor as logged; the role only when the name does not already say it. */
const who = (e: Event) => (e.actor.includes(T.roles[e.role]) || e.role === 'agent' ? e.actor : `${e.actor} · ${T.roles[e.role]}`);

const columns = [
  { key: 'at', header: T.cols.at, width: pixel(180), renderCell: (e: Event) => <Text type="code">{when(e)}</Text> },
  { key: 'caseId', header: T.cols.case, width: pixel(110), renderCell: (e: Event) => <Text type="code">{e.caseId ?? T.system}</Text> },
  { key: 'actor', header: T.cols.who, width: pixel(240), renderCell: who },
  { key: 'action', header: T.cols.what },
];

export function LogScreen() {
  const { cases, reload } = useCase();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [caseId, setCaseId] = useState<string>(ALL);
  const [range, setRange] = useState<{ k: Range; from?: string }>({ k: 'all' });
  const audit = useApiData('audit', { query: { caseId: caseId === ALL ? undefined : caseId, from: range.from } });
  const events = audit.data?.events ?? [];
  const keyOf = (e: Event) => `${e.at}|${e.caseId}|${e.action}`;

  return (
    <VStack gap={4}>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <Selector label={T.case} value={caseId} width={240} onChange={(v) => setCaseId(v ?? ALL)}
          options={[{ value: ALL, label: T.allCases }, ...cases.map((c) => ({ value: c.case_id, label: `${c.case_id} · ${c.nganh}` }))]} />
        <Selector label={T.time} value={range.k} width={200} onChange={(v) => setRange({ k: v as Range, from: fromOf(v as Range) })}
          options={(Object.keys(T.ranges) as Range[]).map((k) => ({ value: k, label: T.ranges[k] }))} />
        <Button label={T.refresh} isLoading={audit.loading} onClick={() => {
          setRange((r) => ({ ...r, from: fromOf(r.k) }));
          reload();
        }} />
      </HStack>
      <HStack justify="between" wrap="wrap" gap={2}>
        <Text type="supporting" color="secondary">{T.masked}</Text>
        <Text type="code" color="secondary">{T.count(events.length)}</Text>
      </HStack>
      {audit.error && <Banner status="error" title={audit.error.message} collapsible={false} />}
      {isPhone ? (
        events.length ? (
          <List hasDividers>
            {events.map((e) => (
              <ListItem key={keyOf(e)} label={<Text>{e.action}</Text>}
                description={<Text type="supporting" color="secondary">{`${when(e)} · ${e.caseId ?? T.system} · ${who(e)}`}</Text>} />
            ))}
          </List>
        ) : <EmptyState title={T.empty} isCompact />
      ) : (
        <Card padding={0}>
          <Table data={events} columns={columns} idKey={keyOf} density="compact" hasHover emptyState={<EmptyState title={T.empty} isCompact />} />
        </Card>
      )}
    </VStack>
  );
}
