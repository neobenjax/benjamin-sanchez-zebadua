import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test.describe('CV download hardening (SIDE-62)', () => {
  test('old public PDF URL returns 404', async ({ request }) => {
    const res = await request.get('/benjamin-cv.pdf');
    expect(res.status()).toBe(404);
  });

  test('GET /api/cv returns 404 with X-Robots-Tag noindex', async ({ request }) => {
    const res = await request.get('/api/cv');
    expect(res.status()).toBe(404);
    expect(res.headers()['x-robots-tag']).toContain('noindex');
  });

  test('POST /api/cv returns 200 application/pdf with strict headers and %PDF body', async ({
    request,
  }) => {
    const res = await request.post('/api/cv');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe('application/pdf');
    expect(res.headers()['content-disposition']).toContain('attachment');
    expect(res.headers()['content-disposition']).toContain('Benjamin-Sanchez-Zebadua-CV.pdf');
    expect(res.headers()['x-robots-tag']).toContain('noindex');
    expect(res.headers()['cache-control']).toContain('no-store');

    const buf = await res.body();
    expect(buf.subarray(0, 4).toString('latin1')).toBe('%PDF');
  });

  test('home page HTML has no .pdf and no href containing cv', async ({ page }) => {
    await page.goto('/');
    const html = await page.content();
    expect(html.toLowerCase()).not.toContain('.pdf');
    const hrefs = await page.locator('a[href]').evaluateAll((els) =>
      els.map((el) => el.getAttribute('href') ?? '')
    );
    for (const href of hrefs) {
      expect(href.toLowerCase()).not.toContain('cv');
    }
  });

  test('home page shows Download CV button with no cv/.pdf links and clean HTML source', async ({
    page,
    request,
  }) => {
    const res = await request.get('/');
    expect(res.status()).toBe(200);
    const rawHtml = (await res.text()).toLowerCase();
    expect(rawHtml).not.toContain('.pdf');
    expect(rawHtml).not.toContain('/api/cv');

    await page.goto('/?pg=1');
    const button = page.getByRole('button', { name: 'Download CV' });
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeVisible();

    const hrefs = await page.locator('a[href]').evaluateAll((els) =>
      els.map((el) => el.getAttribute('href') ?? '')
    );
    for (const href of hrefs) {
      expect(href.toLowerCase()).not.toContain('cv');
      expect(href.toLowerCase()).not.toContain('.pdf');
    }
  });

  test('clicking Download CV downloads Benjamin-Sanchez-Zebadua-CV.pdf starting with %PDF', async ({
    page,
  }) => {
    await page.goto('/?pg=1');
    const button = page.getByRole('button', { name: 'Download CV' });
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeVisible();

    const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
    expect(download.suggestedFilename()).toBe('Benjamin-Sanchez-Zebadua-CV.pdf');
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const header = Buffer.alloc(4);
    const fd = fs.openSync(filePath!, 'r');
    try {
      fs.readSync(fd, header, 0, 4, 0);
    } finally {
      fs.closeSync(fd);
    }
    expect(header.toString('latin1')).toBe('%PDF');
  });

  test('Download CV button is reachable by keyboard and downloads on Enter', async ({ page }) => {
    await page.goto('/?pg=1');
    const button = page.getByRole('button', { name: 'Download CV' });
    await button.scrollIntoViewIfNeeded();
    await button.focus();
    await expect(button).toBeFocused();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.keyboard.press('Enter'),
    ]);
    expect(download.suggestedFilename()).toBe('Benjamin-Sanchez-Zebadua-CV.pdf');
  });
});
