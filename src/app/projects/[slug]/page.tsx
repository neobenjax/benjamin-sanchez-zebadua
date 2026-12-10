import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteFooter from '@/components/v2/SiteFooter';
import { SITE } from '@/data/site';
import { TOP_PROJECTS } from '@/data/projects';
import { visibleWhy } from '@/lib/projects';
import { formatProjectUpdated, getProjectContent, getProjectUpdated, listProjectPageSlugs } from '@/lib/projectContent';
import { renderReadme } from '@/lib/readme';
import { buildProjectMetadata } from '@/lib/seo';
import './project.css';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ slug: string }> {
  return listProjectPageSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = TOP_PROJECTS.find((p) => p.id === slug);
  const content = getProjectContent(slug);
  if (!project || !project.href || !content) {
    return {
      title: `Project not found | ${SITE.name}`,
      robots: { index: false, follow: false },
    };
  }

  return buildProjectMetadata(project, process.env);
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = TOP_PROJECTS.find((p) => p.id === slug);
  const content = getProjectContent(slug);

  if (!project || !project.href || !content) {
    notFound();
  }

  const [owner, repo] = content.repo.split('/');
  const html = await renderReadme(content.markdown, {
    owner,
    repo,
    branch: content.branch,
  });

  const whyInfo = visibleWhy(project, process.env);
  const updatedIso = getProjectUpdated(slug);
  const sourceNote =
    content.source === 'override'
      ? `Written for this site from the repository at commit ${content.basedOn.slice(0, 7)}. The full README is on GitHub.`
      : `From the project README on GitHub, synced at commit ${content.sha.slice(0, 7)}.`;

  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <Link href="/projects" className="v2-link v2-project-back">
            All projects
          </Link>
          <h1 className="v2-page-h1">{project.name}</h1>
          {whyInfo && <p className="v2-page-lead">{whyInfo.text}</p>}
          <p className="v2-project-detail-meta">
            <span className="v2-status" data-shipped={project.status.startsWith('Shipped')}>
              {project.status}
            </span>
            <span>{project.stack.join(', ')}</span>
            {updatedIso && <span>Updated <time dateTime={updatedIso}>{formatProjectUpdated(updatedIso)}</time></span>}
            <a href={project.href} target="_blank" rel="noopener" className="v2-link">
              Source on GitHub
            </a>
          </p>
          <p className="v2-project-source">{sourceNote}</p>
        </header>
        <h2 className="sr-only">Project notes</h2>
        {/* HTML is sanitized through rehype-sanitize inside renderReadme() before highlighting. */}
        <article
          className="v2-readme"
          aria-label="Project notes"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </main>
      <SiteFooter />
    </>
  );
}
