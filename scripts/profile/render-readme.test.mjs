// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { parse as parseYaml } from 'yaml';
import {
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
  '<!-- Generated from benjaminsz.com site data by scripts/profile/render-readme.mjs. Do not edit by hand. -->';

describe('scripts/profile/render-readme', () => {
  it('us-025-ac1: matches the committed profile README snapshot from real site data', async () => {
    const inputs = await loadProfileInputs(ROOT);
    const text = renderProfileReadme(inputs);

    await expect(text).toMatchFileSnapshot('./__snapshots__/profile-readme.md');
  });

  it('us-025-ac1: renders pure inline fixtures with exact layout, section order, LF endings, single trailing newline, and determinism', () => {
    const fixture = {
      site: {
        name: 'Ada Lovelace',
        headline: 'I find the real problem first. Then I build it.',
        support: 'I turn ambiguous needs into working tools.',
        linkedin: 'https://www.linkedin.com/in/adalovelace/',
        email: 'ada@example.com',
      },
      projects: [
        {
          id: 'engine',
          name: 'Analytical Engine',
          status: 'In progress',
          why: 'Mechanical calculation needed a programmable design.',
          stack: ['Brass', 'Punch cards'],
          href: 'https://github.com/example/engine',
        },
        {
          id: 'notes',
          name: 'Note G',
          status: 'Shipped v0.1.0',
          why: 'A worked example makes the algorithm concrete.',
          stack: ['Markdown'],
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
      '- **[Analytical Engine](https://github.com/example/engine)**, In progress. Mechanical calculation needed a programmable design.',
      '  Stack: Brass, Punch cards',
      '- **Note G**, Shipped v0.1.0. A worked example makes the algorithm concrete.',
      '  Stack: Markdown',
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
      '- Email: ada@example.com',
      '',
    ].join('\n');

    expect(first).toBe(expected);
  });

  it('omits why text when whyDraft is true while still listing the project in a mixed list', () => {
    const output = renderProfileReadme({
      site: {
        name: 'Test User',
        headline: 'Headline',
        support: 'Support line.',
        linkedin: 'https://www.linkedin.com/in/test/',
        email: 'test@example.com',
      },
      projects: [
        {
          id: 'draft-proj',
          name: 'Secret Draft',
          status: 'Planning',
          why: 'UNCONFIRMED DRAFT REASON THAT MUST NOT LEAK',
          whyDraft: true,
          stack: ['TypeScript'],
          href: 'https://github.com/example/draft-proj',
        },
        {
          id: 'public-proj',
          name: 'Public Tool',
          status: 'In progress',
          why: 'Confirmed public reason.',
          whyDraft: false,
          stack: ['Node'],
        },
      ],
      articles: [],
    });

    expect(output).not.toContain('UNCONFIRMED DRAFT REASON THAT MUST NOT LEAK');
    expect(output).toContain('- **[Secret Draft](https://github.com/example/draft-proj)**, Planning.');
    expect(output).not.toContain('Planning. ');
    expect(output).toContain('  Stack: TypeScript');
    expect(output).toContain('- **Public Tool**, In progress. Confirmed public reason.');
  });

  it('selectProjects caps at 6 and keeps order; selectArticles caps at 3', () => {
    const eightProjects = Array.from({ length: 8 }, (_, idx) => ({
      id: `p-${idx + 1}`,
      name: `Project ${idx + 1}`,
      status: 'In progress',
      why: `Why ${idx + 1}`,
      stack: ['JS'],
    }));

    const selectedProjects = selectProjects(eightProjects);
    expect(selectedProjects).toHaveLength(6);
    expect(selectedProjects.map((p) => p.id)).toEqual(['p-1', 'p-2', 'p-3', 'p-4', 'p-5', 'p-6']);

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
        email: 'ben@example.com',
      },
      projects: [
        {
          id: 'xss',
          name: 'Proj [x](https://bad.test) <img> `y` \\',
          status: 'In progress',
          why: 'Line 1\nLine 2\x1f <script>alert(1)</script> [click](https://bad.test)',
          stack: ['Node`1`', '<Rust>'],
          href: 'https://github.com/neobenjax/my repo(v1)',
        },
        {
          id: 'js-url',
          name: 'JS Link',
          status: 'Planning',
          why: 'Safe text.',
          stack: ['TS'],
          href: 'javascript:alert(1)',
        },
        {
          id: 'http-url',
          name: 'HTTP Link',
          status: 'Planning',
          why: 'Safe text.',
          stack: ['TS'],
          href: 'http://example.com/insecure',
        },
        {
          id: 'data-url',
          name: 'Data Link',
          status: 'Planning',
          why: 'Safe text.',
          stack: ['TS'],
          href: 'data:text/html,<script>alert(1)</script>',
        },
        {
          id: 'proto-rel',
          name: 'Proto Rel Link',
          status: 'Planning',
          why: 'Safe text.',
          stack: ['TS'],
          href: '//evil.example.com/path',
        },
        {
          id: 'rel-url',
          name: 'Relative Link',
          status: 'Planning',
          why: 'Safe text.',
          stack: ['TS'],
          href: '/relative/path',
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

    // Control chars stripped and newlines collapsed
    expect(output).not.toMatch(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/);
    expect(output).toContain('Line one Line two');
    expect(output).toContain('Line 1 Line 2');

    // Escaped markdown/HTML/code characters
    expect(output).not.toContain('<script>');
    expect(output).not.toContain('<b>');
    expect(output).not.toContain('<img>');
    expect(output).toContain('\\<script\\>');
    expect(output).toContain('\\[Admin\\](https://evil.test)');
    expect(output).toContain('\\`code\\`');

    // Encoded ")" and space in valid https URLs
    expect(output).toContain('https://github.com/neobenjax/my%20repo%28v1%29');
    expect(output).not.toContain('https://github.com/neobenjax/my repo(v1)');
    expect(output).toContain('https://www.linkedin.com/in/benjamin%281%29%20test/');
    expect(output).toContain('https://benjaminsz.com/articles/good%20%281%29');

    // Unsafe project URLs dropped (rendered without link)
    expect(output).toContain('- **JS Link**, Planning.');
    expect(output).toContain('- **HTTP Link**, Planning.');
    expect(output).toContain('- **Data Link**, Planning.');
    expect(output).toContain('- **Proto Rel Link**, Planning.');
    expect(output).toContain('- **Relative Link**, Planning.');
    expect(output).not.toContain('javascript:');
    expect(output).not.toContain('data:text/');
    expect(output).not.toContain('http://example.com');

    // Articles with unusable URLs are skipped; good one is kept
    expect(output).not.toContain('Bad JS');
    expect(output).not.toContain('Bad HTTP');
    expect(output).not.toContain('Bad Data');
    expect(output).not.toContain('Bad ProtoRel');
    expect(output).not.toContain('Bad Relative');
    expect(output).toContain('- [Good \\[Article\\] \\<1\\> \\`ok\\` \\\\](https://benjaminsz.com/articles/good%20%281%29)');
  });

  it('rejects URLs with username or password (userinfo) in project href and article url', () => {
    const output = renderProfileReadme({
      site: {
        name: 'Test User',
        headline: 'Headline',
        support: 'Support.',
        linkedin: 'https://www.linkedin.com/in/test/',
        email: 'test@example.com',
      },
      projects: [
        {
          id: 'userinfo-url',
          name: 'Userinfo Link',
          status: 'Planning',
          why: 'Safe text.',
          stack: ['TS'],
          href: 'https://user:pass@example.com/',
        },
      ],
      articles: [
        { title: 'Bad Userinfo', url: 'https://user:pass@example.com/', source: 'linkedin' },
      ],
    });

    expect(output).toContain('- **Userinfo Link**, Planning.');
    expect(output).not.toContain('user:pass');
    expect(output).not.toContain('Bad Userinfo');
  });

  it('percent-encodes trailing backslash in query as %5C in project href and article url', () => {
    const output = renderProfileReadme({
      site: {
        name: 'Test User',
        headline: 'Headline',
        support: 'Support.',
        linkedin: 'https://www.linkedin.com/in/test/',
        email: 'test@example.com',
      },
      projects: [
        {
          id: 'backslash-proj',
          name: 'Backslash Link',
          status: 'Planning',
          why: 'Safe text.',
          stack: ['TS'],
          href: 'https://example.com/search?q=foo\\',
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
        email: 'ada@example.com',
      },
      projects: [
        {
          id: 'star-proj',
          name: 'Proj **name**',
          status: 'In progress',
          why: 'Reason_with_underscores.',
          stack: ['TS'],
          href: 'https://github.com/example/star',
        },
      ],
      articles: [],
    });

    expect(output).toContain('**Bold \\*\\*headline\\*\\* test**');
    expect(output).toContain(
      '- **[Proj \\*\\*name\\*\\*](https://github.com/example/star)**, In progress. Reason_with_underscores.',
    );
    expect(output).toContain('# Ada_Lovelace');
    expect(output).toContain('Support_line with \\*star\\*.');
  });

  it('loadProfileInputs matches loadArticleIndex on real articles and filters temp-dir drafts/unverified/dateless/duplicates', async () => {
    const realInputs = await loadProfileInputs(ROOT);
    const expectedIndex = loadArticleIndex(path.join(ROOT, 'content', 'articles'), LATEST_POSTS).map(
      (entry) => ({
        title: entry.title,
        url: entry.external ? entry.href : `https://benjaminsz.com${entry.href}`,
        source: entry.source,
      }),
    );

    expect(realInputs.articles).toEqual(expectedIndex);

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
        [
          '---',
          'title: "No Date Article"',
          '---',
          'Missing date.',
        ].join('\n'),
        'utf8',
      );

      const tempInputs = await loadProfileInputs(ROOT, { articlesDir: tmpDir });
      const titles = tempInputs.articles.map((a) => a.title);

      expect(titles).toContain('Published Article');
      expect(titles).not.toContain('Draft Article');
      expect(titles).not.toContain('Unverified Article');
      expect(titles).not.toContain('No Date Article');

      // LinkedIn card with the same url as published-article's linkedinUrl must be deduplicated
      expect(tempInputs.articles.filter((a) => a.url === duplicateLinkedinUrl)).toHaveLength(0);
      expect(tempInputs.articles).toContainEqual({
        title: 'Published Article',
        url: 'https://benjaminsz.com/articles/published-article',
        source: 'site',
      });
      // Remaining LinkedIn cards from LATEST_POSTS are still included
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

      const tempInputs = await loadProfileInputs(ROOT, { articlesDir: tmpDir });
      const titles = tempInputs.articles.map((a) => a.title);

      expect(titles).not.toContain('Bad Slug Article');
      expect(titles).not.toContain('Hidden Slug Article');
      expect(tempInputs.articles.some((a) => a.url === targetLinkedinUrl)).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('leaks no unconfirmed experience, about drafts/hobbies, unpaid, CV, extra HTML comments, em dashes, or voice issues', async () => {
    const inputs = await loadProfileInputs(ROOT);
    const text = renderProfileReadme(inputs);

    // 1. No unconfirmed experience roles from content/experience/experience.yaml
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

    // 2. No about drafts or hobby alt texts from src/data/about.ts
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

    // 2b. No SITE.role key or text leaked
    expect(inputs.site).not.toHaveProperty('role');
    expect(text).not.toContain(SITE.role);

    // 3. No "unpaid" (case-insensitive), no "CV", no extra HTML comments, no em dash
    expect(text.toLowerCase()).not.toContain('unpaid');
    expect(text).not.toMatch(/\bcv\b/i);

    const [firstLine, ...restLines] = text.split('\n');
    expect(firstLine).toBe(EXPECTED_HEADER_COMMENT);
    expect(restLines.join('\n')).not.toContain('<!--');
    expect(text).not.toContain('\u2014');

    // 4. Voice lint passes cleanly
    expect(lintVoice(text)).toEqual([]);
  });

  it('us-025-ac1: CLI supports stdout, --out, --check (0 and 1), and unknown flags (2)', () => {
    const stdout = execFileSync(
      process.execPath,
      ['--experimental-strip-types', SCRIPT_PATH],
      { cwd: ROOT, encoding: 'utf8' },
    );
    const snapshotText = fs.readFileSync(SNAPSHOT_PATH, 'utf8');
    expect(stdout).toBe(snapshotText);

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-readme-cli-'));
    try {
      const outFile = path.join(tmpDir, 'nested', 'README.md');
      const outStdout = execFileSync(
        process.execPath,
        ['--experimental-strip-types', SCRIPT_PATH, '--out', outFile],
        { cwd: ROOT, encoding: 'utf8' },
      );
      expect(outStdout).toBe('');
      expect(fs.readFileSync(outFile, 'utf8')).toBe(snapshotText);

      // --check passes with exit 0 when equal
      execFileSync(
        process.execPath,
        ['--experimental-strip-types', SCRIPT_PATH, '--check', outFile],
        { cwd: ROOT, encoding: 'utf8' },
      );

      // --check exits 1 when file differs and writes message to stderr
      fs.writeFileSync(outFile, '# Changed\n', 'utf8');
      let checkFailedStatus = null;
      let checkFailedStderr = '';
      try {
        execFileSync(
          process.execPath,
          ['--experimental-strip-types', SCRIPT_PATH, '--check', outFile],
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

      // --check exits 1 when file is missing and writes message to stderr
      const missingFile = path.join(tmpDir, 'does-not-exist.md');
      let missingStatus = null;
      let missingStderr = '';
      try {
        execFileSync(
          process.execPath,
          ['--experimental-strip-types', SCRIPT_PATH, '--check', missingFile],
          { cwd: ROOT, encoding: 'utf8' },
        );
      } catch (err) {
        missingStatus = err.status;
        missingStderr = err.stderr ?? '';
      }
      expect(missingStatus).toBe(1);
      expect(missingStderr.trim()).toBe(`profile README check failed: ${missingFile} is missing`);

      // --out with no path exits 2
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

      // --out together with --check exits 2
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

      // Unknown flag exits 2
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

  it('us-025-ac1: .github/workflows/profile-readme.yml is manual-only, read-only, secret-free, and uploads artifact', () => {
    expect(fs.existsSync(WORKFLOW_PATH)).toBe(true);
    const raw = fs.readFileSync(WORKFLOW_PATH, 'utf8');
    const workflow = parseYaml(raw);

    expect(Object.keys(workflow.on ?? {})).toEqual(['workflow_dispatch']);
    expect(workflow.permissions).toEqual({ contents: 'read' });

    expect(raw).not.toContain('secrets.');
    expect(raw).not.toContain('git push');
    expect(raw).not.toContain('gh pr create');
    expect(raw).not.toContain('neobenjax/neobenjax');

    expect(raw).toContain('node --experimental-strip-types scripts/profile/render-readme.mjs');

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
