import { describe, it, expect, vi } from 'vitest';

vi.mock('next/font/local', () => ({
  default: (opts: { variable?: string }) => ({
    variable: opts?.variable ?? '--ff-mock',
    className: 'mock-font',
    style: { fontFamily: 'mock-font' },
  }),
}));

import fs from 'node:fs';
import path from 'node:path';
import {
  HOME_TITLE,
  NOINDEX_NOFOLLOW_ROBOTS,
  SITE_URL,
  buildPageMetadata,
  buildProjectMetadata,
} from '@/lib/seo';
import { SITE } from '@/data/site';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import { visibleWhy } from '@/lib/projects';
import { listProjectPageSlugs } from '@/lib/projectContent';
import { listArticleSlugs } from '@/lib/articles';
import { lintVoice } from '@/lib/voiceLint';
import { metadata as rootMetadata } from '@/app/layout';
import { metadata as homeMetadata } from '@/app/page';
import { metadata as projectsMetadata } from '@/app/projects/page';
import { metadata as articlesMetadata } from '@/app/articles/page';
import { metadata as experienceMetadata } from '@/app/experience/page';
import { metadata as aboutMetadata } from '@/app/about/page';
import { metadata as oldMetadata } from '@/app/old/page';
import { metadata as themePersonalizeMetadata } from '@/app/theme-personalize/layout';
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

  it('uses HOME_TITLE for home title and SITE.support for home description', () => {
    expect(HOME_TITLE).toBe(
      'Benjamin Sanchez Zebadua | Tech Business Analyst, Software Engineer and AI Enablement and Development',
    );
    expect(homeMetadata.title).toBe(HOME_TITLE);
    expect(homeMetadata.description).toBe(SITE.support);
    expect(homeMetadata.alternates?.canonical).toBe('/');
    const og = homeMetadata.openGraph as Record<string, unknown>;
    expect(og.title).toBe(HOME_TITLE);
    expect(og.description).toBe(SITE.support);
    const tw = homeMetadata.twitter as Record<string, unknown>;
    expect(tw.title).toBe(HOME_TITLE);
    expect(tw.description).toBe(SITE.support);
  });

  it('marks /old and /theme-personalize noindex, nofollow without disallowing them in robots.txt', () => {
    expect(oldMetadata.robots).toEqual(NOINDEX_NOFOLLOW_ROBOTS);
    expect(themePersonalizeMetadata.robots).toEqual(NOINDEX_NOFOLLOW_ROBOTS);
    expect(NOINDEX_NOFOLLOW_ROBOTS).toEqual({ index: false, follow: false });

    const sitemapUrls = sitemap().map((entry) => entry.url);
    expect(sitemapUrls).not.toContain(`${SITE_URL}/old`);
    expect(sitemapUrls).not.toContain(`${SITE_URL}/theme-personalize`);

    const robotsConfig = robots();
    const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules : [robotsConfig.rules];
    for (const rule of rules) {
      const disallowed = Array.isArray(rule.disallow)
        ? rule.disallow
        : rule.disallow
          ? [rule.disallow]
          : [];
      expect(disallowed).not.toContain('/old');
      expect(disallowed).not.toContain('/theme-personalize');
    }
  });

  it('removes public/og-image.png from disk', () => {
    expect(fs.existsSync(path.join(process.cwd(), 'public/og-image.png'))).toBe(false);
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

  it('excludes draft-only project why text from metadata in production and includes it in non-production', () => {
    const draftWhy = 'Unconfirmed draft reason that must stay out of production metadata.';
    const fixtureProject = {
      id: 'fixture-draft-project',
      name: 'Fixture Draft Project',
      why: draftWhy,
      whyDraft: true,
    };

    expect(visibleWhy(fixtureProject, { VERCEL_ENV: 'production' })).toBeNull();
    const prodMeta = buildProjectMetadata(fixtureProject, { VERCEL_ENV: 'production' });
    expect(prodMeta.title).toBe(`Fixture Draft Project | Projects | ${SITE.name}`);
    expect(prodMeta.description).toBe('Project notes for Fixture Draft Project.');
    expect(prodMeta.description).not.toContain(draftWhy);
    expect(JSON.stringify(prodMeta.openGraph)).not.toContain(draftWhy);
    expect(JSON.stringify(prodMeta.twitter)).not.toContain(draftWhy);

    expect(visibleWhy(fixtureProject, { VERCEL_ENV: 'preview' })).toEqual({
      text: draftWhy,
      draft: true,
    });
    const previewMeta = buildProjectMetadata(fixtureProject, { VERCEL_ENV: 'preview' });
    expect(previewMeta.description).toBe(draftWhy);
    expect((previewMeta.openGraph as Record<string, unknown>).description).toBe(draftWhy);
    expect((previewMeta.twitter as Record<string, unknown>).description).toBe(draftWhy);
  });

  it('returns not-found noindex metadata for missing project and per-project alt for existing project', async () => {
    const missing = await generateProjectMetadata({
      params: Promise.resolve({ slug: 'does-not-exist' }),
    });
    expect(missing).toEqual({
      title: `Project not found | ${SITE.name}`,
      robots: { index: false, follow: false },
    });

    const slug = listProjectPageSlugs()[0];
    const meta = await generateProjectMetadata({
      params: Promise.resolve({ slug }),
    });
    const ogImages = (meta.openGraph as { images?: Array<{ alt?: string; url?: string }> })?.images ?? [];
    const twImages = (meta.twitter as { images?: Array<{ alt?: string; url?: string }> })?.images ?? [];
    expect(ogImages[0]?.url).toBe(`/projects/${slug}/opengraph-image`);
    expect(ogImages[0]?.alt).toBeTruthy();
    expect(ogImages[0]?.alt).not.toContain('|');
    expect(twImages[0]?.url).toBe(`/projects/${slug}/twitter-image`);
    expect(twImages[0]?.alt).toBe(ogImages[0]?.alt);
  });
});
