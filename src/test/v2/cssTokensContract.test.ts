import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';

const repoRoot = process.cwd();

describe('Design tokens v2 CSS, transpiler, and Signal Paper contracts (PR A review #3, #4, #5, #7)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('FR-003: src/app/v2.css :root defines --shadow-1, --shadow-2, --shadow-3', () => {
    const css = fs.readFileSync(path.join(repoRoot, 'src', 'app', 'v2.css'), 'utf8');
    const rootBlock = css.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? '';
    expect(rootBlock).toContain('--shadow-1:');
    expect(rootBlock).toContain('--shadow-2:');
    expect(rootBlock).toContain('--shadow-3:');
  });

  it('FR-005: scripts/transpile-current-theme.mjs exports pure transpile(markdown) emitting typography variables', async () => {
    // Guard against unrefactored top-level writes during the RED phase
    vi.spyOn(fs, 'writeFileSync').mockImplementation(() => undefined);
    vi.spyOn(fs, 'unlinkSync').mockImplementation(() => undefined);

    const mod = (await import('../../../scripts/transpile-current-theme.mjs')) as Record<
      string,
      unknown
    >;
    expect(typeof mod.transpile).toBe('function');

    const transpile = mod.transpile as (markdown: string) => string;
    const fixture = `---
name: "Fixture Editorial"
---
:root {
  --color-primary: #F6F7F5;
  --color-secondary-bg: #ECEFF2;
  --color-surface: #FBFCFB;
  --color-text-primary: #111318;
  --color-text-secondary: #525866;
  --color-text-muted: #646A78;
  --color-accent: #2446C8;
  --color-secondary: #BCC2CC;
  --border-subtle: rgba(17, 19, 24, 0.13);
  --border-accent: rgba(36, 70, 200, 0.35);
}
<!-- bsz:typography {"pairing":"editorial","ratio":1.333,"tracking":-0.03} -->
`;

    const css = transpile(fixture);
    expect(css).toContain('--font-display:');
    expect(css).toContain('var(--ff-fraunces)');
    expect(css).toContain('--font-body:');
    expect(css).toContain('var(--ff-source-sans)');
    expect(css).toContain('--font-mono:');
    expect(css).toContain('--tracking-display: -0.03em;');
    for (const step of ['--step--1:', '--step-0:', '--step-1:', '--step-2:', '--step-3:', '--step-4:', '--step-5:']) {
      expect(css, step).toContain(step);
    }
  });

  it('FR-006: src/app/globals.css uses @theme inline mapping v2 colour and font tokens', () => {
    const css = fs.readFileSync(path.join(repoRoot, 'src', 'app', 'globals.css'), 'utf8');
    const themeInlineBlock = css.match(/@theme\s+inline\s*\{([\s\S]*?)\}/)?.[1] ?? '';
    expect(themeInlineBlock).toBeTruthy();
    expect(themeInlineBlock).toMatch(/--color-bg:\s*var\(--bg\)/);
    expect(themeInlineBlock).toMatch(/--color-ink:\s*var\(--ink\)/);
    expect(themeInlineBlock).toMatch(/--color-accent:\s*var\(--accent\)/);
    expect(themeInlineBlock).toMatch(/--font-display:\s*var\(--font-display\)/);
    expect(themeInlineBlock).toMatch(/--font-body:\s*var\(--font-body\)/);
  });

  it('Signal Paper markdown files name Bricolage Grotesque, Public Sans, and JetBrains Mono with no Playfair or Inter', () => {
    for (const rel of ['config/themes/signal-paper.md', 'currentdesigntheme.md']) {
      const md = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      const yaml = md.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/)?.[1] ?? '';
      expect(yaml, `${rel} Bricolage Grotesque`).toContain('Bricolage Grotesque');
      expect(yaml, `${rel} Public Sans`).toContain('Public Sans');
      expect(yaml, `${rel} JetBrains Mono`).toContain('JetBrains Mono');
      expect(md, `${rel} no Playfair`).not.toMatch(/Playfair/i);
      expect(md, `${rel} no Inter`).not.toMatch(/\bInter\b/);
    }
  });
});
