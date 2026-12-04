import { test, expect } from '@playwright/test';

test.describe('SiteNav overflow and keyboard Tab order (T304 / us-008-ac3)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('has no horizontal overflow at 390px on /', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('Tab order from the top is skip link, home link, Projects, Writing, Personalize, Feeling lucky', async ({ page }) => {
    await page.goto('/');

    const expected: Array<{ role: 'link' | 'button'; name: RegExp }> = [
      { role: 'link', name: /skip to content/i },
      { role: 'link', name: /benjamin sanchez zebadua.*home/i },
      { role: 'link', name: /^projects$/i },
      { role: 'link', name: /^writing$/i },
      { role: 'link', name: /^personalize$/i },
      { role: 'button', name: /feeling lucky/i },
    ];

    for (const item of expected) {
      await page.keyboard.press('Tab');
      await expect(page.getByRole(item.role, { name: item.name })).toBeFocused();
    }
  });
});
