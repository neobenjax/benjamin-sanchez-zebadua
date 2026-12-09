// @vitest-environment node
/**
 * Expected exports from src/lib/experience/schema.ts:
 * - ExperienceFileSchema (Zod v4 strict schema for the experience.yaml root)
 * - ExperienceFile, ExperienceRole, ExperienceAchievement, ExperienceActing, ExperienceLink, ExperienceLanguage (types)
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { ExperienceFileSchema } from '@/lib/experience/schema';

const FIXTURES_DIR = path.join(process.cwd(), 'src/test/fixtures/experience');

function loadFixture(name: string) {
  const raw = fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
  return parseYaml(raw);
}

function makeMinimalRole(overrides: Record<string, unknown> = {}) {
  return {
    id: 'role-one',
    title: 'Software Developer',
    company: 'Example Inc',
    start: '2022-01',
    end: '2024-01',
    nature: 'employment',
    achievements: [],
    skills: [],
    links: [],
    ...overrides,
  };
}

describe('ExperienceFileSchema', () => {
  it('accepts valid fixtures (valid-a.yaml, valid-b.yaml, mixed-confirm.yaml)', () => {
    for (const file of ['valid-a.yaml', 'valid-b.yaml', 'mixed-confirm.yaml']) {
      const parsed = loadFixture(file);
      const res = ExperienceFileSchema.safeParse(parsed);
      expect(res.success, `${file} should pass schema`).toBe(true);
    }
  });

  it('rejects unknown keys on root, role, acting, achievement, link, and language', () => {
    const rootExtra = { version: 1, roles: [], extraRootKey: true };
    expect(ExperienceFileSchema.safeParse(rootExtra).success).toBe(false);

    const roleExtra = { version: 1, roles: [makeMinimalRole({ extraRoleKey: 'x' })] };
    expect(ExperienceFileSchema.safeParse(roleExtra).success).toBe(false);

    const actingExtra = {
      version: 1,
      roles: [
        makeMinimalRole({
          acting: [{ title: 'Tech Lead', start: '2022-06', end: '2023-06', extraActingKey: 1 }],
        }),
      ],
    };
    expect(ExperienceFileSchema.safeParse(actingExtra).success).toBe(false);

    const achExtra = {
      version: 1,
      roles: [
        makeMinimalRole({
          achievements: [{ text: 'Shipped feature.', confirm: true, extraAchKey: 'nope' }],
        }),
      ],
    };
    expect(ExperienceFileSchema.safeParse(achExtra).success).toBe(false);

    const linkExtra = {
      version: 1,
      roles: [
        makeMinimalRole({
          links: [{ label: 'Repo', href: 'https://github.com/example/repo', extraLinkKey: true }],
        }),
      ],
    };
    expect(ExperienceFileSchema.safeParse(linkExtra).success).toBe(false);

    const langExtra = {
      version: 1,
      roles: [],
      languages: [{ name: 'French', level: 'Introductory', extraLangKey: 1 }],
    };
    expect(ExperienceFileSchema.safeParse(langExtra).success).toBe(false);
  });

  it('rejects bad dates on start, end, and acting entries', () => {
    const badStarts = ['2024', '2024-13', '2024-00', 'Oct 2024', 'present'];
    for (const start of badStarts) {
      const data = { version: 1, roles: [makeMinimalRole({ start })] };
      expect(ExperienceFileSchema.safeParse(data).success, `start=${start}`).toBe(false);
    }

    const badEnds = ['2024', '2024-13', '2024-00', 'Oct 2024', 'current'];
    for (const end of badEnds) {
      const data = { version: 1, roles: [makeMinimalRole({ end })] };
      expect(ExperienceFileSchema.safeParse(data).success, `end=${end}`).toBe(false);
    }

    const badActingDate = {
      version: 1,
      roles: [
        makeMinimalRole({
          acting: [{ title: 'Lead', start: '2022-15', end: '2023-01' }],
        }),
      ],
    };
    expect(ExperienceFileSchema.safeParse(badActingDate).success).toBe(false);
  });

  it('rejects non-https links', () => {
    const badHrefs = ['http://example.com', '/projects/foo', 'javascript:alert(1)', 'ftp://example.com/a'];
    for (const href of badHrefs) {
      const data = {
        version: 1,
        roles: [makeMinimalRole({ links: [{ label: 'Link', href }] })],
      };
      expect(ExperienceFileSchema.safeParse(data).success, `href=${href}`).toBe(false);
    }
  });

  it('rejects missing confirm on an achievement', () => {
    const data = {
      version: 1,
      roles: [
        makeMinimalRole({
          achievements: [{ text: 'Built the API.' }],
        }),
      ],
    };
    expect(ExperienceFileSchema.safeParse(data).success).toBe(false);
  });

  it('rejects duplicate role ids', () => {
    const data = {
      version: 1,
      roles: [
        makeMinimalRole({ id: 'same-id' }),
        makeMinimalRole({ id: 'same-id', company: 'Other Co' }),
      ],
    };
    expect(ExperienceFileSchema.safeParse(data).success).toBe(false);
  });
});
