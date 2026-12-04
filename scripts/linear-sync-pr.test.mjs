// @vitest-environment node
/**
 * Linear stage sync tests:
 * - Workflow hygiene (no secrets in if:, pinned SHAs, minimal permissions, timeout, no event interpolation in run:)
 * - Pure move planning across PR title, head branch, and body
 * - Dry-run CLI (--dry-run and LINEAR_DRY_RUN=1) and missing-key skip behavior
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const workflowsDir = path.join(root, '.github', 'workflows');
const workflowPath = path.join(workflowsDir, 'linear-sync.yml');
const ciPath = path.join(workflowsDir, 'ci.yml');
const scriptPath = path.join(root, 'scripts', 'linear-sync-pr.mjs');

// Built at runtime so this test file holds no literal issue keys.
const key = (n) => ['SIDE', String(n)].join('-');

function makeEnv(overrides = {}) {
  const env = { ...process.env };
  delete env.LINEAR_API_KEY;
  delete env.LINEAR_DRY_RUN;
  return { ...env, ...overrides };
}

function readBlock(yml, headerPattern) {
  const lines = yml.split(/\r?\n/);
  const start = lines.findIndex((line) => headerPattern.test(line));
  if (start === -1) return '';
  const baseIndent = lines[start].match(/^(\s*)/)[1].length;
  const block = [lines[start]];
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '' || line.trim().startsWith('#')) {
      block.push(line);
      continue;
    }
    const indent = line.match(/^(\s*)/)[1].length;
    if (indent <= baseIndent) break;
    block.push(line);
  }
  return block.join('\n');
}

describe('GitHub Actions workflow hygiene', () => {
  it('has no workflow using the secrets context in an if: condition', () => {
    const offenders = [];
    for (const name of fs.readdirSync(workflowsDir).filter((f) => /\.ya?ml$/.test(f))) {
      const lines = fs.readFileSync(path.join(workflowsDir, name), 'utf8').split(/\r?\n/);
      lines.forEach((line, i) => {
        if (/^\s*(?:-\s*)?if:/.test(line) && /\bsecrets\./.test(line)) {
          offenders.push(`${name}:${i + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });
});

describe('.github/workflows/linear-sync.yml', () => {
  it('triggers on pull_request (opened, reopened, closed) and pull_request_review (submitted) for version2 and main', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const prBlock = readBlock(yml, /^  pull_request:\s*$/);
    const reviewBlock = readBlock(yml, /^  pull_request_review:\s*$/);

    expect(prBlock).toMatch(/types:\s*\[[^\]]*\bopened\b[^\]]*\breopened\b[^\]]*\bclosed\b[^\]]*\]/);
    expect(prBlock).toMatch(/branches:\s*\[[^\]]*\bversion2\b[^\]]*\bmain\b[^\]]*\]/);

    expect(reviewBlock).toMatch(/types:\s*\[[^\]]*\bsubmitted\b[^\]]*\]/);
    expect(yml).toMatch(/github\.event\.pull_request\.base\.ref\s*==\s*'version2'/);
    expect(yml).toMatch(/github\.event\.pull_request\.base\.ref\s*==\s*'main'/);
  });

  it('sets top-level permissions to only contents: read', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const permBlock = readBlock(yml, /^permissions:\s*$/);
    expect(permBlock).toBeTruthy();

    const entries = permBlock
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    expect(entries).toEqual(['contents: read']);
  });

  it('pins every action to a 40-char SHA with a # v comment and matches ci.yml SHAs', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const ci = fs.readFileSync(ciPath, 'utf8');
    const uses = [...yml.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)(.*)$/gm)];
    expect(uses.length).toBeGreaterThan(0);

    for (const [, ref, rest] of uses) {
      expect(ref, ref).toMatch(/@[0-9a-f]{40}$/);
      expect(rest, ref).toMatch(/#\s*v\d/);
    }

    const ciUses = new Map(
      [...ci.matchAll(/^\s*(?:-\s*)?uses:\s*([^@\s]+)@([0-9a-f]{40})/gm)].map(([, action, sha]) => [action, sha])
    );
    for (const [, ref] of uses) {
      const [action, sha] = ref.split('@');
      if (ciUses.has(action)) {
        expect(sha, `${action} SHA should match ci.yml`).toBe(ciUses.get(action));
      }
    }
  });

  it('sets timeout-minutes on the job', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    expect(yml).toMatch(/^\s+timeout-minutes:\s*5\s*$/m);
  });

  it('passes LINEAR_API_KEY via step env, runs the script file, and never interpolates github.event inside run:', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    expect(yml).toMatch(/^\s{8,}env:\s*$/m);
    expect(yml).toMatch(/^\s{10,}LINEAR_API_KEY:\s*\$\{\{\s*secrets\.LINEAR_API_KEY\s*\}\}\s*$/m);
    expect(yml).toMatch(/^\s*(?:-\s*)?run:\s*node scripts\/linear-sync-pr\.mjs\s*$/m);
    expect(yml).not.toMatch(/node -e/);

    const lines = yml.split(/\r?\n/);
    const badRuns = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*)(?:-\s*)?run:\s*(.*)$/);
      if (!m) continue;
      const runIndent = m[1].length;
      const rest = m[2].trim();
      if (/\$\{\{\s*github\.event\b/.test(rest)) {
        badRuns.push(i + 1);
      }
      if (/^[|>]/.test(rest)) {
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].trim() === '') continue;
          const indent = lines[j].match(/^(\s*)/)[1].length;
          if (indent <= runIndent) break;
          if (/\$\{\{\s*github\.event\b/.test(lines[j])) {
            badRuns.push(j + 1);
          }
        }
      }
    }
    expect(badRuns).toEqual([]);
  });
});

describe('planMoves', () => {
  it('moves title-only, branch-only, and body-only keys to In Review on opened and reopened', async () => {
    const { planMoves } = await import(scriptPath);

    for (const action of ['opened', 'reopened']) {
      expect(
        planMoves({
          title: `feat: add ${key(7)} support`,
          branch: 'feat/no-key',
          body: '',
          eventName: 'pull_request',
          action,
          merged: 'false',
        })
      ).toEqual({ state: 'In Review', keys: [key(7)] });

      expect(
        planMoves({
          title: 'chore: sync workflow',
          branch: `chore/${key(8)}-linear-sync`,
          body: '',
          eventName: 'pull_request',
          action,
          merged: 'false',
        })
      ).toEqual({ state: 'In Review', keys: [key(8)] });

      expect(
        planMoves({
          title: 'chore: sync workflow',
          branch: 'chore/linear-sync',
          body: `Closes ${key(9)}`,
          eventName: 'pull_request',
          action,
          merged: 'false',
        })
      ).toEqual({ state: 'In Review', keys: [key(9)] });
    }
  });

  it('deduplicates and uppercases keys across title, branch, and body', async () => {
    const { planMoves } = await import(scriptPath);

    expect(
      planMoves({
        title: `fix: ${key(7).toLowerCase()} edge case`,
        branch: `fix/${key(7)}-${key(10).toLowerCase()}`,
        body: `Closes ${key(10)} and ${key(11).toLowerCase()} (dup ${key(7)})`,
        eventName: 'pull_request',
        action: 'opened',
        merged: 'false',
      })
    ).toEqual({
      state: 'In Review',
      keys: [key(7), key(10), key(11)],
    });
  });

  it('moves keys to Approved on approved pull_request_review submission and returns null for non-approved reviews', async () => {
    const { planMoves } = await import(scriptPath);

    expect(
      planMoves({
        title: `feat: ${key(12)}`,
        branch: 'feat/review',
        body: '',
        eventName: 'pull_request_review',
        action: 'submitted',
        reviewState: 'approved',
      })
    ).toEqual({ state: 'Approved', keys: [key(12)] });

    for (const reviewState of ['commented', 'changes_requested', 'dismissed']) {
      expect(
        planMoves({
          title: `feat: ${key(12)}`,
          branch: 'feat/review',
          body: '',
          eventName: 'pull_request_review',
          action: 'submitted',
          reviewState,
        })
      ).toBeNull();
    }
  });

  it('moves keys to Done on merged close and returns null on unmerged close, other actions, or no keys', async () => {
    const { planMoves } = await import(scriptPath);

    expect(
      planMoves({
        title: 'merge PR',
        branch: 'feat/x',
        body: `Closes ${key(15)}`,
        eventName: 'pull_request',
        action: 'closed',
        merged: 'true',
      })
    ).toEqual({ state: 'Done', keys: [key(15)] });

    expect(
      planMoves({
        title: 'close PR',
        branch: 'feat/x',
        body: `Closes ${key(15)}`,
        eventName: 'pull_request',
        action: 'closed',
        merged: 'false',
      })
    ).toBeNull();

    expect(
      planMoves({
        title: `feat: ${key(15)}`,
        branch: 'feat/x',
        body: '',
        eventName: 'pull_request',
        action: 'edited',
        merged: 'false',
      })
    ).toBeNull();

    expect(
      planMoves({
        title: 'docs update',
        branch: 'docs/readme',
        body: 'No keys here',
        eventName: 'pull_request',
        action: 'opened',
        merged: 'false',
      })
    ).toBeNull();

    expect(
      planMoves({
        eventName: 'pull_request',
        action: 'opened',
      })
    ).toBeNull();
  });
});

describe('scripts/linear-sync-pr.mjs CLI', () => {
  it('prints planned moves and exits 0 with --dry-run and no LINEAR_API_KEY', () => {
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(21)}`,
        PR_BRANCH: `feat/${key(22).toLowerCase()}`,
        PR_BODY: `Closes ${key(21)}`,
        PR_EVENT: 'pull_request',
        PR_ACTION: 'opened',
        PR_MERGED: 'false',
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`${key(21)} -> In Review`);
    expect(res.stdout).toContain(`${key(22)} -> In Review`);
  });

  it('prints planned moves and exits 0 with LINEAR_DRY_RUN=1 and no LINEAR_API_KEY', () => {
    const res = spawnSync(process.execPath, [scriptPath], {
      cwd: root,
      env: makeEnv({
        LINEAR_DRY_RUN: '1',
        PR_TITLE: '',
        PR_BRANCH: 'feat/misc',
        PR_BODY: `Refs ${key(23)}`,
        PR_EVENT: 'pull_request',
        PR_ACTION: 'reopened',
        PR_MERGED: 'false',
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`${key(23)} -> In Review`);
  });

  it('exits 0 with a skip message when LINEAR_API_KEY is missing and dry-run is off', () => {
    const res = spawnSync(process.execPath, [scriptPath], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(24)}`,
        PR_BRANCH: 'feat/x',
        PR_BODY: '',
        PR_EVENT: 'pull_request',
        PR_ACTION: 'opened',
        PR_MERGED: 'false',
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toMatch(/skip/i);
    expect(res.stdout).not.toContain(`${key(24)} ->`);
  });
});
