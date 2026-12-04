import { describe, it, expect, vi } from 'vitest';
import { pickLucky, runWithWipe } from '@/lib/feelingLucky';
import { FONT_PAIRINGS } from '@/lib/tokens';

const presets = ['a', 'b', 'c'].map((id) => ({ id, name: id, tokens: {} as never }));

describe('Feeling Lucky v2 (SIDE-43)', () => {
  it('picks a different palette and a different font pairing', () => {
    for (let i = 0; i < 20; i++) {
      const r = pickLucky(presets, 'a', FONT_PAIRINGS[0].id, Math.random);
      expect(r.preset.id).not.toBe('a');
      expect(r.pairing).not.toBe(FONT_PAIRINGS[0].id);
    }
  });

  it('wraps the change in a view transition with the wipe class when motion is allowed', async () => {
    const apply = vi.fn();
    const startViewTransition = vi.fn((cb: () => void) => { cb(); return { finished: Promise.resolve() }; });
    const doc = { startViewTransition, documentElement: { dataset: {} as Record<string, string> } };
    await runWithWipe(apply, { doc: doc as never, reducedMotion: false });
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    expect(doc.documentElement.dataset.transition).toBeUndefined();
  });

  it('applies instantly with no transition when reduced motion is on', async () => {
    const apply = vi.fn();
    const startViewTransition = vi.fn();
    await runWithWipe(apply, { doc: { startViewTransition, documentElement: { dataset: {} } } as never, reducedMotion: true });
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(apply).toHaveBeenCalledOnce();
  });
});
