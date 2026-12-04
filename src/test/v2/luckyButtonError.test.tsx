import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { DEFAULT_SIGNAL_PAPER } from '@/context/ThemeContext';
import { DEFAULT_TYPOGRAPHY } from '@/lib/tokens';

const mockFeelingLucky = vi.fn<() => Promise<boolean>>();

vi.mock('@/context/ThemeContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/context/ThemeContext')>();
  return {
    ...actual,
    useTheme: () => ({
      tokens: actual.DEFAULT_SIGNAL_PAPER.tokens,
      activePresetId: actual.DEFAULT_SIGNAL_PAPER.id,
      savedPresets: [actual.DEFAULT_SIGNAL_PAPER],
      primarySeedColor: actual.DEFAULT_SIGNAL_PAPER.primarySeed || '#2446C8',
      isDraft: false,
      setPrimarySeedColor: vi.fn(),
      generateRandomTheme: vi.fn(),
      applyPreset: vi.fn(),
      saveCustomTheme: vi.fn(),
      overwriteCustomTheme: vi.fn(),
      deleteCustomTheme: vi.fn(),
      importDesignMD: vi.fn(),
      exportCurrentDesignMD: vi.fn(),
      updateToken: vi.fn(),
      typography: DEFAULT_TYPOGRAPHY,
      setTypography: vi.fn(),
      feelingLucky: mockFeelingLucky,
      hasSessionTheme: false,
      resetToDefaultTheme: vi.fn(),
      saveNotice: null,
    }),
  };
});

import LuckyButton from '@/components/v2/LuckyButton';

describe('LuckyButton rejection handling', () => {
  afterEach(() => {
    mockFeelingLucky.mockReset();
  });

  it('catches a rejected feelingLucky() promise without unhandled rejection and keeps the button usable', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    mockFeelingLucky
      .mockRejectedValueOnce(new Error('transition failed'))
      .mockResolvedValueOnce(true);

    try {
      render(<LuckyButton />);
      const btn = screen.getByRole('button', { name: /feeling lucky/i });

      fireEvent.click(btn);
      await new Promise((r) => setTimeout(r, 10));

      expect(unhandled).toEqual([]);
      expect(btn).not.toBeDisabled();

      fireEvent.click(btn);
      await new Promise((r) => setTimeout(r, 10));

      expect(mockFeelingLucky).toHaveBeenCalledTimes(2);
      expect(DEFAULT_SIGNAL_PAPER.id).toBe('signal-paper');
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});
