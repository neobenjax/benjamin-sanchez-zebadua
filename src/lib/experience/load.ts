import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import {
  ExperienceFileSchema,
  type ExperienceActing,
  type ExperienceFile,
  type ExperienceLanguage,
  type ExperienceRole,
} from './schema';
import { validateExperienceRules, type RuleProblem } from './rules';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export interface TimelineAchievementView {
  text: string;
  confirmed: boolean;
}

export interface TimelineRoleView {
  id: string;
  title: string;
  company: string;
  location?: string;
  dateRange: string;
  nature: 'employment' | 'open-source' | 'education';
  natureLabel?: string;
  confirmed: boolean;
  leadResult?: TimelineAchievementView;
  summary?: string;
  acting: { label: string; dateRange: string }[];
  remainingAchievements: TimelineAchievementView[];
  skills: string[];
  links: { label: string; href: string }[];
  hasDetails: boolean;
}

export interface TimelineViewModel {
  roles: TimelineRoleView[];
  languages: ExperienceLanguage[];
}

export class ExperienceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExperienceValidationError';
  }
}

function formatProblems(fileLabel: string, problems: RuleProblem[]): string {
  const count = problems.length;
  const noun = count === 1 ? 'problem' : 'problems';
  const lines = problems.map((p) => `  - ${p.path ? `${p.path}: ` : ''}${p.message}`);
  return `${fileLabel} is not valid (${count} ${noun}):\n${lines.join('\n')}\nFix the file and build again.`;
}

function formatYearMonth(ym: string): string {
  const [year, monthStr] = ym.split('-');
  const monthIdx = Number(monthStr) - 1;
  const monthName = MONTHS[monthIdx] ?? monthStr;
  return `${monthName} ${year}`;
}

export function parseExperience(yamlText: string, fileLabel = 'content/experience/experience.yaml'): ExperienceFile {
  let raw: unknown;
  try {
    raw = parseYaml(yamlText, { maxAliasCount: 0 });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ExperienceValidationError(`${fileLabel} is not valid YAML: ${detail}\nFix the file and build again.`);
  }

  const parsed = ExperienceFileSchema.safeParse(raw);
  if (!parsed.success) {
    const problems: RuleProblem[] = parsed.error.issues.map((issue) => ({
      path: issue.path
        .map((seg, idx) => (typeof seg === 'number' ? `[${seg}]` : idx === 0 ? String(seg) : `.${String(seg)}`))
        .join(''),
      message: issue.message,
    }));
    throw new ExperienceValidationError(formatProblems(fileLabel, problems));
  }

  const ruleProblems = validateExperienceRules(parsed.data);
  if (ruleProblems.length > 0) {
    throw new ExperienceValidationError(formatProblems(fileLabel, ruleProblems));
  }

  return parsed.data;
}

export function loadExperience(opts?: { filePath?: string; fileLabel?: string }): ExperienceFile {
  const filePath = opts?.filePath ?? path.join(process.cwd(), 'content/experience/experience.yaml');
  const fileLabel = opts?.fileLabel ?? 'content/experience/experience.yaml';
  let yamlText: string;
  try {
    yamlText = fs.readFileSync(filePath, 'utf8');
  } catch {
    throw new ExperienceValidationError(
      `${fileLabel} could not be read. Check that the file exists.\nFix the file and build again.`,
    );
  }
  return parseExperience(yamlText, fileLabel);
}

export function showUnconfirmed(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === 'development';
}

export function sortRoles(roles: ExperienceRole[]): ExperienceRole[] {
  return [...roles].sort((a, b) => {
    const aPresent = a.end === 'present';
    const bPresent = b.end === 'present';
    if (aPresent !== bPresent) {
      return aPresent ? -1 : 1;
    }

    if (!aPresent && !bPresent && a.end !== b.end) {
      return b.end.localeCompare(a.end);
    }

    if (a.start && b.start && a.start !== b.start) {
      return b.start.localeCompare(a.start);
    }
    if (a.start && !b.start) return -1;
    if (!a.start && b.start) return 1;

    return 0;
  });
}

export function formatRoleDates(start: string | undefined, end: string): string {
  if (end === 'present') {
    return start ? `${formatYearMonth(start)} to present` : 'In progress';
  }
  return start ? `${formatYearMonth(start)} to ${formatYearMonth(end)}` : formatYearMonth(end);
}

export function formatActingDates(acting: ExperienceActing): string {
  const prefix = acting.approximate ? 'about ' : '';
  return `${prefix}${formatYearMonth(acting.start)} to ${formatYearMonth(acting.end)}`;
}

function getNatureLabel(nature: ExperienceRole['nature']): string | undefined {
  if (nature === 'open-source') return 'Open source, unpaid';
  if (nature === 'education') return 'Education';
  return undefined;
}

export function buildTimeline(data: ExperienceFile, env: NodeJS.ProcessEnv = process.env): TimelineViewModel {
  const includeUnconfirmed = showUnconfirmed(env);
  const visibleRoles = includeUnconfirmed ? data.roles : data.roles.filter((r) => r.confirm !== false);
  const sortedRoles = sortRoles(visibleRoles);

  const roles: TimelineRoleView[] = sortedRoles.map((role) => {
    const visibleAchievements: TimelineAchievementView[] = (
      includeUnconfirmed ? role.achievements : role.achievements.filter((a) => a.confirm)
    ).map((a) => ({
      text: a.text,
      confirmed: a.confirm,
    }));

    const firstConfirmedIdx = visibleAchievements.findIndex((a) => a.confirmed);
    const leadResult = firstConfirmedIdx !== -1 ? visibleAchievements[firstConfirmedIdx] : undefined;
    const remainingAchievements =
      firstConfirmedIdx !== -1
        ? visibleAchievements.filter((_, idx) => idx !== firstConfirmedIdx)
        : visibleAchievements;

    const acting = (role.acting ?? []).map((act) => ({
      label: `Acting ${act.title}`,
      dateRange: formatActingDates(act),
    }));

    const hasDetails = Boolean(
      role.summary ||
        acting.length > 0 ||
        remainingAchievements.length > 0 ||
        role.skills.length > 0 ||
        role.links.length > 0,
    );

    const natureLabel = getNatureLabel(role.nature);

    return {
      id: role.id,
      title: role.title,
      company: role.company,
      ...(role.location !== undefined ? { location: role.location } : {}),
      dateRange: formatRoleDates(role.start, role.end),
      nature: role.nature,
      ...(natureLabel !== undefined ? { natureLabel } : {}),
      confirmed: role.confirm !== false,
      ...(leadResult !== undefined ? { leadResult } : {}),
      ...(role.summary !== undefined ? { summary: role.summary } : {}),
      acting,
      remainingAchievements,
      skills: [...role.skills],
      links: role.links.map((l) => ({ ...l })),
      hasDetails,
    };
  });

  const visibleLanguages = includeUnconfirmed
    ? (data.languages ?? [])
    : (data.languages ?? []).filter((l) => l.confirm !== false);

  return {
    roles,
    languages: visibleLanguages.map((l) => ({ ...l })),
  };
}
