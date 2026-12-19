import { nameOf, type AttentionLevel, type CaseStatus } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useMemo, useState } from 'react';
import { LANG, ui } from '../../copy/index.ts';
import { PHONE_QUERY } from '../../demo/state.ts';
import { dm, short } from '../../lib/format.ts';
import { fill } from '../../lib/tpl.tsx';
import { useLocation } from '../../router.tsx';
import { useApiData, useCase } from '../../useCase.tsx';
import { LevelToken } from './Attention.tsx';
import { Action, Reason, RowCard, Who, type Row } from './Customer.tsx';
import { share } from './cols.ts';
import { StatusToken, usePoll } from './Tokens.tsx';

// RM › Danh mục khách hàng: every VPBank customer and the cases that asked for advice, by "Mức cần chú ý"
// [ASM §AppC-N1] [ASM §AppC-N9]. Advice waiting for review goes first; nothing reaches the customer before the
// RM approves [ASM §6.4-P1]. Customers go by industry, province and revenue, the demo's seven by persona; never
// a name or an id [ASM §6.4-P4].

type Level = AttentionLevel | 'all';
type Status = keyof typeof T.statuses;
const T = ui.console.queue;
const A = ui.console.attention;
const LEVELS: readonly AttentionLevel[] = ['call', 'watch', 'ok'];
const PAGE = 50;
const TONE: Record<AttentionLevel | 'pending', string> = {
  call: 'var(--color-text-error)', watch: 'var(--color-text-warning)', ok: 'var(--color-text-success)', pending: 'var(--color-text-info)',
};
const statusOf = (s: CaseStatus): Status => (s === 'consented' ? 'none' : s === 'draft' ? 'running' : s);

/** Filters a link can open with (the tiles on Tổng quan): ?level=call&industry=…&status=pending. */
function linked(search: string) {
  const q = new URLSearchParams(search);
  const pick = <K extends string>(v: string | null, keys: readonly K[]): K | 'all' => (keys as readonly (string | null)[]).includes(v) ? (v as K) : 'all';
  return {
    level: pick(q.get('level'), LEVELS),
    industry: q.get('industry') ?? 'all',
    status: pick(q.get('status'), Object.keys(T.statuses) as Status[]),
  };
}

const fileOf = (r: Row) => (r.docs ? fill(T.file, r.docs) : T.noFile);

// One floor for every column (80 px per share): the table fits a 1280 px screen, as cols.ts explains.
const columns = [
  { key: 'case_id', header: T.cols.case, width: share(2.4, 80), renderCell: (r: Row) => <Who r={r} /> },
  { key: 'level', header: T.cols.level, width: share(1.5, 80), renderCell: (r: Row) => <LevelToken level={r.attention.level} /> },
  { key: 'reason', header: T.cols.reason, width: share(2.4, 80), renderCell: (r: Row) => <Reason r={r} /> },
  { key: 'from', header: T.cols.from, width: share(0.9, 80), renderCell: (r: Row) => <Text hasTabularNumbers>{r.shortFrom ? dm(r.shortFrom) : T.noShort}</Text> },
  { key: 'need', header: T.cols.need, width: share(0.9, 80), renderCell: (r: Row) => <Text type="code" hasTabularNumbers>{r.need > 0 ? short(r.need) : T.noShort}</Text> },
  { key: 'file', header: T.cols.file, width: share(1.1, 80), renderCell: (r: Row) => <Text color={r.docs ? undefined : 'secondary'}>{fileOf(r)}</Text> },
  { key: 'status', header: T.cols.status, width: share(1.6, 80), renderCell: (r: Row) => (r.status === 'none' ? <Text color="secondary">{T.noShort}</Text> : <StatusToken status={r.status} />) },
  { key: 'action', header: T.cols.action, width: share(1.3, 80), renderCell: (r: Row) => <Action r={r} /> },
];

