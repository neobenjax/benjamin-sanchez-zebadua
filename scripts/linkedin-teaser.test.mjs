// @vitest-environment node
/**
 * SIDE 54 / us-018: article URL to LinkedIn teaser DRAFT.
 * The tool only builds text from the article's own words and prints it (or writes a file).
 * It never posts, never calls LinkedIn and never talks to the network.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  ARTICLES_DIR,
  CANONICAL_ORIGIN,
  MAX_BODY_CHARS,
  MAX_POST_CHARS,
  parseArgs,
  resolveSlug,
  listPublishedSlugs,
  loadArticle,
  buildTeaser,
  lintTeaser,
  verifyProvenance,
  main,
} from './linkedin-teaser.mjs';
import { listArticleSlugs } from '../src/lib/articles';

const root = path.resolve(import.meta.dirname, '..');
const FIXTURES = path.join(root, 'src/test/fixtures/teaser');
const scriptPath = path.join(root, 'scripts', 'linkedin-teaser.mjs');
const EM = String.fromCharCode(0x2014);
const EN = String.fromCharCode(0x2013);

function run(argv, opts = {}) {
  let stdout = '';
  let stderr = '';
  const code = main(argv, {
    stdout: (s) => (stdout += s),
    stderr: (s) => (stderr += s),
    articlesDir: opts.articlesDir ?? FIXTURES,
    cwd: opts.cwd ?? root,
  });
  return { code, stdout, stderr };
}

describe('resolveSlug', () => {
  it('accepts a bare slug and the canonical article URL, with or without a trailing slash', () => {
    expect(resolveSlug('002-digital-identity-infrastructure')).toBe('002-digital-identity-infrastructure');
    expect(resolveSlug(`${CANONICAL_ORIGIN}/articles/cn-cycle-2025`)).toBe('cn-cycle-2025');
    expect(resolveSlug(`${CANONICAL_ORIGIN}/articles/cn-cycle-2025/`)).toBe('cn-cycle-2025');
  });

  it('rejects anything that is not a bare slug or the canonical article URL', () => {
    for (const bad of [
      '',
      '   ',
      'http://benjaminsz.com/articles/x',
      'https://www.benjaminsz.com/articles/x',
      'https://benjaminsz.com.evil.example/articles/x',
      'https://evil.example/articles/x',
      'https://www.linkedin.com/feed/update/urn:li:activity:1/',
      `${CANONICAL_ORIGIN}/entry/x`,
      `${CANONICAL_ORIGIN}/articles/`,
      `${CANONICAL_ORIGIN}/articles/a/b`,
      `${CANONICAL_ORIGIN}/articles/x?utm=1`,
      `${CANONICAL_ORIGIN}/articles/x#top`,
      '../pages/about-me',
      'a/b',
      '.hidden',
      'has space',
      'x.md',
    ]) {
      expect(() => resolveSlug(bad), JSON.stringify(bad)).toThrow();
    }
  });
});

describe('parseArgs', () => {
  it('reads the article, --out, --force, --dry-run and --hashtags', () => {
    expect(parseArgs(['my-slug'])).toMatchObject({ target: 'my-slug', out: null, force: false, dryRun: false, hashtags: false });
    expect(parseArgs(['my-slug', '--out', 'a.txt', '--force', '--dry-run', '--hashtags'])).toMatchObject({
      target: 'my-slug',
      out: 'a.txt',
      force: true,
      dryRun: true,
      hashtags: true,
    });
  });

  it('errors on a missing article, a missing --out value, an unknown flag, or a second article', () => {
    expect(() => parseArgs([])).toThrow(/usage/i);
    expect(() => parseArgs(['x', '--out'])).toThrow(/--out/);
    expect(() => parseArgs(['x', '--post'])).toThrow(/unknown/i);
    expect(() => parseArgs(['x', 'y'])).toThrow(/one article/i);
  });
});

describe('listPublishedSlugs and loadArticle', () => {
  it('lists only published site articles: no drafts, unverified, undated files or non-markdown', () => {
    expect(listPublishedSlugs(FIXTURES).sort()).toEqual([
      '2026-12-10-with-summary',
      '2026-12-11-description-only',
      '2026-12-12-body-only',
      '2026-12-15-on-linkedin',
    ]);
  });

  it('matches the site loader on the real content (same published list)', () => {
    expect(listPublishedSlugs(ARTICLES_DIR).sort()).toEqual(listArticleSlugs().sort());
  });

  it('returns the front matter and body for a published article', () => {
    const a = loadArticle('2026-12-10-with-summary', FIXTURES);
    expect(a).toMatchObject({
      slug: '2026-12-10-with-summary',
      title: 'Fixture article with a summary',
      summary: 'A short fixture summary that the teaser uses as its body.',
      description: 'Fixture description that should not be used when a summary exists.',
      tags: ['Alpha Beta', 'Gamma-Delta', 'Epsilon', 'Zeta'],
    });
    expect(a.body).toContain('First paragraph');
  });

  it('refuses drafts, unverified posts, undated files, posts that started on LinkedIn, and missing files', () => {
    expect(() => loadArticle('2026-12-13-draft', FIXTURES)).toThrow(/not published/i);
    expect(() => loadArticle('2026-12-14-unverified', FIXTURES)).toThrow(/not published/i);
    expect(() => loadArticle('2026-12-16-no-date', FIXTURES)).toThrow(/not published/i);
    expect(() => loadArticle('2026-12-15-on-linkedin', FIXTURES)).toThrow(/already on LinkedIn/i);
    expect(() => loadArticle('does-not-exist', FIXTURES)).toThrow(/not found/i);
  });

  it('never runs js front matter', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-sec-'));
    const g = globalThis;
    delete g.__PWNED_TEASER;
    try {
      fs.writeFileSync(path.join(tmp, 'evil.md'), '---js\n((globalThis.__PWNED_TEASER = 1), { title: "Evil", date: "2026-12-01" })\n---\nBody\n');
      try {
        loadArticle('evil', tmp);
      } catch {
        // an error is fine, running the code is not
      }
      expect(g.__PWNED_TEASER).toBeUndefined();
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('buildTeaser', () => {
  const CANON = (slug) => `https://benjaminsz.com/articles/${slug}`;

  it('is title, summary and the canonical link, nothing else', () => {
    const a = loadArticle('2026-12-10-with-summary', FIXTURES);
    const t = buildTeaser(a);
    expect(t.text).toBe(
      [
        'Fixture article with a summary',
        '',
        'A short fixture summary that the teaser uses as its body.',
        '',
        `Read the full article on my site: ${CANON('2026-12-10-with-summary')}`,
        '',
      ].join('\n'),
    );
    expect(t.link).toBe(CANON('2026-12-10-with-summary'));
  });

  it('falls back to the description when there is no summary', () => {
    const t = buildTeaser(loadArticle('2026-12-11-description-only', FIXTURES));
    expect(t.body).toBe('Only a description is available for this fixture.');
  });

  it('falls back to the first body paragraph, as plain text, cut at a sentence end under the limit', () => {
    const t = buildTeaser(loadArticle('2026-12-12-body-only', FIXTURES));
    expect(t.body).toBe(
      'I wrote this fixture with bold words, inline code and a linked phrase inside it. It has a second sentence that stays short.',
    );
    expect(t.body.length).toBeLessThanOrEqual(MAX_BODY_CHARS);
    expect(t.body).not.toMatch(/[*`\[\]()#!]/);
    expect(t.body).not.toContain('Second paragraph');
  });

  it('refuses to cut a first paragraph whose first sentence is longer than the limit', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-long-'));
    try {
      const long = `${'word '.repeat(120).trim()}`;
      fs.writeFileSync(
        path.join(tmp, 'long-one.md'),
        `---\ntitle: "Long"\ndate: "2026-12-01"\n---\n\n${long}\n`,
        'utf8',
      );
      expect(() => buildTeaser(loadArticle('long-one', tmp))).toThrow(/summary/i);
      const r = run(['long-one'], { articlesDir: tmp });
      expect(r.code).toBe(1);
      expect(r.stdout).toBe('');
      expect(r.stderr).toMatch(/summary/i);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('adds up to three hashtags from the article tags only with --hashtags', () => {
    const a = loadArticle('2026-12-10-with-summary', FIXTURES);
    expect(buildTeaser(a).text).not.toMatch(/#/);
    const t = buildTeaser(a, { hashtags: true });
    expect(t.hashtags).toEqual(['#AlphaBeta', '#GammaDelta', '#Epsilon']);
    expect(t.text.trimEnd().split('\n').pop()).toBe('#AlphaBeta #GammaDelta #Epsilon');
  });

  it('has the link exactly once, no date, and no first-comment text', () => {
    const t = buildTeaser(loadArticle('2026-12-10-with-summary', FIXTURES));
    expect(t.text.match(/https?:\/\//g)).toHaveLength(1);
    expect(t.text.replace(t.link, '')).not.toMatch(/\b\d{4}-\d{2}-\d{2}\b/);
    expect(t.text).not.toMatch(/first comment/i);
  });
});

describe('verifyProvenance (no invented content)', () => {
  it('passes for a built teaser and fails when text that is not in the article is added', () => {
    const a = loadArticle('2026-12-12-body-only', FIXTURES);
    const built = buildTeaser(a, { hashtags: false });
    expect(verifyProvenance(a, built)).toEqual([]);
    expect(verifyProvenance(a, { ...built, body: `${built.body} It changed my life.` }).length).toBeGreaterThan(0);
    expect(verifyProvenance(a, { ...built, title: 'A made up title' }).length).toBeGreaterThan(0);
    expect(verifyProvenance(a, { ...built, link: 'https://example.com/x' }).length).toBeGreaterThan(0);
    expect(verifyProvenance(a, { ...built, text: `${built.text}Extra line that is not in the article.\n` }).length).toBeGreaterThan(0);
  });

  it('does not accept a fragment that only sits inside the article text', () => {
    const a = loadArticle('2026-12-12-body-only', FIXTURES);
    const built = buildTeaser(a);
    const fragment = 'bold words, inline code';
    const text = built.text.replace(built.body, fragment);
    expect(verifyProvenance(a, { ...built, body: fragment, text }).length).toBeGreaterThan(0);
  });
});

describe('lintTeaser (voice rules)', () => {
  it('passes plain text', () => {
    expect(lintTeaser('A plain sentence. Read the full article on my site: https://benjaminsz.com/articles/x\n')).toEqual([]);
  });

  it('flags em dashes and en dashes', () => {
    expect(lintTeaser(`one ${EM} two`).join(' ')).toMatch(/dash/i);
    expect(lintTeaser(`one ${EN} two`).join(' ')).toMatch(/dash/i);
  });

  it('flags "hire me" in any case', () => {
    expect(lintTeaser('Please Hire Me today').join(' ')).toMatch(/hire me/i);
  });

  it('flags every banned word from docs/design/voice-and-tone.md', () => {
    const doc = fs.readFileSync(path.join(root, 'docs/design/voice-and-tone.md'), 'utf8');
    const line = /## Banned words \(copy lint\)\s+([^\n]+)/.exec(doc)?.[1] ?? '';
    const words = line
      .replace(/\.$/, '')
      .split(',')
      .map((w) => w.replace(/\(.*?\)/g, '').trim())
      .filter(Boolean);
    expect(words.length).toBeGreaterThan(20);
    for (const w of words) {
      expect(lintTeaser(`We say ${w} here.`).length, w).toBeGreaterThan(0);
    }
    for (const w of ['orchestrating', 'orchestrate', 'leveraging', 'spearheading', 'delves', 'delved', 'elevated', 'elevating', 'reimagine', 'reimagining', 'underscore', 'underscored', 'fosters', 'fostered', 'highlighted']) {
      expect(lintTeaser(`We were ${w} it.`).length, w).toBeGreaterThan(0);
    }
  });

  it('does not flag words that only contain a banned word', () => {
    expect(lintTeaser('The elevator pitch, a delivery plan, and a vibrantly named tool.').length).toBe(0);
  });

  it('flags a post longer than the LinkedIn limit', () => {
    expect(lintTeaser('a'.repeat(MAX_POST_CHARS + 1)).join(' ')).toMatch(/long/i);
  });
});

describe('main (stdout, files and exit codes)', () => {
  it('prints only the draft text on stdout and says on stderr that nothing was posted', () => {
    const { code, stdout, stderr } = run(['2026-12-10-with-summary']);
    expect(code).toBe(0);
    expect(stdout).toBe(buildTeaser(loadArticle('2026-12-10-with-summary', FIXTURES)).text);
    expect(stderr).toMatch(/draft only/i);
    expect(stderr).toMatch(/nothing was posted/i);
  });

  it('accepts the canonical URL and gives the same draft (idempotent)', () => {
    const a = run(['2026-12-10-with-summary']);
    const b = run([`${CANONICAL_ORIGIN}/articles/2026-12-10-with-summary`]);
    const c = run(['2026-12-10-with-summary']);
    expect(b.stdout).toBe(a.stdout);
    expect(c.stdout).toBe(a.stdout);
  });

  it('exits 1 with a message for a usage error, a bad URL, an unpublished article, or a failed lint', () => {
    expect(run([]).code).toBe(1);
    expect(run(['https://evil.example/articles/x']).code).toBe(1);
    expect(run(['2026-12-13-draft']).code).toBe(1);
    expect(run(['2026-12-15-on-linkedin']).code).toBe(1);
    const bad = run(['does-not-exist']);
    expect(bad.code).toBe(1);
    expect(bad.stdout).toBe('');
    expect(bad.stderr).toMatch(/not found/i);

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-lint-'));
    try {
      fs.writeFileSync(path.join(tmp, 'dash.md'), `---\ntitle: T\ndate: 2026-12-01\nsummary: "One ${EM} two."\n---\nBody\n`);
      fs.writeFileSync(path.join(tmp, 'banned.md'), '---\ntitle: T\ndate: 2026-12-01\nsummary: "A seamless plan."\n---\nBody\n');
      for (const slug of ['dash', 'banned']) {
        const r = run([slug], { articlesDir: tmp });
        expect(r.code, slug).toBe(1);
        expect(r.stdout, slug).toBe('');
        expect(r.stderr, slug).toMatch(/voice/i);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('writes the draft to --out, creates the folder, and refuses to overwrite without --force', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-out-'));
    try {
      const out = path.join(tmp, 'nested', 'a.txt');
      const first = run(['2026-12-10-with-summary', '--out', out]);
      expect(first.code).toBe(0);
      expect(first.stdout).toBe('');
      expect(fs.readFileSync(out, 'utf8')).toBe(buildTeaser(loadArticle('2026-12-10-with-summary', FIXTURES)).text);
      expect(first.stderr).toContain(out);

      fs.writeFileSync(out, 'keep me');
      const second = run(['2026-12-10-with-summary', '--out', out]);
      expect(second.code).toBe(1);
      expect(fs.readFileSync(out, 'utf8')).toBe('keep me');
      expect(second.stderr).toMatch(/--force/);

      const third = run(['2026-12-10-with-summary', '--out', out, '--force']);
      expect(third.code).toBe(0);
      expect(fs.readFileSync(out, 'utf8')).toContain('Read the full article on my site:');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('--dry-run refuses like a real run when the file exists, and a directory is a clean error', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-dry2-'));
    try {
      const out = path.join(tmp, 'a.txt');
      fs.writeFileSync(out, 'keep me');
      const r = run(['2026-12-10-with-summary', '--out', out, '--dry-run']);
      expect(r.code).toBe(1);
      expect(r.stdout).toBe('');
      expect(r.stderr).toMatch(/--force/);
      expect(fs.readFileSync(out, 'utf8')).toBe('keep me');
      const forced = run(['2026-12-10-with-summary', '--out', out, '--dry-run', '--force']);
      expect(forced.code).toBe(0);

      const asDir = run(['2026-12-10-with-summary', '--out', tmp, '--force']);
      expect(asDir.code).toBe(1);
      expect(asDir.stdout).toBe('');
      expect(asDir.stderr).toMatch(/error/i);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('--dry-run writes nothing and says where it would write', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-dry-'));
    try {
      const out = path.join(tmp, 'a.txt');
      const r = run(['2026-12-10-with-summary', '--out', out, '--dry-run']);
      expect(r.code).toBe(0);
      expect(fs.existsSync(out)).toBe(false);
      expect(r.stderr).toMatch(/dry run/i);
      expect(r.stderr).toContain(out);
      expect(r.stdout).toBe(buildTeaser(loadArticle('2026-12-10-with-summary', FIXTURES)).text);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('real articles (content/articles)', () => {
  for (const slug of listArticleSlugs()) {
    it(`${slug}: builds a clean draft from its own text with the canonical link`, () => {
      const a = loadArticle(slug, ARTICLES_DIR);
      const built = buildTeaser(a, { hashtags: true });
      expect(lintTeaser(built.text), slug).toEqual([]);
      expect(verifyProvenance(a, built), slug).toEqual([]);
      expect(built.link).toBe(`https://benjaminsz.com/articles/${slug}`);
      expect(built.text).toContain(`Read the full article on my site: https://benjaminsz.com/articles/${slug}`);
      expect(built.text.length).toBeLessThanOrEqual(MAX_POST_CHARS);
      expect(built.text).not.toContain(EM);
    });
  }
});

describe('hard rules: no posting and no network', () => {
  const src = fs.readFileSync(scriptPath, 'utf8');

  it('imports only node:fs, node:path, node:url and gray-matter', () => {
    const imports = [...src.matchAll(/^import\s[^;]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    expect(imports.length).toBeGreaterThan(0);
    for (const i of imports) expect(['node:fs', 'node:path', 'node:url', 'gray-matter'], i).toContain(i);
    expect(src).not.toMatch(/\brequire\s*\(/);
    expect(src).not.toMatch(/\bimport\s*\(/);
  });

  it('has no network, process, token or LinkedIn API code', () => {
    for (const bad of [
      /\bfetch\s*\(/,
      /XMLHttpRequest/,
      /WebSocket/,
      /node:(http|https|http2|net|tls|dns|dgram|child_process|worker_threads)/,
      /process\.env/,
      /\bAuthorization\b/i,
      /\bBearer\b/i,
      /access[_-]?token/i,
      /api\.linkedin\.com/i,
      /linkedin\.com\/(v2|rest|oauth|ugcPosts|shares)/i,
      /ugcPosts/i,
    ]) {
      expect(src, String(bad)).not.toMatch(bad);
    }
  });

  it('is wired into no workflow except the draft-only issue workflow', () => {
    // The one allowed workflow opens a GitHub issue with the draft. Its own hard rules
    // (permissions, triggers, no posting) are tested in linkedin-teaser-issue.test.mjs.
    const allowed = new Set(['linkedin-teaser-issue.yml']);
    const dir = path.join(root, '.github', 'workflows');
    for (const f of fs.readdirSync(dir)) {
      if (allowed.has(f)) continue;
      expect(fs.readFileSync(path.join(dir, f), 'utf8'), f).not.toMatch(/linkedin-teaser|teaser:draft/);
    }
  });

  it('is exposed as pnpm teaser:draft', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    expect(pkg.scripts['teaser:draft']).toBe('node scripts/linkedin-teaser.mjs');
  });
});

describe('CLI process', () => {
  it('prints the draft for a real article and exits 0', () => {
    const r = spawnSync(process.execPath, [scriptPath, '002-digital-identity-infrastructure'], { cwd: root, encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('https://benjaminsz.com/articles/002-digital-identity-infrastructure');
    expect(r.stderr).toMatch(/nothing was posted/i);
  });

  it('exits 1 for a bad argument', () => {
    const r = spawnSync(process.execPath, [scriptPath, 'https://evil.example/articles/x'], { cwd: root, encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stdout).toBe('');
  });
});
