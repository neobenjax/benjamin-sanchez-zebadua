import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { axe } from 'vitest-axe';
import React from 'react';
import { buildMailtoHref, decodeContactEmail } from '@/lib/contactEmail';

let mockPathname = '/';
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));
import { ThemeProvider } from '@/context/ThemeContext';
import SiteNav from '@/components/v2/SiteNav';
import Hero from '@/components/v2/Hero';
import BuildConsole from '@/components/v2/BuildConsole';
import ProjectIndex from '@/components/v2/ProjectIndex';
import LatestWriting from '@/components/v2/LatestWriting';
import SiteFooter from '@/components/v2/SiteFooter';
import ActiveLife from '@/components/v2/ActiveLife';
import { SITE } from '@/data/site';
import { TOP_PROJECTS } from '@/data/projects';
import { LATEST_POSTS } from '@/data/posts';
import { CONSOLE_LINES } from '@/data/console';

const BANNED = /\b(delve|testament|tapestry|pivotal|crucial|furthermore|seamless(ly)?|foster|synergy|multifaceted|spearheaded|leveraged|orchestrated|passionate about|game-changer|paramount|vibrant|hire me)\b/i;
const allCopy = JSON.stringify([SITE, TOP_PROJECTS, LATEST_POSTS, CONSOLE_LINES]);

describe('content rules for the front page data', () => {
  it('uses the plain voice: no em dashes, no banned words, Product Owner never Product Manager', () => {
    expect(allCopy).not.toContain('\u2014');
    expect(allCopy).not.toMatch(BANNED);
    expect(allCopy).not.toMatch(/Product Manager/);
  });
  it('shows no licences and no engagement counts', () => {
    expect(allCopy).not.toMatch(/\bMIT\b|Apache|licen[cs]e/i);
    expect(allCopy).not.toMatch(/impressions|reactions|engagement/i);
  });
});

describe('SiteNav (SIDE-44)', () => {
  beforeEach(() => {
    mockPathname = '/';
  });

  it('shows the full name, the B mark, exact route links, no front-page anchors, and Feeling Lucky (T301)', () => {
    render(<ThemeProvider><SiteNav /></ThemeProvider>);
    const nav = screen.getByRole('navigation', { name: /main/i });
    expect(within(nav).getByRole('link', { name: /benjamin sanchez zebadua.*home/i })).toHaveAttribute('href', '/');
    expect(nav.querySelector('svg[data-mark="b"]')).not.toBeNull();

    const list = within(nav).getByRole('list');
    const navLinks = within(list).getAllByRole('link');
    expect(navLinks.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Projects', '/projects'],
      ['Articles', '/articles'],
      ['Experience', '/experience'],
      ['About', '/about'],
    ]);
    for (const a of within(nav).getAllByRole('link')) {
      expect(a.getAttribute('href') ?? '').not.toMatch(/^\/#/);
    }
    expect(within(nav).queryByRole('link', { name: /^writing$/i })).toBeNull();
    expect(within(nav).queryByRole('link', { name: /^personalize$/i })).toBeNull();
    expect(within(nav).getByRole('button', { name: /feeling lucky/i })).toBeInTheDocument();
  });

  it('sets aria-current="page" only on the link matching the active pathname (FR-004)', () => {
    mockPathname = '/projects';
    render(<ThemeProvider><SiteNav /></ThemeProvider>);
    const nav = screen.getByRole('navigation', { name: /main/i });
    expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
    for (const label of ['Articles', 'Experience', 'About']) {
      expect(within(nav).getByRole('link', { name: label })).not.toHaveAttribute('aria-current');
    }
  });
});

describe('Hero (SIDE-45)', () => {
  it('uses value-prop v2 #1 as the headline (<= 10 words) with its support line, with LinkedIn, email and a CV slot', async () => {
    const ssrHtml = renderToStaticMarkup(<Hero />);
    expect(ssrHtml).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(ssrHtml).toContain('href="mailto:"');

    render(<Hero />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'I find the real problem first. Then I build it.',
    );
    expect(SITE.headline.split(/\s+/).length).toBeLessThanOrEqual(10);
    expect(screen.getByText(SITE.support)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Hello, I am/);
    expect(document.body.textContent).not.toMatch(/since 2010\b/);
    const emailLink = screen.getByRole('link', { name: /email/i });
    await waitFor(() =>
      expect(emailLink).toHaveAttribute('href', buildMailtoHref(decodeContactEmail())),
    );
    expect(screen.getByRole('link', { name: /linkedin/i })).toHaveAttribute('href', 'https://www.linkedin.com/in/benjaminsanchezzebadua/');
    // CV is published (D-092): button only, no anchor with an href
    expect(SITE.cv.status).toBe('ready');
    expect(screen.getByRole('button', { name: 'Download CV' })).toHaveAttribute('type', 'button');
    expect(screen.queryByRole('link', { name: /cv/i })).toBeNull();
    for (const a of screen.getAllByRole('link')) {
      const href = (a.getAttribute('href') ?? '').toLowerCase();
      expect(href).not.toContain('cv');
      expect(href).not.toContain('pdf');
    }
    expect(screen.queryByText(/CV.*soon/i)).toBeNull();
  });
});

