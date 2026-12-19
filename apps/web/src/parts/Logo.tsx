import { ui } from '../copy/index.ts';

/**
 * The Biziness wordmark: Newsreader, a Saffron dot over the dotless i. The text is
 * stretched to a fixed length so the dot stays over the i whatever font loads.
 */
export function Logo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <svg role="img" aria-label={ui.brand} viewBox="0 0 92 30" height={size === 'sm' ? '1.375rem' : '1.75rem'}>
      <text x="0" y="23" fontFamily="var(--font-family-heading)" fontSize="26" fill="currentColor" textLength="91" lengthAdjust="spacingAndGlyphs">
        Bıziness
      </text>
      <circle cx="20.6" cy="7.4" r="2.5" fill="var(--vona-saffron)" />
    </svg>
  );
}
