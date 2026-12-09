// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');

function getJobBlocks(workflow) {
  const jobsSection = workflow.split(/^jobs:\s*$/m)[1] ?? '';
  return jobsSection.split(/^  (?=[a-z0-9-]+:\s*$)/m).filter((b) => /^[a-z0-9-]+:/m.test(b));
}

describe('.github/workflows/ci.yml lighthouse job', () => {
  it('defines the lighthouse job with needs: build, timeout <= 20, no continue-on-error, and always() upload', () => {
    const blocks = getJobBlocks(ci);
    const lhJob = blocks.find((b) => /^lighthouse:/m.test(b));
    expect(lhJob, 'lighthouse job missing').toBeDefined();

    expect(lhJob).toMatch(/^    needs:\s*build\s*$/m);
    const timeout = Number(/^    timeout-minutes:\s*(\d+)\s*$/m.exec(lhJob)?.[1]);
    expect(timeout).toBeGreaterThan(0);
    expect(timeout).toBeLessThanOrEqual(20);
    expect(lhJob).not.toMatch(/continue-on-error\s*:\s*true/i);

    const steps = lhJob.split(/^      - /m).slice(1);
    const uploadStep = steps.find((s) => /actions\/upload-artifact@/m.test(s));
    expect(uploadStep, 'lighthouse upload-artifact step missing').toBeDefined();
    expect(uploadStep).toMatch(/^if:\s*always\(\)/m);
    expect(uploadStep).toMatch(/name:\s*lighthouse-reports/);
    expect(uploadStep).toMatch(/\.lighthouseci/);
  });

  it('keeps the four existing jobs with unchanged names and timeouts', () => {
    const blocks = getJobBlocks(ci);
    const byId = Object.fromEntries(
      blocks.map((b) => [/^([a-z0-9-]+):/m.exec(b)?.[1] ?? 'unknown', b])
    );

    expect(byId.quality).toBeDefined();
    expect(byId.quality).toMatch(/^    name:\s*Lint, typecheck, unit tests\s*$/m);
    expect(byId.quality).toMatch(/^    timeout-minutes:\s*15\s*$/m);

    expect(byId.build).toBeDefined();
    expect(byId.build).toMatch(/^    name:\s*Build \(next build\)\s*$/m);
    expect(byId.build).toMatch(/^    timeout-minutes:\s*15\s*$/m);

    expect(byId.e2e).toBeDefined();
    expect(byId.e2e).toMatch(/^    name:\s*E2E \+ a11y \(Playwright on next start\)\s*$/m);
    expect(byId.e2e).toMatch(/^    timeout-minutes:\s*20\s*$/m);

    expect(byId['pixel-gate']).toBeDefined();
    expect(byId['pixel-gate']).toMatch(/^    name:\s*pixel-perfect-gate \(Linux, pinned; home blocking\)\s*$/m);
    expect(byId['pixel-gate']).toMatch(/^    timeout-minutes:\s*40\s*$/m);
    const pgSteps = byId['pixel-gate'].split(/^      - /m).slice(1);
    const runGatesStep = pgSteps.find((s) => /^name:\s*Run gates/im.test(s));
    expect(runGatesStep).toMatch(/^\s+timeout-minutes:\s*35\s*$/m);
  });

  it('does not mention lighthouse in any other job', () => {
    const blocks = getJobBlocks(ci);
    for (const block of blocks) {
      const id = /^([a-z0-9-]+):/m.exec(block)?.[1] ?? 'unknown';
      if (id === 'lighthouse') continue;
      expect(block, `job "${id}" should not mention lighthouse`).not.toMatch(/lighthouse/i);
    }
  });
});
