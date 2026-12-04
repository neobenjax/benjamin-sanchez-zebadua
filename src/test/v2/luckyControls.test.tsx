import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import React from 'react';
import { ThemeProvider, useTheme, DEFAULT_SIGNAL_PAPER, DEFAULT_FINTECH_MIDNIGHT } from '@/context/ThemeContext';
import SiteNav from '@/components/v2/SiteNav';
import { formatThemeName } from '@/lib/feelingLucky';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('formatThemeName helper', () => {
  it('formats slugs and timestamped preset names into human-readable labels', () => {
    expect(formatThemeName('apple-design-system')).toBe('Apple Design System');
    expect(formatThemeName('lemon-1786256626478')).toBe('Lemon');
    expect(formatThemeName('signal-paper')).toBe('Signal Paper');
    expect(formatThemeName('FinTech Midnight (Default)')).toBe('FinTech Midnight');
  });
});

describe('Feeling Lucky Back to default, focus return & live status announcement (spec 006 FR-004)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        currentTheme: DEFAULT_SIGNAL_PAPER,
        configThemes: [DEFAULT_SIGNAL_PAPER, DEFAULT_FINTECH_MIDNIGHT],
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

  it('shows Back to default after Feeling Lucky, announces human theme name + font pairing, restores Signal Paper, and returns focus to Feeling lucky', async () => {
    render(
      <ThemeProvider>
        <SiteNav />
      </ThemeProvider>,
    );

    expect(screen.queryByRole('button', { name: /back to default/i })).toBeNull();

    const luckyBtn = screen.getByRole('button', { name: /feeling lucky/i });
    fireEvent.click(luckyBtn);

    const resetBtn = await screen.findByRole('button', { name: /back to default/i });
    expect(resetBtn).toBeInTheDocument();

    const liveRegion = document.querySelector('[role="status"], [aria-live="polite"]');
    expect(liveRegion).not.toBeNull();
    await waitFor(() => {
      expect(liveRegion!.textContent).toMatch(/^Theme: .+, (Signal|Editorial|Technical|Humanist) fonts$/);
      expect(liveRegion!.textContent).not.toMatch(/Signal Paper/);
    });

    resetBtn.focus();
    fireEvent.click(resetBtn);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /back to default/i })).toBeNull();
    });
    expect(document.activeElement).toBe(luckyBtn);
    expect(sessionStorage.getItem('benjaminsz_theme_config')).toBeNull();
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe(
      DEFAULT_SIGNAL_PAPER.tokens.primary_bg,
    );
    expect(liveRegion!.textContent).toMatch(/^Theme: Signal Paper, (Signal|Editorial|Technical|Humanist) fonts$/);
  });

  it('does not queue a stale announcement when an overlapping Feeling Lucky click returns early', async () => {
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

    function ExternalSwitcher() {
      const { applyPreset } = useTheme();
      return (
        <button type="button" onClick={() => applyPreset(DEFAULT_SIGNAL_PAPER, false)}>
          Switch externally
        </button>
      );
    }

    try {
      render(
        <ThemeProvider>
          <SiteNav />
          <ExternalSwitcher />
        </ThemeProvider>,
      );

      const luckyBtn = screen.getByRole('button', { name: /feeling lucky/i });
      // First click starts the transition; second click returns early while in-flight
      fireEvent.click(luckyBtn);
      const liveRegion = document.querySelector('[role="status"], [aria-live="polite"]')!;
      await waitFor(() => {
        expect(liveRegion.textContent).toMatch(/^Theme: /);
      });
      const firstAnnouncement = liveRegion.textContent;

      fireEvent.click(luckyBtn);

      resolveTransition();
      await act(async () => {
        await finished;
      });

      // Now an unrelated external preset switch must NOT trigger a stale Lucky announcement
      fireEvent.click(screen.getByRole('button', { name: 'Switch externally' }));
      expect(liveRegion.textContent).toBe(firstAnnouncement);
    } finally {
      (document as unknown as Record<string, unknown>).startViewTransition = origSvt;
    }
  });
});
