import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import {
  getArticle,
  listArticleSlugs,
  ARTICLES_DIR,
  articleCanonicalPath,
  articleHref as articleHrefFromLoader,
} from '@/lib/articles';
import { articleHref } from '@/lib/articleHref';
import ArticleView from '@/components/v2/ArticleView';
import ArticlePage, { generateMetadata, generateStaticParams, dynamicParams } from '@/app/articles/[slug]/page';

const FIXTURES = path.join(process.cwd(), 'src/test/fixtures/article-page');
const MONTH = /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/;
const ISO_DATE = /\b\d{4}-\d{2}-\d{2}\b/;

describe('article page helpers (SIDE 53)', () => {
  it('articleHref points at /articles/<slug> and the loader re-exports the same helper', () => {
    expect(articleHref('abc')).toBe('/articles/abc');
    expect(articleHrefFromLoader).toBe(articleHref);
    expect(articleCanonicalPath('abc')).toBe('/articles/abc');
  });

  it('listArticleSlugs returns only published files and skips drafts, unverified posts and non-markdown', () => {
    const slugs = listArticleSlugs(FIXTURES);
    expect(slugs.sort()).toEqual([
      '2026-12-01-with-linkedin',
      '2026-12-02-bad-linkedin-host',
      '2026-12-05-no-cover',
      '2026-12-06-cover-no-alt',
    ]);
  });

  it('listArticleSlugs skips file names that could not be served as a safe slug', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'article-slugs-'));
    try {
      const body = '---\ntitle: T\ndate: 2026-12-01\n---\nBody\n';
      fs.writeFileSync(path.join(tmp, 'good-one.md'), body, 'utf8');
      fs.writeFileSync(path.join(tmp, 'has space.md'), body, 'utf8');
      fs.writeFileSync(path.join(tmp, '.hidden.md'), body, 'utf8');
      expect(listArticleSlugs(tmp)).toEqual(['good-one']);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('getArticle returns front matter and body for a published slug', () => {
    const a = getArticle('2026-12-01-with-linkedin', FIXTURES);
    expect(a).not.toBeNull();
    expect(a).toMatchObject({
      slug: '2026-12-01-with-linkedin',
      title: 'Fixture article with a LinkedIn version',
      description: 'Fixture description for the article page.',
      category: 'Fixtures',
      date: '2026-12-01',
      coverImage: '/images/posts/002-digital-identity-infrastructure/cover.png',
      coverAlt: 'Fixture cover alt text.',
      linkedinUrl: 'https://www.linkedin.com/feed/update/urn:li:activity:1111111111111111111/',
    });
    expect(a?.content).toContain('First paragraph');
    expect(a?.content).not.toContain('title:');
  });

  it('getArticle returns null for drafts, unverified posts, missing files and unsafe slugs', () => {
    for (const slug of [
      '2026-12-03-draft',
      '2026-12-04-unverified',
      'does-not-exist',
      '../pages/about-me',
      '..%2Fpages%2Fabout-me',
      'a/b',
      '',
      '.hidden',
    ]) {
      expect(getArticle(slug, FIXTURES), slug).toBeNull();
    }
  });

  it('getArticle keeps linkedinUrl only for https linkedin.com hosts', () => {
    expect(getArticle('2026-12-02-bad-linkedin-host', FIXTURES)?.linkedinUrl).toBeUndefined();
    expect(getArticle('2026-12-05-no-cover', FIXTURES)?.linkedinUrl).toBeUndefined();
  });

  it('getArticle does not run js front matter', () => {
    const g = globalThis as Record<string, unknown>;
    delete g.__PWNED_ARTICLE;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'article-sec-'));
    try {
      fs.writeFileSync(
        path.join(tmp, 'evil.md'),
        '---js\n((globalThis.__PWNED_ARTICLE = 1), { title: "Evil" })\n---\nBody\n',
        'utf8',
      );
      expect(() => getArticle('evil', tmp)).not.toThrow();
      expect(g.__PWNED_ARTICLE).toBeUndefined();
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('the real content folder lists exactly the five site posts', () => {
    expect(listArticleSlugs().sort()).toEqual([
      '002-digital-identity-infrastructure',
      '003-intentionality-and-milestones',
      'cn-cycle-2025',
      'cn-cycle-2026',
      'mutchmor-2025',
    ]);
    expect(ARTICLES_DIR).toBe(path.join(process.cwd(), 'content', 'articles'));
  });
});

describe('ArticleView (us-017-ac1, hidden dates)', () => {
  const article = getArticle('2026-12-01-with-linkedin', FIXTURES)!;

  it('renders one h1, a labelled article, a back link, and no visible date or <time>', () => {
    const { container } = render(<ArticleView article={article} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article.title);
    expect(container.querySelector('time')).toBeNull();
    const text = container.textContent ?? '';
    expect(text).not.toMatch(MONTH);
    expect(text).not.toMatch(ISO_DATE);
    expect(text).not.toMatch(/\b20\d{2}\b/);
    expect(within(container as HTMLElement).getByRole('link', { name: /all articles/i })).toHaveAttribute('href', '/articles');
    expect(container.querySelector('article')).not.toBeNull();
  });

  it('shows the description as the lead and the category as plain text', () => {
    const { container } = render(<ArticleView article={article} />);
    expect(container.textContent).toContain('Fixture description for the article page.');
    expect(container.textContent).toContain('Fixtures');
  });

  it('renders the cover from the local path with its alt text', () => {
    const { container } = render(<ArticleView article={article} />);
    const cover = container.querySelector('img[data-cover="true"]');
    expect(cover).not.toBeNull();
    expect(cover?.getAttribute('src')).toBe('/images/posts/002-digital-identity-infrastructure/cover.png');
    expect(cover?.getAttribute('alt')).toBe('Fixture cover alt text.');
  });

  it('renders a cover without alt text as decorative (empty alt) instead of inventing one', () => {
    const noAlt = getArticle('2026-12-06-cover-no-alt', FIXTURES)!;
    const { container } = render(<ArticleView article={noAlt} />);
    const cover = container.querySelector('img[data-cover="true"]');
    expect(cover?.getAttribute('alt')).toBe('');
  });

  it('renders no cover figure when the article has no coverImage', () => {
    const none = getArticle('2026-12-05-no-cover', FIXTURES)!;
    const { container } = render(<ArticleView article={none} />);
    expect(container.querySelector('img[data-cover="true"]')).toBeNull();
  });

  it('links to the LinkedIn version only when one exists, opening safely', () => {
    const { container, rerender } = render(<ArticleView article={article} />);
    const li = within(container as HTMLElement).getByRole('link', { name: /linkedin/i });
    expect(li).toHaveAttribute('href', article.linkedinUrl);
    expect(li).toHaveAttribute('target', '_blank');
    expect(li.getAttribute('rel')).toContain('noopener');

    const none = getArticle('2026-12-05-no-cover', FIXTURES)!;
    rerender(<ArticleView article={none} />);
    expect(within(container as HTMLElement).queryByRole('link', { name: /linkedin/i })).toBeNull();
  });

  it('opens outside links safely, keeps inside links normal, and keeps quote attribution inside the blockquote', () => {
    const { container } = render(<ArticleView article={article} />);
    const outside = container.querySelector('a[href="https://example.com/page"]');
    expect(outside?.getAttribute('rel')).toContain('noopener');
    const inside = container.querySelector('a[href="/articles"][rel]');
    expect(inside).toBeNull();
    const quote = container.querySelector('blockquote');
    expect(quote?.textContent).toContain('Samir Ibrahim');
  });

  it('renders markdown images from local paths and never from licdn', () => {
    const { container } = render(<ArticleView article={article} />);
    const imgs = [...container.querySelectorAll('img')];
    expect(imgs.length).toBeGreaterThan(0);
    for (const img of imgs) {
      expect(img.getAttribute('src')).toMatch(/^\//);
      expect(img.getAttribute('src')).not.toMatch(/licdn/i);
    }
    expect(container.innerHTML).not.toMatch(/licdn\.com/i);
  });

  it('demotes a markdown h1 in the body so the page keeps a single h1', () => {
    const withH1 = { ...article, content: '# Body heading\n\ntext' };
    render(<ArticleView article={withH1} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});

describe('/articles/[slug] route module', () => {
  it('only serves the published slugs (dynamicParams off)', async () => {
    expect(dynamicParams).toBe(false);
    const params = await generateStaticParams();
    expect(params.map((p) => p.slug).sort()).toEqual(listArticleSlugs().sort());
  });

  it('exports canonical and Open Graph metadata at /articles/<slug> with a local image', async () => {
    const slug = '002-digital-identity-infrastructure';
    const meta = await generateMetadata({ params: Promise.resolve({ slug }) });
    const article = getArticle(slug)!;
    expect(meta.title).toBe(`${article.title} | Benjamin Sanchez Zebadua`);
    expect(meta.description).toBe(article.description);
    expect(meta.alternates?.canonical).toBe(`/articles/${slug}`);
    const og = meta.openGraph as Record<string, unknown>;
    expect(og.url).toBe(`/articles/${slug}`);
    expect(og.type).toBe('article');
    expect(og.title).toBe(article.title);
    const images = og.images as Array<{ url: string; alt?: string }>;
    expect(images[0].url).toBe('/images/posts/002-digital-identity-infrastructure/cover.png');
    expect(images[0].alt).toBe(article.coverAlt);
    expect(String(images[0].url)).not.toMatch(/^https?:/);
  });

  it('falls back to the first local body image for the Open Graph image when there is no cover', async () => {
    const slug = 'cn-cycle-2026';
    const meta = await generateMetadata({ params: Promise.resolve({ slug }) });
    const images = (meta.openGraph as { images?: Array<{ url: string }> }).images ?? [];
    expect(images[0]?.url).toBe('/images/posts/cn-cycle-2026/cn-cycle-2026-cover-and-headline.jpg');
  });

  it('uses the generated OG card when a post has no image of its own, and repeats it for twitter', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'mutchmor-2025' }) });
    const images = (meta.openGraph as { images?: Array<{ url: string }> }).images ?? [];
    expect(images).toHaveLength(1);
    expect(images[0].url).toBe('/articles/mutchmor-2025/opengraph-image');
    expect(images[0].url).not.toBe('/og-image.png');
    const tw = meta.twitter as { card: string; images: string[] };
    expect(tw.card).toBe('summary_large_image');
    expect(tw.images).toEqual(['/articles/mutchmor-2025/twitter-image']);
  });

  it('keeps an article-specific /images/ image instead of replacing it with the generated card', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: '002-digital-identity-infrastructure' }) });
    const images = (meta.openGraph as { images?: Array<{ url: string }> }).images ?? [];
    expect(images[0]?.url).toBe('/images/posts/002-digital-identity-infrastructure/cover.png');
    expect(images[0]?.url).not.toContain('opengraph-image');
  });

  it('repeats the article image in the twitter card', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: '002-digital-identity-infrastructure' }) });
    const tw = meta.twitter as { images: string[] };
    expect(tw.images).toEqual(['/images/posts/002-digital-identity-infrastructure/cover.png']);
  });

  it('marks an unknown slug as not found and noindex', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'nope' }) });
    expect(meta.title).toMatch(/not found/i);
    expect((meta.robots as { index?: boolean }).index).toBe(false);
  });

  it('renders every published article with one h1, main#main-content, and no date', async () => {
    for (const slug of listArticleSlugs()) {
      const ui = await ArticlePage({ params: Promise.resolve({ slug }) });
      const { container, unmount } = render(ui);
      expect(container.querySelectorAll('h1'), slug).toHaveLength(1);
      expect(container.querySelectorAll('main#main-content'), slug).toHaveLength(1);
      expect(container.querySelector('time'), slug).toBeNull();
      expect(container.textContent ?? '', slug).not.toMatch(MONTH);
      expect(container.textContent ?? '', slug).not.toMatch(ISO_DATE);
      unmount();
    }
  });
});

