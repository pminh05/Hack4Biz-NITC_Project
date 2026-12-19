import type { Role } from '@biz/contracts';
import { lazy, type ComponentType } from 'react';
import {
  Activity, FileText, House, Inbox, LayoutDashboard, Layers, MessageSquare, ScrollText, ShieldCheck, SlidersHorizontal, TrendingUp, type LucideIcon,
} from 'lucide-react';
import { ui, type AppScreen, type ConsoleScreen } from './copy/index.ts';
import { Building } from './screens/Building.tsx';

// One path per screen. P08–P10 plug a screen in by passing its component as the last
// argument of app(…) or con(…) below; until then it shows "Đang xây". Each screen is its own chunk, loaded
// on first visit (the shells wrap it in Suspense): the customer app never downloads the console.

export type AppTab = 'home' | 'cash' | 'plan' | 'ask';
type Base = { path: string; title: string; roles: readonly Role[]; Component: ComponentType };
/**
 * Customer app. `tab` lights a tab and shows the tab bar; onboarding screens have none. `ownFoot`: the screen
 * says the disclaimer itself, where the design puts it (the chat's foot, the plan's closing note).
 */
export type AppScreenDef = Base & { shell: 'app'; key: AppScreen; tab?: AppTab; ownFoot?: boolean };
/** Console. Its header comes from ui.console.heads[key], unless `ownHead`: the screen draws it (the open case). */
export type ConsoleScreenDef = Base & { shell: 'console'; key: ConsoleScreen; icon: LucideIcon; ownHead?: boolean };
export type ScreenDef = AppScreenDef | ConsoleScreenDef;

const SME = ['owner', 'accountant'] as const;

/** A screen's named export, loaded on first visit. */
const page = <K extends string>(load: () => Promise<{ [P in K]: ComponentType }>, name: K): ComponentType =>
  lazy(async (): Promise<{ default: ComponentType }> => ({ default: (await load())[name] }));

const app = (key: AppScreen, tab?: AppTab, Component: ComponentType = Building): AppScreenDef => ({
  shell: 'app', key, tab, Component, path: `/app/${key}`, title: ui.app.screens[key], roles: SME,
});

const con = (key: ConsoleScreen, roles: readonly Role[], icon: LucideIcon, Component: ComponentType = Building): ConsoleScreenDef => ({
  shell: 'console', key, icon, Component, roles, path: `/console/${key}`, title: ui.console.items[key],
});

export const SCREENS: readonly ScreenDef[] = [
  app('welcome', undefined, page(() => import('./screens/customer/Welcome.tsx'), 'Welcome')),
  app('connect', undefined, page(() => import('./screens/customer/Connect.tsx'), 'Connect')),
  app('check', undefined, page(() => import('./screens/customer/Check.tsx'), 'Check')),
  app('analyzing', undefined, page(() => import('./screens/customer/Analyzing.tsx'), 'Analyzing')),
  app('home', 'home', page(() => import('./screens/customer/Home.tsx'), 'Home')),
  app('cash', 'cash', page(() => import('./screens/customer/Cash.tsx'), 'Cash')),
  { ...app('plan', 'plan', page(() => import('./screens/customer/Plan.tsx'), 'Plan')), ownFoot: true },
  app('docs', 'plan', page(() => import('./screens/customer/Docs.tsx'), 'Docs')),
  { ...app('ask', 'ask', page(() => import('./screens/customer/Ask.tsx'), 'Ask')), ownFoot: true },
  con('overview', ['rm'], LayoutDashboard, page(() => import('./screens/console/overview/OverviewScreen.tsx'), 'OverviewScreen')),
  con('queue', ['rm'], Inbox, page(() => import('./screens/console/QueueScreen.tsx'), 'QueueScreen')),
  { ...con('case', ['rm'], FileText, page(() => import('./screens/console/review/ReviewScreen.tsx'), 'ReviewScreen')), ownHead: true },
  con('params', ['ops'], SlidersHorizontal, page(() => import('./screens/console/params/ParamsScreen.tsx'), 'ParamsScreen')),
  con('tests', ['ops'], ShieldCheck, page(() => import('./screens/console/TestsScreen.tsx'), 'TestsScreen')),
  con('trace', ['ops'], Activity, page(() => import('./screens/console/trace/TraceScreen.tsx'), 'TraceScreen')),
  con('log', ['ops', 'rm'], ScrollText, page(() => import('./screens/console/LogScreen.tsx'), 'LogScreen')),
];

/** Where each role lands, and where an unknown or forbidden path sends it. */
export const HOME_PATH: Record<Role, string> = {
  owner: '/app/welcome',
  accountant: '/app/check',
  rm: '/console/overview',
  ops: '/console/params',
};

export const APP_TABS: readonly { tab: AppTab; path: string; label: string; icon: LucideIcon }[] = [
  { tab: 'home', path: '/app/home', label: ui.app.tabs.home, icon: House },
  { tab: 'cash', path: '/app/cash', label: ui.app.tabs.cash, icon: TrendingUp },
  { tab: 'plan', path: '/app/plan', label: ui.app.tabs.plan, icon: Layers },
  { tab: 'ask', path: '/app/ask', label: ui.app.tabs.ask, icon: MessageSquare },
];

/** The screen for a path if the role may open it, else null (the app then goes to HOME_PATH). */
export function screenFor(path: string, role: Role): ScreenDef | null {
  const screen = SCREENS.find((s) => s.path === path);
  return screen && screen.roles.includes(role) ? screen : null;
}
