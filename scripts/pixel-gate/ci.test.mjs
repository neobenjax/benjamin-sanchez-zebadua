// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

function getPixelGateBlocking(workflow) {
  const jobsSection = workflow.split(/^jobs:\s*$/m)[1] ?? '';
  const jobBlocks = jobsSection.split(/^  (?=[a-z0-9-]+:\s*$)/m).filter((b) => /^[a-z0-9-]+:/m.test(b));
  const gateJob = jobBlocks.find((b) => /^pixel-gate:/m.test(b)) ?? '';
  const jobVal = /PIXEL_GATE_BLOCKING:\s*['"]?([01])['"]?/.exec(gateJob)?.[1];
  if (jobVal) return jobVal;
  return /PIXEL_GATE_BLOCKING:\s*['"]?([01])['"]?/.exec(workflow)?.[1];
}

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

  it('labels the pixel-gate job report-only iff PIXEL_GATE_BLOCKING is 0', () => {
    const blocking = getPixelGateBlocking(ci);
    expect(blocking).toMatch(/^[01]$/);
    const name = /^  pixel-gate:\n    name: (.*)$/m.exec(ci)?.[1] ?? '';
    expect(name).toBeTruthy();
    if (blocking === '0') {
      expect(name).toMatch(/report-only/i);
    } else {
      expect(name).not.toMatch(/report-only/i);
    }
  });

  it('sets PIXEL_GATE_BLOCKING to 1', () => {
    expect(getPixelGateBlocking(ci)).toBe('1');
  });

  it('sets timeout-minutes on every job', () => {
    const jobsSection = ci.split(/^jobs:\s*$/m)[1] ?? '';
    const jobBlocks = jobsSection.split(/^  (?=[a-z0-9-]+:\s*$)/m).filter((b) => /^[a-z0-9-]+:/m.test(b));
    expect(jobBlocks.length).toBeGreaterThan(0);
    for (const block of jobBlocks) {
      const id = /^([a-z0-9-]+):/m.exec(block)?.[1] ?? 'unknown';
      expect(block, `job "${id}" missing timeout-minutes`).toMatch(/^    timeout-minutes:\s*[1-9]\d*\s*$/m);
    }
  });

  it('sets timeout-minutes on the Run gates step', () => {
    const jobsSection = ci.split(/^jobs:\s*$/m)[1] ?? '';
    const jobBlocks = jobsSection.split(/^  (?=[a-z0-9-]+:\s*$)/m).filter((b) => /^[a-z0-9-]+:/m.test(b));
    const gateJob = jobBlocks.find((b) => /^pixel-gate:/m.test(b)) ?? '';
    const steps = gateJob.split(/^      - /m).slice(1);
    const runGatesStep = steps.find((s) => /^name:\s*Run gates/im.test(s));
    expect(runGatesStep, 'Run gates step not found').toBeDefined();
    expect(runGatesStep).toMatch(/^\s+timeout-minutes:\s*[1-9]\d*\s*$/m);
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
