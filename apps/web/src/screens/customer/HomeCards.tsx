import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Theme } from '@astryxdesign/core/theme';
import { ArrowRight, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { themes } from '../../astryx-themes.ts';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { daysBetween, dm, short } from '../../lib/format.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill, tpl } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { BalanceSpark } from '../../parts/charts/BalanceSpark.tsx';
import { Callout, Ink } from './bits.tsx';
import type { ForecastView } from './useForecast.ts';

const copy = ui.app.home;

/** The dark card: money today, where it bottoms out, a way into Dòng tiền. Scrub the line to read any week. */
export function BalanceCard({ view }: { view: ForecastView }) {
  const { href } = useDemo();
  const [at, setAt] = useState<number | null>(null);
  const b0 = view.num('b0');
  const minB = view.num('minB');
  const neg = view.f.minB < 0;
  const values = [view.f.b0, ...view.f.weeks.map((w) => w.b)];
  const minAt = view.f.minWeek ?? values.indexOf(Math.min(...values));
  const week = at ? view.f.weeks[at - 1] : undefined;
  return (
    <Theme theme={themes.vona} mode="dark">
      <Card padding={5} elevation="med">
        <VStack gap={2}>
          <Text type="supporting" color="secondary" aria-live="polite">
            {week ? fill(ui.chart.weekEnd, { range: `${dm(week.start)}–${dm(week.end)}` }) : at === 0 ? fill(ui.chart.today, { date: dm(view.assess) }) : copy.balance}
          </Text>
          {week ? (
            <Ink tone={week.b < 0 ? 'error' : undefined}>
              <Text type="display-2" color={week.b < 0 ? 'inherit' : undefined}>{short(week.b)}</Text>
            </Ink>
          ) : (
            b0 && (
              <Text type="display-2">
                <Num value={b0} label={copy.balance} />
              </Text>
            )
          )}
          <BalanceSpark values={values} minAt={minAt} onScrub={setAt} />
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
  const buffer = num('buffer') && <Num value={num('buffer')!} label={ui.app.cash.tiles.buffer[0]} />;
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
    body = tpl(lead + copy.deficitText, { H, low, range, need: num('need') && <Num value={num('need')!} label={ui.app.cash.tiles.need[0]} /> });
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
