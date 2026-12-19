import { nameOf, type AttentionLevel, type NameKind } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid, GridSpan } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useMemo, useState, type ReactNode } from 'react';
import {
  Bar, BarChart, CartesianGrid, LabelList, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps, type MouseHandlerDataParam,
} from 'recharts';
import { LANG, ui } from '../../../copy/index.ts';
import { PHONE_QUERY, useDemo } from '../../../demo/state.ts';
import { dm, dmy, short } from '../../../lib/format.ts';
import { fill } from '../../../lib/tpl.tsx';
import { navigate } from '../../../router.tsx';
import { AXIS_TICK, BoxKey, ChartTip, GRID, Legend, type TipRow } from '../../../parts/charts/ChartTip.tsx';
import { axisMoney, niceScale } from '../../../parts/charts/cashModel.ts';
import { useApiData } from '../../../useCase.tsx';
import { LevelToken } from '../Attention.tsx';
import { Action, Reason, Who, type Row } from '../Customer.tsx';
import { share } from '../cols.ts';
import {
  applyFilter, assessOf, byIndustry, byWeek, callFirst, NO_FILTER, totals, waiting, type Filter, type IndustryBucket, type WeekBucket,
} from './model.ts';

// RM › Tổng quan: the day's work in one page [ASM §AppC-N1]. Four figures that open the portfolio already filtered,
// when shortages start (by week) and where (by industry), the advice waiting for approval, and who to call first.
// A click on a column or an industry narrows the whole page; the selectors do the same, and a chip undoes each.
// Every figure comes from GET /portfolio (model.ts); nothing here is estimated.

const O = ui.console.overview;
const A = ui.console.attention;
const C = ui.chart;
const LEVELS: readonly AttentionLevel[] = ['call', 'watch', 'ok'];
const COLOR: Record<AttentionLevel, string> = { call: 'var(--vona-chart-call)', watch: 'var(--vona-chart-watch)', ok: 'var(--vona-chart-ok)' };
const DOT = { call: 'error', watch: 'warning', pending: 'accent', need: 'neutral' } as const;
const SURFACE = 'var(--color-background-card)';
const DIM = 0.32;
const CALLS = 8;
/** Wide enough for the week chart and a rail beside it; narrower screens stack the rail under the chart. */
const WIDE_QUERY = '(min-width: 1440px)';
const WAITING = 5;

type Metric = 'n' | 'need';
type Tile = keyof typeof O.tiles;
/** What a stack draws: a value per level, the total, its label, and the level on top (rounded, labelled). */
type Mark = Record<AttentionLevel, number> & { total: number; tag: string; last: AttentionLevel | null };

/** Dataset values (industries, provinces) in the app's language and alphabet. */
const sort = (kind: NameKind, xs: Iterable<string>) => [...new Set(xs)].sort((a, b) => nameOf(kind, a).localeCompare(nameOf(kind, b), LANG));
const range = (b: WeekBucket) => `${dm(b.start)}–${dm(b.end)}`;
const valueOf = (m: Metric, v: number) => (m === 'n' ? String(v) : short(v));
/** The marks one metric draws: customers per level, or what they need per level. */
function marks(b: WeekBucket | IndustryBucket, m: Metric): Omit<Mark, 'tag'> {
  const v = m === 'n' ? { call: b.call, watch: b.watch, ok: b.ok, total: b.n } : { ...b.needs, total: b.need };
  return { ...v, last: [...LEVELS].reverse().find((l) => v[l] > 0) ?? null };
}
/** Count axes keep whole numbers; money axes read "2,5 tỷ". */
const axisOf = (m: Metric, hi: number, count: number) => {
  const s = niceScale(0, Math.max(hi, m === 'n' ? 4 : 1e9), count, 0.12);
  return { domain: [0, s.domain[1]] as [number, number], ticks: s.ticks.filter((t) => t >= 0 && (m === 'need' || Number.isInteger(t))) };
};

