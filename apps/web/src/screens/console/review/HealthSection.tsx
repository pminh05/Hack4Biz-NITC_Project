import type { SourceTable, TracedNumber } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { Res } from '../../../api.ts';
import { vi } from '../../../copy/vi.ts';
import { Num } from '../../../parts/Num.tsx';
import { WeekBars } from '../../../parts/WeekBars.tsx';
import { dmy, pct, short, vnd } from '../../../lib/format.ts';
import { clean, noCodes } from '../../../lib/plain.ts';

// RM › Duyệt › Dòng tiền: what Bizziz read and computed, each figure with its rows and formula [ASM §6.4-P5],
// [ASM §6.2-Forecast]. The RM reads; there is no way to edit a number here.

const T = vi.console.review.health;
type Health = Res<'health'>;

const fig = (caseId: string, display: string, table: SourceTable, column: string, formula: string, value: number | null = null): TracedNumber =>
  ({ value, display, source: { table, column, rows: caseId }, formula });

/** One line on the deficit, thin or ok state, as the prototype's status banner. */
function summary({ forecast: cf }: Health): { status: 'error' | 'info' | 'success'; title: string; text: string } {
  const wk = (k: number | null) => (k ? `T${k} (${dmy(cf.weeks[k - 1]?.start).slice(0, 5)}–${dmy(cf.weeks[k - 1]?.end).slice(0, 5)})` : '—');
  if (cf.status === 'deficit') return { status: 'error', title: T.banner.deficit, text: T.deficitText(wk(cf.firstNeg), short(cf.minB), cf.minWeek ?? 0, cf.negWeeks, cf.returnsPositive ? cf.lastNeg : null) };
  if (cf.status === 'thin') return { status: 'info', title: T.banner.thin, text: T.thinText(cf.thinWeeks.length, short(cf.buffer), short(cf.minB), cf.minWeek ?? 0) };
  return { status: 'success', title: T.banner.ok, text: T.okText };
}

/** Indicators of step 2 that carry no traced map: built here with their column and formula, as the prototype does. */
function metrics({ caseId, metrics: an }: Health): [string, TracedNumber][] {
  const W = 'working_capital_cases';
  return [
    [T.m.gm, fig(caseId, pct(an.gm), W, 'loi_nhuan_gop_pct', T.f.direct, an.gm)],
    [T.m.opexR, fig(caseId, pct(an.opexR), W, 'chi_phi_van_hanh_tren_doanh_thu', T.f.direct, an.opexR)],
    [T.m.structural, fig(caseId, an.structural ? T.yes : T.no, W, 'loi_nhuan_gop_pct, chi_phi_van_hanh_tren_doanh_thu', T.f.structural)],
    [T.m.dso, fig(caseId, an.dso == null ? T.na : T.days(an.dso), 'accounts_receivable', 'con_lai_vnd', T.f.dso, an.dso)],
    [T.m.dpo, fig(caseId, an.dpo == null ? T.na : T.days(an.dpo), 'accounts_payable', 'con_lai_vnd', T.f.dpo, an.dpo)],
    [T.m.limitUsed, fig(caseId, an.limitUsed == null ? T.na : pct(an.limitUsed), W, 'han_muc_tong_vnd, han_muc_chua_dung_vnd', T.f.limitUsed, an.limitUsed)],
    [T.m.limitRate, fig(caseId, `${pct(an.limitRate)}${T.perYear}`, W, 'lai_suat_han_muc_hien_huu', T.f.direct, an.limitRate)],
    [T.m.cic, fig(caseId, T.cic(an.cic, an.overdue), W, 'nhom_no_cic, no_qua_han', T.f.direct, an.cic)],
    [T.m.overdue, fig(caseId, `${short(an.arOver)} · ${short(an.apOver)}`, 'accounts_receivable', 'con_lai_vnd, trang_thai', T.f.overdue, an.arOver)],
    [T.m.topCust, fig(caseId, an.topCust ? `${an.topCust} · ${pct(an.topShare)}` : T.na, 'accounts_receivable', 'customer_code, con_lai_vnd', T.f.topCust, an.topShare)],
  ];
}

