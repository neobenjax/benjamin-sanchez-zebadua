import { test, expect } from '@playwright/test';

test.describe('Experience timeline page (/experience)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('renders h1, role headings, CanData and BBVA titles, and toggles BBVA details by click and keyboard', async ({ page }) => {
    const res = await page.goto('/experience');
    expect(res?.status()).toBe(200);

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Experience');

    const main = page.locator('main#main-content');
    const h2s = main.locator('h2');
    expect(await h2s.count()).toBeGreaterThanOrEqual(2);

    await expect(main.getByRole('heading', { level: 2, name: 'Project Lead & Solutions Architect (open-source)' })).toBeVisible();
    await expect(main.getByRole('heading', { level: 2, name: 'Senior Software Developer' })).toBeVisible();

    const bbvaDetails = main.locator('details.v2-xp-more', {
      has: page.locator('summary', { hasText: /Senior Software Developer at BBVA/i }),
    });
    await expect(bbvaDetails).toHaveCount(1);
    await expect(bbvaDetails).not.toHaveAttribute('open', '');

    const summary = bbvaDetails.locator('summary');
    await summary.click();
    await expect(bbvaDetails).toHaveAttribute('open', '');

    await summary.press('Enter');
    await expect(bbvaDetails).not.toHaveAttribute('open', '');

    await summary.press('Space');
    await expect(bbvaDetails).toHaveAttribute('open', '');
  });

  test('has no horizontal overflow at 390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/experience');

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test('reduced-motion emulation shows static content with animation-name none', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/experience');

    const items = page.locator('ol.v2-xp > li');
    const count = await items.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const item = items.nth(i);
      await expect(item).toBeVisible();
      const styles = await item.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { animationName: cs.animationName, opacity: cs.opacity };
      });
      expect(styles.animationName).toBe('none');
      expect(styles.opacity).toBe('1');
    }
  });

  test('?pg=1 renders all roles visible', async ({ page }) => {
    await page.goto('/experience?pg=1');

    const items = page.locator('ol.v2-xp > li');
    const count = await items.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      await expect(items.nth(i)).toBeVisible();
    }
  });

  test('keeps roles visible with opacity 1 when animation-timeline is unsupported', async ({ page }) => {
    await page.goto('/experience');

    const items = page.locator('ol.v2-xp > li');
    const count = await items.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const item = items.nth(i);
      await item.scrollIntoViewIfNeeded();
      await expect(item).toBeVisible();
      const opacity = await item.evaluate((el) => getComputedStyle(el).opacity);
      expect(opacity).toBe('1');
    }
  });
});
