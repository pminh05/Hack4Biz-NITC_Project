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
import { Lock } from 'lucide-react';
import { vi } from '../copy/vi.ts';
import { DemoBar } from '../demo/DemoBar.tsx';
import { DemoGuide } from '../demo/DemoGuide.tsx';
import { useTabLock } from '../lib/landing.ts';
import { PHONE_QUERY, useDemo } from '../demo/state.ts';
import { Disclaimer } from '../parts/Disclaimer.tsx';
import { Logo } from '../parts/Logo.tsx';
import { ServerBanner } from '../parts/ServerBanner.tsx';
import { APP_TABS, type AppScreenDef } from '../routes.ts';
import { ScreenContext } from '../screens/context.ts';
import { Loading } from '../screens/customer/States.tsx';
import { useCase } from '../useCase.tsx';
import { PhoneFrame } from './PhoneFrame.tsx';

/** Bottom tab bar of the phone app: Tổng quan, Dòng tiền, Phương án, Hỏi Bizziz. Locked before consent. */
function PhoneTabs({ screen }: { screen: AppScreenDef }) {
  const { href, set } = useDemo();
  const lock = useTabLock();
  const go = (v: string) => (lock ? lock.remind() : set({}, APP_TABS.find((t) => t.tab === v)?.path));
  return (
    <TabList value={screen.tab ?? ''} onChange={go} layout="fill" size="lg" aria-label={vi.app.nav}>
      {APP_TABS.map((t) => (
        <Tab
          key={t.tab}
          value={t.tab}
          label={t.label}
          isLabelHidden
          href={lock ? undefined : href(t.path)}
          icon={
            <VStack gap={0.5} hAlign="center" aria-hidden>
              <Icon icon={lock ? Lock : t.icon} size="sm" />
              <Text type="supporting" color="inherit">{t.label}</Text>
            </VStack>
          }
        />
      ))}
    </TabList>
  );
}

function WebNav({ screen }: { screen: AppScreenDef }) {
  const { href, caseId } = useDemo();
  const { item } = useCase();
  const lock = useTabLock();
  const persona = vi.demo.cases[caseId];
  const navItem = (t: (typeof APP_TABS)[number]) =>
    lock ? (
      <TopNavItem key={t.tab} label={t.label} icon={<Icon icon={Lock} size="sm" />} isSelected={t.tab === screen.tab} onClick={(e) => (e.preventDefault(), lock.remind())} />
    ) : (
      <TopNavItem key={t.tab} label={t.label} href={href(t.path)} isSelected={t.tab === screen.tab} />
    );
  return (
    <TopNav
      label={vi.app.nav}
      heading={<Logo />}
      startContent={screen.tab && APP_TABS.map(navItem)}
      endContent={
        <HStack gap={2} vAlign="center">
          <Avatar name={persona.name} size="md" tooltip={false} />
          <VStack gap={0}>
            <Text weight="medium">{item?.nganh ?? `${persona.title} ${persona.name}`}</Text>
            {item && <Text type="supporting" color="secondary">{`${item.loai_hinh} · ${item.tinh_thanh}`}</Text>}
          </VStack>
        </HStack>
      }
    />
  );
}

/** Customer app: a phone frame, a real phone, or the web layout with top tabs. */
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
      <Disclaimer />
    </VStack>
  );
  const banner = bar ? <DemoBar /> : undefined;
  const framed = !isPhone && frame === 'phone' && bar;
  let content;
  if (isPhone) {
    content = <Layout height="fill" content={<LayoutContent padding={4}>{body}</LayoutContent>} footer={tabs && <LayoutFooter hasDivider padding={1}>{tabs}</LayoutFooter>} />;
  } else if (framed) {
    content = (
      <HStack gap={10} justify="center" vAlign="start" wrap="wrap" padding={6}>
        <DemoGuide />
        <PhoneFrame footer={tabs}>{body}</PhoneFrame>
      </HStack>
    );
  } else {
    content = <Layout height="auto" contentWidth={1120} padding={8} content={body} />;
  }
  return (
    <ScreenContext.Provider value={screen}>
      <AppShell banner={banner} topNav={isPhone || framed ? undefined : <WebNav screen={screen} />} height={isPhone ? 'fill' : 'auto'} variant="wash">
        {content}
      </AppShell>
    </ScreenContext.Provider>
  );
}
