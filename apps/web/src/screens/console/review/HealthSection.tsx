import type { SourceTable, TracedNumber } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { StackItem } from '@astryxdesign/core/Stack';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { ComponentProps, ReactNode } from 'react';
import type { Res } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { Num } from '../../../parts/Num.tsx';
import { CashFlowChart } from '../../../parts/charts/CashFlowChart.tsx';
import { LateCard } from './LateCard.tsx';
import { dm, dmy, pct, short, vnd } from '../../../lib/format.ts';
import { plain, weekRange } from '../../../lib/words.ts';

// RM › Duyệt › Dòng tiền: what Bizziz read and computed, each figure with its rows and formula [ASM §6.4-P5],
// [ASM §6.2-Forecast]. The RM reads; there is no way to edit a number here. As the design: a tinted status
// line, seven figure tiles, the 26-week chart with the weeks below the buffer by date, then "Vì sao thiếu tiền"
// beside "Chỉ số sức khỏe". Weeks go by date and every engine string through `plain` (no code).

const T = ui.console.review.health;
type Health = Res<'health'>;
type Tone = ComponentProps<typeof Token>['color'];

const fig = (caseId: string, display: string, table: SourceTable, column: string, formula: string, value: number | null = null): TracedNumber =>
  ({ value, display, source: { table, column, rows: caseId }, formula });

/** A traced figure with its formula in plain words (no code, weeks by date). */
const said = (n: TracedNumber, weeks: Health['forecast']['weeks']): TracedNumber => ({ ...n, formula: plain(n.formula, weeks) });

/** The status line of the design: a label pill and one sentence, tinted by the state. */
function summary({ forecast: cf }: Health): { tone: Tone; bg: string; fg: string; label: string; text: string } {
  const wk = (k: number | null) => weekRange(cf.weeks, k);
  if (cf.status === 'deficit') {
    return { tone: 'red', bg: 'var(--color-error-muted)', fg: 'var(--color-text-error)', label: T.banner.deficit,
      text: T.deficitText(wk(cf.firstNeg), short(cf.minB), wk(cf.minWeek), cf.negWeeks, cf.returnsPositive ? wk(cf.lastNeg) : null) };
  }
  if (cf.status === 'thin') {
    return { tone: 'blue', bg: 'var(--color-info-muted)', fg: 'var(--color-text-info)', label: T.banner.thin,
      text: T.thinText(cf.thinWeeks.length, short(cf.buffer), short(cf.minB), wk(cf.minWeek)) };
  }
  return { tone: 'green', bg: 'var(--color-success-muted)', fg: 'var(--color-text-success)', label: T.banner.ok, text: T.okText };
}

/** Days the owner can still bridge, as the critical-date formula states it ("tự xoay thêm 0 ngày"; "0 more days"). */
const selfDays = (formula = '') => Number((/tự xoay thêm (?:được )?(\d+) ngày/.exec(formula) ?? /(\d+) more days?\b/.exec(formula))?.[1] ?? 0);

type Tile = { key: string; label: string; value: ReactNode; sub: string; color?: string };

