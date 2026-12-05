// @vitest-environment node
// Tests for scripts/pixel-gate/run.mjs using a fake `pixel-gate` binary, so no browser is needed.
// Skipped on Windows: the fake binary is a shebang script (CI runs on Linux).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const RUN = path.resolve(import.meta.dirname, 'run.mjs');
const REAL_CONFIG = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, '../../pixel-gate/pixel-gate.config.json'), 'utf8')
);

const FAKE_BIN = `#!/usr/bin/env node
const fs = require('node:fs');
if (process.env.FAKE_ARGS_LOG) fs.appendFileSync(process.env.FAKE_ARGS_LOG, JSON.stringify(process.argv.slice(2)) + '\\n');
const mode = process.env.FAKE_MODE || 'pass';
const report = (o) => process.stdout.write(JSON.stringify({ findings: [], gates: {}, error: null, ...o }));
if (mode === 'pass') { report({ passed: true }); }
else if (mode === 'page-fail') { report({ passed: false, findings: [{ gate: 'gate1', severity: 'fail', id: 'x' }] }); }
else if (mode === 'infra-report') { report({ passed: false, error: { message: "browserType.launch: Executable doesn't exist at /x/chromium" } }); process.exit(1); }
else if (mode === 'infra-string') { report({ passed: false, error: 'page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:1/' }); process.exit(1); }
else if (mode === 'crash') { process.stderr.write('TypeError: boom\\n    at gate.mjs:1'); process.exit(7); }
else if (mode === 'null-json') { process.stdout.write('null'); }
else if (mode === 'array-json') { process.stdout.write('[]'); }
else if (mode === 'missing-passed') { process.stdout.write(JSON.stringify({ findings: [], gates: {}, error: null })); }
else if (mode === 'passed-with-error') { report({ passed: true, error: { message: 'x' } }); }
else if (mode === 'gate2-regression') {
  report({
    passed: false,
    findings: [{ gate: 'gate2', severity: 'fail', id: 'visual-diff' }],
    gates: { gate2: { mismatchPct: 0.17 } },
  });
}
else if (mode === 'dim-mismatch') {
  report({
    passed: false,
    findings: [{ gate: 'gate2', severity: 'fail', id: 'dimension-mismatch' }],
    gates: {
      gate2: {
        mismatchPct: null,
        error: 'Dimension mismatch: Reference is 1440x3690, Actual is 1440x3698. Recapture reference.',
      },
    },
  });
}
else if (mode === 'fail-match') {
  const match = process.env.FAKE_MATCH || '';
  if (match && process.argv.join(' ').includes(match)) {
    report({ passed: false, findings: [{ gate: 'gate1', severity: 'fail', id: 'x' }] });
  } else {
    report({ passed: true });
  }
}
else if (mode === 'hang') { setTimeout(() => {}, 2500); }
`;

