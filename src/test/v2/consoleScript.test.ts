import { describe, it, expect } from 'vitest';
import { typedAt } from '@/lib/consoleScript';
import { BOOT_LINES, BEAT_MS } from '@/components/v2/BootSequence';

const SAMPLE_LINES = [
  { text: 'git status' },
  { text: 'all checks pass' },
];

describe('consoleScript typing reducer (T503)', () => {
  it('reveals characters progressively per tick across lines', () => {
    const t0 = typedAt(SAMPLE_LINES, 0, { reducedMotion: false });
    expect(t0.lines).toEqual([]);
    expect(t0.done).toBe(false);

    const t3 = typedAt(SAMPLE_LINES, 3, { reducedMotion: false });
    expect(t3.lines).toEqual(['git']);
    expect(t3.done).toBe(false);

    const t10 = typedAt(SAMPLE_LINES, 10, { reducedMotion: false });
    expect(t10.lines).toEqual(['git status']);
    expect(t10.done).toBe(false);

    const t13 = typedAt(SAMPLE_LINES, 13, { reducedMotion: false });
    expect(t13.lines).toEqual(['git status', 'all']);
    expect(t13.done).toBe(false);
  });

  it('returns the full transcript at tick 0 when reducedMotion is enabled', () => {
    const state = typedAt(SAMPLE_LINES, 0, { reducedMotion: true });
    expect(state.lines).toEqual(['git status', 'all checks pass']);
    expect(state.done).toBe(true);
  });

  it('stops at the full transcript after the last character and never loops or resets', () => {
    const totalChars = SAMPLE_LINES.reduce((sum, l) => sum + l.text.length, 0);
    const atEnd = typedAt(SAMPLE_LINES, totalChars, { reducedMotion: false });
    expect(atEnd.lines).toEqual(['git status', 'all checks pass']);
    expect(atEnd.done).toBe(true);

    const pastEnd = typedAt(SAMPLE_LINES, totalChars + 100, { reducedMotion: false });
    expect(pastEnd.lines).toEqual(['git status', 'all checks pass']);
    expect(pastEnd.done).toBe(true);
  });

  it('Story Mode boot script totals 2500 ms across 7 lines on a 125 ms beat (D-030)', () => {
    expect(BOOT_LINES).toHaveLength(7);
    expect(BEAT_MS).toBe(125);
    const totalBeats = BOOT_LINES.reduce((sum, l) => sum + l.beats, 0);
    expect(totalBeats * BEAT_MS).toBe(2500);
  });
});
