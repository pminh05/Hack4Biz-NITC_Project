import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { Res } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { dm } from '../../../lib/format.ts';
import { clean } from '../../../lib/plain.ts';
import { Num } from '../../../parts/Num.tsx';

// RM › Duyệt › Dòng tiền: what late customer payments would do to the 26 weeks [ASM §6.2-Forecast]. A risk to
// weigh, shown beside the reference; the need the advice uses stays that of B(k) [ASM §AppA-RefCash].

const T = ui.console.review.health.late;
type Health = Res<'health'>;

/** A week value, with the reference one beside it when they differ. */
function WeekText({ k, refK, none, weeks }: { k: number | null; refK: number | null; none: string; weeks: Health['forecast']['weeks'] }) {
  const say = (x: number | null) => {
    const w = x ? weeks[x - 1] : undefined;
    return w ? T.week(`${dm(w.start)}–${dm(w.end)}`) : none;
  };
  return (
    <HStack gap={2} wrap="wrap" vAlign="center">
      <Text>{say(k)}</Text>
      {k !== refK && <Text type="supporting" color="secondary">{T.ref(say(refK))}</Text>}
    </HStack>
  );
}

export function LateCard({ h }: { h: Health }) {
  const late = h.late;
  if (!late) return null;
  const cf = h.forecast;
  const lowWeek = late.minWeek ? cf.weeks[late.minWeek - 1] : undefined;
  return (
    <Card>
      <VStack gap={3}>
        <VStack gap={1}>
          <Heading level={3}>{T.title}</Heading>
          <Text color="secondary">{T.lead}</Text>
        </VStack>
        <MetadataList>
          <MetadataListItem label={T.extra}><Num value={clean(late.extraDays)} label={T.extra} /></MetadataListItem>
          <MetadataListItem label={T.low}>
            <HStack gap={2} wrap="wrap" vAlign="center">
              <Num value={clean(late.minB)} label={T.low} />
              {lowWeek && <Text type="supporting" color="secondary">{T.week(`${dm(lowWeek.start)}–${dm(lowWeek.end)}`)}</Text>}
            </HStack>
          </MetadataListItem>
          <MetadataListItem label={T.lower}><Num value={clean(late.lower)} label={T.lower} /></MetadataListItem>
          <MetadataListItem label={T.firstNeg}>
            <WeekText k={late.firstNeg} refK={cf.firstNeg} none={T.noNeg} weeks={cf.weeks} />
          </MetadataListItem>
          <MetadataListItem label={T.recover}>
            <WeekText k={late.recoverWeek} refK={cf.recoverWeek} none={T.notBack} weeks={cf.weeks} />
          </MetadataListItem>
        </MetadataList>
      </VStack>
    </Card>
  );
}