export function QueueScreen() {
  const { reload } = useCase();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const load = useApiData('portfolio', {});
  const { search } = useLocation();
  const [first] = useState(() => linked(search));
  const [level, setLevel] = useState<Level>(first.level);
  const [industry, setIndustry] = useState(first.industry);
  const [status, setStatus] = useState<Status | 'all'>(first.status);
  const [limit, setLimit] = useState(PAGE);
  const all = load.data?.rows ?? [];
  usePoll(all.some((c) => c.status === 'running' || c.status === 'draft'), reload);

  const industries = useMemo(() => [...new Set(all.map((r) => r.nganh))].sort((a, b) => nameOf('industry', a).localeCompare(nameOf('industry', b), LANG)), [all]);
  const byOther = all.filter((r) => (industry === 'all' || r.nganh === industry) && (status === 'all' || statusOf(r.status) === status));
  const count = (l: Level) => (l === 'all' ? byOther.length : byOther.filter((r) => r.attention.level === l).length);
  const rows = byOther.filter((r) => level === 'all' || r.attention.level === level);
  const shown = rows.slice(0, limit);
  const empty = <EmptyState title={T.empty} isCompact />;
  const tiles = [...LEVELS.map((l) => ({ k: l, n: all.filter((r) => r.attention.level === l).length })), { k: 'pending' as const, n: all.filter((r) => r.status === 'pending').length }];

  const levelFilter = isPhone ? (
    // A segmented control cannot wrap: on a phone the filters wrap onto two lines, as in the design.
    <HStack gap={1} padding={1} wrap="wrap" role="group" aria-label={T.level}
      style={{ background: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)' }}>
      {(['all', ...LEVELS] as const).map((f) => (
        <ToggleButton key={f} label={T.count(T.levels[f], count(f))} size="sm" isPressed={level === f} onPressedChange={() => setLevel(f)} />
      ))}
    </HStack>
  ) : (
    <SegmentedControl label={T.level} value={level} onChange={(v) => setLevel(v as Level)} size="sm">
      {(['all', ...LEVELS] as const).map((f) => (
        <SegmentedControlItem key={f} value={f} label={T.count(T.levels[f], count(f))} />
      ))}
    </SegmentedControl>
  );

  return (
    <VStack gap={5}>
      <Grid columns={{ minWidth: isPhone ? 140 : 160, repeat: 'fit' }} gap={3}>
        {tiles.map((t) => (
          <Card key={t.k} padding={4}>
            <VStack gap={0.5}>
              <Text type="overline">{T.tiles[t.k]}</Text>
              <Text type="display-3" hasTabularNumbers style={{ color: TONE[t.k] }}>{String(t.n)}</Text>
            </VStack>
          </Card>
        ))}
      </Grid>
      {load.data && <Text type="supporting" color="secondary" textWrap="pretty">{fill(A.legend, { call: load.data.callDays, watch: load.data.watchDays })}</Text>}
      <HStack gap={3} wrap="wrap" vAlign="end">
        {levelFilter}
        <Selector label={T.industry} value={industry} width={isPhone ? '100%' : 220} onChange={(v) => { setIndustry(v ?? 'all'); setLimit(PAGE); }}
          options={[{ value: 'all', label: T.allIndustries }, ...industries.map((n) => ({ value: n, label: nameOf('industry', n) }))]} />
        <Selector label={T.status} value={status} width={isPhone ? '100%' : 200} onChange={(v) => { setStatus((v ?? 'all') as Status | 'all'); setLimit(PAGE); }}
          options={(Object.keys(T.statuses) as (Status | 'all')[]).map((k) => ({ value: k, label: T.statuses[k] }))} />
      </HStack>
      {isPhone ? (
        shown.length ? <VStack gap={3}>{shown.map((r) => <RowCard key={r.case_id} r={r} />)}</VStack> : empty
      ) : (
        <Card padding={0}>
          <Table data={shown} columns={columns} idKey="case_id" hasHover verticalAlign="middle" emptyState={load.loading ? undefined : empty} />
        </Card>
      )}
      {rows.length > 0 && (
        <HStack justify="between" vAlign="center" gap={2} wrap="wrap">
          <Text type="supporting" color="secondary">{fill(T.shown, { n: shown.length, total: rows.length })}</Text>
          {rows.length > limit && <Button label={fill(T.more, { n: Math.min(PAGE, rows.length - limit) })} onClick={() => setLimit((n) => n + PAGE)} />}
        </HStack>
      )}
    </VStack>
  );
}
