import { test, expect } from '@playwright/test';

const NAV_ROUTES = ['/', '/projects', '/articles', '/experience', '/about'] as const;

test.describe('SiteNav overflow, route links, and keyboard Tab order (T304 / us-008-ac2, us-008-ac3)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  for (const route of NAV_ROUTES) {
    test(`has no horizontal overflow at 390px on ${route}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }

  test('has no horizontal overflow at 390px on / after Feeling lucky shows Back to default', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: /feeling lucky/i }).click();
    await expect(page.getByRole('button', { name: /back to default/i })).toBeVisible();
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('Tab order from the top is skip link, home link, Projects, Articles, Experience, About, Feeling lucky', async ({ page }) => {
    await page.goto('/');

    const expected: Array<{ role: 'link' | 'button'; name: RegExp }> = [
      { role: 'link', name: /skip to content/i },
      { role: 'link', name: /benjamin sanchez zebadua.*home/i },
      { role: 'link', name: /^projects$/i },
      { role: 'link', name: /^articles$/i },
      { role: 'link', name: /^experience$/i },
      { role: 'link', name: /^about$/i },
      { role: 'button', name: /feeling lucky/i },
    ];

    for (const item of expected) {
      await page.keyboard.press('Tab');
      await expect(page.getByRole(item.role, { name: item.name })).toBeFocused();
    }
  });

  test('clicking Projects navigates to /projects, not a front-page anchor (us-008-ac2)', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: /main/i }).getByRole('link', { name: 'Projects' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    expect(new URL(page.url()).hash).toBe('');
  });

  for (const route of ['/projects', '/?pg=1'] as const) {
    test(`focus order matches visual order in the nav at 390x844 on ${route} (WCAG 2.4.3)`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route);

      // First Tab lands on the skip link; the next 6 Tabs traverse the visible nav controls.
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: /skip to content/i })).toBeFocused();

      const tabbed: Array<{ label: string; top: number; left: number }> = [];
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Tab');
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          return {
            label: (el.getAttribute('aria-label') || el.textContent || '').trim(),
            top: rect.top,
            left: rect.left,
          };
        });
        expect(info).not.toBeNull();
        tabbed.push(info!);
      }

      const visualOrder = [...tabbed].sort((a, b) =>
        Math.abs(a.top - b.top) <= 8 ? a.left - b.left : a.top - b.top,
      );

      expect(tabbed.map((item) => item.label)).toEqual(visualOrder.map((item) => item.label));
    });
  }
});
