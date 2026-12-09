import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ALT = 'Benjamin seated in a classroom, resting an arm on the back of a chair.';

test.describe('about page (SIDE 56, us-020-ac1)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('shows the post 003 photo with its alt text, loaded, and every image has alt text', async ({ page }) => {
    await page.goto('/about');
    const photo = page.getByTestId('about-photo').getByRole('img');
    await expect(photo).toHaveAttribute('alt', ALT);
    await expect(photo).toBeVisible();
    const loaded = await photo.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0);
    expect(loaded).toBe(true);
    const missingAlt = await page.locator('main img').evaluateAll((imgs) =>
      imgs.filter((i) => !(i.getAttribute('alt') ?? '').trim()).length,
    );
    expect(missingAlt).toBe(0);
  });

  test('labels every draft block, and the page has no horizontal scroll', async ({ page }) => {
    await page.goto('/about');
    const drafts = page.locator('[data-draft="true"]');
    const count = await drafts.count();
    for (let i = 0; i < count; i += 1) {
      await expect(drafts.nth(i)).toContainText(/^\s*Draft/);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('has zero axe violations of any impact', async ({ page }) => {
    await page.goto('/about');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
});
