import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { ThemeProvider, DEFAULT_SIGNAL_PAPER, DEFAULT_FINTECH_MIDNIGHT } from '@/context/ThemeContext';
import SiteNav from '@/components/v2/SiteNav';

describe('Feeling Lucky Back to default & live status announcement (spec 006 FR-004)', () => {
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

  it('shows Back to default after Feeling Lucky, announces the theme in a polite live region, and restores Signal Paper on click', async () => {
    render(
      <ThemeProvider>
        <SiteNav />
      </ThemeProvider>,
    );

    expect(screen.queryByRole('button', { name: /back to default/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /feeling lucky/i }));

    const resetBtn = await screen.findByRole('button', { name: /back to default/i });
    expect(resetBtn).toBeInTheDocument();

    const liveRegion = document.querySelector('[role="status"], [aria-live="polite"]');
    expect(liveRegion).not.toBeNull();
    await waitFor(() => {
      expect(liveRegion!.textContent).toMatch(/theme:/i);
      expect(liveRegion!.textContent).not.toMatch(/signal paper/i);
    });

    fireEvent.click(resetBtn);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /back to default/i })).toBeNull();
    });
    expect(sessionStorage.getItem('benjaminsz_theme_config')).toBeNull();
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe(
      DEFAULT_SIGNAL_PAPER.tokens.primary_bg,
    );
    expect(liveRegion!.textContent).toMatch(/signal paper|default/i);
  });
});
