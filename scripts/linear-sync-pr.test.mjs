// @vitest-environment node
/**
 * Linear stage sync tests:
 * - Workflow hygiene (no secrets in if:, pinned SHAs, minimal permissions, timeout, no event interpolation in run:)
 * - Pure move planning across PR title, head branch, and body
 * - Dry-run CLI (--dry-run and LINEAR_DRY_RUN=1) and missing-key skip behavior
 */
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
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
  it('triggers on pull_request (opened, reopened, ready_for_review, closed) and pull_request_review (submitted) for version2 and main', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const prBlock = readBlock(yml, /^  pull_request:\s*$/);
    const reviewBlock = readBlock(yml, /^  pull_request_review:\s*$/);

    expect(prBlock).toMatch(/types:\s*\[[^\]]*\bopened\b[^\]]*\breopened\b[^\]]*\bready_for_review\b[^\]]*\bclosed\b[^\]]*\]/);
    expect(prBlock).toMatch(/branches:\s*\[[^\]]*\bversion2\b[^\]]*\bmain\b[^\]]*\]/);

    expect(reviewBlock).toMatch(/types:\s*\[[^\]]*\bsubmitted\b[^\]]*\]/);
    expect(yml).toMatch(/github\.event\.pull_request\.base\.ref\s*==\s*'version2'/);
    expect(yml).toMatch(/github\.event\.pull_request\.base\.ref\s*==\s*'main'/);
  });

  it('checks out only the PR base commit with persist-credentials: false and never head or merge refs', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const checkoutBlock = readBlock(yml, /^\s*-\s*uses:\s*actions\/checkout@/);
    expect(checkoutBlock).toMatch(/ref:\s*\$\{\{\s*github\.event\.pull_request\.base\.sha\s*\}\}/);
    expect(checkoutBlock).toMatch(/persist-credentials:\s*false\b/);

    expect(yml).not.toMatch(/ref:\s*[^\n]*(?:pull_request\.head|github\.head_ref|refs\/pull\/|github\.sha)/);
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

  it('passes LINEAR_API_KEY and PR_DRAFT via step env, runs the script file, and never interpolates ${{ }} inside run:', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    expect(yml).toMatch(/^\s{8,}env:\s*$/m);
    expect(yml).toMatch(/^\s{10,}LINEAR_API_KEY:\s*\$\{\{\s*secrets\.LINEAR_API_KEY\s*\}\}\s*$/m);
    expect(yml).toMatch(/^\s{10,}PR_DRAFT:\s*\$\{\{\s*github\.event\.pull_request\.draft\s*\}\}\s*$/m);
    expect(yml).toMatch(/^\s*(?:(?:-\s*)?run:\s*)?node scripts\/linear-sync-pr\.mjs\s*$/m);
    expect(yml).not.toMatch(/node -e/);

    const lines = yml.split(/\r?\n/);
    const badRuns = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*)(?:-\s*)?run:\s*(.*)$/);
      if (!m) continue;
      const runIndent = m[1].length;
      const rest = m[2].trim();
      if (/\$\{\{/.test(rest)) {
        badRuns.push(i + 1);
      }
      if (/^[|>]/.test(rest)) {
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].trim() === '') continue;
          const indent = lines[j].match(/^(\s*)/)[1].length;
          if (indent <= runIndent) break;
          if (/\$\{\{/.test(lines[j])) {
            badRuns.push(j + 1);
          }
        }
      }
    }
    expect(badRuns).toEqual([]);
  });

  it('passes PR_URL via the same step env block as the other PR_* vars', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const envBlock = readBlock(yml, /^\s{8,}env:\s*$/);
    expect(envBlock).toBeTruthy();
    expect(envBlock).toMatch(/^\s{10,}PR_TITLE:/m);
    expect(envBlock).toMatch(/^\s{10,}PR_URL:\s*\$\{\{\s*github\.event\.pull_request\.html_url\s*\}\}\s*$/m);
  });

  it('skips cleanly (exit 0 with message) in the run step when scripts/linear-sync-pr.mjs is absent at the base commit', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const lines = yml.split(/\r?\n/);
    const runLines = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*)(?:-\s*)?run:\s*(.*)$/);
      if (!m) continue;
      const runIndent = m[1].length;
      const rest = m[2].trim();
      if (/^[|>]/.test(rest)) {
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].trim() === '') {
            runLines.push('');
            continue;
          }
          const indent = lines[j].match(/^(\s*)/)[1].length;
          if (indent <= runIndent) break;
          runLines.push(lines[j]);
        }
      } else {
        runLines.push(rest);
      }
      break;
    }

    const scriptBody = runLines.join('\n').trim();
    expect(scriptBody).toBeTruthy();

    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linear-sync-base-'));
    try {
      const res = spawnSync('bash', ['-e', '-c', scriptBody], {
        cwd: emptyDir,
        env: makeEnv(),
        encoding: 'utf8',
      });
      expect(res.status).toBe(0);
      expect(res.stdout).toMatch(/skip|not found|missing/i);
    } finally {
      fs.rmSync(emptyDir, { recursive: true, force: true });
    }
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
        body: `Closes ${key(10)}, fixes: ${key(11).toLowerCase()} (dup ${key(7)})`,
        eventName: 'pull_request',
        action: 'opened',
        merged: 'false',
      })
    ).toEqual({
      state: 'In Review',
      keys: [key(7), key(10), key(11)],
    });
  });

  it('moves keys to In Review on approved pull_request_review submission and returns null for non-approved reviews', async () => {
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
    ).toEqual({ state: 'In Review', keys: [key(12)] });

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

  it('extracts body keys only after linking words (close/fix/resolve variants) and ignores bare body mentions', async () => {
    const { planMoves } = await import(scriptPath);

    expect(
      planMoves({
        title: `chore(${key(60)}): x`,
        branch: 'chore/sync',
        body: `Follow-up to ${key(41)}, not part of ${key(99)}`,
        eventName: 'pull_request',
        action: 'opened',
        merged: 'false',
      })
    ).toEqual({ state: 'In Review', keys: [key(60)] });

    expect(
      planMoves({
        title: 'chore: batch fixes',
        branch: 'chore/batch',
        body: `Closes ${key(12)}, fixes ${key(13)}, resolves: ${key(14).toLowerCase()}, fixed: ${key(16)}, close ${key(17)}, closed ${key(18)}, fix ${key(19)}, resolve ${key(20)}, resolved: ${key(25)}`,
        eventName: 'pull_request',
        action: 'opened',
        merged: 'false',
      })
    ).toEqual({
      state: 'In Review',
      keys: [key(12), key(13), key(14), key(16), key(17), key(18), key(19), key(20), key(25)],
    });

    expect(
      planMoves({
        title: 'chore: docs note',
        branch: 'chore/docs',
        body: `Follow-up to ${key(41)} and related to ${key(99)}`,
        eventName: 'pull_request',
        action: 'opened',
        merged: 'false',
      })
    ).toBeNull();
  });

  it('ignores draft PRs on opened/reopened, moves to In Review on ready_for_review, and moves to Done on merged close even if draft is stale', async () => {
    const { planMoves } = await import(scriptPath);

    for (const action of ['opened', 'reopened']) {
      expect(
        planMoves({
          title: `feat: ${key(50)}`,
          branch: 'feat/draft',
          body: '',
          eventName: 'pull_request',
          action,
          merged: 'false',
          draft: 'true',
        })
      ).toBeNull();
    }

    expect(
      planMoves({
        title: `feat: ${key(50)}`,
        branch: 'feat/draft',
        body: '',
        eventName: 'pull_request',
        action: 'ready_for_review',
        merged: 'false',
        draft: 'false',
      })
    ).toEqual({ state: 'In Review', keys: [key(50)] });

    expect(
      planMoves({
        title: `feat: ${key(50)}`,
        branch: 'feat/draft',
        body: '',
        eventName: 'pull_request',
        action: 'closed',
        merged: 'true',
        draft: 'true',
      })
    ).toEqual({ state: 'Done', keys: [key(50)] });
  });
});

