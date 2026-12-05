// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { readPixelGatePin } from './pin.mjs';
import { stories } from '../../docs/product/backlog.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const pgConfig = JSON.parse(fs.readFileSync(path.join(root, 'pixel-gate/pixel-gate.config.json'), 'utf8'));
const runScript = fs.readFileSync(path.join(root, 'scripts/pixel-gate/run.mjs'), 'utf8');

const EXPECTED_PIXEL_GATE_REPO = 'neobenjax/eval-tools-for-agents';
const EXPECTED_PIXEL_GATE_SHA = 'b9370f837447aa3f4046b08add576a36ce40c6e8';

function getJobBlocks(workflow) {
  const jobsSection = workflow.split(/^jobs:\s*$/m)[1] ?? '';
  return jobsSection.split(/^  (?=[a-z0-9-]+:\s*$)/m).filter((b) => /^[a-z0-9-]+:/m.test(b));
}

function getRunGatesStep(workflow) {
  const gateJob = getJobBlocks(workflow).find((b) => /^pixel-gate:/m.test(b)) ?? '';
  const steps = gateJob.split(/^      - /m).slice(1);
  return steps.find((s) => /^name:\s*Run gates/im.test(s));
}

function getPixelGateBlocking(workflow) {
  const gateJob = getJobBlocks(workflow).find((b) => /^pixel-gate:/m.test(b)) ?? '';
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
    const runGatesStep = getRunGatesStep(ci);
    expect(runGatesStep, 'Run gates step not found').toBeDefined();
    expect(runGatesStep).toMatch(/^\s+timeout-minutes:\s*[1-9]\d*\s*$/m);
  });

  it('sets PIXEL_GATE_TIMEOUT_MS <= 90000 on the Run gates step', () => {
    const runGatesStep = getRunGatesStep(ci) ?? '';
    const match = /PIXEL_GATE_TIMEOUT_MS:\s*['"]?(\d+)['"]?/.exec(runGatesStep);
    expect(match, 'Run gates step missing PIXEL_GATE_TIMEOUT_MS').not.toBeNull();
    const timeoutMs = Number(match[1]);
    expect(timeoutMs).toBeGreaterThan(0);
    expect(timeoutMs).toBeLessThanOrEqual(90_000);
  });

  it('nests timeouts cleanly: routes x viewports x per-call < step timeout < job timeout', () => {
    const gateJob = getJobBlocks(ci).find((b) => /^pixel-gate:/m.test(b)) ?? '';
    const jobTimeoutMin = Number(/^    timeout-minutes:\s*(\d+)\s*$/m.exec(gateJob)?.[1]);
    const runGatesStep = getRunGatesStep(ci) ?? '';
    const stepTimeoutMin = Number(/^\s+timeout-minutes:\s*(\d+)\s*$/m.exec(runGatesStep)?.[1]);

    const stepPerCall = /PIXEL_GATE_TIMEOUT_MS:\s*['"]?(\d+)['"]?/.exec(runGatesStep)?.[1];
    const defaultPerCall = /timeoutMs\s*=.*:\s*([\d_]+)/.exec(runScript)?.[1]?.replace(/_/g, '');
    const perCallMs = Number(stepPerCall ?? defaultPerCall);

    expect(perCallMs).toBeGreaterThan(0);
    expect(stepTimeoutMin).toBeGreaterThan(0);
    expect(jobTimeoutMin).toBeGreaterThan(0);

    const worstCaseMs = pgConfig.routes.length * pgConfig.viewports.length * perCallMs;
    expect(worstCaseMs).toBeLessThan(stepTimeoutMin * 60_000);
    expect(stepTimeoutMin).toBeLessThan(jobTimeoutMin);
  });

  it('uses one Playwright version for the site and the gate', () => {
    const pinned = /PLAYWRIGHT_VERSION:\s*'?([\d.]+)'?/.exec(ci)?.[1];
    expect(pinned).toBeTruthy();
    expect(pkg.devDependencies['@playwright/test']).toBe(pinned);
  });

  it('has no secrets in a job-level if', () => {
    expect(ci).not.toMatch(/^    if:.*secrets\./m);
  });

  it('pins pixel-perfect-gate to the expected eval-tools-for-agents commit SHA', () => {
    const repo = /^\s*PIXEL_GATE_REPO:\s*'?([^\s'#]+)'?/m.exec(ci)?.[1];
    expect(repo).toBe(EXPECTED_PIXEL_GATE_REPO);

    const { sha, short } = readPixelGatePin();
    expect(sha).toMatch(/^[0-9a-f]{40}$/);
    expect(sha).toBe(EXPECTED_PIXEL_GATE_SHA);

    const lines = ci.split(/\r?\n/);
    const shaIdx = lines.findIndex((l) => /^\s*PIXEL_GATE_SHA:/.test(l));
    expect(shaIdx).toBeGreaterThan(0);
    let i = shaIdx - 1;
    while (i >= 0 && /^\s*PIXEL_GATE_/.test(lines[i])) i--;
    const commentLines = [];
    while (i >= 0 && /^\s*#/.test(lines[i])) {
      commentLines.unshift(lines[i]);
      i--;
    }
    expect(commentLines.join('\n')).toContain(short);
  });

  it('names the current CI pixel-gate pin in active spec, docs, and US-001 backlog', () => {
    const { sha, short } = readPixelGatePin();
    expect(sha).toMatch(/^[0-9a-f]{40}$/);

    const activePinDocs = [
      'specs/001-foundations-guardrails/spec.md',
      'docs/architecture/adr/0005-pixel-gate-linux-pinned.md',
      'docs/devops/ci-cd.md',
    ];
    for (const relPath of activePinDocs) {
      const content = fs.readFileSync(path.join(root, relPath), 'utf8');
      expect(content, `${relPath} should name current pin ${short}`).toContain(short);
    }

    const us001 = stories.find((s) => s.id === 'US-001');
    expect(us001, 'US-001 not found in docs/product/backlog.mjs').toBeDefined();
    expect(us001.desc, 'US-001 desc should name current pin').toContain(short);
    const gateAc = us001.ac.find(([given]) => /pixel-gate/i.test(given));
    expect(gateAc, 'US-001 pixel-gate AC not found').toBeDefined();
    expect(gateAc.join(' '), 'US-001 pixel-gate AC should name current pin').toContain(short);
  });

  it('checks out eval-tools without persisting credentials and uploads .visual-eval as pixel-gate-reports', () => {
    const gateJob = getJobBlocks(ci).find((b) => /^pixel-gate:/m.test(b)) ?? '';
    const steps = gateJob.split(/^      - /m).slice(1);
    const evalCheckout = steps.find((s) => /repository:\s*\$\{\{\s*env\.PIXEL_GATE_REPO\s*\}\}/.test(s));
    expect(evalCheckout, 'eval-tools checkout step not found').toBeDefined();
    expect(evalCheckout).toMatch(/persist-credentials:\s*false\b/);

    const upload = steps.find((s) => /name:\s*pixel-gate-reports/.test(s));
    expect(upload, 'pixel-gate-reports upload step not found').toBeDefined();
    expect(upload).toMatch(/^\s*\.visual-eval\s*$/m);
    expect(upload).toMatch(/include-hidden-files:\s*true\b/);
  });

    it('records D-041 as re-verified on CI run 47442741626 rather than retaken', () => {
    const log = fs.readFileSync(path.join(root, 'docs/decision-log.md'), 'utf8');
    const d041Row = /^\|[ \t]*D-041[ \t]*\|[^\n]*$/m.exec(log)?.[0];
    expect(d041Row, 'missing D-041 row in docs/decision-log.md').toBeDefined();
    expect(d041Row).toMatch(/re-verified/i);
    expect(d041Row).toContain('47442741626');
    expect(d041Row).not.toMatch(/retaken/i);
  });

  it('records D-042 as re-verified on CI run 47457281636 rather than retaken', () => {
    const log = fs.readFileSync(path.join(root, 'docs/decision-log.md'), 'utf8');
    const d042Row = /^\|[ \t]*D-042[ \t]*\|[^\n]*$/m.exec(log)?.[0];
    expect(d042Row, 'missing D-042 row in docs/decision-log.md').toBeDefined();
    expect(d042Row).toMatch(/re-verified/i);
    expect(d042Row).toContain('47457281636');
    expect(d042Row).not.toMatch(/retaken/i);
  });
});
