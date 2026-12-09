/**
 * Design tokens v2 (SIDE-41, spec 002).
 *
 * One semantic layer (OKLCH colour + typography + motion) derived from the
 * 10 legacy keys, so every v1 preset and design.md still imports unchanged.
 * Pure functions only: ThemeContext applies the result to the DOM.
 */
import type { ThemeTokens } from '@/context/ThemeContext';
import { calculateContrast, ensureWCAGContrast, hexToRgb } from './colorEngine';

/** Server-safe default Signal Paper palette tokens (shared with ThemeContext and OG renderer). */
export const SIGNAL_PAPER_TOKENS: ThemeTokens = {
  primary_bg: '#F6F7F5',
  secondary_bg: '#ECEFF2',
  surface_card: '#FBFCFB',
  text_primary: '#111318',
  text_secondary: '#525866',
  text_muted: '#646A78',
  accent: '#2446C8',
  slate_steel: '#BCC2CC',
  border_subtle: 'rgba(17, 19, 24, 0.13)',
  border_accent: 'rgba(36, 70, 200, 0.35)',
};

/* ------------------------------------------------------------------ colour */

const round = (n: number, d: number) => Number(n.toFixed(d));

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export interface Oklch { l: number; c: number; h: number }

export function hexToOklchParts(hex: string): Oklch | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(A * A + B * B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: C < 0.0005 ? 0 : H };
}

export function formatOklch({ l, c, h }: Oklch): string {
  return `oklch(${round(l, 3)} ${round(c, 3)} ${round(c < 0.0005 ? 0 : h, 2)})`;
}

/** sRGB hex to a CSS oklch() string. Non-hex input (rgba, keywords) is returned as is. */
export function hexToOklch(hex: string): string {
  const parts = hexToOklchParts(hex);
  return parts ? formatOklch(parts) : hex;
}

/** HSL hue of the cobalt used in the illustrations (#2446C8). */
export const ART_HUE = 228;

/** HSL hue (0..360) of a #rrggbb colour, null for greys or bad input. */
export function hslHue(hex: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d === 0) return null;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

/** Legacy key to the v1 CSS variable it has always written. */
export const LEGACY_ALIAS: Record<keyof ThemeTokens, string> = {
  primary_bg: '--color-primary',
  secondary_bg: '--color-secondary-bg',
  surface_card: '--color-surface',
  text_primary: '--color-text-primary',
  text_secondary: '--color-text-secondary',
  text_muted: '--color-text-muted',
  accent: '--color-accent',
  slate_steel: '--color-secondary',
  border_subtle: '--border-subtle',
  border_accent: '--border-accent',
};

function clampBoth(fg: string, a: string, b: string, ratio: number): string {
  let out = ensureWCAGContrast(fg, a, ratio);
  if ((calculateContrast(out, b) ?? 21) < ratio) out = ensureWCAGContrast(out, b, ratio);
  if ((calculateContrast(out, a) ?? 21) < ratio) out = ensureWCAGContrast(out, a, ratio);
  return out;
}

function bestInk(bg: string): string {
  const w = calculateContrast('#FFFFFF', bg) ?? 0;
  const k = calculateContrast('#111111', bg) ?? 0;
  return w >= k ? '#FFFFFF' : '#111111';
}

function shiftHue(hex: string, deg: number): string {
  const p = hexToOklchParts(hex);
  if (!p) return hex;
  return formatOklch({ l: p.l, c: Math.max(p.c, 0.06), h: (p.h + deg + 360) % 360 });
}

/**
 * Map the 10 legacy keys to the v2 semantic tokens.
 * Text tokens are clamped to WCAG AA against both bg and surface.
 * Returns CSS custom properties: v2 tokens (OKLCH), `<token>-hex` fallbacks,
 * and the legacy v1 variables (unchanged values) so v1 components keep working.
 */
