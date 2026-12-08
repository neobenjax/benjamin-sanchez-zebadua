import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Project detail page (/projects/[slug])', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('us-015-ac1: /projects/companion renders README with loaded raw GitHub hero image, no scripts, zero severe axe issues, and no mobile overflow', async ({
    page,
  }) => {
    const res = await page.goto('/projects/companion');
    expect(res?.status()).toBe(200);

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main#main-content')).toHaveCount(1);

    const article = page.locator('main#main-content article.v2-readme');
    await expect(article).toHaveCount(1);

    const headingCount = await article.locator('h2, h3, h4, h5, h6').count();
    expect(headingCount).toBeGreaterThan(0);

    await expect(article.locator('script')).toHaveCount(0);

    const heroImg = article.locator('img').first();
    await expect(heroImg).toHaveAttribute(
      'src',
      /^https:\/\/raw\.githubusercontent\.com\/neobenjax\/companion\//,
    );
    await heroImg.scrollIntoViewIfNeeded();
    await expect
      .poll(
        async () =>
          heroImg.evaluate((el) => {
            const img = el as HTMLImageElement;
            return img.complete && img.naturalWidth > 0;
          }),
        { timeout: 15000 },
      )
      .toBe(true);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const severe = results.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.length} node(s)`);
    expect(severe).toEqual([]);

    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test('/projects/eval-tools-for-agents responds 200 with one h1', async ({ page }) => {
    const res = await page.goto('/projects/eval-tools-for-agents');
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
  });

  for (const slug of ['candata-mcp', 'eval-tools-for-agents', 'companion', 'nudgenode', 'skills']) {
    test(`/projects/${slug} responds 200 with one h1, ordered headings and zero severe axe issues`, async ({
      page,
    }) => {
      const res = await page.goto(`/projects/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      const blocking = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical' || v.id === 'heading-order')
        .map((v) => `${v.id}: ${v.nodes.length} node(s)`);
      expect(blocking).toEqual([]);
    });
  }

  test('/projects/mindbubble and /projects/nope return 404', async ({ request }) => {
    const mindbubbleRes = await request.get('/projects/mindbubble');
    expect(mindbubbleRes.status()).toBe(404);

    const nopeRes = await request.get('/projects/nope');
    expect(nopeRes.status()).toBe(404);
  });

  test('clicking Project notes in the companion row on /projects reaches /projects/companion', async ({
    page,
  }) => {
    await page.goto('/projects');
    const companionRow = page.getByTestId('project-companion');
    await companionRow.getByRole('link', { name: /Project notes/i }).click();
    await expect(page).toHaveURL(/\/projects\/companion$/);
    await expect(page.locator('h1')).toHaveText('companion');
  });
});
