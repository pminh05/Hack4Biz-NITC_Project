import type { RepayFit, RepayMethod } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useState } from 'react';
import type { Res } from '../api.ts';
import { ui } from '../copy/index.ts';
import { pct, short } from '../lib/format.ts';
import { fill } from '../lib/tpl.tsx';
import { Callout, Ink, Pill, type Tone } from '../screens/customer/bits.tsx';
import { Num } from './Num.tsx';

// The yearly repayment plan of the lead option [ASM §2-Q3] [ASM §AppC-N3]: pick a term, compare the three methods,
// read interest, principal and total of each year against the cash the business generates. The same card for the
// owner and the RM, who reviews it first [ASM §6.4-P1]. The server works out every figure [ASM §6.4-P5].

const copy = ui.app.plan.repayment;
type Plan = NonNullable<Res<'dossier'>['repayment']>;
type Method = Plan['terms'][number]['methods'][number];
type Year = Method['rows'][number];

const DEFAULT_YEARS = 3;
const TONE: Record<RepayFit, Tone> = { ok: 'success', tight: 'warning', short: 'error' };
const percent = (x: number) => `${Math.round(x * 100)}%`;
const col = (share: number) => proportional(share, { minWidth: Math.round(share * 72) });

/** In a row, so that a table cell does not stretch the pill. */
const Fit = ({ fit }: { fit: RepayFit }) => <HStack><Pill tone={TONE[fit]}>{copy.fit[fit]}</Pill></HStack>;
const Money = ({ children }: { children: string }) => <Text hasTabularNumbers textWrap="nowrap">{children}</Text>;
const Left = ({ y }: { y: Year }) => (
  <Ink tone={y.left < 0 ? 'error' : undefined}><Text color={y.left < 0 ? 'inherit' : undefined} hasTabularNumbers textWrap="nowrap">{short(y.left)}</Text></Ink>
);

/** The three methods side by side: the first year, the interest in all, and whether the cash covers every year. */
function Methods({ methods, suggested, isPhone }: { methods: Method[]; suggested: RepayMethod | null; isPhone: boolean }) {
  const name = (m: Method) => (
    <HStack gap={1.5} vAlign="center" wrap="wrap">
      <Text weight="medium">{copy.methods[m.method]}</Text>
      {m.method === suggested && <Pill tone="accent">{copy.suggested}</Pill>}
    </HStack>
  );
  if (isPhone) {
    return (
      <List hasDividers edge="flush">
        {methods.map((m) => (
          <ListItem key={m.method} label={name(m)} endContent={<Fit fit={m.fit} />}
            description={<Text type="supporting" color="secondary" hasTabularNumbers>{fill(copy.compareLine, { first: m.rows[0]!.total.display, interest: m.totalInterest.display })}</Text>} />
        ))}
      </List>
    );
  }
  return (
    <Table data={methods} idKey="method" density="compact" columns={[
      { key: 'method', header: copy.cols.method, width: col(2.2), renderCell: name },
      { key: 'first', header: copy.cols.first, width: col(1.4), renderCell: (m: Method) => <Money>{m.rows[0]!.total.display}</Money> },
      { key: 'interest', header: copy.cols.allInterest, width: col(1.3), renderCell: (m: Method) => <Num value={m.totalInterest} label={`${copy.cols.allInterest} · ${copy.methods[m.method]}`} /> },
      { key: 'fit', header: copy.cols.fit, width: col(1.3), renderCell: (m: Method) => <Fit fit={m.fit} /> },
    ]} />
  );
}

