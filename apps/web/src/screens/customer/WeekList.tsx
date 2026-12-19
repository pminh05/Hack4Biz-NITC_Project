import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useState } from 'react';
import { ui } from '../../copy/index.ts';
import { dm, short } from '../../lib/format.ts';
import { fill } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { Ink, Pill } from './bits.tsx';
import type { ForecastView } from './useForecast.ts';

const copy = ui.app.cash;
const FIRST = 6;

/** Weeks below the buffer, the first six, with "Xem đủ 26 tuần" [ASM §2-Q2]. */
export function WeekList({ view }: { view: ForecastView }) {
  const { f, weekNum } = view;
  const [isAll, setAll] = useState(false);
  const low = f.weeks.filter((w) => w.b < f.buffer);
  const shown = isAll ? f.weeks : low.slice(0, FIRST);
  const title = isAll ? copy.weeksAll : low.length ? fill(copy.weeksLow, { n: low.length }) : copy.weeksNone;
  return (
    <Card padding={5}>
      <VStack gap={1}>
        <Text size="lg" weight="semibold">{title}</Text>
        {shown.length > 0 && (
          <List hasDividers edge="flush">
            {shown.map((w) => {
              const range = `${dm(w.start)}–${dm(w.end)}`;
              return (
                <ListItem
                  key={w.k}
                  label={
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Text weight="medium">{fill(copy.week, { range })}</Text>
                      {w.k === f.minWeek && <Pill tone="error">{copy.lowest}</Pill>}
                    </HStack>
                  }
                  description={<Text type="supporting" color="secondary" hasTabularNumbers>{fill(copy.flows, { in: short(w.thu), out: short(w.chi) })}</Text>}
                  endContent={
                    <Ink tone={w.b < 0 ? 'error' : w.b < f.buffer ? 'info' : undefined}>
                      <Text weight="semibold" color={w.b < f.buffer ? 'inherit' : undefined} hasTabularNumbers>
                        <Num value={weekNum(w)} label={fill(copy.weekTrace, { range })} />
                      </Text>
                    </Ink>
                  }
                />
              );
            })}
          </List>
        )}
        {!isAll && low.length > FIRST && <Text type="supporting" color="secondary">{copy.weeksMore}</Text>}
        <HStack paddingBlockStart={1}>
          <Link onClick={() => setAll((a) => !a)} hasUnderline color="primary" weight="medium">{isAll ? copy.showLow : copy.showAll}</Link>
        </HStack>
      </VStack>
    </Card>
  );
}
