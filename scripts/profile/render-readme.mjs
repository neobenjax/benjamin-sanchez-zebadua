// Renders the GitHub profile README from benjaminsz.com site data and pinned GitHub repos.
// Generates deterministic markdown only; publishing to the profile repo is not done here.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import matter from 'gray-matter';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WEBSITE_URL = 'https://benjaminsz.com';
const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql';
const HEADER_COMMENT =
  '<!-- Generated from benjaminsz.com site data and pinned GitHub repos by scripts/profile/render-readme.mjs. Do not edit by hand. -->';

const PINNED_REPOS_QUERY = `query($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: [REPOSITORY]) {
      nodes {
        ... on Repository {
          name
          url
          description
          isPrivate
          primaryLanguage {
            name
          }
        }
      }
    }
  }
}`;

const MATTER_OPTIONS = {
  engines: {
    js: () => ({}),
    javascript: () => ({}),
    coffee: () => ({}),
  },
};

const CARD_DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})/;
const SAFE_SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned
    .replace(/\\/g, '\\\\')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/</g, '\\<')
    .replace(/>/g, '\\>')
    .replace(/`/g, '\\`')
    .replace(/\*/g, '\\*');
}

function sanitizeUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/[\x00-\x1f\x7f]/g, '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.href
      .replace(/\(/g, '%28')
      .replace(/\)/g, '%29')
      .replace(/ /g, '%20')
      .replace(/\\/g, '%5C');
  } catch {
    return null;
  }
}

function isHttpsGithubUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'github.com' &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

function truncateDescription(text, maxLength = 200) {
  if (!text || text.length <= maxLength) return text;
  const limit = maxLength - 3;
  const head = text.slice(0, limit + 1);
  const lastSpace = head.lastIndexOf(' ');
  let cut = lastSpace > 0 ? head.slice(0, lastSpace) : text.slice(0, limit);
  cut = cut.trimEnd();
  let trailingBackslashes = 0;
  for (let i = cut.length - 1; i >= 0 && cut[i] === '\\'; i -= 1) {
    trailingBackslashes += 1;
  }
  if (trailingBackslashes % 2 === 1) {
    cut = cut.slice(0, -1);
  }
  return `${cut}...`;
}

function normalizeDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return '';
}

function sanitizeLinkedinUrl(value) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:' && (host === 'linkedin.com' || host.endsWith('.linkedin.com'))) {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export async function fetchPinnedRepos({
  token,
  login = 'neobenjax',
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('GitHub token is required to fetch pinned repositories');
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('A fetch implementation is required to fetch pinned repositories');
  }

  const response = await fetchImpl(GITHUB_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      'Content-Type': 'application/json',
      Accept: 'application/vnd.github+json',
    },
    body: JSON.stringify({
      query: PINNED_REPOS_QUERY,
      variables: { login },
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL request failed with status ${response.status}`);
  }

  const payload = await response.json();

  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    const messages = payload.errors
      .map((err) => (typeof err?.message === 'string' ? err.message : 'Unknown GraphQL error'))
      .join('; ');
    throw new Error(`GitHub GraphQL returned errors: ${messages}`);
  }

  const user = payload?.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" was not found`);
  }

  const nodes = Array.isArray(user.pinnedItems?.nodes) ? user.pinnedItems.nodes : [];
  const repos = [];

  for (const node of nodes) {
    if (!node || node.isPrivate === true) continue;
    if (typeof node.name !== 'string' || node.name.trim() === '') continue;
    if (!isHttpsGithubUrl(node.url)) continue;

    repos.push({
      name: node.name,
      url: node.url,
      description: typeof node.description === 'string' ? node.description : '',
      language: typeof node.primaryLanguage?.name === 'string' ? node.primaryLanguage.name : null,
    });
  }

  if (repos.length === 0) {
    throw new Error(`No usable public pinned repositories found for "${login}"`);
  }

  return repos;
}

export function selectProjects(projects) {
  return Array.isArray(projects) ? projects.slice(0, 6) : [];
}

export function selectArticles(articles) {
  return Array.isArray(articles) ? articles.slice(0, 3) : [];
}

export async function loadProfileInputs(rootDir = REPO_ROOT, options = {}) {
  const articlesDir = options.articlesDir ?? path.join(rootDir, 'content', 'articles');
  const pinnedRepos = Array.isArray(options.pinnedRepos) ? options.pinnedRepos : [];

  const [siteMod, postsMod] = await Promise.all([
    import(pathToFileURL(path.join(rootDir, 'src', 'data', 'site.ts')).href),
    import(pathToFileURL(path.join(rootDir, 'src', 'data', 'posts.ts')).href),
  ]);

  const { SITE } = siteMod;
  const site = {
    name: SITE.name,
    headline: SITE.headline,
    support: SITE.support,
    linkedin: SITE.linkedin,
  };

  const latestPosts = Array.isArray(postsMod.LATEST_POSTS) ? postsMod.LATEST_POSTS : [];

  const mdEntries = [];
  const importedLinkedinUrls = new Set();

  if (fs.existsSync(articlesDir)) {
    const entries = fs.readdirSync(articlesDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      const slug = entry.name.replace(/\.md$/, '');
      if (!SAFE_SLUG.test(slug)) continue;
      const filePath = path.join(articlesDir, entry.name);
      const raw = fs.readFileSync(filePath, 'utf8');
      const { data } = matter(raw, MATTER_OPTIONS);

      if (data.authorship === 'needs-verification') continue;
      if (data.status === 'draft') continue;

      const date = normalizeDate(data.date);
      if (!date) continue;

      const linkedinUrl = sanitizeLinkedinUrl(data.linkedinUrl);
      if (linkedinUrl) {
        importedLinkedinUrls.add(linkedinUrl);
      }

      const title =
        typeof data.title === 'string' && data.title.trim() !== '' ? data.title : slug;
      const source = data.source === 'linkedin' ? 'linkedin' : 'site';

      mdEntries.push({
        slug,
        title,
        date,
        url: `${WEBSITE_URL}/articles/${slug}`,
        source,
      });
    }
  }

  const cardEntries = [];
  for (const card of latestPosts) {
    const match = CARD_DATE_PREFIX.exec(card.id);
    if (!match) continue;
    if (importedLinkedinUrls.has(card.url)) continue;

    cardEntries.push({
      slug: card.id,
      title: card.title,
      date: match[1],
      url: card.url,
      source: 'linkedin',
    });
  }

  const articles = [...mdEntries, ...cardEntries]
    .sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug))
    .map(({ title, url, source }) => ({ title, url, source }));

  return { site, projects: pinnedRepos, articles };
}

