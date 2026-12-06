import { test, expect } from '@playwright/test';

// SIDE 52 / us-016-ac1: the articles index lists posts newest first and the revamped older site posts come last.
test.describe('articles index', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('bsz-booted', '1'));
  });

  test('lists posts newest first with the older site posts at the end (us-016-ac1)', async ({ page }) => {
    await page.goto('/articles');
    const rows = page.getByRole('list', { name: /newest first/i }).getByRole('listitem');
    expect(await rows.count()).toBeGreaterThanOrEqual(8);

    const dates = await rows.evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-date') ?? ''),
    );
    const visible = (await rows.allTextContents()).join(' ');
    expect(visible).not.toMatch(/December|November|October|April|March|May \d/);
    expect(dates.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))).toBe(true);
    expect(dates).toEqual([...dates].sort().reverse());

    const sources = await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-source')));
    expect(sources[0]).toBe('linkedin');
    expect(sources[sources.length - 1]).toBe('site');
    const firstSite = sources.indexOf('site');
    expect(sources.slice(firstSite).every((s) => s === 'site')).toBe(true);
  });

  test('every site post link opens a page, and LinkedIn links leave the site safely', async ({ page, request }) => {
    await page.goto('/articles');
    const links = await page
      .getByRole('list', { name: /newest first/i })
      .getByRole('link')
      .evaluateAll((as) =>
        as.map((a) => ({ href: a.getAttribute('href') ?? '', rel: a.getAttribute('rel') ?? '', target: a.getAttribute('target') ?? '' })),
      );
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) {
      expect(l.href).not.toMatch(/licdn\.com/i);
      if (l.href.startsWith('/')) {
        const res = await request.get(l.href);
        expect(res.status(), l.href).toBe(200);
      } else {
        expect(l.href).toMatch(/^https:\/\/www\.linkedin\.com\//);
        expect(l.target).toBe('_blank');
        expect(l.rel).toContain('noopener');
      }
    }
  });

  test('the built page has no media.licdn.com URL (SC-001)', async ({ request }) => {
    const res = await request.get('/articles');
    expect(res.status()).toBe(200);
    expect(await res.text()).not.toMatch(/media\.licdn\.com/i);
  });
});
