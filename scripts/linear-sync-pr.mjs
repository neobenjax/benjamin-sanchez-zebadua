#!/usr/bin/env node
/**
 * Transitions Linear issues referenced in a pull request.
 * Called by .github/workflows/linear-sync.yml with PR_TITLE, PR_BRANCH, PR_BODY,
 * PR_EVENT, PR_ACTION, PR_MERGED, PR_DRAFT, PR_REVIEW_STATE, and LINEAR_API_KEY
 * in the environment.
 *
 * Key sources:
 * - Bare SIDE-<n> keys are trusted in the PR title and head branch name.
 * - In the PR body, a key counts only when it directly follows a linking word
 *   (close/closes/closed, fix/fixes/fixed, resolve/resolves/resolved, optional colon).
 *
 * Draft PRs are skipped on opened/reopened and move to In Review on ready_for_review.
 * Each key is moved independently via runMoves(); partial failures warn and continue,
 * exiting non-zero only when every key fails.
 *
 * Dry-run: pass `--dry-run` or set `LINEAR_DRY_RUN=1` to print planned moves
 * without calling Linear or requiring LINEAR_API_KEY.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const BARE_KEY_RE = /\b(SIDE-\d+)\b/gi;
const LINKED_BODY_KEY_RE = /\b(?:clos(?:e|es|ed)|fix(?:es|ed)?|resolv(?:e|es|ed)):?\s+(SIDE-\d+)\b/gi;

export function planMoves({ title, branch, body, eventName, action, merged, draft, reviewState } = {}) {
  const isDraft = String(draft) === 'true';
  let state = null;

  if (eventName === 'pull_request_review') {
    if (action === 'submitted' && String(reviewState || '').toLowerCase() === 'approved') {
      state = 'Approved';
    }
  } else if (!eventName || eventName === 'pull_request') {
    if ((action === 'opened' || action === 'reopened') && !isDraft) {
      state = 'In Review';
    } else if (action === 'ready_for_review') {
      state = 'In Review';
    } else if (action === 'closed' && String(merged) === 'true') {
      state = 'Done';
    }
  }
  if (!state) return null;

  const found = [];
  for (const text of [title, branch]) {
    if (typeof text !== 'string' || text.length === 0) continue;
    for (const m of text.matchAll(BARE_KEY_RE)) {
      found.push(m[1].toUpperCase());
    }
  }
  if (typeof body === 'string' && body.length > 0) {
    for (const m of body.matchAll(LINKED_BODY_KEY_RE)) {
      found.push(m[1].toUpperCase());
    }
  }

  const keys = [...new Set(found)];
  if (keys.length === 0) return null;

  return { state, keys };
}

export function runMoves(plan, moveFn) {
  const moved = [];
  const failed = [];

  for (const key of plan.keys) {
    try {
      moveFn(key, plan.state);
      moved.push(key);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`Warning: failed to move ${key} -> ${plan.state}: ${message}`);
      failed.push({ key, error: message });
    }
  }

  return { moved, failed };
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
    draft: process.env.PR_DRAFT,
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
  const { moved, failed } = runMoves(plan, (key, state) => {
    console.log(`Moving ${key} -> ${state}`);
    execFileSync(process.execPath, [syncScript, '--move', key, state], { stdio: 'inherit' });
  });

  if (moved.length === 0 && failed.length > 0) {
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main();
}
