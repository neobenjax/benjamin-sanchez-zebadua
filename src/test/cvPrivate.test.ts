import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CV_DOWNLOAD_NAME, CV_ROUTE, isCvReady } from '@/lib/cv';

const root = path.resolve(import.meta.dirname, '../..');

function listTrackedFiles(): string[] {
  return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
}

describe('private CV storage and configuration guards (SIDE-62)', () => {
  it('stores the CV outside public/ at private/cv/benjamin-cv.pdf starting with %PDF and not gitignored', () => {
    const privatePdf = path.join(root, 'private/cv/benjamin-cv.pdf');
    expect(fs.existsSync(privatePdf)).toBe(true);
    const header = fs.readFileSync(privatePdf).subarray(0, 4).toString('latin1');
    expect(header).toBe('%PDF');

    let ignored = false;
    try {
      execFileSync('git', ['check-ignore', '-q', 'private/cv/benjamin-cv.pdf'], { cwd: root });
      ignored = true;
    } catch {
      ignored = false;
    }
    expect(ignored).toBe(false);
  });

  it('has no PDF files under public/ on disk', () => {
    const publicDir = path.join(root, 'public');
    if (fs.existsSync(publicDir)) {
      const allPublic = fs.readdirSync(publicDir, { recursive: true }) as string[];
      const pdfs = allPublic.filter((f) => f.toLowerCase().endsWith('.pdf'));
      expect(pdfs).toEqual([]);
    }
  });

  it('no tracked file other than tests, docs, specs, content/fragments, and generated cache mentions "/benjamin-cv.pdf" as a URL', () => {
    const tracked = listTrackedFiles();
    const binary = /\.(png|jpe?g|webp|ico|gif|woff2?|ttf|otf|mp4|pdf)$/i;
    const allowedPrefix = /^(src\/test\/|e2e\/|docs\/|specs\/|content\/fragments\/|src\/lib\/generated-fragments-cache\.json$)/;
    const urlPattern = /(?<!private\/cv)\/benjamin-cv\.pdf/;
    const hits = tracked.filter((rel) => {
      if (binary.test(rel) || allowedPrefix.test(rel)) return false;
      const abs = path.join(root, rel);
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return false;
      return urlPattern.test(fs.readFileSync(abs, 'utf8'));
    });
    expect(hits).toEqual([]);
  });

  it('next.config.ts includes private/cv tracing for /api/cv and X-Robots-Tag header', () => {
    const nextConfig = fs.readFileSync(path.join(root, 'next.config.ts'), 'utf8');
    expect(nextConfig).toContain('outputFileTracingIncludes');
    expect(nextConfig).toContain('/api/cv');
    expect(nextConfig).toContain('./private/cv/**/*');
    expect(nextConfig).toContain('X-Robots-Tag');
    expect(nextConfig).toContain('noindex, nofollow');
  });

  it('exports expected CV constants and isCvReady helper', () => {
    expect(CV_ROUTE).toBe('/api/cv');
    expect(CV_DOWNLOAD_NAME).toBe('Benjamin-Sanchez-Zebadua-CV.pdf');
    expect(isCvReady({ status: 'ready' })).toBe(true);
    expect(isCvReady({ status: 'todo' })).toBe(false);
  });

  it('CV_GUARD_BYPASS appears only in cvGuard.ts, playwright.config.ts, tests, and docs', () => {
    const tracked = listTrackedFiles();
    const candidates = Array.from(
      new Set([
        ...tracked,
        'src/lib/cvGuard.ts',
        'playwright.config.ts',
        'src/test/cvGuard.test.ts',
        'src/test/cvPrivate.test.ts',
        'docs/devops/cv-download.md',
      ])
    );
    const allowed = /^(src\/lib\/cvGuard\.ts|playwright\.config\.ts|src\/test\/|e2e\/|docs\/)/;
    const hits = candidates.filter((rel) => {
      if (allowed.test(rel)) return false;
      const abs = path.join(root, rel);
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return false;
      return fs.readFileSync(abs, 'utf8').includes('CV_GUARD_BYPASS');
    });
    expect(hits).toEqual([]);
  });
});