export function toV2Vars(t: ThemeTokens): Record<string, string> {
  const bg = t.primary_bg;
  const surface = t.surface_card;
  const hex: Record<string, string> = {
    '--bg': bg,
    '--surface': surface,
    '--surface-2': t.secondary_bg,
    '--ink': clampBoth(t.text_primary, bg, surface, 4.5),
    '--ink-muted': clampBoth(t.text_secondary, bg, surface, 4.5),
    '--ink-subtle': clampBoth(t.text_muted, bg, surface, 4.5),
    '--accent': t.accent,
    '--accent-text': clampBoth(t.accent, bg, surface, 4.5),
    '--accent-ink': bestInk(t.accent),
    '--focus': ensureWCAGContrast(t.accent, bg, 3),
    '--border-strong': t.slate_steel,
  };
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(hex)) {
    vars[k] = hexToOklch(v);
    vars[`${k}-hex`] = v;
  }
  vars['--border'] = t.border_subtle;
  vars['--fx-1'] = shiftHue(t.accent, 40);
  vars['--fx-2'] = shiftHue(t.accent, -60);
  // Illustrations are drawn with a cobalt accent (OKLCH hue ~264). Rotating them by the
  // difference to the current accent makes the art follow Feeling Lucky / the personalizer.
  // hue-rotate() works on sRGB, so the delta uses the HSL hue, not the OKLCH hue.
  const achromatic = (hexToOklchParts(t.accent)?.c ?? 0) < 0.03;
  const accentHue = hslHue(t.accent) ?? ART_HUE;
  const delta = achromatic ? 0 : ((accentHue - ART_HUE + 540) % 360) - 180;
  vars['--art-sat'] = achromatic ? '0' : '1';
  // On dark palettes the line art is inverted and screen-blended so it stays visible.
  // The extra 180deg undoes the hue flip that invert() causes on the accent strokes.
  const dark = (hexToOklchParts(t.primary_bg)?.l ?? 1) < 0.5;
  vars['--art-hue'] = `${round(dark && !achromatic ? delta + 180 : delta, 1)}deg`;
  vars['--art-invert'] = dark ? '1' : '0';
  vars['--art-blend'] = dark ? 'screen' : 'multiply';
  for (const key of Object.keys(LEGACY_ALIAS) as (keyof ThemeTokens)[]) {
    vars[LEGACY_ALIAS[key]] = t[key];
  }
  return vars;
}

/* -------------------------------------------------------------- typography */

export interface FontPairing {
  id: string;
  label: string;
  /** keys of the self-hosted families declared in src/app/fonts.ts (CSS var --ff-<key>) */
  display: string;
  body: string;
  mono: string;
  displayWeight: number;
}

/** Vetted, self-hosted pairings (FR-008). At most 2 families + a mono each. */
export const FONT_PAIRINGS: FontPairing[] = [
  { id: 'signal', label: 'Signal (Bricolage Grotesque + Public Sans)', display: 'bricolage', body: 'public-sans', mono: 'jetbrains', displayWeight: 700 },
  { id: 'editorial', label: 'Editorial (Fraunces + Source Sans 3)', display: 'fraunces', body: 'source-sans', mono: 'jetbrains', displayWeight: 600 },
  { id: 'technical', label: 'Technical (IBM Plex Sans + IBM Plex Mono)', display: 'plex-sans', body: 'plex-sans', mono: 'plex-mono', displayWeight: 600 },
  { id: 'humanist', label: 'Humanist (Instrument Serif + Figtree)', display: 'instrument-serif', body: 'figtree', mono: 'jetbrains', displayWeight: 400 },
];

const FALLBACK: Record<string, string> = {
  bricolage: 'ui-sans-serif, system-ui, sans-serif',
  'public-sans': 'ui-sans-serif, system-ui, sans-serif',
  fraunces: 'ui-serif, Georgia, serif',
  'source-sans': 'ui-sans-serif, system-ui, sans-serif',
  'plex-sans': 'ui-sans-serif, system-ui, sans-serif',
  'plex-mono': 'ui-monospace, SFMono-Regular, monospace',
  'instrument-serif': 'ui-serif, Georgia, serif',
  figtree: 'ui-sans-serif, system-ui, sans-serif',
  jetbrains: 'ui-monospace, SFMono-Regular, monospace',
};

export interface ThemeTypography {
  pairing: string;
  /** modular scale ratio, e.g. 1.2 / 1.25 / 1.333 */
  ratio: number;
  /** display letter-spacing in em, e.g. -0.02 */
  tracking: number;
}

export const DEFAULT_TYPOGRAPHY: ThemeTypography = { pairing: 'signal', ratio: 1.25, tracking: -0.025 };

