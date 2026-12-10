// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  classifyBranch,
  checkChangedFiles,
  checkPrBody,
  checkPublishState,
  changedArticleSlugs,
  findUnsafeModes,
} from './pr-guard.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const SCRIPT_PATH = path.join(REPO_ROOT, 'scripts', 'content', 'pr-guard.mjs');

const tempDirs = [];

function git(cwd, args) {
  const res = spawnSync(
    'git',
    ['-c', 'user.name=Test User', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args],
    { cwd, encoding: 'utf8' },
  );
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${res.stderr}`);
  }
  return res.stdout.trim();
}

function makeTempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-guard-repo-'));
  tempDirs.push(dir);
  git(dir, ['init', '-b', 'version2']);
  fs.mkdirSync(path.join(dir, 'content/experience'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'content/articles'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'content/experience/experience.yaml'), 'version: 1\nroles: []\n');
  fs.writeFileSync(path.join(dir, 'content/articles/existing-post.md'), '---\ntitle: Existing\n---\nBody\n');
  fs.writeFileSync(path.join(dir, 'src/index.ts'), 'export const x = 1;\n');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-m', 'base commit']);
  git(dir, ['update-ref', 'refs/remotes/origin/version2', 'HEAD']);
  return dir;
}

function runGuardCli(cwd, envOverrides = {}) {
  return spawnSync(process.execPath, [SCRIPT_PATH], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      CONTENT_CHECK_SKIP_TESTS: '1',
      ...envOverrides,
    },
  });
}

const VALID_PR_BODY = `## What changed
Updated experience entry for recent role.

## Where the facts come from
Verified against the signed offer letter and public repo history.

## Draft or live
live

## Checklist
- [x] Facts come from a source named above
- [x] Nothing here is published by me
`;

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('classifyBranch', () => {
  it('classifies valid content/experience/* and content/post/* branches', () => {
    expect(classifyBranch('content/experience/jobber-2026')).toBe('experience');
    expect(classifyBranch('content/post/intake-notes-1')).toBe('post');
  });

  it('returns null for non-content branches', () => {
    expect(classifyBranch('version2')).toBeNull();
    expect(classifyBranch('feature/ui-update')).toBeNull();
    expect(classifyBranch('')).toBeNull();
  });

  it('rejects malformed content/ branch names with a clear error', () => {
    expect(() => classifyBranch('content/experience/Bad_Name')).toThrow(/content\/experience/i);
    expect(() => classifyBranch('content/post/-leading-dash')).toThrow(/content\/post/i);
    expect(() => classifyBranch('content/other/something')).toThrow(/content\//i);
    expect(() => classifyBranch('content/experience')).toThrow(/content\//i);
  });
});

describe('checkChangedFiles', () => {
  it('allows only modifying content/experience/experience.yaml for experience PRs', () => {
    expect(
      checkChangedFiles({
        kind: 'experience',
        changes: [{ status: 'M', path: 'content/experience/experience.yaml' }],
      }),
    ).toEqual([]);

    const added = checkChangedFiles({
      kind: 'experience',
      changes: [{ status: 'A', path: 'content/experience/experience.yaml' }],
    });
    expect(added.length).toBeGreaterThan(0);

    const extraPath = checkChangedFiles({
      kind: 'experience',
      changes: [
        { status: 'M', path: 'content/experience/experience.yaml' },
        { status: 'M', path: 'src/app/page.tsx' },
      ],
    });
    expect(extraPath.some((p) => p.includes('src/app/page.tsx'))).toBe(true);
  });

  it('allows adding or modifying one article and matching post images for post PRs', () => {
    expect(
      checkChangedFiles({
        kind: 'post',
        changes: [
          { status: 'A', path: 'content/articles/my-post.md' },
          { status: 'A', path: 'public/images/posts/my-post/cover.png' },
          { status: 'M', path: 'public/images/posts/my-post/diagram.webp' },
        ],
      }),
    ).toEqual([]);
  });

  it('rejects multiple articles, deleted/renamed articles, svg images, nested image dirs, and outside paths', () => {
    const twoArticles = checkChangedFiles({
      kind: 'post',
      changes: [
        { status: 'A', path: 'content/articles/post-one.md' },
        { status: 'M', path: 'content/articles/post-two.md' },
      ],
    });
    expect(twoArticles.length).toBeGreaterThan(0);

    const deletedArticle = checkChangedFiles({
      kind: 'post',
      changes: [{ status: 'D', path: 'content/articles/existing-post.md' }],
    });
    expect(deletedArticle.length).toBeGreaterThan(0);

    const renamedArticle = checkChangedFiles({
      kind: 'post',
      changes: [{ status: 'R', path: 'content/articles/new-name.md', from: 'content/articles/old-name.md' }],
    });
    expect(renamedArticle.length).toBeGreaterThan(0);

    const svgImage = checkChangedFiles({
      kind: 'post',
      changes: [
        { status: 'A', path: 'content/articles/my-post.md' },
        { status: 'A', path: 'public/images/posts/my-post/diagram.svg' },
      ],
    });
    expect(svgImage.some((p) => p.includes('diagram.svg'))).toBe(true);

    const wrongSlugImage = checkChangedFiles({
      kind: 'post',
      changes: [
        { status: 'A', path: 'content/articles/my-post.md' },
        { status: 'A', path: 'public/images/posts/other-post/cover.png' },
      ],
    });
    expect(wrongSlugImage.some((p) => p.includes('other-post/cover.png'))).toBe(true);

    const nestedImage = checkChangedFiles({
      kind: 'post',
      changes: [
        { status: 'A', path: 'content/articles/my-post.md' },
        { status: 'A', path: 'public/images/posts/my-post/nested/cover.png' },
      ],
    });
    expect(nestedImage.some((p) => p.includes('nested/cover.png'))).toBe(true);

    const outsidePath = checkChangedFiles({
      kind: 'post',
      changes: [
        { status: 'A', path: 'content/articles/my-post.md' },
        { status: 'M', path: 'package.json' },
      ],
    });
    expect(outsidePath.some((p) => p.includes('package.json'))).toBe(true);
  });
});

describe('checkPrBody', () => {
  it('accepts a filled content PR template with all checklist boxes ticked', () => {
    expect(checkPrBody(VALID_PR_BODY)).toEqual([]);
  });

  it('rejects missing sections, comment-only sections, and unticked checklist boxes', () => {
    const missing = checkPrBody('## What changed\nUpdated role.\n');
    expect(missing.length).toBeGreaterThan(0);
    expect(missing.join('\n').toLowerCase()).toContain('template');

    const commentOnly = checkPrBody(
      `## What changed
<!-- describe what changed -->

## Where the facts come from
Verified source.

## Checklist
- [x] Done
`,
    );
    expect(commentOnly.length).toBeGreaterThan(0);

    const unticked = checkPrBody(
      `## What changed
Added post.

## Where the facts come from
Notes from session.

## Checklist
- [x] First item
- [ ] Second item
`,
    );
    expect(unticked.length).toBeGreaterThan(0);
  });
});

describe('checkPublishState', () => {
  function writeArticle(dir, slug, frontMatter) {
    const relPath = `content/articles/${slug}.md`;
    const fullPath = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, `---\n${frontMatter}\n---\nBody\n`);
    return fullPath;
  }

  it('ignores non-post PRs', () => {
    expect(checkPublishState('## What changed\nUpdated role.\n', { kind: 'experience', articleFiles: [] })).toEqual([]);
  });

  it('rejects missing section, comment-only section, and invalid answers', () => {
    const missing = checkPublishState('## What changed\nAdded post.\n', { kind: 'post', articleFiles: [] });
    expect(missing.length).toBe(1);
    expect(missing[0]).toContain('## Draft or live');
    expect(missing[0].toLowerCase()).toContain('template');

    const commentOnly = checkPublishState('## Draft or live\n<!-- write draft or live -->\n', {
      kind: 'post',
      articleFiles: [],
    });
    expect(commentOnly.length).toBe(1);
    expect(commentOnly[0]).toContain('## Draft or live');
    expect(commentOnly[0].toLowerCase()).toContain('template');

    const badWord = checkPublishState('## Draft or live\nmaybe\n', { kind: 'post', articleFiles: [] });
    expect(badWord.length).toBe(1);
    expect(badWord[0]).toContain('## Draft or live');
    expect(badWord[0].toLowerCase()).toContain('template');
  });

  it('accepts matching draft and live states and rejects mismatches', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-guard-publish-'));
    tempDirs.push(dir);

    const draftFull = writeArticle(dir, 'draft-post', 'title: Draft\nstatus: draft');
    const liveFull = writeArticle(dir, 'live-post', 'title: Live\nstatus: published');

    const origCwd = process.cwd();
    process.chdir(dir);
    try {
      const draftRel = path.relative(dir, draftFull);
      const liveRel = path.relative(dir, liveFull);

      expect(
        checkPublishState('## Draft or live\nDraft\n', { kind: 'post', articleFiles: [draftRel] }),
      ).toEqual([]);

      expect(
        checkPublishState('## Draft or live\n  LIVE  \n', { kind: 'post', articleFiles: [liveRel] }),
      ).toEqual([]);

      const draftMismatch = checkPublishState('## Draft or live\ndraft\n', {
        kind: 'post',
        articleFiles: [liveRel],
      });
      expect(draftMismatch.length).toBe(1);
      expect(draftMismatch[0]).toContain('status: draft');

      const liveMismatch = checkPublishState('## Draft or live\nlive\n', {
        kind: 'post',
        articleFiles: [draftRel],
      });
      expect(liveMismatch.length).toBe(1);
      expect(liveMismatch[0]).toContain('status: draft');
    } finally {
      process.chdir(origCwd);
    }
  });

  it('skips traversal paths, nested paths, and symlinks without throwing or reading them', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-guard-publish-safe-'));
    tempDirs.push(dir);

    fs.mkdirSync(path.join(dir, 'content/articles/nested'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'outside-draft.md'), '---\ntitle: Outside\nstatus: draft\n---\nBody\n');
    fs.writeFileSync(
      path.join(dir, 'content/articles/nested/nested-draft.md'),
      '---\ntitle: Nested\nstatus: draft\n---\nBody\n',
    );
    fs.symlinkSync(path.join(dir, 'outside-draft.md'), path.join(dir, 'content/articles/symlink-post.md'));

    const origCwd = process.cwd();
    process.chdir(dir);
    try {
      expect(
        checkPublishState('## Draft or live\nlive\n', {
          kind: 'post',
          articleFiles: [
            'content/articles/../../etc/passwd.md',
            'content/articles/../outside-draft.md',
            'content/articles/nested/nested-draft.md',
            'content/articles/symlink-post.md',
          ],
        }),
      ).toEqual([]);
    } finally {
      process.chdir(origCwd);
    }
  });
});

describe('findUnsafeModes', () => {
  it('detects 120000 (symlink) and 160000 (submodule) new modes in git diff --raw -M output', () => {
    const raw = [
      ':000000 120000 0000000 1111111 A\tpublic/images/posts/my-post/cover.png',
      ':000000 160000 0000000 2222222 A\tsubmodules/helper',
      ':100644 100644 3333333 4444444 M\tcontent/experience/experience.yaml',
      ':100644 000000 5555555 0000000 D\tcontent/articles/old.md',
      ':100644 120000 6666666 7777777 R100\told/link\tpublic/images/posts/my-post/renamed-link.png',
    ].join('\n');

    expect(findUnsafeModes(raw)).toEqual([
      { path: 'public/images/posts/my-post/cover.png', mode: '120000' },
      { path: 'submodules/helper', mode: '160000' },
      { path: 'public/images/posts/my-post/renamed-link.png', mode: '120000' },
    ]);
    expect(findUnsafeModes('')).toEqual([]);
  });
});

describe('changedArticleSlugs', () => {
  it('extracts slugs for added or modified articles only', () => {
    const slugs = changedArticleSlugs([
      { status: 'A', path: 'content/articles/first-post.md' },
      { status: 'M', path: 'content/articles/second-post.md' },
      { status: 'A', path: 'public/images/posts/first-post/cover.png' },
      { status: 'D', path: 'content/articles/deleted-post.md' },
    ]);
    expect(slugs).toEqual(['first-post', 'second-post']);
  });
});

describe('pr-guard CLI', () => {
  it('continues with a note for non-content branches and when CONTENT_PR_BASE_REF is unset', () => {
    const repo = makeTempRepo();

    const nonContent = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'feature/normal-work',
      CONTENT_PR_BASE_REF: 'origin/version2',
    });
    expect(nonContent.status).toBe(0);
    expect(nonContent.stdout).toContain('Not a content PR: only the normal checks apply.');

    const localRun = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'content/experience/local-test',
      CONTENT_PR_BASE_REF: '',
    });
    expect(localRun.status).toBe(0);
  });

  it('passes a valid experience PR and rejects one that touches src/', () => {
    const repo = makeTempRepo();
    git(repo, ['checkout', '-b', 'content/experience/update-role']);
    fs.writeFileSync(path.join(repo, 'content/experience/experience.yaml'), 'version: 1\nroles: []\n# updated\n');
    git(repo, ['add', 'content/experience/experience.yaml']);
    git(repo, ['commit', '-m', 'update experience']);

    const okRes = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'content/experience/update-role',
      CONTENT_PR_BASE_REF: 'origin/version2',
      PR_BODY: VALID_PR_BODY,
    });
    expect(okRes.status, okRes.stderr + okRes.stdout).toBe(0);

    fs.writeFileSync(path.join(repo, 'src/index.ts'), 'export const x = 2;\n');
    git(repo, ['add', 'src/index.ts']);
    git(repo, ['commit', '-m', 'accidental src edit']);

    const badRes = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'content/experience/update-role',
      CONTENT_PR_BASE_REF: 'origin/version2',
      PR_BODY: VALID_PR_BODY,
    });
    expect(badRes.status).toBe(1);
    expect(badRes.stdout + badRes.stderr).toContain('src/index.ts');
  });

  it('rejects a post PR with an svg image, an unticked checklist, or a renamed article (R100)', () => {
    const repo = makeTempRepo();
    git(repo, ['checkout', '-b', 'content/post/new-article']);
    fs.mkdirSync(path.join(repo, 'public/images/posts/new-article'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'content/articles/new-article.md'), '---\ntitle: New\n---\nBody\n');
    fs.writeFileSync(path.join(repo, 'public/images/posts/new-article/diagram.svg'), '<svg></svg>');
    git(repo, ['add', '.']);
    git(repo, ['commit', '-m', 'add post with svg']);

    const svgRes = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'content/post/new-article',
      CONTENT_PR_BASE_REF: 'origin/version2',
      PR_BODY: VALID_PR_BODY,
    });
    expect(svgRes.status).toBe(1);
    expect(svgRes.stdout + svgRes.stderr).toContain('diagram.svg');

    // Fix svg to png, but pass unticked checklist
    git(repo, ['rm', 'public/images/posts/new-article/diagram.svg']);
    fs.mkdirSync(path.join(repo, 'public/images/posts/new-article'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'public/images/posts/new-article/diagram.png'), 'png');
    git(repo, ['add', '.']);
    git(repo, ['commit', '-m', 'replace svg with png']);

    const untickedRes = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'content/post/new-article',
      CONTENT_PR_BASE_REF: 'origin/version2',
      PR_BODY: VALID_PR_BODY.replace('- [x] Nothing here is published by me', '- [ ] Nothing here is published by me'),
    });
    expect(untickedRes.status).toBe(1);

    // Rename an existing article (R100 in git diff --name-status -M)
    git(repo, ['mv', 'content/articles/existing-post.md', 'content/articles/renamed-post.md']);
    git(repo, ['commit', '-m', 'rename existing article']);

    const renameRes = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'content/post/new-article',
      CONTENT_PR_BASE_REF: 'origin/version2',
      PR_BODY: VALID_PR_BODY,
    });
    expect(renameRes.status).toBe(1);
  });

  it('rejects a symlink committed in a content PR', () => {
    const repo = makeTempRepo();
    git(repo, ['checkout', '-b', 'content/post/symlink-post']);
    fs.mkdirSync(path.join(repo, 'public/images/posts/symlink-post'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'content/articles/symlink-post.md'), '---\ntitle: Symlink\n---\nBody\n');
    fs.symlinkSync('/etc/passwd', path.join(repo, 'public/images/posts/symlink-post/cover.png'));
    git(repo, ['add', '.']);
    git(repo, ['commit', '-m', 'add symlink image']);

    const res = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'content/post/symlink-post',
      CONTENT_PR_BASE_REF: 'origin/version2',
      PR_BODY: VALID_PR_BODY,
    });
    expect(res.status).toBe(1);
    expect(res.stdout + res.stderr).toContain('120000');
  });

  it('computes changed article slugs for non-content branches when CONTENT_PR_BASE_REF is set', () => {
    const repo = makeTempRepo();
    git(repo, ['checkout', '-b', 'feature/edit-article']);
    fs.writeFileSync(path.join(repo, 'content/articles/existing-post.md'), '---\ntitle: Updated\n---\nNew body\n');
    fs.writeFileSync(path.join(repo, 'src/index.ts'), 'export const x = 3;\n');
    git(repo, ['add', '.']);
    git(repo, ['commit', '-m', 'edit article and src on feature branch']);

    const res = runGuardCli(repo, {
      CONTENT_PR_HEAD_REF: 'feature/edit-article',
      CONTENT_PR_BASE_REF: 'origin/version2',
      PR_BODY: '',
    });
    expect(res.status, res.stderr + res.stdout).toBe(0);
    expect(res.stdout).toContain('Not a content PR: only the normal checks apply.');
    expect(res.stdout).toContain('Changed articles: existing-post');
  });
});
