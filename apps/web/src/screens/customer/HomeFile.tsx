import type { CaseStatus } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { ArrowRight, Building2, Check, FileText, ListChecks, Send, ShieldAlert } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { dm, dmy, pct } from '../../lib/format.ts';
import { usePersona } from '../../lib/persona.ts';
import { plainWho } from '../../lib/plain.ts';
import { useTicks } from '../../lib/stored.ts';
import { fill } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { useCase } from '../../useCase.tsx';
import { Callout, Ink, type Tone } from './bits.tsx';
import { CHECK, fileOf, type Blocker, type FileAction, type FileLevel, type FileView } from './fileView.ts';
import { Bullets, IconChip } from './PlanParts.tsx';
import { actsOf, type Dossier } from './planView.ts';
import type { ForecastView } from './useForecast.ts';
import { useDocTicks } from './usePlan.ts';

const copy = vi.app.home.file;
const TONE: Record<FileLevel, Tone> = { not: 'warning', near: 'info', ready: 'success' };

/** The big line: the level, or what the plan or the forecast says when there is no file to send. */
function headOf(f: FileView, h: string): { text: string; tone?: Tone; why: string } {
  const missing = f.items.length - f.done;
  if (f.kind === 'plan') return { text: fill(copy.planHead, { done: f.done, total: f.items.length }), why: fill(copy.count.plan, { h }) };
  if (f.kind === 'none') return { text: copy.noNeed, tone: 'success', why: copy.why.none };
  const level = f.level!;
  const why = f.blockers.length ? fill(copy.why.blocked, { n: f.blockers.length })
    : level === 'ready' ? (f.due ? fill(copy.why.ready, { date: dmy(f.due) }) : copy.why.readyNoDate)
      : missing ? fill(copy.why.missing, { n: missing })
        : copy.why.baseDone;
  return { text: copy.levels[level], tone: TONE[level], why };
}

const blockText = (b: Blocker) =>
  b.k === 'loss' ? fill(copy.block.loss, { gm: pct(b.gm ?? 0), opex: pct(b.opexR ?? 0) }) : fill(copy.block[b.k], { n: b.n });

/** One of the three next steps, with the button that does it here. */
function ActionRow({ a, onDoc, onAct }: { a: FileAction; onDoc: (k: string) => void; onAct: (k: string) => void }) {
  const { href } = useDemo();
  const { h, H } = usePersona();
  // The submit row names its date in the title already.
  const due = a.due && a.kind !== 'submit' && <Text type="supporting" weight="medium" color="inherit">{fill(copy.before, { date: dm(a.due) })}</Text>;
  let icon = FileText, label: string, desc: ReactNode, end: ReactNode;
  if (a.kind === 'doc') {
    label = fill(copy.doc, { name: a.title.charAt(0).toLowerCase() + a.title.slice(1) });
    desc = plainWho(a.who, h, H);
    end = <Button size="sm" label={copy.markDoc} onClick={() => onDoc(a.key)} />;
  } else if (a.kind === 'act') {
    icon = ListChecks;
    label = a.title;
    desc = <>{a.detail}{a.amount && <> · <Num value={a.amount} label={a.title} /></>}</>;
    end = <Button size="sm" label={copy.markAct} onClick={() => onAct(a.key)} />;
  } else {
    icon = Send;
    label = fill(copy.submit, { date: dmy(a.due) });
    desc = copy.submitSub;
    end = <Button size="sm" variant="primary" label={copy.openDocs} href={href('/app/docs')} />;
  }
  return (
    <ListItem
      align="start"
      startContent={<IconChip icon={icon} tone={a.kind === 'submit' ? 'success' : 'warning'} />}
      label={<Text weight="medium" textWrap="pretty">{label}</Text>}
      description={
        <VStack gap={0.5}>
          <Text type="supporting" color="secondary" textWrap="pretty">{desc}</Text>
          {due && <Ink tone="warning">{due}</Ink>}
        </VStack>
      }
      endContent={end}
    />
  );
}

