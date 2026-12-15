import type { ProductEval } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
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
import { Num } from '../../../parts/Num.tsx';
import { dmy, pct, short } from '../../../lib/format.ts';
import { clean, noCodes } from '../../../lib/plain.ts';
import { TypeToken } from '../Tokens.tsx';
import { OptionsSection } from './OptionsSection.tsx';

// RM › Duyệt › Khuyến nghị: the advice type and its figures, Bizziz's draft (why, risks, benefits),
// the comparison of eligible options [ASM §6.2-Evaluate], [ASM §6.2-Recommend].

const T = vi.console.review.reco;
type Dossier = Res<'dossier'>;
type Health = Res<'health'>;
type Product = z.infer<typeof ProductEval>;

/** Headline and one line of context for the RM, as the prototype's recommendation card. */
export function headline(d: Dossier, h: Health): { title: string; sub: string } {
  const cf = h.forecast, top = d.top, repay = top?.src.repay;
  if ((d.type === 'borrow' || d.type === 'partial') && top) {
    const sub = T.subLoan(dmy(cf.critical), repay ? `${repay.name}, ${dmy(repay.date)}` : T.noRepay) + (d.type === 'partial' ? ` ${T.remaining(short(d.remaining))}` : '');
    return { title: T.headline[d.type](top.name, short(top.amount)), sub };
  }
  if (d.type === 'no_borrow') return { title: T.headline.no_borrow, sub: T.subNoBorrow(d.gate.map((g) => g.k.toLowerCase()).join(', ')) };
  if (d.type === 'not_eligible') return { title: T.headline.not_eligible, sub: T.subNotEligible(short(cf.need)) };
  return { title: T.headline.none, sub: d.type === 'none_thin' ? T.subThin(cf.thinWeeks.length) : T.subNone };
}

const money = (e: Product, key: 'amount' | 'cost', fallback: string) => {
  const n = e.traced?.[key];
  return n ? <Num value={clean(n)} label={`${T.cols[key]} · ${e.id}`} /> : <Text hasTabularNumbers>{fallback}</Text>;
};

const columns = (topId: string | undefined) => [
  {
    key: 'id', header: T.cols.option, width: proportional(2.4), renderCell: (e: Product) => (
      <VStack gap={0.5}>
        <HStack gap={1.5} vAlign="center" wrap="wrap">
          <Text type="code" weight="semibold">{e.id}</Text>
          {e.id === topId && <Token label={T.top} color="purple" size="sm" />}
          {e.isVPB && <Token label="VPBank" color="green" size="sm" />}
        </HStack>
        <Text type="supporting">{e.name}</Text>
        <Text type="supporting" color="secondary">{e.provider}</Text>
      </VStack>
    ),
  },
  { key: 'amount', header: T.cols.amount, renderCell: (e: Product) => <VStack gap={0} hAlign="start">{money(e, 'amount', short(e.amount))}<Text type="supporting" color="secondary">{T.cover(pct(e.cover))}</Text></VStack> },
  { key: 'cost', header: T.cols.cost, renderCell: (e: Product) => money(e, 'cost', e.cost == null ? vi.console.review.health.na : short(e.cost)) },
  { key: 'rate', header: T.cols.rate, renderCell: (e: Product) => <VStack gap={0}><Text hasTabularNumbers>{pct(e.rate)}</Text><Text type="supporting" color="secondary">{T.basis[e.rateBasis as keyof typeof T.basis] ?? e.rateBasis}</Text></VStack> },
  { key: 'speed', header: T.cols.speed, renderCell: (e: Product) => T.days(e.speed) },
  { key: 'use', header: T.cols.use, renderCell: (e: Product) => `${e.useDays == null ? '—' : T.days(e.useDays)} / ${e.tenor}` },
  { key: 'coll', header: T.cols.collateral, renderCell: (e: Product) => T.coll[e.collateral as keyof typeof T.coll] ?? e.collateral },
  {
    key: 'verdict', header: T.cols.verdict, width: proportional(1.3), renderCell: (e: Product) => (
      <VStack gap={0.5} hAlign="start">
        <Token label={e.feasible ? T.feasible : T.notFeasible} color={e.feasible ? 'green' : 'yellow'} size="sm" />
        <Text type="supporting" color="secondary">{T.score(String(e.score).replace('.', ','))}</Text>
        {e.why.length > 0 && <Text type="supporting" color="secondary">{noCodes(e.why.join('; '))}</Text>}
      </VStack>
    ),
  },
];

function Lines({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <VStack gap={1}>
      <Text weight="semibold">{title}</Text>
      <List listStyle="disc" density="compact">
        {items.map((x) => <ListItem key={x} label={<Text>{noCodes(x)}</Text>} />)}
      </List>
    </VStack>
  );
}

export function RecoSection({ d, h }: { d: Dossier; h: Health }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const { title, sub } = headline(d, h);
  const nlSum = d.nonLoan.reduce((s, x) => s + (x.amount ?? 0), 0);
  return (
    <VStack gap={5}>
      <Card>
        <VStack gap={4}>
          <VStack gap={2}>
            <HStack gap={2} vAlign="center"><TypeToken type={d.type} /><Text type="code" color="secondary">{T.title}</Text></HStack>
            <Heading level={3}>{title}</Heading>
            <Text color="secondary">{noCodes(sub)}</Text>
          </VStack>
          <Grid columns={{ minWidth: 160 }} gap={3}>
            {d.kpis.map((k) => (
              <VStack key={k.key} gap={0.5} hAlign="start">
                <Text type="supporting" color="secondary">{k.label}</Text>
                <Num value={clean(k.value)} label={k.label} />
              </VStack>
            ))}
          </Grid>
          {d.draft ? (
            <VStack gap={3}>
              <VStack gap={1}><Text weight="semibold">{T.why}</Text><Text>{noCodes(d.draft.rationale)}</Text></VStack>
              <Grid columns={{ minWidth: 240 }} gap={4}>
                <Lines title={T.risks} items={d.draft.risks} />
                <Lines title={T.benefits} items={d.draft.benefits} />
              </Grid>
            </VStack>
          ) : <Text color="secondary">{T.noDraft}</Text>}
        </VStack>
      </Card>
      {h.forecast.need > 0 && d.ranking.length > 0 && (
        <VStack gap={2}>
          <HStack justify="between" wrap="wrap" gap={2}>
            <Heading level={3}>{T.compare}</Heading>
            <Text type="code" color="secondary">{T.compareNote}</Text>
          </HStack>
          {isPhone ? (
            <List hasDividers>
              {d.ranking.map((e) => (
                <ListItem key={e.id} label={<Text>{`${e.id} · ${e.provider}`}</Text>}
                  description={<Text type="supporting" color="secondary">{T.line(short(e.amount), pct(e.cover), e.cost == null ? '—' : short(e.cost), pct(e.rate), e.speed)}</Text>}
                  endContent={<Token label={e.id === d.top?.id ? T.top : e.feasible ? T.feasible : T.notFeasible} color={e.id === d.top?.id ? 'purple' : e.feasible ? 'green' : 'yellow'} size="sm" />} />
              ))}
            </List>
          ) : (
            <Card padding={0}>
              <Table data={d.ranking} columns={columns(d.top?.id)} idKey="id" density="compact" verticalAlign="top" />
            </Card>
          )}
        </VStack>
      )}
      {d.nonLoan.length > 0 && <Text color="secondary">{T.nonLoanSum(d.nonLoan.length, nlSum ? short(nlSum) : T.needConfirm)}</Text>}
      <OptionsSection d={d} />
    </VStack>
  );
}
