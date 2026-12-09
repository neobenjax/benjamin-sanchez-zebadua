import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import ProjectsPage, { metadata as projectsMeta } from '@/app/projects/page';
import ArticlesPage, { metadata as articlesMeta } from '@/app/articles/page';
import ExperiencePage, { metadata as experienceMeta } from '@/app/experience/page';
import AboutPage, { metadata as aboutMeta } from '@/app/about/page';
import { TOP_PROJECTS } from '@/data/projects';
import { LATEST_POSTS } from '@/data/posts';
import { loadArticleIndex } from '@/lib/articles';
import { loadExperience, buildTimeline } from '@/lib/experience/load';
import path from 'node:path';

function assertCommonPageRules(container: HTMLElement, expectedH1: string) {
  const headings = screen.getAllByRole('heading', { level: 1 });
  expect(headings).toHaveLength(1);
  expect(headings[0]).toHaveTextContent(expectedH1);

  const main = container.querySelector('main#main-content');
  expect(main).not.toBeNull();
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();

  const text = container.textContent ?? '';
  expect(text).not.toMatch(/\blorem\b/i);
  expect(text).not.toContain('\u2014');
}

describe('v2 route pages (D-038)', () => {
  it('/projects renders h1 Projects, all TOP_PROJECTS items, and honors visibleWhy in production', () => {
    const { container, unmount } = render(<ProjectsPage />);
    assertCommonPageRules(container, 'Projects');

    const main = container.querySelector('main#main-content') as HTMLElement;
    const items = within(main).getAllByRole('listitem');
    expect(items).toHaveLength(TOP_PROJECTS.length);
    unmount();

    const prevEnv = process.env.VERCEL_ENV;
    process.env.VERCEL_ENV = 'production';
    try {
      const prod = render(<ProjectsPage />);
      const prodMain = prod.container.querySelector('main#main-content') as HTMLElement;
      expect(within(prodMain).getAllByRole('listitem')).toHaveLength(TOP_PROJECTS.length);
      expect(prodMain.querySelectorAll('.v2-project-meta')).toHaveLength(TOP_PROJECTS.length);
      for (const p of TOP_PROJECTS) {
        const row = screen.getByTestId(`project-${p.id}`);
        expect(row.querySelector('.v2-project-why')).not.toBeNull();
        expect(within(row).getByText(p.why)).toBeInTheDocument();
        expect(within(row).queryByText(/draft/i)).toBeNull();
      }
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });

  it('/articles renders h1 Articles and one row per index entry, newest first, with its link (us-016-ac1)', () => {
    const { container } = render(<ArticlesPage />);
    assertCommonPageRules(container, 'Articles');

    const entries = loadArticleIndex(path.join(process.cwd(), 'content/articles'), LATEST_POSTS);
    const main = container.querySelector('main#main-content') as HTMLElement;
    const list = within(main).getByRole('list', { name: /newest first/i });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(entries.length);

    rows.forEach((row, i) => {
      const entry = entries[i];
      const link = within(row).getByRole('link');
      expect(link.getAttribute('href'), entry.slug).toBe(entry.href);
      expect(link).toHaveTextContent(entry.title);
      expect(row.getAttribute('data-date'), entry.slug).toBe(entry.date);
      expect(row.querySelector('time'), entry.slug).toBeNull();
      expect(row.getAttribute('data-source'), entry.slug).toBe(entry.source);
      if (entry.external) {
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toContain('noopener');
      } else {
        expect(link.getAttribute('target')).toBeNull();
      }
    });

    // LinkedIn posts first, revamped older site posts last.
    expect(rows[0].getAttribute('data-source')).toBe('linkedin');
    expect(rows[rows.length - 1].getAttribute('data-source')).toBe('site');
  });

  it('/articles names the source in plain text (site or LinkedIn), not in chips, and shows no counts', () => {
    const { container } = render(<ArticlesPage />);
    const main = container.querySelector('main#main-content') as HTMLElement;
    const rows = within(main).getAllByRole('listitem');
    for (const row of rows) {
      const source = row.querySelector('.v2-article-source');
      expect(source).not.toBeNull();
      expect(source?.textContent).toBe(row.getAttribute('data-source') === 'linkedin' ? 'LinkedIn' : 'This site');
    }
    expect(main.textContent ?? '').not.toMatch(/\b\d[\d,]*\s*(likes|reactions|comments|views)\b/i);
    expect(container.innerHTML).not.toMatch(/licdn\.com/i);
  });

  it('/experience renders h1 Experience and the timeline list with one item per visible role', () => {
    const { container } = render(<ExperiencePage />);
    assertCommonPageRules(container, 'Experience');

    const main = container.querySelector('main#main-content') as HTMLElement;
    expect(main.textContent).not.toMatch(/being built/i);

    const view = buildTimeline(loadExperience(), process.env);
    const list = main.querySelector('ol.v2-xp');
    if (view.roles.length === 0) {
      // Experience data is still draft (Q-E0..Q-E6): the page says so plainly and shows no list.
      expect(list).toBeNull();
      expect(main.textContent).toContain('No roles to show yet.');
      return;
    }
    expect(list).not.toBeNull();
    const roleItems = Array.from(list!.children).filter((el) => el.tagName === 'LI');
    expect(roleItems).toHaveLength(view.roles.length);
  });

  it('/about renders h1 About, the three sections, no being-built note, and a link home (SIDE 56)', () => {
    const { container } = render(<AboutPage />);
    assertCommonPageRules(container, 'About');

    const main = container.querySelector('main#main-content') as HTMLElement;
    expect(main.textContent).not.toMatch(/being built/i);
    expect(within(main).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'From Mexico to Canada',
      'How I work',
      'Off the clock',
    ]);
    const homeLink = within(main)
      .getAllByRole('link')
      .find((a) => a.getAttribute('href') === '/');
    expect(homeLink).toBeDefined();
  });

  it('exports per-route canonical, OpenGraph url/title, and noindex only on stub routes', () => {
    const cases = [
      { route: '/projects', meta: projectsMeta, stub: false },
      { route: '/articles', meta: articlesMeta, stub: false },
      { route: '/experience', meta: experienceMeta, stub: true },
      { route: '/about', meta: aboutMeta, stub: true },
    ] as const;

    for (const { route, meta, stub } of cases) {
      expect(meta.alternates?.canonical, `${route} canonical`).toBe(route);
      expect(meta.openGraph?.url, `${route} openGraph.url`).toBe(route);
      expect(meta.openGraph?.title, `${route} openGraph.title`).toBe(meta.title);

      if (stub) {
        expect(meta.robots, `${route} robots`).toEqual({ index: false, follow: true });
      } else {
        const robots = meta.robots;
        if (robots && typeof robots === 'object' && 'index' in robots) {
          expect(robots.index, `${route} must not be noindex`).not.toBe(false);
        }
      }
    }
  });
});
