// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { measureJsBudget } from './js-budget.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const scriptPath = path.join(root, 'scripts/perf/js-budget.mjs');
const tempDirs = [];

function makeTempNext({ chunks = {}, html = null } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'js-budget-test-'));
  tempDirs.push(tmp);
  const nextDir = path.join(tmp, '.next');
  const appDir = path.join(nextDir, 'server/app');
  const chunksDir = path.join(nextDir, 'static/chunks');
  fs.mkdirSync(appDir, { recursive: true });
  fs.mkdirSync(chunksDir, { recursive: true });

  const tags = [];
  for (const [name, content] of Object.entries(chunks)) {
    fs.writeFileSync(path.join(chunksDir, name), content);
    tags.push(`<script src="/_next/static/chunks/${name}" async=""></script>`);
  }

  const indexHtml = html ?? `<!doctype html><html><head>${tags.join('')}</head><body></body></html>`;
  fs.writeFileSync(path.join(appDir, 'index.html'), indexHtml, 'utf8');
  return { tmp, nextDir };
}

function runCli(cwd, env = {}) {
  try {
    const stdout = execFileSync(process.execPath, [scriptPath], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { code: 0, stdout, stderr: '' };
  } catch (err) {
    return {
      code: err.status ?? 1,
      stdout: err.stdout?.toString() ?? '',
      stderr: err.stderr?.toString() ?? '',
    };
  }
}

afterEach(() => {
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('scripts/perf/js-budget.mjs', () => {
  it('computes gzip level 9 sum and per-file rows for index.html scripts', () => {
    const chunkA = Buffer.from('console.log("alpha");\n'.repeat(20));
    const chunkB = Buffer.from('export const x = ' + JSON.stringify(Array.from({ length: 200 }, (_, i) => i)) + ';');
    const { nextDir } = makeTempNext({
      chunks: { 'a.js': chunkA, 'b.js': chunkB },
    });

    const result = measureJsBudget(nextDir);
    const expectedA = zlib.gzipSync(chunkA, { level: 9 }).length;
    const expectedB = zlib.gzipSync(chunkB, { level: 9 }).length;

    expect(result.files).toHaveLength(2);
    expect(result.totalBytes).toBe(expectedA + expectedB);
    expect(result.files.map((f) => f.src)).toEqual([
      '/_next/static/chunks/a.js',
      '/_next/static/chunks/b.js',
    ]);
    expect(result.files[0].gzipBytes).toBe(expectedA);
    expect(result.files[1].gzipBytes).toBe(expectedB);
  });

  it('exits 0 without warning when under the 170 KiB target', () => {
    const small = Buffer.from('console.log("ok");');
    const { tmp } = makeTempNext({ chunks: { 'small.js': small } });

    const res = runCli(tmp);
    expect(res.code).toBe(0);
    expect(res.stdout).not.toContain('::warning::');
  });

  it('prints a ::warning:: annotation and exits 0 when over 170 KiB but under 200 KiB', () => {
    // Random-ish incompressible bytes so gzip stays between 174,080 and 204,800 bytes
    const size = 185 * 1024;
    const buf = Buffer.allocUnsafe(size);
    // Use crypto-like deterministic PRNG for incompressible data
    let seed = 123456789;
    for (let i = 0; i < size; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      buf[i] = (seed >>> 16) & 0xff;
    }

    const { tmp } = makeTempNext({ chunks: { 'medium.js': buf } });
    const res = runCli(tmp);
    expect(res.code).toBe(0);
    expect(res.stdout).toContain('::warning::');
  });

  it('exits 1 and prints ::error:: when over the 200 KiB error cap', () => {
    const size = 205 * 1024;
    const buf = Buffer.allocUnsafe(size);
    let seed = 987654321;
    for (let i = 0; i < size; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      buf[i] = (seed >>> 16) & 0xff;
    }

    const { tmp } = makeTempNext({ chunks: { 'huge.js': buf } });
    const res = runCli(tmp);
    expect(res.code).toBe(1);
    expect(res.stderr).toContain('::error::');
  });

  it('skips script tags with a noModule attribute (case-insensitive)', () => {
    const modern = Buffer.from('console.log("modern");');
    const legacy1 = Buffer.from('console.log("legacy1");'.repeat(50));
    const legacy2 = Buffer.from('console.log("legacy2");'.repeat(50));
    const { nextDir } = makeTempNext({
      chunks: { 'modern.js': modern, 'legacy1.js': legacy1, 'legacy2.js': legacy2 },
      html: [
        '<!doctype html><html><head>',
        '<script src="/_next/static/chunks/modern.js" async=""></script>',
        '<script src="/_next/static/chunks/legacy1.js" noModule=""></script>',
        '<script nomodule src="/_next/static/chunks/legacy2.js"></script>',
        '</head><body></body></html>',
      ].join(''),
    });

    const result = measureJsBudget(nextDir);
    expect(result.files).toHaveLength(1);
    expect(result.files[0].src).toBe('/_next/static/chunks/modern.js');
    expect(result.totalBytes).toBe(zlib.gzipSync(modern, { level: 9 }).length);
  });

  it('counts duplicate script src tags only once', () => {
    const chunk = Buffer.from('console.log("dup");');
    const { nextDir } = makeTempNext({
      chunks: { 'dup.js': chunk },
      html: [
        '<!doctype html><html><head>',
        '<script src="/_next/static/chunks/dup.js"></script>',
        '<script src="/_next/static/chunks/dup.js" async=""></script>',
        '</head><body></body></html>',
      ].join(''),
    });

    const result = measureJsBudget(nextDir);
    expect(result.files).toHaveLength(1);
    expect(result.totalBytes).toBe(zlib.gzipSync(chunk, { level: 9 }).length);
  });

  it('exits 2 with a clear message when zero script tags are found', () => {
    const { tmp, nextDir } = makeTempNext({
      chunks: {},
      html: '<!doctype html><html><head></head><body></body></html>',
    });

    expect(() => measureJsBudget(nextDir)).toThrow(/no .*script|zero|build/i);
    const res = runCli(tmp);
    expect(res.code).toBe(2);
    expect(res.stderr + res.stdout).toMatch(/no .*script|zero|build/i);
  });

  it('writes markdown summary to GITHUB_STEP_SUMMARY when set', () => {
    const small = Buffer.from('console.log("summary");');
    const { tmp } = makeTempNext({ chunks: { 'small.js': small } });
    const summaryFile = path.join(tmp, 'step-summary.md');

    const res = runCli(tmp, { GITHUB_STEP_SUMMARY: summaryFile });
    expect(res.code).toBe(0);
    const written = fs.readFileSync(summaryFile, 'utf8');
    expect(written).toContain('### First-load JS budget (/)');
    expect(written).toContain('/_next/static/chunks/small.js');
    expect(written).toContain('Error cap: 200 KiB (204800 B)');
  });

  it('exits 2 with a clear message when build output is missing', () => {
    const emptyTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'js-budget-missing-'));
    tempDirs.push(emptyTmp);

    const res = runCli(emptyTmp);
    expect(res.code).toBe(2);
    expect(res.stderr + res.stdout).toMatch(/build|missing|index\.html/i);
  });
});
