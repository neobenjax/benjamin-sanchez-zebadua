import type { Metadata } from 'next';
import './experience.css';
import SiteFooter from '@/components/v2/SiteFooter';
import ExperienceTimeline from '@/components/v2/ExperienceTimeline';
import { buildTimeline, loadExperience } from '@/lib/experience/load';

export const metadata: Metadata = {
  title: 'Experience | Benjamin Sanchez Zebadua',
  description: 'Roles, newest first, with one result each.',
  alternates: { canonical: '/experience' },
  // noindex is removed only in the later content PR that lands Benjamin's confirmed data (Q-D7).
  robots: { index: false, follow: true },
  openGraph: {
    url: '/experience',
    title: 'Experience | Benjamin Sanchez Zebadua',
  },
};

export default function ExperiencePage() {
  const data = loadExperience();
  const timeline = buildTimeline(data, process.env);

  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <h1 className="v2-page-h1">Experience</h1>
          <p className="v2-page-lead">
            Roles, newest first, with one result each. Only facts I have confirmed are shown.
          </p>
        </header>
        <ExperienceTimeline roles={timeline.roles} languages={timeline.languages} />
      </main>
      <SiteFooter />
    </>
  );
}
