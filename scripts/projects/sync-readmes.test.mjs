// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseProjectRepos, syncProject } from './sync-readmes.mjs';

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

    const written = new Map();
    const writeFile = vi.fn(async (filePath, content) => {
      written.set(filePath, content);
    });
    const now = () => new Date('2026-12-05T12:00:00.000Z');

    const result = await syncProject(
      { slug: 'companion', owner: 'neobenjax', repo: 'companion' },
      { fetchImpl, writeFile, now, token: '' },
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
    const writeFile = vi.fn(async () => {});

    const result = await syncProject(
      { slug: 'demo', owner: 'neobenjax', repo: 'demo' },
      { fetchImpl, writeFile, now: () => new Date('2026-12-05T12:00:00.000Z'), token: 'test-token-value' },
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
});
