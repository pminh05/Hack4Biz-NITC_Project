import { Avatar } from '@astryxdesign/core/Avatar';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { vi } from '../copy/vi.ts';
import { useCase } from '../useCase.tsx';
import { useDemo } from './state.ts';

/** Beside the phone frame: who the presenter is playing and their situation. */
export function DemoGuide() {
  const { caseId, role } = useDemo();
  const { item } = useCase();
  const c = vi.demo.cases[caseId];
  const who = `${c.title.charAt(0).toUpperCase()}${c.title.slice(1)} ${c.name}`;
  return (
    <VStack gap={3} maxWidth={420}>
      <Text type="code" color="secondary">{vi.demo.playing}</Text>
      <Card>
        <HStack gap={3} vAlign="center">
          <Avatar name={c.name} size="lg" tooltip={false} />
          <VStack gap={0.5}>
            <Heading level={3}>{who}</Heading>
            <Text>{[vi.demo.roles[role], item?.nganh].filter(Boolean).join(' · ')}</Text>
            {item && <Text type="supporting" color="secondary">{`${item.loai_hinh} · ${item.tinh_thanh}`}</Text>}
          </VStack>
        </HStack>
      </Card>
      <Card>
        <VStack gap={1}>
          <Text type="code" color="secondary">{vi.demo.story}</Text>
          <Text type="large" weight="normal">{c.story}</Text>
        </VStack>
      </Card>
      <Text type="supporting" color="secondary">{vi.demo.hint}</Text>
    </VStack>
  );
}
