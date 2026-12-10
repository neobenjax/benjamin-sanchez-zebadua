#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');
const FETCH_TIMEOUT_MS = 20000;

const OBJECT_BLOCK_RE = /\{[^{}]*\}/g;
const ID_RE = /\bid\s*:\s*['"]([^'"]+)['"]/;
const GITHUB_HREF_RE = /\bhref\s*:\s*['"]https:\/\/github\.com\/([^/'"]+)\/([^/'"]+?)(?:\.git)?\/?['"]/;

/**
 * Extracts `{ slug, owner, repo }` entries from `src/data/projects.ts` source text.
 * Entries without a GitHub `href` are skipped.
 */
export function parseProjectRepos(tsSource) {
  const arrayStart = tsSource.indexOf('TOP_PROJECTS');
  const body = arrayStart >= 0 ? tsSource.slice(arrayStart) : tsSource;
  const repos = [];

  for (const match of body.matchAll(OBJECT_BLOCK_RE)) {
    const block = match[0];
    const idMatch = ID_RE.exec(block);
    const hrefMatch = GITHUB_HREF_RE.exec(block);
    if (!idMatch || !hrefMatch) continue;
    repos.push({
      slug: idMatch[1],
      owner: hrefMatch[1],
      repo: hrefMatch[2],
    });
  }

  return repos;
}

async function defaultReadFile(filePath) {
  return fs.readFile(filePath, 'utf8');
}

async function defaultWriteFile(filePath, content) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf8');
}

