import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// The footer badges used to hot-link img.shields.io. The pixel gate blocks third-party
// origins (and a hot-linked badge is a runtime dependency and a tracking pixel), so
// badge images must be served from /public.
const root = process.cwd();
const sources = [
  ...fs
    .readdirSync(path.join(root, 'content/fragments'))
    .filter((f) => f.endsWith('.md'))
    .map((f) => path.join('content/fragments', f)),
  'src/lib/fragments.ts',
  'src/lib/generated-fragments-cache.json',
];

describe('fragment badges are self-hosted', () => {
  for (const rel of sources) {
    const text = fs.readFileSync(path.join(root, rel), 'utf8');

    it(`${rel} has no hot-linked shields.io images`, () => {
      expect(text).not.toMatch(/https?:\/\/img\.shields\.io/);
    });

    it(`${rel} only references badge files that exist in public/badges`, () => {
      const refs = [...text.matchAll(/\(\/badges\/([\w.-]+)\)/g)].map((m) => m[1]);
      for (const file of refs) {
        expect(fs.existsSync(path.join(root, 'public/badges', file)), file).toBe(true);
      }
    });
  }

  it('public/badges holds the LinkedIn and GitHub badges as SVG', () => {
    for (const file of ['linkedin.svg', 'github.svg']) {
      const svg = fs.readFileSync(path.join(root, 'public/badges', file), 'utf8');
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).not.toMatch(/<script|onload=|https?:\/\/(?!www\.w3\.org)/i);
    }
  });
});
