import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';

let mockPathname = '/';
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));
import { ThemeProvider } from '@/context/ThemeContext';
import SiteNav, { NAV_LINKS } from '@/components/v2/SiteNav';

function renderNav() {
  return render(
    <ThemeProvider>
      <SiteNav />
    </ThemeProvider>,
  );
}

function getToggle() {
  return screen.getByRole('button', { name: /^menu$/i });
}

describe('SiteNav disclosure menu (SIDE-66, spec 003 FR-003)', () => {
  beforeEach(() => {
    mockPathname = '/';
  });

  it('renders a Menu button that is collapsed by default and controls the link list', () => {
    renderNav();
    const toggle = getToggle();
    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle).toHaveAttribute('type', 'button');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const controlsId = toggle.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    const list = document.getElementById(controlsId!);
    expect(list).not.toBeNull();
    expect(list!.tagName).toBe('UL');
    const nav = screen.getByRole('navigation', { name: /main/i });
    expect(nav.contains(list)).toBe(true);
    expect(within(list as HTMLElement).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/projects',
      '/articles',
      '/experience',
      '/about',
    ]);
  });

  it('toggles aria-expanded on click and on keyboard activation', async () => {
    const user = userEvent.setup();
    renderNav();
    const toggle = getToggle();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps focus on the button when it opens, so the next Tab reaches the first link', async () => {
    const user = userEvent.setup();
    renderNav();
    const toggle = getToggle();
    await user.click(toggle);
    expect(toggle).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveFocus();
  });

  it('closes on Escape and returns focus to the button, even from inside the list', async () => {
    const user = userEvent.setup();
    renderNav();
    const toggle = getToggle();
    await user.click(toggle);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('ignores Escape while closed and does not steal focus', async () => {
    const user = userEvent.setup();
    renderNav();
    const lucky = screen.getByRole('button', { name: /feeling lucky/i });
    lucky.focus();
    await user.keyboard('{Escape}');
    expect(lucky).toHaveFocus();
    expect(getToggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when a menu link is chosen', async () => {
    const user = userEvent.setup();
    renderNav();
    await user.click(getToggle());
    await user.click(screen.getByRole('link', { name: 'Articles' }));
    expect(getToggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the route changes', async () => {
    const user = userEvent.setup();
    const { rerender } = renderNav();
    await user.click(getToggle());
    expect(getToggle()).toHaveAttribute('aria-expanded', 'true');
    mockPathname = '/articles';
    rerender(
      <ThemeProvider>
        <SiteNav />
      </ThemeProvider>,
    );
    expect(getToggle()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Articles' })).toHaveAttribute('aria-current', 'page');
  });

  it('closes on a press outside the nav but stays open for a press inside it', async () => {
    const user = userEvent.setup();
    renderNav();
    await user.click(getToggle());
    await user.click(screen.getByRole('navigation', { name: /main/i }));
    expect(getToggle()).toHaveAttribute('aria-expanded', 'true');
    await user.pointer({ keys: '[MouseLeft]', target: document.body });
    expect(getToggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the viewport grows past the narrow breakpoint, so the state is never stale', () => {
    let listener: ((e: { matches: boolean }) => void) | undefined;
    const mql = {
      matches: true,
      media: '(max-width: 47.99rem)',
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        listener = cb;
      },
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
      onchange: null,
    };
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue(mql) as unknown as typeof window.matchMedia;
    try {
      renderNav();
      act(() => {
        getToggle().click();
      });
      expect(getToggle()).toHaveAttribute('aria-expanded', 'true');
      expect(listener).toBeTypeOf('function');
      act(() => {
        listener!({ matches: false });
      });
      expect(getToggle()).toHaveAttribute('aria-expanded', 'false');
    } finally {
      window.matchMedia = original;
    }
  });

  it('keeps DOM order equal to visual and tab order: brand, Menu, links, Feeling lucky', () => {
    renderNav();
    const nav = screen.getByRole('navigation', { name: /main/i });
    const focusables = Array.from(nav.querySelectorAll<HTMLElement>('a[href], button')).map((el) =>
      (el.getAttribute('aria-label') || el.textContent || '').trim(),
    );
    expect(focusables).toEqual([
      expect.stringMatching(/benjamin sanchez zebadua.*home/i),
      'Menu',
      'Projects',
      'Articles',
      'Experience',
      'About',
      expect.stringMatching(/feeling lucky/i),
    ]);
  });

  it('has no axe violations closed, and none when open', async () => {
    const user = userEvent.setup();
    const { container } = renderNav();
    expect(await axe(container)).toHaveNoViolations();
    await user.click(getToggle());
    expect(await axe(container)).toHaveNoViolations();
  });

  it('keeps aria-current on the active link while the menu is open', async () => {
    mockPathname = '/projects';
    const user = userEvent.setup();
    renderNav();
    await user.click(getToggle());
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('nav links only point at pages that exist (SIDE-66)', () => {
  it('every NAV_LINKS href has a matching app route', () => {
    for (const { href } of NAV_LINKS) {
      expect(href).toMatch(/^\/[a-z-]+$/);
      const dir = path.join(process.cwd(), 'src', 'app', href.slice(1));
      const hasPage = ['page.tsx', 'page.ts', 'page.mdx'].some((f) => fs.existsSync(path.join(dir, f)));
      expect(hasPage, `no src/app${href}/page.* for the nav link ${href}`).toBe(true);
    }
  });

  it('keeps the plain voice: no em dashes, no hire-me copy in the labels', () => {
    const text = JSON.stringify(NAV_LINKS);
    expect(text).not.toContain('\u2014');
    expect(text).not.toMatch(/hire me/i);
  });
});

describe('nav menu stylesheet contract (SIDE-66)', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'src', 'app', 'v2.css'), 'utf8');

  it('hides the Menu button by default, so wide widths and no-JS visitors see only the link row', () => {
    expect(css).toMatch(/\.v2-nav-toggle\s*\{[^}]*display:\s*none/);
  });

  it('collapses the link list only at narrow widths and only when scripting is enabled', () => {
    const block = css.match(/@media\s*\(max-width:\s*47\.99rem\)\s*and\s*\(scripting:\s*enabled\)\s*\{([\s\S]*?)\n\}/);
    expect(block, 'missing the narrow + scripting media block').not.toBeNull();
    const body = block![1];
    expect(body).toMatch(/\.v2-nav-toggle\s*\{[^}]*display:\s*(inline-)?flex/);
    expect(body).toMatch(/\.v2-nav-links\s*\{[^}]*display:\s*none/);
    expect(body).toMatch(/\.v2-nav-links\[data-open="true"\]\s*\{[^}]*display:\s*flex/);
  });

  it('uses no !important and no raw hex colours in the nav rules', () => {
    const navRules = css.split('\n').filter((l) => /v2-nav/.test(l)).join('\n');
    expect(navRules).not.toMatch(/!important/);
    expect(navRules).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
