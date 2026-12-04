import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import baseline from './a11y-baseline.json';

// M0 smoke + a11y ratchet. Routes that exist today must load, and their
// serious/critical axe findings may only go down versus a11y-baseline.json.
// Any route NOT in the baseline (every v2 route) must have zero findings and one h1.
type Debt = { h1: number; axe: Record<string, number> };
const debt = baseline as unknown as Record<string, Debt | string>;
const ROUTES = ['/', '/theme-personalize', '/insights'];

for (const route of ROUTES) {
  const known = typeof debt[route] === 'object' ? (debt[route] as Debt) : { h1: 1, axe: {} };

  test.describe(`route ${route}`, () => {
    test('responds 200 and h1 count does not regress', async ({ page }) => {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      const h1 = await page.locator('h1').count();
      expect(h1).toBeGreaterThanOrEqual(1);
      expect(h1).toBeLessThanOrEqual(known.h1);
    });

    test('serious/critical axe findings do not regress', async ({ page }) => {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const regressions = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .filter((v) => v.nodes.length > (known.axe[v.id] ?? 0))
        .map((v) => `${v.id}: ${v.nodes.length} node(s), baseline ${known.axe[v.id] ?? 0}`);
      expect(regressions).toEqual([]);
    });
  });
}
