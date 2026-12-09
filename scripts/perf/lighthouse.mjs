#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const PORT = 3431;
const BASE_URL = `http://127.0.0.1:${PORT}/`;
const SERVER_TIMEOUT_MS = 60_000;
const READINESS_FETCH_TIMEOUT_MS = 5_000;
const MAX_LOG_BYTES = 4096;
const root = process.cwd();

function isDead(proc) {
  return proc.exitCode !== null || proc.signalCode !== null;
}

function formatLogTail(tail) {
  const trimmed = tail.trim();
  return trimmed ? `\n--- next start output (last ${MAX_LOG_BYTES} B) ---\n${trimmed}` : '';
}

function assertBuildExists() {
  const indexHtml = path.join(root, '.next/server/app/index.html');
  if (!fs.existsSync(indexHtml)) {
    console.error('Missing .next/server/app/index.html. Run "pnpm build" before "pnpm perf:lighthouse".');
    process.exit(2);
  }
}

async function resolveChromePath() {
  if (process.env.CHROME_PATH) {
    return process.env.CHROME_PATH;
  }
  const { chromium } = await import('@playwright/test');
  return chromium.executablePath();
}

async function waitForServer(url, timeoutMs, serverProc, getSpawnError, getLogTail) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const spawnErr = getSpawnError();
    if (spawnErr) {
      throw new Error(`Failed to spawn next start: ${spawnErr.message}${formatLogTail(getLogTail())}`);
    }
    if (isDead(serverProc)) {
      throw new Error(
        `next start exited early (code ${serverProc.exitCode}, signal ${serverProc.signalCode})${formatLogTail(getLogTail())}`
      );
    }
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(READINESS_FETCH_TIMEOUT_MS) });
      if (res.status === 200) return;
    } catch {
      // Server not listening yet or request timed out.
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out after ${timeoutMs}ms waiting for ${url}${formatLogTail(getLogTail())}`);
}

function runCommand(cmd, args, env, onSpawn) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit', env });
    onSpawn?.(child);
    child.on('error', reject);
    child.on('close', (code) => resolve(code ?? 1));
  });
}

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function formatSummary(lhrReports) {
  const pickScore = (cat) =>
    median(
      lhrReports
        .map((r) => r.categories?.[cat]?.score)
        .filter((v) => typeof v === 'number')
        .map((v) => Math.round(v * 100))
    );
  const pickAudit = (id) =>
    median(lhrReports.map((r) => r.audits?.[id]?.numericValue).filter((v) => typeof v === 'number'));

  const perf = pickScore('performance');
  const a11y = pickScore('accessibility');
  const bp = pickScore('best-practices');
  const seo = pickScore('seo');
  const lcp = pickAudit('largest-contentful-paint');
  const cls = pickAudit('cumulative-layout-shift');
  const tbt = pickAudit('total-blocking-time');
  const bytes = pickAudit('total-byte-weight');

  return [
    `### Lighthouse CI mobile summary (median across ${lhrReports.length} runs on \`/\`)`,
    '',
    '| Metric | Median | Error tier | Warn tier (constitution) |',
    '|---|---:|---:|---:|',
    `| Performance | ${perf ?? '-'} | >= 85 | >= 90 |`,
    `| Accessibility | ${a11y ?? '-'} | >= 95 | >= 95 |`,
    `| Best Practices | ${bp ?? '-'} | >= 95 | >= 95 |`,
    `| SEO | ${seo ?? '-'} | >= 95 | >= 95 |`,
    `| LCP (ms) | ${lcp !== null ? Math.round(lcp) : '-'} | <= 4200 | <= 2500 |`,
    `| CLS | ${cls !== null ? cls.toFixed(4) : '-'} | <= 0.08 | <= 0.05 |`,
    `| TBT (ms) | ${tbt !== null ? Math.round(tbt) : '-'} | <= 300 | <= 200 |`,
    `| Total bytes | ${bytes !== null ? Math.round(bytes) : '-'} | <= 2300000 | - |`,
  ].join('\n');
}

function cleanPreviousReports(lhciDir) {
  if (!fs.existsSync(lhciDir)) return;
  for (const name of fs.readdirSync(lhciDir)) {
    if (/^lhr-.*\.json$/.test(name) || name === 'manifest.json') {
      fs.rmSync(path.join(lhciDir, name), { force: true });
    }
  }
}

function loadRunReports(lhciDir) {
  const manifestPath = path.join(lhciDir, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!Array.isArray(manifest)) return [];
    return manifest
      .map((entry) => entry?.jsonPath)
      .filter((p) => typeof p === 'string')
      .map((p) => (path.isAbsolute(p) ? p : path.resolve(root, p)))
      .filter((p) => fs.existsSync(p))
      .map((p) => JSON.parse(fs.readFileSync(p, 'utf8')));
  }

  return fs
    .readdirSync(lhciDir)
    .filter((f) => /^lhr-.*\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(lhciDir, f), 'utf8')));
}

export function writeSummary(
  lhciDir = path.join(root, '.lighthouseci'),
  summaryPath = process.env.GITHUB_STEP_SUMMARY
) {
  if (!fs.existsSync(lhciDir)) return;

  const lhrReports = loadRunReports(lhciDir);
  if (!lhrReports.length) return;

  const md = formatSummary(lhrReports);
  console.log('\n' + md);
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `${md}\n\n`, 'utf8');
  }
}

function sendSignal(proc, sig) {
  if (proc?.pid && !isDead(proc)) {
    try {
      process.kill(proc.pid, sig);
    } catch {
      // Ignore if already exited.
    }
  }
}

async function main() {
  assertBuildExists();
  const chromePath = await resolveChromePath();
  const nextBin = path.join(root, 'node_modules/next/dist/bin/next');
  const lhciDir = path.join(root, '.lighthouseci');
  cleanPreviousReports(lhciDir);

  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });

  let serverLogTail = '';
  const appendLog = (chunk) => {
    serverLogTail += chunk.toString('utf8');
    if (serverLogTail.length > MAX_LOG_BYTES) {
      serverLogTail = serverLogTail.slice(-MAX_LOG_BYTES);
    }
  };
  server.stdout.on('data', appendLog);
  server.stderr.on('data', appendLog);

  let spawnError = null;
  server.on('error', (err) => {
    spawnError = err;
  });

  let activeLhciChild = null;
  const onSignal = (signal) => {
    sendSignal(activeLhciChild, 'SIGTERM');
    sendSignal(server, 'SIGTERM');
    process.exit(signal === 'SIGINT' ? 130 : 143);
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  let exitCode = 1;
  try {
    await waitForServer(
      BASE_URL,
      SERVER_TIMEOUT_MS,
      server,
      () => spawnError,
      () => serverLogTail
    );
    exitCode = await runCommand(
      'npx',
      ['--yes', '@lhci/cli@0.16.1', 'autorun', '--config=lighthouserc.json'],
      { ...process.env, CHROME_PATH: chromePath },
      (child) => {
        activeLhciChild = child;
      }
    );
    writeSummary(lhciDir);
  } finally {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
    if (server.pid && !isDead(server)) {
      sendSignal(server, 'SIGTERM');
      await new Promise((r) => setTimeout(r, 500));
      if (!isDead(server)) {
        sendSignal(server, 'SIGKILL');
      }
    }
  }

  process.exit(exitCode);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
