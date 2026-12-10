import Link from 'next/link';
import { SITE } from '@/data/site';
import ContactMailLink from '@/components/ContactMailLink';

/** SIDE-49: minimal footer with contact, Personalize, and source repo (max 5 links). */
export default function SiteFooter() {
  return (
    <footer className="v2 v2-footer">
      <div className="v2-wrap v2-footer-row">
        <p>© 2026 {SITE.name}. {SITE.footerQuote}</p>
        <ul>
          <li><ContactMailLink>Email</ContactMailLink></li>
          <li><a href={SITE.linkedin} rel="me noopener" target="_blank">LinkedIn</a></li>
          <li><a href={SITE.github} rel="me noopener" target="_blank">GitHub</a></li>
          <li><Link href="/theme-personalize">Personalize</Link></li>
          <li><a href={SITE.repo} target="_blank" rel="noopener">Source of this site</a></li>
        </ul>
      </div>
    </footer>
  );
}