describe('BuildConsole (SIDE-46)', () => {
  it('renders every real log line as text (no fake typing-only content)', () => {
    render(<BuildConsole />);
    const log = screen.getByRole('region', { name: /build log/i });
    for (const l of CONSOLE_LINES) expect(within(log).getByText(l.text)).toBeInTheDocument();
    expect(CONSOLE_LINES.every((l) => l.source.startsWith('https://github.com/'))).toBe(true);
  });

  it('links the ten pull requests line to the CanData merged PR list for that day', () => {
    const prLine = CONSOLE_LINES.find((l) => /ten pull requests/i.test(l.text));
    expect(prLine).toBeDefined();
    expect(prLine!.source).toBe(
      'https://github.com/neobenjax/Canadian-Open-Data-Agentic-Platform/pulls?q=is%3Apr+is%3Amerged+merged%3A2026-12-04',
    );
  });
});

describe('ProjectIndex (SIDE-47)', () => {
  it('lists six projects with a why line, honest status and safe links', () => {
    render(<ProjectIndex />);
    expect(TOP_PROJECTS).toHaveLength(6);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(6);
    for (const p of TOP_PROJECTS) {
      expect(p.why.length).toBeGreaterThan(20);
      if (p.href) expect(p.href).toMatch(/^https:\/\/github\.com\/neobenjax\//);
    }
    const cod = TOP_PROJECTS.find((p: (typeof TOP_PROJECTS)[number]) => p.id === 'candata-mcp')!;
    expect(cod.status).toBe('In progress');
    expect(JSON.stringify(cod)).not.toMatch(/vercel\.app/);
    const mb = TOP_PROJECTS.find((p: (typeof TOP_PROJECTS)[number]) => p.id === 'mindbubble');
    if (mb) expect(mb.href).toBeUndefined();
    // approved "why" lines are shown, with no draft marker
    for (const p of TOP_PROJECTS) {
      const row = screen.getByTestId(`project-${p.id}`);
      expect(within(row).getByText(p.why)).toBeInTheDocument();
      expect(within(row).queryByText(/draft/i)).toBeNull();
    }
  });

  it('keeps one .v2-project-meta per row and shows every approved why line in production', () => {
    const prevEnv = process.env.VERCEL_ENV;
    process.env.VERCEL_ENV = 'production';
    try {
      const { container } = render(<ProjectIndex />);
      const items = screen.getAllByRole('listitem');
      expect(items).toHaveLength(TOP_PROJECTS.length);
      expect(container.querySelectorAll('.v2-project-meta')).toHaveLength(TOP_PROJECTS.length);
      for (const p of TOP_PROJECTS) {
        const row = screen.getByTestId(`project-${p.id}`);
        expect(within(row).getByText(p.why)).toBeInTheDocument();
        expect(row.querySelector('.v2-project-why')).not.toBeNull();
        expect(within(row).queryByText(/draft/i)).toBeNull();
      }
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });
});

describe('LatestWriting (SIDE-48)', () => {
  it('shows the latest 3 posts, no dates, without the 2026-11-17 post', () => {
    render(<LatestWriting />);
    expect(LATEST_POSTS).toHaveLength(3);
    expect(LATEST_POSTS.map((p) => p.id)).not.toContain('2026-11-17-verified-banner');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(document.body.textContent).not.toMatch(/20\d\d|ago\b|\b\d+[dw]\b/);
    for (const p of LATEST_POSTS) expect(p.url).toMatch(/^https:\/\/www\.linkedin\.com\/feed\/update\//);
  });
});

describe('ActiveLife (About / off the clock)', () => {
  it('shows the six confirmed interests as a graphic grid, active first', () => {
    render(<ActiveLife />);
    const items = screen.getAllByRole('figure');
    expect(items).toHaveLength(6);
    const text = document.body.textContent!;
    for (const w of [/snowboard/i, /FPV/i, /cycling/i, /kayak/i, /games/i, /pets?/i]) expect(text).toMatch(w);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/active/i);
  });
});

describe('SiteFooter (SIDE-49)', () => {
  it('is minimal: name, email, LinkedIn, GitHub and the source repo', async () => {
    const ssrHtml = renderToStaticMarkup(<SiteFooter />);
    expect(ssrHtml).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(ssrHtml).toContain('href="mailto:"');

    render(<SiteFooter />);
    const f = screen.getByRole('contentinfo');
    const emailLink = within(f).getByRole('link', { name: /email/i });
    await waitFor(() =>
      expect(emailLink).toHaveAttribute('href', buildMailtoHref(decodeContactEmail())),
    );
    expect(within(f).getByRole('link', { name: /github/i })).toHaveAttribute('href', 'https://github.com/neobenjax');
    expect(within(f).getByRole('link', { name: /source/i })).toHaveAttribute('href', 'https://github.com/neobenjax/benjamin-sanchez-zebadua');
    expect(within(f).getAllByRole('link').length).toBeLessThanOrEqual(4);
  });

  it('shows the 2026 notice, approved end quote, no Personalize link, and no version or engine claims (T305)', () => {
    render(<SiteFooter />);
    const f = screen.getByRole('contentinfo');
    const text = f.textContent ?? '';
    expect(text).toContain('© 2026');
    expect(text).toContain('Found it. Built it. Shipped.');
    expect(text).not.toContain('Built step-by-step, in public.');
    expect(text).not.toMatch(/v1\.0|\bversion\b|\bengine\b/i);
    expect(within(f).queryByRole('link', { name: /personalize/i })).toBeNull();
    expect(within(f).getAllByRole('link').length).toBeLessThanOrEqual(4);
  });
});

describe('front page accessibility', () => {
  it('has no axe violations', async () => {
    const { container } = render(
      <ThemeProvider>
        <SiteNav />
        <main>
          <Hero />
          <BuildConsole />
          <ProjectIndex />
          <LatestWriting />
          <ActiveLife />
        </main>
        <SiteFooter />
      </ThemeProvider>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
