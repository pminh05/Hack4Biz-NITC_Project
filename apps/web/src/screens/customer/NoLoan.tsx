import type { TracedNumber } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { TriangleAlert } from 'lucide-react';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { short } from '../../lib/format.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill, tpl } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { Callout } from './bits.tsx';
import { AdviceCard, Bullets, Excluded, SideCard, Stat, TwoCol } from './PlanParts.tsx';
import { actsOf, condsOf, gatesOf, nonLoanTotalOf, stillOf, type Act, type Dossier } from './planView.ts';
import { useDocTicks } from './usePlan.ts';
import type { ForecastView } from './useForecast.ts';

const copy = ui.app.plan;
const types = ui.app.home.types;

/**
 * Ways to find cash without a loan: what each brings in, if the partner agrees [ASM §6.2-Evaluate], and what they
 * add up to (the server's figure, with its source [ASM §6.4-P5]).
 */
export function ActsCard({ title, acts, total, limit }: { title: string; acts: Act[]; total: TracedNumber | null; limit?: number }) {
  const { h } = usePersona();
  if (!acts.length) return null;
  const sub = total ? tpl(copy.nlSum, { sum: <Num value={total} label={copy.nlSumLabel} /> }) : fill(copy.nlConfirm, { h });
  return (
    <SideCard title={title} sub={sub}>
      <List hasDividers edge="flush" density="spacious">
        {acts.slice(0, limit).map((a) => (
          <ListItem
            key={a.key}
            label={<Text textWrap="pretty">{a.title}</Text>}
            endContent={
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {a.amount ? tpl(copy.about, { x: <Num value={a.amount} label={a.title} /> }) : copy.noNumber}
              </Text>
            }
          />
        ))}
      </List>
    </SideCard>
  );
}

/** The RM's note to the customer, when there is one. */
export function RmNote({ note }: { note: string }) {
  if (!note.trim()) return null;
  return (
    <Card padding={5}>
      <VStack gap={1}>
        <Text type="overline">{copy.rmNote}</Text>
        <Text textWrap="pretty">{note}</Text>
      </VStack>
    </Card>
  );
}

/** not_eligible: no option covers enough of the need; what would make one fit, then the documents. */
export function NotEligibleCard({ d, v }: { d: Dossier; v: ForecastView }) {
  const { href } = useDemo();
  const { missing } = useDocTicks(d);
  const conds = condsOf(d, v);
  const need = v.num('need');
  return (
    <AdviceCard strip="error" tone="error" over={copy.advise} type={types.not_eligible}>
      <Heading level={2}>{copy.notEligibleTitle}</Heading>
      <Text color="secondary" textWrap="pretty">{tpl(copy.notEligibleSub, { need: need ? <Num value={need} label={copy.amount} /> : short(v.f.need) })}</Text>
      {conds.length > 0 && (
        <VStack gap={1}>
          <Text weight="semibold">{copy.conds}</Text>
          <Bullets items={conds} />
        </VStack>
      )}
      <Button variant="primary" size="lg" width="100%" label={missing ? fill(copy.docsBtn, { n: missing }) : copy.docsDone} href={href('/app/docs')} />
    </AdviceCard>
  );
}

/** Phương án chưa nên vay: the reasons, said straight but gently, then the no-loan plan [ASM §2-Q4]. */
export function NoLoanView({ d, v }: { d: Dossier; v: ForecastView }) {
  const { href } = useDemo();
  const { h, H } = usePersona();
  const left = (
    <AdviceCard strip="error" tone="error" over={copy.advise} type={types.no_borrow}>
      <Heading level={2}>{copy.noTitle}</Heading>
      <Text color="secondary" textWrap="pretty">{fill(copy.noSub, { h, H })}</Text>
      {gatesOf(d, v).map((g) => (
        <Callout key={g.title} tone="error" isCompact icon={<Icon icon={TriangleAlert} size="md" />}>
          <Text weight="semibold" color="inherit">{g.title}</Text>
          <Text textWrap="pretty">{g.text}</Text>
        </Callout>
      ))}
      <Button variant="primary" size="lg" width="100%" label={copy.planBtn} href={href('/app/docs')} />
    </AdviceCard>
  );
  const right = (
    <VStack gap={4}>
      <RmNote note={d.rmNote} />
      <ActsCard title={copy.nlTitle} acts={actsOf(d, v)} total={nonLoanTotalOf(d)} />
      {d.ranking.length > 0 && <Text color="secondary" textWrap="pretty">{fill(copy.still, { h, list: stillOf(d) })}</Text>}
      <Excluded d={d} v={v} />
    </VStack>
  );
  return <TwoCol left={left} right={right} />;
}

/** "Anh/chị chưa cần vay": no week below zero; keep the balance safe without borrowing [ASM §2-Q4]. */
export function NoneView({ d, v }: { d: Dossier; v: ForecastView }) {
  const { href } = useDemo();
  const { h, H } = usePersona();
  const isThin = d.type === 'none_thin';
  const tone = isThin ? 'info' : 'success';
  const acts = actsOf(d, v);
  const left = (
    <AdviceCard strip={tone} tone={tone} over={copy.advise} type={types[d.type]}>
      <Heading level={2}>{fill(copy.noneTitle, { H })}</Heading>
      <Text color="secondary" textWrap="pretty">{isThin ? fill(copy.thinSub, { n: v.f.thinWeeks.length, h }) : copy.noneSub}</Text>
      <Grid columns={2} gap={4}>
        <Stat label={copy.low} n={v.num('minB')} />
        <Stat label={copy.buffer} n={v.num('buffer')} />
      </Grid>
      {acts.length > 0 && <Button variant="primary" size="lg" width="100%" label={copy.keepBtn} href={href('/app/docs')} />}
    </AdviceCard>
  );
  const right = (
    <VStack gap={4}>
      <RmNote note={d.rmNote} />
      <ActsCard title={copy.keepTitle} acts={acts} total={nonLoanTotalOf(d)} limit={3} />
      <Excluded d={d} v={v} />
    </VStack>
  );
  return <TwoCol left={left} right={right} />;
}
