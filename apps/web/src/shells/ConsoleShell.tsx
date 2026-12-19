import { AppShell } from '@astryxdesign/core/AppShell';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Check, ShieldCheck, UserRound } from 'lucide-react';
import { Suspense } from 'react';
import { ui } from '../copy/index.ts';
import { PHONE_QUERY, useDemo } from '../demo/state.ts';
import { Disclaimer } from '../parts/Disclaimer.tsx';
import { Logo } from '../parts/Logo.tsx';
import { PageHeader } from '../parts/PageHeader.tsx';
import { ServerBanner } from '../parts/ServerBanner.tsx';
import { SCREENS, type ConsoleScreenDef } from '../routes.ts';
import { ScreenContext } from '../screens/context.ts';
import { Loading } from '../screens/customer/States.tsx';
import { useCase } from '../useCase.tsx';

const T = ui.shell.console;

/** A round glyph on a tint: the user's seat (Ink) and the protections' shield (green). */
function Glyph({ icon, tone }: { icon: typeof UserRound; tone: 'ink' | 'success' }) {
  const look = tone === 'ink'
    ? { background: 'var(--vona-primary)', color: 'var(--vona-on-primary)', width: 'var(--spacing-9)', height: 'var(--spacing-9)' }
    : { background: 'var(--color-success-muted)', color: 'var(--color-text-success)', width: 'var(--spacing-7)', height: 'var(--spacing-7)' };
  return (
    <HStack hAlign="center" vAlign="center" aria-hidden style={{ ...look, flexShrink: 0, borderRadius: 'var(--radius-full)' }}>
      <Icon icon={icon} size="sm" color="inherit" />
    </HStack>
  );
}

/** A tile on the rail: Paper with a hairline, as the canvas draws the user card and the protections. */
const tile = { padding: 'calc(var(--spacing-5) / 2)', background: 'var(--color-background-body)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-container)' } as const;

/** The five protections of every flow, folded at the foot of the rail [ASM §6.4]. */
function Guards() {
  const n = T.guards.items.length;
  return (
    <VStack style={{ ...tile, padding: 'var(--spacing-1)' }}>
      <Collapsible
        defaultIsOpen={false}
        trigger={
          <HStack gap={2} vAlign="center" paddingInline={1.5} paddingBlock={1}>
            <Glyph icon={ShieldCheck} tone="success" />
            <VStack gap={0}>
              <Text type="supporting" weight="semibold">{T.guards.title}</Text>
              <Text type="supporting" color="secondary">{T.guards.summary(n, n)}</Text>
            </VStack>
          </HStack>
        }
      >
        <VStack as="ul" gap={2} paddingInline={2} paddingBlockEnd={2} paddingBlockStart={1}>
          {T.guards.items.map((text) => (
            <HStack as="li" key={text} gap={2} vAlign="start">
              <Icon icon={Check} size="sm" color="success" />
              <Text type="supporting">{text}</Text>
            </HStack>
          ))}
        </VStack>
      </Collapsible>
    </VStack>
  );
}

/** The screens this role opens, with the queue count and the open case. */
function useNav(screen: ConsoleScreenDef) {
  const { role, caseId, href } = useDemo();
  const { cases } = useCase();
  const pending = cases.filter((c) => c.status === 'pending').length;
  const c = ui.demo.cases[caseId];
  return {
    role,
    pending,
    who: `${c.title} ${c.name}`,
    items: SCREENS.filter((s): s is ConsoleScreenDef => s.shell === 'console' && s.roles.includes(role)).map((s) => ({ ...s, href: href(s.path), isOn: s.key === screen.key })),
  };
}

function ConsoleRail({ screen }: { screen: ConsoleScreenDef }) {
  const { role, pending, who, items } = useNav(screen);
  const user = role === 'ops' ? T.users.ops : T.users.rm;
  return (
    <SideNav
      aria-label={T.nav}
      header={
        // Canvas: wordmark row, then the user card 18 below it.
        <VStack style={{ gap: 'calc(var(--spacing-9) / 2)' }}>
          <HStack gap={2} vAlign="center" paddingInline={2}>
            <Logo />
            <Token label={T.badge} color="ink" size="sm" />
          </HStack>
          <HStack vAlign="center" style={{ ...tile, gap: 'calc(var(--spacing-5) / 2)' }}>
            <Glyph icon={UserRound} tone="ink" />
            <VStack gap={0}>
              <Text type="supporting" weight="semibold" color="primary">{user.name}</Text>
              <Text type="supporting" color="secondary">{user.role}</Text>
            </VStack>
          </HStack>
        </VStack>
      }
      footer={<Guards />}
    >
      <SideNavSection title={T.nav} isHeaderHidden>
        {items.map((s) => (
          <SideNavItem
            key={s.key}
            label={s.title}
            icon={s.icon}
            href={s.href}
            isSelected={s.isOn}
            endContent={s.key === 'queue' ? pending > 0 && <Badge label={String(pending)} variant="warning" /> : s.key === 'case' ? <Text type="supporting" color="secondary">{who}</Text> : undefined}
          />
        ))}
      </SideNavSection>
    </SideNav>
  );
}

/** On a phone: wordmark, who is signed in, then the screens as chips that scroll sideways. */
function PhoneHead({ screen }: { screen: ConsoleScreenDef }) {
  const { role, pending, items } = useNav(screen);
  const user = role === 'ops' ? T.users.ops : T.users.rm;
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center">
        <Logo size="sm" />
        <Token label={T.badge} color="ink" size="sm" />
        <Text type="supporting" color="secondary" style={{ marginInlineStart: 'auto' }}>{user.short}</Text>
      </HStack>
      <HStack as="nav" aria-label={T.screens} gap={1.5} style={{ overflowX: 'auto', scrollbarWidth: 'none' }}>
        {items.map((s) => (
          <Button
            key={s.key}
            label={s.key === 'queue' ? `${T.chips.queue} · ${pending}` : T.chips[s.key]}
            href={s.href}
            size="sm"
            variant={s.isOn ? 'chip-on' : 'chip'}
            aria-current={s.isOn ? 'page' : undefined}
          />
        ))}
      </HStack>
    </VStack>
  );
}

/** Console for the VPBank RM and operations: the canvas's rail and page header; chips on a phone. */
export function ConsoleShell({ screen }: { screen: ConsoleScreenDef }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  // Canvas page padding: 28/36/64 on a computer, 16/16/48 on a phone; content at most 1240 wide.
  const pad = isPhone
    ? 'var(--spacing-4) var(--spacing-4) var(--spacing-12)'
    : 'var(--spacing-7) var(--spacing-9) calc(var(--spacing-8) * 2)';
  return (
    <ScreenContext.Provider value={screen}>
      <AppShell sideNav={isPhone ? undefined : <ConsoleRail screen={screen} />} height="auto" variant="wash">
        <VStack gap={5} maxWidth={1240} width="100%" style={{ padding: pad, marginInline: 'auto', boxSizing: 'border-box' }}>
          {isPhone && <PhoneHead screen={screen} />}
          <ServerBanner />
          {!screen.ownHead && <PageHeader {...ui.console.heads[screen.key]} />}
          <Suspense fallback={<Loading />}>
            <screen.Component />
          </Suspense>
          <Disclaimer />
        </VStack>
      </AppShell>
    </ScreenContext.Provider>
  );
}
