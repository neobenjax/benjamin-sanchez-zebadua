import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import * as ThemeContextModule from '@/context/ThemeContext';
import { ThemeProvider, useTheme, DEFAULT_FINTECH_MIDNIGHT } from '@/context/ThemeContext';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

function resetRootVars() {
  const root = document.documentElement;
  for (const prop of [
    '--color-primary',
    '--font-display',
    '--font-body',
    '--font-mono',
    '--tracking-display',
    '--step-5',
  ]) {
    root.style.removeProperty(prop);
  }
  delete root.dataset.pairing;
}

describe('ThemeContext v2 cross-tab sync and Signal Paper fallback (PR A review #2 & #8)', () => {
  beforeEach(() => {
    localStorage.clear();
    resetRootVars();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ currentTheme: null, configThemes: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    resetRootVars();
  });

  it('updates --font-display on <html> when a StorageEvent carries typography across tabs', () => {
    renderHook(() => useTheme(), { wrapper });

    const payload = {
      tokens: DEFAULT_FINTECH_MIDNIGHT.tokens,
      activePresetId: 'claude-design-system',
      primarySeedColor: '#2446C8',
      typography: { pairing: 'editorial', ratio: 1.333, tracking: -0.02 },
    };

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'benjaminsz_theme_config',
          newValue: JSON.stringify(payload),
        }),
      );
    });

    expect(document.documentElement.style.getPropertyValue('--font-display')).toContain(
      'var(--ff-fraunces)',
    );
  });

  it('exports DEFAULT_SIGNAL_PAPER and uses Signal Paper as initial preset and deleteCustomTheme fallback', () => {
    const exported = (ThemeContextModule as Record<string, unknown>).DEFAULT_SIGNAL_PAPER as
      | { id: string; tokens: { primary_bg: string } }
      | undefined;
    expect(exported).toBeDefined();
    expect(exported?.id).toBe('signal-paper');
    expect(exported?.tokens.primary_bg).toBe('#F6F7F5');

    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.activePresetId).toBe('signal-paper');
    expect(result.current.tokens.primary_bg).toBe('#F6F7F5');

    act(() => {
      result.current.setPrimarySeedColor('#10B981');
      result.current.saveCustomTheme('Temporary Dark Theme');
    });

    const created = result.current.savedPresets.find((p) => p.name === 'Temporary Dark Theme');
    expect(created).toBeDefined();

    act(() => {
      result.current.deleteCustomTheme(created!.id);
    });

    expect(result.current.activePresetId).toBe('signal-paper');
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#F6F7F5');
  });
});
