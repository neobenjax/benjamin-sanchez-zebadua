import type { Metadata } from 'next';
import SiteFooter from '@/components/v2/SiteFooter';
import { TOP_PROJECTS } from '@/data/projects';
import { formatProjectUpdated, getProjectUpdated, listProjectPageSlugs } from '@/lib/projectContent';
import { groupProjects, visibleWhy } from '@/lib/projects';
import { buildSectionMetadata } from '@/lib/seo';

export const metadata: Metadata = buildSectionMetadata('/projects');

export default function ProjectsPage() {
  const groups = groupProjects(TOP_PROJECTS);
  const pageSlugs = new Set(listProjectPageSlugs());

  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <h1 className="v2-page-h1">Projects</h1>
          <p className="v2-page-lead">Why I built each one, grouped by where it stands today.</p>
        </header>
        {groups.map((group) => (
          <section
            key={group.id}
            className="v2-project-group"
            aria-labelledby={`projects-group-${group.id}`}
            data-testid={`project-group-${group.id}`}
          >
            <h2 id={`projects-group-${group.id}`} className="v2-project-group-title">
              {group.title}
            </h2>
            <ol className="v2-projects">
              {group.projects.map((p) => {
                const whyInfo = visibleWhy(p, process.env);
                const updatedIso = getProjectUpdated(p.id);
                return (
                  <li key={p.id} className="v2-project" data-testid={`project-${p.id}`}>
                    <h3 className="v2-project-name">
                      {p.href ? <a href={p.href} target="_blank" rel="noopener">{p.name}</a> : p.name}
                    </h3>
                    {whyInfo && <p className="v2-project-why">{whyInfo.text}</p>}
                    <p className="v2-project-meta">
                      <span className="v2-status" data-shipped={p.status.startsWith('Shipped')}>{p.status}</span>
                      <span>{p.stack.join(', ')}</span>
                      {updatedIso && <span>Updated <time dateTime={updatedIso}>{formatProjectUpdated(updatedIso)}</time></span>}
                      {pageSlugs.has(p.id) && (
                        <a href={`/projects/${p.id}`} className="v2-link">
                          Project notes<span className="sr-only"> for {p.name}</span>
                        </a>
                      )}
                      {whyInfo?.draft && <span className="v2-draft">Why line is a draft</span>}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
