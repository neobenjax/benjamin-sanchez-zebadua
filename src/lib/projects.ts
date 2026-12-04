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
