import { Avatar } from '@astryxdesign/core/Avatar';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Popover } from '@astryxdesign/core/Popover';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery, usePanGesture } from '@astryxdesign/core/hooks';
import { Drama, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Role } from '@biz/contracts';
import { call } from '../api.ts';
import { ui } from '../copy/index.ts';
import { bizOf } from '../lib/plain.ts';
import { Logo } from '../parts/Logo.tsx';
import { useNotify } from '../parts/Toast.tsx';
import { HOME_PATH, screenFor } from '../routes.ts';
import { useCase } from '../useCase.tsx';
import { CASE_IDS, PHONE_QUERY, ROLES, isCustomer, useDemo, type CaseId, type Frame } from './state.ts';

// The presenter's controls, out of the product's way: one round button that floats over every screen.
// Drag it anywhere (arrow keys move it too); a tap opens the panel, a popover on a computer and a
// bottom sheet on a phone. Where it sits is kept for the browser, so a video take keeps its spot.

const T = ui.demo;
const KEY = 'biz:demo-fab';
/** Gap to the window edge, and the default spot above a phone's tab bar. */
const EDGE = 12;
const START = { phone: { right: 16, bottom: 96 }, web: { right: 24, bottom: 24 } };
const STEP = 24;
/** The button's size (lg) and the panel's height, to pick the side it opens on. */
const SIZE = 52;
const PANEL_HEIGHT = 600;

type Spot = { right: number; bottom: number };

/** "S1 · anh Minh · Sắp thiếu tiền, có nhiều cách vay"; the short form drops the situation. */
export const caseOption = (id: CaseId, short = false) => {
  const c = T.cases[id];
  return { value: id, label: [c.tag, `${c.title} ${c.name}`, short ? '' : c.label].filter(Boolean).join(' · ') };
};

function readSpot(): Spot | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Spot | null;
    return s && Number.isFinite(s.right) && Number.isFinite(s.bottom) ? s : null;
  } catch {
    return null;
  }
}

/** Keeps the whole button inside the window. */
function clamp(s: Spot, el: Element | null): Spot {
  const { width = 48, height = 48 } = el?.getBoundingClientRect() ?? {};
  const fit = (v: number, room: number) => Math.round(Math.min(Math.max(v, EDGE), Math.max(EDGE, room - EDGE)));
  return { right: fit(s.right, window.innerWidth - width), bottom: fit(s.bottom, window.innerHeight - height) };
}

/** Who the presenter is playing and the sample case's situation. */
function Persona() {
  const { role, caseId } = useDemo();
  const { item } = useCase();
  const c = T.cases[caseId];
  const customer = isCustomer(role);
  const user = role === 'ops' ? ui.shell.console.users.ops : ui.shell.console.users.rm;
  const name = customer ? `${c.title.charAt(0).toUpperCase()}${c.title.slice(1)} ${c.name}` : user.name;
  const line = customer ? [T.roles[role], item && bizOf(item).industry].filter(Boolean).join(' · ') : user.role;
  return (
    <VStack gap={3}>
      <Text type="overline">{T.playing}</Text>
      <HStack gap={3} vAlign="center">
        <Avatar name={customer ? c.name : user.name} size="lg" tooltip={false} />
        <VStack gap={0.5}>
          <Heading level={3}>{name}</Heading>
          <Text type="supporting">{line}</Text>
          {customer && item && <Text type="supporting" color="secondary">{bizOf(item).where}</Text>}
        </VStack>
      </HStack>
      <VStack gap={1}>
        <Text type="overline">{T.story}</Text>
        <Text>{c.story}</Text>
      </VStack>
    </VStack>
  );
}