export const SCALE_RATIOS = [
  { value: 1.2, label: 'Minor third (1.2)' },
  { value: 1.25, label: 'Major third (1.25)' },
  { value: 1.333, label: 'Perfect fourth (1.333)' },
];

/** The 9 legacy presets (file stem without timestamp) and the v2 default, remapped to a pairing. */
export const PRESET_TYPOGRAPHY: Record<string, ThemeTypography> = {
  'signal-paper': DEFAULT_TYPOGRAPHY,
  'apple-design-system': { pairing: 'technical', ratio: 1.25, tracking: -0.02 },
  'claude-design-system': { pairing: 'editorial', ratio: 1.25, tracking: -0.01 },
  'fintech-midnight': { pairing: 'technical', ratio: 1.2, tracking: -0.015 },
  'formal-brown-theme': { pairing: 'editorial', ratio: 1.333, tracking: -0.02 },
  'green-white-theme': { pairing: 'humanist', ratio: 1.25, tracking: 0 },
  lemon: { pairing: 'signal', ratio: 1.333, tracking: -0.03 },
  'mind-bubble-theme': { pairing: 'humanist', ratio: 1.25, tracking: -0.01 },
  'neon-purple': { pairing: 'signal', ratio: 1.25, tracking: -0.03 },
  'nike-design-system': { pairing: 'signal', ratio: 1.333, tracking: -0.04 },
};

export function presetBaseId(id: string): string {
  return id.replace(/-\d{10,}$/, '').replace(/-default$/, '');
}

export const TRACKING_MIN = -0.05;
export const TRACKING_MAX = 0.02;

export function isValidPairing(pairing: unknown): pairing is string {
  return typeof pairing === 'string' && FONT_PAIRINGS.some((p) => p.id === pairing);
}

export function isValidScaleRatio(ratio: unknown): ratio is number {
  return typeof ratio === 'number' && Number.isFinite(ratio) && SCALE_RATIOS.some((r) => r.value === ratio);
}

export function isValidTracking(tracking: unknown): tracking is number {
  return typeof tracking === 'number' && Number.isFinite(tracking) && tracking >= TRACKING_MIN && tracking <= TRACKING_MAX;
}

export function resolveTypography(presetId: string, override?: Partial<ThemeTypography> | null): ThemeTypography {
  const fallback = PRESET_TYPOGRAPHY[presetBaseId(presetId)] ?? DEFAULT_TYPOGRAPHY;
  if (!override) return fallback;
  return {
    pairing: isValidPairing(override.pairing) ? override.pairing : fallback.pairing,
    ratio: isValidScaleRatio(override.ratio) ? override.ratio : fallback.ratio,
    tracking: isValidTracking(override.tracking) ? override.tracking : fallback.tracking,
  };
}

const STEPS = [-1, 0, 1, 2, 3, 4, 5] as const;

/** Fluid type scale (Utopia style) from 360px to 1280px viewports. */
export function typeScale(ratio: number): Record<string, string> {
  const minVw = 360, maxVw = 1280;
  const minBase = 16, maxBase = 18;
  const minRatio = Math.max(1.125, ratio - 0.07);
  const out: Record<string, string> = {};
  for (const s of STEPS) {
    const min = minBase * minRatio ** s;
    const max = maxBase * ratio ** s;
    const slope = (max - min) / (maxVw - minVw);
    const intercept = min - slope * minVw;
    out[`--step-${s}`] = `clamp(${round(min / 16, 4)}rem, ${round(intercept / 16, 4)}rem + ${round(slope * 100, 4)}vw, ${round(max / 16, 4)}rem)`;
  }
  return out;
}

export function typographyVars(t: ThemeTypography): Record<string, string> {
  const p = FONT_PAIRINGS.find((f) => f.id === t.pairing) ?? FONT_PAIRINGS[0];
  const fam = (k: string) => `var(--ff-${k}), ${FALLBACK[k]}`;
  return {
    '--font-display': fam(p.display),
    '--font-body': fam(p.body),
    '--font-mono': fam(p.mono),
    '--weight-display': String(p.displayWeight),
    '--tracking-display': `${t.tracking}em`,
    '--leading-body': '1.55',
    '--measure': '68ch',
    ...typeScale(t.ratio),
  };
}

export function applyVars(root: HTMLElement, vars: Record<string, string>): void {
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
}
