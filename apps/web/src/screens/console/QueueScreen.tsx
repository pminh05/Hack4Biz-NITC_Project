import type { AttentionLevel, CaseStatus, PortfolioRow } from '@biz/contracts';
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
import type { z } from 'zod';
import { vi } from '../../copy/vi.ts';
import { CASE_IDS, PHONE_QUERY, useDemo, type CaseId } from '../../demo/state.ts';
import { dm, short } from '../../lib/format.ts';
import { fill } from '../../lib/tpl.tsx';
import { persona } from '../../lib/words.ts';
import { useNotify } from '../../parts/Toast.tsx';
import { useApiData, useCase } from '../../useCase.tsx';
import { LevelToken, mainReason } from './Attention.tsx';
import { share } from './cols.ts';
import { StatusToken, usePoll } from './Tokens.tsx';

// RM › Danh mục khách hàng: every VPBank customer and the cases that asked for advice, by "Mức cần chú ý"
// [ASM §AppC-N1] [ASM §AppC-N9]. Advice waiting for review goes first; nothing reaches the customer before the
// RM approves [ASM §6.4-P1]. Customers go by industry, province and revenue, the demo's seven by persona; never
// a name or an id [ASM §6.4-P4].

type Row = z.infer<typeof PortfolioRow>;
type Level = AttentionLevel | 'all';
type Status = keyof typeof T.statuses;
const T = vi.console.queue;
const A = vi.console.attention;
const LEVELS: readonly AttentionLevel[] = ['call', 'watch', 'ok'];
const PAGE = 50;
const TONE: Record<AttentionLevel | 'pending', string> = {
  call: 'var(--color-text-error)', watch: 'var(--color-text-warning)', ok: 'var(--color-text-success)', pending: 'var(--color-text-info)',
};
const isDemo = (id: string): id is CaseId => (CASE_IDS as readonly string[]).includes(id);
const statusOf = (s: CaseStatus): Status => (s === 'consented' ? 'none' : s === 'draft' ? 'running' : s);

/** The persona for the demo's seven; industry and province for everyone else. */
function Who({ r }: { r: Row }) {
  const demo = isDemo(r.case_id);
  return (
    <VStack gap={0}>
      <Text weight="medium">{demo ? persona(r.case_id) : r.nganh}</Text>
      <Text type="supporting" color="secondary">{demo ? `${r.nganh} · ${r.tinh_thanh}` : `${r.tinh_thanh} · ${fill(T.rev, { rev: short(r.rev12) })}`}</Text>
    </VStack>
  );
}

/** The demo's seven open for review; anyone else is a call to invite them. */
function Action({ r, size = 'sm' }: { r: Row; size?: 'sm' | 'md' }) {
  const { set } = useDemo();
  const notify = useNotify();
  if (isDemo(r.case_id)) {
    return <Button label={T.open} tooltip={T.openCase(persona(r.case_id))} size={size} onClick={() => set({ caseId: r.case_id as CaseId }, '/console/case')} />;
  }
  return <Button label={T.invite} tooltip={T.inviteTip} size={size} variant="ghost" onClick={() => notify.info(T.invited)} />;
}

const Reason = ({ r }: { r: Row }) => (
  <VStack gap={0}>
    <Text textWrap="pretty">{mainReason(r.attention)}</Text>
    {!r.attention.full && <Text type="supporting" color="secondary">{A.noCic}</Text>}
  </VStack>
);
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

/** A customer on a phone: who, the level and the main reason, when cash runs short, the action. */
function RowCard({ r }: { r: Row }) {
  return (
    <Card padding={4}>
      <VStack gap={2}>
        <HStack justify="between" vAlign="start" gap={2}>
          <Who r={r} />
          <LevelToken level={r.attention.level} />
        </HStack>
        <Reason r={r} />
        <HStack justify="between" vAlign="center" gap={2}>
          <Text type="supporting" color="secondary">{`${T.cols.from}: ${r.shortFrom ? dm(r.shortFrom) : T.noShort} · ${T.cols.need}: ${r.need > 0 ? short(r.need) : T.noShort}`}</Text>
          <Action r={r} size="md" />
        </HStack>
      </VStack>
    </Card>
  );
}

export function QueueScreen() {
  const { reload } = useCase();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const load = useApiData('portfolio', {});
  const [level, setLevel] = useState<Level>('all');
  const [industry, setIndustry] = useState('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [limit, setLimit] = useState(PAGE);
  const all = load.data?.rows ?? [];
  usePoll(all.some((c) => c.status === 'running' || c.status === 'draft'), reload);

  const industries = useMemo(() => [...new Set(all.map((r) => r.nganh))].sort((a, b) => a.localeCompare(b, 'vi')), [all]);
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
          options={[{ value: 'all', label: T.allIndustries }, ...industries.map((n) => ({ value: n, label: n }))]} />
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
