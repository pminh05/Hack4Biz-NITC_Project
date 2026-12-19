import { Icon } from '@astryxdesign/core/Icon';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { ui } from '../copy/index.ts';

/** [ASM §6.4-P2] Advice only: never a credit decision. Both shells show it on every screen. */
export function Disclaimer() {
  return (
    <HStack gap={1.5} vAlign="center" role="note">
      <Icon icon="info" size="sm" color="secondary" />
      <Text type="supporting" color="secondary">
        {ui.disclaimer}
      </Text>
    </HStack>
  );
}