/** One method, year by year: interest, principal, total, against the cash of that year. */
function Years({ m, cash, isPhone }: { m: Method; cash: Plan['cash']; isPhone: boolean }) {
  const year = (y: Year) => fill(copy.year, { k: y.year });
  const total = (y: Year) => <Num value={y.total} label={`${copy.cols.total} · ${copy.methods[m.method]}, ${year(y)}`} />;
  const cashNum = (y: Year) => <Num value={cash[y.year - 1]!} label={`${copy.cols.cash} · ${year(y)}`} />;
  if (isPhone) {
    return (
      <List hasDividers edge="flush">
        {m.rows.map((y) => (
          <ListItem key={y.year} align="start"
            label={<HStack gap={2} vAlign="center"><Text weight="medium">{year(y)}</Text><Fit fit={y.fit} /></HStack>}
            description={<VStack gap={0}>
              <Text type="supporting" color="secondary" hasTabularNumbers>{fill(copy.yearLine, { interest: short(y.interest), principal: short(y.principal) })}</Text>
              <Text type="supporting" color="secondary" hasTabularNumbers>{fill(copy.cashLine, { cash: cash[y.year - 1]!.display, left: short(y.left) })}</Text>
            </VStack>}
            endContent={total(y)} />
        ))}
      </List>
    );
  }
  return (
    <Table data={m.rows} idKey="year" density="compact" columns={[
      { key: 'year', header: copy.cols.year, width: col(0.8), renderCell: (y: Year) => <Text weight="medium">{y.year}</Text> },
      { key: 'interest', header: copy.cols.interest, width: col(1.25), renderCell: (y: Year) => <Money>{short(y.interest)}</Money> },
      { key: 'principal', header: copy.cols.principal, width: col(1.25), renderCell: (y: Year) => <Money>{short(y.principal)}</Money> },
      { key: 'total', header: copy.cols.total, width: col(1.25), renderCell: total },
      { key: 'cash', header: copy.cols.cash, width: col(1.25), renderCell: cashNum },
      { key: 'left', header: copy.cols.left, width: col(2.3), renderCell: (y: Year) => <HStack gap={2} vAlign="center" wrap="wrap"><Left y={y} /><Fit fit={y.fit} /></HStack> },
    ]} />
  );
}

export function RepaymentCard({ plan, top, isPhone }: { plan: Plan; top: NonNullable<Res<'dossier'>['top']>; isPhone: boolean }) {
  const [years, setYears] = useState(DEFAULT_YEARS);
  /** The method the reader picked for this term; until then, the suggested one. */
  const [picked, setPicked] = useState<RepayMethod | null>(null);
  const term = plan.terms.find((t) => t.years === years) ?? plan.terms[0];
  if (!term) return null;
  const { suggested } = term;
  const m = term.methods.find((x) => x.method === (picked ?? suggested)) ?? term.methods[0]!;
  const lead = term.methods.find((x) => x.method === suggested);
  const spare = percent(plan.safeCover - 1);
  const verdict = !lead ? fill(copy.none, { n: term.years })
    : lead.fit === 'ok' ? fill(copy.suggest[lead.method], { spare })
      : fill(copy.tight, { method: copy.methods[lead.method], spare });
  const shares = m.rows.map((y) => percent(y.principal / top.amount)).join(', ');
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Text size="lg" weight="semibold">{copy.title}</Text>
          <Text color="secondary" textWrap="pretty">{fill(copy.lead, { amount: short(top.amount) })}</Text>
        </VStack>
        <VStack gap={1}>
          <Text type="supporting" color="secondary">{copy.termLabel}</Text>
          <SegmentedControl label={copy.termLabel} value={String(term.years)} layout={isPhone ? 'fill' : 'hug'} onChange={(v) => { setYears(Number(v)); setPicked(null); }}>
            {plan.terms.map((t) => <SegmentedControlItem key={t.years} value={String(t.years)} label={fill(isPhone ? copy.yearsShort : copy.years, { n: t.years })} />)}
          </SegmentedControl>
        </VStack>
        <Callout tone={lead ? TONE[lead.fit] : 'error'} isCompact icon={null}>
          <Text color="inherit" textWrap="pretty">{verdict}</Text>
        </Callout>
        <Methods methods={term.methods} suggested={suggested} isPhone={isPhone} />
        <VStack gap={2}>
          <SegmentedControl label={copy.methodLabel} value={m.method} layout={isPhone ? 'hug' : 'fill'} onChange={(v) => setPicked(v as RepayMethod)}>
            {term.methods.map((x) => <SegmentedControlItem key={x.method} value={x.method} label={(isPhone ? copy.methodsShort : copy.methods)[x.method]} />)}
          </SegmentedControl>
          <Text type="supporting" color="secondary" textWrap="pretty">{fill(copy.how[m.method], { shares })}</Text>
          <Years m={m} cash={plan.cash} isPhone={isPhone} />
        </VStack>
        <VStack gap={1}>
          <Text type="supporting" color="secondary" textWrap="pretty">{fill(copy.assumption, { tenor: top.tenor })}</Text>
          <Text type="supporting" color="secondary" textWrap="pretty">
            {[fill(copy.basis, { rate: pct(top.rate) }), ...(top.feeAmt > 0 ? [fill(copy.fee, { fee: short(top.feeAmt) })] : [])].join(' ')}
          </Text>
        </VStack>
      </VStack>
    </Card>
  );
}
