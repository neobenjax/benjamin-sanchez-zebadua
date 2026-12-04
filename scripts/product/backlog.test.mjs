import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { activities, stories, milestones } from '../../docs/product/backlog.mjs';
import { renderIssue } from './render-issue.mjs';

const root = path.resolve(__dirname, '../..');
const stepIds = new Set(activities.flatMap((a) => a.steps.map((s) => s.id)));

describe('product backlog integrity', () => {
  it('has unique story ids', () => {
    expect(new Set(stories.map((s) => s.id)).size).toBe(stories.length);
  });

  it.each(stories.map((s) => [s.id, s]))('%s links to a real milestone, step and spec', (_id, s) => {
    expect(milestones.map((m) => m.id)).toContain(s.m);
    expect(stepIds.has(s.step)).toBe(true);
    expect(fs.existsSync(path.join(root, 'specs', s.spec, 'spec.md'))).toBe(true);
    expect(s.ac.length).toBeGreaterThan(0);
    for (const c of s.ac) expect(c).toHaveLength(3);
  });

  it('every spec header milestone matches the milestones of its stories', () => {
    const bySpec = new Map();
    for (const s of stories) bySpec.set(s.spec, new Set([...(bySpec.get(s.spec) ?? []), s.m]));
    for (const [spec, ms] of bySpec) {
      const text = fs.readFileSync(path.join(root, 'specs', spec, 'spec.md'), 'utf8');
      const header = /\*\*Milestone\*\*: (\S+)/.exec(text)?.[1];
      expect([spec, header]).toEqual([spec, [...ms].sort().join('/')]);
    }
  });

  it('renders the PO user-story template sections', () => {
    const md = renderIssue(stories[0]);
    for (const h of ['## User story', '## Description', '## Definition of Ready', '## Definition of Done', '## Acceptance criteria', '## Test notes', '## Links']) {
      expect(md).toContain(h);
    }
    expect(md).toMatch(/\*\*Given\*\*/);
  });

  it('committed story map is up to date with the backlog', () => {
    const file = path.join(root, 'docs/story-map/benjaminsz-v2.storymap.json');
    const before = fs.readFileSync(file, 'utf8');
    execFileSync('node', ['scripts/product/build-storymap.mjs'], { cwd: root });
    expect(fs.readFileSync(file, 'utf8')).toBe(before);
  });

  it('story map follows the codiagram user-story-map/1.0 schema shape', () => {
    const map = JSON.parse(fs.readFileSync(path.join(root, 'docs/story-map/benjaminsz-v2.storymap.json'), 'utf8'));
    expect(map.schema).toBe('user-story-map/1.0');
    const ids = new Set(map.cards.map((c) => c.id));
    for (const c of map.cards) {
      expect(['activity', 'step', 'detail']).toContain(c.level);
      if (c.parentId) expect(ids.has(c.parentId)).toBe(true);
    }
    expect(map.releases).toHaveLength(milestones.length);
  });
});
