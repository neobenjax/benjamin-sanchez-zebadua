// @vitest-environment node
/**
 * Unit tests for scripts/sync-linear.mjs pure API helpers using an injected fetch.
 */
import { describe, it, expect, vi } from 'vitest';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const syncScriptPath = path.join(root, 'scripts', 'sync-linear.mjs');

// Built at runtime so this test file holds no literal issue keys.
const key = (n) => ['SIDE', String(n)].join('-');

describe('scripts/sync-linear.mjs API helpers', () => {
  it('is importable without executing CLI side effects', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const mod = await import(syncScriptPath);
      expect(logSpy).not.toHaveBeenCalled();
      expect(typeof mod.graphql).toBe('function');
      expect(typeof mod.moveIssue).toBe('function');
    } finally {
      logSpy.mockRestore();
    }
  });

  it('graphql throws an error with HTTP status and never leaks Authorization or API key on non-OK HTML response', async () => {
    const { graphql } = await import(syncScriptPath);
    const fakeSecret = 'lin_api_super_secret_do_not_leak';
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      text: async () => '<html><body>502 Bad Gateway</body></html>',
      json: async () => {
        throw new SyntaxError('Unexpected token < in JSON');
      },
    });

    let caught;
    try {
      await graphql('query { viewer { id } }', {}, { fetch: fakeFetch, apiKey: fakeSecret });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(Error);
    expect(caught.message).toMatch(/502/);
    expect(caught.message).not.toContain(fakeSecret);
    expect(caught.message).not.toMatch(/Authorization/i);
  });

  it('moveIssue queries issue(id: $identifier) with variables (no string interpolation) and uses the issue team states', async () => {
    const { moveIssue } = await import(syncScriptPath);
    const issueKey = key(42);
    const calls = [];
    const fakeFetch = vi.fn().mockImplementation(async (_url, init) => {
      const body = JSON.parse(init.body);
      calls.push(body);
      if (calls.length === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              issue: {
                id: 'uuid-42',
                identifier: issueKey,
                team: {
                  states: {
                    nodes: [
                      { id: 'state-review', name: 'In Review', type: 'started' },
                      { id: 'state-approved', name: 'Approved', type: 'started' },
                      { id: 'state-done', name: 'Done', type: 'completed' },
                    ],
                  },
                },
              },
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            issueUpdate: {
              success: true,
              issue: { identifier: issueKey, state: { name: 'In Review' } },
            },
          },
        }),
      };
    });

    await moveIssue(issueKey, 'In Review', { fetch: fakeFetch, apiKey: 'test-key' });

    expect(calls).toHaveLength(2);
    const lookup = calls[0];
    expect(lookup.query).toMatch(/issue\s*\(\s*id:\s*\$identifier\s*\)/);
    expect(lookup.query).not.toContain('benjamin-sanchez-zebadua');
    expect(lookup.query).not.toContain(issueKey);
    expect(lookup.variables).toEqual({ identifier: issueKey });

    const mutation = calls[1];
    expect(mutation.query).toMatch(/issueUpdate/);
    expect(mutation.variables).toEqual({ id: 'uuid-42', stateId: 'state-review' });
  });

  it('moveIssue throws if issueUpdate.success is not true', async () => {
    const { moveIssue } = await import(syncScriptPath);
    const issueKey = key(43);
    let n = 0;
    const fakeFetch = vi.fn().mockImplementation(async () => {
      n += 1;
      if (n === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              issue: {
                id: 'uuid-43',
                identifier: issueKey,
                team: {
                  states: {
                    nodes: [{ id: 'state-done', name: 'Done', type: 'completed' }],
                  },
                },
              },
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            issueUpdate: {
              success: false,
              issue: null,
            },
          },
        }),
      };
    });

    await expect(moveIssue(issueKey, 'Done', { fetch: fakeFetch, apiKey: 'test-key' })).rejects.toThrow(
      /success|failed|update/i
    );
  });
});