/** The design's seven tiles, from the traced figures of the API where there is one. */
function tiles(h: Health): Tile[] {
  const cf = h.forecast;
  const k = (key: string) => h.kpis.find((x) => x.key === key)?.value;
  const num = (key: string, label: string, fallback: string) => {
    const n = k(key);
    return n ? <Num value={said(n, cf.weeks)} label={label} size="lg" /> : <Text type="figure" color="inherit" hasTabularNumbers>{fallback}</Text>;
  };
  const wk = (x: number | null) => weekRange(cf.weeks, x);
  return [
    { key: 'b0', label: T.kpi.b0, value: num('b0', T.kpi.b0, short(cf.b0)), sub: T.sub.evalDay(dm(cf.weeks[0]?.start)) },
    { key: 'deficit', label: T.kpi.deficit, value: cf.deficit ? num('deficit', T.kpi.deficit, `−${short(cf.deficit)}`) : <Text type="figure">{T.none}</Text>,
      sub: cf.deficit ? T.sub.lowest(wk(cf.minWeek)) : T.sub.noNeg, color: cf.deficit ? 'var(--color-text-error)' : undefined },
    { key: 'firstNeg', label: T.kpi.firstNeg, value: <Text type="figure" hasTabularNumbers>{cf.firstNeg ? wk(cf.firstNeg) : T.none}</Text>, sub: cf.firstNeg ? T.sub.nth(cf.firstNeg) : T.sub.none },
    { key: 'negWeeks', label: T.kpi.negWeeks, value: <Text type="figure" hasTabularNumbers>{String(cf.negWeeks)}</Text>, sub: cf.lastNeg ? T.sub.until(wk(cf.lastNeg)) : T.sub.none },
    { key: 'buffer', label: T.kpi.buffer, value: num('buffer', T.kpi.buffer, short(cf.buffer)), sub: T.sub.buffer, color: 'var(--color-text-info)' },
    { key: 'need', label: T.kpi.need, value: num('need', T.kpi.need, cf.need ? short(cf.need) : '0'), sub: cf.need ? T.sub.need : T.sub.noNeed },
    { key: 'critical', label: T.kpi.critical, value: cf.critical ? num('critical', T.kpi.critical, dmy(cf.critical)) : <Text type="figure">{T.noneDate}</Text>,
      sub: cf.criticalAssumed ? T.sub.criticalAssumed : T.sub.critical(selfDays(k('critical')?.formula)) },
  ];
}

/** "Chỉ số sức khỏe" of the design, built with their column and formula, as the prototype does. */
function metrics({ caseId, metrics: an }: Health): [string, TracedNumber][] {
  const W = 'working_capital_cases';
  const AR = 'accounts_receivable';
  const AP = 'accounts_payable';
  const who = plain(an.topCust ?? '');
  const topCust = an.topCust ? `${who.charAt(0).toUpperCase()}${who.slice(1)} · ${pct(an.topShare)}` : T.na;
  return [
    [T.m.gm, fig(caseId, pct(an.gm), W, 'loi_nhuan_gop_pct', T.f.direct, an.gm)],
    [T.m.opexR, fig(caseId, pct(an.opexR), W, 'chi_phi_van_hanh_tren_doanh_thu', T.f.direct, an.opexR)],
    [T.m.structural, fig(caseId, an.structural ? T.yes : T.no, W, 'loi_nhuan_gop_pct, chi_phi_van_hanh_tren_doanh_thu', T.f.structural)],
    [T.m.ar, fig(caseId, `${short(an.arOpen)} · ${short(an.arOver)}`, AR, 'con_lai_vnd, trang_thai', T.f.ar, an.arOpen)],
    [T.m.ap, fig(caseId, `${short(an.apOpen)} · ${short(an.apOver)}`, AP, 'con_lai_vnd, trang_thai', T.f.ap, an.apOpen)],
    [T.m.dso, fig(caseId, an.dso == null ? T.na : T.days(an.dso), AR, 'con_lai_vnd', T.f.dso, an.dso)],
    [T.m.dpo, fig(caseId, an.dpo == null ? T.na : T.days(an.dpo), AP, 'con_lai_vnd', T.f.dpo, an.dpo)],
    [T.m.limitUsed, fig(caseId, an.limitUsed == null ? T.na : pct(an.limitUsed), W, 'han_muc_tong_vnd, han_muc_chua_dung_vnd', T.f.limitUsed, an.limitUsed)],
    [T.m.limitRate, fig(caseId, `${pct(an.limitRate)}${T.perYear}`, W, 'lai_suat_han_muc_hien_huu', T.f.direct, an.limitRate)],
    [T.m.topCust, fig(caseId, topCust, AR, 'customer_code, con_lai_vnd', T.f.topCust, an.topShare)],
  ];
}

