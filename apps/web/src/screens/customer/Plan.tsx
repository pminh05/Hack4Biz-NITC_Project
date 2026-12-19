import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Info, ShieldCheck } from 'lucide-react';
import { ui } from '../../copy/index.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Disclaimer } from '../../parts/Disclaimer.tsx';
import { Ink } from './bits.tsx';
import { NoLoanView, NoneView } from './NoLoan.tsx';
import { OfferView } from './Offer.tsx';
import { kindOf } from './planView.ts';
import { LoadError, Loading, Locked } from './States.tsx';
import { usePlan } from './usePlan.ts';
import { Wait } from './Wait.tsx';

const copy = ui.app.plan;

/**
 * Phương án: the wait until the RM approves [ASM §6.4-P1], then the plan that fits the advice:
 * offer (borrow, partial, not eligible), no-loan (no_borrow) or no need (none) [ASM §6.2-Recommend].
 */
export function Plan() {
  useLanding('plan');
  const { h } = usePersona();
  const { status, lock, view, dossier, isWaiting, error } = usePlan();
  // The shell leaves the disclaimer to this screen: the wait note says it, the plan closes with it.
  if (lock) return <VStack gap={6}><Locked /><Disclaimer /></VStack>;
  if (error) return <VStack gap={6}><LoadError error={error} /><Disclaimer /></VStack>;
  const head = (
    <VStack gap={0.5}>
      <Heading level={1}>{copy.title}</Heading>
      <Text color="secondary">{copy.sub}</Text>
    </VStack>
  );
  if (isWaiting && status) {
    return (
      <VStack gap={4}>
        {head}
        <Wait status={status} />
      </VStack>
    );
  }
  if (!view || !dossier) return <VStack gap={6}><Loading /><Disclaimer /></VStack>;
  const kind = kindOf(dossier.type);
  return (
    <VStack gap={4}>
      {head}
      <Ink tone="success">
        <HStack gap={2} vAlign="center">
          <Icon icon={ShieldCheck} size="sm" />
          <Text type="supporting" color="inherit">{copy.reviewed}</Text>
        </HStack>
      </Ink>
      {kind === 'loan' ? <OfferView d={dossier} v={view} /> : kind === 'no' ? <NoLoanView d={dossier} v={view} /> : <NoneView d={dossier} v={view} />}
      <VStack gap={3}>
        <Divider />
        <HStack gap={2} vAlign="start">
          <Icon icon={Info} size="sm" color="secondary" />
          <Text type="supporting" color="secondary" textWrap="pretty">{`${ui.disclaimer} ${fill(copy.estimate, { h })}`}</Text>
        </HStack>
      </VStack>
    </VStack>
  );
}
