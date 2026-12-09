// @vitest-environment node
/**
 * Expected exports:
 * - src/lib/experience/rules.ts:
 *   - RuleProblem { path: string; message: string }
 *   - validateExperienceRules(data: ExperienceFile): RuleProblem[]
 * - src/lib/experience/load.ts:
 *   - parseExperience(yamlText: string, fileLabel?: string): ExperienceFile
 *   - ExperienceValidationError
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { ExperienceFile, ExperienceRole } from '@/lib/experience/schema';
import { validateExperienceRules } from '@/lib/experience/rules';
import { parseExperience, ExperienceValidationError } from '@/lib/experience/load';

const FIXTURES_DIR = path.join(process.cwd(), 'src/test/fixtures/experience');

function makeRole(overrides: Partial<ExperienceRole> = {}): ExperienceRole {
  return {
    id: 'acme-dev',
    title: 'Software Developer',
    company: 'Acme Inc',
    start: '2021-01',
    end: '2023-06',
    nature: 'employment',
    confirm: true,
    achievements: [],
    skills: [],
    links: [],
    ...overrides,
  };
}

function makeFile(
  roles: ExperienceRole[],
  languages?: { name: string; level: string; confirm?: boolean }[],
): ExperienceFile {
  return {
    version: 1,
    roles,
    ...(languages ? { languages: languages.map((l) => ({ confirm: true, ...l })) } : {}),
  };
}

describe('Experience rules R1..R8', () => {
  it('us-019-ac2: R1 rejects "Product Manager" (case-insensitive) in title, achievement, skill, acting title, and to-confirm item, and formats ExperienceValidationError', () => {
    const passing = makeFile([
      makeRole({
        title: 'Product Owner',
        achievements: [{ text: 'Worked with the Product Owner on backlog priorities.', confirm: true }],
        skills: ['Product Ownership'],
      }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    // In title (via fixture)
    const pmYaml = fs.readFileSync(path.join(FIXTURES_DIR, 'invalid-product-manager.yaml'), 'utf8');
    let caught: unknown;
    try {
      parseExperience(pmYaml, 'content/experience/experience.yaml');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ExperienceValidationError);
    const msg = (caught as Error).message;
    expect(msg).toContain('content/experience/experience.yaml is not valid (1 problem):');
    expect(msg).toContain('  - roles[0].title: "Product Manager" is not allowed. Use "Product Owner".');
    expect(msg).toContain('Fix the file and build again.');

    // Case-insensitive inside achievement, skill, acting title, and to-confirm item
    const failing = makeFile([
      makeRole({
        id: 'pm-variants',
        acting: [{ title: 'Acting product manager', start: '2022-01', end: '2022-06' }],
        achievements: [
          { text: 'Coordinated with PRODUCT MANAGER on releases.', confirm: true },
          { text: 'Shadowed a Product manager during discovery.', confirm: false },
        ],
        skills: ['product manager'],
      }),
    ]);
    const problems = validateExperienceRules(failing);
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('roles[0].acting[0].title');
    expect(paths).toContain('roles[0].achievements[0].text');
    expect(paths).toContain('roles[0].achievements[1].text');
    expect(paths).toContain('roles[0].skills[0]');
    for (const p of problems) {
      expect(p.message).toBe('"Product Manager" is not allowed. Use "Product Owner".');
    }
  });

  it('formats multi-problem ExperienceValidationError header and path prefixes accurately', () => {
    const multiYaml = `version: 1
roles:
  - id: role-one
    title: "Product Manager"
    company: "Acme"
    start: "2022-01"
    end: "2023-01"
    nature: employment
    achievements: []
    skills: []
    links: []
  - id: role-two
    title: "Developer"
    company: "Beta"
    start: "2023-02"
    end: "2024-01"
    nature: employment
    achievements:
      - text: "Improved API latency by 40%."
        confirm: true
    skills: []
    links: []
`;
    let caught: unknown;
    try {
      parseExperience(multiYaml, 'content/experience/experience.yaml');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ExperienceValidationError);
    const lines = (caught as Error).message.split('\n');
    expect(lines[0]).toBe('content/experience/experience.yaml is not valid (2 problems):');
    expect(lines[1]).toBe('  - roles[0].title: "Product Manager" is not allowed. Use "Product Owner".');
    expect(lines[2]).toMatch(/^ {2}- roles\[1\]\.achievements\[0\]\.source:/);
    expect(lines[lines.length - 1]).toBe('Fix the file and build again.');
  });

  it('R2 enforces BBVA exact title "Senior Software Developer" and acting titles only "Jr Tech Lead" or "Tech Lead"', () => {
    const passing = makeFile([
      makeRole({
        id: 'bbva',
        company: 'BBVA',
        title: 'Senior Software Developer',
        acting: [
          { title: 'Jr Tech Lead', start: '2020-03', end: '2022-02', approximate: true },
          { title: 'Tech Lead', start: '2023-05', end: '2024-10', approximate: false },
        ],
      }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    const badTitleYaml = fs.readFileSync(path.join(FIXTURES_DIR, 'invalid-bbva-title.yaml'), 'utf8');
    let bbvaCaught: unknown;
    try {
      parseExperience(badTitleYaml, 'invalid-bbva-title.yaml');
    } catch (err) {
      bbvaCaught = err;
    }
    expect(bbvaCaught).toBeInstanceOf(ExperienceValidationError);
    expect((bbvaCaught as Error).message).toMatch(/roles\[0\]\.title:.*Senior Software Developer/);

    const badTitleById = makeFile([
      makeRole({
        id: 'bbva',
        company: 'Banco Bilbao Vizcaya Argentaria',
        title: 'Tech Lead',
      }),
    ]);
    const idProblems = validateExperienceRules(badTitleById);
    expect(idProblems.some((p) => p.path === 'roles[0].title')).toBe(true);

    const badActing = makeFile([
      makeRole({
        id: 'bbva-2',
        company: 'BBVA Mexico',
        title: 'Senior Software Developer',
        acting: [{ title: 'Staff Engineer', start: '2021-01', end: '2022-01' }],
      }),
    ]);
    const problems = validateExperienceRules(badActing);
    expect(problems.some((p) => p.path === 'roles[0].acting[0].title')).toBe(true);
  });

  it('R3 enforces CanData exact title, nature open-source, and end present', () => {
    const passing = makeFile([
      makeRole({
        id: 'canadian-open-data',
        company: 'Canadian Open Data Agentic Platform (CanData-MCP)',
        title: 'Project Lead & Solutions Architect',
        nature: 'open-source',
        start: undefined,
        end: 'present',
      }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    const failing = makeFile([
      makeRole({
        id: 'candata',
        company: 'CanData',
        title: 'Lead Architect',
        nature: 'employment',
        start: '2024-01',
        end: '2025-01',
      }),
    ]);
    const problems = validateExperienceRules(failing);
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('roles[0].title');
    expect(paths).toContain('roles[0].nature');
    expect(paths).toContain('roles[0].end');
  });

  it('R4 allows only "Google Gemini" and "GitHub Copilot" as AI tool names and rejects bare Gemini/Copilot or other tools', () => {
    const passing = makeFile([
      makeRole({
        achievements: [
          { text: 'Used Google Gemini and GitHub Copilot for test generation.', confirm: true },
        ],
      }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    const bareAndDisallowed = makeFile([
      makeRole({
        achievements: [
          { text: 'Tried Gemini and Copilot during prototyping.', confirm: true },
          { text: 'Evaluated Claude and ChatGPT for summarization.', confirm: false },
        ],
        skills: ['Cursor', 'Windsurf'],
      }),
    ]);
    const problems = validateExperienceRules(bareAndDisallowed);
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('roles[0].achievements[0].text');
    expect(paths).toContain('roles[0].achievements[1].text');
    expect(paths).toContain('roles[0].skills[0]');
    expect(paths).toContain('roles[0].skills[1]');
  });

  it('R5 enforces French language level to be exactly "Introductory"', () => {
    const passing = makeFile(
      [makeRole()],
      [
        { name: 'French', level: 'Introductory' },
        { name: 'Spanish', level: 'Native' },
      ],
    );
    expect(validateExperienceRules(passing)).toEqual([]);

    const failing = makeFile([makeRole()], [{ name: 'French', level: 'Fluent' }]);
    const problems = validateExperienceRules(failing);
    expect(problems.some((p) => p.path === 'languages[0].level')).toBe(true);
  });

  it('R6 requires a non-empty source on confirmed achievements with metrics, %, or digit-times patterns', () => {
    const passing = makeFile([
      makeRole({
        achievements: [
          { text: 'Cut build time by 25%.', metric: '25%', source: 'CI metrics log', confirm: true },
          { text: 'Unconfirmed 30% speedup.', metric: '30%', confirm: false },
        ],
      }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    const failing = makeFile([
      makeRole({
        achievements: [
          { text: 'Improved latency.', metric: '20%', confirm: true },
          { text: 'Cut defect rate by 15%.', source: '   ', confirm: true },
          { text: 'Made deployments 3x faster.', confirm: true },
        ],
      }),
    ]);
    const problems = validateExperienceRules(failing);
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('roles[0].achievements[0].source');
    expect(paths).toContain('roles[0].achievements[1].source');
    expect(paths).toContain('roles[0].achievements[2].source');
  });

  it('R7 rejects em dashes, en dashes, and banned words from voice-and-tone.md across all strings', () => {
    const emDash = String.fromCharCode(0x2014);
    const enDash = String.fromCharCode(0x2013);

    const passing = makeFile([
      makeRole({
        summary: 'Built payment workflows and led code reviews.',
        achievements: [{ text: 'Reduced deploy errors by automating checks.', confirm: true }],
      }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    const failing = makeFile([
      makeRole({
        summary: `Core systems ${emDash} payments.`,
        achievements: [
          { text: `2020 ${enDash} 2022 migration work.`, confirm: true },
          { text: 'Spearheaded the platform migration.', confirm: true },
          { text: 'This highlights our team work.', confirm: false },
        ],
      }),
    ]);
    const problems = validateExperienceRules(failing);
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('roles[0].summary');
    expect(paths).toContain('roles[0].achievements[0].text');
    expect(paths).toContain('roles[0].achievements[1].text');
    expect(paths).toContain('roles[0].achievements[2].text');
  });

  it('R8 enforces unique ids and start <= end on roles and acting entries', () => {
    const passing = makeFile([
      makeRole({ id: 'role-a', start: '2022-01', end: '2022-01', acting: [{ title: 'Lead', start: '2022-01', end: '2022-01' }] }),
      makeRole({ id: 'role-b', start: '2023-01', end: 'present' }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    const failing = makeFile([
      makeRole({
        id: 'dup-id',
        start: '2024-05',
        end: '2024-01',
        acting: [{ title: 'Lead', start: '2024-03', end: '2024-02' }],
      }),
      makeRole({
        id: 'dup-id',
        company: 'Other Co',
        start: '2020-01',
        end: '2021-01',
      }),
    ]);
    const problems = validateExperienceRules(failing);
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('roles[0].start');
    expect(paths).toContain('roles[0].acting[0].start');
    expect(paths).toContain('roles[1].id');
  });

  it('R9 rejects labelling CanData-MCP as unpaid across all string fields while leaving other roles unaffected', () => {
    const passing = makeFile([
      makeRole({
        id: 'canadian-open-data',
        company: 'Canadian Open Data Agentic Platform (CanData-MCP)',
        title: 'Project Lead & Solutions Architect',
        nature: 'open-source',
        start: undefined,
        end: 'present',
        summary: 'Open-source MCP server for Canadian open data.',
        achievements: [
          { text: 'Built MCP tooling for public datasets.', metric: '12 tools', source: 'GitHub repo', confirm: true },
        ],
        skills: ['TypeScript', 'MCP'],
        links: [{ label: 'Repository', href: 'https://github.com/example/candata' }],
      }),
      makeRole({
        id: 'volunteer-mentor',
        company: 'Local Code Club',
        summary: 'Unpaid community mentorship.',
        achievements: [{ text: 'Un-paid workshop facilitation.', confirm: true }],
        skills: ['Unpaid mentoring'],
      }),
    ]);
    expect(validateExperienceRules(passing)).toEqual([]);

    const failing = makeFile([
      makeRole({
        id: 'candata-mcp',
        company: 'CanData-MCP (Unpaid)',
        title: 'Project Lead & Solutions Architect',
        nature: 'open-source',
        start: undefined,
        end: 'present',
        location: 'Remote (unpaid)',
        summary: 'Served in an un-paid capacity.',
        acting: [{ title: 'Unpaid Lead', start: '2025-01', end: '2025-06' }],
        achievements: [
          {
            text: 'Led architecture as an unpaid contributor.',
            metric: 'Un-paid role',
            source: 'Unpaid project notes',
            confirm: true,
          },
        ],
        skills: ['Unpaid leadership'],
        links: [{ label: 'Unpaid project site', href: 'https://example.com' }],
      }),
    ]);
    const problems = validateExperienceRules(failing);
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('roles[0].company');
    expect(paths).toContain('roles[0].location');
    expect(paths).toContain('roles[0].summary');
    expect(paths).toContain('roles[0].acting[0].title');
    expect(paths).toContain('roles[0].achievements[0].text');
    expect(paths).toContain('roles[0].achievements[0].metric');
    expect(paths).toContain('roles[0].achievements[0].source');
    expect(paths).toContain('roles[0].skills[0]');
    expect(paths).toContain('roles[0].links[0].label');
    for (const p of problems) {
      expect(p.message).toBe('CanData-MCP must not be labelled "unpaid".');
    }
  });
});
