/**
 * Feeling Lucky v2 (SIDE-43): swap palette AND font pairing, with a wipe.
 * The wipe is a View Transition styled in globals.css ([data-transition="wipe"]).
 */
import type { ThemePreset } from '@/context/ThemeContext';
import { FONT_PAIRINGS } from './tokens';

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
