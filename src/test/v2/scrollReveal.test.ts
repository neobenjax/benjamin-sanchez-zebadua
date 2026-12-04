import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { toV2Vars } from '@/lib/tokens';
import { DEFAULT_FINTECH_MIDNIGHT } from '@/context/ThemeContext';

const css = fs.readFileSync(path.join(process.cwd(), 'src/app/v2.css'), 'utf8');

/** Return the CSS with every @supports / @media block removed (what a browser without those features applies). */
function baseRules(src: string): string {
  let out = '';
  let depth = 0;
  let skipDepth = -1;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '@' && depth === 0 && /^@(supports|media)/.test(src.slice(i, i + 10))) skipDepth = 0;
    if (ch === '{') { depth++; }
    if (ch === '}') { depth--; if (skipDepth === 0 && depth === 0) { skipDepth = -1; continue; } }
    if (skipDepth === -1) out += ch;
  }
  return out;
}

describe('scroll-driven reveals degrade safely', () => {
  it('no-JS / no scroll-timeline: reveal targets are never hidden by base CSS', () => {
    const base = baseRules(css);
    const revealRules = base.match(/\.v2-reveal[^{]*\{[^}]*\}/g) ?? [];
    for (const r of revealRules) {
      expect(r).not.toMatch(/opacity:\s*0/);
      expect(r).not.toMatch(/visibility:\s*hidden/);
    }
  });

  it('reveals only run inside @supports (animation-timeline: view()) and motion-allowed media', () => {
    expect(css).toMatch(/@supports \(animation-timeline: view\(\)\)/);
    const block = css.slice(css.indexOf('@supports (animation-timeline: view())'));
    expect(block).toMatch(/prefers-reduced-motion: no-preference/);
    expect(block).toMatch(/animation-timeline: view\(\)/);
  });

  it('pixel-gate mode turns every animation off', () => {
    expect(css).toMatch(/html\[data-pg="1"\] \*[^{]*\{[^}]*animation: none/);
  });

  it('illustrations follow Feeling Lucky: --art-hue tracks the accent hue', () => {
    const paper = { ...DEFAULT_FINTECH_MIDNIGHT.tokens, primary_bg: '#F6F7F5', text_primary: '#111318' };
    const cobalt = toV2Vars({ ...paper, accent: '#2446C8' });
    const green = toV2Vars({ ...paper, accent: '#10B981' });
    expect(Math.abs(parseFloat(cobalt['--art-hue']))).toBeLessThan(3);
    expect(Math.abs(parseFloat(green['--art-hue']))).toBeGreaterThan(60);
    expect(css).toMatch(/hue-rotate\(calc\(var\(--art-hue/);
  });

  it('achromatic accents desaturate the art instead of rotating it to a random hue', () => {
    const grey = toV2Vars({ ...DEFAULT_FINTECH_MIDNIGHT.tokens, primary_bg: '#F6F7F5', text_primary: '#111318', accent: '#555555' });
    expect(grey['--art-sat']).toBe('0');
    expect(grey['--art-hue']).toBe('0deg');
  });

  it('small accent text uses a contrast-clamped token', () => {
    const v = toV2Vars({ ...DEFAULT_FINTECH_MIDNIGHT.tokens, primary_bg: '#F6F7F5', surface_card: '#FBFCFB', text_primary: '#111318', accent: '#7FD1FF' });
    expect(v['--accent-text-hex']).not.toBe('#7FD1FF');
    expect(css).toMatch(/\.v2-hud-tag \{[^}]*color: var\(--accent-text/);
  });

  it('illustrations stay visible on dark palettes: inverted and screen-blended', () => {
    const light = toV2Vars({ ...DEFAULT_FINTECH_MIDNIGHT.tokens, primary_bg: '#F6F7F5', text_primary: '#111318' });
    const dark = toV2Vars({ ...DEFAULT_FINTECH_MIDNIGHT.tokens, primary_bg: '#0B1020', text_primary: '#F5F7FA' });
    expect(light['--art-invert']).toBe('0');
    expect(light['--art-blend']).toBe('multiply');
    expect(dark['--art-invert']).toBe('1');
    expect(dark['--art-blend']).toBe('screen');
    expect(css).toMatch(/mix-blend-mode: var\(--art-blend/);
  });
});
