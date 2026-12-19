import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Info } from 'lucide-react';
import { ui } from '../../copy/index.ts';
import { usePersona } from '../../lib/persona.ts';
import { useTicks } from '../../lib/stored.ts';
import { fill, tpl } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { Callout, Pill } from './bits.tsx';
import { BackToPlan } from './PlanParts.tsx';
import { actsOf, type Dossier } from './planView.ts';
import type { ForecastView } from './useForecast.ts';

const copy = ui.app.docs;

/**
 * Xoay tiền không cần vay (no_borrow) or Giữ số dư an toàn (none): each step with its amount and
 * partner; the owner marks what is done. Bizziz contacts no one [ASM §6.2-Evaluate] [ASM §5.1].
 */
export function CashPlan({ d, v }: { d: Dossier; v: ForecastView }) {
  const { h, H } = usePersona();
  const acts = actsOf(d, v);
  const [isDone, toggle] = useTicks(`biz.acts.${d.caseId}.${d.runId}`);
  const isKeep = d.type !== 'no_borrow';
  const done = acts.filter((a) => isDone(a.key)).length;
  const label = fill(copy.done, { n: done, total: acts.length });
  return (
    <VStack gap={4}>
      <BackToPlan />
      <VStack gap={0.5}>
        <Heading level={1}>{isKeep ? ui.app.plan.keepTitle : ui.app.plan.nlTitle}</Heading>
        <Text color="secondary" textWrap="pretty">{isKeep ? copy.keepSub : fill(copy.planSub, { h })}</Text>
      </VStack>
      {acts.length === 0 ? (
        <Card padding={5}>
          <Text>{copy.noActs}</Text>
        </Card>
      ) : (
        <>
          <Card padding={5}>
            <VStack gap={3}>
              <Text size="lg" weight="semibold">{label}</Text>
              <ProgressBar label={label} isLabelHidden value={done} max={acts.length} variant="success" />
            </VStack>
          </Card>
          <Grid columns={{ minWidth: 300, repeat: 'fit' }} gap={3}>
            {acts.map((a) => (
              <Card key={a.key} padding={5}>
                <VStack gap={2}>
                  <HStack justify="between" vAlign="start" gap={2}>
                    <Text weight="semibold" textWrap="pretty">{a.title}</Text>
                    {isDone(a.key) && <Pill tone="success">{copy.doneTag}</Pill>}
                  </HStack>
                  <Text type="display-3" size="xl" hasTabularNumbers>
                    {a.amount ? tpl(ui.app.plan.about, { x: <Num value={a.amount} label={a.title} /> }) : ui.app.plan.noNumber}
                  </Text>
                  <Text color="secondary" textWrap="pretty">{a.detail}</Text>
                  <HStack>
                    <Button size="sm" label={isDone(a.key) ? copy.unmarkDone : copy.markDone} onClick={() => toggle(a.key)} />
                  </HStack>
                </VStack>
              </Card>
            ))}
          </Grid>
        </>
      )}
      <Callout tone="info" icon={<Icon icon={Info} size="md" />}>
        <Text color="inherit" textWrap="pretty">{fill(copy.selfNote, { h, H })}</Text>
      </Callout>
    </VStack>
  );
}
