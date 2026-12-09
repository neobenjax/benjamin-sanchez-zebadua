// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PORT } from './lighthouse.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const configPath = path.join(root, 'lighthouserc.json');

function readConfig() {
  return JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function collectAssertions(assertCfg) {
  if (Array.isArray(assertCfg?.assertMatrix)) {
    return assertCfg.assertMatrix.map((entry) => entry.assertions ?? {});
  }
  return [assertCfg?.assertions ?? {}];
}

describe('lighthouserc.json', () => {
  it('collects / with 5 runs and mobile preset', () => {
    const cfg = readConfig();
    const { collect } = cfg.ci;

    expect(collect.url).toEqual([`http://127.0.0.1:${PORT}/`]);
    expect(new URL(collect.url[0]).port).toBe(String(PORT));
    expect(collect.numberOfRuns).toBe(5);
    expect(collect.settings?.preset).not.toBe('desktop');
    expect(collect.settings?.formFactor ?? 'mobile').toBe('mobile');
    expect(collect.settings?.onlyCategories).toEqual([
      'performance',
      'accessibility',
      'best-practices',
      'seo',
    ]);
  });

  it('enforces ERROR tier floors >= constitution for a11y/best-practices/seo and >= 0.85 for perf', () => {
    const cfg = readConfig();
    const allMaps = collectAssertions(cfg.ci.assert);

    const errorEntries = {};
    for (const map of allMaps) {
      for (const [key, val] of Object.entries(map)) {
        const [level, opts] = Array.isArray(val) ? val : [val, {}];
        if (level === 'error') errorEntries[key] = opts;
      }
    }

    expect(errorEntries['categories:accessibility']?.minScore).toBeGreaterThanOrEqual(0.95);
    expect(errorEntries['categories:best-practices']?.minScore).toBeGreaterThanOrEqual(0.95);
    expect(errorEntries['categories:seo']?.minScore).toBeGreaterThanOrEqual(0.95);
    expect(errorEntries['categories:performance']?.minScore).toBeGreaterThanOrEqual(0.85);
    expect(errorEntries['largest-contentful-paint']?.maxNumericValue).toBeLessThanOrEqual(4200);
    expect(errorEntries['cumulative-layout-shift']?.maxNumericValue).toBeLessThanOrEqual(0.08);
    expect(errorEntries['total-blocking-time']?.maxNumericValue).toBeLessThanOrEqual(300);
    expect(errorEntries['total-byte-weight']?.maxNumericValue).toBeLessThanOrEqual(2300000);
  });

  it('tracks constitution targets in WARN tier', () => {
    const cfg = readConfig();
    const allMaps = collectAssertions(cfg.ci.assert);

    const warnEntries = {};
    for (const map of allMaps) {
      for (const [key, val] of Object.entries(map)) {
        const [level, opts] = Array.isArray(val) ? val : [val, {}];
        if (level === 'warn') warnEntries[key] = opts;
      }
    }

    expect(warnEntries['categories:performance']?.minScore).toBe(0.9);
    expect(warnEntries['largest-contentful-paint']?.maxNumericValue).toBe(2500);
    expect(warnEntries['cumulative-layout-shift']?.maxNumericValue).toBe(0.05);
    expect(warnEntries['total-blocking-time']?.maxNumericValue).toBe(200);
  });

  it('uses median aggregation and matchingUrlPattern matching collect.url[0] in assertMatrix', () => {
    const cfg = readConfig();
    const targetUrl = cfg.ci.collect.url[0];
    const matrix = cfg.ci.assert.assertMatrix;

    expect(Array.isArray(matrix)).toBe(true);
    expect(matrix.length).toBeGreaterThan(0);

    for (const entry of matrix) {
      expect(entry.aggregationMethod).toBe('median');
      expect(typeof entry.matchingUrlPattern).toBe('string');
      expect(new RegExp(entry.matchingUrlPattern).test(targetUrl)).toBe(true);
    }
  });

  it('uploads reports to local filesystem only', () => {
    const cfg = readConfig();
    expect(cfg.ci.upload.target).toBe('filesystem');
    expect(cfg.ci.upload.outputDir).toBe('.lighthouseci');
  });
});
