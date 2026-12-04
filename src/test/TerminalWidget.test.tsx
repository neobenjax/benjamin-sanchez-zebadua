import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import TerminalWidget from '@/components/ui/TerminalWidget';

const TYPING = 10;
const LINE_DELAY = 100;
const RESET = 1000;

function setReducedMotion(reduced: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function renderWidget(lines?: string[]) {
  return render(
    <TerminalWidget lines={lines} typingSpeedMs={TYPING} lineDelayMs={LINE_DELAY} resetDelayMs={RESET} />
  );
}

/** Each timer step re-renders and schedules the next one, so advance in small steps. */
function advance(ms: number) {
  for (let i = 0; i < ms; i += 5) {
    act(() => {
      vi.advanceTimersByTime(5);
    });
  }
}

const body = () => screen.getByRole('region').querySelector('.space-y-2') as HTMLElement;
const rows = () => Array.from(body().children) as HTMLElement[];
const rowTexts = () => rows().map((r) => r.textContent);

describe('TerminalWidget', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setReducedMotion(false);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is a labelled region', () => {
    renderWidget(['aa']);
    expect(screen.getByRole('region', { name: /terminal/i })).toBeInTheDocument();
  });

  it('types the first line one character at a time', () => {
    renderWidget(['$ hello']);
    expect(rowTexts()).toEqual(['']);
    advance(TYPING * 3);
    expect(rowTexts()[0]).toBe('$h');
  });

  it('moves to the next line after the line delay and finishes with every line shown', () => {
    renderWidget(['aa', 'bb']);
    advance(TYPING * 2 + LINE_DELAY + TYPING * 2 + LINE_DELAY + 10);
    expect(rowTexts()).toEqual(['aa', 'bb']);
    // blinking cursor sits on the last finished line only
    expect(rows()[1].querySelector('.animate-pulse')).not.toBeNull();
    expect(rows()[0].querySelector('.animate-pulse')).toBeNull();
  });

  it('restarts after the reset delay', () => {
    renderWidget(['aa']);
    advance(TYPING * 2 + LINE_DELAY + 10);
    expect(rowTexts()).toEqual(['aa']);
    advance(RESET + 5);
    // back at the start: the first line is only partly typed again
    expect(rowTexts()).toHaveLength(1);
    expect(rowTexts()[0]!.length).toBeLessThan(2);
  });

  it('jumps straight to the finished state when it reaches a blank line', () => {
    renderWidget(['aa', '', 'cc']);
    advance(TYPING * 2 + LINE_DELAY + 20);
    // the blank line ends the animation: all lines are shown, nothing is still typing
    expect(rowTexts()).toEqual(['aa', '', 'cc']);
    advance(TYPING * 10);
    expect(rowTexts()).toEqual(['aa', '', 'cc']);
    expect(rows()[2].querySelector('.animate-pulse')).not.toBeNull();
  });

  it('plays again after a blank line ends the animation', () => {
    renderWidget(['aa', '', 'cc']);
    advance(TYPING * 2 + LINE_DELAY + 20);
    advance(RESET + 5);
    expect(rowTexts()).toHaveLength(1);
    expect(rowTexts()[0]!.length).toBeLessThan(2);
  });

  it('falls back to the default lines when given an empty array', () => {
    renderWidget([]);
    advance(TYPING * 4);
    expect(rowTexts()[0]).toBe('$ag');
  });

  it('renders prompts and AI replies with their own styling', () => {
    setReducedMotion(true);
    renderWidget(['$ agy init', '> Gemini: ready', 'plain']);
    const [prompt, reply, plain] = rows();
    expect(prompt.querySelector('span > span')?.textContent).toBe('$');
    expect(reply.textContent).toBe('Gemini: ready');
    expect(reply.querySelector('.font-semibold')?.textContent).toBe('Gemini:');
    expect(plain.textContent).toBe('plain');
  });

  it('with reduced motion shows every line at once and starts no timers', () => {
    setReducedMotion(true);
    renderWidget(['aa', 'bb', 'cc']);
    expect(rowTexts()).toEqual(['aa', 'bb', 'cc']);
    expect(vi.getTimerCount()).toBe(0);
    expect(document.querySelector('.animate-pulse')).toBeNull();
  });
});
