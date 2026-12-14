import type { Role } from '@biz/contracts';
import type { ComponentType } from 'react';
import {
  Activity, FileText, House, Inbox, Layers, MessageSquare, ScrollText, ShieldCheck, SlidersHorizontal, TrendingUp, type LucideIcon,
} from 'lucide-react';
import { vi, type AppScreen, type ConsoleScreen } from './copy/vi.ts';
import { Building } from './screens/Building.tsx';
import { LogScreen } from './screens/console/LogScreen.tsx';
import { ParamsScreen } from './screens/console/params/ParamsScreen.tsx';
import { QueueScreen } from './screens/console/QueueScreen.tsx';
import { ReviewScreen } from './screens/console/review/ReviewScreen.tsx';
import { TestsScreen } from './screens/console/TestsScreen.tsx';
import { TraceScreen } from './screens/console/trace/TraceScreen.tsx';
import { Analyzing } from './screens/customer/Analyzing.tsx';
import { Ask } from './screens/customer/Ask.tsx';
import { Cash } from './screens/customer/Cash.tsx';
import { Check } from './screens/customer/Check.tsx';
import { Connect } from './screens/customer/Connect.tsx';
import { Docs } from './screens/customer/Docs.tsx';
import { Home } from './screens/customer/Home.tsx';
import { Plan } from './screens/customer/Plan.tsx';
import { Welcome } from './screens/customer/Welcome.tsx';

// One path per screen. P08–P10 plug a screen in by passing its component as the last
// argument of app(…) or con(…) below; until then it shows "Đang xây".

export type AppTab = 'home' | 'cash' | 'plan' | 'ask';
type Base = { path: string; title: string; roles: readonly Role[]; Component: ComponentType };
/** Customer app. `tab` lights a tab and shows the tab bar; onboarding screens have none. */
export type AppScreenDef = Base & { shell: 'app'; key: AppScreen; tab?: AppTab };
/** Console. Its header comes from vi.console.heads[key]. */
export type ConsoleScreenDef = Base & { shell: 'console'; key: ConsoleScreen; icon: LucideIcon };
export type ScreenDef = AppScreenDef | ConsoleScreenDef;

const SME = ['owner', 'accountant'] as const;

const app = (key: AppScreen, tab?: AppTab, Component: ComponentType = Building): AppScreenDef => ({
  shell: 'app', key, tab, Component, path: `/app/${key}`, title: vi.app.screens[key], roles: SME,
});

const con = (key: ConsoleScreen, roles: readonly Role[], icon: LucideIcon, Component: ComponentType = Building): ConsoleScreenDef => ({
  shell: 'console', key, icon, Component, roles, path: `/console/${key}`, title: vi.console.items[key],
});

export const SCREENS: readonly ScreenDef[] = [
  app('welcome', undefined, Welcome),
  app('connect', undefined, Connect),
  app('check', undefined, Check),
  app('analyzing', undefined, Analyzing),
  app('home', 'home', Home),
  app('cash', 'cash', Cash),
  app('plan', 'plan', Plan),
  app('docs', 'plan', Docs),
  app('ask', 'ask', Ask),
  con('queue', ['rm'], Inbox, QueueScreen),
  con('case', ['rm'], FileText, ReviewScreen),
  con('params', ['ops'], SlidersHorizontal, ParamsScreen),
  con('tests', ['ops'], ShieldCheck, TestsScreen),
  con('trace', ['ops'], Activity, TraceScreen),
  con('log', ['ops', 'rm'], ScrollText, LogScreen),
];

/** Where each role lands, and where an unknown or forbidden path sends it. */
export const HOME_PATH: Record<Role, string> = {
  owner: '/app/welcome',
  accountant: '/app/check',
  rm: '/console/queue',
  ops: '/console/params',
};

export const APP_TABS: readonly { tab: AppTab; path: string; label: string; icon: LucideIcon }[] = [
  { tab: 'home', path: '/app/home', label: vi.app.tabs.home, icon: House },
  { tab: 'cash', path: '/app/cash', label: vi.app.tabs.cash, icon: TrendingUp },
  { tab: 'plan', path: '/app/plan', label: vi.app.tabs.plan, icon: Layers },
  { tab: 'ask', path: '/app/ask', label: vi.app.tabs.ask, icon: MessageSquare },
];

/** The screen for a path if the role may open it, else null (the app then goes to HOME_PATH). */
export function screenFor(path: string, role: Role): ScreenDef | null {
  const screen = SCREENS.find((s) => s.path === path);
  return screen && screen.roles.includes(role) ? screen : null;
}