export function HealthSection({ h }: { h: Health }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const cf = h.forecast;
  const s = summary(h);
  const low = cf.weeks.filter((w) => w.b < cf.buffer);
  const week = (w: (typeof cf.weeks)[number]) => fig(h.caseId, short(w.b), 'weekly_cashflow_forecast', 'thu_ky_vong_vnd, chi_ky_vong_vnd',
    T.f.week(vnd(w.thu), vnd(w.chi), vnd(w.b), w.fileB === w.b), w.b);
  return (
    <VStack gap={5}>
      <HStack gap={3} vAlign="start" paddingBlock={4} paddingInline={5} style={{ background: s.bg, color: s.fg, borderRadius: 'var(--radius-container)' }}>
        <StackItem style={{ flexShrink: 0 }}><Token label={s.label} color={s.tone} size="sm" /></StackItem>
        <Text color="inherit">{s.text}</Text>
      </HStack>
      <Grid columns={{ minWidth: isPhone ? 150 : 200 }} gap={3}>
        {tiles(h).map((t) => (
          <Card key={t.key} padding={4}>
            <VStack gap={1} hAlign="start">
              <Text type="overline">{t.label}</Text>
              <VStack style={t.color ? { color: t.color } : undefined}>{t.value}</VStack>
              <Text type="supporting" color="secondary">{t.sub}</Text>
            </VStack>
          </Card>
        ))}
      </Grid>
      <Card padding={5}>
        <VStack gap={3}>
          <HStack justify="between" vAlign="end" wrap="wrap" gap={2}>
            <Heading level={3} accessibilityLevel={2}>{T.chart}</Heading>
            <Text type="supporting" color="secondary">{T.chartNote}</Text>
          </HStack>
          <CashFlowChart
            weeks={cf.weeks}
            b0={cf.b0}
            buffer={cf.buffer}
            minWeek={cf.minWeek}
            critical={cf.critical}
            late={h.late?.weeks}
            isPhone={isPhone}
            label={T.chartAria(short(cf.minB), weekRange(cf.weeks, cf.minWeek), short(cf.buffer))}
            traceOf={(r) => week(cf.weeks[r.k - 1]!)}
          />
          <Text type="overline">{low.length ? T.weeksBelow : T.noWeeksBelow}</Text>
          {low.length > 0 && (
            <HStack gap={1.5} wrap="wrap">
              {low.map((w) => (
                <HStack key={w.k} gap={1.5} vAlign="center" paddingInline={2} paddingBlock={1}
                  style={{ border: `1px solid ${w.k === cf.minWeek ? 'var(--color-text-error)' : 'var(--color-border)'}`, borderRadius: 'var(--radius-full)', background: w.k === cf.minWeek ? 'var(--color-error-muted)' : undefined }}>
                  <Text type="code" color="secondary">{dm(w.start)}</Text>
                  <Num value={week(w)} label={T.weekLabel(dm(w.start), dm(w.end))} />
                </HStack>
              ))}
            </HStack>
          )}
        </VStack>
      </Card>
      <LateCard h={h} />
      {h.explanation && (
        <Card variant="muted" padding={5}>
          <VStack gap={2}>
            <Text type="overline">{T.explanation}</Text>
            <Text weight="semibold">{plain(h.explanation.title, cf.weeks)}</Text>
            {h.explanation.sentences.map((x) => <Text key={x}>{plain(x, cf.weeks)}</Text>)}
          </VStack>
        </Card>
      )}
      <Grid columns={{ minWidth: 420, repeat: 'fit' }} gap={5} align="start">
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={3} accessibilityLevel={2}>{T.causes}</Heading>
            {h.causes.length ? (
              <List hasDividers edge="flush">
                {h.causes.map((c) => (
                  <ListItem key={c.k} label={<Text weight="semibold">{c.k}</Text>} description={<Text>{plain(c.ev, cf.weeks)}</Text>} />
                ))}
              </List>
            ) : <Text color="secondary">{T.noCauses}</Text>}
            <Text type="overline">{T.assumptions}</Text>
            <List listStyle="disc" density="compact">
              {h.assumptions.map((a) => <ListItem key={a} label={<Text type="supporting">{plain(a, cf.weeks)}</Text>} />)}
            </List>
          </VStack>
        </Card>
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={3} accessibilityLevel={2}>{T.metrics}</Heading>
            <MetadataList label={{ position: 'start', width: '62%' }}>
              {metrics(h).map(([label, n]) => (
                <MetadataListItem key={label} label={label}><Num value={n} label={label} /></MetadataListItem>
              ))}
            </MetadataList>
          </VStack>
        </Card>
      </Grid>
    </VStack>
  );
}
