import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { loadLatestArticles } from '@/lib/articles';

const FIXTURES_DIR = path.join(process.cwd(), 'src/test/fixtures/articles');

describe('loadLatestArticles (T803 / us-012-ac1, us-012-ac2)', () => {
  it('returns the newest 3 published articles ordered by date descending', () => {
    const articles = loadLatestArticles(FIXTURES_DIR, 3);
    expect(articles).toHaveLength(3);
    expect(articles.map((a) => a.slug)).toEqual([
      '2026-12-02-pixel-gate',
      '2026-11-30-server-exam',
      '2026-11-03-open-data-mcp',
    ]);
  });

  it('excludes articles with authorship: needs-verification even when they have the newest date', () => {
    const all = loadLatestArticles(FIXTURES_DIR, 10);
    expect(all.map((a) => a.slug)).not.toContain('2026-12-03-unverified-note');
    expect(all).toHaveLength(4);
  });
});
