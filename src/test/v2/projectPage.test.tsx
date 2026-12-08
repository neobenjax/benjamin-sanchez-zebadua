import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { axe } from 'vitest-axe';

const notFoundMock = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});

vi.mock('next/navigation', () => ({
  notFound: () => notFoundMock(),
}));

import { TOP_PROJECTS } from '@/data/projects';
import { visibleWhy } from '@/lib/projects';
import ProjectPage, { generateStaticParams, generateMetadata } from '@/app/projects/[slug]/page';

beforeEach(() => {
  notFoundMock.mockClear();
});

describe('ProjectPage (/projects/[slug])', () => {
  it('generateStaticParams returns the five project page slugs', () => {
    expect(generateStaticParams()).toEqual([
      { slug: 'candata-mcp' },
      { slug: 'eval-tools-for-agents' },
      { slug: 'companion' },
      { slug: 'nudgenode' },
      { slug: 'skills' },
    ]);
  });

  it('generateMetadata sets title, description, canonical, and openGraph url', async () => {
    const prevEnv = process.env.VERCEL_ENV;
    delete process.env.VERCEL_ENV;

    try {
      const meta = await generateMetadata({ params: Promise.resolve({ slug: 'companion' }) });
      expect(meta.title).toBe('companion | Projects | Benjamin Sanchez Zebadua');
      expect(meta.alternates?.canonical).toBe('/projects/companion');
      expect(meta.openGraph?.url).toBe('/projects/companion');
      expect(meta.openGraph?.title).toBe('companion | Projects | Benjamin Sanchez Zebadua');
      expect(typeof meta.description).toBe('string');
      expect((meta.description ?? '').length).toBeGreaterThan(0);
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });

  it('renders companion README page with h1, back link, GitHub link, commit note, raw hero image, no License heading, and zero axe violations', async () => {
    const prevEnv = process.env.VERCEL_ENV;
    delete process.env.VERCEL_ENV;

    try {
      const ui = await ProjectPage({ params: Promise.resolve({ slug: 'companion' }) });
      const { container } = render(ui);

      const main = container.querySelector('main#main-content') as HTMLElement;
      expect(main).not.toBeNull();

      const h1s = screen.getAllByRole('heading', { level: 1 });
      expect(h1s).toHaveLength(1);
      expect(h1s[0]).toHaveTextContent('companion');

      const backLink = within(main).getByRole('link', { name: 'All projects' });
      expect(backLink).toHaveAttribute('href', '/projects');

      const githubLink = within(main).getByRole('link', { name: 'Source on GitHub' });
      expect(githubLink).toHaveAttribute('href', 'https://github.com/neobenjax/companion');
      expect(githubLink).toHaveAttribute('target', '_blank');
      expect(githubLink.getAttribute('rel') ?? '').toContain('noopener');

      const sourceNote = container.querySelector('.v2-project-source');
      expect(sourceNote?.textContent ?? '').toMatch(/synced at commit [0-9a-f]{7}\./i);

      const article = within(main).getByRole('article', { name: 'Project notes' });
      expect(article.textContent ?? '').toContain('Key Features');
      expect(article.querySelector('h1')).toBeNull();

      const heroImg = article.querySelector('img');
      expect(heroImg).not.toBeNull();
      expect(heroImg?.getAttribute('src')).toBe(
        'https://raw.githubusercontent.com/neobenjax/companion/main/frontend/src/assets/hero.png',
      );

      for (const heading of Array.from(article.querySelectorAll('h1, h2, h3, h4, h5, h6'))) {
        expect(heading.textContent ?? '').not.toMatch(/\blicen[cs](?:e|ing)\b/i);
      }

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });

  it('in production, shows the why line only when visibleWhy allows it (drafts hidden) and passes axe', async () => {
    const prevEnv = process.env.VERCEL_ENV;
    process.env.VERCEL_ENV = 'production';

    try {
      for (const { slug } of generateStaticParams()) {
        const project = TOP_PROJECTS.find((p) => p.id === slug)!;
        const why = visibleWhy(project, { VERCEL_ENV: 'production' });
        const ui = await ProjectPage({ params: Promise.resolve({ slug }) });
        const { container, unmount } = render(ui);

        const lead = container.querySelector('.v2-page-lead');
        const meta = await generateMetadata({ params: Promise.resolve({ slug }) });
        if (why) {
          expect(lead?.textContent, slug).toBe(why.text);
          expect(meta.description, slug).toBe(why.text);
        } else {
          expect(lead, slug).toBeNull();
          expect(meta.description, slug).toBe(`Project notes for ${project.name}.`);
        }
        expect(container.textContent ?? '', slug).not.toMatch(/why line is a draft/i);

        const results = await axe(container);
        expect(results).toHaveNoViolations();
        unmount();
      }
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });

  it('renders an override page (eval-tools-for-agents) with the override body, an honest source note, and zero axe violations', async () => {
    const ui = await ProjectPage({ params: Promise.resolve({ slug: 'eval-tools-for-agents' }) });
    const { container } = render(ui);
    const main = container.querySelector('main#main-content') as HTMLElement;
    const article = main.querySelector('article.v2-readme') as HTMLElement;
    expect(article).not.toBeNull();
    // The override body is rendered, not the contributor README.
    expect(within(article).getByRole('heading', { name: 'The three gates' })).toBeInTheDocument();
    expect(article.textContent).not.toMatch(/Contract the next change must keep/);
    expect(main.querySelector('.v2-project-source')?.textContent).toMatch(
      /^Written for this site from the repository at commit b9370f8\. The full README is on GitHub\.$/,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('calls notFound for unknown or non-page slugs like mindbubble', async () => {
    await expect(ProjectPage({ params: Promise.resolve({ slug: 'nope' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalledTimes(1);

    await expect(ProjectPage({ params: Promise.resolve({ slug: 'mindbubble' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalledTimes(2);
  });
});
