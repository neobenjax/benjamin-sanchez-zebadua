import { describe, it, expect } from 'vitest';
import sitemap from '@/app/sitemap';
import { INDEXABLE_STATIC_ROUTES, SITE_URL } from '@/lib/seo';
import { listProjectPageSlugs } from '@/lib/projectContent';
import { articleCanonicalPath, listArticleSlugs } from '@/lib/articles';
import { metadata as aboutMetadata } from '@/app/about/page';
import { metadata as experienceMetadata } from '@/app/experience/page';

const EXCLUDED_ROUTES = [
  '/about',
  '/experience',
  '/old',
  '/theme-personalize',
  '/insights',
];

describe('sitemap.xml (SIDE-62 / FR-002)', () => {
  it('lists only indexable routes derived from the shared route list plus dynamic slugs', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    for (const url of urls) {
      expect(url.startsWith(SITE_URL)).toBe(true);
    }

    const expectedPaths = [
      ...INDEXABLE_STATIC_ROUTES,
      ...listProjectPageSlugs().map((slug) => `/projects/${slug}`),
      ...listArticleSlugs().map((slug) => articleCanonicalPath(slug)),
    ];

    const expectedUrls = expectedPaths.map((p) => (p === '/' ? SITE_URL : `${SITE_URL}${p}`));
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.sort()).toEqual([...expectedUrls].sort());
  });

  it('never includes noindex, legacy, tool, or redirect routes', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    for (const excluded of EXCLUDED_ROUTES) {
      expect(urls).not.toContain(`${SITE_URL}${excluded}`);
      expect(INDEXABLE_STATIC_ROUTES).not.toContain(excluded);
    }

    for (const url of urls) {
      expect(url).not.toMatch(/\/entry\//);
      expect(url.toLowerCase()).not.toContain('cv');
      expect(url.toLowerCase()).not.toContain('.pdf');
      expect(url.toLowerCase()).not.toContain('/api/');
    }
  });

  it('keeps /about and /experience marked noindex in their page metadata', () => {
    expect((aboutMetadata.robots as { index?: boolean } | undefined)?.index).toBe(false);
    expect((experienceMetadata.robots as { index?: boolean } | undefined)?.index).toBe(false);
  });
});
