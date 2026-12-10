// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { parse as parseYaml } from 'yaml';
import {
  fetchPinnedRepos,
  renderProfileReadme,
  selectProjects,
  selectArticles,
  loadProfileInputs,
} from './render-readme.mjs';
import { loadArticleIndex } from '@/lib/articles';
import { lintVoice } from '@/lib/voiceLint';
import { LATEST_POSTS } from '@/data/posts';
import { ABOUT_DRAFTS, ABOUT_HOBBIES } from '@/data/about';
import { SITE } from '@/data/site';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SCRIPT_PATH = path.join(ROOT, 'scripts', 'profile', 'render-readme.mjs');
const SNAPSHOT_PATH = path.join(import.meta.dirname, '__snapshots__', 'profile-readme.md');
const WORKFLOW_PATH = path.join(ROOT, '.github', 'workflows', 'profile-readme.yml');
const EXPERIENCE_PATH = path.join(ROOT, 'content', 'experience', 'experience.yaml');
const PACKAGE_JSON_PATH = path.join(ROOT, 'package.json');

const EXPECTED_HEADER_COMMENT =
  '<!-- Generated from benjaminsz.com site data and pinned GitHub repos by scripts/profile/render-readme.mjs. Do not edit by hand. -->';

const SNAPSHOT_PINS_FIXTURE = [
  {
    name: 'Canadian-Open-Data-Agentic-Platform',
    url: 'https://github.com/neobenjax/Canadian-Open-Data-Agentic-Platform',
    description: 'MCP server for Canadian public open data with source citations.',
    language: 'Python',
  },
  {
    name: 'eval-tools-for-agents',
    url: 'https://github.com/neobenjax/eval-tools-for-agents',
    description: 'Deterministic visual, layout, and interaction evaluation gate for web UIs.',
    language: 'TypeScript',
  },
  {
    name: 'companion',
    url: 'https://github.com/neobenjax/companion',
    description: 'Meeting notes, screenshots, and live transcription in one small always-on-top window.',
    language: 'TypeScript',
  },
];

