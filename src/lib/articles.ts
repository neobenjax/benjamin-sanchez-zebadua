import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { PostCard } from '@/data/posts';
import { articleHref } from './articleHref';

export { articleHref };

export const ARTICLES_DIR = path.join(process.cwd(), 'content', 'articles');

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

export interface Article {
  slug: string;
  title: string;
  description: string;
  summary: string;
  category: string;
  date: string;
  author?: string;
  coverImage?: string;
  coverAlt?: string;
  linkedinUrl?: string;
  content: string;
}

interface ParsedArticleFile extends ArticleSummary {
  description: string;
  category: string;
  author?: string;
  coverImage?: string;
  coverAlt?: string;
  source: 'site' | 'linkedin';
  linkedinUrl?: string;
  content: string;
}

export const MATTER_OPTIONS = {
  engines: {
    js: () => ({}),
    javascript: () => ({}),
    coffee: () => ({}),
  },
};

const CARD_DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})/;
export const SAFE_SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

export function articleCanonicalPath(slug: string): string {
  return articleHref(slug);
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

export function isRuntimeCoverImagePath(value: unknown): boolean {
  return sanitizeCoverImage(value) !== undefined;
}

function sanitizeCoverImage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/images/')) return undefined;
  if (trimmed.includes('..') || trimmed.includes('://') || /licdn/i.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

function sanitizeLinkedinUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:' && (host === 'linkedin.com' || host.endsWith('.linkedin.com'))) {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function parsePublishedArticleFile(slug: string, filePath: string): ParsedArticleFile | null {
  let stat: fs.Stats;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;

  const raw = fs.readFileSync(filePath, 'utf8');
  const { data, content } = matter(raw, MATTER_OPTIONS);

  if (data.authorship === 'needs-verification') return null;
  if (data.status === 'draft') return null;

  const date = normalizeDate(data.date);
  if (!date) return null;

  return {
    slug,
    title: typeof data.title === 'string' && data.title.trim() !== '' ? data.title : slug,
    description: typeof data.description === 'string' ? data.description : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
    category: typeof data.category === 'string' ? data.category : '',
    date,
    author: typeof data.author === 'string' && data.author.trim() !== '' ? data.author : undefined,
    coverImage: sanitizeCoverImage(data.coverImage),
    coverAlt: typeof data.coverAlt === 'string' && data.coverAlt.trim() !== '' ? data.coverAlt : undefined,
    authorship: typeof data.authorship === 'string' ? data.authorship : undefined,
    status: typeof data.status === 'string' ? data.status : undefined,
    source: data.source === 'linkedin' ? 'linkedin' : 'site',
    linkedinUrl: sanitizeLinkedinUrl(data.linkedinUrl),
    content,
  };
}

function readPublishedArticleFiles(dir: string): ParsedArticleFile[] {
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const articles: ParsedArticleFile[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const slug = entry.name.replace(/\.md$/, '');
    const parsed = parsePublishedArticleFile(slug, path.join(dir, entry.name));
    if (parsed) {
      articles.push(parsed);
    }
  }

  return articles;
}

export function listArticleSlugs(dir: string = ARTICLES_DIR): string[] {
  return readPublishedArticleFiles(dir)
    .map((article) => article.slug)
    .filter((slug) => SAFE_SLUG.test(slug));
}

export function getArticle(slug: string, dir: string = ARTICLES_DIR): Article | null {
  if (!SAFE_SLUG.test(slug)) return null;
  const parsed = parsePublishedArticleFile(slug, path.join(dir, `${slug}.md`));
  if (!parsed) return null;

  return {
    slug: parsed.slug,
    title: parsed.title,
    description: parsed.description,
    summary: parsed.summary,
    category: parsed.category,
    date: parsed.date,
    ...(parsed.author !== undefined ? { author: parsed.author } : {}),
    ...(parsed.coverImage !== undefined ? { coverImage: parsed.coverImage } : {}),
    ...(parsed.coverAlt !== undefined ? { coverAlt: parsed.coverAlt } : {}),
    ...(parsed.linkedinUrl !== undefined ? { linkedinUrl: parsed.linkedinUrl } : {}),
    content: parsed.content,
  };
}

/**
 * Loads the newest `n` published articles from a directory of markdown files (T803 / us-012-ac1, ac2).
 * Excludes `authorship: needs-verification` and `status: draft`.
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
