import { nameOf } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Spinner } from '@astryxdesign/core/Spinner';
import { StackItem } from '@astryxdesign/core/Stack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useState, type ReactNode } from 'react';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { useApiData, useCase } from '../../../useCase.tsx';
import { StatusToken, usePoll } from '../Tokens.tsx';
import { persona } from '../../../lib/words.ts';
import { DecisionCard } from './DecisionCard.tsx';
import { DocsSection } from './DocsSection.tsx';
import { HealthSection } from './HealthSection.tsx';
import { Preview } from './Preview.tsx';
import { RecoSection } from './RecoSection.tsx';
import { Summary, sectionId, type SectionKey } from './Summary.tsx';

// RM › Duyệt lời tư vấn. Two columns: the analysis on the left, the decision card on the right, pinned while
// the page scrolls. On a phone the decision comes first and the analysis splits into three tabs, as in
// ref/prototype (RM-Review-mobile) [ASM §6.4-P1], [ASM §AppC-N12].

const T = ui.console.review;
const HAS_RUN = ['draft', 'pending', 'approved', 'returned'];
type Part = 'health' | 'reco' | 'docs';
/** The phone tab that holds each section the summary links to; the preview sits above the tabs. */
const TAB_OF: Record<SectionKey, Part | null> = { health: 'health', compare: 'reco', repayment: 'reco', reco: 'reco', docs: 'docs', preview: null };

/** The page header of the open case, as the design draws it: "Hàng đợi / Anh Minh", persona and industry with
 *  the status and scope pills, then its facts. The shell leaves this screen's header to it. */
function CaseHead() {
  const { caseId, item } = useCase();
  return (
    <VStack gap={1.5}>
      <Text type="overline">{`${ui.console.heads.case.crumb} / ${persona(caseId)}`}</Text>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Heading level={2} accessibilityLevel={1}>{item ? `${persona(caseId)} · ${nameOf('industry', item.nganh)}` : persona(caseId)}</Heading>
        {item && <StatusToken status={item.status} />}
        {item && <Token label={ui.console.queue.scope[item.pham_vi_tu_van]} size="sm" />}
      </HStack>
      {item && <Text color="secondary">{`${nameOf('legalForm', item.loai_hinh)} · ${nameOf('province', item.tinh_thanh)}`}</Text>}
    </VStack>
  );
}

/** While Bizziz runs (first run or the rerun after a return): which of the 10 steps it is on. */
function Running({ runId }: { runId: string | null }) {
  const run = useApiData('run', runId ? { params: { runId } } : null);
  const step = run.data?.currentStep ?? 0;
  const name = run.data?.steps.find((s) => s.step === step)?.name;
  return (
    <Card>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text weight="semibold">{T.wait.running}</Text></HStack>
        <ProgressBar label={T.wait.progress} value={step} max={10} hasValueLabel formatValueLabel={(v) => T.wait.step(v, name ? ui.console.trace.names[name] : '')} />
      </VStack>
    </Card>
  );
}

export function ReviewScreen() {
  const { caseId, item, loading, reload } = useCase();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [tab, setTab] = useState<Part>('health');
  const status = item?.status;
  const ready = !!status && HAS_RUN.includes(status);
  usePoll(status === 'running' || status === 'draft' || status === 'returned', reload);
  const args = ready ? { params: { id: caseId } } : null;
  const health = useApiData('health', args);
  const dossier = useApiData('dossier', args);
  const h = health.data, d = dossier.data;
  const error = health.error ?? dossier.error;

  let body: ReactNode;
  if (!item) body = loading ? <Spinner /> : <EmptyState title={ui.errors.NOT_FOUND} isCompact />;
  else if (status === 'running') body = <Running runId={item.runId} />;
  else if (!ready) body = <EmptyState title={T.wait[status === 'consented' ? 'consented' : 'none']} isCompact />;
  else if (error) body = <Banner status="error" title={error.message} collapsible={false} />;
  else if (!h || !d || d.caseId !== caseId) body = <Spinner />;
  else {
    const isPlan = !['borrow', 'partial'].includes(d.type);
    const sections: Record<Part, ReactNode> = {
      health: <VStack id={sectionId('health')}><HealthSection h={h} /></VStack>,
      reco: <VStack id={sectionId('reco')}><RecoSection d={d} h={h} /></VStack>,
      docs: <VStack id={sectionId('docs')}><DocsSection d={d} h={h} /></VStack>,
    };
    const hasCompare = h.forecast.need > 0 && d.ranking.length > 0;
    const links: SectionKey[] = ['health', ...(d.repayment ? (['repayment'] as const) : []), ...(hasCompare ? (['compare'] as const) : []), 'reco', 'docs', 'preview'];
    const summary = <Summary h={h} d={d} sections={links} onJump={(k) => TAB_OF[k] && setTab(TAB_OF[k])} />;
    const side = (
      <VStack gap={4}>
        <DecisionCard key={d.runId} runId={d.runId} status={item.status} rmNote={d.rmNote} suggestion={d.draft?.rmNote} hasFlag={item.hasFlag} />
        <VStack id={sectionId('preview')}><Preview d={d} weeks={h.forecast.weeks} /></VStack>
      </VStack>
    );
    body = isPhone ? (
      <VStack gap={5}>
        {summary}
        {side}
        <SegmentedControl label={T.tabsLabel} value={tab} onChange={(v) => setTab(v as Part)} layout="fill">
          {(['health', 'reco', 'docs'] as const).map((k) => (
            <SegmentedControlItem key={k} value={k} label={k === 'docs' && isPlan ? T.tabs.plan : T.tabs[k]} />
          ))}
        </SegmentedControl>
        {sections[tab]}
      </VStack>
    ) : (
      <HStack gap={5} vAlign="start">
        <StackItem size="fill" style={{ minWidth: 0 }}>
          <VStack gap={5}>{summary}{sections.health}{sections.reco}{sections.docs}</VStack>
        </StackItem>
        <VStack width={340} style={{ flexShrink: 0, position: 'sticky', top: 'var(--spacing-5)', maxHeight: 'calc(100vh - var(--spacing-10))', overflowY: 'auto' }}>{side}</VStack>
      </HStack>
    );
  }
  return (
    <VStack gap={5}>
      <CaseHead />
      {body}
    </VStack>
  );
}
