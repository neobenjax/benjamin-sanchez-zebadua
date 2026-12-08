import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const LABELS = ['Projects', 'Articles', 'Experience', 'About'] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
});

test.describe('nav disclosure menu at 390px (SIDE-66, us-008-ac3)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
  });

  test('starts collapsed behind an icon-only menu button with aria-expanded and aria-controls', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.getByRole('button', { name: /^(open|close) menu$/i });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const controls = await toggle.getAttribute('aria-controls');
    expect(controls).toBeTruthy();
    await expect(page.locator(`#${controls}`)).toBeHidden();
    for (const label of LABELS) {
      await expect(page.getByRole('link', { name: label })).toHaveCount(0);
    }
  });

  test('opens with the keyboard, keeps focus on the button, and Escape closes and returns focus', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.getByRole('button', { name: /^(open|close) menu$/i });
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toBeFocused();
    for (const label of LABELS) {
      await expect(page.getByRole('navigation', { name: /main/i }).getByRole('link', { name: label })).toBeVisible();
    }
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Projects' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await expect(page.getByRole('link', { name: 'Projects' })).toHaveCount(0);
  });

  test('choosing a link navigates and leaves the menu closed on the new page', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.getByRole('button', { name: /^(open|close) menu$/i });
    await toggle.click();
    await page.getByRole('navigation', { name: /main/i }).getByRole('link', { name: 'Articles' }).click();
    await expect(page).toHaveURL(/\/articles$/);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(page.getByRole('link', { name: 'Articles' })).toHaveAttribute('aria-current', 'page');
  });

  test('a tap outside the header closes the menu', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.getByRole('button', { name: /^(open|close) menu$/i });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.locator('main#main-content').click({ position: { x: 5, y: 400 } });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('is icon-only and names itself "Open menu" when closed and "Close menu" when open', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.locator('button.v2-nav-toggle');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAccessibleName('Open menu');
    await expect(toggle).toHaveAttribute('aria-label', 'Open menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-controls', 'site-nav-links');
    expect((await toggle.innerText()).trim()).toBe('');
    await expect(toggle.locator('svg.v2-nav-icon-menu')).toBeVisible();
    await expect(toggle.locator('svg.v2-nav-icon-close')).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAccessibleName('Close menu');
    await expect(toggle).toHaveAttribute('aria-label', 'Close menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle.locator('svg.v2-nav-icon-menu')).toBeHidden();
    await expect(toggle.locator('svg.v2-nav-icon-close')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAccessibleName('Open menu');
    await expect(toggle).toBeFocused();
  });

  test('has a tap target of at least 44x44px, closed and open', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.locator('button.v2-nav-toggle');
    const closed = (await toggle.boundingBox())!;
    expect(closed.width).toBeGreaterThanOrEqual(44);
    expect(closed.height).toBeGreaterThanOrEqual(44);
    await toggle.click();
    const open = (await toggle.boundingBox())!;
    expect(open.width).toBeGreaterThanOrEqual(44);
    expect(open.height).toBeGreaterThanOrEqual(44);
  });

  test('shows a visible focus ring when reached with the keyboard', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.locator('button.v2-nav-toggle');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(toggle).toBeFocused();
    const ring = await toggle.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), color: cs.outlineColor, matches: el.matches(':focus-visible') };
    });
    expect(ring.matches).toBe(true);
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThanOrEqual(2);
    expect(ring.color).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  });

  test('opening the menu moves nothing above it and adds no horizontal scroll', async ({ page }) => {
    await page.goto('/projects');
    const toggle = page.getByRole('button', { name: /^(open|close) menu$/i });
    const brand = page.getByRole('link', { name: /benjamin sanchez zebadua.*home/i });
    const before = { brand: await brand.boundingBox(), toggle: await toggle.boundingBox() };
    await toggle.click();
    await expect(page.getByRole('link', { name: 'About' })).toBeVisible();
    const after = { brand: await brand.boundingBox(), toggle: await toggle.boundingBox() };
    expect(after).toEqual(before);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('has no layout shift from the header while the page loads', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __shifts: number[] }).__shifts = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean; sources?: Array<{ node?: Node }> }>) {
          const inHeader = (e.sources ?? []).some((s) => s.node && (s.node as Element).closest?.('header'));
          if (!e.hadRecentInput && inHeader) (window as unknown as { __shifts: number[] }).__shifts.push(e.value);
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: /^(open|close) menu$/i })).toBeVisible();
    const shifts = await page.evaluate(() => (window as unknown as { __shifts: number[] }).__shifts);
    expect(shifts).toEqual([]);
  });

  for (const route of ['/', '/projects', '/articles'] as const) {
    test(`has zero axe violations on ${route}, closed and open`, async ({ page }) => {
      await page.goto(route);
      const closed = await new AxeBuilder({ page }).include('header').withTags(WCAG).analyze();
      expect(closed.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      await page.getByRole('button', { name: /^(open|close) menu$/i }).click();
      const open = await new AxeBuilder({ page }).include('header').withTags(WCAG).analyze();
      expect(open.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
});

test.describe('nav at 1440px (SIDE-66)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('shows the four links on one line and no menu button', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('button', { name: /^(open|close) menu$/i })).toBeHidden();
    const nav = page.getByRole('navigation', { name: /main/i });
    const tops: number[] = [];
    for (const label of LABELS) {
      const link = nav.getByRole('link', { name: label });
      await expect(link).toBeVisible();
      tops.push((await link.boundingBox())!.y);
    }
    expect(new Set(tops.map((t) => Math.round(t))).size).toBe(1);
  });

  test('has zero axe violations in the header', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page }).include('header').withTags(WCAG).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('growing the window from narrow to wide closes an open menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/projects');
    const toggle = page.getByRole('button', { name: /^(open|close) menu$/i });
    await toggle.click();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('nav without JavaScript at 390px (SIDE-66)', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test('keeps the plain link row, hides the inert menu button, and the links work', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('button', { name: /^(open|close) menu$/i })).toBeHidden();
    const nav = page.getByRole('navigation', { name: /main/i });
    for (const label of LABELS) {
      await expect(nav.getByRole('link', { name: label })).toBeVisible();
    }
    await nav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about$/);
  });
});
