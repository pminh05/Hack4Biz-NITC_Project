import { nameOf, type ProductEval } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { ReactNode } from 'react';
import type { z } from 'zod';
import type { Res } from '../../../api.ts';
import { LANG, ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { Num } from '../../../parts/Num.tsx';
import { RepaymentCard } from '../../../parts/RepaymentCard.tsx';
import { dm, dmy, pct, short } from '../../../lib/format.ts';
import { TypeToken } from '../Tokens.tsx';
import { optionName, plain } from '../../../lib/words.ts';
import { OptionsSection } from './OptionsSection.tsx';
import { sectionId } from './Summary.tsx';
import { share } from '../cols.ts';

// RM › Duyệt › Khuyến nghị: the advice type and its figures, Bizziz's draft (why, risks, benefits),
// the comparison of eligible options [ASM §6.2-Evaluate], [ASM §6.2-Recommend]. As the design: one card with the
// headline and six figures, three cards side by side, then the comparison table; products by name, never by id.

const T = ui.console.review.reco;
type Dossier = Res<'dossier'>;
type Health = Res<'health'>;
type Weeks = Health['forecast']['weeks'];
type Product = z.infer<typeof ProductEval>;

/** The repayment source in words, weeks by date. */
const repayOf = (e: Product | null, weeks: Weeks) => {
  const r = e?.src.repay;
  return r ? `${plain(r.name, weeks)}, ${dmy(r.date)}` : T.noRepay;
};

/** Headline and one line of context for the RM, as the design's recommendation card. */
export function headline(d: Dossier, h: Health): { title: string; sub: string } {
  const cf = h.forecast, top = d.top;
  if ((d.type === 'borrow' || d.type === 'partial') && top) {
    const sub = T.subLoan(dmy(cf.critical), repayOf(top, cf.weeks)) + (d.type === 'partial' ? ` ${T.remaining(short(d.remaining))}` : '');
    return { title: T.headline[d.type](optionName(top), short(top.amount)), sub };
  }
  if (d.type === 'no_borrow') return { title: T.headline.no_borrow, sub: T.subNoBorrow(d.gate.map((g) => g.k.toLowerCase()).join(', ')) };
  if (d.type === 'not_eligible') return { title: T.headline.not_eligible, sub: T.subNotEligible(short(cf.need)) };
  return { title: T.headline.none, sub: d.type === 'none_thin' ? T.subThin(cf.thinWeeks.length) : T.subNone };
}

/** The main risk of an option, by its group, as the design's comparison says it. */
function riskOf(e: Product, cf: Health['forecast']): string {
  const byGroup = T.risk[e.group];
  if (byGroup) return byGroup;
  const w = cf.recoverWeek ? cf.weeks.find((x) => x.k === cf.recoverWeek) : undefined;
  return w ? T.riskSales(dm(w.start)) : T.riskNone;
}

/** The draft's rationale as the design's "Vì sao" list: one sentence per line. */
const sentences = (t: string, weeks: Weeks) => plain(t, weeks).split(/(?<=\.)\s+(?=[A-ZĐÂĂÊÔƠƯÁÀẢÃẠÉÈẺẼẸÍÌỈĨỊÓÒỎÕỌÚÙỦŨỤÝỲỶỸỴ])/).filter(Boolean);

function Fig({ label, children }: { label: string; children: ReactNode }) {
  return (
    <VStack gap={0.5} hAlign="start">
      <Text type="overline">{label}</Text>
      {children}
    </VStack>
  );
}

/** The six figures of the design under the headline; the API's own list when there is no option to name. */
function Figures({ d, h }: { d: Dossier; h: Health }) {
  const cf = h.forecast, top = d.top;
  const k = (key: string) => d.kpis.find((x) => x.key === key)?.value;
  const num = (key: string, label: string) => {
    const n = k(key);
    return n ? <Num value={{ ...n, formula: plain(n.formula, cf.weeks) }} label={label} /> : null;
  };
  if (!top) {
    return (
      <Grid columns={{ minWidth: 170 }} gap={3}>
        {d.kpis.map((x) => <Fig key={x.key} label={plain(x.label)}>{num(x.key, plain(x.label))}</Fig>)}
      </Grid>
    );
  }
  return (
    <Grid columns={{ minWidth: 170 }} gap={3}>
      <Fig label={T.figs.need}>{num('need', T.figs.need) ?? <Text hasTabularNumbers>{short(cf.need)}</Text>}</Fig>
      <Fig label={T.figs.amount}>{num('amount', T.figs.amount) ?? <Text hasTabularNumbers>{short(top.amount)}</Text>}</Fig>
      <Fig label={T.figs.when}><Text type="code">{dmy(cf.critical)}</Text></Fig>
      <Fig label={T.figs.product}><Text>{`${optionName(top)} · ${nameOf('provider', top.provider)}`}</Text></Fig>
      <Fig label={T.figs.repay}><Text>{repayOf(top, cf.weeks)}</Text></Fig>
      <Fig label={T.figs.cost}>{num('cost', T.figs.cost) ?? <Text hasTabularNumbers>{top.cost == null ? '—' : short(top.cost)}</Text>}</Fig>
    </Grid>
  );
}

const money = (e: Product, key: 'amount' | 'cost', fallback: string, label: string) => {
  const n = e.traced?.[key];
  return n ? <Num value={{ ...n, formula: plain(n.formula) }} label={`${label} · ${optionName(e)}`} /> : <Text hasTabularNumbers>{fallback}</Text>;
};
const score = (e: Product) => (LANG === 'vi' ? String(e.score).replace('.', ',') : String(e.score));

const columns = (topId: string | undefined, cf: Health['forecast']) => [
  {
    key: 'id', header: T.cols.option, width: share(2.4), renderCell: (e: Product) => (
      <VStack gap={0.5}>
        <HStack gap={1.5} vAlign="center" wrap="wrap">
          <Text weight="medium">{optionName(e)}</Text>
          {e.id === topId && <Token label={T.top} color="purple" size="sm" />}
        </HStack>
        <Text type="supporting" color="secondary">{T.by(nameOf('provider', e.provider), score(e))}</Text>
      </VStack>
    ),
  },
  { key: 'amount', header: T.cols.amount, width: share(1.2), renderCell: (e: Product) => <VStack gap={0} hAlign="start">{money(e, 'amount', short(e.amount), T.cols.amount)}<Text type="supporting" color="secondary">{T.cover(pct(e.cover))}</Text></VStack> },
  { key: 'cost', header: T.cols.cost, width: share(1), renderCell: (e: Product) => money(e, 'cost', e.cost == null ? ui.console.review.health.na : short(e.cost), T.cols.cost) },
  { key: 'rate', header: T.cols.rate, width: share(1.1), renderCell: (e: Product) => <VStack gap={0}><Text hasTabularNumbers>{pct(e.rate)}</Text><Text type="supporting" color="secondary">{T.basis[e.rateBasis] ?? nameOf('rateBasis', e.rateBasis, plain(e.rateBasis))}</Text></VStack> },
  { key: 'speed', header: T.cols.speed, width: share(0.9), renderCell: (e: Product) => T.days(e.speed) },
  { key: 'use', header: T.cols.use, width: share(1.2), renderCell: (e: Product) => T.useTenor(e.useDays == null ? '—' : T.days(e.useDays), e.tenor) },
  { key: 'coll', header: T.cols.collateral, width: share(1.1), renderCell: (e: Product) => T.coll[e.collateral] ?? nameOf('collateral', e.collateral, plain(e.collateral)) },
  { key: 'risk', header: T.cols.risk, width: share(1.8), renderCell: (e: Product) => <Text type="supporting">{riskOf(e, cf)}</Text> },
  {
    key: 'verdict', header: T.cols.verdict, width: share(1), renderCell: (e: Product) => (
      <VStack gap={0.5} hAlign="start">
        <Text>{e.feasible ? T.feasible : T.notFeasible}</Text>
        {e.why.length > 0 && <Text type="supporting" color="secondary">{plain(e.why.join('; '), cf.weeks)}</Text>}
      </VStack>
    ),
  },
];

function Lines({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <Card padding={5}>
      <VStack gap={2}>
        <Text type="overline">{title}</Text>
        <List listStyle="disc" density="compact">
          {items.map((x) => <ListItem key={x} label={<Text type="supporting">{x}</Text>} />)}
        </List>
      </VStack>
    </Card>
  );
}

export function RecoSection({ d, h }: { d: Dossier; h: Health }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const cf = h.forecast;
  const { title, sub } = headline(d, h);
  return (
    <VStack gap={5}>
      <Card padding={6}>
        <VStack gap={4}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <TypeToken type={d.type} />
            <Text type="supporting" color="secondary">{d.status === 'approved' ? T.reviewer.approved : T.reviewer.other}</Text>
          </HStack>
          <Heading level={3} accessibilityLevel={2} type="display-3">{title}</Heading>
          <Text type="large" color="secondary">{sub}</Text>
          <Divider />
          <Figures d={d} h={h} />
        </VStack>
      </Card>
      {d.draft ? (
        <Grid columns={{ minWidth: 280, repeat: 'fit' }} gap={5} align="start">
          <Lines title={T.why} items={sentences(d.draft.rationale, cf.weeks)} />
          <Lines title={T.risks} items={d.draft.risks.map((x) => plain(x, cf.weeks))} />
          <Lines title={T.benefits} items={d.draft.benefits.map((x) => plain(x, cf.weeks))} />
        </Grid>
      ) : <Text color="secondary">{T.noDraft}</Text>}
      {d.top && d.repayment && (
        <VStack id={sectionId('repayment')}><RepaymentCard plan={d.repayment} top={d.top} isPhone={isPhone} /></VStack>
      )}
      {cf.need > 0 && d.ranking.length > 0 && (
        <Card padding={5}>
          {/* The summary's "Tài sản bảo đảm & nguồn trả nợ" lands here: the table holds both per option. */}
          <VStack gap={3} id={sectionId('compare')}>
            <HStack justify="between" vAlign="end" wrap="wrap" gap={2}>
              <Heading level={3} accessibilityLevel={2}>{T.compare}</Heading>
              <Text type="supporting" color="secondary">{T.compareNote}</Text>
            </HStack>
            {isPhone ? (
              <Card padding={0}>
                <List hasDividers>
                  {d.ranking.map((e) => (
                    <ListItem key={e.id} align="start" label={<Text weight="medium">{optionName(e)}</Text>}
                      description={<VStack gap={0.5}>
                        <Text type="supporting" color="secondary">{T.by(nameOf('provider', e.provider), score(e))}</Text>
                        <Text type="supporting" color="secondary">{T.line(short(e.amount), pct(e.cover), e.cost == null ? '—' : short(e.cost), pct(e.rate), e.speed)}</Text>
                      </VStack>}
                      endContent={e.id === d.top?.id ? <Token label={T.top} color="purple" size="sm" /> : undefined} />
                  ))}
                </List>
              </Card>
            ) : (
              <Card padding={0}>
                <Table data={d.ranking} columns={columns(d.top?.id, cf)} idKey="id" density="compact" verticalAlign="top" />
              </Card>
            )}
            {d.nonLoan.length > 0 && (
              <HStack paddingBlock={3} paddingInline={4} style={{ background: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)' }}>
                <Text type="supporting">{T.nonLoanSum(d.nonLoan.length, d.nonLoanTotal?.display ?? T.needConfirm)}</Text>
              </HStack>
            )}
          </VStack>
        </Card>
      )}
      <OptionsSection d={d} weeks={cf.weeks} />
    </VStack>
  );
}
