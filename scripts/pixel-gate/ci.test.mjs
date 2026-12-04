// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

describe('.github/workflows/ci.yml supply-chain pins', () => {
  it('pins every action to a full commit SHA with a version comment', () => {
    const uses = [...ci.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)(.*)$/gm)];
    expect(uses.length).toBeGreaterThan(0);
    for (const [, ref, rest] of uses) {
      expect(ref, ref).toMatch(/@[0-9a-f]{40}$/);
      expect(rest, ref).toMatch(/#\s*v\d/);
    }
  });

  it('pins wait-on to an exact version', () => {
    const m = [...ci.matchAll(/wait-on@(\S+)/g)];
    expect(m.length).toBeGreaterThan(0);
    for (const [, v] of m) expect(v).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('labels the pixel-gate job report-only', () => {
    const name = /^  pixel-gate:\n    name: (.*)$/m.exec(ci)?.[1] ?? '';
    expect(name).toMatch(/report-only/i);
  });

  it('uses one Playwright version for the site and the gate', () => {
    const pinned = /PLAYWRIGHT_VERSION:\s*'?([\d.]+)'?/.exec(ci)?.[1];
    expect(pinned).toBeTruthy();
    expect(pkg.devDependencies['@playwright/test']).toBe(pinned);
  });

  it('has no secrets in a job-level if', () => {
    expect(ci).not.toMatch(/^    if:.*secrets\./m);
  });
});
