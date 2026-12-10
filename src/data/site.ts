import type { CvConfig } from '@/lib/cv';

/**
 * Site identity and contact (front page, nav, footer).
 * Copy: Jobber's value-prop.md (#2 headline, #1 support), voice-and-tone.md (plain voice).
 */

export const SITE = {
  name: 'Benjamin Sanchez Zebadua',
  shortName: 'Benjamin',
  role: 'Business analyst and developer',
  linkedin: 'https://www.linkedin.com/in/benjaminsanchezzebadua/',
  github: 'https://github.com/neobenjax',
  repo: 'https://github.com/neobenjax/benjamin-sanchez-zebadua',
  /** Jobber value-prop-v2.md option #1 (top pick), Dec 4, 2026. Alternatives in docs/content/hero-options.md. */
  headline: 'I find the real problem first. Then I build it.',
  support:
    'Business people and developers often describe the same need in different words. I make it clear, then I ship it.',
  footerQuote: 'Found it. Built it. Shipped.',
  /**
   * The CV is published; to swap it replace private/cv/benjamin-cv.pdf (one-file change);
   * to hide the button set status back to 'todo'.
   */
  cv: { status: 'ready' } satisfies CvConfig,
} as const;
