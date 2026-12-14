import type { CaseStatus } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { Step, Stepper } from '@astryxdesign/core/Stepper';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { ChevronRight, MessageSquare, ShieldCheck, TrendingUp, type LucideIcon } from 'lucide-react';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { Callout } from './bits.tsx';
import { IconChip, SideCard, TwoCol } from './PlanParts.tsx';

const copy = vi.app.wait;

/** One "while you wait" row: icon, two lines, chevron; the whole row is a link. */
function Go({ href, icon, lines }: { href: string; icon: LucideIcon; lines: readonly string[] }) {
  return (
    <ListItem
      href={href}
      startContent={<IconChip icon={icon} />}
      label={<Text weight="medium">{lines[0]}</Text>}
      description={<Text type="supporting" color="secondary">{lines[1]}</Text>}
      endContent={<Icon icon={ChevronRight} size="sm" color="secondary" />}
    />
  );
}

/**
 * Chờ chuyên viên: the advice exists but the RM has not approved it, so nothing of it is shown
 * (GET /dossier answers 423 AWAITING_RM). What happens next and what to do meanwhile [ASM §6.4-P1].
 */
export function Wait({ status }: { status: CaseStatus }) {
  const { href } = useDemo();
  const { h, H } = usePersona();
  const isReturned = status === 'returned';
  const review = isReturned ? copy.returned : status === 'draft' ? vi.app.home.review.draft : copy.reviewing;
  const left = (
    <Card padding={6}>
      <VStack gap={5}>
        <VStack gap={3}>
          <Bizziz {...stateFor(isReturned ? 'blocked' : 'awaitingReview')} size={56} />
          <Heading level={3}>{isReturned ? copy.returnedTitle : copy.title}</Heading>
          <Text color="secondary" textWrap="pretty">{isReturned ? copy.returnedText : fill(copy.text, { h, H })}</Text>
        </VStack>
        <Stepper activeStep={1} orientation="vertical" indicatorPosition="on-track" density="compact" label={copy.title}>
          <Step step={0} label={copy.steps[0]} description={copy.drafted} status="success" />
          <Step step={1} label={copy.steps[1]} description={review} status={isReturned ? 'error' : 'warning'} indicator="number" />
          <Step step={2} label={fill(copy.steps[2], { H })} description={copy.next} indicator="number" isDisabled />
        </Stepper>
      </VStack>
    </Card>
  );
  const right = (
    <VStack gap={4}>
      <SideCard title={copy.meanwhile}>
        <List hasDividers edge="flush">
          <Go href={href('/app/cash')} icon={TrendingUp} lines={copy.cash} />
          <Go href={`${href('/app/ask')}&q=3`} icon={MessageSquare} lines={[copy.ask[0], fill(copy.ask[1], { h })]} />
        </List>
      </SideCard>
      <Callout tone="info" icon={<Icon icon={ShieldCheck} size="md" />}>
        <Text weight="semibold" color="inherit">{copy.whyTitle}</Text>
        <Text color="inherit" textWrap="pretty">{copy.why}</Text>
      </Callout>
    </VStack>
  );
  return <TwoCol left={left} right={right} />;
}
