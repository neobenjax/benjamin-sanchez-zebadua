import type { Metadata } from 'next';
import { SITE } from '@/data/site';
import type { Project } from '@/data/projects';
import { visibleWhy } from '@/lib/projects';

export const SITE_URL = 'https://benjaminsz.com';

export const HOME_TITLE =
  'Benjamin Sanchez Zebadua | Tech Business Analyst, Software Engineer and AI Enablement and Development';

export const NOINDEX_NOFOLLOW_ROBOTS = { index: false, follow: false } as const;

/**
 * Static routes that should be indexed by search engines and included in sitemap.xml.
 * /about and /experience are intentionally excluded while they remain noindex (Q-D5, Q-E7, D-056, D-057).
 * /old, /theme-personalize, /insights, and /entry/* are also excluded.
 */
export const INDEXABLE_STATIC_ROUTES = ['/', '/projects', '/articles'] as const;

export type SectionRoute = '/about' | '/experience' | '/articles' | '/projects';

export interface SectionSeoEntry {
  /** Exact h1 text on the section page, also used as the OG card title. */
  heading: string;
  /** Full document `<title>` (`<heading> | <SITE.name>`). */
  title: string;
  /** Exact meta description, also used as the OG card subline. */
  description: string;
  noindex?: boolean;
}

/**
 * Single source of truth for section route titles, descriptions, and OG card copy
 * so page metadata and opengraph-image/twitter-image routes cannot diverge.
 */
export const SECTION_SEO: Record<SectionRoute, SectionSeoEntry> = {
  '/about': {
    heading: 'About',
    title: `About | ${SITE.name}`,
    description: 'How I work and what I spend time on away from the keyboard.',
    noindex: true,
  },
  '/experience': {
    heading: 'Experience',
    title: `Experience | ${SITE.name}`,
    description: 'Roles, newest first, with one result each.',
    noindex: true,
  },
  '/articles': {
    heading: 'Articles',
    title: `Articles | ${SITE.name}`,
    description: 'Posts and articles by Benjamin Sanchez Zebadua, newest first.',
  },
  '/projects': {
    heading: 'Projects',
    title: `Projects | ${SITE.name}`,
    description: 'Selected software and agent projects and why I built each one.',
  },
};

export function buildSectionMetadata(route: SectionRoute): Metadata {
  const entry = SECTION_SEO[route];
  return buildPageMetadata({
    path: route,
    title: entry.title,
    description: entry.description,
    noindex: entry.noindex,
  });
}

export interface PageMetadataOptions {
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
}

/**
 * Build complete Next.js Metadata for a route, keeping title, description,
 * canonical, Open Graph, and Twitter card fields synchronized.
 */
export function buildPageMetadata({
  path,
  title,
  description,
  noindex,
}: PageMetadataOptions): Metadata {
  const metadata: Metadata = {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE.name,
      locale: 'en_CA',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };

  if (noindex) {
    metadata.robots = { index: false, follow: true };
  }

  return metadata;
}

export function buildProjectMetadata(
  project: Pick<Project, 'id' | 'name' | 'why' | 'whyDraft'>,
  env: Record<string, string | undefined> = process.env,
): Metadata {
  const path = `/projects/${project.id}`;
  const title = `${project.name} | Projects | ${SITE.name}`;
  const whyInfo = visibleWhy(project, env);
  const description = whyInfo?.text ?? `Project notes for ${project.name}.`;

  const metadata = buildPageMetadata({
    path,
    title,
    description,
  });

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      images: [
        {
          url: `${path}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: project.name,
        },
      ],
    },
    twitter: {
      ...metadata.twitter,
      images: [
        {
          url: `${path}/twitter-image`,
          alt: project.name,
        },
      ],
    },
  };
}
