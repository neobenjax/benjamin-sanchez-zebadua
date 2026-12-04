/**
 * Site identity and contact (front page, nav, footer).
 * Copy: Jobber's value-prop.md (#2 headline, #1 support), voice-and-tone.md (plain voice).
 */
export interface CvAsset {
  href: string;
  label: string;
}

export const SITE = {
  name: 'Benjamin Sanchez Zebadua',
  shortName: 'Benjamin',
  role: 'Business analyst and developer',
  email: 'benjaminsz.work@gmail.com',
  linkedin: 'https://www.linkedin.com/in/benjaminsanchezzebadua/',
  github: 'https://github.com/neobenjax',
  repo: 'https://github.com/neobenjax/benjamin-sanchez-zebadua',
  /** Jobber value-prop-v2.md option #1 (top pick), Dec 4, 2026. Alternatives in docs/content/hero-options.md. */
  headline: 'I find the real problem first. Then I build it.',
  support:
    'Business people and developers often describe the same need in different words. I make it clear, then I ship it.',
  footerQuote: 'Found it. Built it. Shipped.',
  /**
   * TODO(SIDE-57): pluggable CV asset. There is no master CV yet, and the tailored
   * Commissionaires CV must not be published. Set to { href: '/cv/benjamin-sanchez-zebadua.pdf', label: 'CV (PDF)' }
   * once Benjamin provides the file.
   */
  cv: null as CvAsset | null,
} as const;
