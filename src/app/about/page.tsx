// Placeholder shipped in M1 so the nav has real routes (spec 003 FR-002, D-038). The M2/M3 page replaces this file.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/v2/SiteFooter';

export const metadata: Metadata = {
  title: 'About | Benjamin Sanchez Zebadua',
  description: 'How I work and what I spend time on away from the keyboard.',
  alternates: { canonical: '/about' },
  openGraph: {
    url: '/about',
    title: 'About | Benjamin Sanchez Zebadua',
  },
  robots: { index: false, follow: true },
};

export default function AboutPage() {
  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <h1 className="v2-page-h1">About</h1>
          <p className="v2-page-lead">
            This page is being built. It will cover how I work between business needs and code, plus life off the clock.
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
