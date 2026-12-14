import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { ShieldCheck } from 'lucide-react';
import { vi } from '../../copy/vi.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Ink } from './bits.tsx';
import { NoLoanView, NoneView } from './NoLoan.tsx';
import { OfferView } from './Offer.tsx';
import { excludedOf, kindOf, type Dossier } from './planView.ts';
import { LoadError, Loading, Locked } from './States.tsx';
import { usePlan } from './usePlan.ts';
import type { ForecastView } from './useForecast.ts';
import { Wait } from './Wait.tsx';

const copy = vi.app.plan;

/** Options the ten conditions rule out, and why; closed by default. */
function Excluded({ d, v }: { d: Dossier; v: ForecastView }) {
  const rows = excludedOf(d, v);
  if (!rows.length) return null;
  return (
    <Card padding={4}>
      <Collapsible defaultIsOpen={false} trigger={<Text weight="medium">{fill(copy.excluded, { n: rows.length })}</Text>}>
        <List hasDividers density="compact" edge="flush">
          {rows.map((x) => (
            <ListItem
              key={x.id}
              label={<Text weight="medium">{`${x.name} · ${x.provider}`}</Text>}
              description={<Text type="supporting" color="secondary" textWrap="pretty">{x.why}</Text>}
            />
          ))}
        </List>
      </Collapsible>
    </Card>
  );
}

/**
 * Phương án: the wait until the RM approves [ASM §6.4-P1], then the plan that fits the advice:
 * offer (borrow, partial, not eligible), no-loan (no_borrow) or no need (none) [ASM §6.2-Recommend].
 */
export function Plan() {
  useLanding('plan');
  const { h } = usePersona();
  const { status, lock, view, dossier, isWaiting, error } = usePlan();
  if (lock) return <Locked />;
  if (error) return <LoadError error={error} />;
  const head = (
    <VStack gap={1}>
      <Heading level={1}>{copy.title}</Heading>
      <Text color="secondary">{copy.sub}</Text>
    </VStack>
  );
  if (isWaiting && status) {
    return (
      <VStack gap={5}>
        {head}
        <Wait status={status} />
      </VStack>
    );
  }
  if (!view || !dossier) return <Loading />;
  const kind = kindOf(dossier.type);
  return (
    <VStack gap={5}>
      <VStack gap={3}>
        {head}
        <Ink tone="success">
          <HStack gap={1.5} vAlign="center">
            <Icon icon={ShieldCheck} size="sm" />
            <Text type="supporting" color="inherit">{copy.reviewed}</Text>
          </HStack>
        </Ink>
      </VStack>
      {kind === 'loan' ? <OfferView d={dossier} v={view} /> : kind === 'no' ? <NoLoanView d={dossier} v={view} /> : <NoneView d={dossier} v={view} />}
      <Excluded d={dossier} v={view} />
      {kind === 'loan' && <Text type="supporting" color="secondary">{fill(copy.estimate, { h })}</Text>}
    </VStack>
  );
}
