#!/usr/bin/env node
/**
 * Transitions Linear issues referenced in a pull request and attaches merged PR links.
 * Called by .github/workflows/linear-sync.yml with PR_TITLE, PR_BRANCH, PR_BODY,
 * PR_URL, PR_EVENT, PR_ACTION, PR_MERGED, PR_DRAFT, PR_REVIEW_STATE, and
 * LINEAR_API_KEY in the environment.
 *
 * Key sources:
 * - Bare SIDE-<n> keys are trusted in the PR title and head branch name.
 * - In the PR body, a key counts only when it directly follows a linking word
 *   (close/closes/closed, fix/fixes/fixed, resolve/resolves/resolved, optional colon).
 *
 * Draft PRs are skipped on opened/reopened and move to In Review on ready_for_review.
 * Approved pull_request_review submissions map to In Review (not Approved); only a
 * merged close sets Done. Underlying moveIssue() refuses non-Done completed targets
 * and never moves a Done issue backwards. Canceled-type issues (Canceled and
 * Duplicate) are left alone for every move, including a merge to Done. On merged close (when PR_URL is a
 * valid GitHub PR URL), the PR link is attached to each referenced issue via Linear's
 * attachmentCreate mutation, which is idempotent per (issue, URL). Each key is moved
 * and attached independently via runMoves() and runAttachments(); partial failures
 * warn and continue, exiting non-zero only when every key in a phase fails.
 *
 * Dry-run: pass `--dry-run` or set `LINEAR_DRY_RUN=1` to print planned moves and
 * attachments without calling Linear or requiring LINEAR_API_KEY.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { isValidGitHubPrUrl } from './sync-linear.mjs';

const BARE_KEY_RE = /\b(SIDE-\d+)\b/gi;
const LINKED_BODY_KEY_RE = /\b(?:clos(?:e|es|ed)|fix(?:es|ed)?|resolv(?:e|es|ed)):?\s+(SIDE-\d+)\b/gi;

function extractKeys({ title, branch, body } = {}) {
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
  return [...new Set(found)];
}

export function planMoves({ title, branch, body, eventName, action, merged, draft, reviewState } = {}) {
  const isDraft = String(draft) === 'true';
  let state = null;

  if (eventName === 'pull_request_review') {
    if (action === 'submitted' && String(reviewState || '').toLowerCase() === 'approved') {
      state = 'In Review';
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

  const keys = extractKeys({ title, branch, body });
  if (keys.length === 0) return null;

  return { state, keys };
}

export function planAttachments({ title, branch, body, eventName, action, merged, url } = {}) {
  const isPullRequest = !eventName || eventName === 'pull_request';
  if (!isPullRequest || action !== 'closed' || String(merged) !== 'true') {
    return null;
  }
  if (!isValidGitHubPrUrl(url)) {
    return null;
  }

  const keys = extractKeys({ title, branch, body });
  if (keys.length === 0) return null;

  const resolvedTitle = typeof title === 'string' && title.trim() ? title : url;
  return { url, title: resolvedTitle, keys };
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

export function runAttachments(plan, attachFn) {
  const attached = [];
  const failed = [];

  for (const key of plan.keys) {
    try {
      attachFn(key, { url: plan.url, title: plan.title });
      attached.push(key);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`Warning: failed to attach ${key}: ${message}`);
      failed.push({ key, error: message });
    }
  }

  return { attached, failed };
}

function main() {
  const dryRun = process.argv.includes('--dry-run') || process.env.LINEAR_DRY_RUN === '1';

  const context = {
    title: process.env.PR_TITLE,
    branch: process.env.PR_BRANCH,
    body: process.env.PR_BODY,
    url: process.env.PR_URL,
    eventName: process.env.PR_EVENT,
    action: process.env.PR_ACTION,
    merged: process.env.PR_MERGED,
    draft: process.env.PR_DRAFT,
    reviewState: process.env.PR_REVIEW_STATE,
  };

  const plan = planMoves(context);
  const attachPlan = planAttachments(context);
  const isMergedClose =
    (!context.eventName || context.eventName === 'pull_request') &&
    context.action === 'closed' &&
    String(context.merged) === 'true';
  const warnMissingPrUrl =
    isMergedClose && Boolean(plan) && !attachPlan && !isValidGitHubPrUrl(context.url);

  if (dryRun) {
    if (!plan && !attachPlan) {
      console.log('Nothing to move.');
      return;
    }
    if (plan) {
      for (const key of plan.keys) {
        console.log(`${key} -> ${plan.state}`);
      }
    }
    if (attachPlan) {
      for (const key of attachPlan.keys) {
        console.log(`${key} <- ATTACH ${attachPlan.url}`);
      }
    } else if (warnMissingPrUrl) {
      console.warn(
        'Warning: skipping PR link attachments: PR_URL is missing or not a GitHub pull request URL.'
      );
    }
    return;
  }

  if (!process.env.LINEAR_API_KEY?.trim()) {
    console.log('LINEAR_API_KEY is not set; skipping Linear stage sync.');
    return;
  }

  if (!plan && !attachPlan) {
    console.log('Nothing to move.');
    return;
  }

  const syncScript = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'sync-linear.mjs');

  if (plan) {
    const { moved, failed } = runMoves(plan, (key, state) => {
      console.log(`Moving ${key} -> ${state}`);
      execFileSync(process.execPath, [syncScript, '--move', key, state], { stdio: 'inherit' });
    });

    if (moved.length === 0 && failed.length > 0) {
      process.exitCode = 1;
    }
  }

  if (attachPlan) {
    const { attached, failed } = runAttachments(attachPlan, (key, { url, title }) => {
      console.log(`Attaching ${url} -> ${key}`);
      execFileSync(process.execPath, [syncScript, '--attach', key, url, title], { stdio: 'inherit' });
    });

    if (attached.length === 0 && failed.length > 0) {
      process.exitCode = 1;
    }
  } else if (warnMissingPrUrl) {
    console.warn(
      'Warning: skipping PR link attachments: PR_URL is missing or not a GitHub pull request URL.'
    );
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main();
}
