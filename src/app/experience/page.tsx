// Placeholder shipped in M1 so the nav has real routes (spec 003 FR-002, D-038). The M2/M3 page replaces this file.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/v2/SiteFooter';

export const metadata: Metadata = {
  title: 'Experience | Benjamin Sanchez Zebadua',
  description: 'Work history and roles across software engineering and product ownership.',
  alternates: { canonical: '/experience' },
  openGraph: {
    url: '/experience',
    title: 'Experience | Benjamin Sanchez Zebadua',
  },
  robots: { index: false, follow: true },
};

export default function ExperiencePage() {
  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <h1 className="v2-page-h1">Experience</h1>
          <p className="v2-page-lead">
            This page is being built. It will hold a clear timeline of roles, problems solved, and what shipped.
          </p>
          <Link href="/" className="v2-link v2-page-back">
            Back to home
          </Link>
        </header>
      </main>
      <SiteFooter />
    </>
  );
}