/** Role, sample case, phone or web frame, reset: what the dark demo bar used to hold. */
function Panel({ isPhone }: { isPhone: boolean }) {
  const demo = useDemo();
  const { reload } = useCase();
  const notify = useNotify();
  const setRole = (v: string) => {
    const role = ROLES.find((r) => r === v) ?? demo.role;
    demo.set({ role }, screenFor(demo.path, role) ? demo.path : HOME_PATH[role as Role]);
  };
  const reset = async () => {
    try {
      await call('demoReset', { role: demo.role, body: {} });
      notify.info(T.resetDone);
    } catch (e) {
      notify.error(e);
    }
    reload();
  };
  return (
    <VStack gap={4}>
      <HStack justify="between" vAlign="center">
        <Logo size="sm" />
        <Token label={T.badge} color="yellow" size="sm" />
      </HStack>
      <Persona />
      <Divider />
      <Selector label={T.roleLabel} value={demo.role} width="100%" options={ROLES.map((r) => ({ value: r, label: T.roles[r] }))} onChange={setRole} />
      <Selector
        label={T.caseLabel}
        value={demo.caseId}
        width="100%"
        options={CASE_IDS.map((id) => caseOption(id, isPhone))}
        onChange={(v) => demo.set({ caseId: CASE_IDS.find((id) => id === v) ?? demo.caseId })}
      />
      {!isPhone && isCustomer(demo.role) && (
        <SegmentedControl label={T.frameLabel} value={demo.frame} onChange={(v) => demo.set({ frame: v as Frame })}>
          <SegmentedControlItem value="web" label={T.frames.web} />
          <SegmentedControlItem value="phone" label={T.frames.phone} />
        </SegmentedControl>
      )}
      <Text type="supporting" color="secondary">{T.hint}</Text>
      <Button label={T.reset} variant="secondary" icon={<Icon icon={RotateCcw} />} clickAction={reset} />
    </VStack>
  );
}

/** The floating demo button and its panel; hidden with ?demo=0. */
export function DemoFab() {
  const { bar } = useDemo();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const ref = useRef<HTMLElement>(null);
  const dragged = useRef(false);
  const [isOpen, setOpen] = useState(false);
  const [spot, setSpot] = useState<Spot>(() => readSpot() ?? START[isPhone ? 'phone' : 'web']);

  const place = (next: Spot) => {
    const s = clamp(next, ref.current);
    setSpot(s);
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      // Private mode: the spot lasts for this page only.
    }
  };

  // A smaller window (or a phone turned) must not push the button off screen.
  useEffect(() => {
    const fit = () => setSpot((s) => clamp(s, ref.current));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  usePanGesture(ref, {
    onPan: ({ state, translation }) => {
      const el = ref.current;
      if (!el) return;
      if (state === 'began' || state === 'changed') {
        dragged.current = true;
        el.style.translate = `${translation.x}px ${translation.y}px`;
        return;
      }
      el.style.translate = '';
      if (state === 'ended') place({ right: spot.right - translation.x, bottom: spot.bottom - translation.y });
      // The click that ends a mouse drag must not open the panel.
      setTimeout(() => (dragged.current = false));
    },
  });

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const move = { ArrowLeft: [STEP, 0], ArrowRight: [-STEP, 0], ArrowUp: [0, STEP], ArrowDown: [0, -STEP] }[e.key];
    if (!move || isOpen || (e.target as HTMLElement).tagName !== 'BUTTON') return;
    e.preventDefault();
    place({ right: spot.right + move[0]!, bottom: spot.bottom + move[1]! });
  };

  if (!bar) return null;
  // Open where the panel fits whole, wherever the button was left: above, below, else beside it.
  const above = window.innerHeight - spot.bottom - SIZE;
  const onRight = spot.right < window.innerWidth / 2;
  const placement = above >= PANEL_HEIGHT ? 'above' : spot.bottom >= PANEL_HEIGHT ? 'below' : onRight ? 'start' : 'end';
  const alignment = placement === 'start' || placement === 'end' ? 'center' : onRight ? 'end' : 'start';
  return (
    <HStack
      ref={ref}
      onKeyDown={onKeyDown}
      onClickCapture={(e) => {
        if (dragged.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={{ position: 'fixed', right: spot.right, bottom: spot.bottom, zIndex: 'var(--z-index-sticky, 40)', touchAction: 'none', userSelect: 'none' }}
    >
      <Popover
        label={T.panel}
        isOpen={isOpen}
        onOpenChange={(open) => setOpen(open && !dragged.current)}
        presentation={isPhone ? 'bottom-sheet' : 'popover'}
        placement={placement}
        alignment={alignment}
        width={360}
        padding={4}
        content={<Panel isPhone={isPhone} />}
      >
        <IconButton label={T.fab} tooltip={isOpen ? undefined : T.fabTip} icon={<Icon icon={Drama} />} variant="primary" size="lg" elevation="high" />
      </Popover>
    </HStack>
  );
}