type Box = { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown };
const num = (v: number | string | undefined) => Number(v ?? 0);
/** A column's total, above it; empty tags draw nothing. */
function TopTag({ x, y, width, value }: Box) {
  if (!value) return null;
  return <text x={num(x) + num(width) / 2} y={num(y) - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--color-text-primary)">{String(value)}</text>;
}
/** A bar's total, past its end. */
function EndTag({ x, y, width, height, value }: Box) {
  if (!value) return null;
  return <text x={num(x) + num(width) + 6} y={num(y) + num(height) / 2} dominantBaseline="central" fontSize={11} fill="var(--color-text-secondary)">{String(value)}</text>;
}

function levelRows(b: Omit<Mark, 'tag'>, m: Metric): TipRow[] {
  return LEVELS.filter((l) => b[l] > 0).map((l) => ({ label: A.levels[l], value: valueOf(m, b[l]), mark: <BoxKey color={COLOR[l]} /> }));
}

/**
 * One bar per level, stacked: a 1 px card-coloured edge parts the segments, the top segment is rounded and carries the
 * total, and everything but the picked item fades.
 */
function stack({ across, size, faded, Tag }: { across: boolean; size: number; faded: (d: Mark) => boolean; Tag: typeof TopTag }) {
  const round: [number, number, number, number] = across ? [0, 4, 4, 0] : [4, 4, 0, 0];
  return LEVELS.map((l) => (
    <Bar key={l} dataKey={l} name={A.levels[l]} stackId="lv" fill={COLOR[l]} stroke={SURFACE} strokeWidth={1} maxBarSize={size} animationDuration={500}
      shape={(p: BarShapeProps) => {
        const d = p.payload as Mark;
        return <Rectangle {...p} radius={d.last === l ? round : 0} fillOpacity={faded(d) ? DIM : 1} />;
      }}>
      <LabelList dataKey={(d: Mark) => (d.last === l ? d.tag : '')} content={Tag} />
    </Bar>
  ));
}

const legend = <Legend items={LEVELS.map((l) => ({ label: A.levels[l], mark: <BoxKey color={COLOR[l]} /> }))} />;

/** A titled card around one part of the page; a `flush` table runs to the card's edges, as on Danh mục. */
function Panel({ title, sub, end, flush, children }: { title: string; sub?: string; end?: ReactNode; flush?: boolean; children: ReactNode }) {
  return (
    <Card padding={0} height="100%">
      <VStack gap={4} paddingBlock={5}>
        <HStack justify="between" vAlign="start" gap={3} wrap="wrap" paddingInline={5}>
          <VStack gap={1}>
            <Heading level={3}>{title}</Heading>
            {sub && <Text type="supporting" color="secondary" textWrap="pretty">{sub}</Text>}
          </VStack>
          {end}
        </HStack>
        {flush ? children : <VStack gap={4} paddingInline={5}>{children}</VStack>}
      </VStack>
    </Card>
  );
}

