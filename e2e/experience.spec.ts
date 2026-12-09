import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

// The page shows only confirmed roles (confirm !== false). While Benjamin's experience is still draft (Q-E0..Q-E6,
// all roles have confirm: false in the committed data file), four of the interaction tests skip and the page shows its plain empty state.
const FILE = parse(fs.readFileSync(path.join(process.cwd(), 'content/experience/experience.yaml'), 'utf8')) as {
  roles: { title: string; company: string; confirm?: boolean }[];
};
const VISIBLE_ROLES = FILE.roles.filter((r) => r.confirm !== false);
const HAS_ROLES = VISIBLE_ROLES.length > 0;

test.describe('Experience timeline page (/experience)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('renders the h1 and shows exactly the confirmed roles from the data file, or the plain empty state', async ({ page }) => {
    const res = await page.goto('/experience');
    expect(res?.status()).toBe(200);

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Experience');

    const main = page.locator('main#main-content');
    await expect(main.locator('ol.v2-xp > li')).toHaveCount(VISIBLE_ROLES.length);
    if (!HAS_ROLES) {
      await expect(main.getByText('No roles to show yet.')).toBeVisible();
    }
    for (const role of FILE.roles.filter((r) => r.confirm === false)) {
      await expect(main.getByText(role.title, { exact: true })).toHaveCount(0);
    }
  });

  test('drill-down toggles by click and keyboard', async ({ page }) => {
    test.skip(!HAS_ROLES, 'waiting on confirmed experience content (Q-E0..Q-E6)');
    await page.goto('/experience');
    const main = page.locator('main#main-content');
    const details = main.locator('details.v2-xp-more').first();
    await expect(details).toHaveCount(1);
    await expect(details).not.toHaveAttribute('open', '');
    const summary = details.locator('summary');
    await summary.click();
    await expect(details).toHaveAttribute('open', '');
    await summary.press('Enter');
    await expect(details).not.toHaveAttribute('open', '');
    await summary.press('Space');
    await expect(details).toHaveAttribute('open', '');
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
    test.skip(!HAS_ROLES, 'waiting on confirmed experience content (Q-E0..Q-E6)');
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
    test.skip(!HAS_ROLES, 'waiting on confirmed experience content (Q-E0..Q-E6)');
    await page.goto('/experience?pg=1');

    const items = page.locator('ol.v2-xp > li');
    const count = await items.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      await expect(items.nth(i)).toBeVisible();
    }
  });

  test('every role is fully visible (opacity 1) once scrolled into view', async ({ page }) => {
    test.skip(!HAS_ROLES, 'waiting on confirmed experience content (Q-E0..Q-E6)');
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
