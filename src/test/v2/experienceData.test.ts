// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { parseExperience, buildTimeline } from '@/lib/experience/load';
import { validateExperienceRules } from '@/lib/experience/rules';
import ExperienceTimeline from '@/components/v2/ExperienceTimeline';

const BANNED_WORDS =
  /\b(delve|testament|tapestry|pivotal|crucial|furthermore|subsequently|seamless|seamlessly|foster|synergy|multifaceted|spearheaded|leveraged|orchestrated|passionate about|robust|game-changer|paramount|imperative|inundated|ubiquitous|esoteric|discourse|paradigm|interplay|vibrant|underscores|highlights|allow me to|it is worth noting that|elevate|reimagined)\b/i;

const DATA_PATH = path.join(process.cwd(), 'content/experience/experience.yaml');

describe('Real content/experience/experience.yaml', () => {
  it('exists, passes schema and every rule, and has no "Product Manager" or voice lint violations', () => {
    expect(fs.existsSync(DATA_PATH), 'content/experience/experience.yaml must exist').toBe(true);
    const raw = fs.readFileSync(DATA_PATH, 'utf8');

    expect(raw).not.toMatch(/product\s+manager/i);
    expect(raw).not.toMatch(/unpaid/i);
    expect(raw).not.toContain(String.fromCharCode(0x2014));
    expect(raw).not.toContain(String.fromCharCode(0x2013));
    expect(raw).not.toMatch(BANNED_WORDS);

    const parsed = parseExperience(raw, 'content/experience/experience.yaml');
    expect(validateExperienceRules(parsed)).toEqual([]);
  });

  it('enforces exact BBVA and CanData titles, nature, and end when those roles are in the file', () => {
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    const parsed = parseExperience(raw, 'content/experience/experience.yaml');

    const bbva = parsed.roles.find((r) => /bbva/i.test(r.company) || /bbva/i.test(r.id));
    if (bbva) expect(bbva.title).toBe('Senior Software Developer');

    const candata = parsed.roles.find(
      (r) => /candata|canadian open data/i.test(r.company) || /candata|canadian-open-data/i.test(r.id),
    );
    if (candata) {
      expect(candata.title).toBe('Project Lead & Solutions Architect');
      expect(candata.nature).toBe('open-source');
      expect(candata.start).toBe('2026-10');
      expect(candata.end).toBe('present');
    }
  });

  it('has no confirmed achievement with a number without a source, and hides 30%/20% in production', () => {
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    const parsed = parseExperience(raw, 'content/experience/experience.yaml');

    for (const role of parsed.roles) {
      for (const ach of role.achievements) {
        if (ach.confirm) {
          const hasNumber = Boolean(ach.metric) || /%|\b\d+x\b/i.test(ach.text);
          if (hasNumber) {
            expect(ach.source?.trim(), `missing source on confirmed achievement: ${ach.text}`).toBeTruthy();
          }
        }
      }
    }

    const prodView = buildTimeline(parsed, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    const { container } = render(
      React.createElement(ExperienceTimeline, { roles: prodView.roles, languages: prodView.languages }),
    );
    const rendered = container.textContent ?? '';
    expect(rendered).not.toContain('30%');
    expect(rendered).not.toContain('20%');
  });

  it('draft content stays out of production: until Benjamin confirms roles, every role is hidden and nothing leaks', () => {
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    const parsed = parseExperience(raw, 'content/experience/experience.yaml');
    const prodView = buildTimeline(parsed, { NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    const { container } = render(
      React.createElement(ExperienceTimeline, { roles: prodView.roles, languages: prodView.languages }),
    );
    const rendered = container.textContent ?? '';
    for (const role of parsed.roles.filter((r) => r.confirm === false)) {
      expect(rendered).not.toContain(role.title);
    }
    for (const role of prodView.roles) {
      expect(parsed.roles.find((r) => r.id === role.id)?.confirm).not.toBe(false);
    }
  });

  it('docs/decision-log.md (D-056 row), docs/content/open-questions.md, and specs/011-experience-timeline/* contain no "unpaid"', () => {
    const decisionLog = fs.readFileSync(path.join(process.cwd(), 'docs/decision-log.md'), 'utf8');
    const d056Row = decisionLog.split('\n').find((line) => line.startsWith('| D-056 |'));
    expect(d056Row).toBeDefined();
    expect(d056Row).not.toMatch(/unpaid/i);

    const openQuestions = fs.readFileSync(path.join(process.cwd(), 'docs/content/open-questions.md'), 'utf8');
    expect(openQuestions).not.toMatch(/unpaid/i);

    const specDir = path.join(process.cwd(), 'specs/011-experience-timeline');
    for (const entry of fs.readdirSync(specDir, { withFileTypes: true })) {
      if (entry.isFile()) {
        const content = fs.readFileSync(path.join(specDir, entry.name), 'utf8');
        expect(content, `${entry.name} must not contain "unpaid"`).not.toMatch(/unpaid/i);
      }
    }
  });
});
