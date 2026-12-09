// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  formatOgTitle,
  renderOgImage,
} from '@/lib/og';
import { SITE } from '@/data/site';

describe('OG image renderer (SIDE-62 / US-026)', () => {
  it('exports 1200x630 PNG size constants', () => {
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 });
    expect(OG_CONTENT_TYPE).toBe('image/png');
  });

  it('returns an image/png response for a section card and for the home card', async () => {
    const sectionRes = await renderOgImage({
      title: 'Projects',
      kicker: 'benjaminsz.com',
    });
    expect(sectionRes).toBeInstanceOf(Response);
    expect(sectionRes.headers.get('content-type')).toContain('image/png');
    const sectionBuf = await sectionRes.arrayBuffer();
    expect(sectionBuf.byteLength).toBeGreaterThan(100);

    const homeRes = await renderOgImage({
      title: SITE.name,
      kicker: SITE.role,
    });
    expect(homeRes).toBeInstanceOf(Response);
    expect(homeRes.headers.get('content-type')).toContain('image/png');
    const homeBuf = await homeRes.arrayBuffer();
    expect(homeBuf.byteLength).toBeGreaterThan(100);
  });

  it('truncates overly long titles safely without throwing', async () => {
    const veryLong = 'A '.repeat(180).trim();
    const formatted = formatOgTitle(veryLong);
    expect(formatted.length).toBeLessThanOrEqual(110);
    expect(formatted.endsWith('...')).toBe(true);

    const res = await renderOgImage({
      title: veryLong,
      kicker: 'Articles',
    });
    expect(res.headers.get('content-type')).toContain('image/png');
  });

  it('route OG image files do not read searchParams or request URL query parameters', () => {
    const ogFiles = [
      'src/app/opengraph-image.tsx',
      'src/app/twitter-image.tsx',
      'src/app/projects/opengraph-image.tsx',
      'src/app/projects/twitter-image.tsx',
      'src/app/articles/opengraph-image.tsx',
      'src/app/articles/twitter-image.tsx',
      'src/app/experience/opengraph-image.tsx',
      'src/app/experience/twitter-image.tsx',
      'src/app/about/opengraph-image.tsx',
      'src/app/about/twitter-image.tsx',
      'src/app/articles/[slug]/opengraph-image.tsx',
      'src/app/articles/[slug]/twitter-image.tsx',
      'src/app/projects/[slug]/opengraph-image.tsx',
      'src/app/projects/[slug]/twitter-image.tsx',
    ];

    for (const rel of ogFiles) {
      const full = path.join(process.cwd(), rel);
      expect(fs.existsSync(full), `missing ${rel}`).toBe(true);
      const src = fs.readFileSync(full, 'utf8');
      expect(src, `${rel} reads searchParams`).not.toMatch(/searchParams/);
      expect(src, `${rel} reads next/headers`).not.toMatch(/next\/headers/);
    }
  });
});
