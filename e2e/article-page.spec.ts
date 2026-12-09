import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// SIDE 53 / us-017-ac1: an article page reads on this site, with local media and a canonical link.
// The pixel-gate route list reads this constant (scripts/pixel-gate/config.test.mjs).
const GATED_ARTICLE_PATHS = ['/articles/002-digital-identity-infrastructure'];

const SLUGS = fs
  .readdirSync(path.join(process.cwd(), 'content/articles'))
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''));

const SITE = 'https://benjaminsz.com';

test.describe('article pages', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('the gated article path is one of the real articles', () => {
    for (const p of GATED_ARTICLE_PATHS) expect(SLUGS).toContain(p.replace('/articles/', ''));
  });

  for (const slug of SLUGS) {
    test(`/articles/${slug}: 200, one h1, canonical and Open Graph, local media, no dates (us-017-ac1)`, async ({ page, request }) => {
      const res = await page.goto(`/articles/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main#main-content')).toHaveCount(1);

      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/articles/${slug}`);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `${SITE}/articles/${slug}`);
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
      const ogImage = await page.locator('meta[property="og:image"]').first().getAttribute('content');
      expect(ogImage ?? '').not.toContain('og-image.png');
      expect(ogImage ?? '').toMatch(new RegExp(`^${SITE}/(images/posts/|articles/${slug}/opengraph-image$)`));

      const html = await (await request.get(`/articles/${slug}`)).text();
      expect(html).not.toMatch(/media\.licdn\.com/i);

      // Every image on the page is served from this site and actually loads (lazy images load once scrolled to).
      const imgs = page.locator('main img');
      const count = await imgs.count();
      for (let i = 0; i < count; i++) {
        const img = imgs.nth(i);
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((e) => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0), {
          message: `image ${i} did not load`,
        }).toBe(true);
        const src = await img.evaluate((e) => (e as HTMLImageElement).currentSrc || (e as HTMLImageElement).src);
        expect(new URL(src).origin, src).toBe(new URL(page.url()).origin);
      }

      // Dates stay in the data and out of the page (same rule as /articles).
      await expect(page.locator('main time')).toHaveCount(0);
      const text = await page.locator('main').innerText();
      expect(text).not.toMatch(/\b\d{4}-\d{2}-\d{2}\b/);
      expect(text).not.toMatch(/\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}\b/);
    });

    test(`/entry/${slug} redirects permanently to /articles/${slug} (SC-002)`, async ({ request }) => {
      const res = await request.get(`/entry/${slug}`, { maxRedirects: 0 });
      expect(res.status()).toBe(308);
      expect(new URL(res.headers()['location'], 'http://localhost').pathname).toBe(`/articles/${slug}`);
    });
  }

  test('an unknown article slug is a 404', async ({ request }) => {
    const res = await request.get('/articles/this-post-does-not-exist');
    expect(res.status()).toBe(404);
  });

  test('a path-traversal style slug is a 404, not a file read', async ({ request }) => {
    const res = await request.get('/articles/..%2F..%2Fpackage.json');
    expect([400, 404]).toContain(res.status());
  });

  test('the index links open the article page and the back link returns to /articles', async ({ page }) => {
    await page.goto('/articles');
    const first = page.getByRole('link', { name: /architecture of trust/i });
    await first.click();
    await expect(page).toHaveURL(/\/articles\/002-digital-identity-infrastructure$/);
    await page.getByRole('link', { name: /all articles/i }).click();
    await expect(page).toHaveURL(/\/articles$/);
  });

  test('post 002 shows its new cover with alt text', async ({ page }) => {
    await page.goto('/articles/002-digital-identity-infrastructure');
    const cover = page.locator('img[data-cover="true"]');
    await expect(cover).toHaveCount(1);
    await expect(cover).toHaveAttribute('alt', /stamp/i);
    await expect(cover).toHaveAttribute('src', /\/images\/posts\/002-digital-identity-infrastructure\/cover\.(png|webp)/);
  });

  test('/insights redirects permanently to /articles (D-049)', async ({ request, page }) => {
    for (const from of ['/insights', '/insights?tag=DevOps']) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(308);
      expect(new URL(res.headers()['location'], 'http://localhost').pathname, from).toBe('/articles');
    }
    const res = await page.goto('/insights');
    expect(res?.status()).toBe(200);
    await expect(page).toHaveURL(/\/articles$/);
  });

  for (const slug of SLUGS) {
    test(`/articles/${slug} has zero serious/critical axe violations`, async ({ page }) => {
      await page.goto(`/articles/${slug}`);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const severe = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.length} node(s)`);
      expect(severe).toEqual([]);
    });
  }
});
