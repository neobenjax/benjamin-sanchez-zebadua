import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { axe } from 'vitest-axe';
import React from 'react';
import ProjectsPage from '@/app/projects/page';
import { TOP_PROJECTS } from '@/data/projects';
import { groupProjects } from '@/lib/projects';

const BANNED_WORDS =
  /\b(delve|testament|tapestry|pivotal|crucial|furthermore|subsequently|seamless|seamlessly|foster|synergy|multifaceted|spearheaded|leveraged|orchestrated|passionate about|robust|game-changer|paramount|imperative|inundated|ubiquitous|esoteric|discourse|paradigm|interplay|vibrant|underscores|highlights|allow me to|it is worth noting that|elevate|reimagined)\b/i;

function assertHeadingOrderNeverSkips(container: HTMLElement) {
  const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  expect(headings.length).toBeGreaterThan(0);
  let prevLevel = 0;
  for (const heading of headings) {
    const level = Number(heading.tagName.slice(1));
    if (prevLevel === 0) {
      expect(level).toBe(1);
    } else {
      expect(level, `heading <h${level}> skipped after <h${prevLevel}>`).toBeLessThanOrEqual(prevLevel + 1);
    }
    prevLevel = level;
  }
}

describe('ProjectsPage (us-014-ac1)', () => {
  it('renders grouped projects, valid headings, safe links, draft markers, and clean copy in non-production', async () => {
    const prevEnv = process.env.VERCEL_ENV;
    delete process.env.VERCEL_ENV;

    try {
      const { container } = render(<ProjectsPage />);
      const main = container.querySelector('main#main-content') as HTMLElement;
      expect(main).not.toBeNull();

      // Single h1
      const h1s = screen.getAllByRole('heading', { level: 1 });
      expect(h1s).toHaveLength(1);
      expect(h1s[0]).toHaveTextContent('Projects');

      // Group h2 titles in fixed order
      const h2s = within(main).getAllByRole('heading', { level: 2 });
      expect(h2s.map((h) => h.textContent?.trim())).toEqual(['Active', 'In progress']);

      // Heading levels never skip (h1 -> h2 -> h3)
      assertHeadingOrderNeverSkips(main);

      // Every TOP_PROJECTS entry appears once inside its expected group section
      const groups = groupProjects(TOP_PROJECTS);
      for (const group of groups) {
        const section = screen.getByTestId(`project-group-${group.id}`);
        expect(within(section).getAllByRole('listitem')).toHaveLength(group.projects.length);
        for (const p of group.projects) {
          const row = within(section).getByTestId(`project-${p.id}`);
          const nameHeading = within(row).getByRole('heading', { level: 3 });
          expect(nameHeading).toHaveTextContent(p.name);
          expect(within(row).getByText(p.why)).toBeInTheDocument();
          expect(within(row).getByText(p.status)).toBeInTheDocument();
          expect(within(row).getByText(p.stack.join(', '))).toBeInTheDocument();

          if (p.whyDraft) {
            expect(within(row).getByText('Why line is a draft')).toBeInTheDocument();
          } else {
            expect(within(row).queryByText('Why line is a draft')).toBeNull();
          }

          if (p.href) {
            const link = within(nameHeading).getByRole('link', { name: p.name });
            expect(link).toHaveAttribute('href', p.href);
            expect(link).toHaveAttribute('target', '_blank');
            expect(link.getAttribute('rel') ?? '').toContain('noopener');
          } else {
            expect(within(row).queryByRole('link')).toBeNull();
          }
        }
      }

      // mindbubble specifically has no link
      const mindbubbleRow = screen.getByTestId('project-mindbubble');
      expect(within(mindbubbleRow).queryByRole('link')).toBeNull();

      // No vercel.app link; the five project page slugs each have one /projects/<id> link and mindbubble has none
      const expectedPageSlugs = ['candata-mcp', 'eval-tools-for-agents', 'companion', 'nudgenode', 'skills'];
      for (const link of Array.from(container.querySelectorAll('a[href]'))) {
        const href = link.getAttribute('href') ?? '';
        expect(href).not.toContain('vercel.app');
      }
      for (const slug of expectedPageSlugs) {
        const row = screen.getByTestId(`project-${slug}`);
        const detailLinks = Array.from(row.querySelectorAll(`a[href="/projects/${slug}"]`));
        expect(detailLinks).toHaveLength(1);
      }
      expect(mindbubbleRow.querySelector('a[href^="/projects/"]')).toBeNull();

      // Copy lint: no em dash, no banned words
      const pageText = container.textContent ?? '';
      expect(pageText).not.toContain('\u2014');
      expect(pageText).not.toMatch(BANNED_WORDS);

      // Accessibility: zero axe violations
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });

  it('hides draft why lines and draft markers in production while keeping every project and confirmed why lines', async () => {
    const prevEnv = process.env.VERCEL_ENV;
    process.env.VERCEL_ENV = 'production';

    try {
      const { container } = render(<ProjectsPage />);
      const main = container.querySelector('main#main-content') as HTMLElement;
      expect(main).not.toBeNull();

      // Every project is still listed
      expect(within(main).getAllByRole('listitem')).toHaveLength(TOP_PROJECTS.length);

      for (const p of TOP_PROJECTS) {
        const row = screen.getByTestId(`project-${p.id}`);
        if (p.whyDraft) {
          expect(row.querySelector('.v2-project-why')).toBeNull();
          expect(within(row).queryByText(p.why)).toBeNull();
        } else {
          expect(within(row).getByText(p.why)).toBeInTheDocument();
        }
      }

      // Confirmed why lines are explicitly present
      for (const id of ['candata-mcp', 'eval-tools-for-agents']) {
        const project = TOP_PROJECTS.find((p) => p.id === id)!;
        expect(within(screen.getByTestId(`project-${id}`)).getByText(project.why)).toBeInTheDocument();
      }

      // No draft marker text anywhere in main
      expect(main.textContent ?? '').not.toMatch(/\bdraft\b/i);

      // Accessibility: zero axe violations in production
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  });
});
