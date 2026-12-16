import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Theme } from '@astryxdesign/core/theme';
import { ArrowRight, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { themes } from '../../astryx-themes.ts';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { daysBetween, dm } from '../../lib/format.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill, tpl } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { Callout, Ink } from './bits.tsx';
import type { ForecastView } from './useForecast.ts';

const copy = vi.app.home;
const W = 300;
const H = 64;

/** Today's balance then 26 weekly balances, stretched to the card; the dashed line is zero. */
function Spark({ view }: { view: ForecastView }) {
  const vals = [view.f.b0, ...view.f.weeks.map((w) => w.b)];
  const lo = Math.min(0, view.f.minB);
  const hi = Math.max(...vals);
  const y = (v: number) => (4 + ((hi - v) * (H - 8)) / (hi - lo || 1)).toFixed(1);
  const x = (i: number) => ((i * W) / (vals.length - 1)).toFixed(1);
  const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} aria-hidden>
      <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--color-border-control)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
      <path d={line} fill="none" stroke="var(--color-text-primary)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** The dark card: money today, where it bottoms out, a way into Dòng tiền. */
export function BalanceCard({ view }: { view: ForecastView }) {
  const { href } = useDemo();
  const b0 = view.num('b0');
  const minB = view.num('minB');
  const neg = view.f.minB < 0;
  return (
    <Theme theme={themes.vona} mode="dark">
      <Card padding={5} elevation="med">
        <VStack gap={2}>
          <Text type="supporting" color="secondary">{copy.balance}</Text>
          {b0 && (
            <Text type="display-2" hasTabularNumbers>
              <Num value={b0} label={copy.balance} />
            </Text>
          )}
          <Spark view={view} />
          <HStack justify="between" gap={3} wrap="wrap">
            <HStack gap={1} vAlign="center">
              <Text type="supporting" color="secondary">{neg ? copy.lowNeg : copy.lowPos}</Text>
              {minB && (
                <Ink tone={neg ? 'error' : undefined}>
                  <Text type="supporting" weight="semibold" color="inherit" hasTabularNumbers>
                    <Num value={minB} label={neg ? copy.lowNeg : copy.lowPos} />
                  </Text>
                </Ink>
              )}
            </HStack>
            <Text type="supporting" color="secondary">{fill(copy.lowWhen, { range: view.plain.wkRange(view.f.minWeek) })}</Text>
          </HStack>
          <HStack>
            <Link href={href('/app/cash')} color="primary" hasUnderline weight="medium">
              <HStack as="span" gap={1} vAlign="center">
                {copy.seeCash}
                <Icon icon={ArrowRight} size="sm" />
              </HStack>
            </Link>
          </HStack>
        </VStack>
      </Card>
    </Theme>
  );
}

/** "Có thể thiếu tiền từ tuần 24/12": when, how low, how much to prepare [ASM §2-Q1]. */
export function AlertCard({ view }: { view: ForecastView }) {
  const { href } = useDemo();
  const { H } = usePersona();
  const { f, plain, num } = view;
  const low = num('minB') && <Num value={num('minB')!} label={copy.lowNeg} />;
  const buffer = num('buffer') && <Num value={num('buffer')!} label={vi.app.cash.tiles.buffer[0]} />;
  const range = plain.wkRange(f.minWeek);
  let tone: 'error' | 'info' | 'success' = 'success';
  let title: string = copy.okTitle;
  let body = tpl(copy.okText, { buffer });
  if (f.status === 'deficit') {
    const first = view.wk(f.firstNeg);
    const days = first ? daysBetween(view.assess, first.start) : 0;
    tone = 'error';
    title = fill(copy.deficitTitle, { date: dm(first?.start) });
    const lead = days > 0 ? fill(copy.daysLeft, { n: days }) : copy.thisWeek;
    body = tpl(lead + copy.deficitText, { H, low, range, need: num('need') && <Num value={num('need')!} label={vi.app.cash.tiles.need[0]} /> });
  } else if (f.status === 'thin') {
    tone = 'info';
    title = copy.thinTitle;
    body = tpl(copy.thinText, { n: f.thinWeeks.length, buffer, low, range });
  }
  const icon = tone === 'error' ? TriangleAlert : tone === 'info' ? Info : CircleCheck;
  return (
    <Callout tone={tone} icon={<Icon icon={icon} size="md" />}>
      <Text weight="semibold" color="inherit">{title}</Text>
      <Text textWrap="pretty">{body}</Text>
      <HStack>
        <Link href={href('/app/cash')} color="primary" hasUnderline weight="medium">
          <HStack as="span" gap={1} vAlign="center">
            {copy.why}
            <Icon icon={ArrowRight} size="sm" />
          </HStack>
        </Link>
      </HStack>
    </Callout>
  );
}
