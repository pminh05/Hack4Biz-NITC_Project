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
import { ui } from '../../copy/index.ts';
import { PHONE_QUERY } from '../../demo/state.ts';
import { useApiData, useCase } from '../../useCase.tsx';
import { clock } from '../../lib/format.ts';
import { OPTIONS, type Key } from './params/options.ts';
import { byPersona, persona, plain } from '../../lib/words.ts';

// Nhật ký (ops and RM): the append-only audit log, filtered by case and by time on the server (GET /audit).
// Names are masked before they are written [ASM §6.4-P4]; who did what, when [ASM §6.4-P1]. Cases go by
// persona, actors by role, and the action is read through `plain` (no code).

const T = ui.console.log;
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

/** Who, by role as the design names them ("Chuyên viên Tuấn", "Chủ doanh nghiệp"). */
const who = (e: Event) => T.roles[e.role] ?? e.actor;
const caseOf = (e: Event) => (e.caseId ? persona(e.caseId) : T.system);

/** "Đổi tham số submitDate thành "2026-12-15"" → "Đổi Ngày nộp hồ sơ thành 15/12": the parameter by its label.
 *  English: "Changed parameter submitDate to "2026-12-15"" → "Changed File submission date to 15 Dec". */
function what(e: Event): string {
  const m = /^(?:Đổi tham số|Changed? parameter) (\w+) (?:thành|to) (.+)$/.exec(e.action);
  const k = m?.[1] as Key | undefined;
  if (m && k && k in OPTIONS) {
    let v: unknown = m[2];
    try { v = JSON.parse(m[2]!); } catch { /* the raw text */ }
    const o = OPTIONS[k].find((x) => JSON.stringify(x.value) === JSON.stringify(v));
    return ui.console.params.logLine(ui.console.params.rows[k][0], o ? o.label : String(v));
  }
  return plain(e.action);
}

const columns = [
  { key: 'at', header: T.cols.at, width: pixel(170), renderCell: (e: Event) => <Text type="code" color="secondary">{when(e)}</Text> },
  { key: 'caseId', header: T.cols.case, width: pixel(130), renderCell: caseOf },
  { key: 'actor', header: T.cols.who, width: pixel(180), renderCell: who },
  { key: 'action', header: T.cols.what, renderCell: what },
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
        <Selector label={T.case} value={caseId} width={isPhone ? '100%' : 220} onChange={(v) => setCaseId(v ?? ALL)}
          options={[{ value: ALL, label: T.allCases }, ...[...cases].sort(byPersona((c) => c.case_id)).map((c) => ({ value: c.case_id, label: persona(c.case_id) }))]} />
        <Selector label={T.time} value={range.k} width={isPhone ? '100%' : 180} onChange={(v) => setRange({ k: v as Range, from: fromOf(v as Range) })}
          options={(Object.keys(T.ranges) as Range[]).map((k) => ({ value: k, label: T.ranges[k] }))} />
        <Button label={T.refresh} isLoading={audit.loading} onClick={() => {
          setRange((r) => ({ ...r, from: fromOf(r.k) }));
          reload();
        }} />
      </HStack>
      <HStack justify="between" wrap="wrap" gap={2}>
        <Text type="supporting" color="secondary">{T.masked}</Text>
        <Text type="supporting" color="secondary">{T.count(events.length)}</Text>
      </HStack>
      {audit.error && <Banner status="error" title={audit.error.message} collapsible={false} />}
      {isPhone ? (
        events.length ? (
          <Card padding={0}>
            <List hasDividers>
              {events.map((e) => (
                <ListItem key={keyOf(e)}
                  label={<VStack gap={1}><HStack gap={2} vAlign="center"><Text type="code" color="secondary">{when(e)}</Text><Text weight="medium">{caseOf(e)}</Text></HStack><Text>{what(e)}</Text></VStack>}
                  description={<Text type="supporting" color="secondary">{who(e)}</Text>} />
              ))}
            </List>
          </Card>
        ) : <EmptyState title={T.empty} isCompact />
      ) : (
        <Card padding={0}>
          <Table data={events} columns={columns} idKey={keyOf} density="compact" hasHover emptyState={<EmptyState title={T.empty} isCompact />} />
        </Card>
      )}
    </VStack>
  );
}
