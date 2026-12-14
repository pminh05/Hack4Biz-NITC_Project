import { vi } from '../../copy/vi.ts';
import { dm, short } from '../../lib/format.ts';
import { fill } from '../../lib/tpl.tsx';
import type { ForecastView } from './useForecast.ts';

// The 26-week balance chart of the prototype (mkChart in main_logic.js): today's balance then
// 26 week-end balances, the part below zero shaded, the buffer dashed apart from it, the big
// payment and the lowest week marked. Colours are Vona tokens [ASM §6.2-Forecast].

const f1 = (n: number) => n.toFixed(1);
const M = { l: 8, r: 8, t: 18, b: 30 };

export function CashChart({ view, isPhone }: { view: ForecastView; isPhone: boolean }) {
  const { f, plain, wk } = view;
  const [W, H] = isPhone ? [342, 210] : [1000, 300];
  const ticks = isPhone ? [1, 9, 17, 25] : [1, 5, 9, 13, 17, 21, 25];
  const vals = [f.b0, ...f.weeks.map((w) => w.b)];
  const pad = (Math.max(...vals, f.buffer) - Math.min(0, f.minB)) * 0.12 || 1;
  const lo = Math.min(0, f.minB) - pad;
  const hi = Math.max(...vals, f.buffer) + pad;
  const X = (i: number) => M.l + (i * (W - M.l - M.r)) / 26;
  const Y = (v: number) => M.t + ((hi - v) * (H - M.t - M.b)) / (hi - lo);
  /** The area between the line and zero, clipped to one side, split where the line crosses zero. */
  const area = (clip: (v: number) => number) => {
    let d = `M${f1(X(0))} ${f1(Y(0))}`;
    vals.forEach((v, i) => {
      const prev = vals[i - 1];
      if (prev !== undefined && prev < 0 !== v < 0) d += ` L${f1(X(i - 1 + prev / (prev - v)))} ${f1(Y(0))}`;
      d += ` L${f1(X(i))} ${f1(Y(clip(v)))}`;
    });
    return `${d} L${f1(X(26))} ${f1(Y(0))} Z`;
  };
  const line = vals.map((v, i) => `${i ? 'L' : 'M'}${f1(X(i))} ${f1(Y(v))}`).join(' ');
  const minX = X(f.minWeek || 0);
  const right = minX > W * 0.6;
  const critIdx = f.critical ? f.weeks.findIndex((w) => w.start <= f.critical! && f.critical! <= w.end) : -1;
  const critX = X(critIdx + 1);
  const label = { fontSize: 11, fill: 'var(--color-text-secondary)' };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label={fill(vi.app.cash.chartAria, { low: short(f.minB), range: plain.wkRange(f.minWeek), buffer: short(f.buffer) })}
    >
      <path d={area((v) => Math.max(0, v))} fill="var(--color-background-muted)" />
      <path d={area((v) => Math.min(0, v))} fill="var(--vona-chart-outflow)" fillOpacity={0.38} />
      <line x1={M.l} x2={W - M.r} y1={f1(Y(f.buffer))} y2={f1(Y(f.buffer))} stroke="var(--color-text-info)" strokeWidth={1.5} strokeDasharray="5 4" />
      <line x1={M.l} x2={W - M.r} y1={f1(Y(0))} y2={f1(Y(0))} stroke="var(--color-border-control)" strokeWidth={1} />
      <text x={W - M.r - 2} y={f1(Y(0) + 14)} textAnchor="end" {...label}>0</text>
      {critIdx >= 0 && (
        <g fill="var(--color-text-warning)">
          <line x1={f1(critX)} x2={f1(critX)} y1={12} y2={H - M.b} stroke="var(--color-text-warning)" strokeWidth={1} strokeDasharray="2 3" />
          <text x={f1(critX + 5)} y={12} fontSize={11}>{fill(vi.app.cash.critLabel, { date: dm(f.critical) })}</text>
        </g>
      )}
      <path d={line} fill="none" stroke="var(--color-text-primary)" strokeWidth={2.25} strokeLinejoin="round" />
      <circle cx={f1(minX)} cy={f1(Y(f.minB))} r={5} fill="var(--color-background-popover)" stroke="var(--color-text-error)" strokeWidth={2.25} />
      <text
        x={f1(right ? minX - 9 : minX + 9)}
        y={f1(Math.min(H - M.b - 6, Y(f.minB) + (f.minB < 0 ? 18 : -10)))}
        textAnchor={right ? 'end' : 'start'}
        fontSize={12}
        fontWeight={600}
        fill="var(--color-text-error)"
      >
        {fill(vi.app.cash.minLabel, { low: short(f.minB) })}
      </text>
      {ticks.map((k) => (
        <text key={k} x={f1(X(k))} y={H - 10} textAnchor="middle" {...label}>
          {dm(wk(k)?.start)}
        </text>
      ))}
    </svg>
  );
}
