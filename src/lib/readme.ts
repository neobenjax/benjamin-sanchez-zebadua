import path from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import { visit } from 'unist-util-visit';
import {
  createCssVariablesTheme,
  createHighlighter,
  createJavaScriptRegexEngine,
  type Highlighter,
} from 'shiki';
interface MdastNode {
  type: string;
  depth?: number;
  value?: string;
  children?: MdastNode[];
}

interface MdastRoot {
  type: 'root';
  children: MdastNode[];
}

interface HastText {
  type: 'text';
  value: string;
}

interface HastElement {
  type: 'element';
  tagName: string;
  properties?: Record<string, unknown>;
  children: HastNode[];
}

type HastNode = HastElement | HastText | { type: string; value?: unknown; children?: HastNode[] };

interface HastRoot {
  type: 'root';
  children: HastNode[];
}

export interface ReadmeContext {
  owner: string;
  repo: string;
  branch: string;
  readmePath?: string;
}

const SHIKI_THEME_NAME = 'v2-css-vars';
const SHIKI_LANGS = [
  'bash',
  'sh',
  'shell',
  'powershell',
  'json',
  'js',
  'ts',
  'tsx',
  'python',
  'kotlin',
  'yaml',
  'toml',
  'md',
  'mermaid',
  'text',
] as const;

