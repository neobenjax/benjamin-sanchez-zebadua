/**
 * Content PR guard (SIDE 59, US-023).
 * Validates content/* branch names, changed file allowlists, and PR template sections,
 * then runs the contentIntake Vitest suite.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BRANCH_NAME_RE = /^[a-z0-9][a-z0-9-]*$/;
const SAFE_SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const BASE_REF_RE = /^[A-Za-z0-9._/-]+$/;
const ALLOWED_IMAGE_EXT_RE = /\.(jpg|jpeg|png|webp|avif)$/i;

const EXPERIENCE_PATH = 'content/experience/experience.yaml';
const ARTICLES_PREFIX = 'content/articles/';
const POST_IMAGES_PREFIX = 'public/images/posts/';
const TEMPLATE_HINT = 'Use the content PR template (.github/PULL_REQUEST_TEMPLATE/content.md).';

export function classifyBranch(ref) {
  const trimmed = typeof ref === 'string' ? ref.trim() : '';
  if (!trimmed || !trimmed.startsWith('content/')) {
    return null;
  }

  const parts = trimmed.split('/');
  if (parts.length !== 3) {
    throw new Error(
      `Invalid content branch "${trimmed}". Expected "content/experience/<name>" or "content/post/<name>" (lowercase letters, digits, hyphens).`,
    );
  }

  const [, kindSegment, name] = parts;
  if (kindSegment !== 'experience' && kindSegment !== 'post') {
    throw new Error(
      `Invalid content branch "${trimmed}". Expected "content/experience/<name>" or "content/post/<name>".`,
    );
  }

  if (!BRANCH_NAME_RE.test(name)) {
    throw new Error(
      `Invalid content/${kindSegment} branch name "${name}". Use lowercase letters, digits, and hyphens only, starting with a letter or digit.`,
    );
  }

  return kindSegment;
}

export function parseNameStatus(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return [];
  }

  const changes = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split('\t');
    const rawStatus = parts[0] ?? '';
    const status = rawStatus[0];
    if (!status) continue;

    if ((status === 'R' || status === 'C') && parts.length >= 3) {
      changes.push({ status, from: parts[1], path: parts[2] });
    } else if (parts.length >= 2) {
      changes.push({ status, path: parts[1] });
    }
  }
  return changes;
}

const UNSAFE_GIT_MODES = new Set(['120000', '160000']);

export function findUnsafeModes(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return [];
  }

  const findings = [];
  for (const line of rawText.split(/\r?\n/)) {
    if (!line.startsWith(':')) continue;
    const tabParts = line.split('\t');
    if (tabParts.length < 2) continue;

    const meta = tabParts[0].slice(1).trim().split(/\s+/);
    const newMode = meta[1] ?? '';
    if (!UNSAFE_GIT_MODES.has(newMode)) continue;

    const filePath = tabParts.length >= 3 ? tabParts[2] : tabParts[1];
    findings.push({ path: filePath, mode: newMode });
  }
  return findings;
}

function extractArticleSlug(filePath) {
  if (!filePath.startsWith(ARTICLES_PREFIX)) return null;
  const rel = filePath.slice(ARTICLES_PREFIX.length);
  if (rel.includes('/') || !rel.endsWith('.md') || rel === 'README.md') return null;
  const slug = rel.slice(0, -3);
  return SAFE_SLUG_RE.test(slug) ? slug : null;
}

export function changedArticleSlugs(changes) {
  const slugs = new Set();
  for (const change of changes ?? []) {
    if (change.status !== 'A' && change.status !== 'M') continue;
    const slug = extractArticleSlug(change.path);
    if (slug) slugs.add(slug);
  }
  return [...slugs];
}

export function checkChangedFiles({ kind, changes }) {
  const problems = [];
  const list = Array.isArray(changes) ? changes : [];

  if (kind === 'experience') {
    if (list.length === 0) {
      problems.push(`Experience PRs must modify ${EXPERIENCE_PATH}.`);
      return problems;
    }
    for (const change of list) {
      if (change.path === EXPERIENCE_PATH && change.status === 'M') {
        continue;
      }
      problems.push(
        `Path "${change.path}" (${change.status}) is not allowed in an experience PR. Only modifying ${EXPERIENCE_PATH} is allowed.`,
      );
    }
    return problems;
  }

  if (kind === 'post') {
    const articleSlugs = [];
    const nonArticleChanges = [];

    for (const change of list) {
      const touchesArticle =
        change.path.startsWith(ARTICLES_PREFIX) ||
        (typeof change.from === 'string' && change.from.startsWith(ARTICLES_PREFIX));

      if (!touchesArticle) {
        nonArticleChanges.push(change);
        continue;
      }

      if (change.status === 'D' || change.status === 'R' || change.status === 'C' || change.status === 'T') {
        problems.push(
          `Path "${change.path}" (${change.status}) is not allowed: deleting or renaming an article is never allowed in a content PR.`,
        );
        continue;
      }

      const slug = extractArticleSlug(change.path);
      if (!slug) {
        problems.push(
          `Path "${change.path}" is not a valid article path. Allowed: ${ARTICLES_PREFIX}<slug>.md with a valid slug.`,
        );
        continue;
      }

      articleSlugs.push(slug);
    }

    if (articleSlugs.length > 1) {
      problems.push(
        `Post PRs may only add or modify one article under ${ARTICLES_PREFIX}<slug>.md (found ${articleSlugs.length}: ${articleSlugs.join(', ')}).`,
      );
    } else if (articleSlugs.length === 0 && nonArticleChanges.length === 0) {
      problems.push(`Post PRs must add or modify one article under ${ARTICLES_PREFIX}<slug>.md.`);
    }

    const expectedSlug = articleSlugs.length === 1 ? articleSlugs[0] : null;

    for (const change of nonArticleChanges) {
      if (change.status !== 'A' && change.status !== 'M') {
        problems.push(
          `Path "${change.path}" (${change.status}) is not allowed in a post PR. Only adding or modifying one article and its images is allowed.`,
        );
        continue;
      }

      if (!change.path.startsWith(POST_IMAGES_PREFIX)) {
        problems.push(
          `Path "${change.path}" is not allowed in a post PR. Allowed: one ${ARTICLES_PREFIX}<slug>.md and images under ${POST_IMAGES_PREFIX}<slug>/.`,
        );
        continue;
      }

      const rel = change.path.slice(POST_IMAGES_PREFIX.length);
      const parts = rel.split('/');
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        problems.push(
          `Path "${change.path}" is not allowed: post images must live directly inside ${POST_IMAGES_PREFIX}<slug>/<file> with no nested directories.`,
        );
        continue;
      }

      const [imgSlug, imgFile] = parts;
      if (!ALLOWED_IMAGE_EXT_RE.test(imgFile)) {
        problems.push(
          `Path "${change.path}" has an unsupported image extension. Allowed: .jpg, .jpeg, .png, .webp, .avif (no .svg).`,
        );
        continue;
      }

      if (!expectedSlug) {
        problems.push(
          `Path "${change.path}" is not allowed without a single matching article ${ARTICLES_PREFIX}${imgSlug}.md in the same PR.`,
        );
        continue;
      }

      if (imgSlug !== expectedSlug) {
        problems.push(
          `Path "${change.path}" does not match article slug "${expectedSlug}". Images must live under ${POST_IMAGES_PREFIX}${expectedSlug}/.`,
        );
      }
    }

    return problems;
  }

  return problems;
}

function extractSections(body) {
  const sections = new Map();
  const lines = String(body ?? '').split(/\r?\n/);
  let currentHeading = null;
  let buffer = [];

  for (const line of lines) {
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (match) {
      if (currentHeading !== null) {
        sections.set(currentHeading, buffer.join('\n'));
      }
      currentHeading = match[1].toLowerCase();
      buffer = [];
    } else if (currentHeading !== null) {
      buffer.push(line);
    }
  }
  if (currentHeading !== null) {
    sections.set(currentHeading, buffer.join('\n'));
  }

  return sections;
}

function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, '').trim();
}

export function checkPrBody(body) {
  const problems = [];
  const sections = extractSections(body);

  for (const heading of ['What changed', 'Where the facts come from']) {
    const rawSection = sections.get(heading.toLowerCase());
    if (rawSection === undefined) {
      problems.push(`PR body is missing required "## ${heading}" section. ${TEMPLATE_HINT}`);
    } else if (!stripHtmlComments(rawSection)) {
      problems.push(`PR body section "## ${heading}" must not be empty. ${TEMPLATE_HINT}`);
    }
  }

  const checklistSection = sections.get('checklist');
  if (checklistSection === undefined) {
    problems.push(`PR body is missing required "## Checklist" section. ${TEMPLATE_HINT}`);
  } else {
    const cleaned = stripHtmlComments(checklistSection);
    const unticked = cleaned.match(/^\s*[-*]\s+\[\s\]/gm) ?? [];
    const ticked = cleaned.match(/^\s*[-*]\s+\[[xX]\]/gm) ?? [];
    if (ticked.length === 0 && unticked.length === 0) {
      problems.push(`PR body "## Checklist" must contain ticked checklist items. ${TEMPLATE_HINT}`);
    } else if (unticked.length > 0) {
      problems.push(
        `PR body "## Checklist" has ${unticked.length} unticked box(es). Tick every box before merge. ${TEMPLATE_HINT}`,
      );
    }
  }

  return problems;
}

function hasDraftFrontMatter(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content);
  if (!fmMatch) return false;
  return /^\s*status\s*:\s*['"]?draft['"]?\s*(?:#.*)?$/m.test(fmMatch[1]);
}

export function checkPublishState(body, { kind, articleFiles } = {}) {
  if (kind !== 'post') {
    return [];
  }

  const sections = extractSections(body);
  const rawSection = sections.get('draft or live');
  if (rawSection === undefined) {
    return [`PR body is missing required "## Draft or live" section. ${TEMPLATE_HINT}`];
  }

  const answer = stripHtmlComments(rawSection).trim().toLowerCase();
  if (answer !== 'draft' && answer !== 'live') {
    return [`PR body "## Draft or live" must be exactly "draft" or "live". ${TEMPLATE_HINT}`];
  }

  const problems = [];
  for (const entry of articleFiles ?? []) {
    const filePath = typeof entry === 'string' ? entry : entry?.path;
    if (!filePath || !extractArticleSlug(filePath)) continue;
    if (typeof entry === 'object' && entry.status !== 'A' && entry.status !== 'M') continue;

    let stat;
    try {
      stat = fs.lstatSync(filePath);
    } catch {
      continue;
    }
    if (!stat.isFile()) continue;

    const isDraft = hasDraftFrontMatter(filePath);
    if (answer === 'draft' && !isDraft) {
      problems.push(
        `PR body "## Draft or live" is "draft", but "${filePath}" does not have "status: draft" in its YAML front matter.`,
      );
    } else if (answer === 'live' && isDraft) {
      problems.push(
        `PR body "## Draft or live" is "live", but "${filePath}" has "status: draft" in its YAML front matter.`,
      );
    }
  }

  return problems;
}

function isValidBaseRef(ref) {
  if (!ref || ref.startsWith('-') || ref.includes('..')) {
    return false;
  }
  return BASE_REF_RE.test(ref);
}

function runContentTests(changedSlugs) {
  if (process.env.CONTENT_CHECK_SKIP_TESTS === '1') {
    return 0;
  }
  const res = spawnSync('pnpm', ['exec', 'vitest', 'run', 'src/test/contentIntake'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      CONTENT_CHANGED_ARTICLES: changedSlugs.join(','),
    },
  });
  return res.status ?? 1;
}

export function main() {
  const headRef = (process.env.CONTENT_PR_HEAD_REF ?? '').trim();
  const baseRef = (process.env.CONTENT_PR_BASE_REF ?? '').trim();
  const prBody = process.env.PR_BODY ?? '';

  let kind = null;
  try {
    kind = classifyBranch(headRef);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`- ${msg}`);
    process.exit(1);
  }

  if (kind === null) {
    console.log('Not a content PR: only the normal checks apply.');
  }

  if (!baseRef) {
    console.log('CONTENT_PR_BASE_REF is not set: skipping PR diff and body guard.');
    process.exit(runContentTests([]));
  }

  if (!isValidBaseRef(baseRef)) {
    console.error(`- Invalid CONTENT_PR_BASE_REF "${baseRef}".`);
    process.exit(1);
  }

  const diff = spawnSync('git', ['diff', '--name-status', '-M', `${baseRef}...HEAD`], {
    encoding: 'utf8',
  });
  if (diff.status !== 0) {
    console.error(`- git diff failed: ${(diff.stderr ?? '').trim()}`);
    process.exit(1);
  }

  const changes = parseNameStatus(diff.stdout);

  if (kind !== null) {
    const rawDiff = spawnSync('git', ['diff', '--raw', '-M', `${baseRef}...HEAD`], {
      encoding: 'utf8',
    });
    if (rawDiff.status !== 0) {
      console.error(`- git diff --raw failed: ${(rawDiff.stderr ?? '').trim()}`);
      process.exit(1);
    }

    const unsafeModeProblems = findUnsafeModes(rawDiff.stdout).map(({ path: filePath, mode }) => {
      const label = mode === '120000' ? 'symlink' : 'submodule';
      return `Path "${filePath}" has disallowed git mode ${mode} (${label}). Symlinks and submodules are not allowed in content PRs.`;
    });

    const articleFiles = changes
      .filter((c) => (c.status === 'A' || c.status === 'M') && c.path.startsWith(ARTICLES_PREFIX))
      .map((c) => c.path);

    const problems = [
      ...unsafeModeProblems,
      ...checkChangedFiles({ kind, changes }),
      ...checkPrBody(prBody),
      ...checkPublishState(prBody, { kind, articleFiles }),
    ];

    if (problems.length > 0) {
      for (const problem of problems) {
        console.error(`- ${problem}`);
      }
      process.exit(1);
    }
  }

  const slugs = changedArticleSlugs(changes);
  if (slugs.length > 0) {
    console.log(`Changed articles: ${slugs.join(',')}`);
  }
  process.exit(runContentTests(slugs));
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main();
}
