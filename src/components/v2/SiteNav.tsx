import Link from 'next/link';
import BMark from './BMark';
import { SITE } from '@/data/site';
import LuckyButton from './LuckyButton';

export const NAV_LINKS = [
  { label: 'Projects', href: '/#projects' },
  { label: 'Writing', href: '/#writing' },
  { label: 'Personalize', href: '/theme-personalize' },
];

/** SIDE-44. Experience and About links are added when those pages exist (M3). */
export default function SiteNav({ withLucky = true }: { withLucky?: boolean }) {
  return (
    <header className="v2 v2-nav">
      <a className="v2-skip" href="#main-content">Skip to content</a>
      <nav aria-label="Main" className="v2-wrap v2-nav-row">
        <Link href="/" className="v2-brand" aria-label={`${SITE.name}, home`}>
          <BMark />
          <span className="v2-brand-name">{SITE.name}</span>
        </Link>
        <ul className="v2-nav-links">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
        {withLucky && <LuckyButton />}
      </nav>
      <span className="v2-progress" aria-hidden="true" />
    </header>
  );
}
