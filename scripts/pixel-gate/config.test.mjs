// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { readPixelGatePin } from './pin.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'pixel-gate/pixel-gate.config.json'), 'utf8'));

describe('pixel-gate.config.json', () => {
  it('gates every route the e2e smoke test covers and only routes that some e2e spec covers', () => {
    const spec = fs.readFileSync(path.join(root, 'e2e/smoke.spec.ts'), 'utf8');
    const list = /const ROUTES = \[([^\]]*)\]/.exec(spec)?.[1] ?? '';
    const e2eRoutes = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(e2eRoutes.length).toBeGreaterThan(0);
    // The v2 pages are listed in e2e/pages.spec.ts; any other e2e spec may also cover routes via page.goto('...').
    const pagesSpec = fs.readFileSync(path.join(root, 'e2e/pages.spec.ts'), 'utf8');
    const v2Pages = [...pagesSpec.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1]);
    expect(v2Pages.length).toBeGreaterThan(0);
    // Article pages are covered by e2e/article-page.spec.ts (GATED_ARTICLE_PATHS); one may be gated report-only (SIDE 53).
    const articleSpec = fs.readFileSync(path.join(root, 'e2e/article-page.spec.ts'), 'utf8');
    const articleList = /const GATED_ARTICLE_PATHS = \[([^\]]*)\]/.exec(articleSpec)?.[1] ?? '';
    const articlePaths = [...articleList.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(articlePaths.length).toBeGreaterThan(0);
    const e2eDir = path.join(root, 'e2e');
    const gotoPaths = [];
    for (const entry of fs.readdirSync(e2eDir)) {
      if (!entry.endsWith('.spec.ts')) continue;
      const content = fs.readFileSync(path.join(e2eDir, entry), 'utf8');
      for (const m of content.matchAll(/page\.goto\(\s*['"]([^'"]+)['"]/g)) {
        gotoPaths.push(m[1].split('?')[0]);
      }
    }

    // Compare query-stripped paths because multiple blocking routes (home, home-fold, home-footer) share '/'.
    const gated = new Set(cfg.routes.map((r) => r.path.split('?')[0]));
    for (const route of e2eRoutes) expect(gated.has(route), `smoke route ${route} is not gated`).toBe(true);
    const allowed = new Set([...e2eRoutes, ...v2Pages, ...articlePaths, ...gotoPaths]);
    for (const route of gated) expect(allowed.has(route), `gated route ${route} has no e2e coverage`).toBe(true);
  });

  it('gates one article page report-only (SIDE 53)', () => {
    const route = cfg.routes.find((r) => r.id === 'article-002');
    expect(route).toBeDefined();
    expect(route.path).toBe('/articles/002-digital-identity-infrastructure');
    expect(route.blocking).toBe(false);
    expect(route.maxDiff).toBe(0.5);
  });

  it('gates /experience?pg=1 report-only with no reference image folder yet', () => {
    const route = cfg.routes.find((r) => r.id === 'experience');
    expect(route).toBeDefined();
    expect(route.path).toBe('/experience?pg=1');
    expect(route.blocking).toBe(false);
    expect(route.maxDiff).toBe(0.5);

    const refDir = path.join(root, 'pixel-gate', cfg.references || 'references', 'experience');
    expect(fs.existsSync(refDir), 'pixel-gate/references/experience must not exist without Benjamin approval').toBe(false);
  });

  it('gates the about page report-only (SIDE 56)', () => {
    const route = cfg.routes.find((r) => r.id === 'about');
    expect(route).toBeDefined();
    expect(route.path).toBe('/about');
    expect(route.blocking).toBe(false);
    expect(route.maxDiff).toBe(0.5);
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

  it('captures full-page screenshots', () => {
    expect(cfg.fullPage).toBe(true);
  });

  it('marks the home route as blocking and deterministic (?pg=1)', () => {
    const home = cfg.routes.find((r) => r.id === 'home');
    expect(home).toBeDefined();
    expect(home.blocking).toBe(true);
    expect(home.path).toBe('/?pg=1');
  });

  it('keeps every non-home route non-blocking', () => {
    const homeIds = new Set(['home', 'home-fold', 'home-footer']);
    const others = cfg.routes.filter((r) => !homeIds.has(r.id));
    expect(others.length).toBeGreaterThan(0);
    for (const route of others) {
      expect(route.blocking, route.id).toBe(false);
    }
  });

  it('gates home, home-fold, and home-footer as blocking routes on /?pg=1', () => {
    for (const id of ['home', 'home-fold', 'home-footer']) {
      const route = cfg.routes.find((r) => r.id === id);
      expect(route, `missing route "${id}"`).toBeDefined();
      expect(route.blocking, id).toBe(true);
      expect(route.path, id).toBe('/?pg=1');
    }
    const fold = cfg.routes.find((r) => r.id === 'home-fold');
    expect(fold?.fullPage).toBe(false);
    const footer = cfg.routes.find((r) => r.id === 'home-footer');
    expect(footer?.selector).toBe('footer');
  });

  it('sets global maxDiff <= 0.1 so real home regressions cannot slip through', () => {
    expect(typeof cfg.maxDiff).toBe('number');
    expect(cfg.maxDiff).toBeGreaterThan(0);
    expect(cfg.maxDiff).toBeLessThanOrEqual(0.1);
  });

  it('only uses route keys that scripts/pixel-gate/run.mjs reads', () => {
    const allowed = new Set(['id', 'path', 'blocking', 'fullPage', 'selector', 'maxDiff', 'masks']);
    for (const route of cfg.routes) {
      for (const key of Object.keys(route)) {
        expect(allowed.has(key), `unexpected route key "${key}" on route "${route.id}"`).toBe(true);
      }
    }
  });

  it('documents reference provenance in docs/qa/pixel-gate-references.md', () => {
    const docPath = path.join(root, 'docs/qa/pixel-gate-references.md');
    expect(fs.existsSync(docPath), 'missing docs/qa/pixel-gate-references.md').toBe(true);
    const doc = fs.readFileSync(docPath, 'utf8');
    expect(doc).toMatch(/commit[^0-9a-f\n]*[0-9a-f]{7,40}/i);
    expect(doc).toMatch(/ubuntu|linux/i);
    expect(doc).toContain('159.0.8154.6');
    expect(doc).toContain('1.65.1');
    const { sha } = readPixelGatePin();
    expect(sha).toMatch(/^[0-9a-f]{40}$/);
    const gateCommitRow = /^\|[ \t]*Gate commit[ \t]*\|[^\n]*$/im.exec(doc)?.[0];
    expect(gateCommitRow, 'missing Gate commit table row in docs/qa/pixel-gate-references.md').toBeDefined();
    expect(gateCommitRow).toContain(sha);
    expect(doc).toMatch(/pixel-gate\b.*--url/i);
  });

  it('commits a reference PNG for every blocking route x viewport', () => {
    const blockingRoutes = cfg.routes.filter((r) => r.blocking === true);
    expect(blockingRoutes.length).toBeGreaterThan(0);
    const refsDir = path.join(root, 'pixel-gate', cfg.references || 'references');
    for (const route of blockingRoutes) {
      for (const vp of cfg.viewports) {
        const refPath = path.join(refsDir, route.id, `${vp.name}.png`);
        expect(fs.existsSync(refPath), `missing reference: ${path.relative(root, refPath)}`).toBe(true);
      }
    }
  });
});
