// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { median, formatSummary, writeSummary } from './lighthouse.mjs';

const tempDirs = [];

afterEach(() => {
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('scripts/perf/lighthouse.mjs', () => {
  it('computes median for empty, odd, and even arrays without mutating input', () => {
    expect(median([])).toBeNull();
    const odd = [90, 86, 94];
    expect(median(odd)).toBe(90);
    expect(odd).toEqual([90, 86, 94]);

    expect(median([100, 80, 90, 85])).toBe(87.5);
  });

  it('formats markdown summary table with medians and ignores non-numeric scores', () => {
    const reports = [
      {
        categories: {
          performance: { score: 0.86 },
          accessibility: { score: 1 },
          'best-practices': { score: 1 },
          seo: { score: null },
        },
        audits: {
          'largest-contentful-paint': { numericValue: 3600 },
          'cumulative-layout-shift': { numericValue: 0.06 },
          'total-blocking-time': { numericValue: 100 },
          'total-byte-weight': { numericValue: 1990000 },
        },
      },
      {
        categories: {
          performance: { score: 0.9 },
          accessibility: { score: 1 },
          'best-practices': { score: 1 },
          seo: { score: 1 },
        },
        audits: {
          'largest-contentful-paint': { numericValue: 3000 },
          'cumulative-layout-shift': { numericValue: 0.04 },
          'total-blocking-time': { numericValue: 150 },
          'total-byte-weight': { numericValue: 2010000 },
        },
      },
      {
        categories: {
          performance: { score: 0.94 },
          accessibility: { score: 1 },
          'best-practices': { score: 1 },
          seo: { score: 0.96 },
        },
        audits: {
          'largest-contentful-paint': { numericValue: 3700 },
          'cumulative-layout-shift': { numericValue: 0.05 },
          'total-blocking-time': { numericValue: 120 },
          'total-byte-weight': { numericValue: 2000000 },
        },
      },
    ];

    const md = formatSummary(reports);
    expect(md).toContain('### Lighthouse CI mobile summary (median across 3 runs on `/`)');
    expect(md).toContain('| Performance | 90 | >= 85 | >= 90 |');
    expect(md).toContain('| Accessibility | 100 | >= 95 | >= 95 |');
    expect(md).toContain('| SEO | 98 | >= 95 | >= 95 |');
    expect(md).toContain('| LCP (ms) | 3600 | <= 4200 | <= 2500 |');
    expect(md).toContain('| CLS | 0.0500 | <= 0.08 | <= 0.05 |');
    expect(md).toContain('| TBT (ms) | 120 | <= 300 | <= 200 |');
    expect(md).toContain('| Total bytes | 2000000 | <= 2300000 | - |');
  });

  it('writeSummary reads only files listed in manifest.json', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-summary-test-'));
    tempDirs.push(tmp);
    const lhciDir = path.join(tmp, '.lighthouseci');
    fs.mkdirSync(lhciDir, { recursive: true });

    const currentLhr = path.join(lhciDir, 'lhr-current.json');
    const staleLhr = path.join(lhciDir, 'lhr-stale.json');
    fs.writeFileSync(
      currentLhr,
      JSON.stringify({
        categories: { performance: { score: 0.91 }, accessibility: { score: 1 }, 'best-practices': { score: 1 }, seo: { score: 1 } },
        audits: {},
      })
    );
    fs.writeFileSync(
      staleLhr,
      JSON.stringify({
        categories: { performance: { score: 0.5 }, accessibility: { score: 0.5 }, 'best-practices': { score: 0.5 }, seo: { score: 0.5 } },
        audits: {},
      })
    );
    fs.writeFileSync(
      path.join(lhciDir, 'manifest.json'),
      JSON.stringify([{ url: 'http://127.0.0.1:3431/', isRepresentativeRun: true, jsonPath: currentLhr }])
    );

    const summaryPath = path.join(tmp, 'step-summary.md');
    writeSummary(lhciDir, summaryPath);

    const written = fs.readFileSync(summaryPath, 'utf8');
    expect(written).toContain('median across 1 runs');
    expect(written).toContain('| Performance | 91 |');
  });
});
