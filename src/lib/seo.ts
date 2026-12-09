import type { Metadata } from 'next';
import { SITE } from '@/data/site';

export const SITE_URL = 'https://benjaminsz.com';

/**
 * Static routes that should be indexed by search engines and included in sitemap.xml.
 * /about and /experience are intentionally excluded while they remain noindex (Q-D5, Q-D7, D-056, D-057).
 * /old, /theme-personalize, /insights, and /entry/* are also excluded.
 */
export const INDEXABLE_STATIC_ROUTES = ['/', '/projects', '/articles'] as const;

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
