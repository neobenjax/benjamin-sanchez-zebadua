#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 3431;
const BASE_URL = `http://127.0.0.1:${PORT}/`;
const SERVER_TIMEOUT_MS = 60_000;
const root = process.cwd();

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

async function waitForServer(url, timeoutMs, serverProc) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (serverProc.exitCode !== null) {
      throw new Error(`next start exited early with code ${serverProc.exitCode}`);
    }
    try {
      const res = await fetch(url);
      if (res.status === 200) return;
    } catch {
      // Server not listening yet.
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out after ${timeoutMs}ms waiting for ${url}`);
}

function runCommand(cmd, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit', env });
    child.on('error', reject);
    child.on('close', (code) => resolve(code ?? 1));
  });
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function writeSummary() {
  const lhciDir = path.join(root, '.lighthouseci');
  if (!fs.existsSync(lhciDir)) return;

  const lhrFiles = fs
    .readdirSync(lhciDir)
    .filter((f) => /^lhr-.*\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(lhciDir, f), 'utf8')));

  if (!lhrFiles.length) return;

  const pickScore = (cat) => median(lhrFiles.map((r) => Math.round((r.categories?.[cat]?.score ?? 0) * 100)));
  const pickAudit = (id) => median(lhrFiles.map((r) => r.audits?.[id]?.numericValue).filter((v) => typeof v === 'number'));

  const perf = pickScore('performance');
  const a11y = pickScore('accessibility');
  const bp = pickScore('best-practices');
  const seo = pickScore('seo');
  const lcp = pickAudit('largest-contentful-paint');
  const cls = pickAudit('cumulative-layout-shift');
  const tbt = pickAudit('total-blocking-time');
  const bytes = pickAudit('total-byte-weight');

  const md = [
    `### Lighthouse CI mobile summary (median across ${lhrFiles.length} runs on \`/\`)`,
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

  console.log('\n' + md);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n\n`, 'utf8');
  }
}

async function main() {
  assertBuildExists();
  const chromePath = await resolveChromePath();
  const nextBin = path.join(root, 'node_modules/next/dist/bin/next');

  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });

  let exitCode = 1;
  try {
    await waitForServer(BASE_URL, SERVER_TIMEOUT_MS, server);
    exitCode = await runCommand(
      'npx',
      ['--yes', '@lhci/cli@0.16.1', 'autorun', '--config=lighthouserc.json'],
      { ...process.env, CHROME_PATH: chromePath }
    );
    writeSummary();
  } finally {
    if (server.pid && server.exitCode === null) {
      try {
        process.kill(server.pid, 'SIGTERM');
      } catch {
        // Ignore if already exited.
      }
      await new Promise((r) => setTimeout(r, 500));
      if (server.exitCode === null) {
        try {
          process.kill(server.pid, 'SIGKILL');
        } catch {
          // Ignore if already exited.
        }
      }
    }
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
