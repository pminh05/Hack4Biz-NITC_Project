import type { TracedNumber } from '@biz/contracts';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useId, useMemo, useState, type ReactNode } from 'react';
import {
  Area, Bar, BarChart, CartesianGrid, ComposedChart, LabelList, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
  type MouseHandlerDataParam,
} from 'recharts';
import { ui } from '../../copy/index.ts';
import { dm, short } from '../../lib/format.ts';
import { fill } from '../../lib/tpl.tsx';
import { Num } from '../Num.tsx';
import { AXIS, AXIS_TICK, BoxKey, ChartTip, GRID, Legend, LineKey, type TipRow, type Tone } from './ChartTip.tsx';
import { axisMoney, cashRows, niceScale, signed, weekTicks, zeroAt, type CashRow, type CashWeek } from './cashModel.ts';

// The 26-week cash chart of Dòng tiền and of the RM review [ASM §6.2-Forecast]. Two panels on one time axis, synced:
// the end-of-week balance on top (red below zero, the buffer dashed apart from it, the lowest week and the big
// payment named), money in and out below, so the drop has its cause in view. Hover shows a week, a click keeps it in
// the readout; the same weeks are a table one toggle away. One y-axis per panel, never two on one.

const C = ui.chart;
const RANGES = [8, 13, 26] as const;
const MARGIN = { top: 24, right: 16, bottom: 0, left: 4 };
const Y_WIDTH = 64;
const INK = 'var(--color-text-primary)';
const RED = 'var(--color-error)';
const BUFFER = 'var(--color-text-info)';
const LATE = 'var(--vona-chart-forecast)';
const IN = 'var(--vona-chart-inflow)';
const OUT = 'var(--vona-chart-outflow)';

export type CashFlowChartProps = {
  weeks: readonly CashWeek[];
  /** Today's balance: the first week opens on it. */
  b0: number;
  buffer: number;
  minWeek: number | null;
  /** Date of the big payment the advice is timed against, '' when none. */
  critical?: string;
  /** RM only: the balance if customers pay late. */
  late?: readonly { k: number; b: number }[] | null;
  isPhone: boolean;
  /** The chart's summary for a screen reader. */
  label: string;
  /** A week's closing balance with its source, opened by "Con số này từ đâu?". */
  traceOf?: (row: CashRow) => TracedNumber;
};

const rangeOf = (r: CashRow) => `${dm(r.start)}–${dm(r.end)}`;
const toneOf = (b: number, buffer: number): Tone | undefined => (b < 0 ? 'error' : b < buffer ? 'info' : undefined);

/** Short notes for a week: the big payment or receipt, the lowest week, how far below the line it ends (`hasGap`). */
function notesOf(r: CashRow, p: CashFlowChartProps, hasGap = true): string[] {
  const notes: string[] = [];
  if (r.crit && p.critical) notes.push(fill(C.bigOut, { date: dm(p.critical) }));
  else if (r.bigOut) notes.push(C.tagBigOut);
  if (r.bigIn) notes.push(C.tagBigIn);
  if (r.k === p.minWeek) notes.push(C.tagLowest);
  if (!hasGap) return notes;
  if (r.b < 0) notes.push(fill(C.gapShort, { n: short(-r.b) }));
  else if (r.b < p.buffer) notes.push(fill(C.gapBuffer, { n: short(p.buffer - r.b) }));
  return notes;
}

function tipRows(r: CashRow, buffer: number): TipRow[] {
  const rows: TipRow[] = [
    { label: C.open, value: short(r.open) },
    { label: C.inflow, value: signed(r.thu, short), mark: <BoxKey color={IN} /> },
    { label: C.outflow, value: signed(-r.chi, short), mark: <BoxKey color={OUT} /> },
    { label: C.close, value: short(r.b), mark: <LineKey color={INK} />, strong: true, tone: toneOf(r.b, buffer) },
  ];
  if (r.late !== undefined) rows.push({ label: C.late, value: short(r.late), mark: <LineKey color={LATE} dashed />, tone: toneOf(r.late, buffer) });
  return rows;
}

/** A figure in the readout: a small label over the value. */
function Fig({ label, children, tone }: { label: string; children: ReactNode; tone?: Tone }) {
  return (
    <VStack gap={0}>
      <Text type="supporting" color="secondary">{label}</Text>
      <Text weight="semibold" hasTabularNumbers color={tone ? 'inherit' : undefined} style={tone ? { color: `var(--color-text-${tone})` } : undefined}>
        {children}
      </Text>
    </VStack>
  );
}

