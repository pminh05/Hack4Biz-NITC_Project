import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';
import { PHONE_TYPE } from './phoneType.ts';

// Vona v3, ref/prototype/vona/tokens.json: [light "Giấy", dark "Than"].
const c = {
  bg: ['#F2F0EB', '#2A2927'],
  bgDeep: ['#E8E5DE', '#1E1D1B'],
  surface: ['#FAF9F6', '#302F2C'],
  raised: ['#FFFFFF', '#3A3936'],
  sunken: ['#ECE9E3', '#262523'],
  border: ['#DEDAD2', '#45433F'],
  borderStrong: ['#837F78', '#7F7B73'],
  hairline: ['#D2CDC3', '#171615'],
  text: ['#23221F', '#F1EFEA'],
  muted: ['#625E57', '#BFBBB2'],
  subtle: ['#6C6861', '#A09C93'],
  primary: ['#26241F', '#EFEDE7'],
  onPrimary: ['#F7F5F0', '#1C1B19'],
  iris: ['#6043D4', '#ADA2F5'],
  irisSubtle: ['#ECE9FB', 'rgba(173, 162, 245, 0.14)'],
  saffron: '#F4BF4F',
  onSaffron: ['#23221F', '#1C1B19'],
  saffronSubtle: ['#FBF0D6', 'rgba(244, 191, 79, 0.12)'],
  saffronText: ['#8A5A00', '#F4C66E'],
  success: ['#2F7A4B', '#8CC9A0'],
  successText: ['#2B6E44', '#9ED6B0'],
  successSubtle: ['#E6F0E7', 'rgba(140, 201, 160, 0.12)'],
  danger: ['#B8483A', '#E58B78'],
  dangerText: ['#A63F32', '#F0A391'],
  dangerSubtle: ['#F6E6E1', 'rgba(229, 139, 120, 0.13)'],
  info: ['#3E6496', '#9DB4D6'],
  infoText: ['#365A88', '#B3C6E2'],
  infoSubtle: ['#E5EBF3', 'rgba(157, 180, 214, 0.12)'],
  white: ['#FFFFFF', '#1C1B19'],
} as const;

type Pair = readonly [string, string];
const t = (p: Pair): [string, string] => [p[0], p[1]];