describe('scripts/profile/render-readme', () => {
  it('us-025-ac1: matches the committed profile README snapshot from real site data and fixed pinned repos fixture', async () => {
    const inputs = await loadProfileInputs(ROOT, { pinnedRepos: SNAPSHOT_PINS_FIXTURE });
    const text = renderProfileReadme(inputs);

    expect(inputs.site).not.toHaveProperty('email');
    expect(text).not.toMatch(/\S+@\S+/);
    expect(text.toLowerCase()).not.toContain('mailto:');

    await expect(text).toMatchFileSnapshot('./__snapshots__/profile-readme.md');
  });

  it('us-025-ac1: renders pure inline fixtures with exact layout, section order, LF endings, single trailing newline, and determinism', () => {
    const fixture = {
      site: {
        name: 'Ada Lovelace',
        headline: 'I find the real problem first. Then I build it.',
        support: 'I turn ambiguous needs into working tools.',
        linkedin: 'https://www.linkedin.com/in/adalovelace/',
      },
      projects: [
        {
          name: 'Analytical Engine',
          url: 'https://github.com/example/engine',
          description: 'Mechanical calculation needed a programmable design.',
          language: 'Python',
        },
        {
          name: 'Note G',
          url: 'https://github.com/example/note-g',
          description: '',
          language: null,
        },
      ],
      articles: [
        {
          title: 'First program',
          url: 'https://benjaminsz.com/articles/first-program',
          source: 'site',
        },
        {
          title: 'LinkedIn update',
          url: 'https://www.linkedin.com/feed/update/urn:li:activity:123/',
          source: 'linkedin',
        },
      ],
    };

    const first = renderProfileReadme(fixture);
    const second = renderProfileReadme(fixture);

    expect(first).toBe(second);
    expect(first).not.toContain('\r');
    expect(first.endsWith('\n')).toBe(true);
    expect(first.endsWith('\n\n')).toBe(false);
    expect(first).not.toContain('\u2014');

    const expected = [
      EXPECTED_HEADER_COMMENT,
      '',
      '# Ada Lovelace',
      '',
      '**I find the real problem first. Then I build it.**',
      '',
      'I turn ambiguous needs into working tools.',
      '',
      '## Current projects',
      '',
      '- **[Analytical Engine](https://github.com/example/engine)**, Mechanical calculation needed a programmable design.',
      '  Stack: Python',
      '- **[Note G](https://github.com/example/note-g)**',
      '',
      '## Recent writing',
      '',
      '- [First program](https://benjaminsz.com/articles/first-program)',
      '- [LinkedIn update](https://www.linkedin.com/feed/update/urn:li:activity:123/)',
      '',
      '## Contact',
      '',
      '- Website: https://benjaminsz.com',
      '- LinkedIn: https://www.linkedin.com/in/adalovelace/',
      '',
    ].join('\n');

    expect(first).toBe(expected);
  });

  it('renders no "@" email-like text, no mailto:, and no Experience or About links', async () => {
    const inputs = await loadProfileInputs(ROOT, { pinnedRepos: SNAPSHOT_PINS_FIXTURE });
    const text = renderProfileReadme({
      ...inputs,
      site: {
        ...inputs.site,
        email: SITE.email,
      },
    });

    expect(text).not.toContain('@');
    expect(text.toLowerCase()).not.toContain('mailto:');
    expect(text).not.toContain(SITE.email);
    expect(text).not.toContain('https://benjaminsz.com/experience');
    expect(text).not.toContain('https://benjaminsz.com/about');
    expect(text).not.toMatch(/\/experience\b/i);
    expect(text).not.toMatch(/\/about\b/i);
  });

  it('fetchPinnedRepos sends Bearer token and login variable, keeps pin order, skips private and non-github URLs, and truncates nothing', async () => {
    const longDesc = 'A'.repeat(260);
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            user: {
              pinnedItems: {
                nodes: [
                  {
                    name: 'first-repo',
                    url: 'https://github.com/neobenjax/first-repo',
                    description: longDesc,
                    isPrivate: false,
                    primaryLanguage: { name: 'TypeScript' },
                  },
                  {
                    name: 'secret-repo',
                    url: 'https://github.com/neobenjax/secret-repo',
                    description: 'Should be skipped',
                    isPrivate: true,
                    primaryLanguage: { name: 'Python' },
                  },
                  {
                    name: 'bad-url-repo',
                    url: 'http://github.com/neobenjax/bad-url-repo',
                    description: 'Non-HTTPS should be skipped',
                    isPrivate: false,
                    primaryLanguage: { name: 'Go' },
                  },
                  {
                    name: 'external-url-repo',
                    url: 'https://gitlab.com/neobenjax/external',
                    description: 'Non-github.com should be skipped',
                    isPrivate: false,
                    primaryLanguage: { name: 'Go' },
                  },
                  {
                    name: 'second-repo',
                    url: 'https://github.com/neobenjax/second-repo',
                    description: null,
                    isPrivate: false,
                    primaryLanguage: null,
                  },
                ],
              },
            },
          },
        }),
      };
    };

    const repos = await fetchPinnedRepos({
      token: 'ghp_super_secret_token_123',
      login: 'neobenjax',
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://api.github.com/graphql');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.headers.Authorization).toBe('Bearer ghp_super_secret_token_123');

    const body = JSON.parse(calls[0].init.body);
    expect(body.variables).toEqual({ login: 'neobenjax' });
    expect(body.query).toContain('$login');
    expect(body.query).toContain('pinnedItems(first: 6, types: [REPOSITORY])');

    expect(repos).toEqual([
      {
        name: 'first-repo',
        url: 'https://github.com/neobenjax/first-repo',
        description: longDesc,
        language: 'TypeScript',
      },
      {
        name: 'second-repo',
        url: 'https://github.com/neobenjax/second-repo',
        description: '',
        language: null,
      },
    ]);
    expect(repos[0].description).toHaveLength(260);
  });

  it('fetchPinnedRepos throws clear errors without leaking the token on missing token, HTTP 401, GraphQL errors, missing user, and empty pins', async () => {
    const secretToken = 'ghp_leak_check_token_xyz';

    await expect(fetchPinnedRepos({ token: '', fetchImpl: async () => ({}) })).rejects.toThrow(
      /token/i,
    );

    const assertNoTokenLeak = async (mockFetch, expectedPattern) => {
      let caught = null;
      try {
        await fetchPinnedRepos({ token: secretToken, login: 'neobenjax', fetchImpl: mockFetch });
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(Error);
      expect(caught.message).toMatch(expectedPattern);
      expect(caught.message).not.toContain(secretToken);
    };

    await assertNoTokenLeak(
      async () => ({ ok: false, status: 401, json: async () => ({}) }),
      /401/,
    );

    await assertNoTokenLeak(
      async () => ({
        ok: true,
        status: 200,
        json: async () => ({ errors: [{ message: 'Bad credentials' }] }),
      }),
      /Bad credentials/,
    );

    await assertNoTokenLeak(
      async () => ({
        ok: true,
        status: 200,
        json: async () => ({ data: { user: null } }),
      }),
      /not found/i,
    );

    await assertNoTokenLeak(
      async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            user: {
              pinnedItems: {
                nodes: [
                  {
                    name: 'only-private',
                    url: 'https://github.com/neobenjax/only-private',
                    description: 'Hidden',
                    isPrivate: true,
                    primaryLanguage: { name: 'TS' },
                  },
                ],
              },
            },
          },
        }),
      }),
      /No usable/i,
    );
  });

  it('pin-driven rendering preserves order, reflects add/remove/reorder, truncates at word boundary <= 200 chars, handles missing description/language, and escapes hostile descriptions', () => {
    const baseSite = {
      name: 'Test User',
      headline: 'Headline',
      support: 'Support.',
      linkedin: 'https://www.linkedin.com/in/test/',
    };

    const pinA = {
      name: 'repo-a',
      url: 'https://github.com/neobenjax/repo-a',
      description: 'First repo',
      language: 'TypeScript',
    };
    const pinB = {
      name: 'repo-b',
      url: 'https://github.com/neobenjax/repo-b',
      description: 'Second repo',
      language: 'Python',
    };
    const pinC = {
      name: 'repo-c',
      url: 'https://github.com/neobenjax/repo-c',
      description: 'Third repo',
      language: 'Go',
    };

    const outAB = renderProfileReadme({ site: baseSite, projects: [pinA, pinB], articles: [] });
    const outBA = renderProfileReadme({ site: baseSite, projects: [pinB, pinA], articles: [] });
    const outABC = renderProfileReadme({
      site: baseSite,
      projects: [pinA, pinB, pinC],
      articles: [],
    });
    const outAOnly = renderProfileReadme({ site: baseSite, projects: [pinA], articles: [] });

    expect(outAB.indexOf('repo-a')).toBeLessThan(outAB.indexOf('repo-b'));
    expect(outBA.indexOf('repo-b')).toBeLessThan(outBA.indexOf('repo-a'));
    expect(outABC).toContain('repo-c');
    expect(outAOnly).not.toContain('repo-b');

    const longWords = Array.from({ length: 40 }, (_, i) => `word${i + 1}`).join(' ');
    const exact200 = 'x'.repeat(200);
    const outEdgeCases = renderProfileReadme({
      site: baseSite,
      projects: [
        {
          name: 'long-desc',
          url: 'https://github.com/neobenjax/long-desc',
          description: longWords,
          language: 'Rust',
        },
        {
          name: 'exact-200',
          url: 'https://github.com/neobenjax/exact-200',
          description: exact200,
          language: '',
        },
        {
          name: 'no-desc-no-lang',
          url: 'https://github.com/neobenjax/no-desc-no-lang',
          description: '',
          language: null,
        },
        {
          name: 'hostile-desc',
          url: 'https://github.com/neobenjax/hostile-desc',
          description: 'See [x](javascript:alert(1)) and <script>alert(1)</script>',
          language: 'TypeScript',
        },
      ],
      articles: [],
    });

    const longLine = outEdgeCases
      .split('\n')
      .find((line) => line.startsWith('- **[long-desc]'));
    expect(longLine).toBeDefined();
    const longRenderedDesc = longLine.replace('- **[long-desc](https://github.com/neobenjax/long-desc)**, ', '');
    expect(longRenderedDesc.length).toBeLessThanOrEqual(200);
    expect(longRenderedDesc.endsWith('...')).toBe(true);
    expect(longRenderedDesc).not.toMatch(/\bwo\.\.\.$/);

    const exactLine = outEdgeCases
      .split('\n')
      .find((line) => line.startsWith('- **[exact-200]'));
    expect(exactLine).toBe(`- **[exact-200](https://github.com/neobenjax/exact-200)**, ${exact200}`);
    expect(exactLine).not.toContain('...');

    expect(outEdgeCases).toContain('- **[no-desc-no-lang](https://github.com/neobenjax/no-desc-no-lang)**\n');
    expect(outEdgeCases).not.toContain('- **[no-desc-no-lang](https://github.com/neobenjax/no-desc-no-lang)**,');

    expect(outEdgeCases).toContain('\\[x\\](javascript:alert(1))');
    expect(outEdgeCases).toContain('\\<script\\>alert(1)\\</script\\>');
    expect(outEdgeCases).not.toContain('<script>');
  });

  it('selectProjects caps at 6 and keeps order; selectArticles caps at 3', () => {
    const eightProjects = Array.from({ length: 8 }, (_, idx) => ({
      name: `Project ${idx + 1}`,
      url: `https://github.com/example/p-${idx + 1}`,
      description: `Description ${idx + 1}`,
      language: 'JS',
    }));

    const selectedProjects = selectProjects(eightProjects);
    expect(selectedProjects).toHaveLength(6);
    expect(selectedProjects.map((p) => p.name)).toEqual([
      'Project 1',
      'Project 2',
      'Project 3',
      'Project 4',
      'Project 5',
      'Project 6',
    ]);

    const fiveArticles = Array.from({ length: 5 }, (_, idx) => ({
      title: `Article ${idx + 1}`,
      url: `https://benjaminsz.com/articles/a-${idx + 1}`,
      source: 'site',
    }));

    const selectedArticles = selectArticles(fiveArticles);
    expect(selectedArticles).toHaveLength(3);
    expect(selectedArticles.map((a) => a.title)).toEqual(['Article 1', 'Article 2', 'Article 3']);
  });

  it('sanitizes markdown/HTML injection, control characters, newlines, and unsafe URLs', () => {
    const output = renderProfileReadme({
      site: {
        name: 'Ben\x00\n [Admin](https://evil.test) <script> `code` \\',
        headline: 'Line one\r\nLine two\t\x07',
        support: 'Support <b>bold</b> `tick`',
        linkedin: 'https://www.linkedin.com/in/benjamin(1) test/',
      },
      projects: [
        {
          name: 'Proj [x](https://bad.test) <img> `y` \\',
          url: 'https://github.com/neobenjax/my repo(v1)',
          description: 'Line 1\nLine 2\x1f <script>alert(1)</script> [click](https://bad.test)',
          language: 'Node`1`',
        },
        {
          name: 'JS Link',
          url: 'javascript:alert(1)',
          description: 'Safe text.',
          language: 'TS',
        },
        {
          name: 'HTTP Link',
          url: 'http://example.com/insecure',
          description: 'Safe text.',
          language: 'TS',
        },
        {
          name: 'Data Link',
          url: 'data:text/html,<script>alert(1)</script>',
          description: 'Safe text.',
          language: 'TS',
        },
        {
          name: 'Proto Rel Link',
          url: '//evil.example.com/path',
          description: 'Safe text.',
          language: 'TS',
        },
        {
          name: 'Relative Link',
          url: '/relative/path',
          description: 'Safe text.',
          language: 'TS',
        },
      ],
      articles: [
        { title: 'Bad JS', url: 'javascript:alert(1)', source: 'linkedin' },
        { title: 'Bad HTTP', url: 'http://example.com/post', source: 'linkedin' },
        { title: 'Bad Data', url: 'data:text/plain,hello', source: 'linkedin' },
        { title: 'Bad ProtoRel', url: '//evil.example.com/post', source: 'linkedin' },
        { title: 'Bad Relative', url: '/articles/local-only', source: 'site' },
        {
          title: 'Good [Article] <1> `ok` \\',
          url: 'https://benjaminsz.com/articles/good (1)',
          source: 'site',
        },
      ],
    });

    expect(output).not.toMatch(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/);
    expect(output).toContain('Line one Line two');
    expect(output).toContain('Line 1 Line 2');

    expect(output).not.toContain('<script>');
    expect(output).not.toContain('<b>');
    expect(output).not.toContain('<img>');
    expect(output).toContain('\\<script\\>');
    expect(output).toContain('\\[Admin\\](https://evil.test)');
    expect(output).toContain('\\`code\\`');

    expect(output).toContain('https://github.com/neobenjax/my%20repo%28v1%29');
    expect(output).not.toContain('https://github.com/neobenjax/my repo(v1)');
    expect(output).toContain('https://www.linkedin.com/in/benjamin%281%29%20test/');
    expect(output).toContain('https://benjaminsz.com/articles/good%20%281%29');

    expect(output).toContain('- **JS Link**, Safe text.');
    expect(output).toContain('- **HTTP Link**, Safe text.');
    expect(output).toContain('- **Data Link**, Safe text.');
    expect(output).toContain('- **Proto Rel Link**, Safe text.');
    expect(output).toContain('- **Relative Link**, Safe text.');
    expect(output).not.toContain('javascript:');
    expect(output).not.toContain('data:text/');
    expect(output).not.toContain('http://example.com');

    expect(output).not.toContain('Bad JS');
    expect(output).not.toContain('Bad HTTP');
    expect(output).not.toContain('Bad Data');
    expect(output).not.toContain('Bad ProtoRel');
    expect(output).not.toContain('Bad Relative');
    expect(output).toContain('- [Good \\[Article\\] \\<1\\> \\`ok\\` \\\\](https://benjaminsz.com/articles/good%20%281%29)');
  });

  it('rejects URLs with username or password (userinfo) in project url and article url', () => {
    const output = renderProfileReadme({
      site: {
        name: 'Test User',
        headline: 'Headline',
        support: 'Support.',
        linkedin: 'https://www.linkedin.com/in/test/',
      },
      projects: [
        {
          name: 'Userinfo Link',
          url: 'https://user:pass@example.com/',
          description: 'Safe text.',
          language: 'TS',
        },
      ],
      articles: [
        { title: 'Bad Userinfo', url: 'https://user:pass@example.com/', source: 'linkedin' },
      ],
    });

    expect(output).toContain('- **Userinfo Link**, Safe text.');
    expect(output).not.toContain('user:pass');
    expect(output).not.toContain('Bad Userinfo');
  });

  it('percent-encodes trailing backslash in query as %5C in project url and article url', () => {
    const output = renderProfileReadme({
      site: {
        name: 'Test User',
        headline: 'Headline',
        support: 'Support.',
        linkedin: 'https://www.linkedin.com/in/test/',
      },
      projects: [
        {
          name: 'Backslash Link',
          url: 'https://example.com/search?q=foo\\',
          description: 'Safe text.',
          language: 'TS',
        },
      ],
      articles: [
        {
          title: 'Backslash Article',
          url: 'https://benjaminsz.com/articles/test?ref=bar\\',
          source: 'site',
        },
      ],
    });

    expect(output).toContain('**[Backslash Link](https://example.com/search?q=foo%5C)**');
    expect(output).toContain('- [Backslash Article](https://benjaminsz.com/articles/test?ref=bar%5C)');
    expect(output).not.toContain('?q=foo\\)');
    expect(output).not.toContain('?ref=bar\\)');
  });

  it('escapes * as \\* in text (including ** in headline and project name) without escaping _', () => {
    const output = renderProfileReadme({
      site: {
        name: 'Ada_Lovelace',
        headline: 'Bold **headline** test',
        support: 'Support_line with *star*.',
        linkedin: 'https://www.linkedin.com/in/ada/',
      },
      projects: [
        {
          name: 'Proj **name**',
          url: 'https://github.com/example/star',
          description: 'Reason_with_underscores.',
          language: 'TS',
        },
      ],
      articles: [],
    });

    expect(output).toContain('**Bold \\*\\*headline\\*\\* test**');
    expect(output).toContain(
      '- **[Proj \\*\\*name\\*\\*](https://github.com/example/star)**, Reason_with_underscores.',
    );
    expect(output).toContain('# Ada_Lovelace');
    expect(output).toContain('Support_line with \\*star\\*.');
  });

  it('loadProfileInputs matches loadArticleIndex on real articles and filters temp-dir drafts/unverified/dateless/duplicates', async () => {
    const realInputs = await loadProfileInputs(ROOT, { pinnedRepos: SNAPSHOT_PINS_FIXTURE });
    const expectedIndex = loadArticleIndex(path.join(ROOT, 'content', 'articles'), LATEST_POSTS).map(
      (entry) => ({
        title: entry.title,
        url: entry.external ? entry.href : `https://benjaminsz.com${entry.href}`,
        source: entry.source,
      }),
    );

    expect(realInputs.articles).toEqual(expectedIndex);
    expect(realInputs.projects).toEqual(SNAPSHOT_PINS_FIXTURE);

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-readme-articles-'));
    try {
      const duplicateLinkedinUrl = LATEST_POSTS[0].url;

      fs.writeFileSync(
        path.join(tmpDir, 'published-article.md'),
        [
          '---',
          'title: "Published Article"',
          'date: "2026-12-03"',
          'summary: "A published summary."',
          `linkedinUrl: "${duplicateLinkedinUrl}"`,
          '---',
          'Body text.',
        ].join('\n'),
        'utf8',
      );

      fs.writeFileSync(
        path.join(tmpDir, 'draft-article.md'),
        [
          '---',
          'title: "Draft Article"',
          'date: "2026-12-04"',
          'status: "draft"',
          '---',
          'Draft body.',
        ].join('\n'),
        'utf8',
      );

      fs.writeFileSync(
        path.join(tmpDir, 'unverified-article.md'),
        [
          '---',
          'title: "Unverified Article"',
          'date: "2026-12-04"',
          'authorship: "needs-verification"',
          '---',
          'Needs verification.',
        ].join('\n'),
        'utf8',
      );

      fs.writeFileSync(
        path.join(tmpDir, 'no-date-article.md'),
        ['---', 'title: "No Date Article"', '---', 'Missing date.'].join('\n'),
        'utf8',
      );

      const tempInputs = await loadProfileInputs(ROOT, {
        articlesDir: tmpDir,
        pinnedRepos: SNAPSHOT_PINS_FIXTURE,
      });
      const titles = tempInputs.articles.map((a) => a.title);

      expect(titles).toContain('Published Article');
      expect(titles).not.toContain('Draft Article');
      expect(titles).not.toContain('Unverified Article');
      expect(titles).not.toContain('No Date Article');

      expect(tempInputs.articles.filter((a) => a.url === duplicateLinkedinUrl)).toHaveLength(0);
      expect(tempInputs.articles).toContainEqual({
        title: 'Published Article',
        url: 'https://benjaminsz.com/articles/published-article',
        source: 'site',
      });
      expect(titles).toContain(LATEST_POSTS[1].title);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('skips unsafe article slugs before reading front matter or deduplicating LinkedIn cards', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-readme-unsafe-slugs-'));
    try {
      const targetLinkedinUrl = LATEST_POSTS[0].url;

      fs.writeFileSync(
        path.join(tmpDir, 'bad slug(1).md'),
        [
          '---',
          'title: "Bad Slug Article"',
          'date: "2026-12-03"',
          'summary: "Should be skipped."',
          `linkedinUrl: "${targetLinkedinUrl}"`,
          '---',
          'Body text.',
        ].join('\n'),
        'utf8',
      );

      fs.writeFileSync(
        path.join(tmpDir, '.hidden.md'),
        [
          '---',
          'title: "Hidden Slug Article"',
          'date: "2026-12-03"',
          'summary: "Should also be skipped."',
          '---',
          'Body text.',
        ].join('\n'),
        'utf8',
      );

      const tempInputs = await loadProfileInputs(ROOT, {
        articlesDir: tmpDir,
        pinnedRepos: SNAPSHOT_PINS_FIXTURE,
      });
      const titles = tempInputs.articles.map((a) => a.title);

      expect(titles).not.toContain('Bad Slug Article');
      expect(titles).not.toContain('Hidden Slug Article');
      expect(tempInputs.articles.some((a) => a.url === targetLinkedinUrl)).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('leaks no unconfirmed experience, about drafts/hobbies, unpaid, CV, extra HTML comments, em dashes, or voice issues', async () => {
    const inputs = await loadProfileInputs(ROOT, { pinnedRepos: SNAPSHOT_PINS_FIXTURE });
    const text = renderProfileReadme(inputs);

    const experience = parseYaml(fs.readFileSync(EXPERIENCE_PATH, 'utf8'));
    const unconfirmedStrings = [];
    for (const role of experience.roles ?? []) {
      if (role.confirm === false) {
        if (role.title) unconfirmedStrings.push(role.title);
        if (role.company) unconfirmedStrings.push(role.company);
        if (role.summary) unconfirmedStrings.push(role.summary);
        for (const ach of role.achievements ?? []) {
          if (ach.text) unconfirmedStrings.push(ach.text);
        }
      }
    }
    expect(unconfirmedStrings.length).toBeGreaterThan(0);
    for (const secret of unconfirmedStrings) {
      expect(text).not.toContain(secret);
    }

    const aboutDraftTexts = ABOUT_DRAFTS.flatMap((d) => [d.text, d.question].filter(Boolean));
    expect(aboutDraftTexts.length).toBeGreaterThan(0);
    for (const draftText of aboutDraftTexts) {
      expect(text).not.toContain(draftText);
    }

    expect(ABOUT_HOBBIES.length).toBeGreaterThan(0);
    for (const hobby of ABOUT_HOBBIES) {
      expect(typeof hobby.alt).toBe('string');
      expect(hobby.alt.length).toBeGreaterThan(0);
      expect(text).not.toContain(hobby.alt);
    }

    expect(inputs.site).not.toHaveProperty('role');
    expect(text).not.toContain(SITE.role);

    expect(text.toLowerCase()).not.toContain('unpaid');
    expect(text).not.toMatch(/\bcv\b/i);

    const [firstLine, ...restLines] = text.split('\n');
    expect(firstLine).toBe(EXPECTED_HEADER_COMMENT);
    expect(restLines.join('\n')).not.toContain('<!--');
    expect(text).not.toContain('\u2014');

    expect(lintVoice(text)).toEqual([]);
  });

  it('CLI exits 1 with a helpful message when no token and no --pins-file are provided', () => {
    const cleanEnv = { ...process.env };
    delete cleanEnv.GITHUB_TOKEN;
    delete cleanEnv.GH_TOKEN;

    let status = null;
    let stderr = '';
    try {
      execFileSync(process.execPath, ['--experimental-strip-types', SCRIPT_PATH], {
        cwd: ROOT,
        env: cleanEnv,
        encoding: 'utf8',
      });
    } catch (err) {
      status = err.status;
      stderr = err.stderr ?? '';
    }

    expect(status).toBe(1);
    expect(stderr).toContain('GITHUB_TOKEN');
    expect(stderr).toContain('GH_TOKEN');
    expect(stderr).toContain('--pins-file');
  });

  it('us-025-ac1: CLI supports --pins-file, stdout, --out, --check (0 and 1), and unknown flags (2)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-readme-cli-'));
    try {
      const pinsFile = path.join(tmpDir, 'pins.json');
      fs.writeFileSync(pinsFile, JSON.stringify(SNAPSHOT_PINS_FIXTURE), 'utf8');

      const stdout = execFileSync(
        process.execPath,
        ['--experimental-strip-types', SCRIPT_PATH, '--pins-file', pinsFile],
        { cwd: ROOT, encoding: 'utf8' },
      );
      const snapshotText = fs.readFileSync(SNAPSHOT_PATH, 'utf8');
      expect(stdout).toBe(snapshotText);

      const outFile = path.join(tmpDir, 'nested', 'README.md');
      const outStdout = execFileSync(
        process.execPath,
        ['--experimental-strip-types', SCRIPT_PATH, '--pins-file', pinsFile, '--out', outFile],
        { cwd: ROOT, encoding: 'utf8' },
      );
      expect(outStdout).toBe('');
      expect(fs.readFileSync(outFile, 'utf8')).toBe(snapshotText);

      execFileSync(
        process.execPath,
        ['--experimental-strip-types', SCRIPT_PATH, '--pins-file', pinsFile, '--check', outFile],
        { cwd: ROOT, encoding: 'utf8' },
      );

      fs.writeFileSync(outFile, '# Changed\n', 'utf8');
      let checkFailedStatus = null;
      let checkFailedStderr = '';
      try {
        execFileSync(
          process.execPath,
          ['--experimental-strip-types', SCRIPT_PATH, '--pins-file', pinsFile, '--check', outFile],
          { cwd: ROOT, encoding: 'utf8' },
        );
      } catch (err) {
        checkFailedStatus = err.status;
        checkFailedStderr = err.stderr ?? '';
      }
      expect(checkFailedStatus).toBe(1);
      expect(checkFailedStderr.trim()).toBe(
        `profile README check failed: ${outFile} is out of date, run pnpm profile:readme --out ${outFile}`,
      );

      const missingFile = path.join(tmpDir, 'does-not-exist.md');
      let missingStatus = null;
      let missingStderr = '';
      try {
        execFileSync(
          process.execPath,
          [
            '--experimental-strip-types',
            SCRIPT_PATH,
            '--pins-file',
            pinsFile,
            '--check',
            missingFile,
          ],
          { cwd: ROOT, encoding: 'utf8' },
        );
      } catch (err) {
        missingStatus = err.status;
        missingStderr = err.stderr ?? '';
      }
      expect(missingStatus).toBe(1);
      expect(missingStderr.trim()).toBe(`profile README check failed: ${missingFile} is missing`);

      let missingOutPathStatus = null;
      try {
        execFileSync(
          process.execPath,
          ['--experimental-strip-types', SCRIPT_PATH, '--out'],
          { cwd: ROOT, encoding: 'utf8' },
        );
      } catch (err) {
        missingOutPathStatus = err.status;
      }
      expect(missingOutPathStatus).toBe(2);

      let bothFlagsStatus = null;
      try {
        execFileSync(
          process.execPath,
          ['--experimental-strip-types', SCRIPT_PATH, '--out', outFile, '--check', outFile],
          { cwd: ROOT, encoding: 'utf8' },
        );
      } catch (err) {
        bothFlagsStatus = err.status;
      }
      expect(bothFlagsStatus).toBe(2);

      let unknownFlagStatus = null;
      try {
        execFileSync(
          process.execPath,
          ['--experimental-strip-types', SCRIPT_PATH, '--unknown-flag'],
          { cwd: ROOT, encoding: 'utf8' },
        );
      } catch (err) {
        unknownFlagStatus = err.status;
      }
      expect(unknownFlagStatus).toBe(2);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('us-025-ac1: .github/workflows/profile-readme.yml is scheduled + manual dry run, read-only, secret-free, and uploads artifact', () => {
    expect(fs.existsSync(WORKFLOW_PATH)).toBe(true);
    const raw = fs.readFileSync(WORKFLOW_PATH, 'utf8');
    const workflow = parseYaml(raw);

    expect(Object.keys(workflow.on ?? {}).sort()).toEqual(['schedule', 'workflow_dispatch']);
    expect(workflow.on.schedule).toEqual([{ cron: '23 7 * * 1' }]);
    expect(workflow.permissions).toEqual({ contents: 'read' });

    expect(raw).not.toContain('secrets.');
    expect(raw).not.toContain('git push');
    expect(raw).not.toContain('gh pr create');
    expect(raw).not.toContain('neobenjax/neobenjax');

    expect(raw).toContain('node --experimental-strip-types scripts/profile/render-readme.mjs');
    expect(raw).toContain('GITHUB_TOKEN: ${{ github.token }}');

    const jobs = Object.values(workflow.jobs ?? {});
    expect(jobs.length).toBeGreaterThan(0);
    for (const job of jobs) {
      if ('permissions' in job) {
        expect(job.permissions).toEqual({ contents: 'read' });
      }
    }

    const allSteps = jobs.flatMap((job) => job.steps ?? []);
    const usesSteps = allSteps.filter((step) => typeof step.uses === 'string');
    expect(usesSteps.length).toBeGreaterThan(0);
    for (const step of usesSteps) {
      expect(step.uses).toMatch(/@[0-9a-f]{40}( #.*)?$/);
    }
    const rawUsesLines = raw
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /^-?\s*uses:\s*/.test(line));
    expect(rawUsesLines.length).toBe(usesSteps.length);
    for (const line of rawUsesLines) {
      expect(line).toMatch(/@[0-9a-f]{40}( #.*)?$/);
    }

    const uploadArtifactStep = allSteps.find(
      (step) => typeof step.uses === 'string' && step.uses.startsWith('actions/upload-artifact'),
    );
    expect(uploadArtifactStep).toBeDefined();
    expect(uploadArtifactStep.with?.['retention-days']).toBe(7);
    expect(uploadArtifactStep.with?.['if-no-files-found']).toBe('error');
  });

  it('package.json defines profile:readme script', () => {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
    expect(pkg.scripts?.['profile:readme']).toBe(
      'node --experimental-strip-types scripts/profile/render-readme.mjs',
    );
  });
});
