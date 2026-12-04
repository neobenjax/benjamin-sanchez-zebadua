import type { Project } from '@/data/projects';

export type ProjectWithMeta = Project & { updated?: string };

const GITHUB_REPO_RE = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/;

/**
 * Build-time GitHub metadata fallback loader (T704 / us-011-ac3).
 * Never throws and never replaces committed copy; on success fills `updated` only.
 * Wired to the page in SIDE-58.
 */
export async function loadProjectMeta(
  projects: readonly Project[],
  fetchImpl: typeof fetch = fetch,
): Promise<ProjectWithMeta[]> {
  return Promise.all(
    projects.map(async (project): Promise<ProjectWithMeta> => {
      if (!project.href) return { ...project };
      const match = GITHUB_REPO_RE.exec(project.href);
      if (!match) return { ...project };
      const [, owner, repo] = match;

      try {
        const res = await fetchImpl(`https://api.github.com/repos/${owner}/${repo}`, {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) return { ...project };
        const data = (await res.json()) as { pushed_at?: unknown };
        if (typeof data?.pushed_at === 'string' && data.pushed_at.length > 0) {
          return { ...project, updated: data.pushed_at };
        }
        return { ...project };
      } catch {
        return { ...project };
      }
    }),
  );
}
