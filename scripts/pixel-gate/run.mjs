#!/usr/bin/env node
// Runs pixel-perfect-gate for every route x viewport in pixel-gate/pixel-gate.config.json.
// - Always: Gate 1 (layout/runtime) + Gate 3 static audit via --url.
// - When references/<route>/<viewport>.png exists: Gate 2 visual diff via --ref.
// Writes reports to .visual-eval/ci/ and a markdown summary (GITHUB_STEP_SUMMARY when set).
// Exit code: non-zero only when PIXEL_GATE_BLOCKING=1 and something failed.
//
// Env: PIXEL_GATE_BIN (default: pixel-gate), PIXEL_GATE_BASE_URL (overrides config baseUrl),
//      PIXEL_GATE_BLOCKING (0|1), PIXEL_GATE_RUN_ID, PIXEL_GATE_ITERATION (1..5).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const dir = path.resolve('pixel-gate');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'pixel-gate.config.json'), 'utf8'));
const bin = process.env.PIXEL_GATE_BIN || 'pixel-gate';
const base = (process.env.PIXEL_GATE_BASE_URL || cfg.baseUrl).replace(/\/$/, '');
const blocking = process.env.PIXEL_GATE_BLOCKING === '1';
const runId = process.env.PIXEL_GATE_RUN_ID || `local-${Date.now()}`;
const iteration = process.env.PIXEL_GATE_ITERATION || '1';
const outRoot = path.resolve('.visual-eval/ci');
fs.mkdirSync(outRoot, { recursive: true });

const rows = [];
let failed = 0;
for (const route of cfg.routes) {
  for (const vp of cfg.viewports) {
    const ref = path.join(dir, cfg.references || 'references', route.id, `${vp.name}.png`);
    const hasRef = fs.existsSync(ref);
    const out = path.join('.visual-eval', 'ci', `${route.id}-${vp.name}`);
    const args = ['--url', `${base}${route.path}`, '--viewport', `${vp.width}x${vp.height}`, '--gate3-static',
      '--iteration', iteration, '--run-id', runId, '--out', out, '--max-diff', String(cfg.maxDiff ?? 0.5), '--harness', 'cli'];
    if (hasRef) args.push('--ref', ref, '--dpr', String(cfg.dpr ?? 1));
    const masks = route.masks || cfg.masks || [];
    if (masks.length) args.push('--mask', masks.join(','));
    const r = spawnSync(bin, args, { encoding: 'utf8', shell: process.platform === 'win32' });
    let report;
    try { report = JSON.parse(r.stdout); } catch { report = { passed: false, error: (r.stderr || r.stdout || '').slice(0, 400), findings: [] }; }
    fs.writeFileSync(path.join(outRoot, `${route.id}-${vp.name}.json`), JSON.stringify(report, null, 2));
    const byGate = {};
    for (const f of report.findings || []) if (f.severity === 'fail') byGate[f.gate] = (byGate[f.gate] || 0) + 1;
    const mismatch = report.gates?.gate2?.mismatchPct;
    if (!report.passed) failed++;
    rows.push(`| ${route.id} | ${vp.name} | ${report.passed ? 'pass' : 'FAIL'} | ${byGate.gate1 || 0} | ${hasRef ? (mismatch ?? 'n/a') + '%' : 'no reference yet'} | ${byGate.gate3 || 0} | ${report.error ? String(report.error).slice(0, 80) : ''} |`);
  }
}

const summary = `### pixel-perfect-gate (${blocking ? 'blocking' : 'report-only'})\n\n| Route | Viewport | Result | Gate 1 fails | Gate 2 mismatch | Gate 3 fails | Error |\n|---|---|---|---|---|---|---|\n${rows.join('\n')}\n\nReports: \`.visual-eval/ci/*.json\` (uploaded as the \`pixel-gate-reports\` artifact).\n`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
fs.writeFileSync(path.join(outRoot, 'summary.md'), summary);
process.exit(blocking && failed ? 1 : 0);
