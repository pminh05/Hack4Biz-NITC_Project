import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { ReactNode } from 'react';

// Pieces every chart shares: the keys that mirror a mark (a short stroke for a line, a swatch for a bar or a fill),
// the legend row, and the hover card. Values lead in the card, labels follow; text stays in text colours, the key
// beside it carries the series colour.

export type Tone = 'error' | 'info' | 'warning' | 'success';

/** A line key: a short stroke of the series colour, dashed for a reference or a scenario. */
export const LineKey = ({ color, dashed }: { color: string; dashed?: boolean }) => (
  <svg width="16" height="8" viewBox="0 0 16 8" aria-hidden style={{ flexShrink: 0 }}>
    <line x1="0" x2="16" y1="4" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '4 3' : undefined} strokeLinecap="round" />
  </svg>
);

/** A swatch for a bar or an area. */
export const BoxKey = ({ color, opacity = 1 }: { color: string; opacity?: number }) => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden style={{ flexShrink: 0 }}>
    <rect width="10" height="10" rx="2" fill={color} fillOpacity={opacity} />
  </svg>
);

export type LegendItem = { label: string; mark: ReactNode };

/** The legend row above a chart: key then name, wrapping on a phone. */
export function Legend({ items }: { items: readonly LegendItem[] }) {
  return (
    <HStack gap={3} wrap="wrap" vAlign="center">
      {items.map((i) => (
        <HStack key={i.label} gap={1.5} vAlign="center">
          {i.mark}
          <Text type="supporting" color="secondary">{i.label}</Text>
        </HStack>
      ))}
    </HStack>
  );
}

export type TipRow = { label: string; value: string; mark?: ReactNode; strong?: boolean; tone?: Tone };

/** The hover card: a title, one row per series at that point, then short notes. */
export function ChartTip({ title, rows, notes = [] }: { title: string; rows: readonly TipRow[]; notes?: readonly string[] }) {
  return (
    <Card padding={3} elevation="med">
      <VStack gap={1.5}>
        <Text type="supporting" weight="semibold">{title}</Text>
        <VStack gap={1}>
          {rows.map((r) => (
            <HStack key={r.label} gap={3} vAlign="center" justify="between">
              <HStack gap={1.5} vAlign="center">
                {r.mark}
                <Text type="supporting" color="secondary">{r.label}</Text>
              </HStack>
              <Text
                type="supporting"
                weight={r.strong ? 'semibold' : 'medium'}
                hasTabularNumbers
                color={r.tone ? 'inherit' : undefined}
                style={r.tone ? { color: `var(--color-text-${r.tone})` } : undefined}
              >
                {r.value}
              </Text>
            </HStack>
          ))}
        </VStack>
        {notes.length > 0 && <Divider />}
        {notes.length > 0 && (
          <VStack gap={0.5}>
            {notes.map((n) => <Text key={n} type="supporting" color="secondary">{n}</Text>)}
          </VStack>
        )}
      </VStack>
    </Card>
  );
}

/** Axis text: small, secondary, tabular so the ticks line up. */
export const AXIS_TICK = { fontSize: 11, fill: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums' } as const;
/** Hairline grid and axis colours. */
export const GRID = 'var(--color-border)';
export const AXIS = 'var(--vona-chart-axis)';
