#!/usr/bin/env node
// Runs pixel-perfect-gate for every route x viewport in pixel-gate/pixel-gate.config.json.
// - Always: Gate 1 (layout/runtime) + Gate 3 static audit via --url (route.path used verbatim, e.g. /?pg=1).
// - When config has fullPage: true: passes --full-page.
// - When references/<route>/<viewport>.png exists: Gate 2 visual diff via --ref.
// Writes reports to .visual-eval/ci/ and a markdown summary (GITHUB_STEP_SUMMARY when set).
// Exit codes: 0 ok (page failures are only reported unless PIXEL_GATE_BLOCKING=1 and route.blocking !== false);
//   1 page failures on a blocking route with PIXEL_GATE_BLOCKING=1;
//   2 infrastructure error (no browser, dead port, gate crash, invalid JSON, timeout or missing binary), always, even in report-only mode.
// The config is passed with --config so the gate applies allowNetwork; --threshold comes from the same file.
//
// Env: PIXEL_GATE_BIN (default: pixel-gate), PIXEL_GATE_BASE_URL (overrides config baseUrl),
//      PIXEL_GATE_BLOCKING (0|1), PIXEL_GATE_TIMEOUT_MS (default: 180000),
//      PIXEL_GATE_RUN_ID, PIXEL_GATE_ITERATION (1..5).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const dir = path.resolve('pixel-gate');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'pixel-gate.config.json'), 'utf8'));
const bin = process.env.PIXEL_GATE_BIN || 'pixel-gate';
const base = (process.env.PIXEL_GATE_BASE_URL || cfg.baseUrl).replace(/\/$/, '');
const blocking = process.env.PIXEL_GATE_BLOCKING === '1';
const parsedTimeout = Number(process.env.PIXEL_GATE_TIMEOUT_MS);
const timeoutMs = Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 180_000;
const runId = process.env.PIXEL_GATE_RUN_ID || `local-${Date.now()}`;
const iteration = process.env.PIXEL_GATE_ITERATION || '1';
const configArg = path.join('pixel-gate', 'pixel-gate.config.json');
const outRoot = path.resolve('.visual-eval/ci');
fs.mkdirSync(outRoot, { recursive: true });

const rows = [];
const infraErrors = [];
let blockingFailed = 0;

// A gate "error" means the gate could not give a verdict about the page: no browser, dead port,
// unreadable reference, or the gate itself crashed. It is NOT a page failure.
function errorMessage(error) {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (typeof error.message === 'string') return error.message;
  try { return JSON.stringify(error); } catch { return String(error); }
}

function oneLine(text, max = 300) {
  const t = String(text).replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max)}...` : t;
}

function runGate(args) {
  const r = spawnSync(bin, args, { encoding: 'utf8', shell: process.platform === 'win32', timeout: timeoutMs });
  if (r.error) {
    let message;
    if (r.error.code === 'ETIMEDOUT') {
      message = `pixel-gate timed out after ${timeoutMs}ms`;
    } else if (r.error.code === 'ENOENT') {
      message = `pixel-gate binary "${bin}" not found. Install it and put it on PATH, or set PIXEL_GATE_BIN.`;
    } else {
      message = `could not start pixel-gate: ${r.error.message}`;
    }
    return { infra: message, report: { passed: false, error: { message }, findings: [] } };
  }
  let report;
  try {
    report = JSON.parse(r.stdout);
  } catch {
    const how = r.status === null ? `killed by ${r.signal}` : `exit code ${r.status}`;
    const detail = oneLine(r.stderr || r.stdout || 'no output');
    const message = `pixel-gate crashed or printed no JSON report (${how}): ${detail}`;
    return { infra: message, report: { passed: false, error: { message }, findings: [] } };
  }
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    const got = report === null ? 'null' : Array.isArray(report) ? 'array' : typeof report;
    const message = `pixel-gate printed an invalid JSON report (expected object, got ${got})`;
    return { infra: message, report: { passed: false, error: { message }, findings: [] } };
  }
  const message = errorMessage(report.error);
  if (message) return { infra: oneLine(message), report };
  if (typeof report.passed !== 'boolean') {
    const invalid = `pixel-gate report is missing a boolean "passed" field (got ${typeof report.passed})`;
    return { infra: invalid, report: { ...report, passed: false, error: { message: invalid } } };
  }
  return { infra: null, report };
}

for (const route of cfg.routes) {
  const routeBlocking = blocking && route.blocking !== false;
  for (const vp of cfg.viewports) {
    const ref = path.join(dir, cfg.references || 'references', route.id, `${vp.name}.png`);
    const hasRef = fs.existsSync(ref);
    const out = path.join('.visual-eval', 'ci', `${route.id}-${vp.name}`);
    const args = ['--url', `${base}${route.path}`, '--viewport', `${vp.width}x${vp.height}`, '--gate3-static',
      '--iteration', iteration, '--run-id', runId, '--out', out, '--max-diff', String(cfg.maxDiff ?? 0.5),
      '--threshold', String(cfg.threshold ?? 0.1), '--config', configArg, '--harness', 'cli'];
    if (cfg.fullPage) args.push('--full-page');
    if (hasRef) args.push('--ref', ref, '--dpr', String(cfg.dpr ?? 1));
    const masks = route.masks || cfg.masks || [];
    if (masks.length) args.push('--mask', masks.join(','));
    const { infra, report } = runGate(args);
    fs.writeFileSync(path.join(outRoot, `${route.id}-${vp.name}.json`), JSON.stringify(report, null, 2));
    if (infra) {
      infraErrors.push({ route: route.id, viewport: vp.name, message: infra });
      rows.push(`| ${route.id} | ${vp.name} | INFRA ERROR | - | - | - | ${infra.replace(/\|/g, '\\|')} |`);
      continue;
    }
    const byGate = {};
    for (const f of report.findings || []) if (f.severity === 'fail') byGate[f.gate] = (byGate[f.gate] || 0) + 1;
    const mismatch = report.gates?.gate2?.mismatchPct;
    if (!report.passed && routeBlocking) blockingFailed++;
    const resultLabel = report.passed ? 'pass' : (routeBlocking ? 'FAIL' : 'FAIL (report-only)');
    rows.push(`| ${route.id} | ${vp.name} | ${resultLabel} | ${byGate.gate1 || 0} | ${hasRef ? (mismatch ?? 'n/a') + '%' : 'no reference yet'} | ${byGate.gate3 || 0} |  |`);
  }
}

const infraSection = infraErrors.length
  ? `\n### Infrastructure errors (${infraErrors.length})\n\nThe gate could not run, so these routes have no verdict. This fails the job even in report-only mode.\n\n${infraErrors.map((e) => `- ${e.route} / ${e.viewport}: ${e.message}`).join('\n')}\n`
  : '';
const summary = `### pixel-perfect-gate (${blocking ? 'blocking' : 'report-only'})\n\n| Route | Viewport | Result | Gate 1 fails | Gate 2 mismatch | Gate 3 fails | Error |\n|---|---|---|---|---|---|---|\n${rows.join('\n')}\n${infraSection}\nReports: \`.visual-eval/ci/*.json\` (uploaded as the \`pixel-gate-reports\` artifact).\n`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
fs.writeFileSync(path.join(outRoot, 'summary.md'), summary);
if (infraErrors.length) {
  console.error(`pixel-gate: ${infraErrors.length} infrastructure error(s); exiting 2.`);
  process.exit(2);
}
process.exit(blockingFailed ? 1 : 0);
