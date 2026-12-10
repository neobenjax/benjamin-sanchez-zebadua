import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { TOP_PROJECTS } from '@/data/projects';

export interface ProjectMeta {
  repo: string;
  branch: string;
  sha: string;
  committedAt?: string;
  fetchedAt: string;
}

export interface ProjectOverrideContent {
  source: 'override';
  markdown: string;
  reason: string;
  basedOn: string;
  repo: string;
  branch: string;
  sha: string;
  committedAt?: string;
}

export interface ProjectReadmeContent {
  source: 'readme';
  markdown: string;
  repo: string;
  branch: string;
  sha: string;
  committedAt?: string;
  fetchedAt: string;
}

export type ProjectContent = ProjectOverrideContent | ProjectReadmeContent;

const SAFE_SLUG_RE = /^[a-z0-9-]+$/;
const GITHUB_HREF_RE = /^https:\/\/github\.com\/[^/]+\/[^/]+/;

/**
 * Loads committed project page content from `content/projects/<slug>/`.
 * Returns `null` when the folder or `meta.json` is missing.
 * `override.md` wins over `README.md`; an override missing `reason` or `basedOn` throws.
 */
export function getProjectContent(slug: string, root: string = process.cwd()): ProjectContent | null {
  if (!SAFE_SLUG_RE.test(slug)) return null;

  const dir = path.join(root, 'content', 'projects', slug);
  const metaPath = path.join(dir, 'meta.json');
  if (!fs.existsSync(metaPath)) return null;

  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as ProjectMeta;
  const overridePath = path.join(dir, 'override.md');

  if (fs.existsSync(overridePath)) {
    const raw = fs.readFileSync(overridePath, 'utf8');
    const parsed = matter(raw);
    const reason = typeof parsed.data.reason === 'string' ? parsed.data.reason.trim() : '';
    const basedOn = typeof parsed.data.basedOn === 'string' ? parsed.data.basedOn.trim() : '';

    if (!reason) {
      throw new Error(`Invalid override.md for "${slug}": frontmatter "reason" (non-empty string) is required.`);
    }
    if (!basedOn) {
      throw new Error(`Invalid override.md for "${slug}": frontmatter "basedOn" (commit sha string) is required.`);
    }

    return {
      source: 'override',
      markdown: parsed.content,
      reason,
      basedOn,
      repo: meta.repo,
      branch: meta.branch,
      sha: meta.sha,
      ...(typeof meta.committedAt === 'string' ? { committedAt: meta.committedAt } : {}),
    };
  }

  const readmePath = path.join(dir, 'README.md');
  if (!fs.existsSync(readmePath)) return null;

  return {
    source: 'readme',
    markdown: fs.readFileSync(readmePath, 'utf8'),
    repo: meta.repo,
    branch: meta.branch,
    sha: meta.sha,
    ...(typeof meta.committedAt === 'string' ? { committedAt: meta.committedAt } : {}),
    fetchedAt: meta.fetchedAt,
  };
}

const PROJECT_UPDATED_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

/**
 * Reads `committedAt` from `content/projects/<slug>/meta.json` and returns a valid ISO string,
 * or `null` when missing or invalid. Never throws.
 */
export function getProjectUpdated(slug: string, root: string = process.cwd()): string | null {
  if (!SAFE_SLUG_RE.test(slug)) return null;
  try {
    const metaPath = path.join(root, 'content', 'projects', slug, 'meta.json');
    if (!fs.existsSync(metaPath)) return null;
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as Partial<ProjectMeta>;
    if (typeof meta?.committedAt !== 'string' || meta.committedAt.trim() === '') return null;
    const ms = Date.parse(meta.committedAt);
    if (Number.isNaN(ms)) return null;
    return new Date(ms).toISOString();
  } catch {
    return null;
  }
}

/** Formats an ISO timestamp as a stable UTC date such as `Dec 2, 2026`. */
export function formatProjectUpdated(iso: string): string {
  return PROJECT_UPDATED_FORMATTER.format(new Date(iso));
}

/**
 * Returns `TOP_PROJECTS` ids that have a GitHub href and a committed content folder with `meta.json`
 * and either `override.md` or `README.md`.
 */
export function listProjectPageSlugs(root: string = process.cwd()): string[] {
  return TOP_PROJECTS.filter((project) => {
    if (!project.href || !GITHUB_HREF_RE.test(project.href)) return false;
    const dir = path.join(root, 'content', 'projects', project.id);
    if (!fs.existsSync(path.join(dir, 'meta.json'))) return false;
    return fs.existsSync(path.join(dir, 'override.md')) || fs.existsSync(path.join(dir, 'README.md'));
  }).map((project) => project.id);
}
