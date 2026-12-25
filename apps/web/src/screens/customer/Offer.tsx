import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Clock } from 'lucide-react';
import { Fragment } from 'react';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { usePhoneApp } from '../../lib/persona.ts';
import { fill, tpl } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { RepaymentCard } from '../../parts/RepaymentCard.tsx';
import { Callout, Pill } from './bits.tsx';
import { ActsCard, NotEligibleCard, RmNote } from './NoLoan.tsx';
import { AdviceCard, Bullets, Excluded, SideCard, Stat, TwoCol } from './PlanParts.tsx';
import { actsOf, nonLoanTotalOf, offerOf, othersOf, vpbLines, type Dossier, type Offer } from './planView.ts';
import { useDocTicks } from './usePlan.ts';
import type { ForecastView } from './useForecast.ts';

const copy = ui.app.plan;

/** The lead option: amount first, then when, cost, rate, how long, repaid by, the deadline [ASM §6.2-Recommend]. */
function OfferCard({ d, offer }: { d: Dossier; offer: Offer }) {
  const { href } = useDemo();
  const { missing } = useDocTicks(d);
  return (
    <AdviceCard strip="warning" tone={d.type === 'partial' ? 'warning' : 'success'} over={copy.suggest} type={ui.app.home.types[d.type]}>
      <VStack gap={0.5}>
        <Text size="lg" weight="semibold" textWrap="balance">{offer.name}</Text>
        <Text type="supporting" color="secondary">{offer.provider}</Text>
      </VStack>
      <Card variant="muted" padding={4}>
        <VStack gap={0.5}>
          <Text type="supporting" color="secondary">{copy.amount}</Text>
          <Text type="display-2" hasTabularNumbers>{offer.amount ? <Num value={offer.amount} label={copy.amount} /> : '—'}</Text>
          <Text type="supporting" color="secondary">{offer.cover}</Text>
        </VStack>
      </Card>
      <Grid columns={2} gap={3}>
        {offer.tiles.map((t) => <Stat key={t.k} label={t.k} n={t.n} />)}
      </Grid>
      <Divider />
      <VStack gap={0.5}>
        <Text type="supporting" color="secondary">{copy.repayBy}</Text>
        <Text textWrap="pretty">{offer.repay}</Text>
      </VStack>
      <Callout tone="warning" isCompact icon={<Icon icon={Clock} size="md" />}>
        <Text color="inherit">{offer.deadline}</Text>
      </Callout>
      <Button variant="primary" size="lg" width="100%" label={missing ? fill(copy.docsBtn, { n: missing }) : copy.docsDone} href={href('/app/docs')} />
      <HStack justify="center">
        <Link href={`${href('/app/ask')}&q=4`} hasUnderline color="primary" weight="medium">{copy.askWhy}</Link>
      </HStack>
    </AdviceCard>
  );
}

/** Why this option, the comparison with the next one last: "rẻ hơn … khoảng X" is a traced figure [ASM §6.4-P5]. */
function whyOf(offer: Offer) {
  const vs = offer.vs;
  if (!vs) return offer.why;
  const diff = vs.cheaperBy ? tpl(copy.cheaper, { name: vs.name, x: <Num value={vs.cheaperBy} label={fill(copy.cheaperLabel, { name: vs.name })} /> }) : vs.other;
  return [...offer.why, diff];
}

/** Other eligible options with amount, cost and how soon the cash comes; each with a verdict. */
function Others({ d, v }: { d: Dossier; v: ForecastView }) {
  const rows = othersOf(d, v);
  if (!rows.length) return null;
  return (
    <SideCard title={copy.others}>
      <VStack gap={3} paddingBlockStart={1}>
        {rows.map((o, i) => (
          <Fragment key={o.id}>
            {i > 0 && <Divider />}
            <VStack gap={2}>
              <HStack justify="between" vAlign="start" gap={2}>
                <VStack gap={0}>
                  <Text weight="medium">{o.name}</Text>
                  <Text type="supporting" color="secondary">{o.provider}</Text>
                </VStack>
                <Pill tone={o.isOk ? 'success' : 'warning'}>{o.isOk ? copy.usable : copy.notFit}</Pill>
              </HStack>
              <Grid columns={3} gap={2}>
                <Stat label={copy.cols.amount} n={o.amount} />
                <Stat label={copy.cols.cost} n={o.cost} />
                <Stat label={copy.cols.speed} text={o.speed} />
              </Grid>
              {o.note && <Text type="supporting" color="secondary">{o.note}</Text>}
            </VStack>
          </Fragment>
        ))}
      </VStack>
    </SideCard>
  );
}

/** Phương án nên vay: borrow, partial, or not eligible yet; then the way to the documents [ASM §6.2-Recommend] [ASM §6.3]. */
export function OfferView({ d, v }: { d: Dossier; v: ForecastView }) {
  const offer = offerOf(d, v);
  const isPhone = usePhoneApp();
  const acts = actsOf(d, v);
  const vpb = vpbLines(d, v);
  const left = (
    <VStack gap={4}>
      {offer ? <OfferCard d={d} offer={offer} /> : <NotEligibleCard d={d} v={v} />}
      {offer?.partial && (
        <Callout tone="warning" isCompact icon={null}>
          <Text color="inherit" textWrap="pretty">{offer.partial}</Text>
        </Callout>
      )}
      <RmNote note={d.rmNote} />
      {d.top && d.repayment && <RepaymentCard plan={d.repayment} top={d.top} isPhone={isPhone} />}
      {offer && (
        <Card padding={5}>
          <VStack gap={2}>
            <Text size="lg" weight="semibold">{copy.why}</Text>
            <Bullets items={whyOf(offer)} />
            <VStack gap={2} paddingBlockStart={2}>
              <Text size="lg" weight="semibold">{copy.risks}</Text>
              <Bullets items={offer.risks} />
            </VStack>
          </VStack>
        </Card>
      )}
    </VStack>
  );
  const right = (
    <VStack gap={4}>
      <Others d={d} v={v} />
      <ActsCard title={copy.ifNoLoan} acts={acts.slice(0, 3)} total={nonLoanTotalOf(d)} />
      {vpb.length > 0 && (
        <SideCard title={copy.vpb}>
          <Bullets items={vpb} />
        </SideCard>
      )}
      <Excluded d={d} v={v} />
    </VStack>
  );
  return <TwoCol left={left} right={right} />;
}
