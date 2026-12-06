import { test, expect } from '@playwright/test';

const PROJECT_IDS = [
  'candata-mcp',
  'eval-tools-for-agents',
  'companion',
  'nudgenode',
  'skills',
  'mindbubble',
] as const;

test.describe('Projects index page (/projects)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('renders grouped projects, expected headings, GitHub links, and no mobile overflow', async ({ page }) => {
    const res = await page.goto('/projects');
    expect(res?.status()).toBe(200);

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Projects');

    const main = page.locator('main#main-content');
    await expect(main.locator('h2')).toHaveText(['Active', 'In progress']);

    for (const id of PROJECT_IDS) {
      await expect(main.getByTestId(`project-${id}`)).toHaveCount(1);
    }

    const activeSection = main.getByTestId('project-group-active');
    await expect(activeSection.getByTestId('project-eval-tools-for-agents')).toHaveCount(1);

    const projectLinks = await main.locator('.v2-project-name a[href]').evaluateAll((links) =>
      links.map((a) => a.getAttribute('href') || ''),
    );
    expect(projectLinks.length).toBeGreaterThan(0);
    for (const href of projectLinks) {
      expect(href).toMatch(/^https:\/\/github\.com\/neobenjax\//);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
