#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';

export const TARGET_KIB = 170;
export const ERROR_CAP_KIB = 200;
export const KIB = 1024;
export const TARGET_BYTES = TARGET_KIB * KIB; // 174,080 bytes
export const ERROR_CAP_BYTES = ERROR_CAP_KIB * KIB; // 204,800 bytes

/**
 * Reads .next/server/app/index.html, collects every <script src="/_next/static/...js">,
 * gzips each file at zlib level 9, and returns total bytes plus per-file rows.
 */
export function measureJsBudget(nextDir) {
  const indexPath = path.join(nextDir, 'server/app/index.html');
  if (!fs.existsSync(indexPath)) {
    const err = new Error(`Missing Next.js build output at ${indexPath}. Run "pnpm build" first.`);
    err.code = 'ERR_MISSING_BUILD';
    throw err;
  }

  const html = fs.readFileSync(indexPath, 'utf8');
  const scriptTagRe = /<script\b[^>]*\bsrc=["'](\/_next\/static\/[^"']+\.js)["'][^>]*>/gi;
  const seen = new Set();
  const files = [];
  let totalBytes = 0;

  for (const match of html.matchAll(scriptTagRe)) {
    const tagWithoutSrc = match[0].replace(/\bsrc=["'][^"']*["']/i, '');
    if (/\bnoModule\b/i.test(tagWithoutSrc)) continue;

    const src = match[1];
    if (seen.has(src)) continue;
    seen.add(src);

    const rel = src.replace(/^\/_next\//, '');
    const filePath = path.join(nextDir, rel);
    if (!fs.existsSync(filePath)) {
      const err = new Error(`Referenced script chunk missing at ${filePath}. Run "pnpm build" again.`);
      err.code = 'ERR_MISSING_BUILD';
      throw err;
    }

    const buf = fs.readFileSync(filePath);
    const gzipBytes = zlib.gzipSync(buf, { level: 9 }).length;
    totalBytes += gzipBytes;
    files.push({
      src,
      filePath,
      rawBytes: buf.length,
      gzipBytes,
    });
  }

  if (files.length === 0) {
    const err = new Error(`No <script src="/_next/static/...js"> tags found in ${indexPath}. Run "pnpm build" again.`);
    err.code = 'ERR_MISSING_BUILD';
    throw err;
  }

  return { totalBytes, files };
}

function formatKiB(bytes) {
  return (bytes / KIB).toFixed(2);
}

function runCli() {
  const nextDir = path.resolve(process.cwd(), '.next');
  let result;
  try {
    result = measureJsBudget(nextDir);
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }

  const { totalBytes, files } = result;
  const totalKiB = formatKiB(totalBytes);

  const lines = [
    `First-load JS for / (${files.length} files, gzip level 9, KiB = 1024 B):`,
    '',
    '| File | Raw (B) | Gzip (B) | Gzip (KiB) |',
    '|---|---:|---:|---:|',
    ...files.map((f) => `| \`${f.src}\` | ${f.rawBytes} | ${f.gzipBytes} | ${formatKiB(f.gzipBytes)} |`),
    `| **Total** | ${files.reduce((s, f) => s + f.rawBytes, 0)} | **${totalBytes}** | **${totalKiB}** |`,
    '',
    `Target (constitution): ${TARGET_KIB} KiB (${TARGET_BYTES} B) | Error cap: ${ERROR_CAP_KIB} KiB (${ERROR_CAP_BYTES} B)`,
  ];

  const report = lines.join('\n');
  console.log(report);

  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `### First-load JS budget (/)\n\n${report}\n\n`, 'utf8');
  }

  if (totalBytes > ERROR_CAP_BYTES) {
    console.error(
      `::error::First-load JS for / is ${totalBytes} B (${totalKiB} KiB), exceeding the ${ERROR_CAP_KIB} KiB (${ERROR_CAP_BYTES} B) error cap.`
    );
    process.exit(1);
  }

  if (totalBytes > TARGET_BYTES) {
    console.log(
      `::warning::First-load JS for / is ${totalBytes} B (${totalKiB} KiB), over the ${TARGET_KIB} KiB (${TARGET_BYTES} B) constitution target.`
    );
  }

  process.exit(0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