/** Every item of the file with its state: done, the bank gets it, or still to bring. */
function AllItems({ f }: { f: FileView }) {
  const [isOpen, setOpen] = useState(false);
  const { h, H } = usePersona();
  return (
    <Collapsible
      isOpen={isOpen}
      onOpenChange={setOpen}
      trigger={<Text type="supporting" weight="medium">{fill(copy.count[f.kind === 'loan' ? 'loan' : 'base'], { done: f.done, total: f.items.length })}</Text>}
    >
      <List density="compact" edge="flush">
        {f.items.map((i) => (
          <ListItem
            key={i.key}
            startContent={<IconChip icon={i.byBank ? Building2 : i.isDone ? Check : FileText} tone={i.isDone ? 'success' : 'warning'} />}
            label={<Text textWrap="pretty">{i.key === CHECK ? copy.check : i.name}</Text>}
            description={i.key !== CHECK && <Text type="supporting" color="secondary">{i.byBank ? copy.bank : plainWho(i.who, h, H)}</Text>}
          />
        ))}
      </List>
    </Collapsible>
  );
}

/**
 * "Hồ sơ của anh/chị": the level, what holds it back, the next three things to do [ASM §2-Q5] [ASM §AppC-N6].
 * Ticks are kept per case and run, the same ones Giấy tờ and the no-loan plan use.
 */
export function FileCard({ view, status, dossier, runId }: { view: ForecastView; status: CaseStatus; dossier: Dossier | null; runId: string | null }) {
  const { caseId } = useCase();
  const { href } = useDemo();
  const { h } = usePersona();
  const { isTicked, toggle } = useDocTicks(null, caseId, runId ?? undefined);
  const [isDone, toggleAct] = useTicks(`biz.acts.${caseId}.${runId}`);
  const acts = dossier && status === 'approved' ? actsOf(dossier, view) : [];
  const f = fileOf({ status, base: view.baseDocs, dossier, acts, isTicked, isDone, metrics: view.an });
  const head = headOf(f, h);
  const total = f.items.length;
  const count = f.kind === 'plan' ? head.text : fill(copy.count[f.kind], { done: f.done, total });
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Text type="overline">{fill(copy.title[f.kind], { h })}</Text>
          <Ink tone={head.tone}>
            <Text size="2xl" weight="semibold" color={head.tone ? 'inherit' : undefined}>{head.text}</Text>
          </Ink>
          <Text color="secondary" textWrap="pretty">{head.why}</Text>
        </VStack>
        {total > 0 && <ProgressBar label={count} isLabelHidden value={f.done} max={total} variant={f.level === 'ready' || f.kind === 'none' ? 'success' : 'accent'} />}
        {f.kind !== 'plan' && <AllItems f={f} />}
        {f.blockers.length > 0 && (
          <Callout tone="warning" isCompact icon={<Icon icon={ShieldAlert} size="md" />}>
            <Text weight="semibold" color="inherit">{copy.blockTitle}</Text>
            <Bullets items={f.blockers.map(blockText)} />
          </Callout>
        )}
        <VStack gap={1}>
          <Text weight="semibold">{copy.todo}</Text>
          {f.actions.length ? (
            <List hasDividers edge="flush">
              {f.actions.map((a) => <ActionRow key={a.key} a={a} onDoc={toggle} onAct={toggleAct} />)}
            </List>
          ) : (
            <Text color="secondary">{fill(copy.todoNone, { h })}</Text>
          )}
          <HStack justify="between" gap={2} wrap="wrap">
            {f.more > 0 && <Text type="supporting" color="secondary">{fill(copy.more, { n: f.more })}</Text>}
            {status === 'approved' && dossier && (
              <Link href={href('/app/docs')} color="primary" hasUnderline weight="medium">
                <HStack as="span" gap={1} vAlign="center">
                  {copy.seeAll}
                  <Icon icon={ArrowRight} size="sm" />
                </HStack>
              </Link>
            )}
          </HStack>
        </VStack>
      </VStack>
    </Card>
  );
}
