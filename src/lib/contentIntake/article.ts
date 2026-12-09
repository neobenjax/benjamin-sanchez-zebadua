import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { z } from 'zod';
import { isRuntimeCoverImagePath, MATTER_OPTIONS, SAFE_SLUG } from '@/lib/articles';
import { CANDATA_RE, hasDisallowedAiTool, type RuleProblem } from '@/lib/experience/rules';
import { lintVoice } from '@/lib/voiceLint';

const YYYY_MM_DD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ALLOWED_IMAGE_EXT_RE = /\.(jpg|jpeg|png|webp|avif)$/i;
const DASH_RE = /[\u2013\u2014]/;
const UNPAID_RE = /\bun-?paid\b/i;
const MARKDOWN_IMAGE_RE = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

function parseCalendarDate(value: string): string | null {
  const trimmed = value.trim();
  const match = YYYY_MM_DD_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));

  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }

  return trimmed;
}

function isValidCoverImagePath(value: string): boolean {
  const trimmed = value.trim();
  if (!isRuntimeCoverImagePath(trimmed)) return false;
  if (trimmed.includes('\\')) return false;
  return ALLOWED_IMAGE_EXT_RE.test(trimmed);
}

function isValidLinkedinUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return parsed.protocol === 'https:' && (host === 'linkedin.com' || host.endsWith('.linkedin.com'));
  } catch {
    return false;
  }
}

export const ArticleFrontMatterSchema = z
  .strictObject({
    title: z.string().trim().min(1, 'title is required.'),
    date: z
      .union([z.string(), z.date()])
      .transform((val, ctx) => {
        if (val instanceof Date) {
          ctx.addIssue({
            code: 'custom',
            message: 'date must be quoted text like "2026-04-29".',
          });
          return z.NEVER;
        }
        const parsed = parseCalendarDate(val);
        if (!parsed) {
          ctx.addIssue({
            code: 'custom',
            message: 'date must be a valid YYYY-MM-DD calendar date.',
          });
          return z.NEVER;
        }
        return parsed;
      }),
    description: z.string().trim().min(1, 'description is required.'),
    summary: z.string().trim().min(1, 'summary is required.'),
    source: z.enum(['site', 'linkedin']).optional(),
    category: z.string().optional(),
    author: z.string().trim().min(1, 'author must not be empty.').optional(),
    type: z.literal('article').optional(),
    tags: z.array(z.string().trim().min(1, 'tags must not contain empty strings.')).optional(),
    coverImage: z
      .string()
      .refine(
        isValidCoverImagePath,
        'coverImage must start with /images/, contain no "..", "://", "\\", or "licdn", and end with .jpg, .jpeg, .png, .webp, or .avif.',
      )
      .optional(),
    coverAlt: z.string().optional(),
    linkedinUrl: z
      .string()
      .refine(isValidLinkedinUrl, 'linkedinUrl must be an https:// URL on linkedin.com.')
      .optional(),
    status: z.enum(['draft', 'published']).optional(),
    authorship: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.coverImage && (!data.coverAlt || data.coverAlt.trim().length === 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['coverAlt'],
        message: 'coverAlt is required and must be non-empty when coverImage is set.',
      });
    }
  });

export type ArticleFrontMatter = z.infer<typeof ArticleFrontMatterSchema>;

function checkWording(text: string, fieldPath: string, problems: RuleProblem[]): void {
  if (DASH_RE.test(text)) {
    problems.push({
      path: fieldPath,
      message: 'em dashes and en dashes are not allowed. Use "to" or commas.',
    });
  }

  for (const finding of lintVoice(text)) {
    if (finding === 'em dash') continue;
    if (finding === 'Product Manager') {
      problems.push({
        path: fieldPath,
        message: '"Product Manager" is not allowed. Use "Product Owner".',
      });
    } else if (finding.startsWith('banned: ')) {
      const word = finding.slice('banned: '.length);
      problems.push({
        path: fieldPath,
        message: `banned word "${word}" is not allowed in site copy.`,
      });
    }
  }

  if (hasDisallowedAiTool(text)) {
    problems.push({
      path: fieldPath,
      message: 'only "Google Gemini" and "GitHub Copilot" may be named as AI tools.',
    });
  }
}

function checkCanDataUnpaid(text: string, fieldPath: string, problems: RuleProblem[]): void {
  const sentences = text.split(/(?<=[.!?])\s+|\r?\n+/);
  for (const sentence of sentences) {
    if (CANDATA_RE.test(sentence) && UNPAID_RE.test(sentence)) {
      problems.push({
        path: fieldPath,
        message: 'CanData-MCP must not be labelled "unpaid".',
      });
      break;
    }
  }
}

