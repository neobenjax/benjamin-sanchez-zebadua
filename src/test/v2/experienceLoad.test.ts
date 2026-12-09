// @vitest-environment jsdom
/**
 * Expected exports:
 * - src/lib/experience/load.ts:
 *   - ExperienceValidationError
 *   - parseExperience(yamlText: string, fileLabel?: string): ExperienceFile
 *   - loadExperience(opts?: { filePath?: string; fileLabel?: string }): ExperienceFile
 *   - showUnconfirmed(env?: NodeJS.ProcessEnv): boolean
 *   - sortRoles(roles: ExperienceRole[]): ExperienceRole[]
 *   - formatRoleDates(start: string | undefined, end: string): string
 *   - formatActingDates(acting: ExperienceActing): string
 *   - buildTimeline(data: ExperienceFile, env?: NodeJS.ProcessEnv): TimelineViewModel
 * - src/components/v2/ExperienceTimeline.tsx:
 *   - default export ExperienceTimeline({ roles, languages }: ExperienceTimelineProps)
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import {
  ExperienceValidationError,
  parseExperience,
  loadExperience,
  showUnconfirmed,
  sortRoles,
  formatRoleDates,
  formatActingDates,
  buildTimeline,
} from '@/lib/experience/load';
import type { ExperienceRole } from '@/lib/experience/schema';
import ExperienceTimeline from '@/components/v2/ExperienceTimeline';

const FIXTURES_DIR = path.join(process.cwd(), 'src/test/fixtures/experience');

function readFixture(name: string): string {
  return fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
}

describe('experienceLoad', () => {
  it('wraps YAML syntax errors with the file label', () => {
    const brokenYaml = 'version: 1\nroles:\n  - id: [unclosed\n';
    let caught: unknown;
    try {
      parseExperience(brokenYaml, 'content/experience/broken.yaml');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ExperienceValidationError);
    expect((caught as Error).message).toContain('content/experience/broken.yaml');
  });

  it('rejects YAML aliases with a readable ExperienceValidationError', () => {
    const aliasYaml = `version: 1
roles:
  - id: role-one
    title: &t "Developer"
    company: "Acme"
    end: "2024-01"
    nature: employment
  - id: role-two
    title: *t
    company: "Beta"
    end: "2024-02"
    nature: employment
`;
    let caught: unknown;
    try {
      parseExperience(aliasYaml, 'content/experience/fixture.yaml');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ExperienceValidationError);
    expect((caught as Error).message).toContain('content/experience/fixture.yaml');
    expect((caught as Error).message).toMatch(/alias/i);
  });

  it('loadExperience throws ExperienceValidationError without the machine path when the file cannot be read', () => {
    const missingPath = path.join(FIXTURES_DIR, 'does-not-exist-12345.yaml');
    let caught: unknown;
    try {
      loadExperience({ filePath: missingPath, fileLabel: 'content/experience/missing.yaml' });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ExperienceValidationError);
    const msg = (caught as Error).message;
    expect(msg).toBe(
      'content/experience/missing.yaml could not be read. Check that the file exists.\nFix the file and build again.',
    );
    expect(msg).not.toContain(missingPath);
  });

  it('loadExperience loads a fixture file from disk when filePath is given', () => {
    const data = loadExperience({
      filePath: path.join(FIXTURES_DIR, 'valid-a.yaml'),
      fileLabel: 'valid-a.yaml',
    });
    expect(data.version).toBe(1);
    expect(data.roles).toHaveLength(2);
  });

  it('sorts roles: end "present" first, then end descending, then start descending (missing start last among equals)', () => {
    const base: Omit<ExperienceRole, 'id' | 'start' | 'end'> = {
      title: 'Dev',
      company: 'Co',
      nature: 'employment',
      confirm: true,
      achievements: [],
      skills: [],
      links: [],
    };
    const input: ExperienceRole[] = [
      { ...base, id: 'older', start: '2018-01', end: '2020-05' },
      { ...base, id: 'present-no-start', start: undefined, end: 'present' },
      { ...base, id: 'newer-ended', start: '2021-01', end: '2024-10' },
      { ...base, id: 'present-with-start', start: '2022-03', end: 'present' },
      { ...base, id: 'same-end-earlier-start', start: '2019-01', end: '2024-10' },
    ];
    const sorted = sortRoles(input).map((r) => r.id);
    expect(sorted).toEqual([
      'present-with-start',
      'present-no-start',
      'newer-ended',
      'same-end-earlier-start',
      'older',
    ]);
  });

  it('formats role and acting dates without en dashes', () => {
    const enDash = String.fromCharCode(0x2013);
    const closed = formatRoleDates('2019-10', '2024-10');
    expect(closed).toBe('Oct 2019 to Oct 2024');
    expect(closed).not.toContain(enDash);

    expect(formatRoleDates('2022-03', 'present')).toBe('Mar 2022 to present');
    expect(formatRoleDates(undefined, 'present')).toBe('In progress');

    const approxActing = formatActingDates({
      title: 'Jr Tech Lead',
      start: '2020-03',
      end: '2022-02',
      approximate: true,
    });
    expect(approxActing).toBe('about Mar 2020 to Feb 2022');
    expect(approxActing).not.toContain(enDash);

    const exactActing = formatActingDates({
      title: 'Tech Lead',
      start: '2023-05',
      end: '2024-10',
      approximate: false,
    });
    expect(exactActing).toBe('May 2023 to Oct 2024');
  });

  it('showUnconfirmed(env) is true ONLY when NODE_ENV === "development"', () => {
    expect(showUnconfirmed({ NODE_ENV: 'development' } as NodeJS.ProcessEnv)).toBe(true);
    expect(showUnconfirmed({ NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toBe(false);
    expect(showUnconfirmed({ NODE_ENV: 'test' } as NodeJS.ProcessEnv)).toBe(false);
    expect(showUnconfirmed({} as NodeJS.ProcessEnv)).toBe(false);
  });

  it('us-019-ac3: hides confirm:false achievements and confirm:false roles outside development', () => {
    const data = parseExperience(readFixture('mixed-confirm.yaml'), 'mixed-confirm.yaml');

    const prodView = buildTimeline(data, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    expect(prodView.roles).toHaveLength(1);
    expect(prodView.roles[0].id).toBe('confirmed-role');
    expect(prodView.roles[0].leadResult?.text).toBe('Automated nightly schema checks for core APIs.');
    expect(prodView.roles[0].remainingAchievements).toHaveLength(0);

    const devView = buildTimeline(data, { NODE_ENV: 'development' } as NodeJS.ProcessEnv);
    expect(devView.roles).toHaveLength(2);
    const stealth = devView.roles.find((r) => r.id === 'unconfirmed-role');
    expect(stealth?.confirmed).toBe(false);
    const confirmedRole = devView.roles.find((r) => r.id === 'confirmed-role');
    expect(confirmedRole?.remainingAchievements.some((a) => !a.confirmed)).toBe(true);
    expect('source' in (confirmedRole?.remainingAchievements[0] ?? {})).toBe(false);
    expect('metric' in (confirmedRole?.remainingAchievements[0] ?? {})).toBe(false);

    const validA = parseExperience(readFixture('valid-a.yaml'), 'valid-a.yaml');
    const validAView = buildTimeline(validA, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    const northstar = validAView.roles.find((r) => r.id === 'northstar-labs');
    const leadResult = northstar?.leadResult;
    expect(leadResult).toBeDefined();
    if (leadResult) {
      expect('source' in leadResult).toBe(false);
      expect('metric' in leadResult).toBe(false);
    }
  });

  it('hides confirm:false languages in production and shows them in development', () => {
    const yaml = `version: 1
roles: []
languages:
  - name: French
    level: Introductory
    confirm: false
`;
    const data = parseExperience(yaml, 'lang-draft.yaml');
    const prodView = buildTimeline(data, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    expect(prodView.roles).toHaveLength(0);
    expect(prodView.languages).toHaveLength(0);
    const { container } = render(
      React.createElement(ExperienceTimeline, { roles: prodView.roles, languages: prodView.languages }),
    );
    expect(container.querySelector('.v2-xp-languages')).toBeNull();

    const devView = buildTimeline(data, { NODE_ENV: 'development' } as NodeJS.ProcessEnv);
    expect(devView.languages).toHaveLength(1);
    expect(devView.languages[0].name).toBe('French');
  });

  it('us-019-ac1: loads valid-a.yaml then valid-b.yaml through the same loader and ExperienceTimeline with no code change', () => {
    const dataA = parseExperience(readFixture('valid-a.yaml'), 'valid-a.yaml');
    const viewA = buildTimeline(dataA, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    const { unmount } = render(
      React.createElement(ExperienceTimeline, { roles: viewA.roles, languages: viewA.languages }),
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Staff Platform Engineer' })).toBeInTheDocument();
    expect(screen.getAllByText(/Northstar Labs/)[0]).toBeInTheDocument();
    expect(screen.getByText('Cut CI pipeline wait time by 40% across 12 services.')).toBeInTheDocument();
    unmount();

    const dataB = parseExperience(readFixture('valid-b.yaml'), 'valid-b.yaml');
    const viewB = buildTimeline(dataB, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    render(React.createElement(ExperienceTimeline, { roles: viewB.roles, languages: viewB.languages }));
    expect(screen.queryByText(/Northstar Labs/)).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Principal Backend Developer' })).toBeInTheDocument();
    expect(screen.getAllByText(/Harbor Systems/)[0]).toBeInTheDocument();
    expect(screen.getByText('Reduced reconciliation errors by 25% after rewriting the settlement worker.')).toBeInTheDocument();
  });
});
