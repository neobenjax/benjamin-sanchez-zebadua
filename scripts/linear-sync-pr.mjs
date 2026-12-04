#!/usr/bin/env node
/**
 * Transitions Linear issues referenced in a pull request's title, head branch, or body.
 * Called by .github/workflows/linear-sync.yml with PR_TITLE, PR_BRANCH, PR_BODY,
 * PR_EVENT, PR_ACTION, PR_MERGED, PR_REVIEW_STATE, and LINEAR_API_KEY in the environment.
 *
 * GitHub Actions rejects the `secrets` context in `if:` conditions, so the
 * workflow passes LINEAR_API_KEY via step `env` and this script exits 0
 * without calling Linear when the key is missing (e.g. fork PRs).
 *
 * Dry-run: pass `--dry-run` or set `LINEAR_DRY_RUN=1` to print planned moves
 * without calling Linear or requiring LINEAR_API_KEY.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export function planMoves({ title, branch, body, eventName, action, merged, reviewState } = {}) {
  let state = null;
  if (eventName === 'pull_request_review') {
    if (action === 'submitted' && String(reviewState || '').toLowerCase() === 'approved') {
      state = 'Approved';
    }
  } else if (!eventName || eventName === 'pull_request') {
    if (action === 'opened' || action === 'reopened') {
      state = 'In Review';
    } else if (action === 'closed' && String(merged) === 'true') {
      state = 'Done';
    }
  }
  if (!state) return null;

  const combined = [title, branch, body]
    .filter((value) => typeof value === 'string' && value.length > 0)
    .join('\n');
  const keys = [...new Set([...combined.matchAll(/\b(SIDE-\d+)\b/gi)].map((m) => m[1].toUpperCase()))];
  if (keys.length === 0) return null;

  return { state, keys };
}

function main() {
  const dryRun = process.argv.includes('--dry-run') || process.env.LINEAR_DRY_RUN === '1';

  const plan = planMoves({
    title: process.env.PR_TITLE,
    branch: process.env.PR_BRANCH,
    body: process.env.PR_BODY,
    eventName: process.env.PR_EVENT,
    action: process.env.PR_ACTION,
    merged: process.env.PR_MERGED,
    reviewState: process.env.PR_REVIEW_STATE,
  });

  if (dryRun) {
    if (!plan) {
      console.log('Nothing to move.');
      return;
    }
    for (const key of plan.keys) {
      console.log(`${key} -> ${plan.state}`);
    }
    return;
  }

  if (!process.env.LINEAR_API_KEY?.trim()) {
    console.log('LINEAR_API_KEY is not set; skipping Linear stage sync.');
    return;
  }

  if (!plan) {
    console.log('Nothing to move.');
    return;
  }

  const syncScript = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'sync-linear.mjs');
  for (const key of plan.keys) {
    console.log(`Moving ${key} -> ${plan.state}`);
    execFileSync(process.execPath, [syncScript, '--move', key, plan.state], { stdio: 'inherit' });
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main();
}
