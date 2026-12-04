import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { axe } from 'vitest-axe';
import React from 'react';
import { ThemeProvider } from '@/context/ThemeContext';
import { ThemeTuner } from '@/components/ThemeTuner';

const EXPECTED_PAIRING_IDS = ['signal', 'editorial', 'technical', 'humanist'];
const EXPECTED_RATIO_VALUES = ['1.2', '1.25', '1.333'];

function resetRootTypographyVars() {
  const root = document.documentElement;
  for (const prop of [
    '--font-display',
    '--font-body',
    '--font-mono',
    '--weight-display',
    '--tracking-display',
    '--step--1',
    '--step-0',
    '--step-1',
    '--step-2',
    '--step-3',
    '--step-4',
    '--step-5',
  ]) {
    root.style.removeProperty(prop);
  }
  delete root.dataset.pairing;
}

describe('ThemeTuner typography panel and save notice (SIDE-42 / us-006-ac1)', () => {
  beforeEach(() => {
    localStorage.clear();
    resetRootTypographyVars();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ currentTheme: null, configThemes: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    if (typeof HTMLDialogElement !== 'undefined') {
      if (!HTMLDialogElement.prototype.showModal) {
        HTMLDialogElement.prototype.showModal = function showModal() {
          this.setAttribute('open', '');
        };
      }
      if (!HTMLDialogElement.prototype.close) {
        HTMLDialogElement.prototype.close = function close() {
          this.removeAttribute('open');
        };
      }
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    resetRootTypographyVars();
  });

  it('updates --font-display when the font pairing select changes', () => {
    render(
      <ThemeProvider>
        <ThemeTuner />
      </ThemeProvider>
    );

    const pairingSelect = screen.getByLabelText(/font pairing/i) as HTMLSelectElement;
    const optionValues = Array.from(pairingSelect.options).map((opt) => opt.value);
    expect(optionValues).toEqual(expect.arrayContaining(EXPECTED_PAIRING_IDS));

    fireEvent.change(pairingSelect, { target: { value: 'editorial' } });
    expect(document.documentElement.style.getPropertyValue('--font-display')).toContain('var(--ff-fraunces)');

    fireEvent.change(pairingSelect, { target: { value: 'technical' } });
    expect(document.documentElement.style.getPropertyValue('--font-display')).toContain('var(--ff-plex-sans)');
  });

  it('updates --step-5 when the type scale ratio select changes', () => {
    render(
      <ThemeProvider>
        <ThemeTuner />
      </ThemeProvider>
    );

    const ratioSelect = screen.getByLabelText(/scale ratio/i) as HTMLSelectElement;
    const optionValues = Array.from(ratioSelect.options).map((opt) => opt.value);
    expect(optionValues).toEqual(expect.arrayContaining(EXPECTED_RATIO_VALUES));

    fireEvent.change(ratioSelect, { target: { value: '1.2' } });
    const minorThirdStep5 = document.documentElement.style.getPropertyValue('--step-5');
    expect(minorThirdStep5).toMatch(/^clamp\(/);

    fireEvent.change(ratioSelect, { target: { value: '1.333' } });
    const perfectFourthStep5 = document.documentElement.style.getPropertyValue('--step-5');
    expect(perfectFourthStep5).toMatch(/^clamp\(/);
    expect(perfectFourthStep5).not.toBe(minorThirdStep5);
  });

  it('updates --tracking-display when the display tracking range changes', () => {
    render(
      <ThemeProvider>
        <ThemeTuner />
      </ThemeProvider>
    );

    const trackingRange = screen.getByLabelText(/tracking/i) as HTMLInputElement;
    expect(trackingRange).toHaveAttribute('type', 'range');

    fireEvent.change(trackingRange, { target: { value: '-0.04' } });
    expect(document.documentElement.style.getPropertyValue('--tracking-display')).toBe('-0.04em');
  });

  it('has zero axe accessibility violations with the typography panel rendered', async () => {
    const { container } = render(
      <ThemeProvider>
        <ThemeTuner />
      </ThemeProvider>
    );

    expect(screen.getByLabelText(/font pairing/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/scale ratio/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/tracking/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('shows the read-only saveNotice near the save button when /api/theme/sync returns 409', async () => {
    const readOnlyHint = 'This deployment is read-only. Export design.md to save your theme.';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/theme/sync') && init?.method === 'POST') {
        return new Response(JSON.stringify({ readOnly: true, hint: readOnlyHint }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ currentTheme: null, configThemes: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    render(
      <ThemeProvider>
        <ThemeTuner />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /save theme as/i }));
    const nameInput = screen.getByPlaceholderText(/neon orange/i);
    fireEvent.change(nameInput, { target: { value: 'Read Only Theme' } });
    fireEvent.click(screen.getByRole('button', { name: /save preset/i }));

    await waitFor(() => {
      expect(screen.getByText(readOnlyHint)).toBeInTheDocument();
    });
  });

  it('Typography preview card names the Signal pairing and not Inter/Playfair or Serif 48px', () => {
    const { container } = render(
      <ThemeProvider>
        <ThemeTuner />
      </ThemeProvider>
    );

    expect(container.textContent).toContain('Bricolage Grotesque');
    expect(container.textContent).toContain('Public Sans');
    expect(container.textContent).not.toContain('Inter & Playfair');
    expect(container.textContent).not.toContain('Playfair Display');
    expect(container.textContent).not.toContain('Serif 48px');
  });
});
