/**
 * Feeling Lucky v2 (SIDE-43): swap palette AND font pairing, with a wipe.
 * The wipe is a View Transition styled in globals.css ([data-transition="wipe"]).
 */
import type { ThemePreset } from '@/context/ThemeContext';
import { FONT_PAIRINGS } from './tokens';

/** Turn a preset name or slug (e.g. "apple-design-system", "lemon-1786256626478") into a human label. */
export function formatThemeName(nameOrId: string): string {
  const cleaned = nameOrId
    .replace(/\s*\(default\)\s*$/i, '')
    .replace(/-\d{10,}$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!cleaned) return nameOrId;
  return cleaned
    .split(/\s+/)
    .map((word) => (/[A-Z]/.test(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

export function formatPairingLabel(pairingId: string): string {
  const found = FONT_PAIRINGS.find((p) => p.id === pairingId);
  if (found) return found.label.split(' ')[0];
  return pairingId.charAt(0).toUpperCase() + pairingId.slice(1);
}

export function formatThemeAnnouncement(nameOrId: string, pairingId: string): string {
  return `Theme: ${formatThemeName(nameOrId)}, ${formatPairingLabel(pairingId)} fonts`;
}

export function pickLucky(
  presets: ThemePreset[],
  activePresetId: string,
  activePairing: string,
  rnd: () => number = Math.random,
): { preset: ThemePreset; pairing: string } {
  const pool = presets.filter((p) => p.id !== activePresetId);
  const preset = (pool.length ? pool : presets)[Math.floor(rnd() * (pool.length || presets.length))];
  const pairings = FONT_PAIRINGS.filter((p) => p.id !== activePairing);
  const pairing = pairings[Math.floor(rnd() * pairings.length)].id;
  return { preset, pairing };
}

interface WipeDoc {
  startViewTransition?: (cb: () => void) => { finished: Promise<unknown> };
  documentElement: { dataset: Record<string, string | undefined> };
}

export async function runWithWipe(
  apply: () => void,
  opts: { doc?: WipeDoc; reducedMotion?: boolean } = {},
): Promise<void> {
  const doc = opts.doc ?? (typeof document !== 'undefined' ? (document as unknown as WipeDoc) : undefined);
  const reduced =
    opts.reducedMotion ??
    (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (!doc || reduced || typeof doc.startViewTransition !== 'function') {
    apply();
    return;
  }
  doc.documentElement.dataset.transition = 'wipe';
  try {
    const vt = doc.startViewTransition(() => apply());
    await vt.finished.catch(() => undefined);
  } finally {
    delete doc.documentElement.dataset.transition;
  }
}
