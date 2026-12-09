// @vitest-environment jsdom
/**
 * Expected exports for the implementer:
 *
 * 1. src/lib/experience/load.ts:
 *    - buildTimeline(data: ExperienceFile, env?: NodeJS.ProcessEnv): TimelineViewModel
 *    - TimelineRoleView:
 *      {
 *        id: string;
 *        title: string;
 *        company: string;
 *        location?: string;
 *        dateRange: string;
 *        nature: 'employment' | 'open-source' | 'education';
 *        natureLabel?: string;
 *        confirmed: boolean;
 *        leadResult?: { text: string; confirmed: boolean };
 *        summary?: string;
 *        acting: { label: string; dateRange: string }[];
 *        remainingAchievements: { text: string; confirmed: boolean }[];
 *        skills: string[];
 *        links: { label: string; href: string }[];
 *        hasDetails: boolean;
 *      }
 *    - TimelineViewModel: { roles: TimelineRoleView[]; languages: ExperienceLanguage[] } // { name; level; confirm }
 *
 * 2. src/components/v2/ExperienceTimeline.tsx:
 *    - export interface ExperienceTimelineProps { roles: TimelineRoleView[]; languages?: ExperienceLanguage[] }
 *    - export default function ExperienceTimeline({ roles, languages }: ExperienceTimelineProps)
 *      Server-safe presentational component taking only already-filtered view data.
 *
 * 3. src/app/experience/page.tsx:
 *    - export default function ExperiencePage()
 */
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { axe } from 'vitest-axe';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import ExperienceTimeline from '@/components/v2/ExperienceTimeline';
import ExperiencePage from '@/app/experience/page';
import { parseExperience, buildTimeline } from '@/lib/experience/load';
import type { TimelineRoleView } from '@/lib/experience/load';

const BANNED_WORDS =
  /\b(delve|testament|tapestry|pivotal|crucial|furthermore|subsequently|seamless|seamlessly|foster|synergy|multifaceted|spearheaded|leveraged|orchestrated|passionate about|robust|game-changer|paramount|imperative|inundated|ubiquitous|esoteric|discourse|paradigm|interplay|vibrant|underscores|highlights|allow me to|it is worth noting that|elevate|reimagined)\b/i;

const FIXTURES_DIR = path.join(process.cwd(), 'src/test/fixtures/experience');

function readFixture(name: string): string {
  return fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
}

