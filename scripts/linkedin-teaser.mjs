import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const ARTICLES_DIR = path.join(REPO_ROOT, 'content', 'articles');
export const CANONICAL_ORIGIN = 'https://benjaminsz.com';
export const MAX_BODY_CHARS = 400;
export const MAX_POST_CHARS = 3000;

const SAFE_SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const CANONICAL_ARTICLE_URL_RE = /^https:\/\/benjaminsz\.com\/articles\/([A-Za-z0-9][A-Za-z0-9_-]*)\/?$/;

const MATTER_OPTIONS = {
  engines: {
    js: () => ({}),
    javascript: () => ({}),
    coffee: () => ({}),
  },
};

const USAGE_TEXT =
  'Usage: node scripts/linkedin-teaser.mjs <slug-or-url> [--out <path>] [--force] [--dry-run] [--hashtags]';

const BANNED_WORD_PATTERNS = [
  'delv(?:e|es|ed|ing)',
  'testament',
  'tapestry',
  'pivotal',
  'crucial',
  'furthermore',
  'subsequently',
  'seamless',
  'seamlessly',
  'foster(?:s|ed|ing)?',
  'synergy',
  'multifaceted',
  'spearhead(?:ed|ing)?',
  'leverag(?:e|ed|ing)',
  'orchestrat(?:e|ed|ing)',
  'passionate\\s+about',
  'robust',
  'game-changer',
  'paramount',
  'imperative',
  'inundated',
  'ubiquitous',
  'esoteric',
  'discourse',
  'paradigm',
  'interplay',
  'vibrant',
  'underscor(?:e|es|ed|ing)',
  'highlights|highlighted|highlighting',
  'allow\\s+me\\s+to',
  'it\\s+is\\s+worth\\s+noting\\s+that',
  'elevat(?:e|es|ed|ing)',
  'reimagin(?:e|es|ed|ing)',
].map((pattern) => ({
  pattern,
  re: new RegExp(`\\b(?:${pattern})\\b`, 'i'),
}));

function normalizeDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return '';
}

function normalizeWhitespace(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function stripMarkdown(text) {
  return normalizeWhitespace(
    text
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_`]+/g, ''),
  );
}

function isNonParagraphLine(trimmed) {
  return (
    /^#/.test(trimmed) ||
    /^!\[/.test(trimmed) ||
    /^>/.test(trimmed) ||
    /^(?:[-*+]|\d+[.)])\s+/.test(trimmed) ||
    /^\|/.test(trimmed) ||
    /^(?:[-*_]\s*){3,}$/.test(trimmed)
  );
}

function extractBodyParagraphs(markdownBody) {
  const lines = markdownBody.split(/\r?\n/);
  const paragraphs = [];
  let current = [];
  let inFence = false;

  const flush = () => {
    if (current.length > 0) {
      const stripped = stripMarkdown(current.join(' '));
      if (stripped) {
        paragraphs.push(stripped);
      }
      current = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^(?:`{3,}|~{3,})/.test(trimmed)) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (trimmed === '') {
      flush();
      continue;
    }
    if (isNonParagraphLine(trimmed)) {
      flush();
      continue;
    }
    current.push(trimmed);
  }
  flush();

  return paragraphs;
}

function truncateAtSentenceBoundary(text, maxChars) {
  if (text.length <= maxChars) return text;
  const sentences = text.split(/(?<=[.!?])\s+/);
  let acc = sentences[0] ?? '';
  if (acc.length > maxChars) return '';
  for (let i = 1; i < sentences.length; i += 1) {
    const candidate = `${acc} ${sentences[i]}`;
    if (candidate.length > maxChars) break;
    acc = candidate;
  }
  return acc;
}

function formatHashtag(tag) {
  const cleaned = tag.replace(/[^\p{L}\p{N}]/gu, '');
  return cleaned ? `#${cleaned}` : '';
}

export function resolveSlug(input) {
  if (typeof input !== 'string') {
    throw new Error('Article slug or canonical URL must be a string.');
  }
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Article slug or canonical URL cannot be empty.');
  }
  if (SAFE_SLUG_RE.test(trimmed)) {
    return trimmed;
  }
  const match = CANONICAL_ARTICLE_URL_RE.exec(trimmed);
  if (match) {
    return match[1];
  }
  throw new Error(
    `Invalid article identifier "${trimmed}". Give a slug or a canonical URL (${CANONICAL_ORIGIN}/articles/<slug>).`,
  );
}