describe.skipIf(process.platform === 'win32')('scripts/pixel-gate/run.mjs', () => {
  let tmp;
  let bin;
  let argsLog;

  function writeConfig(overrides = {}) {
    const cfg = {
      ...REAL_CONFIG,
      routes: [
        { id: 'home', path: '/' },
        { id: 'other', path: '/other' },
      ],
      viewports: [{ name: 'desktop', width: 1440, height: 900 }],
      ...overrides,
    };
    fs.writeFileSync(path.join(tmp, 'pixel-gate', 'pixel-gate.config.json'), JSON.stringify(cfg));
  }

  function createRef(routeId, viewportName = 'desktop') {
    const refDir = path.join(tmp, 'pixel-gate', 'references', routeId);
    fs.mkdirSync(refDir, { recursive: true });
    fs.writeFileSync(path.join(refDir, `${viewportName}.png`), 'stub');
  }

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-run-'));
    fs.mkdirSync(path.join(tmp, 'pixel-gate'));
    writeConfig();
    bin = path.join(tmp, 'fake-gate');
    fs.writeFileSync(bin, FAKE_BIN, { mode: 0o755 });
    argsLog = path.join(tmp, 'args.log');
  });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

  function run(env = {}) {
    const r = spawnSync(process.execPath, [RUN], {
      cwd: tmp,
      encoding: 'utf8',
      env: {
        PATH: process.env.PATH,
        PIXEL_GATE_BIN: bin,
        PIXEL_GATE_BASE_URL: 'http://127.0.0.1:1',
        FAKE_ARGS_LOG: argsLog,
        ...env,
      },
    });
    const summaryPath = path.join(tmp, '.visual-eval/ci/summary.md');
    const summary = fs.existsSync(summaryPath) ? fs.readFileSync(summaryPath, 'utf8') : '';
    return { code: r.status, out: r.stdout + r.stderr, summary };
  }

  it('exits 0 when every route passes', () => {
    const r = run({ FAKE_MODE: 'pass' });
    expect(r.code).toBe(0);
    expect(r.summary).toContain('| home | desktop | pass');
    expect(r.summary).not.toMatch(/infrastructure/i);
  });

  it('runs every route x viewport', () => {
    run();
    const calls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(calls.map((c) => c[c.indexOf('--url') + 1])).toEqual(['http://127.0.0.1:1/', 'http://127.0.0.1:1/other']);
  });

  it('wires the config file and threshold into the gate CLI', () => {
    run();
    const call = JSON.parse(fs.readFileSync(argsLog, 'utf8').trim().split('\n')[0]);
    expect(call[call.indexOf('--config') + 1]).toBe(path.join('pixel-gate', 'pixel-gate.config.json'));
    expect(call[call.indexOf('--threshold') + 1]).toBe(String(REAL_CONFIG.threshold));
  });

  it('page failures do not fail the job in report-only mode', () => {
    const r = run({ FAKE_MODE: 'page-fail' });
    expect(r.code).toBe(0);
    expect(r.summary).toContain('FAIL');
    expect(r.summary).not.toMatch(/infrastructure/i);
  });

  it('page failures fail the job when PIXEL_GATE_BLOCKING=1', () => {
    createRef('home');
    createRef('other');
    expect(run({ FAKE_MODE: 'page-fail', PIXEL_GATE_BLOCKING: '1' }).code).toBe(1);
  });

  it('reports a gate-reported infra error readably and exits non-zero in report-only mode', () => {
    const r = run({ FAKE_MODE: 'infra-report' });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/infrastructure error/i);
    expect(r.summary).toContain("Executable doesn't exist");
    expect(r.summary).not.toContain('[object Object]');
    expect(r.out).not.toContain('[object Object]');
  });

  it('treats an unreachable site (string error) as an infra error', () => {
    const r = run({ FAKE_MODE: 'infra-string' });
    expect(r.code).toBe(2);
    expect(r.summary).toContain('ERR_CONNECTION_REFUSED');
    expect(r.summary).not.toContain('[object Object]');
  });

  it('treats a gate crash (no JSON on stdout) as an infra error and shows stderr', () => {
    const r = run({ FAKE_MODE: 'crash' });
    expect(r.code).toBe(2);
    expect(r.summary).toContain('TypeError: boom');
    expect(r.summary).toMatch(/exit code 7/);
  });

  it('treats a missing gate binary as an infra error with a clear message', () => {
    const r = run({ PIXEL_GATE_BIN: path.join(tmp, 'does-not-exist') });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/not found/i);
  });

  it('keeps page failures and infra errors apart in the summary', () => {
    // route 1 fails the page, route 2 hits an infra error (mode switches per call)
    fs.writeFileSync(
      bin,
      FAKE_BIN.replace("const mode = process.env.FAKE_MODE || 'pass';", "const mode = process.argv.join(' ').includes('/other') ? 'infra-report' : 'page-fail';")
    );
    const r = run();
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/\| home \| desktop \| FAIL/);
    expect(r.summary).toMatch(/\| other \| desktop \| INFRA ERROR/);
  });

  it('treats a gate printing JSON null as an infra error with exit 2 and no TypeError', () => {
    const r = run({ FAKE_MODE: 'null-json' });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/INFRA ERROR/);
    expect(r.summary).toMatch(/infrastructure error/i);
    expect(r.out).not.toMatch(/TypeError/);
    expect(r.summary).not.toMatch(/TypeError/);
  });

  it('treats a JSON report without a boolean passed field as an infra error with exit 2', () => {
    const r = run({ FAKE_MODE: 'missing-passed' });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/INFRA ERROR/);
    expect(r.summary).toMatch(/infrastructure error/i);
  });

  it('passes --full-page on every call when config has fullPage: true', () => {
    writeConfig({ fullPage: true });
    const r = run({ FAKE_MODE: 'pass' });
    expect(r.code).toBe(0);
    const calls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(calls.length).toBe(2);
    for (const call of calls) {
      expect(call).toContain('--full-page');
    }
  });

  it('uses route.path as given, including query strings like /?pg=1', () => {
    writeConfig({
      routes: [
        { id: 'home', path: '/?pg=1' },
        { id: 'other', path: '/other' },
      ],
    });
    const r = run({ FAKE_MODE: 'pass' });
    expect(r.code).toBe(0);
    const calls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(calls.map((c) => c[c.indexOf('--url') + 1])).toEqual([
      'http://127.0.0.1:1/?pg=1',
      'http://127.0.0.1:1/other',
    ]);
  });

  it('with PIXEL_GATE_BLOCKING=1, exits 1 when a blocking route fails', () => {
    writeConfig({
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'other', path: '/other', blocking: false },
      ],
    });
    createRef('home');
    const r = run({ FAKE_MODE: 'fail-match', FAKE_MATCH: '/?pg=1', PIXEL_GATE_BLOCKING: '1' });
    expect(r.code).toBe(1);
    expect(r.summary).toMatch(/\| home \| desktop \| FAIL/);
  });

  it('with PIXEL_GATE_BLOCKING=1, exits 0 and labels report-only when only a non-blocking route fails', () => {
    writeConfig({
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'other', path: '/other', blocking: false },
      ],
    });
    createRef('home');
    const r = run({ FAKE_MODE: 'fail-match', FAKE_MATCH: '/other', PIXEL_GATE_BLOCKING: '1' });
    expect(r.code).toBe(0);
    expect(r.summary).toMatch(/\| home \| desktop \| pass/);
    expect(r.summary).toMatch(/\| other \| desktop \|.*FAIL.*report-only/i);
  });

  it('with PIXEL_GATE_BLOCKING=0, nothing blocks even if a blocking route fails', () => {
    writeConfig({
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'other', path: '/other', blocking: false },
      ],
    });
    const r = run({ FAKE_MODE: 'page-fail', PIXEL_GATE_BLOCKING: '0' });
    expect(r.code).toBe(0);
  });

  it('kills a hanging gate call after PIXEL_GATE_TIMEOUT_MS and reports INFRA ERROR exit 2', () => {
    writeConfig({
      routes: [{ id: 'home', path: '/' }],
      viewports: [{ name: 'desktop', width: 1440, height: 900 }],
    });
    const start = Date.now();
    const r = run({ FAKE_MODE: 'hang', PIXEL_GATE_TIMEOUT_MS: '200' });
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(1800);
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/INFRA ERROR/);
    expect(r.summary).toMatch(/timed? ?out/i);
  });

  it('treats a JSON array report as an infra error with exit 2', () => {
    const r = run({ FAKE_MODE: 'array-json' });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/INFRA ERROR/);
    expect(r.summary).toMatch(/infrastructure error/i);
  });

  it('treats { passed: true, error: { message } } as an infra error with exit 2', () => {
    const r = run({ FAKE_MODE: 'passed-with-error' });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/INFRA ERROR/);
    expect(r.summary).toContain('x');
  });

  it('lets route.fullPage false omit --full-page while other routes keep it', () => {
    writeConfig({
      fullPage: true,
      routes: [
        { id: 'home', path: '/?pg=1' },
        { id: 'home-fold', path: '/?pg=1', fullPage: false },
      ],
    });
    const r = run({ FAKE_MODE: 'pass' });
    expect(r.code).toBe(0);
    const calls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(calls[0]).toContain('--full-page');
    expect(calls[1]).not.toContain('--full-page');
  });

  it('passes --selector when route.selector is set and omits it otherwise', () => {
    writeConfig({
      fullPage: true,
      routes: [
        { id: 'home', path: '/?pg=1' },
        { id: 'home-footer', path: '/?pg=1', selector: 'footer' },
      ],
    });
    const r = run({ FAKE_MODE: 'pass' });
    expect(r.code).toBe(0);
    const calls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(calls[0]).not.toContain('--selector');
    expect(calls[1][calls[1].indexOf('--selector') + 1]).toBe('footer');
  });

  it('passes route.maxDiff when set and falls back to global maxDiff', () => {
    writeConfig({
      maxDiff: 0.08,
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'other', path: '/other', blocking: false, maxDiff: 0.5 },
      ],
    });
    const r = run({ FAKE_MODE: 'pass' });
    expect(r.code).toBe(0);
    const calls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(calls[0][calls[0].indexOf('--max-diff') + 1]).toBe('0.08');
    expect(calls[1][calls[1].indexOf('--max-diff') + 1]).toBe('0.5');
  });

  it('exits 1 on a known gate2 mismatch regression on a blocking route when PIXEL_GATE_BLOCKING=1', () => {
    writeConfig({
      maxDiff: 0.08,
      routes: [{ id: 'home-fold', path: '/?pg=1', fullPage: false, blocking: true }],
    });
    const refDir = path.join(tmp, 'pixel-gate', 'references', 'home-fold');
    fs.mkdirSync(refDir, { recursive: true });
    fs.writeFileSync(path.join(refDir, 'desktop.png'), 'stub');
    const r = run({ FAKE_MODE: 'gate2-regression', PIXEL_GATE_BLOCKING: '1' });
    expect(r.code).toBe(1);
    expect(r.summary).toMatch(/\| home-fold \| desktop \| FAIL \|.*0\.17%/);
  });

  it('renders a Gate 2 dimension mismatch as "size changed WxH -> WxH", never "n/a%"', () => {
    writeConfig({
      routes: [{ id: 'home', path: '/?pg=1', blocking: true }],
    });
    createRef('home');
    const r = run({ FAKE_MODE: 'dim-mismatch', PIXEL_GATE_BLOCKING: '1' });
    expect(r.code).toBe(1);
    expect(r.summary).toContain('size changed 1440x3690 -> 1440x3698');
    expect(r.summary).not.toContain('n/a%');
  });

  it('treats a missing reference on a blocking route as INFRA ERROR exit 2 naming the missing path', () => {
    writeConfig({
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'home-fold', path: '/?pg=1', fullPage: false, blocking: true },
      ],
    });
    createRef('home');
    const r = run({ FAKE_MODE: 'pass', PIXEL_GATE_BLOCKING: '1' });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/\| home \| desktop \| pass/);
    expect(r.summary).toMatch(/\| home-fold \| desktop \| INFRA ERROR/);
    expect(r.summary).toContain(path.join('references', 'home-fold', 'desktop.png'));
  });

  it('exits 2 (infra wins over exit 1) when one blocking route fails and another is missing its reference', () => {
    writeConfig({
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'home-fold', path: '/?pg=1', fullPage: false, blocking: true },
      ],
    });
    createRef('home');
    const r = run({ FAKE_MODE: 'page-fail', PIXEL_GATE_BLOCKING: '1' });
    expect(r.code).toBe(2);
    expect(r.summary).toMatch(/\| home \| desktop \| FAIL/);
    expect(r.summary).toMatch(/\| home-fold \| desktop \| INFRA ERROR/);
  });

  it('allows a missing reference on a non-blocking route when PIXEL_GATE_BLOCKING=1', () => {
    writeConfig({
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'other', path: '/other', blocking: false },
      ],
    });
    createRef('home');
    const r = run({ FAKE_MODE: 'pass', PIXEL_GATE_BLOCKING: '1' });
    expect(r.code).toBe(0);
    expect(r.summary).toMatch(/\| home \| desktop \| pass/);
    expect(r.summary).toMatch(/\| other \| desktop \| pass \| 0 \| no reference yet \|/);
  });

  it('allows a missing reference in report-only mode with "no reference yet" and exit 0', () => {
    writeConfig({
      routes: [{ id: 'home', path: '/?pg=1', blocking: true }],
    });
    const rUnset = run({ FAKE_MODE: 'pass' });
    expect(rUnset.code).toBe(0);
    expect(rUnset.summary).toMatch(/\| home \| desktop \| pass \| 0 \| no reference yet \|/);

    const rZero = run({ FAKE_MODE: 'pass', PIXEL_GATE_BLOCKING: '0' });
    expect(rZero.code).toBe(0);
    expect(rZero.summary).toMatch(/\| home \| desktop \| pass \| 0 \| no reference yet \|/);
  });

  it('passes and fails as before when PIXEL_GATE_BLOCKING=1 and all blocking references exist', () => {
    writeConfig({
      routes: [{ id: 'home', path: '/?pg=1', blocking: true }],
    });
    createRef('home');

    const rPass = run({ FAKE_MODE: 'pass', PIXEL_GATE_BLOCKING: '1' });
    expect(rPass.code).toBe(0);
    expect(rPass.summary).toMatch(/\| home \| desktop \| pass/);

    const rFail = run({ FAKE_MODE: 'page-fail', PIXEL_GATE_BLOCKING: '1' });
    expect(rFail.code).toBe(1);
    expect(rFail.summary).toMatch(/\| home \| desktop \| FAIL/);
  });

  it('passes --no-step-summary on every CLI invocation (including calls that hit infra errors)', () => {
    const rPass = run({ FAKE_MODE: 'pass' });
    expect(rPass.code).toBe(0);
    const passCalls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(passCalls.length).toBe(2);
    for (const call of passCalls) {
      expect(call).toContain('--no-step-summary');
    }

    fs.unlinkSync(argsLog);
    const rInfra = run({ FAKE_MODE: 'infra-report' });
    expect(rInfra.code).toBe(2);
    const infraCalls = fs.readFileSync(argsLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(infraCalls.length).toBe(2);
    for (const call of infraCalls) {
      expect(call).toContain('--no-step-summary');
    }
  });

  it('includes a Limit column after Gate 2 mismatch with per-route maxDiff values', () => {
    writeConfig({
      maxDiff: 0.08,
      routes: [
        { id: 'home', path: '/?pg=1', blocking: true },
        { id: 'other', path: '/other', blocking: false, maxDiff: 0.5 },
      ],
    });
    const r = run({ FAKE_MODE: 'pass' });
    expect(r.code).toBe(0);
    expect(r.summary).toContain(
      '| Route | Viewport | Result | Gate 1 fails | Gate 2 mismatch | Limit | Gate 3 fails | Error |'
    );
    expect(r.summary).toContain('| home | desktop | pass | 0 | no reference yet | 0.08% | 0 |');
    expect(r.summary).toContain('| other | desktop | pass | 0 | no reference yet | 0.5% | 0 |');
  });

  it('appends a single summary table to GITHUB_STEP_SUMMARY matching summary.md without binary headings', () => {
    const stepSummaryPath = path.join(tmp, 'step-summary.md');
    const r = run({ FAKE_MODE: 'pass', GITHUB_STEP_SUMMARY: stepSummaryPath });
    expect(r.code).toBe(0);
    const stepSummary = fs.readFileSync(stepSummaryPath, 'utf8');
    expect(stepSummary).toBe(r.summary);
    expect(stepSummary.match(/^### pixel-perfect-gate\b/gm)).toHaveLength(1);
    expect(stepSummary).not.toContain('## Pixel gate');
  });
});