export const vonaTheme = defineTheme({
  name: 'vona',
  extends: neutralTheme,
  typography: {
    scale: { base: 15, ratio: 1.2 },
    body: { family: 'Inter', fallbacks: '"Segoe UI", system-ui, sans-serif' },
    heading: { family: 'Newsreader', fallbacks: '"Iowan Old Style", Georgia, serif', weights: { 1: 'normal', 2: 'normal', 3: 'normal' } },
    code: { family: 'IBM Plex Mono', fallbacks: 'ui-monospace, "SF Mono", Menlo, monospace' },
  },
  radius: { base: 4, multiplier: 1 },
  localTokens: {
    '--vona-primary': t(c.primary),
    '--vona-on-primary': t(c.onPrimary),
    '--vona-bg-deep': t(c.bgDeep),
    '--vona-saffron': c.saffron,
    '--vona-iris-subtle': t(c.irisSubtle),
    '--vona-raised': t(c.raised),
    '--vona-nav-ink': ['#46433E', '#D9D5CC'],
    '--vona-nav-quiet': t(c.subtle),
    '--vona-table-head': ['#F7F5F0', '#34332F'],
    '--vona-bezel': '#23221F',
    // Chart marks, checked for colour-blind separation and contrast on the card (dataviz validator, 2026-12-18).
    '--vona-chart-inflow': ['#2F6BB0', '#6F9BE0'],
    '--vona-chart-outflow': ['#C66A56', '#D9775F'],
    '--vona-chart-call': ['#B8483A', '#E58B78'],
    '--vona-chart-watch': ['#D99A1E', '#E0B04A'],
    '--vona-chart-ok': ['#2F7A4B', '#8CC9A0'],
    '--vona-chart-forecast': ['#8E8A82', '#97938A'],
    '--vona-chart-axis': t(c.borderStrong),
    '--vona-card-ring': ['transparent', '#171615'],
    '--vona-card-drop': ['rgba(35, 34, 31, 0.05)', 'transparent'],
    '--vona-card-gleam': ['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.05)'],
  },
  tokens: {
    '--color-background-body': t(c.bg),
    '--color-background-surface': t(c.surface),
    '--color-background-card': t(c.surface),
    '--color-background-popover': t(c.raised),
    '--color-background-muted': t(c.sunken),
    '--color-accent': t(c.primary),
    '--color-accent-muted': t(c.border),
    '--color-on-accent': t(c.onPrimary),
    '--color-text-primary': t(c.text),
    '--color-text-secondary': t(c.muted),
    '--color-text-disabled': ['#8E8A82', '#7F7B73'],
    '--color-text-accent': t(c.iris),
    '--color-icon-accent': t(c.iris),
    '--color-icon-primary': t(c.text),
    '--color-icon-secondary': t(c.muted),
    '--color-border': t(c.border),
    '--color-border-emphasized': t(c.hairline),
    '--color-border-control': t(c.borderStrong),
    '--color-skeleton': t(c.border),
    '--color-track': t(c.sunken),
    '--color-shadow': ['rgba(35, 34, 31, 0.10)', 'rgba(0, 0, 0, 0.40)'],
    '--color-overlay': ['rgba(35, 34, 31, 0.38)', 'rgba(0, 0, 0, 0.60)'],
    '--color-success': t(c.success),
    '--color-on-success': t(c.white),
    '--color-success-muted': t(c.successSubtle),
    '--color-on-success-muted': t(c.successText),
    '--color-text-success': t(c.successText),
    '--color-error': t(c.danger),
    '--color-on-error': t(c.white),
    '--color-error-muted': t(c.dangerSubtle),
    '--color-on-error-muted': t(c.dangerText),
    '--color-text-error': t(c.dangerText),
    '--color-warning': c.saffron,
    '--color-on-warning': t(c.onSaffron),
    '--color-warning-muted': t(c.saffronSubtle),
    '--color-on-warning-muted': t(c.saffronText),
    '--color-text-warning': t(c.saffronText),
    '--color-info': t(c.info),
    '--color-on-info': t(c.white),
    '--color-info-muted': t(c.infoSubtle),
    '--color-on-info-muted': t(c.infoText),
    '--color-text-info': t(c.infoText),
    '--focus-outline-color': t(c.iris),
    '--focus-outline-offset': '2px',
    '--radius-inner': '6px',
    // Canvas: buttons and fields 12, cards 16.
    '--radius-element': '12px',
    '--radius-container': '16px',
    '--radius-page': '20px',
    '--size-element-sm': '2.25rem',
    '--size-element-md': '2.75rem',
    '--size-element-lg': '3.25rem',
    '--shadow-low': '0 1px 2px var(--color-shadow)',
    '--shadow-med': '0 10px 28px var(--color-shadow)',
    '--shadow-high': '0 24px 48px var(--color-shadow)',
    '--text-heading-1-size': '2.75rem',
    '--text-heading-1-leading': '1.1364',
    '--text-heading-2-size': '2rem',
    '--text-heading-2-leading': '1.1875',
    '--text-heading-3-size': '1.5rem',
    '--text-heading-3-leading': '1.25',
    '--text-display-1-size': '4rem',
    '--text-display-1-leading': '1.0625',
    '--text-body-leading': '1.4667',
    '--text-supporting-size': '0.8125rem',
    '--text-supporting-leading': '1.3846',
    '--text-code-size': '0.875rem',
    '--text-code-leading': '1.5714',
  },
  components: {
    card: {
      base: { boxShadow: '0 0 0 1px var(--vona-card-ring), 0 1px 2px var(--vona-card-drop), inset 0 1px 0 var(--vona-card-gleam)' },
      // The customer app inside a phone bezel (demo frame "Điện thoại").
      'variant:phone': {
        backgroundColor: 'var(--color-background-body)',
        borderWidth: '10px',
        borderStyle: 'solid',
        borderColor: 'var(--vona-bezel)',
        borderRadius: '54px',
        boxShadow: '0 30px 60px var(--color-shadow)',
        padding: '0px',
        overflow: 'hidden',
      },
    },
    button: {
      // Canvas .btn: the secondary button is white with a hairline, not a grey fill.
      'variant:secondary': { backgroundColor: 'var(--vona-raised)', color: 'var(--color-text-primary)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--color-border)', boxShadow: '0 1px 0 rgba(35, 34, 31, 0.08), 0 3px 8px rgba(35, 34, 31, 0.07)' },
      // Canvas .chip: a question to ask, a round pill with a hairline (Home's Hỏi Bizziz card, the chat's chips).
      'variant:pill': { minHeight: '40px', paddingInline: '14px', fontSize: '14px', fontWeight: '500', backgroundColor: 'transparent', color: 'var(--color-text-primary)', borderRadius: 'var(--radius-full)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--color-border)' },
      // The console's screens as chips on a phone (canvas): plain text, the open one a white pill with a hairline.
      'variant:chip': { flexShrink: '0', backgroundColor: 'transparent', color: 'var(--vona-nav-ink)', fontSize: '14px', fontWeight: '600', borderRadius: 'var(--radius-full)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'transparent' },
      'variant:chip-on': { flexShrink: '0', backgroundColor: 'var(--vona-raised)', color: 'var(--color-text-primary)', fontSize: '14px', fontWeight: '600', borderRadius: 'var(--radius-full)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--color-border)' },
      // <Num size="lg">: the figure of a tile (canvas: 22px mono), same dotted underline.
      'variant:figure-lg': {
        backgroundColor: 'transparent',
        color: 'inherit',
        fontFamily: 'var(--font-family-code)',
        fontSize: '22px',
        lineHeight: '28px',
        fontWeight: '500',
        height: 'auto',
        minHeight: '0',
        padding: '0',
        borderWidth: '0',
        textDecorationLine: 'underline',
        textDecorationStyle: 'dotted',
        textDecorationColor: 'var(--color-border-control)',
        textUnderlineOffset: '5px',
      },
      // <Num>: a figure in running text, dotted underline, opens its source.
      'variant:figure': {
        backgroundColor: 'transparent',
        color: 'inherit',
        font: 'inherit',
        height: 'auto',
        minHeight: '0',
        padding: '0',
        borderWidth: '0',
        textDecorationLine: 'underline',
        textDecorationStyle: 'dotted',
        textDecorationColor: 'var(--color-border-control)',
        textUnderlineOffset: '4px',
      },
    },
    // Console rail (canvas): Bg deep, 256 wide, content 22 from the top and 14 from the sides (the rail's own
    // regions add 8); pages 40 tall, 14px medium, 4 apart; the open page is a white pill with a hairline.
    'app-shell-sidenav': { base: { backgroundColor: 'var(--vona-bg-deep)' } },
    'side-nav': { base: { width: '256px', paddingBlock: '14px', paddingInline: '6px' } },
    'side-nav-section': { base: { paddingBlockStart: '6px' } },
    'side-nav-item': {
      base: { minHeight: '40px', marginBlockEnd: '2px', paddingInline: '12px', gap: '10px', fontSize: '14px', fontWeight: '500', borderRadius: '10px', borderWidth: '1px', borderStyle: 'solid', borderColor: 'transparent', color: 'var(--vona-nav-ink)' },
      selected: { backgroundColor: 'var(--vona-raised)', borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' },
    },
    // Customer web header (canvas): 64 tall, 32 side padding, tabs underlined in Ink, not pills.
    'top-nav': { base: { minHeight: '64px', paddingBlock: '0px', paddingInline: '32px', backgroundColor: 'var(--color-background-surface)', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: 'var(--color-border)' } },
    'top-nav-item': {
      base: { minHeight: '63px', paddingBlock: '0px', paddingInline: '4px', fontSize: '14px', backgroundColor: 'transparent', borderRadius: '0px', color: 'var(--vona-nav-quiet)', fontWeight: '500', borderBottomWidth: '2px', borderBottomStyle: 'solid', borderBottomColor: 'transparent' },
      selected: { backgroundColor: 'transparent', color: 'var(--color-text-primary)', fontWeight: '600', borderBottomColor: 'var(--vona-primary)' },
    },
    // The canvas overline (.ov): small mono capitals over a title, "VẬN HÀNH", "TIẾN ĐỘ".
    text: {
      'type:overline': { fontFamily: 'var(--font-family-code)', fontSize: '11px', lineHeight: '16px', letterSpacing: '0.8px', textTransform: 'uppercase', color: 'var(--color-text-secondary)' },
      // A tile's figure when it has no source to open (a week range, a count): the size of <Num size="lg">.
      'type:figure': { fontFamily: 'var(--font-family-code)', fontSize: '22px', lineHeight: '28px', fontWeight: '500' },
    },
    // Canvas .sw: 48 × 28, green when on.
    switch: { base: { width: '48px', height: '28px' }, checked: { backgroundColor: 'var(--color-success)' } },
    // Option pills (canvas .chip): white with a hairline when off, Ink when chosen; Params and the queue filter.
    'toggle-button': {
      base: { minHeight: '36px', paddingInline: '14px', fontSize: '14px', fontWeight: '500', borderRadius: 'var(--radius-full)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--color-border)', backgroundColor: 'var(--vona-raised)', color: 'var(--color-text-primary)' },
      'isPressed:true': { backgroundColor: 'var(--vona-primary)', borderColor: 'var(--vona-primary)', color: 'var(--vona-on-primary)' },
    },
    // Table headers (canvas .tbl th): mono capitals on a pale band.
    'table-header-cell': { base: { fontFamily: 'var(--font-family-code)', fontSize: '11px', lineHeight: '16px', letterSpacing: '0.6px', textTransform: 'uppercase', fontWeight: '500', color: 'var(--color-text-secondary)', backgroundColor: 'var(--vona-table-head)' } },
    // The dark "Console" pill beside the wordmark.
    token: { 'color:ink': { backgroundColor: 'var(--vona-primary)', color: 'var(--vona-on-primary)' } },
    // Initials on Iris subtle in Newsreader, as the canvas draws a person.
    'avatar-fallback': { base: { backgroundColor: 'var(--vona-iris-subtle)', color: 'var(--color-text-accent)', fontFamily: 'var(--font-family-heading)', fontWeight: '400' } },
  },
  adaptations: {
    rules: [{ when: { width: { below: 'md' } }, value: { tokens: PHONE_TYPE } }],
  },
});

export const colorModes = ['light', 'dark'];
