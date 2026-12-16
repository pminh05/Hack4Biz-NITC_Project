import type { TracedNumber } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Grid, GridSpan } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { vi } from '../../copy/vi.ts';
import { dm, dmy, short } from '../../lib/format.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePhoneApp } from '../../lib/persona.ts';
import { fill, tpl } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { Num } from '../../parts/Num.tsx';
import { Callout, Figure, Ink, type Tone } from './bits.tsx';
import { CashChart } from './CashChart.tsx';
import { LoadError, Loading, Locked } from './States.tsx';
import { useForecast, type ForecastView } from './useForecast.ts';
import { WeekList } from './WeekList.tsx';

const copy = vi.app.cash;

/** The days of operating cost the buffer covers, from the server with its source [ASM §6.4-P5]. */
const daysOf = (view: ForecastView) => view.bufferDays && <Num value={view.bufferDays} label={copy.bufferDays} />;

/** Four figures: money now, the lowest week, the buffer, what to prepare. */
function Tiles({ view, isPhone }: { view: ForecastView; isPhone: boolean }) {
  const { f, num, plain } = view;
  const none: TracedNumber = {
    value: 0,
    display: copy.noNeed,
    source: { table: 'weekly_cashflow_forecast', column: 'so_du_cuoi_tuan', rows: copy.noNeedSub },
    formula: copy.noNeedTrace,
  };
  const days = daysOf(view);
  const tiles: { k: keyof typeof copy.tiles; value: TracedNumber | null; sub?: ReactNode; tone?: Tone }[] = [
    { k: 'now', value: num('b0'), sub: fill(copy.tiles.now[1], { date: dm(view.assess) }) },
    { k: 'low', value: num('minB'), sub: fill(copy.tiles.low[1], { range: plain.wkRange(f.minWeek) }), tone: f.minB < 0 ? 'error' : undefined },
    { k: 'buffer', value: num('buffer'), sub: days ? tpl(copy.tiles.buffer[1], { n: days }) : undefined, tone: 'info' },
    { k: 'need', value: f.need > 0 ? num('need') : none, sub: f.need > 0 ? copy.tiles.need[1] : copy.noNeedSub },
  ];
  return (
    <Grid columns={isPhone ? 2 : 4} gap={3}>
      {tiles.map((t) => t.value && (
        <Card key={t.k} padding={4}>
          <Figure label={copy.tiles[t.k][0]} value={t.value} sub={t.sub} tone={t.tone} />
        </Card>
      ))}
    </Grid>
  );
}

/** Legend swatches drawn like the chart's marks. */
function Legend() {
  const marks = [
    <line key="l" x1="0" x2="16" y1="6" y2="6" stroke="var(--color-text-primary)" strokeWidth="2" />,
    <line key="b" x1="0" x2="16" y1="6" y2="6" stroke="var(--color-text-info)" strokeWidth="2" strokeDasharray="4 3" />,
    <rect key="n" x="2" y="0" width="12" height="12" rx="3" fill="var(--vona-chart-outflow)" fillOpacity={0.38} />,
  ];
  return (
    <HStack gap={3} wrap="wrap" aria-hidden>
      {copy.legend.map((t, i) => (
        <HStack key={t} gap={1.5} vAlign="center">
          <svg viewBox="0 0 16 12" width="16" height="12">{marks[i]}</svg>
          <Text type="supporting" color="secondary">{t}</Text>
        </HStack>
      ))}
    </HStack>
  );
}

/** Bizziz's one-line reading of the chart: the lowest week, the main cause, the big payment. */
function Insight({ view }: { view: ForecastView }) {
  const { f, plain, causes } = view;
  if (f.status === 'ok') return null;
  const cause = causes[0] ? fill(copy.insightCause, { cause: causes[0].k.charAt(0).toLowerCase() + causes[0].k.slice(1) }) : '';
  const crit = f.critical ? fill(copy.insightCrit, { date: dmy(f.critical) }) : '';
  return (
    <Callout tone={f.status === 'deficit' ? 'error' : 'info'} icon={<Bizziz {...stateFor('overview', { shortfall: f.status === 'deficit' })} size={32} />}>
      <Text textWrap="pretty">{fill(copy.insight, { range: plain.wkRange(f.minWeek), low: short(f.minB), cause }) + crit}</Text>
    </Callout>
  );
}

/** Dòng tiền: 26 weeks, the buffer kept apart from the real shortfall [ASM §6.2-Forecast] [ASM §2-Q2]. */
export function Cash() {
  useLanding('cash');
  const isPhone = usePhoneApp();
  const { lock, error, view } = useForecast();
  if (lock) return <Locked />;
  if (error) return <LoadError error={error} />;
  if (!view) return <Loading />;
  const last = view.wk(26);
  const days = daysOf(view);
  const buffer = short(view.f.buffer);
  return (
    <VStack gap={4}>
      <VStack gap={0.5}>
        <Heading level={1}>{copy.title}</Heading>
        <Text color="secondary">{fill(copy.range, { from: dmy(view.assess), to: dmy(last?.end) })}</Text>
      </VStack>
      <Tiles view={view} isPhone={isPhone} />
      <Card padding={4}>
        <VStack gap={3}>
          <Legend />
          <CashChart view={view} isPhone={isPhone} />
        </VStack>
      </Card>
      <Insight view={view} />
      <Grid columns={isPhone ? 1 : 5} gap={4} align="start">
        <GridSpan columns={isPhone ? 1 : 3}>
          <Card padding={5}>
            <VStack gap={1}>
              <Text size="lg" weight="semibold">{copy.causes}</Text>
              {view.causes.length === 0 ? (
                <Text type="supporting" color="secondary">{copy.noCauses}</Text>
              ) : (
                <List hasDividers edge="flush">
                  {view.causes.map((c) => (
                    <ListItem key={c.k} label={<Text weight="medium">{c.k}</Text>} description={<Text type="supporting" color="secondary" textWrap="pretty">{c.ev}</Text>} />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
        </GridSpan>
        <GridSpan columns={isPhone ? 1 : 2}>
          <WeekList view={view} />
        </GridSpan>
      </Grid>
      <Card padding={4}>
        <HStack gap={3} vAlign="start">
          <Ink tone="info"><Icon icon={Info} size="md" /></Ink>
          <VStack gap={0.5}>
            <Text weight="semibold">{copy.bufferWhat}</Text>
            <Text type="supporting" color="secondary" textWrap="pretty">
              {days ? tpl(copy.bufferText, { n: days, buffer }) : fill(copy.bufferTextNoDays, { buffer })}
            </Text>
          </VStack>
        </HStack>
      </Card>
      <Text type="supporting" color="secondary">{copy.hint}</Text>
    </VStack>
  );
}
