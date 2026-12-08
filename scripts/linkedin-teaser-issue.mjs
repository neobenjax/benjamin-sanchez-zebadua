/**
 * SIDE 54 follow-up: opens a GitHub issue labelled `linkedin-teaser`
 * containing a LinkedIn teaser draft when a new article is merged.
 * Drafts only. Never posts anywhere.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTICLES_DIR, CANONICAL_ORIGIN, main as teaserMain } from './linkedin-teaser.mjs';

export const ARTICLES_PREFIX = 'content/articles/';
export const LABEL = 'linkedin-teaser';
export const API_ORIGIN = 'https://api.github.com';

const SAFE_SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const SHA_RE = /^[0-9a-f]{40}$/;
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const LABEL_COLOR = 'FBCA04';
const LABEL_DESCRIPTION = 'LinkedIn teaser draft for a new article. Draft only, nothing is posted.';
const MAX_ISSUE_PAGES = 20;
const PER_PAGE = 100;
const MAX_ERROR_MESSAGE_CHARS = 300;

function formatApiError(res) {
  const status = res?.status;
  const rawMessage = typeof res?.json?.message === 'string' ? res.json.message.trim() : '';
  if (!rawMessage) {
    return `HTTP ${status}`;
  }
  const message =
    rawMessage.length > MAX_ERROR_MESSAGE_CHARS ? rawMessage.slice(0, MAX_ERROR_MESSAGE_CHARS) : rawMessage;
  return `HTTP ${status}: ${message}`;
}

export function addedArticleSlugs(nameStatusText) {
  if (typeof nameStatusText !== 'string' || nameStatusText.trim() === '') {
    return [];
  }

  const slugs = new Set();
  for (const line of nameStatusText.split(/\r?\n/)) {
    if (!line) continue;
    const parts = line.split('\t');
    if (parts.length !== 2 || parts[0] !== 'A') continue;

    const filePath = parts[1];
    if (!filePath.startsWith(ARTICLES_PREFIX)) continue;

    const fileName = filePath.slice(ARTICLES_PREFIX.length);
    if (fileName.includes('/')) continue;
    if (!fileName.endsWith('.md') || fileName === 'README.md') continue;

    const slug = fileName.slice(0, -3);
    if (!SAFE_SLUG_RE.test(slug)) continue;

    slugs.add(slug);
  }

  return [...slugs].sort();
}

export function markerFor(slug) {
  return `<!-- linkedin-teaser:slug=${slug} -->`;
}

export function issueTitle(slug) {
  return `LinkedIn teaser draft: ${slug}`;
}

export function buildIssueBody({ slug, draft }) {
  const content = String(draft ?? '').replace(/\n$/, '');
  const backtickRuns = content.match(/`+/g) ?? [];
  const maxRun = backtickRuns.reduce((max, run) => Math.max(max, run.length), 0);
  const fence = '`'.repeat(Math.max(3, maxRun + 1));

  return [
    markerFor(slug),
    '',
    'This is a draft only and nothing has been posted. Benjamin reviews it and publishes it himself.',
    '',
    `Article: ${CANONICAL_ORIGIN}/articles/${slug}`,
    '',
    fence,
    content,
    fence,
    '',
  ].join('\n');
}

export function generateDraft(slug, io = {}) {
  let out = '';
  let err = '';
  const code = teaserMain([slug], {
    stdout: (s) => {
      out += s;
    },
    stderr: (s) => {
      err += s;
    },
    articlesDir: io.articlesDir ?? ARTICLES_DIR,
  });

  if (code === 0) {
    return { ok: true, draft: out };
  }
  return { ok: false, reason: err.trim() };
}

export function createApi(options) {
  const { token, repo, fetchImpl = globalThis.fetch } = options ?? {};

  if (typeof repo !== 'string' || !REPO_RE.test(repo)) {
    throw new Error(`Invalid repository name: "${String(repo)}"`);
  }
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('Missing GitHub token.');
  }

  const requiredPrefix = `/repos/${repo}/`;

  function redact(text) {
    return String(text).split(token).join('[REDACTED]');
  }

  function resolveUrl(apiPath) {
    if (typeof apiPath !== 'string' || !apiPath.startsWith(requiredPrefix)) {
      throw new Error(`Disallowed GitHub API path: ${String(apiPath)}`);
    }
    const parsed = new URL(apiPath, API_ORIGIN);
    if (parsed.origin !== API_ORIGIN || !parsed.pathname.startsWith(requiredPrefix)) {
      throw new Error(`Disallowed GitHub API path: ${apiPath}`);
    }
    return parsed.href;
  }

  async function request(method, apiPath, body) {
    const url = resolveUrl(apiPath);
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'benjaminsz-linkedin-teaser-issue',
    };
    const init = { method, headers };
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body ?? {});
    }

    let res;
    try {
      res = await fetchImpl(url, init);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(redact(msg));
    }

    let json = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }

    return { status: res.status, json };
  }

  return {
    repo,
    get: (apiPath) => request('GET', apiPath),
    post: (apiPath, body) => request('POST', apiPath, body),
  };
}

export async function ensureLabel(api) {
  const getRes = await api.get(`/repos/${api.repo}/labels/${encodeURIComponent(LABEL)}`);
  if (getRes.status === 200) {
    return;
  }
  if (getRes.status === 404) {
    const postRes = await api.post(`/repos/${api.repo}/labels`, {
      name: LABEL,
      color: LABEL_COLOR,
      description: LABEL_DESCRIPTION,
    });
    if (postRes.status < 200 || postRes.status >= 300) {
      throw new Error(`Failed to create label ${LABEL}: ${formatApiError(postRes)}`);
    }
    return;
  }
  throw new Error(`Failed to check label ${LABEL}: ${formatApiError(getRes)}`);
}

export async function findExistingIssue(api, slug) {
  const marker = markerFor(slug);

  for (let page = 1; page <= MAX_ISSUE_PAGES; page += 1) {
    const res = await api.get(
      `/repos/${api.repo}/issues?labels=${encodeURIComponent(LABEL)}&state=all&per_page=${PER_PAGE}&page=${page}`,
    );
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Failed to list issues: ${formatApiError(res)}`);
    }
    const items = Array.isArray(res.json) ? res.json : [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      if ('pull_request' in item && item.pull_request) continue;
      if (typeof item.body === 'string' && item.body.includes(marker)) {
        return item;
      }
    }
    if (items.length < PER_PAGE) {
      return null;
    }
  }

  throw new Error(`Exceeded issue search page limit (${MAX_ISSUE_PAGES} pages) while checking ${slug}`);
}

export async function processSlugs({ slugs, api, articlesDir, dryRun = false, log = () => {} }) {
  const created = [];
  const skipped = [];
  const existing = [];
  const failures = [];
  let labelEnsured = false;

  for (const slug of slugs) {
    const result = generateDraft(slug, { articlesDir });
    if (!result.ok) {
      log(`skip ${slug}: ${result.reason}`);
      skipped.push({ slug, reason: result.reason });
      continue;
    }

    const title = issueTitle(slug);
    const body = buildIssueBody({ slug, draft: result.draft });

    if (dryRun) {
      log(`${title}\n\n${body}`);
      continue;
    }

    try {
      const found = await findExistingIssue(api, slug);
      if (found) {
        log(`exists ${slug}: #${found.number}`);
        existing.push(slug);
        continue;
      }

      if (!labelEnsured) {
        await ensureLabel(api);
        labelEnsured = true;
      }

      const postRes = await api.post(`/repos/${api.repo}/issues`, {
        title,
        body,
        labels: [LABEL],
      });
      if (postRes.status < 200 || postRes.status >= 300) {
        throw new Error(`Failed to create issue for ${slug}: ${formatApiError(postRes)}`);
      }
      log(`created ${slug}: #${postRes.json?.number}`);
      created.push(slug);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      failures.push({ slug, message });
    }
  }

  if (failures.length > 0) {
    const details = failures.map((f) => `Failed for ${f.slug}: ${f.message}`).join('; ');
    throw new Error(details);
  }

  return { created, skipped, existing };
}

export function listAddedFiles({ before = '', sha, cwd, spawn = spawnSync }) {
  if (typeof sha !== 'string' || !SHA_RE.test(sha)) {
    throw new Error(`Invalid commit SHA: "${String(sha)}"`);
  }
  const normalizedBefore = before ?? '';
  if (typeof normalizedBefore !== 'string' || (normalizedBefore !== '' && !SHA_RE.test(normalizedBefore))) {
    throw new Error(`Invalid before SHA: "${String(before)}"`);
  }

  const runGit = (args) => spawn('git', args, { cwd, encoding: 'utf8' });

  let base = '';
  if (normalizedBefore !== '' && !/^0+$/.test(normalizedBefore)) {
    const checkBefore = runGit(['cat-file', '-e', `${normalizedBefore}^{commit}`]);
    if (checkBefore.status === 0) {
      base = normalizedBefore;
    }
  }

  if (!base) {
    const fallback = `${sha}^`;
    const checkFallback = runGit(['cat-file', '-e', `${fallback}^{commit}`]);
    if (checkFallback.status !== 0) {
      return '';
    }
    base = fallback;
  }

  const diff = runGit(['diff', '--name-status', '--find-renames', base, sha, '--', 'content/articles']);
  if (diff.status !== 0) {
    if (diff.error) throw diff.error;
    throw new Error(`git diff failed: ${(diff.stderr ?? '').trim()}`);
  }
  return diff.stdout ?? '';
}

export async function cli(argv = [], env = process.env, io = {}) {
  const stdout = io.stdout ?? ((s) => process.stdout.write(s));
  const stderr = io.stderr ?? ((s) => process.stderr.write(s));
  const cwd = io.cwd ?? process.cwd();
  const articlesDir = io.articlesDir ?? (io.cwd ? path.join(cwd, 'content', 'articles') : ARTICLES_DIR);
  const token = env?.GITHUB_TOKEN ?? '';

  const redact = (msg) => (token ? String(msg).split(token).join('[REDACTED]') : String(msg));

  try {
    let dryRun = false;
    for (const arg of argv) {
      if (arg === '--dry-run') {
        dryRun = true;
      } else {
        throw new Error(`Unknown option: ${arg}`);
      }
    }

    const diffText = listAddedFiles({
      before: env?.BEFORE_SHA ?? '',
      sha: env?.AFTER_SHA ?? '',
      cwd,
      spawn: io.spawn,
    });
    const slugs = addedArticleSlugs(diffText);

    if (slugs.length === 0) {
      stdout('no new articles\n');
      return 0;
    }

    const api = dryRun
      ? null
      : createApi({
          token,
          repo: env?.GITHUB_REPOSITORY ?? '',
          fetchImpl: io.fetchImpl,
        });

    await processSlugs({
      slugs,
      api,
      articlesDir,
      dryRun,
      log: (line) => stdout(`${line}\n`),
    });
    return 0;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    stderr(`Error: ${redact(message)}\n`);
    return 1;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  cli(process.argv.slice(2), process.env).then((code) => {
    process.exitCode = code;
  });
}
