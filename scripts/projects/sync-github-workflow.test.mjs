// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const workflowPath = path.join(root, '.github', 'workflows', 'sync-github-projects.yml');
const ciPath = path.join(root, '.github', 'workflows', 'ci.yml');

function readBlock(yml, headerPattern) {
  const lines = yml.split(/\r?\n/);
  const start = lines.findIndex((line) => headerPattern.test(line));
  if (start === -1) return '';
  const baseIndent = lines[start].match(/^(\s*)/)[1].length;
  const block = [lines[start]];
  for (let i = start + 1; i < lines.length; i += 1) {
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

function extractRunBlocks(yml) {
  const lines = yml.split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(/^(\s*)(?:-\s*)?run:\s*(.*)$/);
    if (!m) continue;
    const runIndent = m[1].length;
    const rest = m[2].trim();
    if (/^[|>]/.test(rest)) {
      const body = [];
      for (let j = i + 1; j < lines.length; j += 1) {
        if (lines[j].trim() === '') {
          body.push('');
          continue;
        }
        const indent = lines[j].match(/^(\s*)/)[1].length;
        if (indent <= runIndent) break;
        body.push(lines[j]);
      }
      blocks.push(body.join('\n'));
    } else {
      blocks.push(rest);
    }
  }
  return blocks;
}

const FORBIDDEN_GIT_ADD_RE = /(?:^|\s)git add\s+(?:-A|--all|\.)(?:\s|$)/m;

describe('.github/workflows/sync-github-projects.yml', () => {
  it('blocks git add . and git add -A while allowing git add content/projects', () => {
    expect(FORBIDDEN_GIT_ADD_RE.test('git add .')).toBe(true);
    expect(FORBIDDEN_GIT_ADD_RE.test('  git add .\n')).toBe(true);
    expect(FORBIDDEN_GIT_ADD_RE.test('git add -A')).toBe(true);
    expect(FORBIDDEN_GIT_ADD_RE.test('git add --all')).toBe(true);
    expect(FORBIDDEN_GIT_ADD_RE.test('git add content/projects')).toBe(false);
  });

  it('us-022-ac1 & us-022-ac2: enforces triggers, permissions, pinned SHAs, safe env passing, version2 target, and PR/no-op behavior', () => {
    const yml = fs.readFileSync(workflowPath, 'utf8');
    const ci = fs.readFileSync(ciPath, 'utf8');

    expect(yml).toMatch(/^name:\s*GitHub projects sync\s*$/m);

    // Triggers: schedule (17 9 * * 1) + workflow_dispatch with dry_run boolean (default false)
    const onBlock = readBlock(yml, /^on:\s*$/);
    expect(onBlock).toBeTruthy();
    expect(onBlock).toMatch(/^\s+schedule:\s*$/m);
    expect(onBlock).toMatch(/cron:\s*['"]17 9 \* \* 1['"]/);
    expect(onBlock).toMatch(/^\s+workflow_dispatch:\s*$/m);
    expect(onBlock).toMatch(/dry_run:/);
    expect(onBlock).toMatch(/type:\s*boolean/);
    expect(onBlock).toMatch(/default:\s*false/);
    for (const forbidden of ['pull_request_target', 'pull_request', 'push', 'workflow_run']) {
      expect(onBlock, forbidden).not.toMatch(new RegExp(`\\b${forbidden}\\b`));
    }

    // Top-level permissions: contents: read only
    const permBlock = readBlock(yml, /^permissions:\s*$/);
    expect(permBlock).toBeTruthy();
    const topPerms = permBlock
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    expect(topPerms).toEqual(['contents: read']);

    // Job permissions: contents: write and pull-requests: write only
    const jobsBlock = readBlock(yml, /^jobs:\s*$/);
    expect(jobsBlock).toBeTruthy();
    const jobPermBlock = readBlock(jobsBlock, /^\s+permissions:\s*$/);
    expect(jobPermBlock).toBeTruthy();
    const jobPerms = jobPermBlock
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .sort();
    expect(jobPerms).toEqual(['contents: write', 'pull-requests: write']);

    // Concurrency
    const concBlock = readBlock(yml, /^concurrency:\s*$/);
    expect(concBlock).toMatch(/group:\s*sync-github-projects\s*$/m);
    expect(concBlock).toMatch(/cancel-in-progress:\s*false\s*$/m);

    // Timeout
    expect(yml).toMatch(/^\s+timeout-minutes:\s*10\s*$/m);

    // Pinned SHAs matching ci.yml
    const uses = [...yml.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)(.*)$/gm)];
    expect(uses.length).toBeGreaterThanOrEqual(2);
    const ciUses = new Map(
      [...ci.matchAll(/^\s*(?:-\s*)?uses:\s*([^@\s]+)@([0-9a-f]{40})/gm)].map(([, action, sha]) => [action, sha]),
    );
    const seenActions = new Set();
    for (const [, ref, rest] of uses) {
      expect(ref, ref).toMatch(/@[0-9a-f]{40}$/);
      expect(rest, ref).toMatch(/#\s*v\d/);
      const [action, sha] = ref.split('@');
      seenActions.add(action);
      if (ciUses.has(action)) {
        expect(sha, `${action} SHA must match ci.yml`).toBe(ciUses.get(action));
      }
    }
    expect(seenActions.has('actions/checkout')).toBe(true);
    expect(seenActions.has('actions/setup-node')).toBe(true);
    expect(yml).not.toMatch(/pnpm\s+install/);

    // Checkout options: ref version2, persist-credentials false
    const checkoutBlock = readBlock(yml, /^\s*-\s*uses:\s*actions\/checkout@/);
    expect(checkoutBlock).toMatch(/ref:\s*version2\b/);
    expect(checkoutBlock).toMatch(/persist-credentials:\s*false\b/);

    // No ${{ inside any run: block
    for (const runBody of extractRunBlocks(yml)) {
      expect(runBody).not.toMatch(/\$\{\{/);
    }

    // No secrets.* other than GITHUB_TOKEN, and no secrets.* in any if:
    const secrets = [...yml.matchAll(/\bsecrets\.([A-Za-z0-9_]+)/g)].map((m) => m[1]);
    expect(secrets.length).toBeGreaterThan(0);
    for (const s of secrets) {
      expect(s).toBe('GITHUB_TOKEN');
    }
    for (const ifLine of yml.matchAll(/^\s*if:\s*(.*)$/gm)) {
      expect(ifLine[1]).not.toMatch(/\bsecrets\./);
    }

    // Only git add content/projects (never git add -A, --all, or .)
    expect(yml).toMatch(/git add content\/projects\b/);
    expect(yml).not.toMatch(FORBIDDEN_GIT_ADD_RE);

    // Every push command targets only HEAD:refs/heads/bot/sync-github-projects and never embeds GITHUB_TOKEN
    const pushLines = extractRunBlocks(yml)
      .flatMap((block) => block.split(/\r?\n/))
      .filter((line) => /\bgit\b.*\bpush\b/.test(line));
    expect(pushLines.length).toBeGreaterThan(0);
    for (const line of pushLines) {
      expect(line).toContain('HEAD:refs/heads/bot/sync-github-projects');
      expect(line).not.toMatch(/\b(version2|main)\b/);
      expect(line).not.toContain('GITHUB_TOKEN');
    }

    // Biweekly gate step with id gate, and later sync/PR steps gated on it
    const gateStep = readBlock(yml, /^\s*-\s*name:\s*Biweekly gate\s*$/);
    expect(gateStep).toBeTruthy();
    expect(gateStep).toMatch(/^\s+id:\s*gate\s*$/m);
    expect(gateStep).toMatch(/node scripts\/projects\/biweekly-gate\.mjs/);

    // Sync step has continue-on-error: true and a later step checks steps.sync.outcome == 'failure'
    const syncStep = readBlock(yml, /^\s*-\s*name:\s*Sync project READMEs\s*$/);
    expect(syncStep).toMatch(/^\s+if:\s*steps\.gate\.outputs\.run\s*==\s*'true'\s*$/m);
    expect(syncStep).toMatch(/^\s+continue-on-error:\s*true\s*$/m);
    const prStep = readBlock(yml, /^\s*-\s*name:\s*Open or update pull request\s*$/);
    expect(prStep).toMatch(/^\s+if:\s*steps\.gate\.outputs\.run\s*==\s*'true'\s*$/m);
    const failStep = readBlock(yml, /^\s*-\s*name:\s*Fail if any project sync failed\s*$/);
    expect(failStep).toMatch(/^\s+if:\s*steps\.sync\.outcome\s*==\s*'failure'\s*$/m);
    expect(yml.indexOf("if: steps.sync.outcome == 'failure'")).toBeGreaterThan(yml.indexOf('id: sync'));

    // No SIDE-<n> key anywhere in the workflow
    expect(yml).not.toMatch(/\bSIDE-\d+\b/i);

    // Never targets main
    expect(yml).not.toMatch(/--base\s+main\b/);
    expect(yml).not.toMatch(/ref:\s*main\b/);
    expect(yml).not.toMatch(/refs\/heads\/main\b/);

    // Bot branch, commit author, message, no-op message, gh pr create/edit
    expect(yml).toContain('bot/sync-github-projects');
    expect(yml).toContain('github-actions[bot]');
    expect(yml).toContain('41898282+github-actions[bot]@users.noreply.github.com');
    expect(yml).toContain('Refresh GitHub project snapshots');
    expect(yml).toContain('No changes; no PR opened.');
    expect(yml).toContain('gh pr create');
    expect(yml).toContain('gh pr edit');
  });
});