/** The week in focus: step through weeks with the arrows, or click one on the chart. */
function Readout({ r, at, count, onStep, p }: { r: CashRow; at: number; count: number; onStep: (d: number) => void; p: CashFlowChartProps }) {
  const tags = notesOf(r, p, false);
  const end = p.traceOf ? <Num value={p.traceOf(r)} label={fill(C.weekEnd, { range: rangeOf(r) })} /> : short(r.b);
  return (
    <HStack justify="between" vAlign="center" gap={3} wrap="wrap" paddingBlock={3} paddingInline={3}
      style={{ background: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)' }}>
      <HStack gap={1} vAlign="center">
        <IconButton label={C.prev} icon={<Icon icon={ChevronLeft} />} size="sm" variant="ghost" isDisabled={at <= 0} onClick={() => onStep(-1)} />
        <VStack gap={0}>
          <Text type="supporting" color="secondary">{C.pinned}</Text>
          <Text weight="semibold" hasTabularNumbers>{fill(C.weekRange, { range: rangeOf(r) })}</Text>
        </VStack>
        <IconButton label={C.next} icon={<Icon icon={ChevronRight} />} size="sm" variant="ghost" isDisabled={at >= count - 1} onClick={() => onStep(1)} />
      </HStack>
      <HStack gap={5} wrap="wrap" vAlign="center">
        <Fig label={C.open}>{short(r.open)}</Fig>
        <Fig label={C.inflow}>{signed(r.thu, short)}</Fig>
        <Fig label={C.outflow}>{signed(-r.chi, short)}</Fig>
        <Fig label={C.close} tone={toneOf(r.b, p.buffer)}>{end}</Fig>
        {r.late !== undefined && <Fig label={C.late} tone={toneOf(r.late, p.buffer)}>{short(r.late)}</Fig>}
        {tags.length > 0 && (
          <HStack gap={1} wrap="wrap">
            {tags.map((t) => <Token key={t} label={t} size="sm" color={t === C.tagLowest ? 'red' : 'gray'} />)}
          </HStack>
        )}
      </HStack>
    </HStack>
  );
}

type Box = { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown };
const num = (v: number | string | undefined) => Number(v ?? 0);

/** A big week's label, one line, past the end of its bar: above money in (up), below money out. */
const barEnd = (up: boolean) =>
  function BarEnd({ x, y, width, height, value }: Box) {
    if (!value) return null;
    const [bx, by, bw, bh] = [num(x), num(y), num(width), num(height)];
    return (
      <text x={bx + bw / 2} y={up ? Math.min(by, by + bh) - 6 : Math.max(by, by + bh) + 13} textAnchor="middle" fontSize={11} fill="var(--color-text-secondary)">
        {String(value)}
      </text>
    );
  };
const InEnd = barEnd(true);
const OutEnd = barEnd(false);

/** The lowest week's name under its dot, anchored away from the nearer edge so it never runs past the plot. */
function DotLabel({ viewBox, text, at }: { viewBox?: { x?: number; y?: number; width?: number; height?: number }; text: string; at: number }) {
  const v = viewBox ?? {};
  const cx = (v.x ?? 0) + (v.width ?? 0) / 2;
  const anchor = at < 0.25 ? 'start' : at > 0.75 ? 'end' : 'middle';
  const x = anchor === 'start' ? cx - 6 : anchor === 'end' ? cx + 6 : cx;
  return (
    <text x={x} y={(v.y ?? 0) + (v.height ?? 0) + 16} textAnchor={anchor} fontSize={12} fontWeight={600} fill="var(--color-text-error)">
      {text}
    </text>
  );
}

/** The buffer's name and amount, at the right end, just above its dashed line. */
function BufferLabel({ viewBox, text }: { viewBox?: { x?: number; y?: number; width?: number }; text: string }) {
  const v = viewBox ?? {};
  return (
    <text x={(v.x ?? 0) + (v.width ?? 0) - 4} y={(v.y ?? 0) - 6} textAnchor="end" fontSize={11} fill="var(--color-text-info)">
      {text}
    </text>
  );
}

/** Tooltip content for the balance panel; the movement panel only shows its cursor. */
function weekTip(p: CashFlowChartProps) {
  return function WeekTip({ active, payload }: { active?: boolean; payload?: readonly { payload?: CashRow }[] }) {
    const r = payload?.[0]?.payload;
    if (!active || !r) return null;
    return <ChartTip title={fill(C.weekRange, { range: rangeOf(r) })} rows={tipRows(r, p.buffer)} notes={notesOf(r, p)} />;
  };
}

function WeeksTable({ rows, p }: { rows: readonly CashRow[]; p: CashFlowChartProps }) {
  const money = (text: string, tone?: Tone) => (
    <Text hasTabularNumbers color={tone ? 'inherit' : undefined} style={tone ? { color: `var(--color-text-${tone})` } : undefined}>{text}</Text>
  );
  const columns = [
    { key: 'k', header: C.weekCol, renderCell: (r: CashRow) => <Text hasTabularNumbers>{rangeOf(r)}</Text> },
    { key: 'thu', header: C.inflow, align: 'end' as const, renderCell: (r: CashRow) => money(signed(r.thu, short)) },
    { key: 'chi', header: C.outflow, align: 'end' as const, renderCell: (r: CashRow) => money(signed(-r.chi, short)) },
    { key: 'b', header: C.close, align: 'end' as const, renderCell: (r: CashRow) => money(short(r.b), toneOf(r.b, p.buffer)) },
    ...(p.late
      ? [{ key: 'late', header: C.late, align: 'end' as const, renderCell: (r: CashRow) => (r.late === undefined ? null : money(short(r.late), toneOf(r.late, p.buffer))) }]
      : []),
  ];
  return <Table data={[...rows]} columns={columns} idKey="k" density="compact" hasHover />;
}

export function CashFlowChart(p: CashFlowChartProps) {
  const { isPhone, buffer } = p;
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const sync = `cash-${id}`;
  const all = useMemo(() => cashRows(p.weeks, p.b0, p.critical, p.late), [p.weeks, p.b0, p.critical, p.late]);
  const [range, setRange] = useState<number>(26);
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [pin, setPin] = useState<number>(p.minWeek ?? 1);
  const rows = all.slice(0, range);
  const bars = rows.map((r) => ({ ...r, inTag: r.bigIn ? fill(C.bigInWeek, { n: short(r.thu) }) : '', outTag: r.bigOut ? fill(C.bigOutWeek, { n: short(r.chi) }) : '' }));
  if (!rows.length) return null;

  const at = Math.max(0, rows.findIndex((r) => r.k === pin) === -1 ? rows.length - 1 : rows.findIndex((r) => r.k === pin));
  const pinned = rows[at]!;
  const pick = (s: MouseHandlerDataParam) => {
    const r = rows[Number(s.activeTooltipIndex)];
    if (r) setPin(r.k);
  };
  const step = (d: number) => setPin(rows[Math.min(rows.length - 1, Math.max(0, at + d))]!.k);

  // Gradients turn the balance red where it is below zero: the line spans its own range, the area reaches zero.
  const bs = rows.map((r) => r.b);
  const lo = Math.min(...bs);
  const hi = Math.max(...bs);
  const lates = rows.flatMap((r) => (r.late === undefined ? [] : [r.late]));
  const y = niceScale(Math.min(lo, 0, buffer, ...lates), Math.max(hi, 0, buffer, ...lates), isPhone ? 5 : 6);
  const lineZero = zeroAt(lo, hi);
  const areaZero = zeroAt(Math.min(lo, 0), Math.max(hi, 0));
  const minRow = rows.find((r) => r.k === p.minWeek);
  const critRow = rows.find((r) => r.crit);
  const { ticks, label: tickLabel } = weekTicks(rows);
  const hasLate = rows.some((r) => r.late !== undefined);

  const legend = [
    { label: C.balance, mark: <LineKey color={INK} /> },
    { label: C.line, mark: <LineKey color={BUFFER} dashed /> },
    ...(lo < 0 ? [{ label: C.short, mark: <BoxKey color={RED} opacity={0.22} /> }] : []),
    ...(hasLate ? [{ label: C.late, mark: <LineKey color={LATE} dashed /> }] : []),
  ];

  return (
    <VStack gap={3}>
      <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
        <Legend items={legend} />
        <HStack gap={2} wrap="wrap">
          <SegmentedControl label={C.rangeLabel} value={String(range)} onChange={(v) => setRange(Number(v))} size="sm">
            {RANGES.map((n) => <SegmentedControlItem key={n} value={String(n)} label={C.ranges[n]!} />)}
          </SegmentedControl>
          <SegmentedControl label={C.viewLabel} value={view} onChange={(v) => setView(v as 'chart' | 'table')} size="sm">
            <SegmentedControlItem value="chart" label={C.views.chart} />
            <SegmentedControlItem value="table" label={C.views.table} />
          </SegmentedControl>
        </HStack>
      </HStack>

      <Readout r={pinned} at={at} count={rows.length} onStep={step} p={p} />

      {view === 'table' ? (
        <WeeksTable rows={rows} p={p} />
      ) : (
        <VStack gap={1} role="img" aria-label={p.label}>
          <ResponsiveContainer width="100%" height={isPhone ? 210 : 260}>
            <ComposedChart data={rows} syncId={sync} margin={MARGIN} onClick={pick} style={{ cursor: 'pointer' }}>
              <defs>
                <linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset={0} stopColor={INK} stopOpacity={0.06} />
                  <stop offset={areaZero} stopColor={INK} stopOpacity={0.06} />
                  <stop offset={areaZero} stopColor={RED} stopOpacity={0.18} />
                  <stop offset={1} stopColor={RED} stopOpacity={0.18} />
                </linearGradient>
                <linearGradient id={`${id}-line`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset={0} stopColor={INK} />
                  <stop offset={lineZero} stopColor={INK} />
                  <stop offset={lineZero} stopColor={RED} />
                  <stop offset={1} stopColor={RED} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="k" ticks={ticks} tickFormatter={tickLabel} interval={0} tickLine={false} axisLine={false} tick={AXIS_TICK} height={22} />
              <YAxis width={Y_WIDTH} domain={y.domain} ticks={y.ticks} tickFormatter={axisMoney} tickLine={false} axisLine={false} tick={AXIS_TICK} />
              <ReferenceLine y={0} stroke={AXIS} />
              <ReferenceLine
                y={buffer}
                stroke={BUFFER}
                strokeWidth={1.5}
                strokeDasharray="6 4"
                label={<BufferLabel text={fill(C.lineEnd, { n: short(buffer) })} />}
              />
              {critRow && p.critical && (
                <ReferenceLine
                  x={critRow.k}
                  stroke="var(--color-text-warning)"
                  strokeDasharray="2 3"
                  label={{ value: fill(C.bigOut, { date: dm(p.critical) }), position: 'top', fontSize: 11, fill: 'var(--color-text-warning)' }}
                />
              )}
              <ReferenceLine x={pinned.k} stroke={INK} strokeOpacity={0.28} strokeWidth={1} />
              <Area
                type="linear"
                dataKey="b"
                name={C.balance}
                baseValue={0}
                stroke={`url(#${id}-line)`}
                strokeWidth={2}
                strokeLinejoin="round"
                fill={`url(#${id}-area)`}
                dot={false}
                activeDot={{ r: 5, fill: INK, stroke: 'var(--color-background-card)', strokeWidth: 2 }}
                animationDuration={500}
              />
              {hasLate && (
                <Line type="linear" dataKey="late" name={C.late} stroke={LATE} strokeWidth={2} strokeDasharray="5 4" dot={false}
                  activeDot={{ r: 4, fill: LATE, stroke: 'var(--color-background-card)', strokeWidth: 2 }} animationDuration={500} />
              )}
              {minRow && (
                <ReferenceDot
                  x={minRow.k}
                  y={minRow.b}
                  r={5}
                  fill="var(--color-background-card)"
                  stroke={RED}
                  strokeWidth={2.25}
                  label={<DotLabel text={fill(C.lowest, { low: short(minRow.b) })} at={rows.indexOf(minRow) / Math.max(1, rows.length - 1)} />}
                />
              )}
              <Tooltip content={weekTip(p)} cursor={{ stroke: AXIS, strokeWidth: 1 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>

          <HStack gap={3} wrap="wrap" vAlign="center" paddingInlineStart={2}>
            <Text type="supporting" weight="medium">{C.movement}</Text>
            <Legend items={[{ label: C.inflow, mark: <BoxKey color={IN} /> }, { label: C.outflow, mark: <BoxKey color={OUT} /> }]} />
          </HStack>
          <ResponsiveContainer width="100%" height={isPhone ? 120 : 140}>
            <BarChart data={bars} syncId={sync} stackOffset="sign" margin={{ ...MARGIN, top: 18, bottom: 18 }} onClick={pick} barCategoryGap="28%" style={{ cursor: 'pointer' }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="k" hide />
              <YAxis width={Y_WIDTH} tickFormatter={axisMoney} tickLine={false} axisLine={false} tick={AXIS_TICK} tickCount={3} />
              <ReferenceLine y={0} stroke={AXIS} />
              <Tooltip content={() => null} cursor={{ fill: 'var(--color-overlay-hover)' }} isAnimationActive={false} />
              <Bar dataKey="thu" name={C.inflow} stackId="flow" fill={IN} radius={[3, 3, 0, 0]} maxBarSize={18} animationDuration={500}>
                <LabelList dataKey="inTag" content={InEnd} />
              </Bar>
              <Bar dataKey="out" name={C.outflow} stackId="flow" fill={OUT} radius={[0, 0, 3, 3]} maxBarSize={18} animationDuration={500}>
                <LabelList dataKey="outTag" content={OutEnd} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <HStack justify="between" paddingInlineStart={2}>
            <Text type="supporting" color="secondary">{C.hint}</Text>
          </HStack>
        </VStack>
      )}
    </VStack>
  );
}
