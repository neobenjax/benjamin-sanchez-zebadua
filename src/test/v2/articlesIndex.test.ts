import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import { loadArticleIndex, articleHref } from '@/lib/articles';
import { LATEST_POSTS } from '@/data/posts';

const FIXTURES_DIR = path.join(process.cwd(), 'src/test/fixtures/articles-index');
const CONTENT_DIR = path.join(process.cwd(), 'content/articles');

const LINKEDIN_CARDS = [
  {
    id: '2026-12-05-fixture-card',
    title: 'Fixture LinkedIn card',
    excerpt: 'Excerpt for the fixture LinkedIn card.',
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:2222222222222222222/',
  },
  {
    id: '2026-11-15-fixture-card-older',
    title: 'Older fixture LinkedIn card',
    excerpt: 'Excerpt for the older fixture card.',
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:3333333333333333333/',
  },
];

describe('loadArticleIndex (SIDE 52 / us-016-ac1)', () => {
  it('lists published articles newest first, with older site posts last (us-016-ac1)', () => {
    const entries = loadArticleIndex(FIXTURES_DIR, LINKEDIN_CARDS);
    expect(entries.map((e) => e.slug)).toEqual([
      '2026-12-05-fixture-card',
      '2026-12-04-no-summary',
      '2026-12-01-linkedin-import',
      '2026-11-15-fixture-card-older',
      '2026-04-20-newer-site-post',
      '2025-03-10-older-site-post',
    ]);
    const dates = entries.map((e) => e.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('excludes status: draft and authorship: needs-verification', () => {
    const slugs = loadArticleIndex(FIXTURES_DIR, []).map((e) => e.slug);
    expect(slugs).not.toContain('2026-12-02-draft-post');
    expect(slugs).not.toContain('2026-12-03-unverified-post');
  });

  it('marks the source as site or linkedin and keeps LinkedIn cards pointing at LinkedIn', () => {
    const entries = loadArticleIndex(FIXTURES_DIR, LINKEDIN_CARDS);
    const card = entries.find((e) => e.slug === '2026-12-05-fixture-card');
    expect(card).toMatchObject({
      source: 'linkedin',
      date: '2026-12-05',
      title: 'Fixture LinkedIn card',
      summary: 'Excerpt for the fixture LinkedIn card.',
      href: LINKEDIN_CARDS[0].url,
      external: true,
    });

    const site = entries.find((e) => e.slug === '2025-03-10-older-site-post');
    expect(site).toMatchObject({
      source: 'site',
      date: '2025-03-10',
      summary: 'The oldest published entry in the fixture set.',
      href: articleHref('2025-03-10-older-site-post'),
      external: false,
    });
  });

  it('lets an imported file replace the LinkedIn card with the same LinkedIn URL (no duplicates)', () => {
    const imported = [
      {
        id: '2026-12-01-card-for-the-import',
        title: 'Card that the import replaces',
        excerpt: 'Should not appear twice.',
        url: 'https://www.linkedin.com/feed/update/urn:li:activity:1111111111111111111/',
      },
    ];
    const entries = loadArticleIndex(FIXTURES_DIR, imported);
    expect(entries.filter((e) => e.linkedinUrl === imported[0].url)).toHaveLength(1);
    expect(entries.map((e) => e.slug)).not.toContain('2026-12-01-card-for-the-import');
    expect(entries.map((e) => e.slug)).toContain('2026-12-01-linkedin-import');
  });

  it('skips LinkedIn cards whose id does not start with a date', () => {
    const entries = loadArticleIndex(FIXTURES_DIR, [
      { id: 'no-date-here', title: 'x', excerpt: 'y', url: 'https://www.linkedin.com/feed/update/urn:li:activity:4/' },
    ]);
    expect(entries.map((e) => e.slug)).not.toContain('no-date-here');
  });

  it('keeps the article page link in one helper that points at /articles/<slug> (SIDE 53)', () => {
    expect(articleHref('abc')).toBe('/articles/abc');
    const site = loadArticleIndex(FIXTURES_DIR, []).find((e) => e.source === 'site');
    expect(site?.href).toBe(`/articles/${site?.slug}`);
  });

  it('returns only the cards when the content directory does not exist', () => {
    const entries = loadArticleIndex(path.join(os.tmpdir(), 'does-not-exist-side52'), LINKEDIN_CARDS);
    expect(entries).toHaveLength(2);
  });

  it('never runs js front matter and skips directories ending in .md', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'articles-index-sec-'));
    const g = globalThis as Record<string, unknown>;
    delete g.__PWNED_INDEX;
    try {
      fs.writeFileSync(
        path.join(tmp, '2026-12-04-js-engine.md'),
        '---js\n((globalThis.__PWNED_INDEX = 1), { title: "Evil", date: "2026-12-04" })\n---\nBody\n',
        'utf8',
      );
      fs.mkdirSync(path.join(tmp, '2026-12-04-fake-dir.md'));
      expect(() => loadArticleIndex(tmp, [])).not.toThrow();
      expect(g.__PWNED_INDEX).toBeUndefined();
    } finally {
      delete g.__PWNED_INDEX;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('real content for the articles index (SIDE 52)', () => {
  const entries = loadArticleIndex(CONTENT_DIR, LATEST_POSTS);

  it('puts the three LinkedIn posts first and the revamped older site posts last, newest first overall', () => {
    expect(entries.slice(0, 3).map((e) => e.slug)).toEqual([
      '2026-12-02-pixel-perfect-gate',
      '2026-11-30-ai-server-exam',
      '2026-11-03-open-data-mcp-server',
    ]);
    const site = entries.filter((e) => e.source === 'site');
    expect(site.length).toBeGreaterThanOrEqual(5);
    expect(entries.slice(-site.length).every((e) => e.source === 'site')).toBe(true);
    const dates = entries.map((e) => e.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('includes exactly the older site posts that stay on the site', () => {
    const slugs = entries.filter((e) => e.source === 'site').map((e) => e.slug);
    expect(slugs).toEqual([
      'cn-cycle-2026',
      '003-intentionality-and-milestones',
      '002-digital-identity-infrastructure',
      'cn-cycle-2025',
      'mutchmor-2025',
    ]);
    for (const removed of ['000-template', '000-welcome', '001-vibecoding-workflow']) {
      expect(entries.map((e) => e.slug)).not.toContain(removed);
      expect(fs.existsSync(path.join(process.cwd(), 'content/posts', `${removed}.md`))).toBe(false);
      expect(fs.existsSync(path.join(CONTENT_DIR, `${removed}.md`))).toBe(false);
    }
  });

  it('keeps the 2026-11-17 verified-banner post out (Q-06)', () => {
    expect(entries.some((e) => e.date === '2026-11-17')).toBe(false);
  });

  it('gives every entry a title, a date, and a plain summary without em dashes', () => {
    for (const e of entries) {
      expect(e.title.trim(), e.slug).not.toBe('');
      expect(e.date, e.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.summary.trim(), e.slug).not.toBe('');
      expect(e.summary, e.slug).not.toContain('\u2014');
      expect(e.title, e.slug).not.toContain('\u2014');
    }
  });

  it('keeps the summaries of site posts short enough for an index row', () => {
    for (const e of entries.filter((x) => x.source === 'site')) {
      expect(e.summary.length, e.slug).toBeLessThanOrEqual(260);
    }
  });

  it('has no media.licdn.com URL in any article file or index link (SC-001, us-017-ac1)', () => {
    for (const name of fs.readdirSync(CONTENT_DIR).filter((n) => n.endsWith('.md'))) {
      const raw = fs.readFileSync(path.join(CONTENT_DIR, name), 'utf8');
      expect(raw, name).not.toMatch(/licdn\.com/i);
    }
    for (const e of entries) expect(e.href, e.slug).not.toMatch(/licdn\.com/i);
  });

  it('keeps the revamped site posts in their own front matter format (source: site, summary, date)', () => {
    for (const e of entries.filter((x) => x.source === 'site')) {
      const raw = fs.readFileSync(path.join(CONTENT_DIR, `${e.slug}.md`), 'utf8');
      const { data } = matter(raw);
      expect(data.source, e.slug).toBe('site');
      expect(typeof data.summary, e.slug).toBe('string');
      expect(typeof data.title, e.slug).toBe('string');
    }
  });

  it('does not show engagement counts or other numbers-of-reactions in any summary (FR-006)', () => {
    for (const e of entries) {
      expect(e.summary, e.slug).not.toMatch(/\b\d[\d,]*\s*(likes|reactions|comments|views|impressions|shares)\b/i);
    }
  });
});

describe('/articles/[slug] static params (SIDE 52, SIDE 53)', () => {
  it('prerenders every site post that the articles index links to', async () => {
    const { generateStaticParams } = await import('@/app/articles/[slug]/page');
    const slugs = (await generateStaticParams()).map((p: { slug: string }) => p.slug);
    const siteEntries = loadArticleIndex(CONTENT_DIR, LATEST_POSTS).filter((e) => !e.external);
    expect(siteEntries.length).toBeGreaterThan(0);
    for (const e of siteEntries) expect(slugs, e.slug).toContain(e.slug);
  });
});