describe('ExperienceTimeline component', () => {
  it('renders ordered list, 7-second scan with one result, details only when content exists, safe links, languages, and zero axe violations', async () => {
    const data = parseExperience(readFixture('valid-a.yaml'), 'valid-a.yaml');
    const view = buildTimeline(data, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);

    const { container } = render(<ExperienceTimeline roles={view.roles} languages={view.languages} />);

    const list = container.querySelector('ol.v2-xp');
    expect(list).not.toBeNull();

    const items = within(list as HTMLElement).getAllByRole('listitem');
    // Only top-level role items in ol.v2-xp (inner ul inside details also has listitem)
    const roleItems = Array.from(list!.children).filter((el) => el.tagName === 'LI');
    expect(roleItems).toHaveLength(view.roles.length);
    expect(items.length).toBeGreaterThanOrEqual(view.roles.length);

    // One h2 per visible role
    const h2s = screen.getAllByRole('heading', { level: 2 });
    expect(h2s).toHaveLength(view.roles.length);

    // First role: Northstar Labs has lead result outside details, and remaining achievement ONLY inside details
    const northstarLi = roleItems[0] as HTMLElement;
    expect(within(northstarLi).getByText('Cut CI pipeline wait time by 40% across 12 services.')).toBeInTheDocument();

    const details = northstarLi.querySelector('details.v2-xp-more');
    expect(details).not.toBeNull();
    expect(details!.querySelector('summary')).toHaveTextContent('More about Staff Platform Engineer at Northstar Labs');
    expect(within(details as HTMLElement).getByText(/Standardized deployment templates/)).toBeInTheDocument();

    // Remaining achievement must not appear outside details
    const cloneWithoutDetails = northstarLi.cloneNode(true) as HTMLElement;
    cloneWithoutDetails.querySelector('details')?.remove();
    expect(cloneWithoutDetails.textContent ?? '').not.toContain('Standardized deployment templates');

    // Links have target="_blank" and rel containing noopener
    const links = within(northstarLi).getAllByRole('link');
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel') ?? '').toContain('noopener');
    }

    // Languages line
    expect(screen.getByText('Languages: French (Introductory)')).toBeInTheDocument();

    // No "Not confirmed yet" in production view
    expect(container.textContent ?? '').not.toContain('Not confirmed yet');

    // No em dash or en dash, no banned words
    const text = container.textContent ?? '';
    expect(text).not.toContain(String.fromCharCode(0x2014));
    expect(text).not.toContain(String.fromCharCode(0x2013));
    expect(text).not.toMatch(BANNED_WORDS);

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('omits <details> when a role has no summary, acting titles, remaining achievements, skills, or links', () => {
    const bareRole: TimelineRoleView = {
      id: 'bare-role',
      title: 'Developer',
      company: 'Solo Co',
      dateRange: 'Jan 2023 to Jan 2024',
      nature: 'employment',
      confirmed: true,
      leadResult: { text: 'Shipped v1.', confirmed: true },
      acting: [],
      remainingAchievements: [],
      skills: [],
      links: [],
      hasDetails: false,
    };

    const { container } = render(<ExperienceTimeline roles={[bareRole]} />);
    expect(container.querySelector('details')).toBeNull();
  });

  it('shows "Not confirmed yet" flag with a separator only on unconfirmed items (development mode)', () => {
    const data = parseExperience(readFixture('mixed-confirm.yaml'), 'mixed-confirm.yaml');
    const devView = buildTimeline(data, { NODE_ENV: 'development' } as NodeJS.ProcessEnv);

    render(<ExperienceTimeline roles={devView.roles} languages={devView.languages} />);

    const confirmedLi = screen.getByTestId('xp-role-confirmed-role');
    const confirmedMeta = confirmedLi.querySelector('.v2-xp-meta') as HTMLElement;
    expect(within(confirmedMeta).queryByText('Not confirmed yet')).toBeNull();
    const confirmedLead = confirmedLi.querySelector('.v2-xp-result') as HTMLElement;
    expect(within(confirmedLead).queryByText('Not confirmed yet')).toBeNull();
    const confirmedDetailsAch = confirmedLi.querySelector('.v2-xp-achievements') as HTMLElement;
    expect(within(confirmedDetailsAch).getByText('Not confirmed yet')).toBeInTheDocument();

    const unconfirmedLi = screen.getByTestId('xp-role-unconfirmed-role');
    const unconfirmedMeta = unconfirmedLi.querySelector('.v2-xp-meta') as HTMLElement;
    expect(within(unconfirmedMeta).getByText('Not confirmed yet')).toBeInTheDocument();
    expect(unconfirmedMeta.textContent).toContain(' / Not confirmed yet');
    const unconfirmedDetailsAch = unconfirmedLi.querySelector('.v2-xp-achievements') as HTMLElement;
    expect(within(unconfirmedDetailsAch).getByText('Not confirmed yet')).toBeInTheDocument();
  });

  it('shows "Not confirmed yet" flag with a separator only on unconfirmed languages (development mode)', () => {
    const yaml = `version: 1
roles: []
languages:
  - name: English
    level: Native
    confirm: true
  - name: French
    level: Introductory
    confirm: false
`;
    const data = parseExperience(yaml, 'lang-mixed.yaml');
    const devView = buildTimeline(data, { NODE_ENV: 'development' } as NodeJS.ProcessEnv);

    const { container } = render(<ExperienceTimeline roles={devView.roles} languages={devView.languages} />);
    const langPara = container.querySelector('.v2-xp-languages') as HTMLElement;
    expect(langPara).not.toBeNull();
    expect(langPara.textContent).toBe('Languages: English (Native), French (Introductory) / Not confirmed yet');
    const draftFlags = within(langPara).getAllByText('Not confirmed yet');
    expect(draftFlags).toHaveLength(1);
    expect(draftFlags[0]).toHaveClass('v2-draft');
  });

  it('renders plain empty state sentence when roles list is empty and passes axe', async () => {
    const { container } = render(<ExperienceTimeline roles={[]} />);
    expect(screen.getByText('No roles to show yet.')).toBeInTheDocument();
    expect(container.querySelector('ol.v2-xp')).toBeNull();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders open-source role meta as "Open source" and never contains "unpaid"', () => {
    const data = parseExperience(readFixture('valid-a.yaml'), 'valid-a.yaml');
    const view = buildTimeline(data, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    const openSourceRole = view.roles.find((r) => r.nature === 'open-source');
    expect(openSourceRole).toBeDefined();
    expect(openSourceRole?.natureLabel).toBe('Open source');
    expect(openSourceRole?.natureLabel).not.toMatch(/unpaid/i);

    render(<ExperienceTimeline roles={view.roles} languages={view.languages} />);
    const roleLi = screen.getByTestId(`xp-role-${openSourceRole!.id}`);
    const meta = roleLi.querySelector('.v2-xp-meta') as HTMLElement;
    expect(meta.textContent).toContain('Open source');
    expect(meta.textContent).not.toMatch(/unpaid/i);
  });
});

describe('ExperiencePage', () => {
  it('renders a single h1 "Experience", main#main-content, footer, clean copy, and zero axe violations', async () => {
    const { container } = render(<ExperiencePage />);

    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent('Experience');

    expect(container.querySelector('main#main-content')).not.toBeNull();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    const text = container.textContent ?? '';
    expect(text).not.toContain(String.fromCharCode(0x2014));
    expect(text).not.toContain(String.fromCharCode(0x2013));
    expect(text).not.toMatch(BANNED_WORDS);

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
