import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import React, { useEffect } from 'react';
import { ThemeProvider, useTheme, DEFAULT_FINTECH_MIDNIGHT, type ThemePreset } from '@/context/ThemeContext';
import { DEFAULT_TYPOGRAPHY } from '@/lib/tokens';

const STORAGE_KEY = 'benjaminsz_theme_config';
const SAVED_PRESETS_KEY = 'benjaminsz_saved_theme_presets';

const SIGNAL_PAPER_FIXTURE: ThemePreset = {
  id: 'signal-paper',
  name: 'Signal Paper',
  primarySeed: '#2446C8',
  tokens: {
    primary_bg: '#F6F7F5',
    secondary_bg: '#ECEEEB',
    surface_card: '#FBFCFB',
    text_primary: '#111318',
    text_secondary: '#3F4552',
    text_muted: '#596070',
    accent: '#2446C8',
    slate_steel: '#64748B',
    border_subtle: 'rgba(17, 19, 24, 0.12)',
    border_accent: 'rgba(36, 70, 200, 0.28)',
  },
  typography: { ...DEFAULT_TYPOGRAPHY, pairing: 'editorial' },
};

function Harness({ onReady }: { onReady: (fn: (() => Promise<void>) | undefined) => void }) {
  const { activePresetId, typography, feelingLucky } = useTheme() as ReturnType<typeof useTheme> & {
    feelingLucky?: () => Promise<void>;
  };
  useEffect(() => {
    onReady(feelingLucky);
  }, [feelingLucky, onReady]);
  return (
    <div>
      <span data-testid="preset">{activePresetId}</span>
      <span data-testid="pairing">{typography.pairing}</span>
    </div>
  );
}

describe('Feeling Lucky session-only storage (T604 / us-007-ac3)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        currentTheme: SIGNAL_PAPER_FIXTURE,
        configThemes: [SIGNAL_PAPER_FIXTURE, DEFAULT_FINTECH_MIDNIGHT],
      }),
    } as Response);
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: q.includes('reduce'),
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as never;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps localStorage theme unchanged, stores lucky theme in sessionStorage, and prefers sessionStorage on remount', async () => {
    const initialLocal = JSON.stringify({
      tokens: SIGNAL_PAPER_FIXTURE.tokens,
      activePresetId: SIGNAL_PAPER_FIXTURE.id,
      primarySeedColor: SIGNAL_PAPER_FIXTURE.primarySeed,
      typography: SIGNAL_PAPER_FIXTURE.typography,
    });
    localStorage.setItem(STORAGE_KEY, initialLocal);
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify([SIGNAL_PAPER_FIXTURE, DEFAULT_FINTECH_MIDNIGHT]));

    const fnRef: { current: (() => Promise<void>) | undefined } = { current: undefined };
    const capture = (fn: (() => Promise<void>) | undefined) => {
      fnRef.current = fn;
    };

    const first = render(
      <ThemeProvider>
        <Harness onReady={capture} />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('preset').textContent).toBe('signal-paper');
    });

    expect(typeof fnRef.current).toBe('function');

    await act(async () => {
      await fnRef.current!();
    });

    await waitFor(() => {
      expect(screen.getByTestId('preset').textContent).not.toBe('signal-paper');
    });

    const luckyPresetId = screen.getByTestId('preset').textContent;
    const luckyPairing = screen.getByTestId('pairing').textContent;

    // localStorage must remain untouched by Feeling Lucky
    expect(localStorage.getItem(STORAGE_KEY)).toBe(initialLocal);

    // sessionStorage must hold the lucky theme
    const sessionRaw = sessionStorage.getItem(STORAGE_KEY);
    expect(sessionRaw).not.toBeNull();
    const sessionParsed = JSON.parse(sessionRaw!);
    expect(sessionParsed.activePresetId).toBe(luckyPresetId);
    expect(sessionParsed.typography?.pairing).toBe(luckyPairing);

    first.unmount();

    // On a new ThemeProvider mount, sessionStorage wins over localStorage
    render(
      <ThemeProvider>
        <Harness onReady={capture} />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('preset').textContent).toBe(luckyPresetId);
      expect(screen.getByTestId('pairing').textContent).toBe(luckyPairing);
    });
  });

  it('guards against concurrent in-flight Feeling Lucky transitions (only one View Transition starts)', async () => {
    // Allow motion so runWithWipe uses document.startViewTransition
    window.matchMedia = vi.fn().mockImplementation(() => ({
      matches: false,
      media: '',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as never;

    let resolveTransition!: () => void;
    const finished = new Promise<void>((resolve) => {
      resolveTransition = resolve;
    });
    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return { finished };
    });
    const origSvt = (document as unknown as Record<string, unknown>).startViewTransition;
    (document as unknown as Record<string, unknown>).startViewTransition = startViewTransition;

    try {
      const fnRef: { current: (() => Promise<void>) | undefined } = { current: undefined };
      render(
        <ThemeProvider>
          <Harness
            onReady={(fn) => {
              fnRef.current = fn;
            }}
          />
        </ThemeProvider>,
      );

      await waitFor(() => {
        expect(typeof fnRef.current).toBe('function');
      });

      let p1!: Promise<void>;
      let p2!: Promise<void>;
      act(() => {
        p1 = fnRef.current!();
        p2 = fnRef.current!();
      });

      expect(startViewTransition).toHaveBeenCalledTimes(1);

      resolveTransition();
      await act(async () => {
        await Promise.all([p1, p2]);
      });
    } finally {
      (document as unknown as Record<string, unknown>).startViewTransition = origSvt;
    }
  });

  it('clears the in-flight guard after ~1.5 s if ViewTransition.finished never settles', async () => {
    vi.useFakeTimers();
    window.matchMedia = vi.fn().mockImplementation(() => ({
      matches: false,
      media: '',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as never;

    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return { finished: new Promise<void>(() => {}) };
    });
    const origSvt = (document as unknown as Record<string, unknown>).startViewTransition;
    (document as unknown as Record<string, unknown>).startViewTransition = startViewTransition;

    try {
      const fnRef: { current: (() => Promise<void>) | undefined } = { current: undefined };
      render(
        <ThemeProvider>
          <Harness
            onReady={(fn) => {
              fnRef.current = fn;
            }}
          />
        </ThemeProvider>,
      );

      expect(typeof fnRef.current).toBe('function');

      act(() => {
        void fnRef.current!();
        void fnRef.current!();
      });
      expect(startViewTransition).toHaveBeenCalledTimes(1);

      await act(async () => {
        vi.advanceTimersByTime(1600);
      });

      act(() => {
        void fnRef.current!();
      });
      expect(startViewTransition).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
      (document as unknown as Record<string, unknown>).startViewTransition = origSvt;
    }
  });
});
