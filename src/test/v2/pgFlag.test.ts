import { describe, it, expect, vi } from 'vitest';
import { HEAD_SCRIPT } from '@/lib/headScript';

function runHeadScript(options: {
  search: string;
  pathname?: string;
  booted?: boolean;
  reducedMotion?: boolean;
}) {
  const dataset: Record<string, string | undefined> = {};
  const fakeDoc = { documentElement: { dataset } };
  const fakeLocation = {
    search: options.search,
    pathname: options.pathname ?? '/',
  };
  const fakeStorage = {
    getItem: (key: string) => (key === 'bsz-booted' && options.booted ? '1' : null),
  };
  const fakeMatchMedia = (query: string) => ({
    matches: query.includes('reduce') ? Boolean(options.reducedMotion) : false,
  });
  const fakeSetTimeout = vi.fn();

  const runner = new Function(
    'document',
    'location',
    'localStorage',
    'matchMedia',
    'setTimeout',
    HEAD_SCRIPT,
  );
  runner(fakeDoc, fakeLocation, fakeStorage, fakeMatchMedia, fakeSetTimeout);

  return { dataset, setTimeout: fakeSetTimeout };
}

describe('HEAD_SCRIPT ?pg=1 flag (T401)', () => {
  it('sets data-pg="1" and never sets data-booting when ?pg=1 is in the query', () => {
    const { dataset } = runHeadScript({ search: '?pg=1', pathname: '/', booted: false, reducedMotion: false });
    expect(dataset.pg).toBe('1');
    expect(dataset.booting).toBeUndefined();
  });

  it('sets data-pg="1" when pg=1 appears after another query parameter', () => {
    const { dataset } = runHeadScript({ search: '?view=home&pg=1', pathname: '/', booted: false, reducedMotion: false });
    expect(dataset.pg).toBe('1');
    expect(dataset.booting).toBeUndefined();
  });

  it('does not set data-pg for ?pg=10', () => {
    const { dataset } = runHeadScript({ search: '?pg=10', pathname: '/', booted: true });
    expect(dataset.pg).toBeUndefined();
  });

  it('does not set data-pg for ?xpg=1', () => {
    const { dataset } = runHeadScript({ search: '?xpg=1', pathname: '/', booted: true });
    expect(dataset.pg).toBeUndefined();
  });

  it('does not set data-pg when there is no query string', () => {
    const { dataset } = runHeadScript({ search: '', pathname: '/', booted: false, reducedMotion: false });
    expect(dataset.pg).toBeUndefined();
    expect(dataset.booting).toBe('pre');
  });
});
