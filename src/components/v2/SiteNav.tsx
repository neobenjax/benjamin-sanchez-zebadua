import Link from 'next/link';
import BMark from './BMark';
import { SITE } from '@/data/site';
import LuckyButton from './LuckyButton';
import SiteNavLinks, { type NavLinkItem } from './SiteNavLinks';

export const NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Projects', href: '/projects' },
  { label: 'Articles', href: '/articles' },
  { label: 'Experience', href: '/experience' },
  { label: 'About', href: '/about' },
];

/** SIDE-44: name-only wordmark + real route links (spec 003 FR-001, FR-002, D-038). */
export default function SiteNav({ withLucky = true }: { withLucky?: boolean }) {
  return (
    <header className="v2 v2-nav">
      <a className="v2-skip" href="#main-content">Skip to content</a>
      <nav aria-label="Main" className="v2-wrap v2-nav-row">
        <Link href="/" className="v2-brand" aria-label={`${SITE.name}, home`}>
          <BMark />
          <span className="v2-brand-name">{SITE.name}</span>
        </Link>
        <SiteNavLinks links={NAV_LINKS} />
        {withLucky && <LuckyButton />}
      </nav>
      <span className="v2-progress" aria-hidden="true" />
    </header>
  );
}
