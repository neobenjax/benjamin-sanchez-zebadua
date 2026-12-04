import { describe, it, expect } from 'vitest';
import { visibleWhy } from '@/lib/projects';
import { TOP_PROJECTS } from '@/data/projects';

const DRAFT_PROJECT = {
  id: 'companion',
  why: 'Draft why line waiting for confirmation.',
  whyDraft: true,
};

const CONFIRMED_PROJECT = {
  id: 'candata-mcp',
  why: 'Confirmed why line approved by Benjamin.',
};

describe('visibleWhy production visibility (T703 / us-011-ac2)', () => {
  it('hides draft why-lines when VERCEL_ENV is production', () => {
    expect(visibleWhy(DRAFT_PROJECT, { VERCEL_ENV: 'production' })).toBeNull();
  });

  it('keeps draft why-lines with the draft flag on preview and development', () => {
    expect(visibleWhy(DRAFT_PROJECT, { VERCEL_ENV: 'preview' })).toEqual({
      text: DRAFT_PROJECT.why,
      draft: true,
    });
    expect(visibleWhy(DRAFT_PROJECT, { VERCEL_ENV: 'development' })).toEqual({
      text: DRAFT_PROJECT.why,
      draft: true,
    });
    expect(visibleWhy(DRAFT_PROJECT, {})).toEqual({
      text: DRAFT_PROJECT.why,
      draft: true,
    });
  });

  it('always shows non-draft why-lines in every environment', () => {
    for (const env of [{ VERCEL_ENV: 'production' }, { VERCEL_ENV: 'preview' }, {}]) {
      expect(visibleWhy(CONFIRMED_PROJECT, env)).toEqual({
        text: CONFIRMED_PROJECT.why,
        draft: false,
      });
    }
  });

  it('marks skills, mindbubble, companion and nudgenode as whyDraft and hides them in production (Q-03)', () => {
    for (const id of ['skills', 'mindbubble', 'companion', 'nudgenode']) {
      const project = TOP_PROJECTS.find((p) => p.id === id);
      expect(project, `missing project ${id}`).toBeDefined();
      expect(project!.whyDraft, `${id} should be marked whyDraft: true`).toBe(true);
      expect(visibleWhy(project!, { VERCEL_ENV: 'production' })).toBeNull();
    }
  });
});
