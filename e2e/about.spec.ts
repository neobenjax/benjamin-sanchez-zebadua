import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ALT = 'Benjamin seated in a classroom, resting an arm on the back of a chair.';

test.describe('about page (SIDE 56, us-020-ac1)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('shows the post 003 photo and 6 hobby illustrations with alt text, srcset, dimensions, and loaded', async ({ page }) => {
    await page.goto('/about');
    const photo = page.getByTestId('about-photo').getByRole('img');
    await expect(photo).toHaveAttribute('alt', ALT);
    await expect(photo).toBeVisible();
    const loaded = await photo.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0);
    expect(loaded).toBe(true);

    const allImgs = page.locator('main img');
    await expect(allImgs).toHaveCount(7);
    const missingAlt = await allImgs.evaluateAll((imgs) =>
      imgs.filter((i) => !(i.getAttribute('alt') ?? '').trim()).length,
    );
    expect(missingAlt).toBe(0);

    const hobbyImgs = page.locator('.v2-about-hobbies img');
    await expect(hobbyImgs).toHaveCount(6);
    for (let i = 0; i < 6; i += 1) {
      const img = hobbyImgs.nth(i);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute('srcset', /640w/);
      await expect(img).toHaveAttribute('width', '1264');
      await expect(img).toHaveAttribute('height', '848');
      const imgLoaded = await img.evaluate(
        (el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0,
      );
      expect(imgLoaded).toBe(true);
    }
  });

  test('labels remaining draft blocks without an illustrations draft, and has no horizontal scroll', async ({ page }) => {
    await page.goto('/about');
    const drafts = page.locator('[data-draft="true"]');
    const count = await drafts.count();
    for (let i = 0; i < count; i += 1) {
      await expect(drafts.nth(i)).toContainText(/^\s*Draft/);
    }
    await expect(page.locator('[data-draft-id="illustrations"]')).toHaveCount(0);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });

  test('has zero axe violations of any impact', async ({ page }) => {
    await page.goto('/about');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
});
