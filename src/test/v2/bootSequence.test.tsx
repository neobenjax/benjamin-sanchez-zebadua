import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import React from 'react';
import BootSequence, { BOOT_LINES, BOOT_KEY, bootTotalMs } from '@/components/v2/BootSequence';
import Hero from '@/components/v2/Hero';
import { SITE } from '@/data/site';

function mockMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: q.includes('reduce') ? reduced : false,
    media: q,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as never;
}

describe('Boot sequence (Story Mode)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    delete document.documentElement.dataset.pg;
    delete document.documentElement.dataset.booting;
  });
  afterEach(() => vi.useRealTimers());

  it('no-JS / SSR: the hero HTML has the headline and no boot overlay', () => {
    const html = renderToString(<Hero />);
    expect(html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '')).toContain(SITE.headline);
    expect(html).not.toContain('data-boot');
    expect(html).not.toMatch(/replay intro/i);
  });

  it('plays on first visit, then lands on the hero by itself', () => {
    mockMotion(false);
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.getByRole('button', { name: /skip intro/i })).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(bootTotalMs() + 50); });
    expect(screen.queryByRole('button', { name: /skip intro/i })).toBeNull();
    expect(sessionStorage.getItem(BOOT_KEY)).toBe('1');
    expect(localStorage.getItem(BOOT_KEY)).toBeNull();
  });

  it('is a modal while it plays and gives focus to the headline when it ends', () => {
    mockMotion(false);
    render(<><main><Hero /></main></>);
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.getByRole('dialog', { name: /intro/i })).toHaveAttribute('aria-modal', 'true');
    expect(document.querySelector('main')!.hasAttribute('inert')).toBe(true);
    expect(screen.getByRole('button', { name: /skip intro/i })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.querySelector('main')!.hasAttribute('inert')).toBe(false);
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(document.documentElement.dataset.booting).toBeUndefined();
  });

  it('can be replayed on demand, and survives storage that throws', () => {
    mockMotion(false);
    sessionStorage.setItem(BOOT_KEY, '1');
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    fireEvent.click(screen.getByRole('button', { name: /replay intro/i }));
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.getByRole('button', { name: /skip intro/i })).toBeInTheDocument();
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    expect(() => fireEvent.click(screen.getByRole('button', { name: /skip intro/i }))).not.toThrow();
    spy.mockRestore();
  });

  it('Skip ends it at once (button and Escape)', () => {
    mockMotion(false);
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    fireEvent.click(screen.getByRole('button', { name: /skip intro/i }));
    expect(screen.queryByRole('button', { name: /skip intro/i })).toBeNull();
    expect(sessionStorage.getItem(BOOT_KEY)).toBe('1');
    expect(localStorage.getItem(BOOT_KEY)).toBeNull();

    sessionStorage.clear();
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: /skip intro/i })).toBeNull();
  });

  it('reduced motion: never plays', () => {
    mockMotion(true);
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.queryByRole('button', { name: /skip intro/i })).toBeNull();
  });

  it('plays once per session and never in pixel-gate mode', () => {
    mockMotion(false);
    sessionStorage.setItem(BOOT_KEY, '1');
    const a = render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.queryByRole('button', { name: /skip intro/i })).toBeNull();
    a.unmount();
    sessionStorage.clear();
    document.documentElement.dataset.pg = '1';
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.queryByRole('button', { name: /skip intro/i })).toBeNull();
  });

  it('is short and honest: 2.5 seconds (D-030), no fixed year before the 2010s claim, description matches D-030', () => {
    expect(bootTotalMs()).toBe(2500);
    expect(JSON.stringify(BOOT_LINES)).not.toMatch(/\b(19|20)\d\d\b(?!s)/);
    expect(BOOT_LINES[BOOT_LINES.length - 1].text).toBe(SITE.headline);
    expect(JSON.stringify(BOOT_LINES)).not.toMatch(/build: green/);

    mockMotion(false);
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });
    const desc = document.getElementById('v2-boot-desc');
    expect(desc).not.toBeNull();
    expect(desc!.textContent).not.toMatch(/two second/i);
    expect(desc!.textContent).toMatch(/2\.5\s*second/i);
  });

  it('cleans up data-booting and inert attributes when unmounted mid-boot', () => {
    mockMotion(false);
    const view = render(
      <>
        <header />
        <main><Hero /></main>
        <footer />
      </>,
    );
    act(() => { vi.advanceTimersByTime(50); });
    expect(document.documentElement.dataset.booting).toBe('1');
    expect(document.querySelector('main')!.hasAttribute('inert')).toBe(true);

    view.unmount();

    expect(document.documentElement.dataset.booting).toBeUndefined();
    for (const sel of ['header', 'main', 'footer']) {
      const el = document.querySelector(sel);
      if (el) expect(el.hasAttribute('inert')).toBe(false);
    }
  });

  it('reserves fixed log height from frame 1: renders all lines immediately with unshown lines hidden', () => {
    mockMotion(false);
    render(<BootSequence />);
    act(() => { vi.advanceTimersByTime(50); });

    const log = document.querySelector('.v2-boot-log');
    expect(log).not.toBeNull();
    const items = Array.from(log!.querySelectorAll('li'));
    expect(items).toHaveLength(BOOT_LINES.length);

    // At t=50ms only the first line (2 beats = 250ms) is shown; remaining lines are hidden
    expect(items[0].style.visibility).toBe('');
    for (const item of items.slice(1)) {
      expect(item.style.visibility).toBe('hidden');
      expect(item.style.viewTransitionName).toBe('none');
    }

    // Advance one beat cycle so the second line reveals while later lines stay hidden
    act(() => { vi.advanceTimersByTime(250); });
    expect(items[1].style.visibility).toBe('');
    expect(items[items.length - 1].style.visibility).toBe('hidden');
    expect(items[items.length - 1].style.viewTransitionName).toBe('none');

    // Advance until the final line is shown (12 beats = 1500ms total; at t=1550ms it is visible)
    act(() => { vi.advanceTimersByTime(1250); });
    expect(items[items.length - 1].style.visibility).toBe('');
    expect(items[items.length - 1].style.viewTransitionName).toBe('');
    expect(bootTotalMs()).toBe(2500);
  });
});