const LICENSE_HEADING_RE = /^(license|licence|licensing)$/;
const HEADING_TAG_RE = /^h([1-6])$/;
const UNSAFE_SCHEME_RE = /^(javascript|file):/i;
const EXTERNAL_SCHEME_RE = /^(https?:|mailto:|tel:)/i;

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    const theme = createCssVariablesTheme({
      name: SHIKI_THEME_NAME,
      variablePrefix: '--shiki-',
      variableDefaults: {},
      fontStyle: true,
    });
    highlighterPromise = createHighlighter({
      themes: [theme],
      langs: [...SHIKI_LANGS],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return highlighterPromise;
}

function normalizeHeadingText(text: string): string {
  return text
    .replace(/[^\p{L}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function extractMdastText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const n = node as { value?: unknown; children?: unknown[] };
  if (typeof n.value === 'string') return n.value;
  if (Array.isArray(n.children)) {
    return n.children.map(extractMdastText).join('');
  }
  return '';
}

function extractHastText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const n = node as { type?: string; value?: unknown; children?: unknown[] };
  if (n.type === 'text' && typeof n.value === 'string') return n.value;
  if (Array.isArray(n.children)) {
    return n.children.map(extractHastText).join('');
  }
  return '';
}

function isLicenseHeading(text: string): boolean {
  return LICENSE_HEADING_RE.test(normalizeHeadingText(text));
}

function remarkDropLicenseSections() {
  return (tree: MdastRoot) => {
    const next: MdastNode[] = [];
    let skippingDepth: number | null = null;

    for (const child of tree.children) {
      if (child.type === 'heading' && typeof child.depth === 'number') {
        if (skippingDepth !== null && child.depth <= skippingDepth) {
          skippingDepth = null;
        }
        if (skippingDepth === null && isLicenseHeading(extractMdastText(child))) {
          skippingDepth = child.depth;
          continue;
        }
      }
      if (skippingDepth !== null) continue;
      next.push(child);
    }

    tree.children = next;
  };
}

function isHastElement(node: HastNode): node is HastElement {
  return node.type === 'element' && typeof (node as HastElement).tagName === 'string';
}

function headingLevel(node: HastNode): number | null {
  if (!isHastElement(node)) return null;
  const match = HEADING_TAG_RE.exec(node.tagName);
  return match ? Number(match[1]) : null;
}

function dropLicenseSectionsInHast(children: HastNode[]): HastNode[] {
  const next: HastNode[] = [];
  let skippingDepth: number | null = null;

  for (const child of children) {
    const level = headingLevel(child);
    if (level !== null) {
      if (skippingDepth !== null && level <= skippingDepth) {
        skippingDepth = null;
      }
      if (skippingDepth === null && isLicenseHeading(extractHastText(child))) {
        skippingDepth = level;
        continue;
      }
    }
    if (skippingDepth !== null) continue;
    if (isHastElement(child) && Array.isArray(child.children)) {
      child.children = dropLicenseSectionsInHast(child.children);
    }
    next.push(child);
  }

  return next;
}

function resolveRepoRelativePath(target: string, readmePath: string): { repoPath: string; suffix: string } {
  const hashIdx = target.indexOf('#');
  const withoutHash = hashIdx >= 0 ? target.slice(0, hashIdx) : target;
  const hash = hashIdx >= 0 ? target.slice(hashIdx) : '';

  const queryIdx = withoutHash.indexOf('?');
  const pathPart = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;
  const query = queryIdx >= 0 ? withoutHash.slice(queryIdx) : '';

  const readmeDir = path.posix.dirname(readmePath);
  const baseDir = readmeDir === '.' ? '' : readmeDir;
  const resolved = path.posix.resolve('/', baseDir, pathPart).replace(/^\/+/, '');
  return { repoPath: resolved, suffix: `${query}${hash}` };
}

function parseUrlHost(raw: string): string | null {
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function isUnsafeScheme(raw: string): boolean {
  const cleaned = raw.replace(/[\u0000-\u0020]+/g, '');
  return UNSAFE_SCHEME_RE.test(cleaned);
}

function isShieldsBadge(src: string): boolean {
  const host = parseUrlHost(src);
  return host === 'img.shields.io';
}

function isVercelAppUrl(href: string): boolean {
  const host = parseUrlHost(href);
  return host === 'vercel.app' || (host !== null && host.endsWith('.vercel.app'));
}

function isEffectivelyEmpty(node: HastElement): boolean {
  for (const child of node.children) {
    if (isHastElement(child)) return false;
    if (child.type === 'text' && typeof child.value === 'string' && child.value.trim().length > 0) return false;
  }
  return true;
}

function rewriteHastChildren(
  children: HastNode[],
  ctx: Required<ReadmeContext>,
): { nodes: HastNode[]; removedBadge: boolean } {
  const out: HastNode[] = [];
  let removedBadge = false;

  for (const child of children) {
    if (!isHastElement(child)) {
      out.push(child);
      continue;
    }

    if (child.tagName === 'img') {
      const rawSrc = typeof child.properties?.src === 'string' ? child.properties.src.trim() : '';
      if (!rawSrc || isUnsafeScheme(rawSrc)) {
        continue;
      }
      if (isShieldsBadge(rawSrc)) {
        removedBadge = true;
        continue;
      }
      if (!EXTERNAL_SCHEME_RE.test(rawSrc) && !rawSrc.startsWith('//') && !rawSrc.startsWith('#')) {
        const { repoPath, suffix } = resolveRepoRelativePath(rawSrc, ctx.readmePath);
        child.properties = {
          ...child.properties,
          src: `https://raw.githubusercontent.com/${ctx.owner}/${ctx.repo}/${ctx.branch}/${repoPath}${suffix}`,
        };
      }
      out.push(child);
      continue;
    }

    const inner = rewriteHastChildren(child.children, ctx);
    child.children = inner.nodes;
    if (inner.removedBadge) removedBadge = true;

    if (child.tagName === 'a') {
      if (inner.removedBadge && isEffectivelyEmpty(child)) {
        continue;
      }
      const rawHref = typeof child.properties?.href === 'string' ? child.properties.href.trim() : '';
      if (rawHref && (isUnsafeScheme(rawHref) || isVercelAppUrl(rawHref))) {
        out.push(...child.children);
        continue;
      }
      if (rawHref.startsWith('#')) {
        child.properties = {
          ...child.properties,
          href: `https://github.com/${ctx.owner}/${ctx.repo}/blob/${ctx.branch}/${ctx.readmePath}${rawHref}`,
        };
      } else if (rawHref && !EXTERNAL_SCHEME_RE.test(rawHref) && !rawHref.startsWith('//')) {
        const { repoPath, suffix } = resolveRepoRelativePath(rawHref, ctx.readmePath);
        child.properties = {
          ...child.properties,
          href: `https://github.com/${ctx.owner}/${ctx.repo}/blob/${ctx.branch}/${repoPath}${suffix}`,
        };
      }
      out.push(child);
      continue;
    }

    if (child.tagName === 'p' && inner.removedBadge && isEffectivelyEmpty(child)) {
      continue;
    }

    out.push(child);
  }

  return { nodes: out, removedBadge };
}

function transformHeadingsInHast(tree: HastRoot) {
  let sawFirstHeading = false;
  // The page already renders an h1, so README headings start at h2 and may
  // never skip a level (axe heading-order), e.g. a "###" right after the title.
  let prevLevel = 1;

  const walk = (children: HastNode[]): HastNode[] => {
    const out: HastNode[] = [];
    for (const child of children) {
      const level = headingLevel(child);
      if (level !== null && isHastElement(child)) {
        if (!sawFirstHeading) {
          sawFirstHeading = true;
          if (level === 1) {
            continue;
          }
        }
        const nextLevel = Math.max(2, Math.min(level + 1, prevLevel + 1, 6));
        child.tagName = `h${nextLevel}`;
        prevLevel = nextLevel;
      }
      if (isHastElement(child) && Array.isArray(child.children)) {
        child.children = walk(child.children);
      }
      out.push(child);
    }
    return out;
  };

  tree.children = walk(tree.children);
}

function rehypeTransformReadme(ctx: Required<ReadmeContext>) {
  return (tree: HastRoot) => {
    tree.children = dropLicenseSectionsInHast(tree.children);
    transformHeadingsInHast(tree);
    tree.children = rewriteHastChildren(tree.children, ctx).nodes;
  };
}

const SANITIZE_SCHEMA: Parameters<typeof rehypeSanitize>[0] = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code ?? []), ['className', /^language-[\w-]+$/]],
  },
};

