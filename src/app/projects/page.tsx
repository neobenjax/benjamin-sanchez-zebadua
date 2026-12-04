// Placeholder shipped in M1 so the nav has real routes (spec 003 FR-002, D-038). The M2/M3 page replaces this file.
import type { Metadata } from 'next';
import SiteFooter from '@/components/v2/SiteFooter';
import { TOP_PROJECTS } from '@/data/projects';
import { visibleWhy } from '@/lib/projects';

export const metadata: Metadata = {
  title: 'Projects | Benjamin Sanchez Zebadua',
  description: 'Selected software and agent projects and why I built each one.',
  alternates: { canonical: '/projects' },
  openGraph: {
    url: '/projects',
    title: 'Projects | Benjamin Sanchez Zebadua',
  },
};

export default function ProjectsPage() {
  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <h1 className="v2-page-h1">Projects</h1>
          <p className="v2-page-lead">Why I built each one. Deeper project notes are coming in the next milestone.</p>
        </header>
        <ol className="v2-projects">
          {TOP_PROJECTS.map((p) => {
            const whyInfo = visibleWhy(p, process.env);
            return (
              <li key={p.id} className="v2-project" data-testid={`project-${p.id}`}>
                <h2 className="v2-project-name">
                  {p.href ? <a href={p.href} target="_blank" rel="noopener">{p.name}</a> : p.name}
                </h2>
                {whyInfo && <p className="v2-project-why">{whyInfo.text}</p>}
                <p className="v2-project-meta">
                  <span className="v2-status" data-shipped={p.status.startsWith('Shipped')}>{p.status}</span>
                  <span>{p.stack.join(', ')}</span>
                  {whyInfo?.draft && <span className="v2-draft">Why line is a draft</span>}
                </p>
              </li>
            );
          })}
        </ol>
      </main>
      <SiteFooter />
    </>
  );
}
