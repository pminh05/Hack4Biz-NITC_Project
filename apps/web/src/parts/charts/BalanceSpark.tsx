import { useId } from 'react';
import { Area, AreaChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type MouseHandlerDataParam } from 'recharts';
import { zeroAt } from './cashModel.ts';

// The balance card's sparkline: today, then 26 week-ends. Scrubbing it reports the point under the finger or the
// pointer, so the card can show that week's balance in its headline (onScrub(null) when the pointer leaves).
// Red below zero, the lowest point ringed, zero as a hairline; no axis, the card says the figures.

export function BalanceSpark({ values, minAt, onScrub, height = 72 }: {
  /** Today's balance first, then each week's closing balance. */
  values: readonly number[];
  /** Index of the lowest point in `values`. */
  minAt: number;
  onScrub: (i: number | null) => void;
  height?: number;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const data = values.map((v, i) => ({ i, v }));
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const line = zeroAt(lo, hi);
  const area = zeroAt(Math.min(lo, 0), Math.max(hi, 0));
  const move = (s: MouseHandlerDataParam) => {
    const i = Number(s.activeTooltipIndex);
    onScrub(Number.isInteger(i) && i >= 0 ? i : null);
  };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 6, left: 6 }} onMouseMove={move} onMouseLeave={() => onScrub(null)}
        onTouchMove={move} onTouchEnd={() => onScrub(null)}>
        <defs>
          <linearGradient id={`${id}-a`} x1="0" y1="0" x2="0" y2="1">
            <stop offset={0} stopColor="var(--color-text-primary)" stopOpacity={0.1} />
            <stop offset={area} stopColor="var(--color-text-primary)" stopOpacity={0.1} />
            <stop offset={area} stopColor="var(--color-error)" stopOpacity={0.28} />
            <stop offset={1} stopColor="var(--color-error)" stopOpacity={0.28} />
          </linearGradient>
          <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0" y2="1">
            <stop offset={0} stopColor="var(--color-text-primary)" />
            <stop offset={line} stopColor="var(--color-text-primary)" />
            <stop offset={line} stopColor="var(--color-error)" />
            <stop offset={1} stopColor="var(--color-error)" />
          </linearGradient>
        </defs>
        <XAxis dataKey="i" hide />
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <ReferenceLine y={0} stroke="var(--color-text-secondary)" strokeOpacity={0.5} ifOverflow="extendDomain" />
        <Tooltip content={() => null} cursor={{ stroke: 'var(--color-text-secondary)', strokeWidth: 1 }} isAnimationActive={false} />
        <Area type="linear" dataKey="v" baseValue={0} stroke={`url(#${id}-l)`} strokeWidth={2} fill={`url(#${id}-a)`} dot={false}
          activeDot={{ r: 4, fill: 'var(--color-text-primary)', stroke: 'var(--color-background-card)', strokeWidth: 2 }} animationDuration={600} />
        <ReferenceDot x={minAt} y={values[minAt]} r={4} fill="var(--color-background-card)" stroke="var(--color-error)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
