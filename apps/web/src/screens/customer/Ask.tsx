import type { TracedItem } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { ChatComposer, ChatMessage, ChatMessageBubble, ChatMessageList } from '@astryxdesign/core/Chat';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { Lock, Sparkles } from 'lucide-react';
import { Fragment, useEffect, useRef } from 'react';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { plainTrace } from '../../lib/plain.ts';
import { fill } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { Num } from '../../parts/Num.tsx';
import { useNotify } from '../../parts/Toast.tsx';
import { navigate, useLocation } from '../../router.tsx';
import { Ink } from './bits.tsx';
import { useApprovedDossier } from './HomeSide.tsx';
import { Locked } from './States.tsx';
import { figuresFor, useAsk, type Turn } from './useAsk.ts';
import { useForecast } from './useForecast.ts';

const copy = vi.app.ask;
const avatar = <Bizziz {...stateFor('overview')} size={32} />;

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

/**
 * Hỏi Bizziz: six suggested questions (the last three open once the RM approved the advice),
 * free questions, Bizziz thinking while it reads the figures [ASM §2-Q1…Q5] [ASM §6.4-P1].
 */
export function Ask() {
  useLanding('ask');
  const { search } = useLocation();
  const { href } = useDemo();
  const { h, H } = usePersona();
  const notify = useNotify();
  const { status, lock, view, runId } = useForecast();
  const dossier = useApprovedDossier(status);
  const { turns, pending, ask } = useAsk(runId);
  const isOpen = status === 'approved';
  const pick = (i: number) => (i < 3 || isOpen ? void ask(copy.questions[i]!) : notify.info(copy.lockedToast));
  // A chip on Tổng quan or Phương án opens this screen with ?q=1…6: ask it once, then drop it from the URL.
  const asked = useRef('');
  // Keep the newest answer and the composer in view as the chat grows.
  const bottom = useRef<HTMLElement>(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [turns.length, pending]);
  const q = Number(new URLSearchParams(search).get('q'));
  useEffect(() => {
    if (!status || !runId || lockOrRunning(status) || !(q >= 1 && q <= 6) || asked.current === search) return;
    asked.current = search;
    navigate(href('/app/ask'), { replace: true });
    pick(q - 1);
  }, [q, status, runId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (lock) return <Locked />;
  const items: TracedItem[] = [
    ...(view?.kpis ?? []),
    ...(view && dossier ? dossier.kpis.map((k) => ({ ...k, value: plainTrace(k.value, vi.app.caseRows) })) : []),
  ];
  return (
    <HStack justify="center">
      <VStack gap={4} width="100%" maxWidth={720}>
        <HStack gap={3} vAlign="center">
          <Bizziz {...stateFor(pending ? 'answering' : 'overview')} size={44} />
          <StackItem size="fill">
            <VStack gap={0}>
              <HStack gap={2} vAlign="center">
                <Heading level={2}>{copy.title}</Heading>
                <Token size="sm" color="purple" label={copy.ai} icon={<Icon icon={Sparkles} size="xsm" />} />
              </HStack>
              <Text type="supporting" color="secondary">{copy.sub}</Text>
            </VStack>
          </StackItem>
        </HStack>
        <ChatMessageList align="top" gap={3}>
          <ChatMessage sender="assistant" avatar={avatar}>
            <ChatMessageBubble>{fill(copy.hello, { h, H })}</ChatMessageBubble>
          </ChatMessage>
          {turns.map((t, i) => (
            <Fragment key={i}>
              <ChatMessage sender="user">
                <ChatMessageBubble>{t.q}</ChatMessageBubble>
              </ChatMessage>
              <ChatMessage sender="assistant" avatar={avatar}>
                <ChatMessageBubble metadata={<Meta turn={t} items={items} />}>{t.isError ? <Ink tone="error">{t.a}</Ink> : t.a}</ChatMessageBubble>
              </ChatMessage>
            </Fragment>
          ))}
          {pending && (
            <>
              <ChatMessage sender="user">
                <ChatMessageBubble>{pending}</ChatMessageBubble>
              </ChatMessage>
              <ChatMessage sender="assistant" avatar={<Bizziz {...stateFor('answering')} size={32} />}>
                <ChatMessageBubble>
                  <Text color="secondary">{copy.thinking}</Text>
                </ChatMessageBubble>
              </ChatMessage>
            </>
          )}
        </ChatMessageList>
        <VStack gap={2} ref={bottom}>
          <Text type="supporting" color="secondary">{copy.suggest}</Text>
          <HStack gap={2} wrap="wrap">
            {copy.questions.map((text, i) => {
              const isLocked = i >= 3 && !isOpen;
              return (
                <Button
                  key={text}
                  size="sm"
                  variant={isLocked ? 'ghost' : 'secondary'}
                  label={text}
                  endContent={isLocked ? <Icon icon={Lock} size="xsm" /> : undefined}
                  isDisabled={!!pending && !isLocked}
                  onClick={() => pick(i)}
                />
              );
            })}
          </HStack>
          {!isOpen && <Text type="supporting" color="secondary">{copy.lockedNote}</Text>}
        </VStack>
        <ChatComposer density="compact" onSubmit={(v) => void ask(v)} placeholder={copy.placeholder} isDisabled={!!pending || !runId} />
        <Text type="supporting" color="secondary" justify="center">{copy.foot}</Text>
      </VStack>
    </HStack>
  );
}

const lockOrRunning = (s: string) => s === 'none' || s === 'consented' || s === 'running';
