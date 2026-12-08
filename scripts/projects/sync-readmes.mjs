#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');
const PROJECTS_TS_PATH = path.join(ROOT_DIR, 'src/data/projects.ts');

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

async function defaultWriteFile(filePath, content) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf8');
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
 * and writes `content/projects/<slug>/README.md` and `meta.json`.
 * On any failure, logs a warning and leaves existing files untouched.
 */
export async function syncProject(
  { slug, owner, repo },
  {
    fetchImpl = fetch,
    writeFile = defaultWriteFile,
    now = () => new Date(),
    token = process.env.GITHUB_TOKEN ?? '',
    rootDir = ROOT_DIR,
    warn = console.warn,
  } = {},
) {
  const baseUrl = `https://api.github.com/repos/${owner}/${repo}`;

  try {
    const repoRes = await fetchImpl(baseUrl, {
      headers: buildHeaders('application/vnd.github+json', token),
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
    });
    if (!commitRes.ok) {
      throw new Error(`commit request failed with status ${commitRes.status}`);
    }
    const commitData = await commitRes.json();
    const sha = typeof commitData?.sha === 'string' ? commitData.sha : '';
    if (!/^[0-9a-f]{40}$/i.test(sha)) {
      throw new Error('commit response did not include a 40-hex sha');
    }

    const readmeRes = await fetchImpl(`${baseUrl}/readme`, {
      headers: buildHeaders('application/vnd.github.raw', token),
    });
    if (!readmeRes.ok) {
      throw new Error(`readme request failed with status ${readmeRes.status}`);
    }
    const readmeBody = await readmeRes.text();

    const projectDir = path.join(rootDir, 'content', 'projects', slug);
    const meta = {
      repo: `${owner}/${repo}`,
      branch,
      sha,
      fetchedAt: now().toISOString(),
    };

    await writeFile(path.join(projectDir, 'README.md'), readmeBody);
    await writeFile(path.join(projectDir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);

    return { ok: true, slug, meta };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    warn(`[sync-readmes] Skipping ${slug} (${owner}/${repo}): ${message}. Existing snapshot kept.`);
    return { ok: false, slug, error: message };
  }
}

async function main() {
  const tsSource = await fs.readFile(PROJECTS_TS_PATH, 'utf8');
  const repos = parseProjectRepos(tsSource);
  if (repos.length === 0) {
    console.error('[sync-readmes] No GitHub project repos found in src/data/projects.ts');
    process.exit(1);
  }

  let failed = 0;
  for (const entry of repos) {
    const result = await syncProject(entry);
    if (result.ok) {
      console.log(`[sync-readmes] Synced ${entry.slug} (${entry.owner}/${entry.repo} @ ${result.meta.sha.slice(0, 7)})`);
    } else {
      failed += 1;
    }
  }

  if (failed > 0) {
    console.error(`[sync-readmes] ${failed} of ${repos.length} repo(s) failed to sync.`);
    process.exit(1);
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  await main();
}
