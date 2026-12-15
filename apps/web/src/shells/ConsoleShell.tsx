import { AppShell } from '@astryxdesign/core/AppShell';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { HStack } from '@astryxdesign/core/HStack';
import { Section } from '@astryxdesign/core/Section';
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Suspense } from 'react';
import { vi } from '../copy/vi.ts';
import { DemoBar } from '../demo/DemoBar.tsx';
import { PHONE_QUERY, useDemo } from '../demo/state.ts';
import { Disclaimer } from '../parts/Disclaimer.tsx';
import { Logo } from '../parts/Logo.tsx';
import { PageHeader } from '../parts/PageHeader.tsx';
import { ServerBanner } from '../parts/ServerBanner.tsx';
import { SCREENS, type ConsoleScreenDef } from '../routes.ts';
import { ScreenContext } from '../screens/context.ts';
import { Loading } from '../screens/customer/States.tsx';
import { useCase } from '../useCase.tsx';

/** The five protections, always in view for the RM and operations [ASM §6.4]. */
function Guards() {
  return (
    <Section variant="muted" padding={3}>
      <VStack gap={2}>
        <Text type="code" color="secondary">{vi.console.guardsTitle}</Text>
        {vi.console.guards.map(([code, text]) => (
          <HStack key={code} gap={2}>
            <Text type="code" color="accent">{code}</Text>
            <Text type="supporting">{text}</Text>
          </HStack>
        ))}
      </VStack>
    </Section>
  );
}

function ConsoleNav({ screen }: { screen: ConsoleScreenDef }) {
  const { role, caseId, href } = useDemo();
  const { cases } = useCase();
  const user = role === 'ops' ? vi.console.users.ops : vi.console.users.rm;
  const pending = cases.filter((c) => c.status === 'pending').length;
  const mine = SCREENS.filter((s): s is ConsoleScreenDef => s.shell === 'console' && s.roles.includes(role));
  return (
    <SideNav
      aria-label={vi.console.nav}
      header={
        <HStack gap={2} vAlign="center" paddingInline={2}>
          <Logo />
          <Token label={vi.console.badge} size="sm" />
        </HStack>
      }
      topContent={
        <HStack gap={2} vAlign="center" padding={2}>
          <Avatar name={user.name} size="md" tooltip={false} />
          <VStack gap={0}>
            <Text weight="semibold">{user.name}</Text>
            <Text type="supporting" color="secondary">{user.role}</Text>
          </VStack>
        </HStack>
      }
      footer={<Guards />}
    >
      <SideNavSection title={vi.console.nav} isHeaderHidden>
        {mine.map((s) => (
          <SideNavItem
            key={s.key}
            label={s.title}
            icon={s.icon}
            href={href(s.path)}
            isSelected={s.key === screen.key}
            endContent={s.key === 'queue' ? pending > 0 && <Badge label={String(pending)} variant="warning" /> : s.key === 'case' ? <Text type="code" color="secondary">{caseId}</Text> : undefined}
          />
        ))}
      </SideNavSection>
    </SideNav>
  );
}

/** Console for the VPBank RM and operations: left rail (a top bar with a drawer on a phone), page header. */
export function ConsoleShell({ screen }: { screen: ConsoleScreenDef }) {
  const { bar } = useDemo();
  const isPhone = useMediaQuery(PHONE_QUERY);
  return (
    <ScreenContext.Provider value={screen}>
      <AppShell banner={bar ? <DemoBar /> : undefined} sideNav={<ConsoleNav screen={screen} />} contentPadding={isPhone ? 4 : 8} height="auto" variant="wash">
        <VStack gap={6} maxWidth={1240}>
          <ServerBanner />
          <PageHeader {...vi.console.heads[screen.key]} />
          <Suspense fallback={<Loading />}>
            <screen.Component />
          </Suspense>
          <Disclaimer />
        </VStack>
      </AppShell>
    </ScreenContext.Provider>
  );
}
