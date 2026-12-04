import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  hexToOklch,
  toV2Vars,
  typeScale,
  typographyVars,
  FONT_PAIRINGS,
  DEFAULT_TYPOGRAPHY,
  PRESET_TYPOGRAPHY,
  resolveTypography,
  LEGACY_ALIAS,
} from '@/lib/tokens';
import { calculateContrast } from '@/lib/colorEngine';
import { importDesignSystemFromMarkdown } from '@/lib/designSystemMd';
import { DEFAULT_FINTECH_MIDNIGHT } from '@/context/ThemeContext';

const themesDir = path.join(process.cwd(), 'config', 'themes');
const presets = fs
  .readdirSync(themesDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({
    ...importDesignSystemFromMarkdown(fs.readFileSync(path.join(themesDir, f), 'utf8')),
    id: f.replace(/\.md$/, '').replace(/-\d{10,}$/, ''),
  }));

const hexOf = (v: Record<string, string>, k: string) => v[`${k}-hex`];

describe('tokens v2 (SIDE-41 / us-005)', () => {
  it('converts sRGB hex to OKLCH', () => {
    expect(hexToOklch('#ffffff')).toBe('oklch(1 0 0)');
    expect(hexToOklch('#000000')).toBe('oklch(0 0 0)');
    const blue = hexToOklch('#0000ff');
    expect(blue).toMatch(/^oklch\(0\.45\d* 0\.31\d* 264\.\d+\)$/);
  });

  it('us-005-ac2: a legacy 10-key preset yields every v2 colour token', () => {
    const vars = toV2Vars(DEFAULT_FINTECH_MIDNIGHT.tokens);
    for (const k of ['--bg', '--surface', '--surface-2', '--ink', '--ink-muted', '--ink-subtle', '--accent', '--accent-ink', '--focus', '--border', '--border-strong', '--fx-1', '--fx-2']) {
      expect(vars[k], k).toBeTruthy();
    }
    expect(vars['--bg']).toMatch(/^oklch\(/);
    // legacy aliases still emitted so v1 components keep working
    for (const legacy of Object.values(LEGACY_ALIAS)) expect(vars[legacy], legacy).toBeTruthy();
  });

  it('us-005-ac3: the 9 presets are remapped with AA text contrast and a typography pairing', () => {
    const base = presets.map((p) => p.id);
    expect(base).toEqual(expect.arrayContaining(['apple-design-system', 'claude-design-system', 'fintech-midnight', 'formal-brown-theme', 'green-white-theme', 'lemon', 'mind-bubble-theme', 'neon-purple', 'nike-design-system']));
    for (const p of presets) {
      const v = toV2Vars(p.tokens);
      expect(calculateContrast(hexOf(v, '--ink'), hexOf(v, '--bg'))!, `${p.id} ink/bg`).toBeGreaterThanOrEqual(4.5);
      expect(calculateContrast(hexOf(v, '--ink'), hexOf(v, '--surface'))!, `${p.id} ink/surface`).toBeGreaterThanOrEqual(4.5);
      expect(calculateContrast(hexOf(v, '--ink-muted'), hexOf(v, '--bg'))!, `${p.id} muted/bg`).toBeGreaterThanOrEqual(4.5);
      expect(calculateContrast(hexOf(v, '--accent-ink'), hexOf(v, '--accent'))!, `${p.id} accent-ink`).toBeGreaterThanOrEqual(4.5);
      const t = resolveTypography(p.id);
      expect(FONT_PAIRINGS.map((f) => f.id), p.id).toContain(t.pairing);
      expect(PRESET_TYPOGRAPHY[p.id] ?? null, `${p.id} mapped`).not.toBeNull();
    }
  });

  it('us-005-ac1: emits fluid type scale and font variables', () => {
    const scale = typeScale(1.25);
    expect(Object.keys(scale)).toEqual(['--step--1', '--step-0', '--step-1', '--step-2', '--step-3', '--step-4', '--step-5']);
    for (const v of Object.values(scale)) expect(v).toMatch(/^clamp\(/);
    const t = typographyVars(DEFAULT_TYPOGRAPHY);
    expect(t['--font-display']).toContain('var(--ff-');
    expect(t['--font-body']).toContain('var(--ff-');
    expect(t['--font-mono']).toContain('var(--ff-');
    expect(t['--tracking-display']).toMatch(/em$/);
  });

  it('keeps pairings small: at most 2 families plus a mono, ids unique', () => {
    const ids = FONT_PAIRINGS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of FONT_PAIRINGS) {
      expect(new Set([p.display, p.body]).size).toBeLessThanOrEqual(2);
      expect(p.mono).toBeTruthy();
    }
  });
});