export function renderProfileReadme({ site, projects, articles }) {
  const lines = [
    HEADER_COMMENT,
    '',
    `# ${sanitizeText(site.name)}`,
    '',
    `**${sanitizeText(site.headline)}**`,
    '',
    sanitizeText(site.support),
    '',
    '## Current projects',
    '',
  ];

  for (const project of selectProjects(projects)) {
    const name = sanitizeText(project?.name);
    const safeUrl = sanitizeUrl(project?.url);
    const titlePart = safeUrl ? `**[${name}](${safeUrl})**` : `**${name}**`;
    const rawDesc = sanitizeText(project?.description);
    const descPart = truncateDescription(rawDesc, 200);
    const summaryLine = descPart ? `- ${titlePart}, ${descPart}` : `- ${titlePart}`;
    lines.push(summaryLine);

    const language = sanitizeText(project?.language);
    if (language) {
      lines.push(`  Stack: ${language}`);
    }
  }

  lines.push('', '## Recent writing', '');

  const validArticles = (Array.isArray(articles) ? articles : [])
    .map((article) => ({
      title: sanitizeText(article?.title),
      url: sanitizeUrl(article?.url),
    }))
    .filter((article) => article.title && article.url);

  for (const article of selectArticles(validArticles)) {
    lines.push(`- [${article.title}](${article.url})`);
  }

  lines.push('', '## Contact', '', `- Website: ${WEBSITE_URL}`);

  const safeLinkedin = sanitizeUrl(site.linkedin);
  if (safeLinkedin) {
    lines.push(`- LinkedIn: ${safeLinkedin}`);
  }

  return `${lines.join('\n')}\n`;
}

function parseArgs(argv) {
  let outPath = null;
  let checkPath = null;
  let pinsFilePath = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) return { error: 'Missing path for --out' };
      outPath = next;
      i += 1;
    } else if (arg === '--check') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) return { error: 'Missing path for --check' };
      checkPath = next;
      i += 1;
    } else if (arg === '--pins-file') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) return { error: 'Missing path for --pins-file' };
      pinsFilePath = next;
      i += 1;
    } else {
      return { error: `Unknown flag: ${arg}` };
    }
  }

  if (outPath && checkPath) {
    return { error: 'Cannot use --out and --check together' };
  }

  return { outPath, checkPath, pinsFilePath };
}

async function runCli() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.error) {
    process.stderr.write(`${parsed.error}\n`);
    process.exit(2);
  }

  let pinnedRepos;
  if (parsed.pinsFilePath) {
    const resolvedPins = path.resolve(process.cwd(), parsed.pinsFilePath);
    const rawPins = fs.readFileSync(resolvedPins, 'utf8');
    const data = JSON.parse(rawPins);
    if (!Array.isArray(data)) {
      throw new Error(`Expected JSON array in ${parsed.pinsFilePath}`);
    }
    pinnedRepos = data;
  } else {
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
    if (!token.trim()) {
      process.stderr.write(
        'Missing GitHub token: set GITHUB_TOKEN or GH_TOKEN, or pass --pins-file PATH for offline rendering.\n',
      );
      process.exit(1);
    }
    pinnedRepos = await fetchPinnedRepos({ token });
  }

  const inputs = await loadProfileInputs(REPO_ROOT, { pinnedRepos });
  const text = renderProfileReadme(inputs);

  if (parsed.outPath) {
    const resolvedOut = path.resolve(process.cwd(), parsed.outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, text, 'utf8');
    return;
  }

  if (parsed.checkPath) {
    const resolvedCheck = path.resolve(process.cwd(), parsed.checkPath);
    if (!fs.existsSync(resolvedCheck)) {
      process.stderr.write(`profile README check failed: ${parsed.checkPath} is missing\n`);
      process.exit(1);
    }
    const existing = fs.readFileSync(resolvedCheck, 'utf8');
    if (existing !== text) {
      process.stderr.write(
        `profile README check failed: ${parsed.checkPath} is out of date, run pnpm profile:readme --out ${parsed.checkPath}\n`,
      );
      process.exit(1);
    }
    return;
  }

  process.stdout.write(text);
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  runCli().catch((err) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}