describe('attachPullRequest', () => {
  const validPrUrl = 'https://github.com/benjamin/site/pull/60';

  it('sends a single attachmentCreate GraphQL mutation with variables and no string interpolation', async () => {
    const { attachPullRequest } = await import(syncScriptPath);
    const issueKey = key(60);
    const prTitle = 'feat: attach merged PR to Linear issue';
    const calls = [];
    const fakeFetch = vi.fn().mockImplementation(async (_url, init) => {
      calls.push(JSON.parse(init.body));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            attachmentCreate: {
              success: true,
              attachment: { id: 'att-1', url: validPrUrl, title: prTitle },
            },
          },
        }),
      };
    });

    await attachPullRequest(issueKey, { url: validPrUrl, title: prTitle }, { fetch: fakeFetch, apiKey: 'test-key' });

    expect(calls).toHaveLength(1);
    expect(calls[0].query).toMatch(/attachmentCreate/);
    expect(calls[0].query).not.toContain(issueKey);
    expect(calls[0].query).not.toContain(validPrUrl);
    expect(calls[0].variables).toEqual({
      input: {
        issueId: issueKey,
        url: validPrUrl,
        title: prTitle,
      },
    });
  });

  it('falls back to the PR url as title when title is missing or empty', async () => {
    const { attachPullRequest } = await import(syncScriptPath);
    const issueKey = key(61);
    const calls = [];
    const fakeFetch = vi.fn().mockImplementation(async (_url, init) => {
      calls.push(JSON.parse(init.body));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            attachmentCreate: {
              success: true,
              attachment: { id: 'att-2', url: validPrUrl, title: validPrUrl },
            },
          },
        }),
      };
    });

    await attachPullRequest(issueKey, { url: validPrUrl }, { fetch: fakeFetch, apiKey: 'test-key' });
    await attachPullRequest(issueKey, { url: validPrUrl, title: '' }, { fetch: fakeFetch, apiKey: 'test-key' });
    await attachPullRequest(issueKey, { url: validPrUrl, title: '   ' }, { fetch: fakeFetch, apiKey: 'test-key' });

    expect(calls).toHaveLength(3);
    for (const call of calls) {
      expect(call.variables).toEqual({
        input: {
          issueId: issueKey,
          url: validPrUrl,
          title: validPrUrl,
        },
      });
    }
  });

  it('throws an error mentioning the identifier when attachmentCreate.success is false', async () => {
    const { attachPullRequest } = await import(syncScriptPath);
    const issueKey = key(62);
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          attachmentCreate: {
            success: false,
            attachment: null,
          },
        },
      }),
    });

    await expect(
      attachPullRequest(issueKey, { url: validPrUrl, title: 'PR title' }, { fetch: fakeFetch, apiKey: 'test-key' })
    ).rejects.toThrow(issueKey);
  });

  it('throws on HTTP error without leaking the API key', async () => {
    const { attachPullRequest } = await import(syncScriptPath);
    const issueKey = key(63);
    const fakeSecret = 'lin_api_attach_secret_do_not_leak';
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      text: async () => 'Service Unavailable',
      json: async () => {
        throw new SyntaxError('Unexpected token S in JSON');
      },
    });

    let caught;
    try {
      await attachPullRequest(
        issueKey,
        { url: validPrUrl, title: 'PR title' },
        { fetch: fakeFetch, apiKey: fakeSecret }
      );
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(Error);
    expect(caught.message).toMatch(/503/);
    expect(caught.message).not.toContain(fakeSecret);
    expect(caught.message).not.toMatch(/Authorization/i);
  });

  it('rejects invalid PR URLs before calling fetch', async () => {
    const { attachPullRequest } = await import(syncScriptPath);
    const issueKey = key(64);
    const fakeFetch = vi.fn();

    const invalidUrls = [
      '',
      undefined,
      'http://github.com/benjamin/site/pull/60',
      'https://gitlab.com/benjamin/site/pull/60',
      'https://github.com/benjamin/site/issues/60',
      'https://github.com/benjamin/site/pull/60/files',
      'https://github.com/benjamin/site/pull/60?w=1',
      'https://github.com/benjamin/site/pull/60/',
    ];

    for (const url of invalidUrls) {
      await expect(
        attachPullRequest(issueKey, { url, title: 'PR title' }, { fetch: fakeFetch, apiKey: 'test-key' }),
        `expected rejection for url: ${String(url)}`
      ).rejects.toThrow();
    }
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it('sends identical requests when called twice with the same arguments (idempotent by construction)', async () => {
    const { attachPullRequest } = await import(syncScriptPath);
    const issueKey = key(65);
    const prTitle = 'feat: idempotent attach';
    const calls = [];
    const fakeFetch = vi.fn().mockImplementation(async (url, init) => {
      calls.push({ url, method: init.method, body: JSON.parse(init.body) });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            attachmentCreate: {
              success: true,
              attachment: { id: 'att-3', url: validPrUrl, title: prTitle },
            },
          },
        }),
      };
    });

    await attachPullRequest(issueKey, { url: validPrUrl, title: prTitle }, { fetch: fakeFetch, apiKey: 'test-key' });
    await attachPullRequest(issueKey, { url: validPrUrl, title: prTitle }, { fetch: fakeFetch, apiKey: 'test-key' });

    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual(calls[0]);
  });
});
