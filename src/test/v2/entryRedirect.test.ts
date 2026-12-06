// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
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

  it('only redirects /entry/<article slug> and /insights', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const slugs = new Set(listArticleSlugs());
    for (const r of redirects) {
      if (r.source === '/insights') continue;
      expect(r.source).toMatch(/^\/entry\/[a-z0-9-]+$/);
      expect(slugs.has(r.source.replace('/entry/', ''))).toBe(true);
    }
  });
});

describe('/insights to /articles (D-049)', () => {
  it('permanently redirects /insights to /articles', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const rule = redirects.filter((r) => r.source === '/insights');
    expect(rule).toHaveLength(1);
    expect(rule[0].destination).toBe('/articles');
    expect(rule[0].permanent).toBe(true);
  });

  it('retires the report-only insights pixel-gate route and its smoke and a11y ratchet entries', () => {
    const root = process.cwd();
    const cfg = JSON.parse(fs.readFileSync(path.join(root, 'pixel-gate/pixel-gate.config.json'), 'utf8'));
    expect(cfg.routes.some((r: { path: string }) => r.path.startsWith('/insights'))).toBe(false);
    expect(cfg.routes.some((r: { id: string }) => r.id === 'insights')).toBe(false);
    // /articles stays gated as the replacement, and the home routes stay blocking.
    expect(cfg.routes.some((r: { path: string; blocking: boolean }) => r.path === '/articles' && r.blocking === false)).toBe(true);
    for (const id of ['home', 'home-fold', 'home-footer']) {
      expect(cfg.routes.find((r: { id: string }) => r.id === id)?.blocking).toBe(true);
    }
    const smoke = fs.readFileSync(path.join(root, 'e2e/smoke.spec.ts'), 'utf8');
    expect(/const ROUTES = \[([^\]]*)\]/.exec(smoke)?.[1] ?? '').not.toContain('/insights');
    const baseline = JSON.parse(fs.readFileSync(path.join(root, 'e2e/a11y-baseline.json'), 'utf8'));
    expect(Object.keys(baseline)).not.toContain('/insights');
  });
});