/** Customers by the week their balance first goes below zero, stacked by level. A click picks the week. */
function WeeksChart({ buckets, metric, week, onPick, isPhone }: { buckets: WeekBucket[]; metric: Metric; week: string | null; onPick: (start: string) => void; isPhone: boolean }) {
  const filled = buckets.filter((b) => b.n > 0);
  const top = Math.max(0, ...buckets.map((b) => marks(b, metric).total));
  // Totals on the columns that hold customers; past six such columns only the tallest one keeps its number.
  const data: (WeekBucket & Mark)[] = buckets.map((b) => {
    const m = marks(b, metric);
    const show = b.n > 0 && (filled.length <= 6 || m.total === top);
    return { ...b, ...m, tag: show ? valueOf(metric, m.total) : '' };
  });
  const y = axisOf(metric, top, isPhone ? 4 : 5);
  const pick = (s: MouseHandlerDataParam) => {
    const b = buckets[Number(s.activeTooltipIndex)];
    if (b && b.n > 0) onPick(b.start);
  };
  const Tip = ({ active, payload }: { active?: boolean; payload?: readonly { payload?: WeekBucket & Mark }[] }) => {
    const b = payload?.[0]?.payload;
    if (!active || !b) return null;
    if (!b.n) return <ChartTip title={fill(C.weekRange, { range: range(b) })} rows={[]} notes={[fill(O.weeks.tipCount, { n: 0 })]} />;
    return (
      <ChartTip
        title={`${fill(C.weekRange, { range: range(b) })} · ${fill(O.weeks.tipCount, { n: b.n })}`}
        rows={[...levelRows(b, metric), { label: O.weeks.tipNeed, value: short(b.need), strong: true }]}
        notes={[...(b.top ? [fill(O.weeks.tipTop, { name: nameOf('industry', b.top.name), n: b.top.n })] : []), O.weeks.tipClick]}
      />
    );
  };
  return (
    <VStack gap={1} role="img" aria-label={O.weeks.aria}>
      <ResponsiveContainer width="100%" height={isPhone ? 220 : 280}>
        <BarChart data={data} margin={{ top: 22, right: 8, bottom: 0, left: 0 }} onClick={pick} barCategoryGap="22%" style={{ cursor: 'pointer' }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="start" tickFormatter={(s: string) => dm(s)} tickLine={false} axisLine={{ stroke: GRID }} tick={AXIS_TICK}
            interval={isPhone ? 1 : 0} minTickGap={4} />
          <YAxis width={metric === 'n' ? 40 : 56} domain={y.domain} ticks={y.ticks} tickFormatter={(v: number) => (metric === 'n' ? String(v) : axisMoney(v))}
            tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <Tooltip content={Tip} cursor={{ fill: 'var(--color-overlay-hover)' }} isAnimationActive={false} />
          {stack({ across: false, size: 44, faded: (d) => !!week && week !== (d as WeekBucket & Mark).start, Tag: TopTag })}
        </BarChart>
      </ResponsiveContainer>
    </VStack>
  );
}

/** Customers per industry by level, the industries with the most calls on top. A click picks the industry. */
function IndustryChart({ buckets, metric, industry, onPick, isPhone }: { buckets: IndustryBucket[]; metric: Metric; industry: string | null; onPick: (name: string) => void; isPhone: boolean }) {
  const data: (IndustryBucket & Mark)[] = buckets.map((b) => {
    const m = marks(b, metric);
    return { ...b, ...m, tag: m.total ? valueOf(metric, m.total) : '' };
  });
  const hi = Math.max(0, ...data.map((d) => d.total));
  const pick = (s: MouseHandlerDataParam) => {
    const b = buckets[Number(s.activeTooltipIndex)];
    if (b) onPick(b.name);
  };
  const Tip = ({ active, payload }: { active?: boolean; payload?: readonly { payload?: IndustryBucket & Mark }[] }) => {
    const b = payload?.[0]?.payload;
    if (!active || !b) return null;
    return (
      <ChartTip
        title={`${nameOf('industry', b.name)} · ${fill(O.weeks.tipCount, { n: b.n })}`}
        rows={[...levelRows(b, metric), { label: O.industries.tipNeed, value: b.need > 0 ? short(b.need) : ui.console.queue.noShort, strong: true }]}
        notes={[O.industries.tipClick]}
      />
    );
  };
  return (
    <VStack gap={1} role="img" aria-label={O.industries.aria}>
      <ResponsiveContainer width="100%" height={data.length * (isPhone ? 40 : 32) + 12}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: metric === 'n' ? 36 : 72, bottom: 0, left: 0 }} onClick={pick} barCategoryGap="26%" style={{ cursor: 'pointer' }}>
          <XAxis type="number" hide domain={[0, hi || 1]} />
          <YAxis type="category" dataKey="name" width={isPhone ? 112 : 176} tickLine={false} axisLine={false} interval={0} tickFormatter={(n: string) => nameOf('industry', n)}
            tick={{ ...AXIS_TICK, fill: 'var(--color-text-primary)' }} />
          {/* The plot is narrower than the card: the card sits over the industry names, by the row it describes. */}
          <Tooltip content={Tip} cursor={{ fill: 'var(--color-overlay-hover)' }} isAnimationActive={false} position={{ x: 0 }} offset={16} />
          {stack({ across: true, size: 16, faded: (d) => !!industry && industry !== (d as IndustryBucket & Mark).name, Tag: EndTag })}
        </BarChart>
      </ResponsiveContainer>
    </VStack>
  );
}

// The reason already says when cash runs short ("Thiếu tiền sau 14 ngày"), so there is no date column: the table
// fits the card from 650 px, edge to edge (Astryx sizes the table by the largest floor per share, so all are 80).
/** A customer as one row of a list: who, the level (and the main reason when asked), the action. */
const CustomerItem = ({ r, why }: { r: Row; why?: boolean }) => (
  <ListItem label={<Who r={r} />} endContent={<Action r={r} />}
    description={<VStack gap={1} hAlign="start"><LevelToken level={r.attention.level} />{why && <Reason r={r} />}</VStack>} />
);

