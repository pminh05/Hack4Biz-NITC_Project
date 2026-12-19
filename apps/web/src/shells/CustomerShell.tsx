import { AppShell } from '@astryxdesign/core/AppShell';
import { Avatar } from '@astryxdesign/core/Avatar';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Suspense } from 'react';
import { Bell, Lock } from 'lucide-react';
import { ui } from '../copy/index.ts';
import { useTabLock } from '../lib/landing.ts';
import { bizOf } from '../lib/plain.ts';
import { PHONE_QUERY, useDemo } from '../demo/state.ts';
import { Disclaimer } from '../parts/Disclaimer.tsx';
import { Logo } from '../parts/Logo.tsx';
import { ServerBanner } from '../parts/ServerBanner.tsx';
import { APP_TABS, type AppScreenDef } from '../routes.ts';
import { ScreenContext } from '../screens/context.ts';
import { Loading } from '../screens/customer/States.tsx';
import { useCase } from '../useCase.tsx';
import { PHONE_PAD, PhoneFrame } from './PhoneFrame.tsx';

/** Bottom tab bar of the phone app: Tổng quan, Dòng tiền, Phương án, Hỏi Bizziz. Locked before consent. */
function PhoneTabs({ screen }: { screen: AppScreenDef }) {
  const { href, set } = useDemo();
  const lock = useTabLock();
  const go = (v: string) => (lock ? lock.remind() : set({}, APP_TABS.find((t) => t.tab === v)?.path));
  return (
    <TabList value={screen.tab ?? ''} onChange={go} layout="fill" size="lg" aria-label={ui.app.nav}>
      {APP_TABS.map((t) => (
        <Tab
          key={t.tab}
          value={t.tab}
          label={t.label}
          isLabelHidden
          href={lock ? undefined : href(t.path)}
          icon={
            <VStack gap={0.5} hAlign="center" aria-hidden>
              <Icon icon={lock ? Lock : t.icon} size="md" />
              <Text size="xsm" weight={t.tab === screen.tab ? 'semibold' : 'medium'} color="inherit">{t.label}</Text>
            </VStack>
          }
        />
      ))}
    </TabList>
  );
}

/** Web header: wordmark, the four tabs once the app is open, then the business on the right. */
function WebNav({ screen }: { screen: AppScreenDef }) {
  const { href, caseId } = useDemo();
  const { item } = useCase();
  const lock = useTabLock();
  const persona = ui.demo.cases[caseId];
  const navItem = (t: (typeof APP_TABS)[number]) =>
    lock ? (
      <TopNavItem key={t.tab} label={t.label} icon={<Icon icon={Lock} size="sm" />} isSelected={t.tab === screen.tab} onClick={(e) => (e.preventDefault(), lock.remind())} />
    ) : (
      <TopNavItem key={t.tab} label={t.label} href={href(t.path)} isSelected={t.tab === screen.tab} />
    );
  return (
    <TopNav
      label={ui.app.nav}
      heading={<Logo />}
      startContent={screen.tab && <HStack gap={6} style={{ marginInlineStart: 'var(--spacing-3)' }}>{APP_TABS.map(navItem)}</HStack>}
      endContent={
        <HStack gap={3} vAlign="center">
          {screen.tab && (
            <HStack role="img" aria-label={ui.shell.app.notifications}>
              <Icon icon={Bell} size="md" color="secondary" />
            </HStack>
          )}
          <Avatar name={persona.name} size="md" tooltip={false} />
          <VStack gap={0}>
            <Text type="supporting" weight="medium" color="primary">{item ? bizOf(item).industry : `${persona.title} ${persona.name}`}</Text>
            {item && <Text type="supporting" color="secondary">{bizOf(item).where}</Text>}
          </VStack>
        </HStack>
      }
    />
  );
}

/** Customer app: a real phone, the demo's phone frame, or the web layout with the top tabs. */
export function CustomerShell({ screen }: { screen: AppScreenDef }) {
  const { frame, bar } = useDemo();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const tabs = screen.tab ? <PhoneTabs screen={screen} /> : undefined;
  const body = (
    <VStack gap={6}>
      <ServerBanner />
      <Suspense fallback={<Loading />}>
        <screen.Component />
      </Suspense>
      {!screen.ownFoot && <Disclaimer />}
    </VStack>
  );
  const framed = !isPhone && frame === 'phone' && bar;
  let content;
  if (isPhone) {
    content = (
      <Layout
        height="fill"
        content={<LayoutContent padding={0}><VStack style={{ padding: PHONE_PAD }}>{body}</VStack></LayoutContent>}
        footer={tabs && <LayoutFooter hasDivider padding={1}>{tabs}</LayoutFooter>}
      />
    );
  } else if (framed) {
    content = (
      <HStack justify="center" vAlign="start" style={{ padding: 'var(--spacing-6) var(--spacing-8)' }}>
        <PhoneFrame footer={tabs}>{body}</PhoneFrame>
      </HStack>
    );
  } else {
    // Canvas web page: a 1120 column with 32 inside it at the top and sides (so 1056 of content), 72 at the foot.
    content = <Layout height="auto" contentWidth={1056} padding={8} content={<VStack style={{ paddingBlock: 'var(--spacing-8) calc(var(--spacing-9) * 2)' }}>{body}</VStack>} />;
  }
  return (
    <ScreenContext.Provider value={screen}>
      <AppShell topNav={isPhone || framed ? undefined : <WebNav screen={screen} />} height={isPhone ? 'fill' : 'auto'} variant="wash">
        {content}
      </AppShell>
    </ScreenContext.Provider>
  );
}
