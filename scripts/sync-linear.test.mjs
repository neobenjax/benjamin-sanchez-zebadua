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
