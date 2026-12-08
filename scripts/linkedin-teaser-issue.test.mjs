// @vitest-environment node
/**
 * SIDE 54 follow-up: GitHub Actions workflow + script that opens a draft
 * GitHub issue labelled `linkedin-teaser` when a new article is merged.
 * Drafts only. Never posts to LinkedIn.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  ARTICLES_PREFIX,
  LABEL,
  API_ORIGIN,
  addedArticleSlugs,
  markerFor,
  issueTitle,
  buildIssueBody,
  generateDraft,
  ensureLabel,
  findExistingIssue,
  createApi,
  processSlugs,
  listAddedFiles,
  cli,
} from './linkedin-teaser-issue.mjs';
import { main as teaserMain } from './linkedin-teaser.mjs';

const root = path.resolve(import.meta.dirname, '..');
const FIXTURES = path.join(root, 'src/test/fixtures/teaser');
const scriptPath = path.join(root, 'scripts', 'linkedin-teaser-issue.mjs');
const workflowsDir = path.join(root, '.github', 'workflows');
const workflowPath = path.join(workflowsDir, 'linkedin-teaser-issue.yml');
const ciPath = path.join(workflowsDir, 'ci.yml');

const EM = String.fromCharCode(0x2014);
const EN = String.fromCharCode(0x2013);

function readBlock(yml, headerPattern) {
  const lines = yml.split(/\r?\n/);
  const start = lines.findIndex((line) => headerPattern.test(line));
  if (start === -1) return '';
  const baseIndent = lines[start].match(/^(\s*)/)[1].length;
  const block = [lines[start]];
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim() === '' || line.trim().startsWith('#')) {
      block.push(line);
      continue;
    }
    const indent = line.match(/^(\s*)/)[1].length;
    if (indent <= baseIndent) break;
    block.push(line);
  }
  return block.join('\n');
}

function extractRunBlocks(yml) {
  const lines = yml.split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(/^(\s*)(?:-\s*)?run:\s*(.*)$/);
    if (!m) continue;
    const runIndent = m[1].length;
    const rest = m[2].trim();
    if (/^[|>]/.test(rest)) {
      const body = [];
      for (let j = i + 1; j < lines.length; j += 1) {
        if (lines[j].trim() === '') {
          body.push('');
          continue;
        }
        const indent = lines[j].match(/^(\s*)/)[1].length;
        if (indent <= runIndent) break;
        body.push(lines[j]);
      }
      blocks.push(body.join('\n'));
    } else {
      blocks.push(rest);
    }
  }
  return blocks;
}

function extractFunctionSlice(source, fnName) {
  const re = new RegExp(`(?:export\\s+)?(?:async\\s+)?function\\s+${fnName}\\b`);
  const match = re.exec(source);
  if (!match) return null;
  const braceStart = source.indexOf('{', match.index);
  if (braceStart === -1) return null;
  let depth = 0;
  for (let i = braceStart; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return { start: match.index, end: i + 1, text: source.slice(match.index, i + 1) };
      }
    }
  }
  return null;
}

function git(cwd, args) {
  const res = spawnSync(
    'git',
    ['-c', 'user.name=Test User', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args],
    { cwd, encoding: 'utf8' },
  );
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${res.stderr}`);
  }
  return res.stdout.trim();
}

function makeInMemoryGitHub({ repo = 'o/r', labelExists = false, issues = [] } = {}) {
  const state = {
    labelExists,
    labels: labelExists ? [LABEL] : [],
    issues: issues.map((item) => ({ ...item })),
    nextNumber: issues.reduce((max, item) => Math.max(max, item.number ?? 0), 0) + 1,
    requests: [],
  };

  async function fetchImpl(url, init = {}) {
    const method = (init.method ?? 'GET').toUpperCase();
    const rawBody = typeof init.body === 'string' ? init.body : undefined;
    state.requests.push({ url: String(url), method, headers: init.headers ?? {}, body: rawBody });

    const parsed = new URL(String(url));
    const prefix = `/repos/${repo}`;
    const rel = parsed.pathname.slice(prefix.length);

    if (method === 'GET' && rel === `/labels/${LABEL}`) {
      if (state.labelExists) {
        return { status: 200, ok: true, json: async () => ({ name: LABEL }) };
      }
      return { status: 404, ok: false, json: async () => ({ message: 'Not Found' }) };
    }

    if (method === 'POST' && rel === '/labels') {
      const payload = JSON.parse(rawBody ?? '{}');
      state.labelExists = true;
      state.labels.push(payload.name);
      return { status: 201, ok: true, json: async () => payload };
    }

    if (method === 'GET' && rel === '/issues') {
      const perPage = Number(parsed.searchParams.get('per_page') ?? 100);
      const page = Number(parsed.searchParams.get('page') ?? 1);
      const start = (page - 1) * perPage;
      const slice = state.issues.slice(start, start + perPage);
      return { status: 200, ok: true, json: async () => slice };
    }

    if (method === 'POST' && rel === '/issues') {
      const payload = JSON.parse(rawBody ?? '{}');
      const created = {
        number: state.nextNumber,
        state: 'open',
        title: payload.title,
        body: payload.body,
        labels: payload.labels ?? [],
      };
      state.nextNumber += 1;
      state.issues.push(created);
      return { status: 201, ok: true, json: async () => created };
    }

    return { status: 404, ok: false, json: async () => ({ message: 'Not Found' }) };
  }

  return { state, fetchImpl };
}

describe('constants and helpers', () => {
  it('exports expected constants, markerFor and issueTitle', () => {
    expect(ARTICLES_PREFIX).toBe('content/articles/');
    expect(LABEL).toBe('linkedin-teaser');
    expect(API_ORIGIN).toBe('https://api.github.com');
    expect(markerFor('my-article')).toBe('<!-- linkedin-teaser:slug=my-article -->');
    expect(issueTitle('my-article')).toBe('LinkedIn teaser draft: my-article');
  });
});

describe('addedArticleSlugs', () => {
  it('picks only A lines for direct .md files, ignores M/D/R/README/nested/non-md/unsafe slugs, and returns sorted unique slugs', () => {
    const diffOutput = [
      'A\tcontent/articles/zebra-post.md',
      'A\tcontent/articles/alpha_01.md',
      'A\tcontent/articles/alpha_01.md',
      'M\tcontent/articles/modified-post.md',
      'D\tcontent/articles/deleted-post.md',
      'R100\tcontent/articles/old-name.md\tcontent/articles/new-name.md',
      'R087\tcontent/articles/old2.md\tcontent/articles/new2.md',
      'A\tcontent/articles/README.md',
      'A\tcontent/articles/nested/sub-post.md',
      'A\tcontent/articles/diagram.png',
      'A\tcontent/articles/..%2Fx.md',
      'A\tcontent/articles/has space.md',
      'A\tcontent/articles/.hidden.md',
      'A\tcontent/posts/other-dir.md',
      '',
    ].join('\n');

    expect(addedArticleSlugs(diffOutput)).toEqual(['alpha_01', 'zebra-post']);
    expect(addedArticleSlugs('')).toEqual([]);
  });
});

describe('buildIssueBody', () => {
  it('puts the marker on the first line, includes URL and draft-only note, keeps draft verbatim in a safe fence with no em or en dashes', () => {
    const slug = '2026-12-10-with-summary';
    const draft = [
      'Fixture article with a summary',
      '',
      'Mentions @octocat and #123 stay inside the code fence.',
      '```js',
      'const x = 1;',
      '```',
      '````md',
      'nested four backticks',
      '````',
      '',
      `Read the full article on my site: https://benjaminsz.com/articles/${slug}`,
      '',
    ].join('\n');

    const body = buildIssueBody({ slug, draft });
    const lines = body.split('\n');

    expect(lines[0]).toBe(markerFor(slug));
    expect(body).toContain(`https://benjaminsz.com/articles/${slug}`);
    expect(body).toMatch(/draft only/i);
    expect(body).toMatch(/nothing.*posted/i);
    expect(body).not.toContain(EM);
    expect(body).not.toContain(EN);

    // Fence must be at least 5 backticks because draft contains a 4-backtick run.
    const fenceMatch = body.match(/^(`{5,})\n([\s\S]*?)\n\1$/m);
    expect(fenceMatch).not.toBeNull();
    const fencedContent = fenceMatch[2];
    expect(fencedContent).toBe(draft.replace(/\n$/, ''));

    // @mention and #123 must only appear inside the fenced block, never outside it.
    const outsideFence = body.replace(fenceMatch[0], '');
    expect(outsideFence).not.toContain('@octocat');
    expect(outsideFence).not.toContain('#123');
  });
});

describe('generateDraft', () => {
  it('returns ok with exact teaser text for a published fixture and not ok with reason for a refused fixture', () => {
    const slug = '2026-12-10-with-summary';
    let expectedStdout = '';
    const exitCode = teaserMain([slug], {
      stdout: (s) => {
        expectedStdout += s;
      },
      stderr: () => {},
      articlesDir: FIXTURES,
    });
    expect(exitCode).toBe(0);

    const good = generateDraft(slug, { articlesDir: FIXTURES });
    expect(good).toEqual({ ok: true, draft: expectedStdout });

    const refusedDraft = generateDraft('2026-12-13-draft', { articlesDir: FIXTURES });
    expect(refusedDraft.ok).toBe(false);
    expect(refusedDraft.reason).toMatch(/not published/i);

    const refusedUnverified = generateDraft('2026-12-14-unverified', { articlesDir: FIXTURES });
    expect(refusedUnverified.ok).toBe(false);
    expect(refusedUnverified.reason).toMatch(/not published/i);
  });
});

describe('createApi', () => {
  const fakeToken = 'test-fake-token-99999';

  it('rejects bad repo names and paths outside /repos/<repo>/, sends required headers, and never leaks the token in errors', async () => {
    for (const badRepo of ['', 'noslash', 'a/b/c', '../evil/repo', 'o/r?x=1', 'o/r#top', 'bad repo/name']) {
      expect(() => createApi({ token: fakeToken, repo: badRepo, fetchImpl: async () => ({}) }), badRepo).toThrow();
    }

    const calls = [];
    const okFetch = async (url, init) => {
      calls.push({ url: String(url), init });
      return { status: 200, ok: true, json: async () => ({ ok: true }) };
    };

    const api = createApi({ token: fakeToken, repo: 'o/r', fetchImpl: okFetch });

    for (const badPath of ['/repos/other/r/issues', '/user', 'https://evil.example/repos/o/r/issues', 'repos/o/r/issues']) {
      await expect(api.get(badPath)).rejects.toThrow();
      await expect(api.post(badPath, {})).rejects.toThrow();
    }
    expect(calls).toHaveLength(0);

    const getRes = await api.get('/repos/o/r/issues');
    expect(getRes).toEqual({ status: 200, json: { ok: true } });

    const postRes = await api.post('/repos/o/r/issues', { title: 't' });
    expect(postRes).toEqual({ status: 200, json: { ok: true } });

    expect(calls).toHaveLength(2);
    expect(calls[0].url).toBe(`${API_ORIGIN}/repos/o/r/issues`);
    expect(calls[0].init.method).toBe('GET');
    expect(calls[0].init.headers.Authorization).toBe(`Bearer ${fakeToken}`);
    expect(calls[0].init.headers.Accept).toBe('application/vnd.github+json');
    expect(calls[0].init.headers['X-GitHub-Api-Version']).toBe('2022-11-28');
    expect(calls[0].init.headers['User-Agent']).toBeTruthy();

    expect(calls[1].url).toBe(`${API_ORIGIN}/repos/o/r/issues`);
    expect(calls[1].init.method).toBe('POST');
    expect(calls[1].init.headers['Content-Type']).toBe('application/json');

    const failingApi = createApi({
      token: fakeToken,
      repo: 'o/r',
      fetchImpl: async () => {
        throw new Error(`network failure for Bearer ${fakeToken}`);
      },
    });

    await expect(failingApi.get('/repos/o/r/issues')).rejects.toThrow();
    try {
      await failingApi.get('/repos/o/r/issues');
    } catch (err) {
      expect(String(err.message)).not.toContain(fakeToken);
    }

    try {
      await failingApi.post('/repos/o/r/issues', { title: 'x' });
    } catch (err) {
      expect(String(err.message)).not.toContain(fakeToken);
    }
  });
});

describe('ensureLabel', () => {
  it('skips POST on 200, creates the label on 404, and throws on 500', async () => {
    const posts200 = [];
    await ensureLabel({
      repo: 'o/r',
      get: async () => ({ status: 200, json: { name: LABEL } }),
      post: async (p, body) => {
        posts200.push({ p, body });
        return { status: 201, json: body };
      },
    });
    expect(posts200).toHaveLength(0);

    const posts404 = [];
    await ensureLabel({
      repo: 'o/r',
      get: async () => ({ status: 404, json: { message: 'Not Found' } }),
      post: async (p, body) => {
        posts404.push({ p, body });
        return { status: 201, json: body };
      },
    });
    expect(posts404).toHaveLength(1);
    expect(posts404[0].p).toBe('/repos/o/r/labels');
    expect(posts404[0].body).toMatchObject({
      name: LABEL,
      color: 'FBCA04',
    });
    expect(posts404[0].body.description).toMatch(/draft only/i);

    await expect(
      ensureLabel({
        repo: 'o/r',
        get: async () => ({ status: 500, json: { message: 'Server Error' } }),
        post: async () => ({ status: 201, json: {} }),
      }),
    ).rejects.toThrow();
  });

  it('includes GitHub message on GET 403 and throws with message when POST /labels returns non-2xx', async () => {
    await expect(
      ensureLabel({
        repo: 'o/r',
        get: async () => ({ status: 403, json: { message: 'Resource not accessible by integration' } }),
        post: async () => ({ status: 201, json: {} }),
      }),
    ).rejects.toThrow(/403[\s\S]*Resource not accessible by integration/);

    await expect(
      ensureLabel({
        repo: 'o/r',
        get: async () => ({ status: 404, json: { message: 'Not Found' } }),
        post: async () => ({ status: 422, json: { message: 'Validation Failed' } }),
      }),
    ).rejects.toThrow(/422[\s\S]*Validation Failed/);
  });
});

describe('findExistingIssue', () => {
  it('finds a marker on page 2, ignores PRs, counts closed issues, and returns null when absent', async () => {
    const slug = 'target-slug';
    const marker = markerFor(slug);

    const page1 = Array.from({ length: 100 }, (_, i) => ({
      number: i + 1,
      state: 'open',
      body: i === 5 ? `${marker}\nthis is a PR` : `unrelated issue ${i + 1}`,
      ...(i === 5 ? { pull_request: { url: 'https://api.github.com/repos/o/r/pulls/6' } } : {}),
    }));
    const page2 = [
      { number: 101, state: 'closed', body: `${marker}\nclosed issue counts` },
    ];

    const seenPaths = [];
    const api = {
      repo: 'o/r',
      get: async (p) => {
        seenPaths.push(p);
        if (/[?&]page=1$/.test(p)) return { status: 200, json: page1 };
        if (/[?&]page=2$/.test(p)) return { status: 200, json: page2 };
        return { status: 200, json: [] };
      },
    };

    const found = await findExistingIssue(api, slug);
    expect(found).toMatchObject({ number: 101, state: 'closed' });
    expect(seenPaths.length).toBe(2);
    expect(seenPaths[0]).toContain(`labels=${LABEL}`);
    expect(seenPaths[0]).toContain('state=all');
    expect(seenPaths[0]).toContain('per_page=100');

    const beforeMissing = seenPaths.length;
    const missing = await findExistingIssue(api, 'missing-slug');
    expect(missing).toBeNull();
    expect(seenPaths.length - beforeMissing).toBe(2);
  });

  it('includes GitHub message when listing issues returns 403', async () => {
    const api = {
      repo: 'o/r',
      get: async () => ({ status: 403, json: { message: 'rate limit exceeded' } }),
    };

    await expect(findExistingIssue(api, 'any-slug')).rejects.toThrow(/403[\s\S]*rate limit exceeded/);
  });

  it('throws an error mentioning the page limit when all 20 pages are full without a match', async () => {
    let pagesFetched = 0;
    const fullPage = Array.from({ length: 100 }, (_, i) => ({
      number: i + 1,
      state: 'open',
      body: `unrelated issue ${i + 1}`,
    }));
    const api = {
      repo: 'o/r',
      get: async () => {
        pagesFetched += 1;
        return { status: 200, json: fullPage };
      },
    };

    await expect(findExistingIssue(api, 'missing-slug')).rejects.toThrow(/page limit/i);
    expect(pagesFetched).toBe(20);
  });
});

describe('processSlugs', () => {
  it('creates once, deduplicates on second run, skips refused articles, makes zero calls on dryRun, and never leaks token or leaves GitHub API', async () => {
    const fakeToken = 'test-fake-token-process-12345';
    const gh = makeInMemoryGitHub({ repo: 'o/r', labelExists: false });
    const api = createApi({ token: fakeToken, repo: 'o/r', fetchImpl: gh.fetchImpl });

    const dryLogs = [];
    const dryRes = await processSlugs({
      slugs: ['2026-12-10-with-summary', '2026-12-13-draft'],
      api,
      articlesDir: FIXTURES,
      dryRun: true,
      log: (line) => dryLogs.push(line),
    });
    expect(gh.state.requests).toHaveLength(0);
    expect(dryLogs.join('\n')).toContain(issueTitle('2026-12-10-with-summary'));
    expect(dryLogs.join('\n')).toContain(markerFor('2026-12-10-with-summary'));
    expect(dryRes.skipped.map((s) => s.slug)).toEqual(['2026-12-13-draft']);

    const firstLogs = [];
    const first = await processSlugs({
      slugs: ['2026-12-10-with-summary', '2026-12-13-draft'],
      api,
      articlesDir: FIXTURES,
      dryRun: false,
      log: (line) => firstLogs.push(line),
    });
    expect(first.created).toEqual(['2026-12-10-with-summary']);
    expect(first.existing).toEqual([]);
    expect(first.skipped).toHaveLength(1);
    expect(first.skipped[0].slug).toBe('2026-12-13-draft');
    expect(gh.state.labels).toContain(LABEL);
    expect(gh.state.issues).toHaveLength(1);
    expect(gh.state.issues[0].title).toBe(issueTitle('2026-12-10-with-summary'));
    expect(gh.state.issues[0].labels).toEqual([LABEL]);
    expect(gh.state.issues[0].body).toContain(markerFor('2026-12-10-with-summary'));

    const secondLogs = [];
    const second = await processSlugs({
      slugs: ['2026-12-10-with-summary'],
      api,
      articlesDir: FIXTURES,
      dryRun: false,
      log: (line) => secondLogs.push(line),
    });
    expect(second.created).toEqual([]);
    expect(second.existing).toEqual(['2026-12-10-with-summary']);
    expect(second.skipped).toEqual([]);
    expect(gh.state.issues).toHaveLength(1);

    for (const req of gh.state.requests) {
      expect(['GET', 'POST']).toContain(req.method);
      expect(req.url.startsWith(`${API_ORIGIN}/repos/o/r/`)).toBe(true);
      expect(req.url).not.toContain(fakeToken);
      expect(req.body ?? '').not.toContain(fakeToken);
    }
  });

  it('creates the label and only fetches the label once across two slugs', async () => {
    const fakeToken = 'test-fake-token-label-cache-11111';
    const gh = makeInMemoryGitHub({ repo: 'o/r', labelExists: false });
    const api = createApi({ token: fakeToken, repo: 'o/r', fetchImpl: gh.fetchImpl });

    const res = await processSlugs({
      slugs: ['2026-12-10-with-summary', '2026-12-11-description-only'],
      api,
      articlesDir: FIXTURES,
      dryRun: false,
    });

    expect(res.created).toEqual(['2026-12-10-with-summary', '2026-12-11-description-only']);
    expect(gh.state.labels).toContain(LABEL);
    expect(gh.state.issues).toHaveLength(2);

    const labelGets = gh.state.requests.filter(
      (req) => req.method === 'GET' && req.url === `${API_ORIGIN}/repos/o/r/labels/${LABEL}`,
    );
    const labelPosts = gh.state.requests.filter(
      (req) => req.method === 'POST' && req.url === `${API_ORIGIN}/repos/o/r/labels`,
    );
    expect(labelGets).toHaveLength(1);
    expect(labelPosts).toHaveLength(1);
  });

  it('continues creating remaining slugs when the first POST /issues fails with 422, then rejects with slug, status, and GitHub message', async () => {
    const fakeToken = 'test-fake-token-partial-fail-22222';
    const gh = makeInMemoryGitHub({ repo: 'o/r', labelExists: false });
    let issuePostCount = 0;

    const wrappedFetch = async (url, init = {}) => {
      const method = (init.method ?? 'GET').toUpperCase();
      if (method === 'POST' && String(url) === `${API_ORIGIN}/repos/o/r/issues`) {
        issuePostCount += 1;
        if (issuePostCount === 1) {
          return {
            status: 422,
            ok: false,
            json: async () => ({ message: 'Validation Failed' }),
          };
        }
      }
      return gh.fetchImpl(url, init);
    };

    const api = createApi({ token: fakeToken, repo: 'o/r', fetchImpl: wrappedFetch });

    let caught = null;
    try {
      await processSlugs({
        slugs: ['2026-12-10-with-summary', '2026-12-11-description-only'],
        api,
        articlesDir: FIXTURES,
        dryRun: false,
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(Error);
    expect(caught.message).toContain('2026-12-10-with-summary');
    expect(caught.message).toContain('422');
    expect(caught.message).toContain('Validation Failed');

    expect(gh.state.issues).toHaveLength(1);
    expect(gh.state.issues[0].title).toBe(issueTitle('2026-12-11-description-only'));
    expect(gh.state.issues[0].body).toContain(markerFor('2026-12-11-description-only'));
  });
});

describe('listAddedFiles and cli with a real temporary git repo', () => {
  it('detects newly added articles, handles dry-run without token, reports no new articles when unchanged, falls back on zero sha, and rejects invalid sha', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-issue-git-'));
    try {
      git(tmp, ['init']);
      fs.writeFileSync(path.join(tmp, 'README.md'), '# test repo\n', 'utf8');
      git(tmp, ['add', 'README.md']);
      git(tmp, ['commit', '-m', 'initial']);
      const firstSha = git(tmp, ['rev-parse', 'HEAD']);

      const articlesDir = path.join(tmp, 'content', 'articles');
      fs.mkdirSync(articlesDir, { recursive: true });
      const fixtureSrc = path.join(FIXTURES, '2026-12-10-with-summary.md');
      fs.copyFileSync(fixtureSrc, path.join(articlesDir, '2026-12-10-with-summary.md'));
      git(tmp, ['add', 'content/articles/2026-12-10-with-summary.md']);
      git(tmp, ['commit', '-m', 'add article']);
      const secondSha = git(tmp, ['rev-parse', 'HEAD']);

      const diffText = listAddedFiles({ before: firstSha, sha: secondSha, cwd: tmp });
      expect(addedArticleSlugs(diffText)).toEqual(['2026-12-10-with-summary']);

      const zeroDiffText = listAddedFiles({ before: '0'.repeat(40), sha: secondSha, cwd: tmp });
      expect(addedArticleSlugs(zeroDiffText)).toEqual(['2026-12-10-with-summary']);

      expect(() => listAddedFiles({ before: 'not-a-sha', sha: secondSha, cwd: tmp })).toThrow();
      expect(() => listAddedFiles({ before: firstSha, sha: 'HEAD', cwd: tmp })).toThrow();

      let out1 = '';
      let err1 = '';
      const code1 = await cli(
        ['--dry-run'],
        {
          BEFORE_SHA: firstSha,
          AFTER_SHA: secondSha,
          GITHUB_REPOSITORY: 'o/r',
        },
        {
          cwd: tmp,
          articlesDir,
          stdout: (s) => {
            out1 += s;
          },
          stderr: (s) => {
            err1 += s;
          },
        },
      );
      expect(code1).toBe(0);
      expect(err1).toBe('');
      expect(out1).toContain(issueTitle('2026-12-10-with-summary'));

      let out2 = '';
      const code2 = await cli(
        ['--dry-run'],
        {
          BEFORE_SHA: secondSha,
          AFTER_SHA: secondSha,
          GITHUB_REPOSITORY: 'o/r',
        },
        {
          cwd: tmp,
          articlesDir,
          stdout: (s) => {
            out2 += s;
          },
          stderr: () => {},
        },
      );
      expect(code2).toBe(0);
      expect(out2).toMatch(/no new articles/i);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('creates an issue in real (non dry-run) cli mode and redacts token in stderr on 403 failure', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teaser-issue-cli-real-'));
    try {
      git(tmp, ['init']);
      fs.writeFileSync(path.join(tmp, 'README.md'), '# test repo\n', 'utf8');
      git(tmp, ['add', 'README.md']);
      git(tmp, ['commit', '-m', 'initial']);
      const firstSha = git(tmp, ['rev-parse', 'HEAD']);

      const articlesDir = path.join(tmp, 'content', 'articles');
      fs.mkdirSync(articlesDir, { recursive: true });
      const fixtureSrc = path.join(FIXTURES, '2026-12-10-with-summary.md');
      fs.copyFileSync(fixtureSrc, path.join(articlesDir, '2026-12-10-with-summary.md'));
      git(tmp, ['add', 'content/articles/2026-12-10-with-summary.md']);
      git(tmp, ['commit', '-m', 'add article']);
      const secondSha = git(tmp, ['rev-parse', 'HEAD']);

      const fakeToken = 'test-fake-token-cli-real-77777';
      const gh = makeInMemoryGitHub({ repo: 'o/r', labelExists: false });

      let outOk = '';
      let errOk = '';
      const codeOk = await cli(
        [],
        {
          BEFORE_SHA: firstSha,
          AFTER_SHA: secondSha,
          GITHUB_REPOSITORY: 'o/r',
          GITHUB_TOKEN: fakeToken,
        },
        {
          cwd: tmp,
          articlesDir,
          fetchImpl: gh.fetchImpl,
          stdout: (s) => {
            outOk += s;
          },
          stderr: (s) => {
            errOk += s;
          },
        },
      );

      expect(codeOk).toBe(0);
      expect(errOk).toBe('');
      expect(outOk).not.toContain(fakeToken);
      expect(gh.state.labels).toContain(LABEL);
      expect(gh.state.issues).toHaveLength(1);
      expect(gh.state.issues[0].title).toBe(issueTitle('2026-12-10-with-summary'));
      expect(gh.state.issues[0].body).toContain(markerFor('2026-12-10-with-summary'));

      let outFail = '';
      let errFail = '';
      const failingFetch = async () => ({
        status: 403,
        ok: false,
        json: async () => ({ message: `Forbidden for token ${fakeToken}` }),
      });

      const codeFail = await cli(
        [],
        {
          BEFORE_SHA: firstSha,
          AFTER_SHA: secondSha,
          GITHUB_REPOSITORY: 'o/r',
          GITHUB_TOKEN: fakeToken,
        },
        {
          cwd: tmp,
          articlesDir,
          fetchImpl: failingFetch,
          stdout: (s) => {
            outFail += s;
          },
          stderr: (s) => {
            errFail += s;
          },
        },
      );

      expect(codeFail).toBe(1);
      expect(outFail).toBe('');
      expect(errFail).not.toContain(fakeToken);
      expect(errFail).toContain('403');
      expect(errFail).toContain('Forbidden for token');
      expect(errFail).toContain('[REDACTED]');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('.github/workflows/linkedin-teaser-issue.yml hygiene', () => {
  it('enforces triggers, minimal permissions, pinned SHAs matching ci.yml, concurrency, timeout, safe env passing, and no posting/LinkedIn refs', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const ci = fs.readFileSync(ciPath, 'utf8');

    // Top comment explains drafts only, never posts, built-in token
    const topComments = yml
      .split(/\r?\n/)
      .filter((line, idx) => idx < 10 && line.trim().startsWith('#'))
      .join(' ');
    expect(topComments).toMatch(/draft/i);
    expect(topComments).toMatch(/never post/i);

    expect(yml).toMatch(/^name:\s*LinkedIn teaser issue\s*$/m);

    // Trigger: push only, branches [version2, main], paths ['content/articles/**']
    const onBlock = readBlock(yml, /^on:\s*$/);
    expect(onBlock).toBeTruthy();
    expect(onBlock).toMatch(/^\s+push:\s*$/m);
    expect(onBlock).toMatch(/branches:\s*\[[^\]]*\bversion2\b[^\]]*\bmain\b[^\]]*\]/);
    expect(onBlock).toMatch(/content\/articles\/\*\*/);
    for (const forbiddenTrigger of ['pull_request', 'pull_request_target', 'workflow_run', 'schedule', 'workflow_dispatch']) {
      expect(onBlock, forbiddenTrigger).not.toMatch(new RegExp(`\\b${forbiddenTrigger}\\b`));
    }

    // Top-level permissions: exactly contents: read and issues: write
    const permBlock = readBlock(yml, /^permissions:\s*$/);
    expect(permBlock).toBeTruthy();
    const permEntries = permBlock
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .sort();
    expect(permEntries).toEqual(['contents: read', 'issues: write']);

    // Concurrency
    const concBlock = readBlock(yml, /^concurrency:\s*$/);
    expect(concBlock).toMatch(/group:\s*linkedin-teaser-issue\s*$/m);
    expect(concBlock).toMatch(/cancel-in-progress:\s*false\s*$/m);

    // Job teaser-issue, ubuntu-latest, timeout-minutes: 10
    expect(yml).toMatch(/^  teaser-issue:\s*$/m);
    expect(yml).toMatch(/^\s+runs-on:\s*ubuntu-latest\s*$/m);
    expect(yml).toMatch(/^\s+timeout-minutes:\s*10\s*$/m);

    // Pinned SHAs matching ci.yml
    const uses = [...yml.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)(.*)$/gm)];
    expect(uses.length).toBeGreaterThanOrEqual(3);
    const ciUses = new Map(
      [...ci.matchAll(/^\s*(?:-\s*)?uses:\s*([^@\s]+)@([0-9a-f]{40})/gm)].map(([, action, sha]) => [action, sha]),
    );
    const seenActions = new Set();
    for (const [, ref, rest] of uses) {
      expect(ref, ref).toMatch(/@[0-9a-f]{40}$/);
      expect(rest, ref).toMatch(/#\s*v\d/);
      const [action, sha] = ref.split('@');
      seenActions.add(action);
      if (ciUses.has(action)) {
        expect(sha, `${action} SHA must match ci.yml`).toBe(ciUses.get(action));
      }
    }
    expect(seenActions.has('actions/checkout')).toBe(true);
    expect(seenActions.has('pnpm/action-setup')).toBe(true);
    expect(seenActions.has('actions/setup-node')).toBe(true);

    // Checkout options
    const checkoutBlock = readBlock(yml, /^\s*-\s*uses:\s*actions\/checkout@/);
    expect(checkoutBlock).toMatch(/fetch-depth:\s*0\b/);
    expect(checkoutBlock).toMatch(/persist-credentials:\s*false\b/);

    // Node 22, pnpm 10.34.6, frozen-lockfile --ignore-scripts
    expect(yml).toMatch(/10\.34\.6/);
    expect(yml).toMatch(/['"]?22['"]?/);
    expect(yml).toMatch(/pnpm install --frozen-lockfile --ignore-scripts/);

    // Script step and env vars
    expect(yml).toMatch(/node scripts\/linkedin-teaser-issue\.mjs/);
    expect(yml).toMatch(/BEFORE_SHA:\s*\$\{\{\s*github\.event\.before\s*\}\}/);
    expect(yml).toMatch(/AFTER_SHA:\s*\$\{\{\s*github\.sha\s*\}\}/);
    expect(yml).toMatch(/GITHUB_TOKEN:\s*\$\{\{\s*secrets\.GITHUB_TOKEN\s*\}\}/);
    expect(yml).toMatch(/GITHUB_REPOSITORY:\s*\$\{\{\s*github\.repository\s*\}\}/);

    // No ${{ inside any run: block
    for (const runBody of extractRunBlocks(yml)) {
      expect(runBody).not.toMatch(/\$\{\{/);
    }

    // Only GITHUB_TOKEN secret
    const secrets = [...yml.matchAll(/\bsecrets\.([A-Za-z0-9_]+)/g)].map((m) => m[1]);
    expect(secrets.length).toBeGreaterThan(0);
    for (const s of secrets) {
      expect(s).toBe('GITHUB_TOKEN');
    }

    // No curl, wget, linkedin.com, api.linkedin
    for (const forbidden of [/\bcurl\b/i, /\bwget\b/i, /linkedin\.com/i, /api\.linkedin/i]) {
      expect(yml, String(forbidden)).not.toMatch(forbidden);
    }
  });
});

describe('source guard (scripts/linkedin-teaser-issue.mjs)', () => {
  it('uses child_process only for spawnSync of git, has no LinkedIn API strings, and calls fetch only inside createApi', () => {
    const src = fs.readFileSync(scriptPath, 'utf8');

    const cpImports = [...src.matchAll(/^import\s+([^;]+?)\s+from\s+['"](?:node:)?child_process['"]/gm)];
    for (const [, clause] of cpImports) {
      const names = clause
        .replace(/[{}]/g, '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      expect(names).toEqual(['spawnSync']);
    }

    for (const forbidden of [
      /\b(?:exec|execSync|execFile|execFileSync|fork)\s*\(/,
      /\bshell\s*:\s*true\b/,
      /linkedin\.com\//i,
      /\/ugcPosts/i,
      /\/rest\/posts/i,
    ]) {
      expect(src, String(forbidden)).not.toMatch(forbidden);
    }

    // Every direct spawnSync call must target 'git'
    for (const match of src.matchAll(/\bspawnSync\s*\(\s*([^,\s)]+)/g)) {
      expect(match[1]).toMatch(/^['"]git['"]$/);
    }

    // Only createApi may reference fetch
    const createApiSlice = extractFunctionSlice(src, 'createApi');
    expect(createApiSlice).not.toBeNull();
    const outsideCreateApi = src.slice(0, createApiSlice.start) + src.slice(createApiSlice.end);
    expect(outsideCreateApi).not.toMatch(/\bfetch\s*\(/);
    expect(outsideCreateApi).not.toMatch(/\bglobalThis\.fetch\b/);
  });
});
