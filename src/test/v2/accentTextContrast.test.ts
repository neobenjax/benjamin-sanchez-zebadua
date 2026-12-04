import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import preInstalledManifest from '@/app/pre-installed-themes/manifest.json';
import { DEFAULT_SIGNAL_PAPER, type ThemePreset, type ThemeTokens } from '@/context/ThemeContext';
import { toV2Vars } from '@/lib/tokens';
import { calculateContrast } from '@/lib/colorEngine';

const ALL_LUCKY_THEMES: ThemePreset[] = Array.from(
  new Map(
    [
      DEFAULT_SIGNAL_PAPER,
      ...(preInstalledManifest as Array<{ id: string; name: string; tokens: ThemeTokens; primarySeed?: string }>),
    ].map((t) => [t.id, t]),
  ).values(),
);

const v2Css = fs.readFileSync(path.join(process.cwd(), 'src/app/v2.css'), 'utf8');

describe('accent text contrast across all Feeling Lucky themes', () => {
  it('reaches at least 4.5:1 for --accent-text against both --bg and --surface for all 10 themes', () => {
    expect(ALL_LUCKY_THEMES.length).toBeGreaterThanOrEqual(10);
    for (const theme of ALL_LUCKY_THEMES) {
      const vars = toV2Vars(theme.tokens);
      const accentText = vars['--accent-text-hex'];
      const bg = vars['--bg-hex'];
      const surface = vars['--surface-hex'];

      const vsBg = calculateContrast(accentText, bg) ?? 0;
      const vsSurface = calculateContrast(accentText, surface) ?? 0;

      expect(vsBg, `${theme.id}: --accent-text (${accentText}) vs --bg (${bg})`).toBeGreaterThanOrEqual(4.5);
      expect(vsSurface, `${theme.id}: --accent-text (${accentText}) vs --surface (${surface})`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('v2.css --accent-text contract', () => {
  it('defines --accent-text in :root with a default value', () => {
    const rootMatch = /:root\s*\{([^}]*)\}/.exec(v2Css);
    expect(rootMatch).not.toBeNull();
    expect(rootMatch![1]).toMatch(/--accent-text\s*:/);
  });

  it('uses var(--accent-text) on small-text accent rules and reserves color: var(--accent) for the large headline', () => {
    const requiredAccentTextSelectors = [
      '.v2-status[data-shipped="true"]',
      '.v2-post .v2-link',
      '.v2-footer a:hover',
      '.v2-lucky:hover',
    ];

    for (const selector of requiredAccentTextSelectors) {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const ruleMatch = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(v2Css);
      expect(ruleMatch, `expected rule for ${selector}`).not.toBeNull();
      expect(ruleMatch![1], `${selector} should use color: var(--accent-text)`).toMatch(
        /(?:^|[;\s])color\s*:\s*var\(--accent-text\)/,
      );
    }

    // Check every CSS rule in v2.css: only the large headline (.v2-h1-b) may use `color: var(--accent)`
    const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;
    const offenders: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = ruleRe.exec(v2Css)) !== null) {
      const selector = match[1].trim();
      const body = match[2];
      if (/(?:^|[;\s])color\s*:\s*var\(--accent\)/.test(body)) {
        if (selector !== '.v2-h1-b') {
          offenders.push(selector);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('pins .v2-project-meta to grid-column 3 at min-width: 64rem without changing mobile single-column layout', () => {
    const desktopBlock = /@media\s*\(min-width:\s*64rem\)\s*\{[^}]*\.v2-project\s*\{[^}]*\}[^}]*\}/.exec(v2Css);
    expect(desktopBlock).not.toBeNull();
    expect(desktopBlock![0]).toMatch(/\.v2-project-meta\s*\{[^}]*grid-column\s*:\s*3/);
  });

  it('uses a neutral --bg/--ink mix (not --accent) for .v2-boot-prompt so contrast holds on every theme', () => {
    const promptRule = /\.v2-boot-prompt\s*\{([^}]*)\}/.exec(v2Css);
    expect(promptRule).not.toBeNull();
    expect(promptRule![1]).not.toMatch(/--accent/);
    expect(promptRule![1]).toMatch(/color-mix\([^)]*var\(--bg\)[^)]*var\(--ink\)/);
  });
});
