// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const { renderOgImageSpy } = vi.hoisted(() => ({
  renderOgImageSpy: vi.fn(),
}));

vi.mock('@/lib/og', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/og')>();
  return {
    ...actual,
    renderOgImage: (opts: Parameters<typeof actual.renderOgImage>[0]) => {
      renderOgImageSpy(opts);
      return actual.renderOgImage(opts);
    },
  };
});

import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  formatOgTitle,
  renderHomeOgImage,
  renderOgImage,
  resetHomeOgImageCache,
} from '@/lib/og';
import { SITE } from '@/data/site';
import { SECTION_SEO } from '@/lib/seo';
import HomeOgImage, { alt as homeAlt } from '@/app/opengraph-image';
import { metadata as aboutMetadata } from '@/app/about/page';
import { metadata as experienceMetadata } from '@/app/experience/page';
import { metadata as articlesMetadata } from '@/app/articles/page';
import { metadata as projectsMetadata } from '@/app/projects/page';
import AboutOgImage, { alt as aboutAlt } from '@/app/about/opengraph-image';
import ExperienceOgImage, { alt as experienceAlt } from '@/app/experience/opengraph-image';
import ArticlesOgImage, { alt as articlesAlt } from '@/app/articles/opengraph-image';
import ProjectsOgImage, { alt as projectsAlt } from '@/app/projects/opengraph-image';

describe('OG image renderer (SIDE-62 / US-026)', () => {
  beforeEach(() => {
    renderOgImageSpy.mockClear();
  });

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

    const homeRes = await HomeOgImage();
    expect(homeAlt).toBe(SITE.headline);
    expect(homeRes).toBeInstanceOf(Response);
    expect(homeRes.headers.get('content-type')).toContain('image/png');
    const homeBuf = Buffer.from(await homeRes.arrayBuffer());
    const homeMeta = await sharp(homeBuf).metadata();
    expect(homeMeta.format).toBe('png');
    expect(homeMeta.width).toBe(1200);
    expect(homeMeta.height).toBe(630);
  });

  it('falls back to a 1200x630 text-only PNG when home OG image files are missing', async () => {
    resetHomeOgImageCache();
    const origReadFileSync = fs.readFileSync;
    const spy = vi.spyOn(fs, 'readFileSync').mockImplementation((filePath, ...args) => {
      const p = String(filePath);
      if (p.endsWith('.jpg') || p.endsWith('.webp')) {
        throw new Error('ENOENT: mocked missing image');
      }
      return origReadFileSync(filePath, ...(args as []));
    });

    try {
      const res = await renderHomeOgImage();
      expect(res.headers.get('content-type')).toContain('image/png');
      const buf = Buffer.from(await res.arrayBuffer());
      const meta = await sharp(buf).metadata();
      expect(meta.format).toBe('png');
      expect(meta.width).toBe(1200);
      expect(meta.height).toBe(630);
    } finally {
      spy.mockRestore();
      resetHomeOgImageCache();
    }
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

  it('section opengraph-image cards use exact live h1 title, benjaminsz.com kicker, and exact page metadata description', async () => {
    const cases = [
      {
        route: '/about' as const,
        heading: 'About',
        description: 'How I work and what I spend time on away from the keyboard.',
        metadata: aboutMetadata,
        alt: aboutAlt,
        Image: AboutOgImage,
      },
      {
        route: '/experience' as const,
        heading: 'Experience',
        description: 'Roles, newest first, with one result each.',
        metadata: experienceMetadata,
        alt: experienceAlt,
        Image: ExperienceOgImage,
      },
      {
        route: '/articles' as const,
        heading: 'Articles',
        description: 'Posts and articles by Benjamin Sanchez Zebadua, newest first.',
        metadata: articlesMetadata,
        alt: articlesAlt,
        Image: ArticlesOgImage,
      },
      {
        route: '/projects' as const,
        heading: 'Projects',
        description: 'Selected software and agent projects and why I built each one.',
        metadata: projectsMetadata,
        alt: projectsAlt,
        Image: ProjectsOgImage,
      },
    ];

    for (const c of cases) {
      renderOgImageSpy.mockClear();
      const res = await c.Image();
      expect(res.headers.get('content-type')).toContain('image/png');
      expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(100);

      expect(renderOgImageSpy).toHaveBeenCalledTimes(1);
      expect(renderOgImageSpy).toHaveBeenCalledWith({
        kicker: 'benjaminsz.com',
        title: c.heading,
        subline: c.description,
      });

      expect(c.metadata.title).toBe(`${c.heading} | ${SITE.name}`);
      expect(c.metadata.description).toBe(c.description);
      expect(c.alt).toBe(c.metadata.title);
      expect(SECTION_SEO[c.route].heading).toBe(c.heading);
      expect(SECTION_SEO[c.route].description).toBe(c.metadata.description);
    }
  });
});
