import { describe, it, expect } from 'vitest';
import { SITE_URL, buildPageMetadata } from '@/lib/seo';
import { SITE } from '@/data/site';
import { TOP_PROJECTS } from '@/data/projects';
import { listProjectPageSlugs } from '@/lib/projectContent';
import { listArticleSlugs } from '@/lib/articles';
import { lintVoice } from '@/lib/voiceLint';
import { metadata as rootMetadata } from '@/app/layout';
import { metadata as homeMetadata } from '@/app/page';
import { metadata as projectsMetadata } from '@/app/projects/page';
import { metadata as articlesMetadata } from '@/app/articles/page';
import { metadata as experienceMetadata } from '@/app/experience/page';
import { metadata as aboutMetadata } from '@/app/about/page';
import { generateMetadata as generateProjectMetadata } from '@/app/projects/[slug]/page';
import { generateMetadata as generateArticleMetadata } from '@/app/articles/[slug]/page';

describe('SITE_URL and buildPageMetadata (SIDE-62 / US-026)', () => {
  it('uses https://benjaminsz.com as SITE_URL', () => {
    expect(SITE_URL).toBe('https://benjaminsz.com');
  });

  it('builds complete Metadata with canonical, Open Graph, and Twitter fields', () => {
    const meta = buildPageMetadata({
      path: '/projects',
      title: 'Projects | Benjamin Sanchez Zebadua',
      description: 'Selected software and agent projects and why I built each one.',
    });

    expect(meta.title).toBe('Projects | Benjamin Sanchez Zebadua');
    expect(meta.description).toBe('Selected software and agent projects and why I built each one.');
    expect(meta.alternates?.canonical).toBe('/projects');

    const og = meta.openGraph as Record<string, unknown>;
    expect(og).toMatchObject({
      title: 'Projects | Benjamin Sanchez Zebadua',
      description: 'Selected software and agent projects and why I built each one.',
      url: '/projects',
      siteName: SITE.name,
      locale: 'en_CA',
      type: 'website',
    });

    const tw = meta.twitter as Record<string, unknown>;
    expect(tw).toMatchObject({
      card: 'summary_large_image',
      title: 'Projects | Benjamin Sanchez Zebadua',
      description: 'Selected software and agent projects and why I built each one.',
    });

    expect(meta.robots).toBeUndefined();
  });

  it('sets robots noindex only when noindex is true', () => {
    const meta = buildPageMetadata({
      path: '/about',
      title: 'About | Benjamin Sanchez Zebadua',
      description: 'How I work and what I spend time on away from the keyboard.',
      noindex: true,
    });

    expect(meta.robots).toEqual({ index: false, follow: true });
  });
});

describe('Route metadata hygiene (no FinTech, unique titles, approved copy)', () => {
  it('removes v1 FinTech title, tagline, keywords, and og-image.png from root layout', () => {
    const serialized = JSON.stringify(rootMetadata);
    expect(serialized).not.toMatch(/fintech/i);
    expect(serialized).not.toContain('Precision in Code');
    expect(serialized).not.toContain('Performance in Finance');
    expect(serialized).not.toContain('/og-image.png');
    expect(rootMetadata.keywords).toBeUndefined();
  });

  it('uses SITE.name + SITE.role for home title and SITE.support for home description', () => {
    expect(homeMetadata.title).toBe(`${SITE.name} | ${SITE.role}`);
    expect(homeMetadata.description).toBe(SITE.support);
    expect(homeMetadata.alternates?.canonical).toBe('/');
    const og = homeMetadata.openGraph as Record<string, unknown>;
    expect(og.title).toBe(`${SITE.name} | ${SITE.role}`);
    expect(og.description).toBe(SITE.support);
    const tw = homeMetadata.twitter as Record<string, unknown>;
    expect(tw.title).toBe(`${SITE.name} | ${SITE.role}`);
    expect(tw.description).toBe(SITE.support);
  });

  it('every static and dynamic route has a unique title, non-empty description, canonical, og+twitter, and zero FinTech or voice violations', async () => {
    const entries: Array<{ route: string; meta: Record<string, unknown> }> = [
      { route: '/', meta: homeMetadata as Record<string, unknown> },
      { route: '/projects', meta: projectsMetadata as Record<string, unknown> },
      { route: '/articles', meta: articlesMetadata as Record<string, unknown> },
      { route: '/experience', meta: experienceMetadata as Record<string, unknown> },
      { route: '/about', meta: aboutMetadata as Record<string, unknown> },
    ];

    for (const slug of listProjectPageSlugs()) {
      const meta = await generateProjectMetadata({ params: Promise.resolve({ slug }) });
      entries.push({ route: `/projects/${slug}`, meta: meta as Record<string, unknown> });
    }

    for (const slug of listArticleSlugs()) {
      const meta = await generateArticleMetadata({ params: Promise.resolve({ slug }) });
      entries.push({ route: `/articles/${slug}`, meta: meta as Record<string, unknown> });
    }

    const titles = new Set<string>();

    for (const { route, meta } of entries) {
      const title = String(meta.title ?? '');
      const description = String(meta.description ?? '');

      expect(title.length, `${route} title`).toBeGreaterThan(0);
      expect(description.length, `${route} description`).toBeGreaterThan(0);
      expect(titles.has(title), `duplicate title on ${route}: ${title}`).toBe(false);
      titles.add(title);

      const serialized = JSON.stringify(meta);
      expect(serialized, `${route} contains FinTech`).not.toMatch(/fintech/i);
      expect(serialized, `${route} references /og-image.png`).not.toContain('/og-image.png');

      expect(lintVoice(title), `${route} title voice lint`).toEqual([]);
      expect(lintVoice(description), `${route} description voice lint`).toEqual([]);

      const og = (meta.openGraph ?? {}) as Record<string, unknown>;
      const tw = (meta.twitter ?? {}) as Record<string, unknown>;
      expect(og.title, `${route} og.title`).toBeTruthy();
      expect(og.description, `${route} og.description`).toBeTruthy();
      expect(og.url, `${route} og.url`).toBe(route);
      expect(tw.card, `${route} twitter.card`).toBe('summary_large_image');
      expect(tw.title, `${route} twitter.title`).toBeTruthy();
      expect(tw.description, `${route} twitter.description`).toBeTruthy();
    }
  });

  it('excludes draft-only project whyDraft text from metadata in production', async () => {
    const prevEnv = process.env.VERCEL_ENV;
    process.env.VERCEL_ENV = 'production';

    try {
      const draftProject = TOP_PROJECTS.find((p) => p.whyDraft && p.href);
      if (draftProject) {
        const meta = await generateProjectMetadata({
          params: Promise.resolve({ slug: draftProject.id }),
        });
        expect(meta.description).not.toBe(draftProject.whyDraft);
        expect(JSON.stringify(meta)).not.toContain(draftProject.whyDraft);
      }
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });
});
