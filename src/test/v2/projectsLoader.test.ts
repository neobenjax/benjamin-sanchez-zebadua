import { describe, it, expect, vi } from 'vitest';
import { loadProjectMeta } from '@/lib/githubProjects';
import type { Project } from '@/data/projects';

const FIXTURE_PROJECTS: Project[] = [
  {
    id: 'eval-tools-for-agents',
    name: 'eval-tools-for-agents (pixel-perfect-gate)',
    why: 'Committed why line that must never be overwritten.',
    status: 'Shipped v0.1.0',
    stack: ['Node', 'Playwright'],
    href: 'https://github.com/neobenjax/eval-tools-for-agents',
  },
  {
    id: 'mindbubble',
    name: 'mindbubble',
    why: 'Committed local-only project without a public repo.',
    status: 'Planning',
    stack: ['Kotlin'],
  },
];

describe('loadProjectMeta GitHub fallback loader (T704 / us-011-ac3)', () => {
  it('returns committed metadata unchanged and does not throw when fetch rejects', async () => {
    const failingFetch = vi.fn().mockRejectedValue(new Error('network down'));
    const result = await loadProjectMeta(FIXTURE_PROJECTS, failingFetch as unknown as typeof fetch);
    expect(result).toEqual(FIXTURE_PROJECTS);
  });

  it('returns committed metadata unchanged and does not throw on HTTP 500', async () => {
    const serverErrorFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Internal Server Error' }),
    });
    const result = await loadProjectMeta(FIXTURE_PROJECTS, serverErrorFetch as unknown as typeof fetch);
    expect(result).toEqual(FIXTURE_PROJECTS);
  });

  it('fills only updated on success and never replaces committed copy', async () => {
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        name: 'renamed-on-github',
        description: 'GitHub description that must not replace why',
        pushed_at: '2026-12-02T14:30:00Z',
      }),
    });

    const result = await loadProjectMeta(FIXTURE_PROJECTS, okFetch as unknown as typeof fetch);

    expect(result[0]).toEqual({
      ...FIXTURE_PROJECTS[0],
      updated: '2026-12-02T14:30:00Z',
    });
    // Project without href is untouched and does not trigger a fetch
    expect(result[1]).toEqual(FIXTURE_PROJECTS[1]);
    expect(okFetch).toHaveBeenCalledTimes(1);
  });
});
