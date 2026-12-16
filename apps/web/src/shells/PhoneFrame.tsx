import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Theme } from '@astryxdesign/core/theme';
import { BatteryFull, Signal, Wifi } from 'lucide-react';
import type { ReactNode } from 'react';
import { vonaPhoneTheme } from '../themes/phone.ts';

/** Canvas padding of the phone app's content: 8 on top, 16 at the sides, 28 above the tab bar. */
export const PHONE_PAD = 'var(--spacing-2) var(--spacing-4) var(--spacing-7)';

/** A 390-wide phone screen (inside a 10 px bezel) for the "Điện thoại" demo frame. */
export function PhoneFrame({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <Theme theme={vonaPhoneTheme} mode="light">
      <Card variant="phone" width={410} height={864}>
        <Layout
          height="fill"
          header={
            <LayoutHeader padding={3}>
              <HStack justify="between" vAlign="center" paddingInline={4} aria-hidden>
                <Text weight="semibold">9:41</Text>
                <HStack gap={1} vAlign="center">
                  <Icon icon={Signal} size="sm" />
                  <Icon icon={Wifi} size="sm" />
                  <Icon icon={BatteryFull} size="md" />
                </HStack>
              </HStack>
            </LayoutHeader>
          }
          content={<LayoutContent padding={0}><VStack style={{ padding: PHONE_PAD }}>{children}</VStack></LayoutContent>}
          footer={footer && <LayoutFooter hasDivider padding={1}>{footer}</LayoutFooter>}
        />
      </Card>
    </Theme>
  );
}
