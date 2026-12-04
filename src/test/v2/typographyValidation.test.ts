import { describe, it, expect } from 'vitest';
import { resolveTypography, PRESET_TYPOGRAPHY } from '@/lib/tokens';
import { readTypographyComment } from '@/lib/designSystemMd';

describe('Typography input validation (PR A review #6)', () => {
  const presetId = 'claude-design-system';
  const presetDefault = PRESET_TYPOGRAPHY[presetId];

  it('resolveTypography falls back when localStorage-shaped input has invalid ratio, tracking, or pairing', () => {
    const badRatio = resolveTypography(presetId, {
      pairing: 'signal',
      ratio: 2.5,
      tracking: -0.02,
    });
    expect(badRatio.ratio).toBe(presetDefault.ratio);

    const nanRatio = resolveTypography(presetId, {
      pairing: 'signal',
      ratio: Number.NaN,
      tracking: -0.02,
    });
    expect(nanRatio.ratio).toBe(presetDefault.ratio);

    const lowTracking = resolveTypography(presetId, {
      pairing: 'signal',
      ratio: 1.25,
      tracking: -0.2,
    });
    expect(lowTracking.tracking).toBe(presetDefault.tracking);

    const highTracking = resolveTypography(presetId, {
      pairing: 'signal',
      ratio: 1.25,
      tracking: 0.2,
    });
    expect(highTracking.tracking).toBe(presetDefault.tracking);

    const nonFiniteTracking = resolveTypography(presetId, {
      pairing: 'signal',
      ratio: 1.25,
      tracking: Number.POSITIVE_INFINITY,
    });
    expect(nonFiniteTracking.tracking).toBe(presetDefault.tracking);

    const unknownPairing = resolveTypography(presetId, {
      pairing: 'comic-sans',
      ratio: 1.25,
      tracking: -0.02,
    });
    expect(unknownPairing.pairing).toBe(presetDefault.pairing);
  });

  it('readTypographyComment rejects design.md markers with invalid pairing, ratio, or out-of-range tracking', () => {
    const badRatioMd = '<!-- bsz:typography {"pairing":"editorial","ratio":9.9,"tracking":-0.02} -->';
    expect(readTypographyComment(badRatioMd)).toBeUndefined();

    const badTrackingMd = '<!-- bsz:typography {"pairing":"editorial","ratio":1.25,"tracking":0.5} -->';
    expect(readTypographyComment(badTrackingMd)).toBeUndefined();

    const badLowTrackingMd = '<!-- bsz:typography {"pairing":"editorial","ratio":1.25,"tracking":-0.5} -->';
    expect(readTypographyComment(badLowTrackingMd)).toBeUndefined();

    const unknownPairingMd = '<!-- bsz:typography {"pairing":"unknown-font","ratio":1.25,"tracking":-0.02} -->';
    expect(readTypographyComment(unknownPairingMd)).toBeUndefined();

    // Valid marker still parses
    const validMd = '<!-- bsz:typography {"pairing":"editorial","ratio":1.333,"tracking":-0.03} -->';
    expect(readTypographyComment(validMd)).toEqual({
      pairing: 'editorial',
      ratio: 1.333,
      tracking: -0.03,
    });
  });
});