export function parseArgs(argv = []) {
  let target = null;
  let out = null;
  let force = false;
  let dryRun = false;
  let hashtags = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Option --out requires a file path.');
      }
      out = next;
      i += 1;
    } else if (arg === '--force') {
      force = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--hashtags') {
      hashtags = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      if (target !== null) {
        throw new Error('Give one article only.');
      }
      target = arg;
    }
  }

  if (!target) {
    throw new Error(USAGE_TEXT);
  }

  return { target, out, force, dryRun, hashtags };
}

export function listPublishedSlugs(dir = ARTICLES_DIR) {
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const slugs = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const slug = entry.name.replace(/\.md$/, '');
    if (!SAFE_SLUG_RE.test(slug)) continue;

    const filePath = path.join(dir, entry.name);
    let stat;
    try {
      stat = fs.statSync(filePath);
    } catch {
      continue;
    }
    if (!stat.isFile()) continue;

    const raw = fs.readFileSync(filePath, 'utf8');
    const { data } = matter(raw, MATTER_OPTIONS);

    if (data.authorship === 'needs-verification') continue;
    if (data.status === 'draft') continue;
    if (!normalizeDate(data.date)) continue;

    slugs.push(slug);
  }

  return slugs;
}

export function loadArticle(slug, dir = ARTICLES_DIR) {
  if (typeof slug !== 'string' || !SAFE_SLUG_RE.test(slug)) {
    throw new Error(`Invalid article slug: "${String(slug)}"`);
  }

  const filePath = path.join(dir, `${slug}.md`);
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    throw new Error(`Article not found: ${slug}`);
  }
  if (!stat.isFile()) {
    throw new Error(`Article not found: ${slug}`);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const { data, content } = matter(raw, MATTER_OPTIONS);

  if (data.authorship === 'needs-verification' || data.status === 'draft' || !normalizeDate(data.date)) {
    throw new Error(`Article is not published: ${slug}`);
  }

  const hasLinkedinUrl = typeof data.linkedinUrl === 'string' && data.linkedinUrl.trim() !== '';
  if (data.source === 'linkedin' || hasLinkedinUrl) {
    throw new Error(`Article is already on LinkedIn: ${slug}`);
  }

  const title = typeof data.title === 'string' && data.title.trim() !== '' ? data.title.trim() : slug;
  const summary = typeof data.summary === 'string' ? data.summary.trim() : '';
  const description = typeof data.description === 'string' ? data.description.trim() : '';
  const tags = Array.isArray(data.tags)
    ? data.tags
        .filter((t) => typeof t === 'string')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];
  const body = typeof content === 'string' ? content.trim() : '';

  return { slug, title, summary, description, tags, body };
}

function composeText({ title, body, link, hashtags }) {
  const parts = [title, '', body, '', `Read the full article on my site: ${link}`];
  if (hashtags.length > 0) {
    parts.push('', hashtags.join(' '));
  }
  return `${parts.join('\n')}\n`;
}

export function buildTeaser(article, { hashtags = false } = {}) {
  const title = article.title;
  let body = '';
  if (article.summary) {
    body = article.summary;
  } else if (article.description) {
    body = article.description;
  } else {
    const paragraphs = extractBodyParagraphs(article.body);
    body = truncateAtSentenceBoundary(paragraphs[0] ?? '', MAX_BODY_CHARS);
    if (!body) {
      throw new Error(
        `No short text to use for ${article.slug}: it has no summary or description, and its first paragraph has no sentence under ${MAX_BODY_CHARS} characters. Add a summary to the article front matter.`,
      );
    }
  }

  const link = `${CANONICAL_ORIGIN}/articles/${article.slug}`;
  const builtHashtags = hashtags
    ? (article.tags ?? [])
        .map(formatHashtag)
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const text = composeText({ title, body, link, hashtags: builtHashtags });

  return { text, title, body, link, hashtags: builtHashtags };
}

