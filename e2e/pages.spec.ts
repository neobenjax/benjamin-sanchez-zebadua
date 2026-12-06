import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openNavIfCollapsed } from './helpers/nav';

const V2_PAGES = [
  { path: '/projects', navLabel: 'Projects' },
  { path: '/articles', navLabel: 'Articles' },
  { path: '/experience', navLabel: 'Experience' },
  { path: '/about', navLabel: 'About' },
] as const;

for (const { path: route, navLabel } of V2_PAGES) {
  test.describe(`v2 route ${route}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
    });

    test('responds 200, has one h1, main#main-content, aria-current="page", and no dead same-origin hrefs', async ({ page, request }) => {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);

      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main#main-content')).toHaveCount(1);

      await openNavIfCollapsed(page);
      const nav = page.getByRole('navigation', { name: /main/i });
      await expect(nav.getByRole('link', { name: navLabel })).toHaveAttribute('aria-current', 'page');

      const origin = new URL(page.url()).origin;
      const hrefs = await page.locator('a[href]').evaluateAll((links) =>
        links.map((a) => a.getAttribute('href') || '').filter(Boolean),
      );
      const checked = new Set<string>();
      for (const href of hrefs) {
        if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) continue;
        const resolved = new URL(href, page.url());
        if (resolved.origin !== origin) continue;
        const target = `${resolved.origin}${resolved.pathname}${resolved.search}`;
        if (checked.has(target)) continue;
        checked.add(target);
        const checkRes = await request.get(target);
        expect(checkRes.status(), `dead same-origin link ${href} on ${route}`).toBeLessThan(400);
      }
    });

    test('has zero serious/critical axe violations', async ({ page }) => {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const severe = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.length} node(s)`);
      expect(severe).toEqual([]);
    });
  });
}
