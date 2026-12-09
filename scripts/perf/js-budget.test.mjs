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

  it('prints a ::warning:: annotation and exits 0 when over 170 KiB but under 240 KiB', () => {
    // Random-ish incompressible bytes so gzip stays between 174,080 and 245,760 bytes
    const size = 185 * 1024;
    const buf = Buffer.allocUnsafe(size);
    for (let i = 0; i < size; i++) buf[i] = (i * 131 + (i >> 3) * 17) & 0xff;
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

  it('exits 1 when over the 240 KiB error cap', () => {
    const size = 250 * 1024;
    const buf = Buffer.allocUnsafe(size);
    let seed = 987654321;
    for (let i = 0; i < size; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      buf[i] = (seed >>> 16) & 0xff;
    }

    const { tmp } = makeTempNext({ chunks: { 'huge.js': buf } });
    const res = runCli(tmp);
    expect(res.code).toBe(1);
  });

  it('exits 2 with a clear message when build output is missing', () => {
    const emptyTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'js-budget-missing-'));
    tempDirs.push(emptyTmp);

    const res = runCli(emptyTmp);
    expect(res.code).toBe(2);
    expect(res.stderr + res.stdout).toMatch(/build|missing|index\.html/i);
  });
});
