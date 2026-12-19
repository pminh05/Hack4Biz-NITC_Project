import { nameOf, type PortfolioRow } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { z } from 'zod';
import { ui } from '../../copy/index.ts';
import { CASE_IDS, useDemo, type CaseId } from '../../demo/state.ts';
import { dm, short } from '../../lib/format.ts';
import { fill } from '../../lib/tpl.tsx';
import { persona } from '../../lib/words.ts';
import { useNotify } from '../../parts/Toast.tsx';
import { LevelToken, mainReason } from './Attention.tsx';

// One portfolio customer as the RM sees it, shared by Danh mục and Tổng quan: who (the persona for the demo's seven,
// industry and province for everyone else, never a name or an id [ASM §6.4-P4]), the main reason, and the action.

export type Row = z.infer<typeof PortfolioRow>;
const T = ui.console.queue;
const A = ui.console.attention;

export const isDemo = (id: string): id is CaseId => (CASE_IDS as readonly string[]).includes(id);

/** The persona for the demo's seven; industry and province for everyone else. */
export function Who({ r }: { r: Row }) {
  const demo = isDemo(r.case_id);
  return (
    <VStack gap={0}>
      <Text weight="medium">{demo ? persona(r.case_id) : nameOf('industry', r.nganh)}</Text>
      <Text type="supporting" color="secondary">{demo ? `${nameOf('industry', r.nganh)} · ${nameOf('province', r.tinh_thanh)}` : `${nameOf('province', r.tinh_thanh)} · ${fill(T.rev, { rev: short(r.rev12) })}`}</Text>
    </VStack>
  );
}

/** The demo's seven open for review; anyone else is a call to invite them. */
export function Action({ r, size = 'sm' }: { r: Row; size?: 'sm' | 'md' }) {
  const { set } = useDemo();
  const notify = useNotify();
  if (isDemo(r.case_id)) {
    return <Button label={T.open} tooltip={T.openCase(persona(r.case_id))} size={size} onClick={() => set({ caseId: r.case_id as CaseId }, '/console/case')} />;
  }
  return <Button label={T.invite} tooltip={T.inviteTip} size={size} variant="ghost" onClick={() => notify.info(T.invited)} />;
}

export const Reason = ({ r }: { r: Row }) => (
  <VStack gap={0}>
    <Text textWrap="pretty">{mainReason(r.attention)}</Text>
    {!r.attention.full && <Text type="supporting" color="secondary">{A.noCic}</Text>}
  </VStack>
);

/** A customer on a phone: who, the level and the main reason, when cash runs short, the action. */
export function RowCard({ r }: { r: Row }) {
  return (
    <Card padding={4}>
      <VStack gap={2}>
        <HStack justify="between" vAlign="start" gap={2}>
          <Who r={r} />
          <LevelToken level={r.attention.level} />
        </HStack>
        <Reason r={r} />
        <HStack justify="between" vAlign="center" gap={2}>
          <Text type="supporting" color="secondary">{`${T.cols.from}: ${r.shortFrom ? dm(r.shortFrom) : T.noShort} · ${T.cols.need}: ${r.need > 0 ? short(r.need) : T.noShort}`}</Text>
          <Action r={r} size="md" />
        </HStack>
      </VStack>
    </Card>
  );
}
