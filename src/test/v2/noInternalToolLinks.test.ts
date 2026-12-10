// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(process.cwd(), full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (
        rel === 'src/test' ||
        rel === 'src/app/old' ||
        rel === 'src/app/theme-personalize'
      ) {
        continue;
      }
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('No internal links to /old or /theme-personalize (D-082)', () => {
  it('src/**/*.{ts,tsx} has no href or URL string for /old or /theme-personalize', () => {
    const files = collectSourceFiles(path.join(process.cwd(), 'src'));
    const offenders: string[] = [];
    const pattern = /['"`]\/(?:theme-personalize|old)(?:[/?#'"`])/;

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      if (pattern.test(content)) {
        offenders.push(path.relative(process.cwd(), file));
      }
    }

    expect(offenders).toEqual([]);
  });
});
