import { test, expect } from '@playwright/test';

const HEADLINE = 'I find the real problem first. Then I build it.';

test.describe('Story Mode boot', () => {
  test('plays on first visit, Skip lands on the hero, and it does not replay this session', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const skip = page.getByRole('button', { name: /skip intro/i });
    await expect(skip).toBeVisible();
    await expect(skip).toBeFocused();
    await skip.click();
    await expect(skip).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HEADLINE);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page.locator('main')).not.toHaveAttribute('inert', '');
    await page.reload();
    await page.waitForTimeout(300);
    await expect(page.getByRole('button', { name: /skip intro/i })).toHaveCount(0);
  });

  test('Replay intro plays it again on demand', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /replay intro/i }).click();
    await expect(page.getByRole('dialog', { name: /intro/i })).toBeVisible();
    await expect(page.locator('main')).toHaveAttribute('inert', '');
  });

  test('Escape skips', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /skip intro/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: /skip intro/i })).toHaveCount(0);
  });

  test('ends by itself in under 3.5 seconds', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /skip intro/i })).toHaveCount(0, { timeout: 3500 });
  });

  test('reduced motion: no boot at all', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(400);
    await expect(page.getByRole('button', { name: /skip intro/i })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('pixel-gate mode (?pg=1): no boot', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?pg=1');
    await page.waitForTimeout(400);
    await expect(page.getByRole('button', { name: /skip intro/i })).toHaveCount(0);
  });
});

test.describe('no-JS fallback', () => {
  test.use({ javaScriptEnabled: false });
  test('hero and every reveal target are visible without JavaScript', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HEADLINE);
    const reveals = page.locator('.v2-reveal');
    const n = await reveals.count();
    expect(n).toBeGreaterThan(8);
    for (let i = 0; i < n; i++) {
      const el = reveals.nth(i);
      // Reveals are pure CSS (no JS needed); once an element is in view it must be fully shown.
      await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(150);
      const op = await el.evaluate((e) => getComputedStyle(e).opacity);
      expect(Number(op)).toBeGreaterThan(0.99);
    }
    await expect(page.locator('[data-boot]')).toHaveCount(0);
  });
});

test.describe('scroll-driven reveals', () => {
  test('reduced motion: reveal targets are fully visible before scrolling to them', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const last = page.locator('.v2-reveal').last();
    const op = await last.evaluate((e) => getComputedStyle(e).opacity);
    expect(Number(op)).toBe(1);
  });
});

test.describe('motion on', () => {
  test.use({ reducedMotion: 'no-preference' });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('bsz-booted', '1'));
  });

  test('every reveal reaches full opacity at the bottom of the page, and the level bar fills', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(250);
    const last = page.locator('.v2-reveal').last();
    expect(Number(await last.evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.99);
    const sx = await page.locator('.v2-progress').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
    expect(sx).toBeGreaterThan(0.95);
  });

  test('Feeling lucky changes the illustration filter (art follows the palette)', async ({ page }) => {
    await page.goto('/');
    const img = page.locator('.v2-hero .v2-art img');
    const before = await img.evaluate((e) => getComputedStyle(e).filter);
    let changed = false;
    for (let i = 0; i < 4 && !changed; i++) {
      await page.getByRole('button', { name: /feeling lucky/i }).click();
      await page.waitForTimeout(800);
      changed = (await img.evaluate((e) => getComputedStyle(e).filter)) !== before;
    }
    expect(changed).toBe(true);
  });
});