function publicImageExists(publicDir: string, imagePath: string): boolean {
  const trimmed = imagePath.trim();
  if (!trimmed.startsWith('/images/') || trimmed.includes('..') || trimmed.includes('://') || trimmed.includes('\\')) {
    return false;
  }
  const resolvedRoot = path.resolve(publicDir);
  const resolvedFile = path.resolve(resolvedRoot, trimmed.slice(1));
  if (!resolvedFile.startsWith(resolvedRoot + path.sep)) {
    return false;
  }
  try {
    const realRoot = fs.realpathSync(resolvedRoot);
    const realFile = fs.realpathSync(resolvedFile);
    if (!realFile.startsWith(realRoot + path.sep)) {
      return false;
    }
    return fs.statSync(realFile).isFile();
  } catch {
    return false;
  }
}

export interface ValidateArticleOptions {
  slug: string;
  raw: string;
  publicDir: string;
  checkBody: boolean;
}

export function validateArticleFile({
  slug,
  raw,
  publicDir,
  checkBody,
}: ValidateArticleOptions): RuleProblem[] {
  const problems: RuleProblem[] = [];

  if (!SAFE_SLUG.test(slug)) {
    problems.push({
      path: 'slug',
      message: `Invalid article slug "${slug}". Use letters, numbers, "-" or "_" only.`,
    });
  }

  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(raw, MATTER_OPTIONS);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    problems.push({
      path: 'frontMatter',
      message: `Front matter is not valid YAML: ${detail}`,
    });
    return problems;
  }

  const schemaResult = ArticleFrontMatterSchema.safeParse(parsed.data);
  if (!schemaResult.success) {
    for (const issue of schemaResult.error.issues) {
      const issuePath = issue.path.length > 0 ? issue.path.join('.') : 'frontMatter';
      problems.push({
        path: issuePath,
        message: issue.message,
      });
    }
  }

  const rawCoverImage =
    schemaResult.success
      ? schemaResult.data.coverImage
      : typeof parsed.data?.coverImage === 'string'
        ? parsed.data.coverImage
        : undefined;

  if (rawCoverImage && isValidCoverImagePath(rawCoverImage) && !publicImageExists(publicDir, rawCoverImage)) {
    problems.push({
      path: 'coverImage',
      message: `coverImage file does not exist under public/: ${rawCoverImage}`,
    });
  }

  const body = parsed.content ?? '';

  for (const match of body.matchAll(MARKDOWN_IMAGE_RE)) {
    const alt = match[1] ?? '';
    const src = (match[2] ?? '').trim();
    if (!src.startsWith('/images/')) continue;

    if (!alt.trim()) {
      problems.push({
        path: 'body',
        message: `Image "${src}" must have non-empty alt text.`,
      });
    }
    if (!publicImageExists(publicDir, src)) {
      problems.push({
        path: 'body',
        message: `Body image does not exist under public/: ${src}`,
      });
    }
  }

  if (/<script\b/i.test(body)) {
    problems.push({
      path: 'body',
      message: 'Raw <script> tags are not allowed in article body.',
    });
  }
  if (/<iframe\b/i.test(body)) {
    problems.push({
      path: 'body',
      message: 'Raw <iframe> tags are not allowed in article body.',
    });
  }
  if (/javascript:/i.test(body)) {
    problems.push({
      path: 'body',
      message: '"javascript:" URLs are not allowed in article body.',
    });
  }

  const fmEntries: { path: string; value: string }[] = [];
  const data = parsed.data as Record<string, unknown>;
  for (const key of ['title', 'description', 'summary', 'category', 'author', 'coverAlt'] as const) {
    const val = data?.[key];
    if (typeof val === 'string') {
      fmEntries.push({ path: key, value: val });
    }
  }
  if (Array.isArray(data?.tags)) {
    data.tags.forEach((tag, idx) => {
      if (typeof tag === 'string') {
        fmEntries.push({ path: `tags[${idx}]`, value: tag });
      }
    });
  }

  for (const entry of fmEntries) {
    checkWording(entry.value, entry.path, problems);
    checkCanDataUnpaid(entry.value, entry.path, problems);
  }

  if (checkBody) {
    checkWording(body, 'body', problems);
  }
  checkCanDataUnpaid(body, 'body', problems);

  return problems;
}

export function formatArticleProblems(fileLabel: string, problems: RuleProblem[]): string {
  const count = problems.length;
  const noun = count === 1 ? 'problem' : 'problems';
  const lines = problems.map((p) => `  - ${p.path ? `${p.path}: ` : ''}${p.message}`);
  return `${fileLabel} is not valid (${count} ${noun}):\n${lines.join('\n')}\nFix the file and push again.`;
}
