import type { TracedNumber } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Check, ChevronRight, Lock, MessageSquare, Plus, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { ui } from '../../copy/index.ts';
import { dmy } from '../../lib/format.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import type { Dossier } from './planView.ts';
import type { ForecastView } from './useForecast.ts';

// The pieces around the chat on Hỏi Bizziz: the quick questions, the figures Bizziz is reading, the starters.

const copy = ui.app.ask;

/** One suggested question: its index, whether it is open (the last three wait for the RM), whether it was asked. */
export type Question = { i: number; text: string; hint: string; isOpen: boolean; isAsked: boolean };

/** "Cuộc trò chuyện mới", then the six questions; an asked one is marked, a locked one shows a lock. */
export function QuickQuestions({ questions, onPick, onNew, isBusy }: { questions: Question[]; onPick: (i: number) => void; onNew: () => void; isBusy: boolean }) {
  const isLocked = questions.some((q) => !q.isOpen);
  return (
    <VStack gap={3}>
      <Button width="100%" icon={<Icon icon={Plus} size="sm" />} label={copy.newChat} onClick={onNew} />
      <VStack gap={1}>
        <Text type="overline">{copy.quick}</Text>
        <List density="compact" edge="flush">
          {questions.map((q) => (
            <ListItem
              key={q.i}
              align="first-line"
              isSelected={q.isAsked && q.isOpen}
              isDisabled={isBusy && q.isOpen}
              onClick={() => onPick(q.i)}
              startContent={<Icon icon={q.isOpen ? MessageSquare : Lock} size="sm" color={q.isOpen ? 'secondary' : 'disabled'} />}
              label={<Text color={q.isOpen ? 'primary' : 'secondary'} textWrap="pretty">{q.text}</Text>}
            />
          ))}
        </List>
      </VStack>
      {isLocked && <Text type="supporting" color="secondary" textWrap="pretty">{copy.lockedNote}</Text>}
    </VStack>
  );
}

/** A label and a figure, with a line under the figure when there is one. */
function Kv({ k, v, sub }: { k: string; v: ReactNode; sub?: string }) {
  return (
    <ListItem
      align="start"
      label={<Text type="supporting" color="secondary">{k}</Text>}
      endContent={
        <VStack gap={0} hAlign="end">
          <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers>{v}</Text>
          {sub && <Text type="supporting" color="secondary">{sub}</Text>}
        </VStack>
      }
    />
  );
}

/** "Bizziz đang xem": the business, the date of the figures, four figures and the plan's state. */
export function Seeing({ view, dossier, biz, hasDate = true }: { view: ForecastView; dossier: Dossier | null; biz: string; hasDate?: boolean }) {
  const { num, plain, f } = view;
  const n = (k: 'b0' | 'minB' | 'buffer', label: string) => {
    const x: TracedNumber | null = num(k);
    return x ? <Num value={x} label={label} /> : '—';
  };
  const low = f.minB < 0 ? copy.ctx.lowNeg : copy.ctx.low;
  return (
    <VStack gap={0.5}>
      <Text type="overline">{copy.seeing}</Text>
      <VStack gap={0} paddingBlockStart={1}>
        <Text weight="semibold">{biz}</Text>
        {hasDate && <Text type="supporting" color="secondary">{fill(copy.asOf, { date: dmy(view.assess) })}</Text>}
      </VStack>
      <List hasDividers density="compact" edge="flush">
        <Kv k={copy.ctx.b0} v={n('b0', copy.ctx.b0)} />
        <Kv k={low} v={n('minB', low)} sub={fill(copy.ctx.week, { range: plain.wkRange(f.minWeek) })} />
        <Kv k={copy.ctx.buffer} v={n('buffer', copy.ctx.buffer)} />
        <Kv k={copy.ctx.plan} v={dossier ? ui.app.home.types[dossier.type] : copy.ctx.waiting} />
      </List>
    </VStack>
  );
}

/** The web's right column: what Bizziz reads, where the figures come from, and what it will not do. */
export function ContextAside({ view, dossier, biz }: { view: ForecastView; dossier: Dossier | null; biz: string }) {
  return (
    <VStack gap={3}>
      <Card padding={4}>
        <Seeing view={view} dossier={dossier} biz={biz} />
      </Card>
      <Card padding={4}>
        <VStack gap={2}>
          <Text type="overline">{copy.sourcesTitle}</Text>
          {copy.sources.map((s) => (
            <HStack key={s} gap={2} vAlign="center">
              <Icon icon={Check} size="sm" color="success" />
              <Text type="supporting" color="primary">{s}</Text>
            </HStack>
          ))}
        </VStack>
      </Card>
      <HStack gap={2} vAlign="start" padding={3} style={{ background: 'var(--vona-iris-subtle)', borderRadius: 'var(--radius-container)' }}>
        <Icon icon={ShieldCheck} size="sm" color="accent" />
        <Text type="supporting" color="primary" textWrap="pretty">{copy.guard}</Text>
      </HStack>
    </VStack>
  );
}

/** The first questions to tap on an empty chat: two columns on the web, rows with a chevron on a phone. */
export function Starters({ questions, onPick, isPhone }: { questions: Question[]; onPick: (i: number) => void; isPhone: boolean }) {
  const { H, isOwner } = usePersona();
  const shown = questions.filter((q) => q.isOpen).slice(0, 4);
  if (isPhone) {
    return (
      <VStack gap={2}>
        <Text type="supporting" color="secondary">{isOwner ? fill(copy.whatToAsk, { H }) : copy.whatToAskAccountant}</Text>
        {shown.map((q) => (
          <ClickableCard key={q.i} label={q.text} padding={3} onClick={() => onPick(q.i)}>
            <HStack gap={3} vAlign="center">
              <StackItem size="fill">
                <VStack gap={0}>
                  <Text weight="semibold">{q.text}</Text>
                  <Text type="supporting" color="secondary">{q.hint}</Text>
                </VStack>
              </StackItem>
              <Icon icon={ChevronRight} size="sm" color="secondary" />
            </HStack>
          </ClickableCard>
        ))}
      </VStack>
    );
  }
  return (
    <Grid columns={2} gap={3}>
      {shown.map((q) => (
        <ClickableCard key={q.i} label={q.text} padding={3} onClick={() => onPick(q.i)}>
          <VStack gap={0.5}>
            <Text weight="semibold">{q.text}</Text>
            <Text type="supporting" color="secondary">{q.hint}</Text>
          </VStack>
        </ClickableCard>
      ))}
    </Grid>
  );
}

/** The questions not asked yet, as chips under the chat; a locked one is greyed with a lock. */
export function MoreChips({ questions, onPick, isBusy, isRow }: { questions: Question[]; onPick: (i: number) => void; isBusy: boolean; isRow?: boolean }) {
  const left = questions.filter((q) => !q.isAsked);
  if (!left.length) return null;
  return (
    <HStack gap={2} wrap={isRow ? 'nowrap' : 'wrap'} style={isRow ? { overflowX: 'auto' } : undefined}>
      {left.map((q) => (
        <StackItem key={q.i}>
          <Button
            variant={q.isOpen ? 'pill' : 'ghost'}
            label={q.text}
            endContent={q.isOpen ? undefined : <Icon icon={Lock} size="xsm" />}
            isDisabled={isBusy && q.isOpen}
            onClick={() => onPick(q.i)}
          />
        </StackItem>
      ))}
    </HStack>
  );
}