function extractCodeLanguage(codeEl: HastElement): string | null {
  const cls = codeEl.properties?.className;
  const list = Array.isArray(cls) ? cls : typeof cls === 'string' ? cls.split(/\s+/) : [];
  for (const token of list) {
    if (typeof token === 'string' && token.startsWith('language-')) {
      return token.slice('language-'.length).toLowerCase();
    }
  }
  return null;
}

function rehypePostSanitize() {
  return async (tree: HastRoot) => {
    const codeTargets: Array<{ parent: HastRoot | HastElement; index: number; codeText: string; lang: string | null }> = [];

    visit(tree, 'element', (node: HastElement, index, parent) => {
      if (node.tagName === 'img') {
        const alt = typeof node.properties?.alt === 'string' ? node.properties.alt : '';
        node.properties = {
          ...node.properties,
          alt,
          loading: 'lazy',
        };
        return;
      }

      if (node.tagName === 'table') {
        // Tables scroll sideways on narrow screens (display: block; overflow-x: auto),
        // so keyboard users need to be able to focus them (axe scrollable-region-focusable).
        node.properties = { ...node.properties, tabIndex: 0 };
        return;
      }

      if (node.tagName === 'pre' && parent && typeof index === 'number') {
        const codeChild = node.children.find(
          (c): c is HastElement => isHastElement(c) && c.tagName === 'code',
        );
        if (!codeChild) return;
        codeTargets.push({
          parent: parent as HastRoot | HastElement,
          index,
          codeText: extractHastText(codeChild).replace(/\n$/, ''),
          lang: extractCodeLanguage(codeChild),
        });
      }
    });

    if (codeTargets.length === 0) return;

    const highlighter = await getHighlighter();
    const loadedLangs = new Set(highlighter.getLoadedLanguages());

    for (const target of codeTargets) {
      const lang = target.lang && loadedLangs.has(target.lang) ? target.lang : 'text';
      const shikiRoot = highlighter.codeToHast(target.codeText, {
        lang,
        theme: SHIKI_THEME_NAME,
      }) as unknown as HastRoot;
      const preNode = shikiRoot.children.find(
        (c): c is HastElement => isHastElement(c) && c.tagName === 'pre',
      );
      if (preNode) {
        target.parent.children[target.index] = preNode;
      }
    }
  };
}

/**
 * Renders a project README markdown string into sanitized, syntax-highlighted HTML.
 * Rewrites relative GitHub URLs, strips unsafe HTML/schemes, removes licence sections
 * and shields.io badges, unwraps vercel.app links, and demotes headings.
 */
export async function renderReadme(markdown: string, ctx: ReadmeContext): Promise<string> {
  const fullCtx: Required<ReadmeContext> = {
    owner: ctx.owner,
    repo: ctx.repo,
    branch: ctx.branch,
    readmePath: (ctx.readmePath ?? 'README.md').replace(/^\/+/, ''),
  };

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDropLicenseSections)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeTransformReadme, fullCtx)
    .use(rehypeSanitize, SANITIZE_SCHEMA)
    .use(rehypePostSanitize)
    .use(rehypeStringify)
    .process(markdown);

  return String(file);
}
