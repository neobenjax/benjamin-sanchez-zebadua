// @vitest-environment node
import { describe, it, expect } from 'vitest';
import nextConfig from '../../../next.config';
import { listArticleSlugs } from '@/lib/articles';

describe('/entry/<slug> to /articles/<slug> (FR-007, SC-002, D-048)', () => {
  it('permanently redirects every published article slug', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const slugs = listArticleSlugs();
    expect(slugs.length).toBeGreaterThan(0);
    for (const slug of slugs) {
      const rule = redirects.find((r) => r.source === `/entry/${slug}`);
      expect(rule, slug).toBeDefined();
      expect(rule?.destination).toBe(`/articles/${slug}`);
      expect(rule?.permanent, slug).toBe(true);
    }
  });

  it('does not redirect anything except /entry/<article slug>', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const slugs = new Set(listArticleSlugs());
    for (const r of redirects) {
      expect(r.source).toMatch(/^\/entry\/[a-z0-9-]+$/);
      expect(slugs.has(r.source.replace('/entry/', ''))).toBe(true);
    }
  });

  it('does not redirect /insights', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    expect(redirects.some((r) => r.source.startsWith('/insights'))).toBe(false);
  });
});