describe('runMoves', () => {
  it('continues moving remaining keys when one key fails and reports moved and failed', async () => {
    const { runMoves } = await import(scriptPath);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const attempted = [];

    try {
      const result = runMoves({ state: 'In Review', keys: [key(31), key(32), key(33)] }, (k, state) => {
        attempted.push([k, state]);
        if (k === key(32)) throw new Error('boom');
      });

      expect(attempted).toEqual([
        [key(31), 'In Review'],
        [key(32), 'In Review'],
        [key(33), 'In Review'],
      ]);
      expect(result.moved).toEqual([key(31), key(33)]);
      expect(result.failed).toHaveLength(1);
      expect(warnSpy).toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('records all failures when every key fails', async () => {
    const { runMoves } = await import(scriptPath);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const result = runMoves({ state: 'Done', keys: [key(34), key(35)] }, () => {
        throw new Error('fail');
      });

      expect(result.moved).toEqual([]);
      expect(result.failed).toHaveLength(2);
    } finally {
      warnSpy.mockRestore();
    }
  });
});

describe('planAttachments', () => {
  const validPrUrl = 'https://github.com/benjamin/site/pull/42';

  it('returns attachment plan on merged close with deduplicated, uppercased keys from title, branch, and linked body', async () => {
    const { planAttachments } = await import(scriptPath);

    expect(
      planAttachments({
        title: `feat: ${key(60).toLowerCase()} attach PR`,
        branch: `feat/${key(60)}-${key(61).toLowerCase()}`,
        body: `Closes ${key(62).toLowerCase()}, follow-up to ${key(99)} (dup ${key(60)})`,
        eventName: 'pull_request',
        action: 'closed',
        merged: 'true',
        url: validPrUrl,
      })
    ).toEqual({
      url: validPrUrl,
      title: `feat: ${key(60).toLowerCase()} attach PR`,
      keys: [key(60), key(61), key(62)],
    });
  });

  it('returns null for unmerged close, opened, review events, or when no keys match', async () => {
    const { planAttachments } = await import(scriptPath);

    expect(
      planAttachments({
        title: `feat: ${key(60)}`,
        branch: 'feat/x',
        body: '',
        eventName: 'pull_request',
        action: 'closed',
        merged: 'false',
        url: validPrUrl,
      })
    ).toBeNull();

    expect(
      planAttachments({
        title: `feat: ${key(60)}`,
        branch: 'feat/x',
        body: '',
        eventName: 'pull_request',
        action: 'opened',
        merged: 'false',
        url: validPrUrl,
      })
    ).toBeNull();

    expect(
      planAttachments({
        title: `feat: ${key(60)}`,
        branch: 'feat/x',
        body: '',
        eventName: 'pull_request_review',
        action: 'submitted',
        merged: 'true',
        url: validPrUrl,
      })
    ).toBeNull();

    expect(
      planAttachments({
        title: 'docs: update readme',
        branch: 'docs/readme',
        body: `Related to ${key(60)} without linking word`,
        eventName: 'pull_request',
        action: 'closed',
        merged: 'true',
        url: validPrUrl,
      })
    ).toBeNull();
  });

  it('returns null for missing, non-GitHub, non-PR, http, trailing-path, or query-string URLs', async () => {
    const { planAttachments } = await import(scriptPath);

    const invalidUrls = [
      undefined,
      '',
      'not-a-url',
      'http://github.com/benjamin/site/pull/42',
      'https://gitlab.com/benjamin/site/pull/42',
      'https://github.com/benjamin/site/issues/42',
      'https://github.com/benjamin/site',
      'https://github.com/benjamin/site/pull/42/files',
      'https://github.com/benjamin/site/pull/42/',
      'https://github.com/benjamin/site/pull/42?w=1',
      'https://github.com/benjamin/site/pull/42#discussion',
      'https://github.com/benjamin/site/pull/abc',
    ];

    for (const url of invalidUrls) {
      expect(
        planAttachments({
          title: `feat: ${key(60)}`,
          branch: 'feat/x',
          body: '',
          eventName: 'pull_request',
          action: 'closed',
          merged: 'true',
          url,
        }),
        `expected null for url: ${String(url)}`
      ).toBeNull();
    }
  });
});

describe('runAttachments', () => {
  const plan = {
    url: 'https://github.com/benjamin/site/pull/42',
    title: 'feat: attach PR',
    keys: [key(71), key(72), key(73)],
  };

  it('attaches all keys when every call succeeds', async () => {
    const { runAttachments } = await import(scriptPath);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const calls = [];

    try {
      const result = runAttachments(plan, (k, meta) => {
        calls.push([k, meta]);
      });

      expect(calls).toEqual([
        [key(71), { url: plan.url, title: plan.title }],
        [key(72), { url: plan.url, title: plan.title }],
        [key(73), { url: plan.url, title: plan.title }],
      ]);
      expect(result.attached).toEqual([key(71), key(72), key(73)]);
      expect(result.failed).toEqual([]);
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('continues attaching remaining keys when one fails, warns, and reports attached and failed', async () => {
    const { runAttachments } = await import(scriptPath);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const attempted = [];

    try {
      const result = runAttachments(plan, (k, meta) => {
        attempted.push([k, meta]);
        if (k === key(72)) throw new Error('attach boom');
      });

      expect(attempted).toEqual([
        [key(71), { url: plan.url, title: plan.title }],
        [key(72), { url: plan.url, title: plan.title }],
        [key(73), { url: plan.url, title: plan.title }],
      ]);
      expect(result.attached).toEqual([key(71), key(73)]);
      expect(result.failed).toHaveLength(1);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(`Warning: failed to attach ${key(72)}:`));
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('records all failures when every key fails to attach', async () => {
    const { runAttachments } = await import(scriptPath);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const result = runAttachments(
        { url: plan.url, title: plan.title, keys: [key(74), key(75)] },
        () => {
          throw new Error('attach fail');
        }
      );

      expect(result.attached).toEqual([]);
      expect(result.failed).toHaveLength(2);
      expect(warnSpy).toHaveBeenCalledTimes(2);
    } finally {
      warnSpy.mockRestore();
    }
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
        PR_BODY: `Closes ${key(23)}`,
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

  it('does not include unlinked body mentions in --dry-run output', () => {
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `chore(${key(60)}): x`,
        PR_BRANCH: 'chore/sync',
        PR_BODY: `Follow-up to ${key(41)}, not part of ${key(99)}`,
        PR_EVENT: 'pull_request',
        PR_ACTION: 'opened',
        PR_MERGED: 'false',
        PR_DRAFT: 'false',
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`${key(60)} -> In Review`);
    expect(res.stdout).not.toContain(key(41));
    expect(res.stdout).not.toContain(key(99));
  });

  it('prints both Done moves and ATTACH lines for every key on merged close in --dry-run without LINEAR_API_KEY', () => {
    const prUrl = 'https://github.com/benjamin/site/pull/99';
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(60)} attach PR`,
        PR_BRANCH: `feat/${key(61).toLowerCase()}`,
        PR_BODY: `Closes ${key(62)}`,
        PR_EVENT: 'pull_request',
        PR_ACTION: 'closed',
        PR_MERGED: 'true',
        PR_URL: prUrl,
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    const lines = res.stdout.trim().split(/\r?\n/);
    for (const k of [key(60), key(61), key(62)]) {
      expect(lines).toContain(`${k} -> Done`);
      expect(lines).toContain(`${k} <- ATTACH ${prUrl}`);
    }
  });

  it('prints neither moves nor ATTACH lines on unmerged close in --dry-run', () => {
    const prUrl = 'https://github.com/benjamin/site/pull/100';
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(63)}`,
        PR_BRANCH: 'feat/unmerged',
        PR_BODY: '',
        PR_EVENT: 'pull_request',
        PR_ACTION: 'closed',
        PR_MERGED: 'false',
        PR_URL: prUrl,
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).not.toContain(`${key(63)} ->`);
    expect(res.stdout).not.toContain('<- ATTACH');
  });

  it('prints moves but no ATTACH lines on opened in --dry-run', () => {
    const prUrl = 'https://github.com/benjamin/site/pull/101';
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(64)}`,
        PR_BRANCH: 'feat/opened',
        PR_BODY: '',
        PR_EVENT: 'pull_request',
        PR_ACTION: 'opened',
        PR_MERGED: 'false',
        PR_URL: prUrl,
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`${key(64)} -> In Review`);
    expect(res.stdout).not.toContain('<- ATTACH');
  });

  it('prints In Review (not Approved) on approved pull_request_review in --dry-run', () => {
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(68)}`,
        PR_BRANCH: 'feat/approved-review',
        PR_BODY: '',
        PR_EVENT: 'pull_request_review',
        PR_ACTION: 'submitted',
        PR_REVIEW_STATE: 'approved',
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`${key(68)} -> In Review`);
    expect(res.stdout).not.toContain('Approved');
    expect(res.stdout).not.toContain('<- ATTACH');
  });

  it('never leaks LINEAR_API_KEY in --dry-run output when set to a fake value', () => {
    const fakeKey = 'lin_api_fake_secret_never_print';
    const prUrl = 'https://github.com/benjamin/site/pull/102';
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        LINEAR_API_KEY: fakeKey,
        PR_TITLE: `feat: ${key(65)}`,
        PR_BRANCH: 'feat/secret-check',
        PR_BODY: '',
        PR_EVENT: 'pull_request',
        PR_ACTION: 'closed',
        PR_MERGED: 'true',
        PR_URL: prUrl,
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`${key(65)} <- ATTACH ${prUrl}`);
    expect(res.stdout).not.toContain(fakeKey);
    expect(res.stderr).not.toContain(fakeKey);
  });

  it('warns on stderr and still prints Done moves on merged close when PR_URL is missing in --dry-run', () => {
    const res = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(66)}`,
        PR_BRANCH: 'feat/missing-url',
        PR_BODY: '',
        PR_EVENT: 'pull_request',
        PR_ACTION: 'closed',
        PR_MERGED: 'true',
        PR_URL: '',
      }),
      encoding: 'utf8',
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`${key(66)} -> Done`);
    expect(res.stdout).not.toContain('<- ATTACH');
    expect(res.stderr).toContain(
      'Warning: skipping PR link attachments: PR_URL is missing or not a GitHub pull request URL.'
    );
  });

  it('prints no PR_URL warning on unmerged close or merged close with no keys', () => {
    const unmerged = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: `feat: ${key(67)}`,
        PR_BRANCH: 'feat/unmerged-no-url',
        PR_BODY: '',
        PR_EVENT: 'pull_request',
        PR_ACTION: 'closed',
        PR_MERGED: 'false',
        PR_URL: '',
      }),
      encoding: 'utf8',
    });

    expect(unmerged.status).toBe(0);
    expect(unmerged.stderr).not.toContain('skipping PR link attachments');

    const noKeys = spawnSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: root,
      env: makeEnv({
        PR_TITLE: 'chore: docs tweak',
        PR_BRANCH: 'chore/docs',
        PR_BODY: '',
        PR_EVENT: 'pull_request',
        PR_ACTION: 'closed',
        PR_MERGED: 'true',
        PR_URL: '',
      }),
      encoding: 'utf8',
    });

    expect(noKeys.status).toBe(0);
    expect(noKeys.stderr).not.toContain('skipping PR link attachments');
  });
});
