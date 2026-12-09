// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadExperience } from '@/lib/experience/load';
import { validateArticleFile, formatArticleProblems } from '@/lib/contentIntake/article';

const REPO_ROOT = process.cwd();
const ARTICLES_DIR = path.join(REPO_ROOT, 'content', 'articles');
const PUBLIC_DIR = path.join(REPO_ROOT, 'public');

describe('Repository content validation', () => {
  it('loads and validates content/experience/experience.yaml', () => {
    const data = loadExperience();
    expect(data.roles.length).toBeGreaterThan(0);
  });

  it('validates front matter and media for every real file in content/articles', () => {
    const files = fs
      .readdirSync(ARTICLES_DIR, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => entry.name)
      .sort();

    expect(files.length).toBeGreaterThan(0);

    for (const fileName of files) {
      const slug = fileName.slice(0, -3);
      const raw = fs.readFileSync(path.join(ARTICLES_DIR, fileName), 'utf8');
      const problems = validateArticleFile({
        slug,
        raw,
        publicDir: PUBLIC_DIR,
        checkBody: false,
      });
      expect(problems, formatArticleProblems(`content/articles/${fileName}`, problems)).toEqual([]);
    }
  });

  /**
   * CI sets CONTENT_CHANGED_ARTICLES to a comma-separated list of article slugs
   * modified or added by a PR so their markdown bodies are checked with strict
   * wording rules (checkBody: true). When unset locally, there are no changed
   * articles to check and this test passes.
   */
  it('validates body wording for articles listed in CONTENT_CHANGED_ARTICLES', () => {
    const rawEnv = process.env.CONTENT_CHANGED_ARTICLES ?? '';
    const slugs = rawEnv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (slugs.length === 0) {
      return;
    }

    for (const slug of slugs) {
      const filePath = path.join(ARTICLES_DIR, `${slug}.md`);
      const raw = fs.readFileSync(filePath, 'utf8');
      const problems = validateArticleFile({
        slug,
        raw,
        publicDir: PUBLIC_DIR,
        checkBody: true,
      });
      expect(problems, formatArticleProblems(`content/articles/${slug}.md`, problems)).toEqual([]);
    }
  });
});
