import type { MetadataRoute } from 'next';
import { INDEXABLE_STATIC_ROUTES, SITE_URL } from '@/lib/seo';
import { listProjectPageSlugs } from '@/lib/projectContent';
import { articleCanonicalPath, listArticleSlugs } from '@/lib/articles';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths: string[] = [
    ...INDEXABLE_STATIC_ROUTES,
    ...listProjectPageSlugs().map((slug) => `/projects/${slug}`),
    ...listArticleSlugs().map((slug) => articleCanonicalPath(slug)),
  ];

  return paths.map((p) => ({
    url: p === '/' ? SITE_URL : `${SITE_URL}${p}`,
  }));
}