const callColumns = [
  { key: 'who', header: O.cols.who, width: share(2, 80), renderCell: (r: Row) => <Who r={r} /> },
  { key: 'level', header: O.cols.level, width: share(1.5, 80), renderCell: (r: Row) => <LevelToken level={r.attention.level} /> },
  { key: 'reason', header: O.cols.reason, width: share(2.2, 80), renderCell: (r: Row) => <Reason r={r} /> },
  { key: 'need', header: O.cols.need, width: share(0.8, 80), align: 'end' as const, renderCell: (r: Row) => <Text hasTabularNumbers>{r.need > 0 ? short(r.need) : ui.console.queue.noShort}</Text> },
  { key: 'action', header: O.cols.action, width: share(1.6, 80), align: 'end' as const, renderCell: (r: Row) => <Action r={r} /> },
];

export function OverviewScreen() {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const isWide = useMediaQuery(WIDE_QUERY);
  const cols = isPhone ? 1 : isWide ? 3 : 2;
  const { href } = useDemo();
  const load = useApiData('portfolio', {});
  const [f, setF] = useState<Filter>(NO_FILTER);
  const [metric, setMetric] = useState<Metric>('n');
  const all = useMemo(() => load.data?.rows ?? [], [load.data]);
  const assess = useMemo(() => assessOf(all), [all]);
  const industries = useMemo(() => sort('industry', all.map((r) => r.nganh)), [all]);
  const provinces = useMemo(() => sort('province', all.map((r) => r.tinh_thanh)), [all]);

  // Each chart leaves out its own filter, so the picked column or industry stays visible among the others.
  const rows = applyFilter(all, f, assess);
  const weeks = assess ? byWeek(applyFilter(all, { ...f, week: null }, assess), assess) : [];
  const sectors = byIndustry(applyFilter(all, { ...f, industry: null }, assess));
  const t = totals(rows);
  const calls = callFirst(rows, CALLS);
  const pending = waiting(rows).slice(0, WAITING);

  const toggle = (k: keyof Filter) => (v: string) => setF((p) => ({ ...p, [k]: p[k] === v ? null : v }));
  const open = (q: Record<string, string>) => {
    const extra = new URLSearchParams({ ...q, ...(f.industry ? { industry: f.industry } : {}) }).toString();
    navigate(href('/console/queue') + (extra ? `&${extra}` : ''));
  };
  const week = weeks.find((w) => w.start === f.week);
  const chips: { key: keyof Filter; label: string }[] = [
    ...(f.industry ? [{ key: 'industry' as const, label: nameOf('industry', f.industry) }] : []),
    ...(f.province ? [{ key: 'province' as const, label: nameOf('province', f.province) }] : []),
    ...(week ? [{ key: 'week' as const, label: fill(O.weekChip, { range: range(week) }) }] : []),
  ];

  const tiles: { k: Tile; value: string; sub: string; q: Record<string, string> }[] = [
    { k: 'call', value: String(t.levels.call), sub: fill(O.tiles.call[1], { n: load.data?.callDays ?? '' }), q: { level: 'call' } },
    { k: 'watch', value: String(t.levels.watch), sub: fill(O.tiles.watch[1], { n: load.data?.watchDays ?? '' }), q: { level: 'watch' } },
    { k: 'pending', value: String(t.pending), sub: O.tiles.pending[1], q: { status: 'pending' } },
    { k: 'need', value: t.need > 0 ? short(t.need) : '0', sub: fill(O.tiles.need[1], { n: t.short }), q: {} },
  ];

  const metricControl = (
    <SegmentedControl label={O.weeks.metricLabel} value={metric} onChange={(v) => setMetric(v as Metric)} size="sm">
      {(['n', 'need'] as const).map((m) => <SegmentedControlItem key={m} value={m} label={O.weeks.metrics[m]} />)}
    </SegmentedControl>
  );

  return (
    <VStack gap={5}>
      <VStack gap={3} role="group" aria-label={O.filters}>
        <HStack gap={3} wrap="wrap" vAlign="end" justify="between">
          <HStack gap={3} wrap="wrap" vAlign="end">
            <Selector label={O.industry} value={f.industry ?? 'all'} width={isPhone ? '100%' : 220} onChange={(v) => setF((p) => ({ ...p, industry: !v || v === 'all' ? null : v }))}
              options={[{ value: 'all', label: O.allIndustries }, ...industries.map((n) => ({ value: n, label: nameOf('industry', n) }))]} />
            <Selector label={O.province} value={f.province ?? 'all'} width={isPhone ? '100%' : 200} onChange={(v) => setF((p) => ({ ...p, province: !v || v === 'all' ? null : v }))}
              options={[{ value: 'all', label: O.allProvinces }, ...provinces.map((n) => ({ value: n, label: nameOf('province', n) }))]} />
            {metricControl}
          </HStack>
          {assess && <Text type="supporting" color="secondary">{fill(O.asOf, { date: dmy(assess), n: all.length })}</Text>}
        </HStack>
        {chips.length > 0 && (
          <HStack gap={2} wrap="wrap" vAlign="center">
            {chips.map((c) => (
              <Token key={c.key} label={c.label} size="sm" color="blue" onRemove={() => setF((p) => ({ ...p, [c.key]: null }))} />
            ))}
            <Button label={O.clear} size="sm" variant="ghost" onClick={() => setF(NO_FILTER)} />
          </HStack>
        )}
      </VStack>

      {/* Four figures in one row, two by two on a phone: never three and one. */}
      <Grid columns={isPhone ? 2 : 4} gap={3}>
        {tiles.map((x) => (
          <ClickableCard key={x.k} label={O.tileOpen(O.tiles[x.k][0])} padding={4} onClick={() => open(x.q)}>
            <VStack gap={1}>
              <HStack gap={2} vAlign="center">
                <StatusDot variant={DOT[x.k]} label={O.tiles[x.k][0]} />
                <Text type="label" color="secondary">{O.tiles[x.k][0]}</Text>
              </HStack>
              <Text type="display-3" hasTabularNumbers>{x.value}</Text>
              <Text type="supporting" color="secondary" textWrap="pretty">{x.sub}</Text>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>

      <Grid columns={cols} gap={4}>
        <GridSpan columns={isWide ? 2 : 'full'}>
          <Panel title={O.weeks.title} sub={O.weeks.sub} end={legend}>
            {assess ? <WeeksChart buckets={weeks} metric={metric} week={f.week} onPick={toggle('week')} isPhone={isPhone} /> : <EmptyState title={O.calls.empty} isCompact />}
            {t.noShort > 0 && <Text type="supporting" color="secondary">{fill(O.weeks.noShort, { n: t.noShort })}</Text>}
          </Panel>
        </GridSpan>
        <Panel title={O.pending.title} sub={O.pending.sub}>
          {pending.length ? (
            <List hasDividers>
              {pending.map((r) => <CustomerItem key={r.case_id} r={r} />)}
            </List>
          ) : <EmptyState title={O.pending.empty} isCompact />}
        </Panel>
        <Panel title={O.industries.title} sub={O.industries.sub}>
          {sectors.length ? <IndustryChart buckets={sectors} metric={metric} industry={f.industry} onPick={toggle('industry')} isPhone={isPhone} /> : <EmptyState title={O.calls.empty} isCompact />}
        </Panel>
        <GridSpan columns={isWide ? 2 : 'full'}>
          <Panel title={O.calls.title} sub={O.calls.sub} flush={!isPhone}
            end={rows.length > 0 && <Button label={fill(O.calls.all, { n: rows.length })} size="sm" variant="ghost" onClick={() => open({})} />}>
            {isPhone ? (
              calls.length ? <List hasDividers>{calls.map((r) => <CustomerItem key={r.case_id} r={r} why />)}</List> : <EmptyState title={O.calls.empty} isCompact />
            ) : (
              <Table data={calls} columns={callColumns} idKey="case_id" hasHover verticalAlign="middle" density="compact"
                emptyState={load.loading ? undefined : <EmptyState title={O.calls.empty} isCompact />} />
            )}
          </Panel>
        </GridSpan>
      </Grid>
    </VStack>
  );
}
