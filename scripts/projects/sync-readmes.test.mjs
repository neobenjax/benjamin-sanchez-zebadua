// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseProjectRepos, parseArgs, syncProject, cli } from './sync-readmes.mjs';

const root = path.resolve(import.meta.dirname, '../..');

describe('sync-readmes', () => {
  it('parseProjectRepos extracts the 5 GitHub repos from src/data/projects.ts and skips mindbubble', () => {
    const source = fs.readFileSync(path.join(root, 'src/data/projects.ts'), 'utf8');
    const repos = parseProjectRepos(source);

    expect(repos).toEqual([
      { slug: 'candata-mcp', owner: 'neobenjax', repo: 'Canadian-Open-Data-Agentic-Platform' },
      { slug: 'eval-tools-for-agents', owner: 'neobenjax', repo: 'eval-tools-for-agents' },
      { slug: 'companion', owner: 'neobenjax', repo: 'companion' },
      { slug: 'nudgenode', owner: 'neobenjax', repo: 'nudgenode' },
      { slug: 'skills', owner: 'neobenjax', repo: 'skills' },
    ]);
    expect(repos.find((r) => r.slug === 'mindbubble')).toBeUndefined();
  });

  it('syncProject requests repo, commit, and raw readme URLs without Authorization when token is unset', async () => {
    const calls = [];
    const fetchImpl = vi.fn(async (url, init) => {
      calls.push({ url, headers: init?.headers ?? {} });
      if (url === 'https://api.github.com/repos/neobenjax/companion') {
        return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
      }
      if (url === 'https://api.github.com/repos/neobenjax/companion/commits/main') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ sha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2' }),
        };
      }
      if (url === 'https://api.github.com/repos/neobenjax/companion/readme') {
        return { ok: true, status: 200, text: async () => '# Companion\n\nHello.\n' };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const fakeRoot = path.join(os.tmpdir(), 'sync-unit-no-token');
    const readFile = vi.fn(async () => {
      const err = new Error('ENOENT');
      err.code = 'ENOENT';
      throw err;
    });
    const fileExists = vi.fn(async () => false);
    const written = new Map();
    const writeFile = vi.fn(async (filePath, content) => {
      written.set(filePath, content);
    });
    const now = () => new Date('2026-12-05T12:00:00.000Z');

    const result = await syncProject(
      { slug: 'companion', owner: 'neobenjax', repo: 'companion' },
      { fetchImpl, readFile, writeFile, fileExists, rootDir: fakeRoot, now, token: '' },
    );

    expect(result.ok).toBe(true);
    expect(calls.map((c) => c.url)).toEqual([
      'https://api.github.com/repos/neobenjax/companion',
      'https://api.github.com/repos/neobenjax/companion/commits/main',
      'https://api.github.com/repos/neobenjax/companion/readme',
    ]);
    for (const call of calls) {
      expect(call.headers).not.toHaveProperty('Authorization');
    }
    expect(calls[2].headers.Accept).toBe('application/vnd.github.raw');

    const readmeEntry = [...written.entries()].find(([p]) => p.endsWith(path.join('content', 'projects', 'companion', 'README.md')));
    const metaEntry = [...written.entries()].find(([p]) => p.endsWith(path.join('content', 'projects', 'companion', 'meta.json')));
    expect(readmeEntry?.[1]).toBe('# Companion\n\nHello.\n');
    expect(JSON.parse(metaEntry?.[1] ?? '{}')).toEqual({
      repo: 'neobenjax/companion',
      branch: 'main',
      sha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      fetchedAt: '2026-12-05T12:00:00.000Z',
    });
  });

  it('syncProject sends Authorization Bearer header only when token is set', async () => {
    const seenHeaders = [];
    const fetchImpl = vi.fn(async (url, init) => {
      seenHeaders.push(init?.headers ?? {});
      if (url.endsWith('/commits/dev')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ sha: '0123456789abcdef0123456789abcdef01234567' }),
        };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200, text: async () => '# Demo\n' };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'dev' }) };
    });
    const fakeRoot = path.join(os.tmpdir(), 'sync-unit-with-token');
    const readFile = vi.fn(async () => {
      const err = new Error('ENOENT');
      err.code = 'ENOENT';
      throw err;
    });
    const fileExists = vi.fn(async () => false);
    const writeFile = vi.fn(async () => {});

    const result = await syncProject(
      { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
      { fetchImpl, readFile, writeFile, fileExists, rootDir: fakeRoot, now: () => new Date('2026-12-05T12:00:00.000Z'), token: 'test-token-value' },
    );

    expect(result.ok).toBe(true);
    expect(seenHeaders).toHaveLength(3);
    for (const headers of seenHeaders) {
      expect(headers.Authorization).toBe('Bearer test-token-value');
    }
  });

  it('syncProject returns ok:false and keeps existing files untouched when fetch fails', async () => {
    const fetchImpl = vi.fn(async (url) => {
      if (url.endsWith('/readme')) {
        return { ok: false, status: 503, text: async () => 'Service Unavailable' };
      }
      if (url.includes('/commits/')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ sha: '0123456789abcdef0123456789abcdef01234567' }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
    });
    const writeFile = vi.fn(async () => {});
    const warn = vi.fn();

    const result = await syncProject(
      { slug: 'companion', owner: 'neobenjax', repo: 'companion' },
      { fetchImpl, writeFile, now: () => new Date('2026-12-05T12:00:00.000Z'), warn },
    );

    expect(result.ok).toBe(false);
    expect(writeFile).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('passes an AbortSignal on every fetch call', async () => {
    const signals = [];
    const fetchImpl = vi.fn(async (url, init) => {
      signals.push(init?.signal);
      if (url.endsWith('/commits/main')) {
        return { ok: true, status: 200, json: async () => ({ sha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2' }) };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200, text: async () => '# Demo\n' };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
    });
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-signal-'));
    try {
      const result = await syncProject(
        { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
        { fetchImpl, rootDir: tmpDir, now: () => new Date('2026-12-09T09:17:00.000Z') },
      );
      expect(result.ok).toBe(true);
      expect(signals).toHaveLength(3);
      for (const sig of signals) {
        expect(sig).toBeInstanceOf(AbortSignal);
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('us-022-ac1: writes README.md and meta.json when README changed or files missing, skips unchanged repo, and writes summary without README text', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-ac1-'));
    try {
      const srcDir = path.join(tmpDir, 'src', 'data');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'projects.ts'),
        `export const TOP_PROJECTS = [
          { id: 'alpha', href: 'https://github.com/neobenjax/alpha' },
          { id: 'beta', href: 'https://github.com/neobenjax/beta' },
          { id: 'gamma', href: 'https://github.com/neobenjax/gamma' },
        ];\n`,
        'utf8',
      );

      // alpha exists with older README and override.md
      const alphaDir = path.join(tmpDir, 'content', 'projects', 'alpha');
      fs.mkdirSync(alphaDir, { recursive: true });
      fs.writeFileSync(path.join(alphaDir, 'README.md'), '# Alpha old\n', 'utf8');
      fs.writeFileSync(
        path.join(alphaDir, 'meta.json'),
        JSON.stringify({
          repo: 'neobenjax/alpha',
          branch: 'main',
          sha: '0000000000000000000000000000000000000000',
          fetchedAt: '2026-12-01T00:00:00.000Z',
        }),
        'utf8',
      );
      fs.writeFileSync(path.join(alphaDir, 'override.md'), '---\nreason: test\nbasedOn: 0000000\n---\nOverride body\n', 'utf8');

      // gamma exists with identical README, repo, branch, and sha -> must not be written
      const gammaDir = path.join(tmpDir, 'content', 'projects', 'gamma');
      fs.mkdirSync(gammaDir, { recursive: true });
      const gammaReadmeBytes = Buffer.from('# Gamma\nSame content.\n', 'utf8');
      const gammaMetaBytes = Buffer.from(
        JSON.stringify(
          {
            repo: 'neobenjax/gamma',
            branch: 'main',
            sha: '3333333333333333333333333333333333333333',
            fetchedAt: '2026-12-01T00:00:00.000Z',
          },
          null,
          2,
        ) + '\n',
        'utf8',
      );
      const gammaReadmePath = path.join(gammaDir, 'README.md');
      const gammaMetaPath = path.join(gammaDir, 'meta.json');
      fs.writeFileSync(gammaReadmePath, gammaReadmeBytes);
      fs.writeFileSync(gammaMetaPath, gammaMetaBytes);

      // beta is missing completely -> counts as changed
      const secretReadmeText = 'SECRET_README_BODY_MUST_NOT_APPEAR_IN_SUMMARY';
      const fetchImpl = vi.fn(async (url) => {
        if (url === 'https://api.github.com/repos/neobenjax/alpha') {
          return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
        }
        if (url === 'https://api.github.com/repos/neobenjax/alpha/commits/main') {
          return { ok: true, status: 200, json: async () => ({ sha: '1111111222222222222222222222222222222222' }) };
        }
        if (url === 'https://api.github.com/repos/neobenjax/alpha/readme') {
          return { ok: true, status: 200, text: async () => `# Alpha new\n${secretReadmeText}\n` };
        }
        if (url === 'https://api.github.com/repos/neobenjax/beta') {
          return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
        }
        if (url === 'https://api.github.com/repos/neobenjax/beta/commits/main') {
          return { ok: true, status: 200, json: async () => ({ sha: 'abcdef1234567890abcdef1234567890abcdef12' }) };
        }
        if (url === 'https://api.github.com/repos/neobenjax/beta/readme') {
          return { ok: true, status: 200, text: async () => `# Beta\n${secretReadmeText}\n` };
        }
        if (url === 'https://api.github.com/repos/neobenjax/gamma') {
          return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
        }
        if (url === 'https://api.github.com/repos/neobenjax/gamma/commits/main') {
          return { ok: true, status: 200, json: async () => ({ sha: '3333333333333333333333333333333333333333' }) };
        }
        if (url === 'https://api.github.com/repos/neobenjax/gamma/readme') {
          return { ok: true, status: 200, text: async () => '# Gamma\nSame content.\n' };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

      const writeFileSpy = vi.fn(async (filePath, content) => {
        await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
        await fs.promises.writeFile(filePath, content, 'utf8');
      });

      const summaryPath = path.join(tmpDir, 'sync-summary.md');
      let out = '';
      const code = await cli(['--summary', summaryPath], {
        rootDir: tmpDir,
        fetchImpl,
        writeFile: writeFileSpy,
        now: () => new Date('2026-12-09T09:17:00.000Z'),
        stdout: (s) => { out += s; },
        stderr: () => {},
        env: {},
      });

      expect(code).toBe(0);
      expect(out).toContain('updated');
      expect(out).toMatch(/2\s+updated/i);

      expect(fs.readFileSync(path.join(alphaDir, 'README.md'), 'utf8')).toContain('# Alpha new');
      expect(JSON.parse(fs.readFileSync(path.join(alphaDir, 'meta.json'), 'utf8')).sha).toBe(
        '1111111222222222222222222222222222222222',
      );
      expect(fs.existsSync(path.join(tmpDir, 'content', 'projects', 'beta', 'README.md'))).toBe(true);

      const writtenPaths = writeFileSpy.mock.calls.map(([p]) => p);
      expect(writtenPaths).not.toContain(gammaReadmePath);
      expect(writtenPaths).not.toContain(gammaMetaPath);
      expect(fs.readFileSync(gammaReadmePath).equals(gammaReadmeBytes)).toBe(true);
      expect(fs.readFileSync(gammaMetaPath).equals(gammaMetaBytes)).toBe(true);

      const summary = fs.readFileSync(summaryPath, 'utf8');
      expect(summary).toContain('alpha');
      expect(summary).toContain('neobenjax/alpha');
      expect(summary).toContain('1111111');
      expect(summary).toContain('beta');
      expect(summary).toContain('neobenjax/beta');
      expect(summary).toContain('abcdef1');
      expect(summary).not.toContain('gamma');
      expect(summary).toMatch(/override\.md/i);
      expect(summary).not.toContain(secretReadmeText);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('us-022-ac2: writes nothing and does not churn sha/fetchedAt when README, repo, branch, and sha are unchanged', async () => {
    const existingReadme = '# Companion\n\nSame content.\n';
    const existingMeta = {
      repo: 'neobenjax/companion',
      branch: 'main',
      sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      fetchedAt: '2026-12-01T00:00:00.000Z',
    };

    const readFile = vi.fn(async (filePath) => {
      if (filePath.endsWith('README.md')) return existingReadme;
      if (filePath.endsWith('meta.json')) return JSON.stringify(existingMeta);
      const err = new Error('ENOENT');
      err.code = 'ENOENT';
      throw err;
    });
    const writeFile = vi.fn(async () => {});
    const fetchImpl = vi.fn(async (url) => {
      if (url.endsWith('/commits/main')) {
        return { ok: true, status: 200, json: async () => ({ sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }) };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200, text: async () => existingReadme };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
    });

    const result = await syncProject(
      { slug: 'companion', owner: 'neobenjax', repo: 'companion' },
      { fetchImpl, readFile, writeFile, now: () => new Date('2026-12-09T09:17:00.000Z') },
    );

    expect(result.ok).toBe(true);
    expect(result.status).toBe('unchanged');
    expect(writeFile).not.toHaveBeenCalled();

    // Also verify cli writes no summary file and exits 0 when nothing changed
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-ac2-'));
    try {
      const srcDir = path.join(tmpDir, 'src', 'data');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'projects.ts'),
        `export const TOP_PROJECTS = [{ id: 'companion', href: 'https://github.com/neobenjax/companion' }];\n`,
        'utf8',
      );
      const compDir = path.join(tmpDir, 'content', 'projects', 'companion');
      fs.mkdirSync(compDir, { recursive: true });
      fs.writeFileSync(path.join(compDir, 'README.md'), existingReadme, 'utf8');
      fs.writeFileSync(path.join(compDir, 'meta.json'), JSON.stringify(existingMeta, null, 2) + '\n', 'utf8');

      const summaryPath = path.join(tmpDir, 'sync-summary.md');
      let out = '';
      const code = await cli(['--summary', summaryPath], {
        rootDir: tmpDir,
        fetchImpl,
        now: () => new Date('2026-12-09T09:17:00.000Z'),
        stdout: (s) => { out += s; },
        stderr: () => {},
        env: {},
      });

      expect(code).toBe(0);
      expect(out).toContain('unchanged');
      expect(fs.existsSync(summaryPath)).toBe(false);
      expect(JSON.parse(fs.readFileSync(path.join(compDir, 'meta.json'), 'utf8'))).toEqual(existingMeta);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('supports --dry-run and SYNC_DRY_RUN=1 without writing files or summary', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-dry-'));
    try {
      const srcDir = path.join(tmpDir, 'src', 'data');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'projects.ts'),
        `export const TOP_PROJECTS = [{ id: 'companion', href: 'https://github.com/neobenjax/companion' }];\n`,
        'utf8',
      );

      const fetchImpl = vi.fn(async (url) => {
        if (url.endsWith('/commits/main')) {
          return { ok: true, status: 200, json: async () => ({ sha: 'cccccccccccccccccccccccccccccccccccccccc' }) };
        }
        if (url.endsWith('/readme')) {
          return { ok: true, status: 200, text: async () => '# New\n' };
        }
        return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
      });

      const summaryPath = path.join(tmpDir, 'sync-summary.md');
      let outFlag = '';
      const code1 = await cli(['--dry-run', '--summary', summaryPath], {
        rootDir: tmpDir,
        fetchImpl,
        stdout: (s) => { outFlag += s; },
        stderr: () => {},
        env: {},
      });
      expect(code1).toBe(0);
      expect(outFlag).toContain('would-update');
      expect(fs.existsSync(path.join(tmpDir, 'content', 'projects', 'companion', 'README.md'))).toBe(false);
      expect(fs.existsSync(summaryPath)).toBe(false);

      let outEnv = '';
      const code2 = await cli(['--summary', summaryPath], {
        rootDir: tmpDir,
        fetchImpl,
        stdout: (s) => { outEnv += s; },
        stderr: () => {},
        env: { SYNC_DRY_RUN: '1' },
      });
      expect(code2).toBe(0);
      expect(outEnv).toContain('would-update');
      expect(fs.existsSync(summaryPath)).toBe(false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('continues past a failing repo, writes successful updates and summary, then exits 1', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-partial-'));
    try {
      const srcDir = path.join(tmpDir, 'src', 'data');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'projects.ts'),
        `export const TOP_PROJECTS = [
          { id: 'broken', href: 'https://github.com/neobenjax/broken' },
          { id: 'working', href: 'https://github.com/neobenjax/working' },
        ];\n`,
        'utf8',
      );

      const fetchImpl = vi.fn(async (url) => {
        if (url.includes('/broken')) {
          return { ok: false, status: 500, json: async () => ({}) };
        }
        if (url.endsWith('/commits/main')) {
          return { ok: true, status: 200, json: async () => ({ sha: 'dddddddddddddddddddddddddddddddddddddddd' }) };
        }
        if (url.endsWith('/readme')) {
          return { ok: true, status: 200, text: async () => '# Working\n' };
        }
        return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
      });

      const summaryPath = path.join(tmpDir, 'sync-summary.md');
      let out = '';
      let err = '';
      const code = await cli(['--summary', summaryPath], {
        rootDir: tmpDir,
        fetchImpl,
        stdout: (s) => { out += s; },
        stderr: (s) => { err += s; },
        env: {},
      });

      expect(code).toBe(1);
      expect(out).toContain('working');
      expect(out).toContain('updated');
      expect(err).toContain('broken');
      expect(fs.existsSync(path.join(tmpDir, 'content', 'projects', 'working', 'README.md'))).toBe(true);
      expect(fs.existsSync(summaryPath)).toBe(true);
      const summary = fs.readFileSync(summaryPath, 'utf8');
      expect(summary).toContain('working');
      expect(summary).toContain('broken');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('rejects invalid or path-escaping slugs without calling fetch or writeFile', async () => {
    const badSlugs = ['../escape', 'a/b', '..', '', 'A_b'];
    for (const slug of badSlugs) {
      const fetchImpl = vi.fn();
      const writeFile = vi.fn();
      const warn = vi.fn();
      const result = await syncProject(
        { slug, owner: 'neobenjax', repo: 'demo' },
        { fetchImpl, writeFile, warn, rootDir: path.join(os.tmpdir(), 'sync-slug-guard') },
      );
      expect(result.ok, `slug=${JSON.stringify(slug)}`).toBe(false);
      expect(fetchImpl).not.toHaveBeenCalled();
      expect(writeFile).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledTimes(1);
    }
  });

  it('fails with ok:false and writes nothing on non-ENOENT read errors such as EACCES', async () => {
    const fetchImpl = vi.fn(async (url) => {
      if (url.endsWith('/commits/main')) {
        return { ok: true, status: 200, json: async () => ({ sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }) };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200, text: async () => '# Demo\n' };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
    });
    const readFile = vi.fn(async () => {
      const err = new Error('permission denied');
      err.code = 'EACCES';
      throw err;
    });
    const writeFile = vi.fn();
    const warn = vi.fn();

    const result = await syncProject(
      { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
      { fetchImpl, readFile, writeFile, fileExists: async () => false, warn, rootDir: path.join(os.tmpdir(), 'sync-eacces') },
    );

    expect(result.ok).toBe(false);
    expect(result.status).toBe('failed');
    expect(writeFile).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('never leaks token value in stdout, stderr, warnings, or summary when a request fails', async () => {
    const secretToken = 'ghs_super_secret_token_never_leak_98765';
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-token-leak-'));
    try {
      const srcDir = path.join(tmpDir, 'src', 'data');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'projects.ts'),
        `export const TOP_PROJECTS = [{ id: 'broken', href: 'https://github.com/neobenjax/broken' }];\n`,
        'utf8',
      );

      const fetchImpl = vi.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Bad credentials' }),
      }));

      const warnings = [];
      const syncRes = await syncProject(
        { slug: 'broken', owner: 'neobenjax', repo: 'broken' },
        {
          fetchImpl,
          token: secretToken,
          rootDir: tmpDir,
          warn: (msg) => warnings.push(msg),
        },
      );
      expect(syncRes.ok).toBe(false);
      expect(warnings.join('\n')).not.toContain(secretToken);

      const summaryPath = path.join(tmpDir, 'sync-summary.md');
      let out = '';
      let err = '';
      const code = await cli(['--summary', summaryPath], {
        rootDir: tmpDir,
        fetchImpl,
        stdout: (s) => { out += s; },
        stderr: (s) => { err += s; },
        env: { GITHUB_TOKEN: secretToken },
      });

      expect(code).toBe(1);
      expect(out).not.toContain(secretToken);
      expect(err).not.toContain(secretToken);
      const summary = fs.readFileSync(summaryPath, 'utf8');
      expect(summary).not.toContain(secretToken);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('parseArgs throws and cli exits non-zero without writing when --summary is missing a path or followed by a flag', async () => {
    expect(() => parseArgs(['--summary', '--dry-run'])).toThrow();
    expect(() => parseArgs(['--summary'])).toThrow();
    expect(() => parseArgs(['--summary='])).toThrow();

    const writeFile = vi.fn();
    const fetchImpl = vi.fn();
    let out = '';
    let err = '';
    const code = await cli(['--summary', '--dry-run'], {
      rootDir: path.join(os.tmpdir(), 'sync-bad-args'),
      fetchImpl,
      writeFile,
      stdout: (s) => { out += s; },
      stderr: (s) => { err += s; },
      env: {},
    });

    expect(code).toBe(1);
    expect(err.length).toBeGreaterThan(0);
    expect(out).toBe('');
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(writeFile).not.toHaveBeenCalled();
  });

  it('stores committedAt from commitData.commit.committer.date and ignores invalid dates', async () => {
    const written = new Map();
    const fetchImpl = vi.fn(async (url) => {
      if (url.endsWith('/commits/main')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
            commit: { committer: { date: '2026-12-02T14:30:00Z' } },
          }),
        };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200, text: async () => '# Demo\n' };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
    });
    const readFile = vi.fn(async () => {
      const err = new Error('ENOENT');
      err.code = 'ENOENT';
      throw err;
    });
    const writeFile = vi.fn(async (filePath, content) => {
      written.set(filePath, content);
    });

    const result = await syncProject(
      { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
      { fetchImpl, readFile, writeFile, fileExists: async () => false, now: () => new Date('2026-12-10T00:00:00.000Z') },
    );
    expect(result.status).toBe('updated');
    const metaEntry = [...written.entries()].find(([p]) => p.endsWith('meta.json'));
    expect(JSON.parse(metaEntry?.[1] ?? '{}').committedAt).toBe('2026-12-02T14:30:00Z');

    // Invalid date upstream is omitted
    const writtenBad = new Map();
    const fetchBad = vi.fn(async (url) => {
      if (url.endsWith('/commits/main')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            sha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
            commit: { committer: { date: 'not-an-iso-date' } },
          }),
        };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200, text: async () => '# Demo\n' };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
    });
    await syncProject(
      { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
      {
        fetchImpl: fetchBad,
        readFile,
        writeFile: async (p, c) => writtenBad.set(p, c),
        fileExists: async () => false,
        now: () => new Date('2026-12-10T00:00:00.000Z'),
      },
    );
    const badMetaEntry = [...writtenBad.entries()].find(([p]) => p.endsWith('meta.json'));
    expect(JSON.parse(badMetaEntry?.[1] ?? '{}')).not.toHaveProperty('committedAt');
  });

  it('updates old meta without committedAt when upstream provides one, and stays unchanged when sha and committedAt match', async () => {
    const existingReadme = '# Demo\n';
    const baseSha = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const commitDate = '2026-12-02T14:30:00Z';

    const fetchImpl = vi.fn(async (url) => {
      if (url.endsWith('/commits/main')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ sha: baseSha, commit: { committer: { date: commitDate } } }),
        };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200, text: async () => existingReadme };
      }
      return { ok: true, status: 200, json: async () => ({ default_branch: 'main' }) };
    });

    // Old meta without committedAt -> updated
    const written = new Map();
    const res1 = await syncProject(
      { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
      {
        fetchImpl,
        readFile: async (p) =>
          p.endsWith('README.md')
            ? existingReadme
            : JSON.stringify({ repo: 'neobenjax/demo', branch: 'main', sha: baseSha, fetchedAt: '2026-12-01T00:00:00.000Z' }),
        writeFile: async (p, c) => written.set(p, c),
        fileExists: async () => false,
        now: () => new Date('2026-12-10T00:00:00.000Z'),
      },
    );
    expect(res1.status).toBe('updated');
    const updatedMeta = JSON.parse([...written.entries()].find(([p]) => p.endsWith('meta.json'))?.[1] ?? '{}');
    expect(updatedMeta.committedAt).toBe(commitDate);

    // Same sha and committedAt -> unchanged
    const writeFile2 = vi.fn();
    const res2 = await syncProject(
      { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
      {
        fetchImpl,
        readFile: async (p) =>
          p.endsWith('README.md')
            ? existingReadme
            : JSON.stringify({
                repo: 'neobenjax/demo',
                branch: 'main',
                sha: baseSha,
                committedAt: commitDate,
                fetchedAt: '2026-12-01T00:00:00.000Z',
              }),
        writeFile: writeFile2,
        fileExists: async () => false,
        now: () => new Date('2026-12-10T00:00:00.000Z'),
      },
    );
    expect(res2.status).toBe('unchanged');
    expect(writeFile2).not.toHaveBeenCalled();
  });
});
