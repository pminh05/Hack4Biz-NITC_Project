import type { TracedItem } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { ChatComposer, ChatMessage, ChatMessageBubble, ChatMessageList } from '@astryxdesign/core/Chat';
import { Divider } from '@astryxdesign/core/Divider';
import { Drawer } from '@astryxdesign/core/Drawer';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { Menu, Sparkles, SquarePen, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { ui } from '../../copy/index.ts';
import { Disclaimer } from '../../parts/Disclaimer.tsx';
import { useDemo } from '../../demo/state.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona, usePhoneApp } from '../../lib/persona.ts';
import { bizOf, plainTrace } from '../../lib/plain.ts';
import { fill } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { Num } from '../../parts/Num.tsx';
import { useNotify } from '../../parts/Toast.tsx';
import { navigate, useLocation } from '../../router.tsx';
import { useCase } from '../../useCase.tsx';
import { ContextAside, MoreChips, QuickQuestions, Seeing, Starters, type Question } from './AskParts.tsx';
import { Ink, Pill } from './bits.tsx';
import { useApprovedDossier } from './HomeSide.tsx';
import { Locked } from './States.tsx';
import { figuresFor, useAsk, type Turn } from './useAsk.ts';
import { useForecast } from './useForecast.ts';

const copy = ui.app.ask;
const avatar = <Bizziz {...stateFor('overview')} size={28} />;
/** The prototype's side columns on the web: quick questions on the left, the figures on the right. */
const LEFT_W = 232;
const RIGHT_W = 272;

/** Under an answer: "Câu trả lời mẫu" when the code-written sentence answered, and the figures it used [ASM §6.4-P5]. */
function Meta({ turn, items }: { turn: Turn; items: TracedItem[] }) {
  const figs = figuresFor(turn.ids, items);
  if (!turn.isTemplate && !figs.length) return null;
  return (
    <HStack gap={2} wrap="wrap" vAlign="center">
      {turn.isTemplate && <Token size="sm" color="gray" label={copy.template} description={copy.templateHint} />}
      {figs.length > 0 && <Text type="supporting" color="secondary">{copy.numbers}</Text>}
      {figs.map((x) => (
        <Text key={x.key} type="supporting" hasTabularNumbers>
          <Num value={x.value} label={x.label} />
        </Text>
      ))}
    </HStack>
  );
}

/** Bizziz's greeting, the turns so far, the question in flight; the starters while the chat is empty. */
function Messages({ turns, pending, items, empty }: { turns: Turn[]; pending: string | null; items: TracedItem[]; empty: ReactNode }) {
  const { h, H, who, isOwner } = usePersona();
  return (
    <VStack gap={4}>
      <ChatMessageList align="top" gap={4}>
        <ChatMessage sender="assistant" avatar={avatar} name={copy.name}>
          <ChatMessageBubble>{fill(isOwner ? copy.hello : copy.helloAccountant, { h, H, who })}</ChatMessageBubble>
        </ChatMessage>
        {turns.map((t, i) => (
          <Fragment key={i}>
            <ChatMessage sender="user">
              <ChatMessageBubble>{t.q}</ChatMessageBubble>
            </ChatMessage>
            <ChatMessage sender="assistant" avatar={avatar} name={copy.name}>
              <ChatMessageBubble metadata={<Meta turn={t} items={items} />}>{t.isError ? <Ink tone="error">{t.a}</Ink> : t.a}</ChatMessageBubble>
            </ChatMessage>
          </Fragment>
        ))}
        {pending && (
          <>
            <ChatMessage sender="user">
              <ChatMessageBubble>{pending}</ChatMessageBubble>
            </ChatMessage>
            <ChatMessage sender="assistant" avatar={<Bizziz {...stateFor('answering')} size={28} />} name={copy.name}>
              <ChatMessageBubble>
                <Text color="secondary">{copy.thinking}</Text>
              </ChatMessageBubble>
            </ChatMessage>
          </>
        )}
      </ChatMessageList>
      {!turns.length && !pending && empty}
    </VStack>
  );
}

/**
 * Hỏi Bizziz: six suggested questions (the last three open once the RM approved the advice), free questions,
 * Bizziz thinking while it reads the figures [ASM §2-Q1…Q5] [ASM §6.4-P1]. The web has the questions on the left
 * and the figures Bizziz reads on the right; a phone keeps both in a drawer.
 */
export function Ask() {
  useLanding('ask');
  const isPhone = usePhoneApp();
  const { search } = useLocation();
  const { href } = useDemo();
  const { item } = useCase();
  const notify = useNotify();
  const { status, lock, view, runId } = useForecast();
  const dossier = useApprovedDossier(status);
  const { turns, pending, ask, reset } = useAsk(runId);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const isOpen = status === 'approved';
  const asked = new Set(turns.map((t) => t.q));
  const questions: Question[] = copy.questions.map((text, i) => ({ i, text, hint: copy.hints[i]!, isOpen: i < 3 || isOpen, isAsked: asked.has(text) }));
  const pick = (i: number) => {
    setDrawerOpen(false);
    if (questions[i]!.isOpen) void ask(copy.questions[i]!);
    else notify.info(copy.lockedToast);
  };
  const startOver = () => {
    setDrawerOpen(false);
    reset();
  };
  // A chip on Tổng quan or Phương án opens this screen with ?q=1…6: ask it once, then drop it from the URL.
  const askedUrl = useRef('');
  const q = Number(new URLSearchParams(search).get('q'));
  useEffect(() => {
    if (!status || !runId || lockOrRunning(status) || !(q >= 1 && q <= 6) || askedUrl.current === search) return;
    askedUrl.current = search;
    navigate(href('/app/ask'), { replace: true });
    pick(q - 1);
  }, [q, status, runId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Keep the newest answer and the composer in view as the chat grows (not on arrival: the page stays at its top).
  const end = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!turns.length && !pending) return;
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
    end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [turns.length, pending]);
  if (lock) return <VStack gap={6}><Locked /><Disclaimer /></VStack>;
  const items: TracedItem[] = [
    ...(view?.kpis ?? []),
    ...(view && dossier ? dossier.kpis.map((k) => ({ ...k, value: plainTrace(k.value, ui.app.caseRows) })) : []),
  ];
  const biz = item ? bizOf(item).industry : '';
  const isBusy = !!pending;
  const composer = <ChatComposer density="compact" onSubmit={(v) => void ask(v)} placeholder={copy.placeholder} isDisabled={isBusy || !runId} />;
  const foot = <Text type="supporting" color="secondary" justify="center" textWrap="pretty">{copy.foot}</Text>;
  const more = turns.length > 0 && <MoreChips questions={questions} onPick={pick} isBusy={isBusy} isRow={isPhone} />;
  const messages = <Messages turns={turns} pending={pending} items={items} empty={<Starters questions={questions} onPick={pick} isPhone={isPhone} />} />;

  if (isPhone) {
    return (
      <VStack gap={4}>
        <HStack gap={2} vAlign="center">
          <IconButton label={copy.openDrawer} icon={<Icon icon={Menu} />} onClick={() => setDrawerOpen(true)} />
          <Bizziz {...stateFor(pending ? 'answering' : 'overview')} size={32} />
          <StackItem size="fill">
            <VStack gap={0}>
              <Text weight="semibold">{copy.title}</Text>
              <Text type="supporting" color="secondary">{copy.subPhone}</Text>
            </VStack>
          </StackItem>
          <IconButton label={copy.newChat} icon={<Icon icon={SquarePen} />} onClick={startOver} />
        </HStack>
        {messages}
        <VStack
          gap={2}
          paddingBlock={3}
          ref={end}
          style={{ position: 'sticky', bottom: 0, zIndex: 1, background: 'var(--color-background-body)', borderTop: '1px solid var(--color-border)' }}
        >
          {more}
          {composer}
          {foot}
        </VStack>
        <Drawer isOpen={isDrawerOpen} onOpenChange={setDrawerOpen} label={copy.drawer} side="start" width={340}>
          <VStack gap={4}>
            <HStack justify="between" vAlign="center" gap={2}>
              <Heading level={3}>{copy.title}</Heading>
              <IconButton label={copy.closeDrawer} icon={<Icon icon={X} />} variant="ghost" onClick={() => setDrawerOpen(false)} />
            </HStack>
            <QuickQuestions questions={questions} onPick={pick} onNew={startOver} isBusy={isBusy} />
            {view && (
              <Card padding={4}>
                <Seeing view={view} dossier={dossier} biz={biz} hasDate={false} />
              </Card>
            )}
          </VStack>
        </Drawer>
      </VStack>
    );
  }

  return (
    <HStack gap={5} vAlign="stretch" style={{ height: 'calc(100dvh - 168px)', minHeight: 560 }}>
      <StackItem style={{ width: LEFT_W, flexShrink: 0 }} isScrollable>
        <QuickQuestions questions={questions} onPick={pick} onNew={startOver} isBusy={isBusy} />
      </StackItem>
      <StackItem size="fill">
        <Card padding={0} height="100%">
          <VStack gap={0} role="region" aria-label={copy.chat} style={{ height: '100%' }}>
            <HStack gap={3} vAlign="center" paddingInline={5} paddingBlock={3}>
              <Bizziz {...stateFor(pending ? 'answering' : 'overview')} size={36} />
              <StackItem size="fill">
                <VStack gap={0}>
                  <Text weight="semibold">{copy.name}</Text>
                  <Text type="supporting" color="secondary">{copy.sub}</Text>
                </VStack>
              </StackItem>
              <Pill tone="accent" icon={<Icon icon={Sparkles} size="xsm" color="inherit" />}>{copy.ai}</Pill>
            </HStack>
            <Divider />
            <StackItem size="fill" isScrollable ref={scroller}>
              <VStack paddingInline={6} paddingBlock={5}>{messages}</VStack>
            </StackItem>
            <Divider />
            <VStack gap={2} paddingInline={5} paddingBlock={3} ref={end}>
              {more}
              {composer}
              {foot}
            </VStack>
          </VStack>
        </Card>
      </StackItem>
      <StackItem style={{ width: RIGHT_W, flexShrink: 0 }} isScrollable>
        {view && <ContextAside view={view} dossier={dossier} biz={biz} />}
      </StackItem>
    </HStack>
  );
}

const lockOrRunning = (s: string) => s === 'none' || s === 'consented' || s === 'running';
