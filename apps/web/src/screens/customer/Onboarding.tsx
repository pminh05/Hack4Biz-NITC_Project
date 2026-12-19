import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { ui, type AppScreen } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { fill } from '../../lib/tpl.tsx';
import { usePhoneApp } from '../../lib/persona.ts';

/** "Bước 2/3": a back button, three bars, the step count. */
function Steps({ step, back }: { step: 1 | 2 | 3; back?: AppScreen }) {
  const { href } = useDemo();
  const label = fill(ui.app.step, { n: step });
  return (
    <HStack gap={3} vAlign="center">
      {back && <IconButton label={ui.app.back} icon={<Icon icon={ChevronLeft} />} href={href(`/app/${back}`)} />}
      <StackItem size="fill">
        <HStack gap={1.5} aria-hidden>
          {[1, 2, 3].map((n) => (
            <StackItem key={n} size="fill">
              <ProgressBar label={label} isLabelHidden value={n <= step ? 100 : 0} />
            </StackItem>
          ))}
        </HStack>
      </StackItem>
      <Text type="supporting" color="secondary">{label}</Text>
    </HStack>
  );
}

/** The headline block of an onboarding screen. */
export function Lead({ title, sub, isCentered }: { title: string; sub: string; isCentered?: boolean }) {
  const justify = isCentered ? 'center' : 'start';
  return (
    <VStack gap={2}>
      <Heading level={1} justify={justify}>{title}</Heading>
      <Text color="secondary" justify={justify} textWrap="pretty">{sub}</Text>
    </VStack>
  );
}

/**
 * Frame of the four onboarding screens: plain on a phone, a centred card on the web (max 560 wide).
 * `gap` is the prototype's space between blocks: 16 px on Chào mừng, 20 px elsewhere.
 */
export function Onboarding({ step, back, gap = 5, children }: { step?: 1 | 2 | 3; back?: AppScreen; gap?: 4 | 5; children: ReactNode }) {
  const isPhone = usePhoneApp();
  const body = (
    <VStack gap={gap}>
      {step && <Steps step={step} back={back} />}
      {children}
    </VStack>
  );
  if (isPhone) return body;
  return (
    <HStack justify="center">
      <Card width="100%" maxWidth={560} padding={8} elevation="low">
        {body}
      </Card>
    </HStack>
  );
}