export function verifyProvenance(article, built) {
  const problems = [];

  if (built.title !== article.title) {
    problems.push('title: built title does not match article title');
  }

  const normalizedBody = normalizeWhitespace(built.body ?? '');
  const exactSources = [article.summary, article.description]
    .flatMap((value) => [normalizeWhitespace(value ?? ''), stripMarkdown(value ?? '')])
    .filter(Boolean);
  const paragraphs = extractBodyParagraphs(article.body ?? '');
  // A paragraph teaser is the paragraph itself, or its first sentences cut at a sentence end.
  const bodyMatchesSource =
    normalizedBody.length > 0 &&
    (exactSources.includes(normalizedBody) ||
      paragraphs.some(
        (paragraph) =>
          paragraph === normalizedBody || (/[.!?]$/.test(normalizedBody) && paragraph.startsWith(`${normalizedBody} `)),
      ));

  if (!bodyMatchesSource) {
    problems.push('body: built body is not grounded in the article text');
  }

  const expectedLink = `${CANONICAL_ORIGIN}/articles/${article.slug}`;
  if (built.link !== expectedLink) {
    problems.push(`link: expected canonical link ${expectedLink}`);
  }

  const expectedText = composeText({
    title: article.title,
    body: built.body ?? '',
    link: expectedLink,
    hashtags: built.hashtags ?? [],
  });
  if (built.text !== expectedText) {
    problems.push('text: the draft has text that is not title, body, canonical link and hashtags');
  }

  const allowedHashtags = new Set((article.tags ?? []).map(formatHashtag).filter(Boolean));
  for (const tag of built.hashtags ?? []) {
    if (!allowedHashtags.has(tag)) {
      problems.push(`hashtag: "${tag}" does not match any article tag`);
    }
  }

  return problems;
}

export function lintTeaser(text) {
  const problems = [];

  if (/[\u2013\u2014]/.test(text)) {
    problems.push('no-dash: contains an em dash or en dash');
  }

  if (/\bhire\s+me\b/i.test(text)) {
    problems.push('no-hire-me: contains "hire me"');
  }

  for (const { re } of BANNED_WORD_PATTERNS) {
    const match = re.exec(text);
    if (match) {
      problems.push(`banned-word: "${match[0]}"`);
    }
  }

  if (text.length > MAX_POST_CHARS) {
    problems.push(`max-length: post is too long (${text.length} > ${MAX_POST_CHARS} chars)`);
  }

  return problems;
}

export function main(argv, io = {}) {
  const stdout = io.stdout ?? (() => {});
  const stderr = io.stderr ?? (() => {});
  const articlesDir = io.articlesDir ?? ARTICLES_DIR;
  const cwd = io.cwd ?? process.cwd();

  let args;
  let slug;
  let article;
  try {
    args = parseArgs(argv);
    slug = resolveSlug(args.target);
    article = loadArticle(slug, articlesDir);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    stderr(`Error: ${message}\n`);
    return 1;
  }

  let built;
  try {
    built = buildTeaser(article, { hashtags: args.hashtags });
  } catch (err) {
    stderr(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    return 1;
  }

  const provenanceProblems = verifyProvenance(article, built);
  if (provenanceProblems.length > 0) {
    stderr(`Error: Provenance check failed: ${provenanceProblems.join('; ')}\n`);
    return 1;
  }

  const lintProblems = lintTeaser(built.text);
  if (lintProblems.length > 0) {
    stderr(`Voice check failed: ${lintProblems.join('; ')}\n`);
    return 1;
  }

  if (args.out) {
    const outPath = path.resolve(cwd, args.out);
    try {
      if (fs.existsSync(outPath) && !args.force) {
        stderr(`Error: File already exists: ${outPath} (use --force to overwrite)\n`);
        return 1;
      }
      if (args.dryRun) {
        stdout(built.text);
        stderr(`Dry run: would write draft to ${outPath}\n`);
      } else {
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, built.text, 'utf8');
        stderr(`Wrote draft to ${outPath}\n`);
      }
    } catch (err) {
      stderr(`Error: Could not write ${outPath}: ${err instanceof Error ? err.message : String(err)}\n`);
      return 1;
    }
  } else {
    stdout(built.text);
  }

  stderr('Draft only. Nothing was posted. Review it and publish it yourself on LinkedIn.\n');
  return 0;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  try {
    process.exitCode = main(process.argv.slice(2), {
      stdout: (s) => process.stdout.write(s),
      stderr: (s) => process.stderr.write(s + (s.endsWith('\n') ? '' : '\n')),
      articlesDir: ARTICLES_DIR,
      cwd: process.cwd(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Unexpected error: ${message}\n`);
    process.exitCode = 2;
  }
}
