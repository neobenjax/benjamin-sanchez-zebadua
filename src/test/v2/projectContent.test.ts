// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { formatProjectUpdated, getProjectContent, getProjectUpdated, listProjectPageSlugs } from '@/lib/projectContent';

const tempDirs: string[] = [];

function makeTempRoot(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bsz-project-content-'));
  tempDirs.push(dir);
  return dir;
}

function writeMeta(root: string, slug: string) {
  const dir = path.join(root, 'content', 'projects', slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'meta.json'),
    JSON.stringify({
      repo: `neobenjax/${slug}`,
      branch: 'main',
      sha: '1111111111111111111111111111111111111111',
      fetchedAt: '2026-12-05T12:00:00.000Z',
    }),
    'utf8',
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('projectContent', () => {
  it('returns null when the slug folder or meta.json is missing', () => {
    const root = makeTempRoot();
    expect(getProjectContent('missing-slug', root)).toBeNull();

    const noMetaDir = path.join(root, 'content', 'projects', 'no-meta');
    fs.mkdirSync(noMetaDir, { recursive: true });
    fs.writeFileSync(path.join(noMetaDir, 'README.md'), '# No meta\n', 'utf8');
    expect(getProjectContent('no-meta', root)).toBeNull();
  });

  it('returns null for invalid or unsafe slugs', () => {
    const root = makeTempRoot();
    expect(getProjectContent('../x', root)).toBeNull();
    expect(getProjectContent('foo/bar', root)).toBeNull();
    expect(getProjectContent('Foo', root)).toBeNull();
    expect(getProjectContent('', root)).toBeNull();
  });

  it('listProjectPageSlugs requires README.md or override.md in addition to meta.json', () => {
    const root = makeTempRoot();
    writeMeta(root, 'candata-mcp');
    const dirWithReadme = writeMeta(root, 'companion');
    fs.writeFileSync(path.join(dirWithReadme, 'README.md'), '# Companion\n', 'utf8');
    const dirWithOverride = writeMeta(root, 'nudgenode');
    fs.writeFileSync(
      path.join(dirWithOverride, 'override.md'),
      '---\nreason: Custom\nbasedOn: 1111111111111111111111111111111111111111\n---\nBody\n',
      'utf8',
    );

    const slugs = listProjectPageSlugs(root);
    expect(slugs).toEqual(['companion', 'nudgenode']);
    expect(slugs).not.toContain('candata-mcp');
  });

  it('falls back to README.md when no override.md exists', () => {
    const root = makeTempRoot();
    const dir = writeMeta(root, 'demo');
    fs.writeFileSync(path.join(dir, 'README.md'), '# Demo\n\nBody text.\n', 'utf8');

    const content = getProjectContent('demo', root);
    expect(content).toEqual({
      source: 'readme',
      markdown: '# Demo\n\nBody text.\n',
      repo: 'neobenjax/demo',
      branch: 'main',
      sha: '1111111111111111111111111111111111111111',
      fetchedAt: '2026-12-05T12:00:00.000Z',
    });
  });

  it('prefers override.md over README.md when override.md has valid frontmatter', () => {
    const root = makeTempRoot();
    const dir = writeMeta(root, 'demo');
    fs.writeFileSync(path.join(dir, 'README.md'), '# Original README\n', 'utf8');
    fs.writeFileSync(
      path.join(dir, 'override.md'),
      [
        '---',
        'reason: README is contributor-oriented',
        'basedOn: abcdef1234567890abcdef1234567890abcdef12',
        '---',
        '',
        '## Site summary',
        '',
        'Written from the repo.',
      ].join('\n'),
      'utf8',
    );

    const content = getProjectContent('demo', root);
    expect(content).toEqual({
      source: 'override',
      markdown: '\n## Site summary\n\nWritten from the repo.',
      reason: 'README is contributor-oriented',
      basedOn: 'abcdef1234567890abcdef1234567890abcdef12',
      repo: 'neobenjax/demo',
      branch: 'main',
      sha: '1111111111111111111111111111111111111111',
    });
  });

  it('throws when override.md is missing required reason or basedOn frontmatter', () => {
    const root = makeTempRoot();
    const dir1 = writeMeta(root, 'bad-no-reason');
    fs.writeFileSync(
      path.join(dir1, 'override.md'),
      '---\nbasedOn: abcdef1234567\n---\nBody\n',
      'utf8',
    );
    expect(() => getProjectContent('bad-no-reason', root)).toThrow(/reason/i);

    const dir2 = writeMeta(root, 'bad-no-basedon');
    fs.writeFileSync(
      path.join(dir2, 'override.md'),
      '---\nreason: Thin README\n---\nBody\n',
      'utf8',
    );
    expect(() => getProjectContent('bad-no-basedon', root)).toThrow(/basedOn/i);
  });

  it('listProjectPageSlugs returns the 5 real repo slugs and excludes mindbubble', () => {
    const slugs = listProjectPageSlugs();
    expect(slugs).toEqual([
      'candata-mcp',
      'eval-tools-for-agents',
      'companion',
      'nudgenode',
      'skills',
    ]);
    expect(slugs).not.toContain('mindbubble');
  });

  it('uses the site-side override for eval-tools-for-agents and nudgenode and the README for the other three', () => {
    const sources = Object.fromEntries(
      ['candata-mcp', 'eval-tools-for-agents', 'companion', 'nudgenode', 'skills'].map((slug) => [
        slug,
        getProjectContent(slug)?.source,
      ]),
    );
    expect(sources).toEqual({
      'candata-mcp': 'readme',
      'eval-tools-for-agents': 'override',
      companion: 'readme',
      nudgenode: 'override',
      skills: 'readme',
    });
  });

  it('keeps override copy in the site voice: no em dashes, no banned words, basedOn is a full commit sha', () => {
    const banned =
      /\b(delve|testament|tapestry|pivotal|crucial|furthermore|subsequently|seamless|seamlessly|foster|synergy|multifaceted|spearheaded|leveraged|orchestrated|passionate about|game-changer|paramount|imperative|inundated|ubiquitous|esoteric|discourse|paradigm|interplay|vibrant|underscores|highlights|allow me to|it is worth noting that|elevate|reimagined|hire me)\b/i;
    for (const slug of ['eval-tools-for-agents', 'nudgenode']) {
      const content = getProjectContent(slug);
      expect(content?.source).toBe('override');
      if (content?.source !== 'override') continue;
      expect(content.markdown, slug).not.toContain('\u2014');
      expect(content.markdown, slug).not.toMatch(banned);
      expect(content.basedOn, slug).toMatch(/^[0-9a-f]{40}$/);
    }
  });

  it('getProjectUpdated returns valid ISO string from meta.json committedAt or null, and formatProjectUpdated formats in UTC', () => {
    const root = makeTempRoot();
    const withDate = path.join(root, 'content', 'projects', 'with-date');
    fs.mkdirSync(withDate, { recursive: true });
    fs.writeFileSync(
      path.join(withDate, 'meta.json'),
      JSON.stringify({
        repo: 'neobenjax/with-date',
        branch: 'main',
        sha: '1111111111111111111111111111111111111111',
        committedAt: '2026-12-02T23:59:59Z',
        fetchedAt: '2026-12-05T12:00:00.000Z',
      }),
      'utf8',
    );
    expect(getProjectUpdated('with-date', root)).toBe('2026-12-02T23:59:59.000Z');
    expect(formatProjectUpdated('2026-12-02T23:59:59.000Z')).toBe('Dec 2, 2026');

    writeMeta(root, 'no-date');
    expect(getProjectUpdated('no-date', root)).toBeNull();

    const badDate = path.join(root, 'content', 'projects', 'bad-date');
    fs.mkdirSync(badDate, { recursive: true });
    fs.writeFileSync(
      path.join(badDate, 'meta.json'),
      JSON.stringify({ committedAt: 'not-a-date' }),
      'utf8',
    );
    expect(getProjectUpdated('bad-date', root)).toBeNull();

    const malformed = path.join(root, 'content', 'projects', 'malformed');
    fs.mkdirSync(malformed, { recursive: true });
    fs.writeFileSync(path.join(malformed, 'meta.json'), '{bad json', 'utf8');
    expect(getProjectUpdated('malformed', root)).toBeNull();

    expect(getProjectUpdated('../escape', root)).toBeNull();
    expect(getProjectUpdated('missing', root)).toBeNull();
  });
});

