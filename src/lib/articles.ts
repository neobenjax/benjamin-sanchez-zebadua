import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { PostCard } from '@/data/posts';

export interface ArticleSummary {
  slug: string;
  title: string;
  date: string;
  summary: string;
  authorship?: string;
  status?: string;
}

export interface ArticleIndexEntry {
  slug: string;
  title: string;
  date: string;
  summary: string;
  source: 'site' | 'linkedin';
  href: string;
  external: boolean;
  linkedinUrl?: string;
}

interface ParsedArticleFile extends ArticleSummary {
  source: 'site' | 'linkedin';
  linkedinUrl?: string;
}

const MATTER_OPTIONS = {
  engines: {
    js: () => ({}),
    javascript: () => ({}),
    coffee: () => ({}),
  },
};

const CARD_DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})/;

/**
 * Returns the internal route for a site-hosted article.
 * Uses the legacy `/entry/` route today; SIDE 53 will switch this single helper to `/articles/<slug>`.
 */
export function articleHref(slug: string): string {
  return `/entry/${slug}`;
}

function normalizeDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return '';
}

function readPublishedArticleFiles(dir: string): ParsedArticleFile[] {
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const articles: ParsedArticleFile[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const raw = fs.readFileSync(path.join(dir, entry.name), 'utf8');
    const { data } = matter(raw, MATTER_OPTIONS);

    if (data.authorship === 'needs-verification') continue;
    if (data.status === 'draft') continue;

    const slug = entry.name.replace(/\.md$/, '');
    const date = normalizeDate(data.date);
    if (!date) continue;

    articles.push({
      slug,
      title: typeof data.title === 'string' ? data.title : slug,
      date,
      summary: typeof data.summary === 'string' ? data.summary : '',
      authorship: typeof data.authorship === 'string' ? data.authorship : undefined,
      status: typeof data.status === 'string' ? data.status : undefined,
      source: data.source === 'linkedin' ? 'linkedin' : 'site',
      linkedinUrl: typeof data.linkedinUrl === 'string' ? data.linkedinUrl : undefined,
    });
  }

  return articles;
}

/**
 * Loads the newest `n` published articles from a directory of markdown files (T803 / us-012-ac1, ac2).
 * Excludes `authorship: needs-verification` and `status: draft`.
 * Wired to the page in SIDE-53.
 */
export function loadLatestArticles(dir: string, n: number = 3): ArticleSummary[] {
  return readPublishedArticleFiles(dir)
    .map(({ slug, title, date, summary, authorship, status }) => ({
      slug,
      title,
      date,
      summary,
      authorship,
      status,
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, Math.max(0, n));
}

/**
 * Loads the full /articles index (SIDE 52 / us-016-ac1): published markdown files in `dir`
 * combined with LinkedIn post cards, deduplicated by `linkedinUrl`, sorted newest first.
 */
export function loadArticleIndex(dir: string, linkedinCards: PostCard[] = []): ArticleIndexEntry[] {
  const mdEntries: ArticleIndexEntry[] = [];
  const importedLinkedinUrls = new Set<string>();

  for (const file of readPublishedArticleFiles(dir)) {
    if (file.linkedinUrl) {
      importedLinkedinUrls.add(file.linkedinUrl);
    }
    mdEntries.push({
      slug: file.slug,
      title: file.title,
      date: file.date,
      summary: file.summary,
      source: file.source,
      href: articleHref(file.slug),
      external: false,
      ...(file.linkedinUrl !== undefined ? { linkedinUrl: file.linkedinUrl } : {}),
    });
  }

  const cardEntries: ArticleIndexEntry[] = [];
  for (const card of linkedinCards) {
    const match = CARD_DATE_PREFIX.exec(card.id);
    if (!match) continue;
    if (importedLinkedinUrls.has(card.url)) continue;

    cardEntries.push({
      slug: card.id,
      title: card.title,
      date: match[1],
      summary: card.excerpt,
      source: 'linkedin',
      href: card.url,
      external: true,
      linkedinUrl: card.url,
    });
  }

  return [...mdEntries, ...cardEntries].sort(
    (a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug),
  );
}