export function HealthSection({ h }: { h: Health }) {
  const cf = h.forecast;
  const s = summary(h);
  const low = cf.weeks.filter((w) => w.b < cf.buffer);
  const week = (w: (typeof cf.weeks)[number]) => fig(h.caseId, short(w.b), 'weekly_cashflow_forecast', 'thu_ky_vong_vnd, chi_ky_vong_vnd',
    T.f.week(w.k, vnd(w.thu), vnd(w.chi), vnd(w.b), w.fileB === w.b), w.b);
  return (
    <VStack gap={5}>
      <Banner status={s.status} title={s.title} description={noCodes(s.text)} collapsible={false} />
      <Grid columns={{ minWidth: 170 }} gap={3}>
        {h.kpis.map((k) => (
          <Card key={k.key} padding={3}>
            <VStack gap={1} hAlign="start">
              <Text type="supporting" color="secondary">{k.label}</Text>
              <Num value={clean(k.value)} label={k.label} />
            </VStack>
          </Card>
        ))}
      </Grid>
      <Card>
        <VStack gap={3}>
          <HStack justify="between" wrap="wrap" gap={2}>
            <Heading level={3}>{T.chart}</Heading>
            <Text type="code" color="secondary">{T.chartCode}</Text>
          </HStack>
          <WeekBars bars={cf.weeks.map((w) => ({ label: `T${w.k}`, value: w.b, display: short(w.b) }))} line={cf.buffer} title={T.chartAria(short(cf.minB), cf.minWeek ?? 0, short(cf.buffer))} />
          <Text type="supporting" color="secondary">{low.length ? T.weeksBelow(low.length, short(cf.buffer)) : T.noWeeksBelow}</Text>
          {low.length > 0 && (
            <HStack gap={3} wrap="wrap">
              {low.map((w) => (
                <HStack key={w.k} gap={1} vAlign="center">
                  <Text type="code" color="secondary">{`T${w.k}`}</Text>
                  <Num value={week(w)} label={T.weekLabel(w.k, dmy(w.start), dmy(w.end))} />
                </HStack>
              ))}
            </HStack>
          )}
        </VStack>
      </Card>
      {h.explanation && (
        <Card variant="muted">
          <VStack gap={2}>
            <Text type="code" color="secondary">{T.explanation}</Text>
            <Text weight="semibold">{h.explanation.title}</Text>
            {h.explanation.sentences.map((x) => <Text key={x}>{x}</Text>)}
          </VStack>
        </Card>
      )}
      <VStack gap={2}>
        <Heading level={3}>{T.causes}</Heading>
        {h.causes.length ? (
          <List hasDividers>
            {h.causes.map((c) => (
              <ListItem key={c.k} label={<Text weight="medium">{c.k}</Text>} description={<VStack gap={0.5}><Text>{noCodes(c.ev)}</Text><Text type="code" color="secondary">{c.src}</Text></VStack>} />
            ))}
          </List>
        ) : <Text color="secondary">{T.noCauses}</Text>}
      </VStack>
      <Grid columns={{ minWidth: 300 }} gap={5}>
        <VStack gap={2}>
          <Heading level={3}>{T.metrics}</Heading>
          <MetadataList>
            {metrics(h).map(([label, n]) => (
              <MetadataListItem key={label} label={label}><Num value={n} label={label} /></MetadataListItem>
            ))}
          </MetadataList>
        </VStack>
        <VStack gap={2}>
          <Heading level={3}>{T.assumptions}</Heading>
          <List listStyle="disc" density="compact">
            {h.assumptions.map((a) => <ListItem key={a} label={<Text>{noCodes(a)}</Text>} />)}
          </List>
        </VStack>
      </Grid>
    </VStack>
  );
}
