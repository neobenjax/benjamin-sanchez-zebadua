import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockCheckBotId = vi.fn();

vi.mock('botid/server', () => ({
  checkBotId: (...args: unknown[]) => mockCheckBotId(...args),
}));

import { isCvRequestAllowed, isGuardBypassAllowed } from '@/lib/cvGuard';

describe('isGuardBypassAllowed', () => {
  it('returns true only when CV_GUARD_BYPASS=1 and all Vercel env vars are unset or empty', () => {
    expect(isGuardBypassAllowed({ CV_GUARD_BYPASS: '1' })).toBe(true);
    expect(
      isGuardBypassAllowed({
        CV_GUARD_BYPASS: '1',
        VERCEL: '',
        VERCEL_ENV: '',
        VERCEL_URL: '',
      })
    ).toBe(true);
  });

  it('refuses bypass if VERCEL, VERCEL_ENV, or VERCEL_URL is set, even with the flag', () => {
    expect(isGuardBypassAllowed({ CV_GUARD_BYPASS: '1', VERCEL: '1' })).toBe(false);
    expect(isGuardBypassAllowed({ CV_GUARD_BYPASS: '1', VERCEL_ENV: 'preview' })).toBe(false);
    expect(isGuardBypassAllowed({ CV_GUARD_BYPASS: '1', VERCEL_URL: 'example.vercel.app' })).toBe(false);
  });

  it('refuses bypass if CV_GUARD_BYPASS is anything other than "1"', () => {
    expect(isGuardBypassAllowed({})).toBe(false);
    expect(isGuardBypassAllowed({ CV_GUARD_BYPASS: '0' })).toBe(false);
    expect(isGuardBypassAllowed({ CV_GUARD_BYPASS: 'true' })).toBe(false);
    expect(isGuardBypassAllowed({ CV_GUARD_BYPASS: 'yes' })).toBe(false);
  });
});

describe('isCvRequestAllowed', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.CV_GUARD_BYPASS;
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('returns true when BotID classifies the request as human', async () => {
    mockCheckBotId.mockResolvedValueOnce({
      isBot: false,
      isHuman: true,
      isVerifiedBot: false,
      bypassed: false,
    });

    const req = new Request('https://example.com/api/cv', { method: 'POST' });
    await expect(isCvRequestAllowed(req)).resolves.toBe(true);
    expect(mockCheckBotId).toHaveBeenCalledTimes(1);
  });

  it('returns false when BotID classifies the request as bot', async () => {
    mockCheckBotId.mockResolvedValueOnce({
      isBot: true,
      isHuman: false,
      isVerifiedBot: false,
      bypassed: false,
    });

    const req = new Request('https://example.com/api/cv', { method: 'POST' });
    await expect(isCvRequestAllowed(req)).resolves.toBe(false);
  });

  it('returns false when checkBotId throws (fail closed)', async () => {
    mockCheckBotId.mockRejectedValueOnce(new Error('BotID unavailable'));

    const req = new Request('https://example.com/api/cv', { method: 'POST' });
    await expect(isCvRequestAllowed(req)).resolves.toBe(false);
  });

  it('returns false when checkBotId resolves to an object without isBot or null (fail closed)', async () => {
    mockCheckBotId.mockResolvedValueOnce({});
    const req1 = new Request('https://example.com/api/cv', { method: 'POST' });
    await expect(isCvRequestAllowed(req1)).resolves.toBe(false);

    mockCheckBotId.mockResolvedValueOnce(null);
    const req2 = new Request('https://example.com/api/cv', { method: 'POST' });
    await expect(isCvRequestAllowed(req2)).resolves.toBe(false);
  });

  it('returns false for cross-site Sec-Fetch-Site header', async () => {
    const req = new Request('https://example.com/api/cv', {
      method: 'POST',
      headers: { 'sec-fetch-site': 'cross-site' },
    });
    await expect(isCvRequestAllowed(req)).resolves.toBe(false);
    expect(mockCheckBotId).not.toHaveBeenCalled();
  });

  it('returns false for foreign Origin header differing from Host', async () => {
    const req = new Request('https://example.com/api/cv', {
      method: 'POST',
      headers: {
        origin: 'https://evil.example',
        host: 'example.com',
      },
    });
    await expect(isCvRequestAllowed(req)).resolves.toBe(false);
    expect(mockCheckBotId).not.toHaveBeenCalled();
  });

  it('allows same-origin Sec-Fetch-Site and matching Origin/Host', async () => {
    mockCheckBotId.mockResolvedValueOnce({
      isBot: false,
      isHuman: true,
      isVerifiedBot: false,
      bypassed: false,
    });

    const req = new Request('https://example.com/api/cv', {
      method: 'POST',
      headers: {
        'sec-fetch-site': 'same-origin',
        origin: 'https://example.com',
        host: 'example.com',
      },
    });
    await expect(isCvRequestAllowed(req)).resolves.toBe(true);
  });
});