async function defaultFileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readOptionalText(readFile, filePath) {
  try {
    const text = await readFile(filePath);
    return typeof text === 'string' ? text : null;
  } catch (error) {
    if (error && typeof error === 'object' && error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

function parseMetaJson(raw) {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildHeaders(accept, token) {
  const headers = {
    Accept: accept,
    'User-Agent': 'benjaminsz-readme-sync',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Fetches default branch, latest commit sha, and raw README for one project repo
 * and writes `content/projects/<slug>/README.md` and `meta.json` when changed.
 * On any failure, logs a warning and leaves existing files untouched.
 */
export async function syncProject(
  { slug, owner, repo },
  {
    fetchImpl = fetch,
    readFile = defaultReadFile,
    writeFile = defaultWriteFile,
    fileExists = defaultFileExists,
    now = () => new Date(),
    token = process.env.GITHUB_TOKEN ?? '',
    rootDir = ROOT_DIR,
    dryRun = false,
    warn = console.warn,
  } = {},
) {
  const baseUrl = `https://api.github.com/repos/${owner}/${repo}`;

  try {
    if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
      throw new Error(`invalid project slug: ${String(slug)}`);
    }
    const projectsRoot = path.resolve(rootDir, 'content', 'projects');
    const projectDir = path.resolve(projectsRoot, slug);
    const rel = path.relative(projectsRoot, projectDir);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`project slug escapes content/projects: ${slug}`);
    }

    const repoRes = await fetchImpl(baseUrl, {
      headers: buildHeaders('application/vnd.github+json', token),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!repoRes.ok) {
      throw new Error(`repo metadata request failed with status ${repoRes.status}`);
    }
    const repoData = await repoRes.json();
    const branch = typeof repoData?.default_branch === 'string' && repoData.default_branch
      ? repoData.default_branch
      : 'main';

    const commitRes = await fetchImpl(`${baseUrl}/commits/${encodeURIComponent(branch)}`, {
      headers: buildHeaders('application/vnd.github+json', token),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!commitRes.ok) {
      throw new Error(`commit request failed with status ${commitRes.status}`);
    }
    const commitData = await commitRes.json();
    const sha = typeof commitData?.sha === 'string' ? commitData.sha : '';
    if (!/^[0-9a-f]{40}$/i.test(sha)) {
      throw new Error('commit response did not include a 40-hex sha');
    }
    const rawCommitDate = commitData?.commit?.committer?.date;
    const committedAt =
      typeof rawCommitDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(rawCommitDate) &&
      !Number.isNaN(Date.parse(rawCommitDate))
        ? rawCommitDate
        : undefined;

    const readmeRes = await fetchImpl(`${baseUrl}/readme`, {
      headers: buildHeaders('application/vnd.github.raw', token),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!readmeRes.ok) {
      throw new Error(`readme request failed with status ${readmeRes.status}`);
    }
    const readmeBody = await readmeRes.text();

    const readmePath = path.join(projectDir, 'README.md');
    const metaPath = path.join(projectDir, 'meta.json');
    const overridePath = path.join(projectDir, 'override.md');

    const [existingReadme, existingMetaRaw, hasOverride] = await Promise.all([
      readOptionalText(readFile, readmePath),
      readOptionalText(readFile, metaPath),
      fileExists(overridePath),
    ]);

    const existingMeta = parseMetaJson(existingMetaRaw);
    const repoName = `${owner}/${repo}`;
    const isUnchanged =
      existingReadme !== null &&
      existingMeta !== null &&
      existingReadme === readmeBody &&
      existingMeta.repo === repoName &&
      existingMeta.branch === branch &&
      existingMeta.sha === sha &&
      (committedAt === undefined || existingMeta.committedAt === committedAt);

    if (isUnchanged) {
      return {
        ok: true,
        status: 'unchanged',
        slug,
        repo: repoName,
        meta: existingMeta,
        hasOverride,
      };
    }

    const meta = {
      repo: repoName,
      branch,
      sha,
      ...(committedAt !== undefined ? { committedAt } : {}),
      fetchedAt: now().toISOString(),
    };

    if (dryRun) {
      return {
        ok: true,
        status: 'would-update',
        slug,
        repo: repoName,
        meta,
        hasOverride,
      };
    }

    await writeFile(readmePath, readmeBody);
    await writeFile(metaPath, `${JSON.stringify(meta, null, 2)}\n`);

    return {
      ok: true,
      status: 'updated',
      slug,
      repo: repoName,
      meta,
      hasOverride,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    warn(`[sync-readmes] Skipping ${slug} (${owner}/${repo}): ${message}. Existing snapshot kept.`);
    return {
      ok: false,
      status: 'failed',
      slug,
      repo: `${owner}/${repo}`,
      error: message,
    };
  }
}

export function parseArgs(argv = [], env = process.env) {
  let dryRun = env?.SYNC_DRY_RUN === '1';
  let summaryPath = '';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--summary') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Usage: --summary requires a file path argument');
      }
      summaryPath = next;
      i += 1;
    } else if (arg.startsWith('--summary=')) {
      const value = arg.slice('--summary='.length);
      if (!value || value.startsWith('-')) {
        throw new Error('Usage: --summary= requires a non-empty file path argument');
      }
      summaryPath = value;
    }
  }

  return { dryRun, summaryPath };
}

export function buildSummary({ updated, failed }) {
  const lines = [];
  if (updated.length > 0) {
    lines.push('Updated project snapshots:', '');
    for (const item of updated) {
      const shortSha = item.meta.sha.slice(0, 7);
      lines.push(`- \`${item.slug}\` (\`${item.repo}\` @ \`${shortSha}\`)`);
      if (item.hasOverride) {
        lines.push('  - Note: `override.md` wins over `README.md` on the site and should be re-checked against the new README.');
      }
    }
  }

  if (failed.length > 0) {
    if (lines.length > 0) lines.push('');
    lines.push('Failed projects (existing snapshots kept):', '');
    for (const item of failed) {
      lines.push(`- \`${item.slug}\` (\`${item.repo}\`)`);
    }
  }

  return `${lines.join('\n')}\n`;
}

export async function cli(
  argv = process.argv.slice(2),
  {
    rootDir = ROOT_DIR,
    fetchImpl = fetch,
    readFile = defaultReadFile,
    writeFile = defaultWriteFile,
    fileExists = defaultFileExists,
    now = () => new Date(),
    env = process.env,
    stdout = (s) => process.stdout.write(s),
    stderr = (s) => process.stderr.write(s),
  } = {},
) {
  let parsedArgs;
  try {
    parsedArgs = parseArgs(argv, env);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr(`[sync-readmes] ${message}\n`);
    return 1;
  }
  const { dryRun, summaryPath } = parsedArgs;
  const token = env?.GITHUB_TOKEN ?? '';
  const projectsTsPath = path.join(rootDir, 'src', 'data', 'projects.ts');
  const tsSource = await readFile(projectsTsPath);
  const repos = parseProjectRepos(tsSource);

  if (repos.length === 0) {
    stderr('[sync-readmes] No GitHub project repos found in src/data/projects.ts\n');
    return 1;
  }

  const updated = [];
  const unchanged = [];
  const wouldUpdate = [];
  const failed = [];

  for (const entry of repos) {
    const result = await syncProject(entry, {
      fetchImpl,
      readFile,
      writeFile,
      fileExists,
      now,
      token,
      rootDir,
      dryRun,
      warn: (msg) => stderr(`${msg}\n`),
    });

    if (!result.ok) {
      failed.push(result);
      continue;
    }

    const shortSha = result.meta?.sha ? result.meta.sha.slice(0, 7) : 'unknown';
    stdout(`[sync-readmes] ${result.slug} (${result.repo} @ ${shortSha}): ${result.status}\n`);

    if (result.status === 'updated') updated.push(result);
    else if (result.status === 'would-update') wouldUpdate.push(result);
    else unchanged.push(result);
  }

  if (!dryRun && summaryPath && (updated.length > 0 || failed.length > 0)) {
    const summaryContent = buildSummary({ updated, failed });
    await writeFile(summaryPath, summaryContent);
  }

  if (dryRun) {
    stdout(
      `[sync-readmes] Total: ${wouldUpdate.length} would-update, ${unchanged.length} unchanged, ${failed.length} failed\n`,
    );
  } else {
    stdout(
      `[sync-readmes] Total: ${updated.length} updated, ${unchanged.length} unchanged, ${failed.length} failed\n`,
    );
  }

  if (failed.length > 0) {
    stderr(`[sync-readmes] ${failed.length} of ${repos.length} repo(s) failed to sync.\n`);
    return 1;
  }

  return 0;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const exitCode = await cli();
  process.exit(exitCode);
}
