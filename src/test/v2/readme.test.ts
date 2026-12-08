// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderReadme } from '@/lib/readme';

const CTX = {
  owner: 'neobenjax',
  repo: 'demo-repo',
  branch: 'main',
};

describe('renderReadme', () => {
  it('us-015-ac1: rewrites relative images to raw GitHub and relative/fragment links to GitHub blob without escaping repo root', async () => {
    const md = [
      '![A](docs/a.png)',
      '![Hero](./frontend/src/assets/hero.png)',
      '![Up](../x.png)',
      '',
      '[Guide](docs/guide.md#intro)',
      '[Section](#usage)',
      '[External](https://example.com/page)',
      '[Mail](mailto:hi@example.com)',
    ].join('\n');

    const html = await renderReadme(md, CTX);

    expect(html).toContain('src="https://raw.githubusercontent.com/neobenjax/demo-repo/main/docs/a.png"');
    expect(html).toContain('src="https://raw.githubusercontent.com/neobenjax/demo-repo/main/frontend/src/assets/hero.png"');
    expect(html).toContain('src="https://raw.githubusercontent.com/neobenjax/demo-repo/main/x.png"');
    expect(html).toContain('href="https://github.com/neobenjax/demo-repo/blob/main/docs/guide.md#intro"');
    expect(html).toContain('href="https://github.com/neobenjax/demo-repo/blob/main/README.md#usage"');
    expect(html).toContain('href="https://example.com/page"');
    expect(html).toContain('href="mailto:hi@example.com"');

    // Nested readmePath resolves ../ against readmePath directory without escaping root
    const nestedHtml = await renderReadme('![Sibling](../img/pic.png)\n[TooFar](../../../root.md)\n[Frag](#top)', {
      ...CTX,
      readmePath: 'docs/sub/README.md',
    });
    expect(nestedHtml).toContain('src="https://raw.githubusercontent.com/neobenjax/demo-repo/main/docs/img/pic.png"');
    expect(nestedHtml).toContain('href="https://github.com/neobenjax/demo-repo/blob/main/root.md"');
    expect(nestedHtml).toContain('href="https://github.com/neobenjax/demo-repo/blob/main/docs/sub/README.md#top"');
  });

  it('us-015-ac2: strips script, iframe, style, on* handlers, javascript: and file: URLs while keeping safe raw HTML', async () => {
    const md = [
      '<script>alert(1)</script>',
      '<iframe src="https://evil.example"></iframe>',
      '<style>body { color: red; }</style>',
      '<img src="docs/a.png" onerror="alert(1)" alt="safe">',
      '[Click me](javascript:alert(1))',
      '[Local skill](file:///.agents/skills/demo/SKILL.md)',
      '<div align="center">Centered<br>Line</div>',
      '<details><summary>More</summary>Hidden text</details>',
    ].join('\n\n');

    const html = await renderReadme(md, CTX);

    expect(html).not.toContain('<script');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('<style');
    expect(html).not.toContain('onerror=');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('file:///');
    expect(html).toContain('Click me');
    expect(html).toContain('Local skill');
    expect(html).toContain('<div');
    expect(html).toContain('<details>');
    expect(html).toContain('<br>');
  });

  it('drops License/Licence/Licensing sections until the next same-or-higher heading and drops img.shields.io badges', async () => {
    const md = [
      '# Project',
      '',
      '[![Build](https://img.shields.io/badge/build-passing-green.svg)](https://example.com/build)',
      '![Status](https://img.shields.io/badge/status-ok-blue.svg)',
      '',
      '## Overview',
      'Keep this paragraph.',
      '',
      '## 📄 License',
      'MIT License text that must not appear.',
      '### Sub-license note',
      'Also dropped.',
      '',
      '## Credits',
      'Keep credits.',
      '',
      '## Licensing',
      'Apache 2.0 text dropped at EOF.',
    ].join('\n');

    const html = await renderReadme(md, CTX);

    expect(html).toContain('Keep this paragraph.');
    expect(html).toContain('Keep credits.');
    expect(html).not.toContain('img.shields.io');
    expect(html).not.toContain('https://example.com/build');
    expect(html).not.toContain('MIT License');
    expect(html).not.toContain('Sub-license note');
    expect(html).not.toContain('Apache 2.0');
    expect(html).not.toMatch(/<h[1-6][^>]*>[^<]*licen[cs]/i);
  });

  it('unwraps links whose host ends with vercel.app to plain text', async () => {
    const md = 'Try the [live demo](https://candata-mcp.vercel.app/app) or [GitHub](https://github.com/neobenjax/skills).';
    const html = await renderReadme(md, CTX);

    expect(html).toContain('live demo');
    expect(html).not.toContain('vercel.app');
    expect(html).toContain('href="https://github.com/neobenjax/skills"');
  });

  it('applies shields.io and vercel.app filters to protocol-relative URLs while keeping other protocol-relative hosts unchanged', async () => {
    const md = [
      '![Badge](//img.shields.io/badge/x-y-green)',
      '![Other](//cdn.example.com/pic.png)',
      '[Preview](//foo.vercel.app/x)',
      '[Docs](//docs.example.com/guide)',
    ].join('\n\n');

    const html = await renderReadme(md, CTX);

    expect(html).not.toContain('img.shields.io');
    expect(html).not.toContain('vercel.app');
    expect(html).toContain('Preview');
    expect(html).toContain('src="//cdn.example.com/pic.png"');
    expect(html).toContain('href="//docs.example.com/guide"');
  });

  it('rewrites and filters srcset on source and img elements, preserving descriptors and dropping empty sources', async () => {
    const md = [
      '<picture>',
      '  <source media="(prefers-color-scheme: dark)" srcset="docs/dark.png 1x, ./docs/dark@2x.png 2x, //img.shields.io/badge/x-y-green 3x, javascript:alert(1) 4x, data:image/png;base64,abc 5x">',
      '  <source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/badge/only-badge-blue 1x, file:///etc/passwd 2x, vbscript:msgbox(1) 3x">',
      '  <img src="docs/fallback.png" srcset="docs/sm.png 480w, ../lg.png 800w, //img.shields.io/badge/a-b-red 1200w, javascript:alert(2) 1600w" alt="Demo">',
      '</picture>',
    ].join('\n');

    const html = await renderReadme(md, CTX);

    expect(html).not.toContain('img.shields.io');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:image/png');
    expect(html).not.toContain('file:///');
    expect(html).not.toContain('vbscript:');

    // First <source> kept with relative paths rewritten and descriptors preserved
    expect(html).toContain(
      'srcset="https://raw.githubusercontent.com/neobenjax/demo-repo/main/docs/dark.png 1x, https://raw.githubusercontent.com/neobenjax/demo-repo/main/docs/dark@2x.png 2x"',
    );
    // Second <source> had no surviving candidates and must be removed
    expect(html).not.toContain('prefers-color-scheme: light');
    // <img> srcset rewritten with width descriptors preserved
    expect(html).toContain(
      'srcset="https://raw.githubusercontent.com/neobenjax/demo-repo/main/docs/sm.png 480w, https://raw.githubusercontent.com/neobenjax/demo-repo/main/lg.png 800w"',
    );
  });

  it('removes the first heading if it is h1, demotes the rest by one level and never skips a level', async () => {
    const md = [
      '# Main Title',
      '',
      '# Second H1',
      '## Level Two',
      '##### Level Five',
      '###### Level Six',
    ].join('\n');

    const html = await renderReadme(md, CTX);

    expect(html).not.toContain('<h1');
    expect(html).not.toContain('Main Title');
    expect(html).toContain('<h2>Second H1</h2>');
    expect(html).toContain('<h3>Level Two</h3>');
    expect(html).toContain('<h4>Level Five</h4>');
    expect(html).toContain('<h5>Level Six</h5>');
  });

  it('starts at h2 when a deeper heading follows the title, even inside a blockquote', async () => {
    const md = ['# Title', '', '> ### Callout', '', '## Section', '### Sub'].join('\n');
    const html = await renderReadme(md, CTX);

    expect(html).toContain('<h2>Callout</h2>');
    expect(html).toContain('<h3>Section</h3>');
    expect(html).toContain('<h4>Sub</h4>');
  });

  it('makes tables keyboard focusable because they scroll sideways on small screens', async () => {
    const html = await renderReadme('| a | b |\n| - | - |\n| 1 | 2 |', CTX);
    expect(html).toMatch(/<table tabindex="0">/);
  });

  it('adds loading="lazy" to images and sets missing alt to empty string', async () => {
    const md = '![Diagram](docs/d.png)\n\n![](docs/no-alt.png)\n\n<img src="docs/raw.png">';
    const html = await renderReadme(md, CTX);

    const imgTags = html.match(/<img\b[^>]*>/g) ?? [];
    expect(imgTags).toHaveLength(3);
    for (const tag of imgTags) {
      expect(tag).toContain('loading="lazy"');
      expect(tag).toMatch(/\balt="/);
    }
    expect(html).toContain('alt="Diagram"');
  });

  it('highlights fenced code blocks with Shiki CSS variables, falls back cleanly on unknown languages, and leaves inline code untouched', async () => {
    const md = [
      'Inline `const a = 1` stays plain.',
      '',
      '```ts',
      'export const x: number = 42;',
      '```',
      '',
      '```unknownlang123',
      'plain fallback content',
      '```',
      '',
      '```',
      'no language block',
      '```',
    ].join('\n');

    const html = await renderReadme(md, CTX);

    expect(html).toContain('<code>const a = 1</code>');
    expect(html).toContain('var(--shiki-');
    expect(html).toContain('plain fallback content');
    expect(html).toContain('no language block');
  });

  it('renders all 5 committed project README snapshots cleanly without licences, badges, vercel.app, or unsafe HTML', async () => {
    const projectsDir = path.join(process.cwd(), 'content', 'projects');
    const slugs = ['candata-mcp', 'eval-tools-for-agents', 'companion', 'nudgenode', 'skills'];

    for (const slug of slugs) {
      const readme = fs.readFileSync(path.join(projectsDir, slug, 'README.md'), 'utf8');
      const meta = JSON.parse(fs.readFileSync(path.join(projectsDir, slug, 'meta.json'), 'utf8')) as {
        repo: string;
        branch: string;
      };
      const [owner, repo] = meta.repo.split('/');
      const html = await renderReadme(readme, { owner, repo, branch: meta.branch });

      expect(html, `${slug}: <script`).not.toContain('<script');
      expect(html, `${slug}: javascript:`).not.toContain('javascript:');
      expect(html, `${slug}: onerror=`).not.toContain('onerror=');
      expect(html, `${slug}: <iframe`).not.toContain('<iframe');
      expect(html, `${slug}: img.shields.io`).not.toContain('img.shields.io');
      let prev = 1;
      for (const m of html.matchAll(/<h([1-6])\b/g)) {
        const level = Number(m[1]);
        expect(level, `${slug}: heading h${level} skips after h${prev}`).toBeLessThanOrEqual(prev + 1);
        expect(level, `${slug}: README must not render an h1`).toBeGreaterThan(1);
        prev = level;
      }
      expect(html, `${slug}: vercel.app`).not.toContain('vercel.app');
      expect(html, `${slug}: License heading`).not.toMatch(/<h[1-6][^>]*>[^<]*\blicen[cs](?:e|ing)\b/i);
      expect(html, `${slug}: h1`).not.toContain('<h1');

      if (slug === 'companion') {
        expect(html).toContain(
          'src="https://raw.githubusercontent.com/neobenjax/companion/main/frontend/src/assets/hero.png"',
        );
      }
    }
  });
});
