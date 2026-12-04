import { describe, it, expect } from 'vitest';
import { isVercel } from '@/lib/runtimeEnv';

// @vercel/analytics loads /_vercel/insights/script.js, which only exists on Vercel.
// Anywhere else (local, CI, the pixel gate) it is a 404 console error.
describe('isVercel', () => {
  it('is true when Vercel sets VERCEL=1', () => {
    expect(isVercel({ VERCEL: '1' })).toBe(true);
  });
  it('is false for local and CI builds', () => {
    expect(isVercel({})).toBe(false);
    expect(isVercel({ CI: 'true' })).toBe(false);
    expect(isVercel({ VERCEL: '' })).toBe(false);
    expect(isVercel({ VERCEL: '0' })).toBe(false);
  });
});
