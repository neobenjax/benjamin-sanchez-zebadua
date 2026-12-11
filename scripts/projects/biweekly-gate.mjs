#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const WEEK_MS = 604800000;

/**
 * Returns true on even epoch weeks so a weekly cron alternates every two weeks
 * without year-boundary glitches.
 */
export function shouldRunBiweekly(date) {
  return Math.floor(date.getTime() / WEEK_MS) % 2 === 0;
}

export function runBiweeklyGate({
  env = process.env,
  now = () => new Date(),
  stdout = (s) => process.stdout.write(s),
  appendFile = (filePath, content) => fs.appendFileSync(filePath, content, 'utf8'),
} = {}) {
  const eventName = env?.GITHUB_EVENT_NAME ?? '';
  let shouldRun;
  let reason;

  if (eventName === 'workflow_dispatch') {
    shouldRun = true;
    reason = 'workflow_dispatch always runs.';
  } else {
    const date = now();
    const week = Math.floor(date.getTime() / WEEK_MS);
    shouldRun = shouldRunBiweekly(date);
    reason = `epoch week ${week} is ${shouldRun ? 'even (run)' : 'odd (skip)'}.`;
  }

  const line = `run=${shouldRun}\n`;
  const outputPath = env?.GITHUB_OUTPUT ?? '';
  if (outputPath) {
    appendFile(outputPath, line);
  }
  stdout(`[biweekly-gate] ${line.trim()} (${reason})\n`);
  return shouldRun;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  runBiweeklyGate();
}
