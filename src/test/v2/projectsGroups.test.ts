import { describe, it, expect } from 'vitest';
import { TOP_PROJECTS, type Project } from '@/data/projects';
import { projectGroupId, groupProjects } from '@/lib/projects';

describe('projectGroupId (D-045)', () => {
  it('maps every Project status to the right group id', () => {
    expect(projectGroupId('Shipped v0.1.0')).toBe('active');
    expect(projectGroupId('In progress')).toBe('in-progress');
    expect(projectGroupId('Early stage')).toBe('in-progress');
    expect(projectGroupId('Planning')).toBe('in-progress');
    expect(projectGroupId('Archived')).toBe('archived');
  });

  it('maps any status starting with "Shipped" to active', () => {
    expect(projectGroupId('Shipped v1.2.0' as Project['status'])).toBe('active');
  });
});

describe('groupProjects (D-045)', () => {
  const makeProject = (id: string, status: Project['status']): Project => ({
    id,
    name: id,
    why: `Why I built ${id}.`,
    status,
    stack: ['TypeScript'],
  });

  it('returns groups in fixed order (active, in-progress, archived), preserves curated order, and omits empty groups', () => {
    const input: Project[] = [
      makeProject('old-one', 'Archived'),
      makeProject('wip-first', 'In progress'),
      makeProject('shipped-first', 'Shipped v0.1.0'),
      makeProject('wip-second', 'Early stage'),
      makeProject('wip-third', 'Planning'),
      makeProject('shipped-second', 'Shipped v0.1.0'),
      makeProject('old-two', 'Archived'),
    ];
    const snapshot = input.map((p) => ({ ...p }));

    const groups = groupProjects(input);

    // Does not mutate input
    expect(input).toEqual(snapshot);

    // Fixed group order and titles
    expect(groups.map((g) => ({ id: g.id, title: g.title }))).toEqual([
      { id: 'active', title: 'Active' },
      { id: 'in-progress', title: 'In progress' },
      { id: 'archived', title: 'Archived' },
    ]);

    // Curated order preserved within each group
    expect(groups[0].projects.map((p) => p.id)).toEqual(['shipped-first', 'shipped-second']);
    expect(groups[1].projects.map((p) => p.id)).toEqual(['wip-first', 'wip-second', 'wip-third']);
    expect(groups[2].projects.map((p) => p.id)).toEqual(['old-one', 'old-two']);

    // Every input project appears exactly once
    const allIds = groups.flatMap((g) => g.projects.map((p) => p.id));
    expect(allIds).toHaveLength(input.length);
    expect(new Set(allIds).size).toBe(input.length);
  });

  it('omits empty groups when only some statuses are present', () => {
    expect(groupProjects([])).toEqual([]);

    const onlyArchived = groupProjects([makeProject('legacy', 'Archived')]);
    expect(onlyArchived.map((g) => g.id)).toEqual(['archived']);

    const activeAndArchived = groupProjects([
      makeProject('legacy', 'Archived'),
      makeProject('live', 'Shipped v0.1.0'),
    ]);
    expect(activeAndArchived.map((g) => g.id)).toEqual(['active', 'archived']);
  });

  it('groups TOP_PROJECTS with eval-tools-for-agents in active, the remaining five in in-progress, and no archived group', () => {
    const groups = groupProjects(TOP_PROJECTS);

    expect(groups.map((g) => g.id)).toEqual(['active', 'in-progress']);
    expect(groups.map((g) => g.title)).toEqual(['Active', 'In progress']);

    const active = groups.find((g) => g.id === 'active');
    const inProgress = groups.find((g) => g.id === 'in-progress');
    const archived = groups.find((g) => g.id === 'archived');

    expect(active?.projects.map((p) => p.id)).toEqual(['eval-tools-for-agents']);
    expect(inProgress?.projects.map((p) => p.id)).toEqual([
      'candata-mcp',
      'companion',
      'nudgenode',
      'skills',
      'mindbubble',
    ]);
    expect(archived).toBeUndefined();

    const total = groups.reduce((sum, g) => sum + g.projects.length, 0);
    expect(total).toBe(TOP_PROJECTS.length);
  });
});
