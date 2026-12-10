import { describe, it, expect } from 'vitest';
import robots from '@/app/robots';
import { SITE_URL } from '@/lib/seo';

describe('robots.txt (SIDE-62 / FR-002)', () => {
  it('allows all crawlers and points to the production sitemap.xml', () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];

    expect(rules.length).toBeGreaterThanOrEqual(1);
    const wildcardRule = rules.find((r) => r.userAgent === '*');
    expect(wildcardRule).toBeDefined();
    expect(wildcardRule?.allow).toBe('/');
    expect(wildcardRule?.disallow).toEqual(['/api/']);
    expect(config.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });
});
