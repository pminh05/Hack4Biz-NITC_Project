import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Spinner } from '@astryxdesign/core/Spinner';
import { StackItem } from '@astryxdesign/core/Stack';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useState, type ReactNode } from 'react';
import { vi } from '../../../copy/vi.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { useApiData, useCase } from '../../../useCase.tsx';
import { StatusToken, usePoll } from '../Tokens.tsx';
import { DecisionCard } from './DecisionCard.tsx';
import { DocsSection } from './DocsSection.tsx';
import { HealthSection } from './HealthSection.tsx';
import { Preview } from './Preview.tsx';
import { RecoSection } from './RecoSection.tsx';

// RM › Duyệt lời tư vấn. Two columns: the analysis on the left, the decision card on the right, pinned while
// the page scrolls. On a phone the decision comes first and the analysis splits into three tabs, as in
// ref/prototype (RM-Review-mobile) [ASM §6.4-P1], [ASM §AppC-N12].

const T = vi.console.review;
const HAS_RUN = ['draft', 'pending', 'approved', 'returned'];
type Part = 'health' | 'reco' | 'docs';

function CaseHead() {
  const { caseId, item } = useCase();
  const tag = (vi.demo.cases as Record<string, { tag: string }>)[caseId]?.tag ?? '';
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Heading level={3}>{`${caseId} ${tag} · ${item?.nganh ?? ''}`}</Heading>
        {item && <StatusToken status={item.status} />}
        {item && <Token label={vi.console.queue.scope[item.pham_vi_tu_van]} size="sm" />}
      </HStack>
      {item && <Text color="secondary">{`${item.loai_hinh} · ${item.tinh_thanh} · ${item.sme_id}`}</Text>}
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
        <ProgressBar label={T.wait.progress} value={step} max={10} hasValueLabel formatValueLabel={(v) => T.wait.step(v, name ? vi.console.trace.names[name] : '')} />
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
  if (!item) body = loading ? <Spinner /> : <EmptyState title={vi.errors.NOT_FOUND} isCompact />;
  else if (status === 'running') body = <Running runId={item.runId} />;
  else if (!ready) body = <EmptyState title={T.wait[status === 'consented' ? 'consented' : 'none']} isCompact />;
  else if (error) body = <Banner status="error" title={error.message} collapsible={false} />;
  else if (!h || !d || d.caseId !== caseId) body = <Spinner />;
  else {
    const isPlan = !['borrow', 'partial'].includes(d.type);
    const sections: Record<Part, ReactNode> = { health: <HealthSection h={h} />, reco: <RecoSection d={d} h={h} />, docs: <DocsSection d={d} h={h} /> };
    const side = (
      <VStack gap={4}>
        <DecisionCard key={d.runId} runId={d.runId} status={item.status} rmNote={d.rmNote} suggestion={d.draft?.rmNote} hasFlag={item.hasFlag} />
        <Preview d={d} weeks={h.forecast.weeks} />
      </VStack>
    );
    body = isPhone ? (
      <VStack gap={5}>
        {side}
        <TabList value={tab} onChange={(v) => setTab(v as Part)} hasDivider aria-label={T.tabsLabel}>
          {(['health', 'reco', 'docs'] as const).map((k) => (
            <Tab key={k} value={k} label={k === 'docs' && isPlan ? T.tabs.plan : T.tabs[k]} />
          ))}
        </TabList>
        {sections[tab]}
      </VStack>
    ) : (
      <HStack gap={6} vAlign="start">
        <StackItem size="fill" style={{ minWidth: 0 }}>
          <VStack gap={8}>{sections.health}{sections.reco}{sections.docs}</VStack>
        </StackItem>
        <VStack width={360} style={{ flexShrink: 0, position: 'sticky', top: 'var(--spacing-6)', maxHeight: 'calc(100vh - var(--spacing-12))', overflowY: 'auto' }}>{side}</VStack>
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
