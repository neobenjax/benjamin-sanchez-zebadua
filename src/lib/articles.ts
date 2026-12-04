import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export interface ArticleSummary {
  slug: string;
  title: string;
  date: string;
  summary: string;
  authorship?: string;
  status?: string;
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

/**
 * Loads the newest `n` published articles from a directory of markdown files (T803 / us-012-ac1, ac2).
 * Excludes `authorship: needs-verification` and `status: draft`.
 * Wired to the page in SIDE-53.
 */
export function loadLatestArticles(dir: string, n: number = 3): ArticleSummary[] {
  if (!fs.existsSync(dir)) return [];

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  const articles: ArticleSummary[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    const { data } = matter(raw);

    if (data.authorship === 'needs-verification') continue;
    if (data.status === 'draft') continue;

    const slug = file.replace(/\.md$/, '');
    const date = normalizeDate(data.date);
    if (!date) continue;

    articles.push({
      slug,
      title: typeof data.title === 'string' ? data.title : slug,
      date,
      summary: typeof data.summary === 'string' ? data.summary : '',
      authorship: typeof data.authorship === 'string' ? data.authorship : undefined,
      status: typeof data.status === 'string' ? data.status : undefined,
    });
  }

  return articles
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, Math.max(0, n));
}