describe('article media rules on the real posts (us-017-ac1, SC-001)', () => {
  const publicDir = path.join(process.cwd(), 'public');
  const refs: Array<{ slug: string; src: string; alt: string | null; kind: 'cover' | 'body' }> = [];
  for (const slug of listArticleSlugs()) {
    const raw = fs.readFileSync(path.join(ARTICLES_DIR, `${slug}.md`), 'utf8');
    const cover = /^coverImage:\s*"?([^"\n]+)"?/m.exec(raw)?.[1];
    const coverAlt = /^coverAlt:\s*"?([^"\n]+)"?/m.exec(raw)?.[1] ?? null;
    if (cover) refs.push({ slug, src: cover.trim(), alt: coverAlt, kind: 'cover' });
    for (const m of raw.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)) {
      refs.push({ slug, src: m[2], alt: m[1], kind: 'body' });
    }
  }

  it('finds media to check', () => {
    expect(refs.length).toBeGreaterThanOrEqual(8);
  });

  it('every image and cover is a local /images path that exists in public/ with a webp twin', () => {
    for (const { slug, src } of refs) {
      expect(src, `${slug}: ${src}`).toMatch(/^\/images\/posts\/[a-z0-9-]+\/[A-Za-z0-9._-]+\.(png|jpe?g)$/);
      expect(fs.existsSync(path.join(publicDir, src)), `${slug}: missing ${src}`).toBe(true);
      expect(fs.existsSync(path.join(publicDir, src.replace(/\.(png|jpe?g)$/i, '.webp'))), `${slug}: no webp for ${src}`).toBe(true);
    }
  });

  it('every markdown image has alt text', () => {
    for (const { slug, src, alt, kind } of refs) {
      if (kind !== 'body') continue;
      expect((alt ?? '').trim().length, `${slug}: ${src}`).toBeGreaterThan(0);
    }
  });

  it('post 002 has its new cover with meaningful alt text', () => {
    const cover = refs.find((r) => r.slug === '002-digital-identity-infrastructure' && r.kind === 'cover');
    expect(cover?.src).toBe('/images/posts/002-digital-identity-infrastructure/cover.png');
    expect((cover?.alt ?? '').length).toBeGreaterThan(20);
  });

  it('no article file contains a licdn URL or a hotlinked image or video', () => {
    for (const slug of listArticleSlugs()) {
      const raw = fs.readFileSync(path.join(ARTICLES_DIR, `${slug}.md`), 'utf8');
      expect(raw, slug).not.toMatch(/licdn\.com/i);
      expect(raw, slug).not.toMatch(/!\[[^\]]*\]\(https?:/i);
      expect(raw, slug).not.toMatch(/<(img|video|iframe|source)\b/i);
    }
  });
});
