import type { ProductEval } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { z } from 'zod';
import type { Res } from '../../../api.ts';
import { vi } from '../../../copy/vi.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { short } from '../../../lib/format.ts';
import { noCodes } from '../../../lib/plain.ts';

// RM › Duyệt › Khuyến nghị, second half: the closest VPBank option [ASM §6.3], the gate that blocks a loan
// [ASM §2-Q4], what would make the case eligible, and each excluded product with its reason [ASM §AppA].

const T = vi.console.review.reco;
type Dossier = Res<'dossier'>;
type Product = z.infer<typeof ProductEval>;

const reasons = (e: Product) => [...new Set(e.fails.map((f) => f.text))].join('; ');

function Vpb({ vpb }: { vpb: NonNullable<Dossier['vpb']> }) {
  const { e, lead } = vpb;
  const ok = vpb.status === 'eligible';
  const lines = ok
    ? [T.vpbCompare(short(e.amount), short(lead.amount), e.cost == null ? '—' : short(e.cost), lead.cost == null ? '—' : short(lead.cost), e.speed, lead.speed), ...vpb.better]
    : vpb.blockers.map((b) => b.text);
  return (
    <Card>
      <VStack gap={2}>
        <HStack justify="between" wrap="wrap" gap={2}>
          <Heading level={3}>{T.vpb}</Heading>
          <Text type="code" color="secondary">{e.id === lead.id ? e.id : T.vpbVs(e.id, lead.id)}</Text>
        </HStack>
        <HStack gap={2} vAlign="center"><Token label={ok ? T.vpbEligible : T.vpbBlocked} color={ok ? 'green' : 'red'} size="sm" /><Text>{e.name}</Text></HStack>
        <List listStyle="disc" density="compact">
          {lines.map((x) => <ListItem key={x} label={<Text>{noCodes(x)}</Text>} />)}
        </List>
      </VStack>
    </Card>
  );
}

export function OptionsSection({ d }: { d: Dossier }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const excluded = [
    { key: 'id', header: T.ex.product, width: proportional(1.4), renderCell: (e: Product) => <VStack gap={0}><Text type="code">{e.id}</Text><Text type="supporting" color="secondary">{e.name}</Text></VStack> },
    { key: 'provider', header: T.ex.provider },
    { key: 'why', header: T.ex.reason, width: proportional(1.6), renderCell: (e: Product) => <Text>{reasons(e)}</Text> },
  ];
  return (
    <VStack gap={5}>
      {d.vpb && <Vpb vpb={d.vpb} />}
      {d.gate.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>{T.gate}</Heading>
          <List hasDividers>
            {d.gate.map((g) => <ListItem key={g.k} label={<Text weight="medium">{g.k}</Text>} description={<Text type="supporting">{noCodes(g.ev)}</Text>} />)}
          </List>
        </VStack>
      )}
      {d.conditional.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>{T.conditional}</Heading>
          <List listStyle="disc" density="compact">
            {d.conditional.map((x) => <ListItem key={x} label={<Text>{noCodes(x)}</Text>} />)}
          </List>
        </VStack>
      )}
      {d.excluded.length > 0 && (
        <VStack gap={2}>
          <HStack justify="between" wrap="wrap" gap={2}>
            <Heading level={3}>{T.excluded}</Heading>
            <Text type="code" color="secondary">{T.excludedCount(d.ranking.length, d.excluded.length)}</Text>
          </HStack>
          {isPhone ? (
            <List hasDividers>
              {d.excluded.map((e) => (
                <ListItem key={e.id} label={<Text>{`${e.id} · ${e.provider}`}</Text>} description={<Text type="supporting" color="secondary">{reasons(e)}</Text>} />
              ))}
            </List>
          ) : (
            <Card padding={0}>
              <Table data={d.excluded} columns={excluded} idKey="id" density="compact" verticalAlign="top" />
            </Card>
          )}
        </VStack>
      )}
    </VStack>
  );
}
