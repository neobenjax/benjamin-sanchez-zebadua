import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import ProjectsPage, { metadata as projectsMeta } from '@/app/projects/page';
import ArticlesPage, { metadata as articlesMeta } from '@/app/articles/page';
import ExperiencePage, { metadata as experienceMeta } from '@/app/experience/page';
import AboutPage, { metadata as aboutMeta } from '@/app/about/page';
import { TOP_PROJECTS } from '@/data/projects';
import { LATEST_POSTS } from '@/data/posts';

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
      for (const p of TOP_PROJECTS.filter((proj) => proj.whyDraft)) {
        const row = screen.getByTestId(`project-${p.id}`);
        expect(row.querySelector('.v2-project-why')).toBeNull();
      }
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });

  it('/articles renders h1 Articles and one item per LATEST_POSTS entry with its link', () => {
    const { container } = render(<ArticlesPage />);
    assertCommonPageRules(container, 'Articles');

    const main = container.querySelector('main#main-content') as HTMLElement;
    const articles = within(main).getAllByRole('article');
    expect(articles).toHaveLength(LATEST_POSTS.length);
    for (const post of LATEST_POSTS) {
      const link = within(main)
        .getAllByRole('link')
        .find((a) => a.getAttribute('href') === post.url);
      expect(link, `expected link to ${post.url}`).toBeDefined();
    }
  });

  it('/experience renders h1 Experience, an honest being-built note, and a link home', () => {
    const { container } = render(<ExperiencePage />);
    assertCommonPageRules(container, 'Experience');

    const main = container.querySelector('main#main-content') as HTMLElement;
    expect(main.textContent).toMatch(/being built|in progress/i);
    const homeLink = within(main)
      .getAllByRole('link')
      .find((a) => a.getAttribute('href') === '/');
    expect(homeLink).toBeDefined();
  });

  it('/about renders h1 About, an honest being-built note, and a link home', () => {
    const { container } = render(<AboutPage />);
    assertCommonPageRules(container, 'About');

    const main = container.querySelector('main#main-content') as HTMLElement;
    expect(main.textContent).toMatch(/being built|in progress/i);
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
