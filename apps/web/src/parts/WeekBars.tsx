import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

export type WeekBar = { label: string; value: number; display?: string };

const STEP = 16;
const BAR = 11;
const H = 120;

/**
 * Weekly bars in plain SVG: above the axis in the neutral inflow colour, below it in
 * terracotta, an optional dashed line (the buffer). Colours come from the Vona theme.
 */
export function WeekBars({ bars, line, title }: { bars: readonly WeekBar[]; line?: number; title: string }) {
  const top = Math.max(0, line ?? 0, ...bars.map((b) => b.value));
  const bottom = Math.max(0, ...bars.map((b) => -b.value));
  const scale = H / (top + bottom || 1);
  const zero = top * scale;
  const y = (v: number) => zero - v * scale;
  const width = bars.length * STEP;
  const ends = [bars[0], bars[bars.length - 1]];
  return (
    <VStack gap={1}>
      <svg role="img" aria-label={title} viewBox={`0 -4 ${width} ${H + 8}`} width="100%">
        {bars.map((b, i) => (
          <rect
            key={b.label}
            x={i * STEP + (STEP - BAR) / 2}
            y={Math.min(zero, y(b.value))}
            width={BAR}
            height={Math.max(1, Math.abs(b.value) * scale)}
            rx="2"
            fill={b.value < 0 ? 'var(--vona-chart-outflow)' : 'var(--vona-chart-inflow)'}
          >
            <title>{`${b.label}: ${b.display ?? b.value}`}</title>
          </rect>
        ))}
        <line x1="0" x2={width} y1={zero} y2={zero} stroke="var(--vona-chart-axis)" strokeWidth="1" />
        {line !== undefined && (
          <line x1="0" x2={width} y1={y(line)} y2={y(line)} stroke="var(--vona-chart-forecast)" strokeWidth="1.5" strokeDasharray="4 4" />
        )}
      </svg>
      <HStack justify="between">
        {ends.map((b, i) => b && (
          <Text key={i} type="supporting" color="secondary">{b.label}</Text>
        ))}
      </HStack>
    </VStack>
  );
}
