import type { Project } from '@/data/projects';

export interface VisibleWhy {
  text: string;
  draft: boolean;
}

/**
 * Visibility filter for project "why I built it" lines (T703 / us-011-ac2).
 * Production builds hide draft why-lines; preview and local development keep them flagged.
 */
export function visibleWhy(
  project: Pick<Project, 'why' | 'whyDraft'>,
  env: Record<string, string | undefined> = process.env,
): VisibleWhy | null {
  if (project.whyDraft && env.VERCEL_ENV === 'production') {
    return null;
  }
  return {
    text: project.why,
    draft: Boolean(project.whyDraft),
  };
}

export type ProjectGroupId = 'active' | 'in-progress' | 'archived';

export interface ProjectGroup {
  id: ProjectGroupId;
  title: string;
  projects: Project[];
}

const GROUP_ORDER: ReadonlyArray<{ id: ProjectGroupId; title: string }> = [
  { id: 'active', title: 'Active' },
  { id: 'in-progress', title: 'In progress' },
  { id: 'archived', title: 'Archived' },
];

/**
 * Maps a project's status label to its display group (D-045).
 */
export function projectGroupId(status: Project['status']): ProjectGroupId {
  if (status.startsWith('Shipped')) return 'active';
  if (status === 'Archived') return 'archived';
  return 'in-progress';
}

/**
 * Groups curated projects into fixed display order (active, in-progress, archived),
 * preserving curated order within each group and omitting empty groups (D-045).
 */
export function groupProjects(projects: readonly Project[]): ProjectGroup[] {
  const buckets: Record<ProjectGroupId, Project[]> = {
    active: [],
    'in-progress': [],
    archived: [],
  };

  for (const project of projects) {
    buckets[projectGroupId(project.status)].push(project);
  }

  return GROUP_ORDER.filter(({ id }) => buckets[id].length > 0).map(({ id, title }) => ({
    id,
    title,
    projects: buckets[id],
  }));
}
