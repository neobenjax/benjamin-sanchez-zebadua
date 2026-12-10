import { test, expect } from '@playwright/test';

const ROUTES = [
  '/',
  '/projects',
  '/articles',
  '/experience',
  '/about',
  '/articles/002-digital-identity-infrastructure',
  '/articles/mutchmor-2025',
  '/projects/companion',
] as const;

const NOINDEX_ROUTES = new Set(['/experience', '/about']);

function extractTagContent(html: string, regex: RegExp): string | null {
  const m = regex.exec(html);
  return m?.[1]?.trim() ?? null;
}

function toLocalPath(rawUrl: string): string {
  if (rawUrl.startsWith('https://benjaminsz.com')) {
    return rawUrl.slice('https://benjaminsz.com'.length) || '/';
  }
  return rawUrl;
}

test.describe('SEO metadata, OG images, sitemap, robots, and JSON-LD (SIDE-62 / US-026)', () => {
  test('every public route has unique title, description, canonical, og/twitter tags, and valid og:image', async ({
    request,
  }) => {
    const seenTitles = new Set<string>();

    for (const route of ROUTES) {
      const res = await request.get(route);
      expect(res.status(), route).toBe(200);
      const html = await res.text();

      const title = extractTagContent(html, /<title>([^<]+)<\/title>/i);
      expect(title, `${route} <title>`).toBeTruthy();
      if (route === '/') {
        expect(title).toBe(
          'Benjamin Sanchez Zebadua | Tech Business Analyst, Software Engineer and AI Enablement and Development',
        );
      }
      expect(title, `${route} FinTech check`).not.toMatch(/fintech/i);
      expect(seenTitles.has(title!), `duplicate title on ${route}: ${title}`).toBe(false);
      seenTitles.add(title!);

      const description = extractTagContent(
        html,
        /<meta\s+name="description"\s+content="([^"]+)"/i,
      );
      expect(description, `${route} meta description`).toBeTruthy();
      expect(description, `${route} description FinTech check`).not.toMatch(/fintech/i);

      const canonical = extractTagContent(
        html,
        /<link\s+rel="canonical"\s+href="([^"]+)"/i,
      );
      expect(canonical, `${route} canonical`).toBeTruthy();

      const ogTitle = extractTagContent(
        html,
        /<meta\s+property="og:title"\s+content="([^"]+)"/i,
      );
      const ogDescription = extractTagContent(
        html,
        /<meta\s+property="og:description"\s+content="([^"]+)"/i,
      );
      const ogImage = extractTagContent(
        html,
        /<meta\s+property="og:image"\s+content="([^"]+)"/i,
      );
      const twitterTitle = extractTagContent(
        html,
        /<meta\s+name="twitter:title"\s+content="([^"]+)"/i,
      );
      const twitterImage = extractTagContent(
        html,
        /<meta\s+name="twitter:image"\s+content="([^"]+)"/i,
      );

      expect(ogTitle, `${route} og:title`).toBeTruthy();
      if (route === '/') {
        const expectedHomeOgTitle =
          'Benjamin Sanchez Zebadua | Tech Business Analyst, Software Engineer and AI Enablement and Development';
        expect(ogTitle).toBe(expectedHomeOgTitle);
        expect(twitterTitle).toBe(expectedHomeOgTitle);
      }
      expect(ogDescription, `${route} og:description`).toBeTruthy();
      expect(ogImage, `${route} og:image`).toBeTruthy();
      expect(ogImage, `${route} og:image should not be og-image.png`).not.toContain('og-image.png');
      expect(twitterImage, `${route} twitter:image`).toBeTruthy();

      const imgRes = await request.get(toLocalPath(ogImage!));
      expect(imgRes.status(), `${route} og:image fetch ${ogImage}`).toBe(200);
      const contentType = imgRes.headers()['content-type'] ?? '';
      if (route === '/articles/002-digital-identity-infrastructure') {
        expect(contentType).toMatch(/^image\/png/);
      } else {
        expect(contentType).toContain('image/png');
      }

      const robotsMeta = extractTagContent(
        html,
        /<meta\s+name="robots"\s+content="([^"]+)"/i,
      );
      if (NOINDEX_ROUTES.has(route)) {
        expect(robotsMeta, `${route} robots noindex`).toContain('noindex');
      }

      const jsonLdMatches = [
        ...html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi),
      ];
      if (route === '/') {
        expect(jsonLdMatches).toHaveLength(1);
        const parsed = JSON.parse(jsonLdMatches[0][1]);
        expect(parsed['@type']).toBe('Person');
        expect(parsed.name).toBe('Benjamin Sanchez Zebadua');
      } else {
        expect(jsonLdMatches, `${route} should not have JSON-LD`).toHaveLength(0);
      }
    }
  });

  test('/sitemap.xml responds 200 with indexable routes and excludes /about and /experience', async ({
    request,
  }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();

    expect(xml).toContain('https://benjaminsz.com');
    expect(xml).toContain('https://benjaminsz.com/projects');
    expect(xml).toContain('https://benjaminsz.com/articles');
    expect(xml).toContain('https://benjaminsz.com/projects/companion');
    expect(xml).toContain('https://benjaminsz.com/articles/mutchmor-2025');

    expect(xml).not.toContain('/about');
    expect(xml).not.toContain('/experience');
    expect(xml).not.toContain('/old');
    expect(xml).not.toContain('/theme-personalize');
  });

  test('/robots.txt responds 200, allows all, and points to sitemap.xml', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();

    expect(body).toMatch(/User-agent:\s*\*/i);
    expect(body).toMatch(/Allow:\s*\//i);
    expect(body).toContain('https://benjaminsz.com/sitemap.xml');
  });

  test('/old and /theme-personalize have noindex, nofollow and are not linked from the home page', async ({
    request,
  }) => {
    for (const route of ['/old', '/theme-personalize']) {
      const res = await request.get(route);
      expect(res.status(), route).toBe(200);
      const html = await res.text();
      const robotsMeta = extractTagContent(
        html,
        /<meta\s+name="robots"\s+content="([^"]+)"/i,
      );
      expect(robotsMeta, `${route} robots`).toBe('noindex, nofollow');
    }

    const homeRes = await request.get('/');
    expect(homeRes.status()).toBe(200);
    const homeHtml = await homeRes.text();
    const hrefs = [...homeHtml.matchAll(/<a[^>]+href="([^"]+)"/gi)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).not.toContain('/old');
      expect(href).not.toContain('/theme-personalize');
    }
  });
});
