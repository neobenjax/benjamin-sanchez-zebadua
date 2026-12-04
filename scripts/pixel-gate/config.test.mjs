// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'pixel-gate/pixel-gate.config.json'), 'utf8'));

describe('pixel-gate.config.json', () => {
  it('gates every route the e2e smoke test covers', () => {
    const spec = fs.readFileSync(path.join(root, 'e2e/smoke.spec.ts'), 'utf8');
    const list = /const ROUTES = \[([^\]]*)\]/.exec(spec)?.[1] ?? '';
    const e2eRoutes = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(e2eRoutes.length).toBeGreaterThan(0);
    expect(cfg.routes.map((r) => r.path.split('?')[0]).sort()).toEqual([...e2eRoutes].sort());
  });

  it('captures the home route with the deterministic ?pg=1 query string', () => {
    const home = cfg.routes.find((r) => r.path.split('?')[0] === '/');
    expect(home).toBeDefined();
    expect(home.path).toBe('/?pg=1');
  });

  it('has unique route ids that are safe as folder names', () => {
    const ids = cfg.routes.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it('only sets allowNetwork to origins other than the site itself', () => {
    // the base URL origin is always allowed by the gate; listing it is noise and goes stale when the port changes
    const own = new URL(cfg.baseUrl).origin;
    for (const origin of cfg.allowNetwork ?? []) expect(new URL(origin).origin).not.toBe(own);
  });
});
